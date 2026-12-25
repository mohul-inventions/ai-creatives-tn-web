import { randomBytes } from 'node:crypto';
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

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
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

  const spamAssessment = assessLeadSpam(validated.data, elapsedMs);

  // Single-use CSPRNG verification token expiring in 10 minutes
  const verificationCode = `TN-${randomBytes(4).toString('hex').toUpperCase()}`;
  const expiresAtIso = new Date(now + 10 * 60 * 1000).toISOString();

  // Store pending enquiry in Supabase if configured (never marked verified automatically)
  const dbResult = await storeLeadInSupabase({
    name: validated.data.name,
    business_name: validated.data.businessName,
    email: validated.data.email,
    email_verified: false,
    mobile_number: phoneCheck.e164,
    whatsapp_verified: false,
    verification_code: verificationCode,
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

  // Notify agency inbox with PENDING status & code so admin can cross-check incoming WhatsApp
  const web3formsKey =
    process.env.WEB3FORMS_ACCESS_KEY?.trim() ||
    process.env.VITE_WEB3FORMS_ACCESS_KEY?.trim() ||
    'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac';

  await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: web3formsKey,
      subject: `[PENDING WHATSAPP VERIFICATION: ${verificationCode}] ${validated.data.service} — ${validated.data.businessName}`,
      from_name: 'AI CREATIVES TN Website',
      verification_status: 'PENDING MANUAL WHATSAPP CHECK (DO NOT PROCESS UNTIL CONFIRMED)',
      expected_verification_code: verificationCode,
      code_expires_at: expiresAtIso,
      submitted_mobile: phoneCheck.e164,
      name: validated.data.name,
      business_name: validated.data.businessName,
      email: validated.data.email,
      service: validated.data.service,
      website_or_instagram: validated.data.websiteOrInstagram || 'Not provided',
      spam_risk: `${spamAssessment.riskLevel} (score ${spamAssessment.spamScore})`,
      message: validated.data.description,
      botcheck: '',
    }),
  }).catch(() => null);

  // Official personal WhatsApp Messenger receiver configured via server env var (fallback for immediate continuity)
  const receiverDigits = (process.env.WHATSAPP_VERIFY_NUMBER?.trim() || '916381761164').replace(
    /\D/g,
    '',
  );

  const prefilledText = [
    `Hello AI CREATIVES TN, please verify my project enquiry.`,
    `Verification Code: ${verificationCode}`,
    `Name: ${validated.data.name}`,
    `Business: ${validated.data.businessName}`,
    `Service: ${validated.data.service}`,
  ].join('\n');

  const whatsappUrl = `https://wa.me/${receiverDigits}?text=${encodeURIComponent(prefilledText)}`;

  return res.status(200).json({
    status: 'pending_whatsapp',
    verificationCode,
    expiresInSeconds: 600,
    expiresAt: expiresAtIso,
    whatsappUrl,
    leadStored: dbResult.stored,
    message:
      'Enquiry recorded as PENDING. Click "Verify via WhatsApp" and send the pre-filled message within 10 minutes so our team can confirm your mobile number.',
  });
}
