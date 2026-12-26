import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  assessLeadSpam,
  checkDuplicateLead,
  checkSubmitRateLimit,
  normalizeWhatsAppPhone,
  storeLeadInSupabase,
  validateLeadQuality,
} from './_lib/leads.js';
import {
  normalizeAndValidateEmailSyntax,
  verifyEmailDomainMx,
  verifyTurnstileToken,
} from './_lib/otp.js';
import { getWhatsAppCloudConfig, sendWhatsAppTextMessage } from './_lib/whatsapp.js';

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

interface WhatsAppOtpClaims {
  jti: string;
  leadRef: string;
  phone: string;
  name: string;
  businessName: string;
  email: string;
  service: string;
  description: string;
  websiteOrInstagram: string;
  spamScore: number;
  spamRisk: 'low' | 'medium' | 'high';
  otpHash: string;
  salt: string;
  exp: number;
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

function signClaims(claims: WhatsAppOtpClaims, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function hashWhatsAppOtp(otp: string, salt: string, secret: string): string {
  return createHmac('sha256', secret).update(`${salt}:${otp}`).digest('hex');
}

export function verifySignedChallenge(
  token: string,
  secret: string,
): WhatsAppOtpClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as WhatsAppOtpClaims;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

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
      error: 'Submission timing check failed. Please take a moment to review your brief and try again.',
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

  const emailSyntax = normalizeAndValidateEmailSyntax(body.email);
  if (!emailSyntax.ok || !emailSyntax.email || !emailSyntax.domain) {
    return res.status(400).json({ error: emailSyntax.error || 'Invalid email address.' });
  }

  const mxCheck = await verifyEmailDomainMx(emailSyntax.domain);
  if (!mxCheck.ok) {
    return res.status(400).json({ error: mxCheck.error || 'Invalid email domain.' });
  }

  const countryCode = typeof body.countryCode === 'string' ? body.countryCode : '+91';
  const rawMobile = typeof body.mobileNumber === 'string' ? body.mobileNumber : '';
  const phoneCheck = normalizeWhatsAppPhone(countryCode, rawMobile);
  if (!phoneCheck.ok || !phoneCheck.e164) {
    return res.status(400).json({ error: phoneCheck.error || 'Invalid WhatsApp mobile number.' });
  }

  const validated = validateLeadQuality(body, emailSyntax.email, phoneCheck.e164);
  if (!validated.ok || !validated.data) {
    return res.status(400).json({ error: validated.error || 'Invalid form input.' });
  }

  if (checkDuplicateLead(validated.data)) {
    return res.status(409).json({
      error: 'An identical enquiry was already submitted recently. Please wait before resending.',
    });
  }

  // Require real WhatsApp Cloud API + OTP_SECRET + WHATSAPP_VERIFY_NUMBER (no hardcoded personal number, no mock OTP)
  const waConfig = getWhatsAppCloudConfig();
  const otpSecret = cleanEnv(process.env.OTP_SECRET);
  if (!waConfig.isOutboundConfigured || !waConfig.adminNotifyNumber || !otpSecret) {
    return res.status(501).json({
      status: 'whatsapp_api_unconfigured',
      error:
        'Automatic WhatsApp OTP & admin notification requires WHATSAPP_CLOUD_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_VERIFY_NUMBER, and OTP_SECRET in Vercel Environment Variables.',
    });
  }

  const spamAssessment = assessLeadSpam(validated.data, elapsedMs);

  // Generate CSPRNG 6-digit OTP (hashed, never stored in plaintext) + unique leadRef
  const otp = randomInt(100000, 1000000).toString();
  const salt = randomBytes(16).toString('hex');
  const leadRef = `TN-${randomBytes(4).toString('hex').toUpperCase()}`;
  const expiresAtIso = new Date(now + 10 * 60 * 1000).toISOString();

  // Send OTP to the customer's submitted WhatsApp number
  const sendRes = await sendWhatsAppTextMessage(
    phoneCheck.e164,
    [
      'AI CREATIVES TN — WhatsApp Verification',
      '',
      `Your 6-digit verification code is: ${otp}`,
      `Reference: ${leadRef}`,
      '',
      'Enter this code on our website within 10 minutes to verify your enquiry.',
    ].join('\n'),
  );

  if (!sendRes.ok) {
    return res.status(502).json({
      error: sendRes.error || 'Failed to send WhatsApp verification code.',
    });
  }

  // Store pending enquiry in Supabase (hashed/opaque reference only, never plaintext OTP)
  await storeLeadInSupabase({
    name: validated.data.name,
    business_name: validated.data.businessName,
    email: validated.data.email,
    email_verified: false,
    mobile_number: phoneCheck.e164,
    whatsapp_verified: false,
    verification_code: leadRef,
    verification_status: 'pending_whatsapp',
    verification_expires_at: expiresAtIso,
    service_required: validated.data.service,
    project_description: validated.data.description,
    website_or_instagram: validated.data.websiteOrInstagram || null,
    lead_status: 'pending_verification',
    spam_score: spamAssessment.spamScore,
    spam_risk: spamAssessment.riskLevel,
    spam_flags: spamAssessment.spamFlags,
  });

  const challengeToken = signClaims(
    {
      jti: randomBytes(16).toString('hex'),
      leadRef,
      phone: phoneCheck.e164,
      name: validated.data.name,
      businessName: validated.data.businessName,
      email: validated.data.email,
      service: validated.data.service,
      description: validated.data.description,
      websiteOrInstagram: validated.data.websiteOrInstagram,
      spamScore: spamAssessment.spamScore,
      spamRisk: spamAssessment.riskLevel,
      otpHash: hashWhatsAppOtp(otp, salt, otpSecret),
      salt,
      exp: now + 10 * 60 * 1000,
    },
    otpSecret,
  );

  return res.status(200).json({
    status: 'otp_sent',
    challengeToken,
    leadRef,
    phone: phoneCheck.e164,
    expiresInSeconds: 600,
    message: `A 6-digit verification code has been sent to your WhatsApp (${phoneCheck.e164}). Enter it below within 10 minutes to verify your enquiry.`,
  });
}
