import {
  assessLeadSpam,
  checkDuplicateLead,
  checkSubmitRateLimit,
  sanitizeField,
  storeLeadInSupabase,
  validateLeadQuality,
} from './_lib/leads.js';
import { verifyTurnstileToken } from './_lib/otp.js';

interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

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
    const forwardedFor = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)?.split(',')[0]?.trim() ||
      'unknown';

    const rateCheck = checkSubmitRateLimit(ip);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: `Too many requests. Please wait ${rateCheck.retryAfterSec ?? 60} seconds before trying again.`,
      });
    }

    const supabaseUrl = normalizeSupabaseUrl(
      cleanEnv(process.env.SUPABASE_URL) || cleanEnv(process.env.VITE_SUPABASE_URL),
    );
    const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
    const authApiKey = serviceRoleKey || cleanEnv(process.env.VITE_SUPABASE_ANON_KEY);

    if (!supabaseUrl || !authApiKey) {
      return res.status(501).json({
        status: 'auth_unconfigured',
        error: 'Supabase authentication is not configured on the server.',
      });
    }

    // Verify Google OAuth Supabase JWT token on the server (never trust client email)
    const authHeader = req.headers.authorization;
    const authValue = (Array.isArray(authHeader) ? authHeader[0] : authHeader)?.trim() || '';
    const accessToken = /^Bearer\s+/i.test(authValue)
      ? authValue.replace(/^Bearer\s+/i, '').trim()
      : '';

    if (!accessToken) {
      return res.status(401).json({
        error: 'Please sign in with Google before submitting your project enquiry.',
      });
    }

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: authApiKey,
      },
    });

    if (!userRes.ok) {
      return res.status(401).json({
        error: 'Your Google sign-in session is invalid or expired. Please sign in again.',
      });
    }

    const authUser = (await userRes.json().catch(() => null)) as {
      id?: string;
      email?: string;
    } | null;

    const verifiedEmail = authUser?.email?.trim().toLowerCase() || '';
    if (!verifiedEmail) {
      return res.status(401).json({
        error: 'Could not verify an email address on your Google session.',
      });
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
      string,
      unknown
    >;

    if (typeof body.botcheck === 'string' && body.botcheck.trim().length > 0) {
      return res.status(400).json({ error: 'Spam check triggered.' });
    }

    const loadedAt = Number(body.formLoadedAt);
    const now = Date.now();
    const elapsedMs = now - loadedAt;
    if (!Number.isFinite(loadedAt) || elapsedMs < 3000 || elapsedMs > 24 * 60 * 60 * 1000) {
      return res.status(400).json({
        error: 'Submission timing check failed. Please review your brief and try again.',
      });
    }

    const turnstileSecret = cleanEnv(process.env.TURNSTILE_SECRET_KEY);
    if (turnstileSecret) {
      const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
      const captchaCheck = await verifyTurnstileToken(turnstileToken, ip, turnstileSecret);
      if (!captchaCheck.ok) {
        return res.status(400).json({ error: captchaCheck.error || 'CAPTCHA verification failed.' });
      }
    }

    const validated = validateLeadQuality(body, verifiedEmail);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: validated.error || 'Invalid form input.' });
    }

    if (checkDuplicateLead(validated.data)) {
      return res.status(409).json({
        error: 'An identical enquiry was already submitted recently. Please wait before resending.',
      });
    }

    const spamAssessment = assessLeadSpam(validated.data, elapsedMs);
    const verifiedAtIso = new Date().toISOString();
    const optionalPhone = sanitizeField(body.whatsappOptional, 25);

    const dbResult = await storeLeadInSupabase({
      name: validated.data.name,
      business_name: validated.data.businessName,
      email: verifiedEmail,
      email_verified: true,
      verification_status: 'google_verified',
      verified_at: verifiedAtIso,
      service_required: validated.data.service,
      project_description: validated.data.description,
      website_or_instagram: validated.data.websiteOrInstagram || null,
      whatsapp_optional: optionalPhone || null,
      lead_status: 'verified',
      spam_score: spamAssessment.spamScore,
      spam_risk: spamAssessment.riskLevel,
      spam_flags: spamAssessment.spamFlags,
    });

    const web3formsKey =
      cleanEnv(process.env.WEB3FORMS_ACCESS_KEY) ||
      cleanEnv(process.env.VITE_WEB3FORMS_ACCESS_KEY) ||
      'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac';

    let deliveredOnServer = false;
    try {
      const w3Res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject: `[Google Verified] ${validated.data.service} — ${validated.data.businessName}`,
          from_name: 'AI CREATIVES TN Website',
          verification_status: 'GOOGLE ACCOUNT VERIFIED',
          verified_at: verifiedAtIso,
          name: validated.data.name,
          business_name: validated.data.businessName,
          email: verifiedEmail,
          service: validated.data.service,
          website_or_instagram: validated.data.websiteOrInstagram || 'Not provided',
          whatsapp_optional: optionalPhone || 'Not provided',
          spam_risk: `${spamAssessment.riskLevel} (score ${spamAssessment.spamScore})`,
          message: validated.data.description,
          botcheck: '',
        }),
      });

      const w3Data = (await w3Res.json().catch(() => null)) as
        | { success?: boolean; message?: string }
        | null;

      if (w3Res.ok && w3Data?.success === true) {
        deliveredOnServer = true;
      } else {
        console.warn('[contact] Server-side Web3Forms blocked/failed; falling back to client relay.', {
          status: w3Res.status,
        });
      }
    } catch {
      console.warn('[contact] Server-side Web3Forms request error; falling back to client relay.');
    }

    return res.status(200).json({
      status: deliveredOnServer ? 'delivered' : 'verified_for_client_delivery',
      deliveredOnServer,
      leadStored: dbResult.stored,
      verifiedEmail,
      verifiedAt: verifiedAtIso,
      spamRisk: `${spamAssessment.riskLevel} (score ${spamAssessment.spamScore})`,
      message:
        'Thank you! Your Google-verified project brief has been delivered to AI CREATIVES TN.',
    });
  } catch (err) {
    console.error('[contact] Unhandled error:', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return res.status(500).json({
      error: 'Internal server error while submitting your enquiry.',
    });
  }
}
