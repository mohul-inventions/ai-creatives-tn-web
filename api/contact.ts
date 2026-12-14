import {
  assessLeadSpam,
  checkDuplicateLead,
  checkSubmitRateLimit,
  storeLeadInSupabase,
  validateLeadQuality,
} from './_lib/leads.js';
import {
  consumeEmailVerificationProof,
  normalizeAndValidateEmailSyntax,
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

  // Honeypot check
  if (typeof body.botcheck === 'string' && body.botcheck.trim().length > 0) {
    return res.status(400).json({ error: 'Spam check triggered.' });
  }

  // Minimum submission-time check (3 seconds)
  const loadedAt = Number(body.formLoadedAt);
  const now = Date.now();
  const elapsedMs = now - loadedAt;
  if (!Number.isFinite(loadedAt) || elapsedMs < 3000 || elapsedMs > 24 * 60 * 60 * 1000) {
    return res.status(400).json({
      error: 'Submission timing check failed. Please take a moment to review your brief and try again.',
    });
  }

  // Optional server-side Cloudflare Turnstile check
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
    const captchaCheck = await verifyTurnstileToken(turnstileToken, ip, turnstileSecret);
    if (!captchaCheck.ok) {
      return res.status(400).json({ error: captchaCheck.error || 'CAPTCHA verification failed.' });
    }
  }

  // Mandatory server-side Email OTP verification proof
  const otpSecret = process.env.OTP_SECRET?.trim();
  if (!otpSecret) {
    return res.status(501).json({
      status: 'email_otp_unconfigured',
      error: 'Email OTP verification is not configured on the server yet (missing OTP_SECRET).',
    });
  }

  const emailSyntax = normalizeAndValidateEmailSyntax(body.email);
  if (!emailSyntax.ok || !emailSyntax.email) {
    return res.status(400).json({ error: emailSyntax.error || 'Invalid email address.' });
  }

  const verificationProof =
    typeof body.verificationProof === 'string' ? body.verificationProof.trim() : '';
  if (!verificationProof) {
    return res.status(403).json({
      error: 'Email OTP verification is required before submitting your enquiry.',
    });
  }

  const proofCheck = consumeEmailVerificationProof(verificationProof, emailSyntax.email, otpSecret);
  if (!proofCheck.ok || !proofCheck.verifiedAt) {
    return res.status(403).json({
      error: proofCheck.error || 'Invalid or expired email verification.',
    });
  }

  // Lead quality validation
  const validated = validateLeadQuality(body, emailSyntax.email);
  if (!validated.ok || !validated.data) {
    return res.status(400).json({ error: validated.error || 'Invalid form input.' });
  }

  if (checkDuplicateLead(validated.data)) {
    return res.status(409).json({
      error: 'An identical enquiry was already submitted recently. Please wait before resending.',
    });
  }

  const spamAssessment = assessLeadSpam(validated.data, elapsedMs);

  // Store lead privately in Supabase if configured
  const dbResult = await storeLeadInSupabase({
    name: validated.data.name,
    business_name: validated.data.businessName,
    email: validated.data.email,
    email_verified: true,
    verified_at: proofCheck.verifiedAt,
    service_required: validated.data.service,
    project_description: validated.data.description,
    website_or_instagram: validated.data.websiteOrInstagram || null,
    whatsapp_optional: validated.data.whatsappOptional || null,
    lead_status: 'new',
    spam_score: spamAssessment.spamScore,
    spam_risk: spamAssessment.riskLevel,
    spam_flags: spamAssessment.spamFlags,
  });

  // Deliver verified enquiry to agency inbox (Web3Forms + optional Resend copy)
  const web3formsKey =
    process.env.WEB3FORMS_ACCESS_KEY?.trim() ||
    process.env.VITE_WEB3FORMS_ACCESS_KEY?.trim() ||
    'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac';

  const w3Res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: web3formsKey,
      subject: `[Email OTP Verified] ${validated.data.service} — ${validated.data.businessName}`,
      from_name: 'AI CREATIVES TN Website',
      name: validated.data.name,
      business_name: validated.data.businessName,
      email: `${validated.data.email} (OTP Verified)`,
      service: validated.data.service,
      website_or_instagram: validated.data.websiteOrInstagram || 'Not provided',
      whatsapp_optional: validated.data.whatsappOptional || 'Not provided',
      spam_risk: `${spamAssessment.riskLevel} (score ${spamAssessment.spamScore})`,
      message: validated.data.description,
      botcheck: '',
    }),
  });

  const w3Data = (await w3Res.json().catch(() => null)) as
    | { success?: boolean; message?: string }
    | null;

  if (!w3Res.ok || (w3Data && w3Data.success === false)) {
    return res.status(502).json({
      error: w3Data?.message || 'Email verified, but delivery to agency inbox failed.',
    });
  }

  return res.status(200).json({
    status: 'delivered',
    leadStored: dbResult.stored,
    message:
      'Email verified and project brief delivered to AI CREATIVES TN! We will get back to you soon.',
  });
}
