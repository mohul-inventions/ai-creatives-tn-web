import { timingSafeEqual } from 'node:crypto';
import {
  buildAdminVerifiedNotificationText,
  getWhatsAppCloudConfig,
  sendWhatsAppTextMessage,
} from './_lib/whatsapp.js';
import { hashWhatsAppOtp, verifySignedChallenge } from './whatsapp-enquiry-init.js';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const attemptMap = new Map<string, number>();
const usedChallengeIds = new Map<string, number>();

function cleanEnv(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.replace(/[\r\n]/g, '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeSupabaseUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).origin;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const otpSecret = cleanEnv(process.env.OTP_SECRET);
    if (!otpSecret) {
      return res.status(501).json({ error: 'OTP_SECRET is not configured on the server.' });
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
      string,
      unknown
    >;
    const challengeToken = typeof body.challengeToken === 'string' ? body.challengeToken : '';
    const otpInput = typeof body.otp === 'string' ? body.otp.replace(/\D/g, '') : '';

    if (!challengeToken || !otpInput) {
      return res.status(400).json({ error: 'Verification session and 6-digit code are required.' });
    }

    const claims = verifySignedChallenge(challengeToken, otpSecret);
    if (!claims) {
      return res.status(400).json({
        verified: false,
        error: 'Invalid verification session. Please submit your enquiry again.',
      });
    }

    const now = Date.now();
    for (const [id, exp] of usedChallengeIds.entries()) {
      if (now > exp) usedChallengeIds.delete(id);
    }

    if (usedChallengeIds.has(claims.jti)) {
      return res.status(409).json({
        verified: false,
        error: 'This verification code has already been used.',
      });
    }

    if (now > claims.exp) {
      return res.status(400).json({
        verified: false,
        expired: true,
        error: 'Verification code expired (10-minute limit). Please submit again.',
      });
    }

    const attempts = (attemptMap.get(claims.jti) ?? 0) + 1;
    if (attempts > 5) {
      usedChallengeIds.set(claims.jti, claims.exp);
      return res.status(400).json({
        verified: false,
        error: 'Maximum 5 verification attempts exceeded. Please submit a new enquiry.',
      });
    }
    attemptMap.set(claims.jti, attempts);

    if (otpInput.length !== 6) {
      return res.status(400).json({
        verified: false,
        error: `Please enter the 6-digit code. (${5 - attempts} attempts remaining)`,
      });
    }

    const expectedHash = hashWhatsAppOtp(otpInput, claims.salt, otpSecret);
    const a = Buffer.from(expectedHash, 'hex');
    const b = Buffer.from(claims.otpHash, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      const remaining = 5 - attempts;
      if (remaining <= 0) {
        usedChallengeIds.set(claims.jti, claims.exp);
      }
      return res.status(400).json({
        verified: false,
        error:
          remaining > 0
            ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Maximum verification attempts reached. Please submit a new enquiry.',
      });
    }

    // Consume single-use token
    usedChallengeIds.set(claims.jti, claims.exp);
    const verifiedAtIso = new Date().toISOString();

    // Update Supabase enquiry to VERIFIED automatically (only if still pending_whatsapp)
    const supabaseUrl = normalizeSupabaseUrl(cleanEnv(process.env.SUPABASE_URL));
    const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
    let shouldNotifyAdmin = true;

    if (supabaseUrl && serviceRoleKey) {
      const patchRes = await fetch(
        `${supabaseUrl}/rest/v1/leads?verification_code=eq.${encodeURIComponent(claims.leadRef)}&verification_status=eq.pending_whatsapp`,
        {
          method: 'PATCH',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify({
            whatsapp_verified: true,
            verification_status: 'verified',
            lead_status: 'verified',
            verified_at: verifiedAtIso,
          }),
        },
      );

      if (patchRes.ok) {
        const updatedRows = (await patchRes.json().catch(() => [])) as Array<{
          admin_notified_at?: string | null;
        }>;
        if (updatedRows.length > 0 && updatedRows[0].admin_notified_at) {
          shouldNotifyAdmin = false;
        }
      }
    }

    // Send automatic WhatsApp notification to admin (WHATSAPP_VERIFY_NUMBER) only once
    const waConfig = getWhatsAppCloudConfig();
    let adminNotified = false;

    if (shouldNotifyAdmin && waConfig.adminNotifyNumber) {
      const adminText = buildAdminVerifiedNotificationText({
        name: claims.name,
        businessName: claims.businessName,
        verifiedPhone: claims.phone,
        service: claims.service,
        verifiedAtIso,
      });

      const notifyRes = await sendWhatsAppTextMessage(waConfig.adminNotifyNumber, adminText);
      adminNotified = notifyRes.ok;

      if (notifyRes.ok && supabaseUrl && serviceRoleKey) {
        await fetch(
          `${supabaseUrl}/rest/v1/leads?verification_code=eq.${encodeURIComponent(claims.leadRef)}&admin_notified_at=is.null`,
          {
            method: 'PATCH',
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ admin_notified_at: new Date().toISOString() }),
          },
        ).catch(() => null);
      }
    }

    // Deliver verified enquiry to agency email inbox via Web3Forms
    const web3formsKey =
      cleanEnv(process.env.WEB3FORMS_ACCESS_KEY) ||
      cleanEnv(process.env.VITE_WEB3FORMS_ACCESS_KEY) ||
      'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac';

    await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: web3formsKey,
        subject: `[WHATSAPP VERIFIED: ${claims.leadRef}] ${claims.service} — ${claims.businessName}`,
        from_name: 'AI CREATIVES TN Website',
        verification_status: 'VERIFIED',
        verified_whatsapp: claims.phone,
        verified_at: verifiedAtIso,
        name: claims.name,
        business_name: claims.businessName,
        email: claims.email,
        service: claims.service,
        website_or_instagram: claims.websiteOrInstagram || 'Not provided',
        spam_risk: `${claims.spamRisk} (score ${claims.spamScore})`,
        message: claims.description,
        botcheck: '',
      }),
    }).catch(() => null);

    return res.status(200).json({
      verified: true,
      verificationStatus: 'VERIFIED',
      verifiedPhone: claims.phone,
      verifiedAt: verifiedAtIso,
      adminNotified,
      message:
        'WhatsApp verified! Your enquiry is now VERIFIED and has been sent to AI CREATIVES TN.',
    });
  } catch (err) {
    console.error('[whatsapp-verify-otp] Unhandled error:', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return res.status(500).json({
      verified: false,
      error: 'Internal server error during WhatsApp verification.',
    });
  }
}
