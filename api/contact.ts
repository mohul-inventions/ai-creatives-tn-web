import { consumeVerificationProof, normalizePhoneNumber } from './_lib/otp.js';
import {
  checkDuplicate,
  checkRateLimit,
  createVerificationToken,
  validateInquiry,
} from './_lib/verification.js';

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

  const rateCheck = checkRateLimit(ip);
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
  if (!Number.isFinite(loadedAt) || now - loadedAt < 3000 || now - loadedAt > 24 * 60 * 60 * 1000) {
    return res.status(400).json({
      error: 'Submission timing check failed. Please take a moment to review your brief and try again.',
    });
  }

  // Mandatory server-side Mobile OTP verification proof
  const otpSecret = process.env.OTP_SECRET?.trim();
  if (!otpSecret) {
    return res.status(501).json({
      status: 'sms_unconfigured',
      error: 'Mobile OTP verification is not configured on the server yet (missing OTP_SECRET).',
    });
  }

  const countryCode = typeof body.countryCode === 'string' ? body.countryCode : '+91';
  const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber : '';
  const phoneCheck = normalizePhoneNumber(countryCode, mobileNumber);
  if (!phoneCheck.ok || !phoneCheck.e164) {
    return res.status(400).json({ error: phoneCheck.error || 'Invalid mobile number.' });
  }

  const verificationProof =
    typeof body.verificationProof === 'string' ? body.verificationProof.trim() : '';
  if (!verificationProof) {
    return res.status(403).json({
      error: 'Mobile OTP verification is required before submitting your enquiry.',
    });
  }

  const proofCheck = consumeVerificationProof(verificationProof, phoneCheck.e164, otpSecret);
  if (!proofCheck.ok) {
    return res.status(403).json({
      error: proofCheck.error || 'Invalid or expired mobile verification.',
    });
  }

  const validated = validateInquiry(body, phoneCheck.e164);
  if (!validated.ok || !validated.data) {
    return res.status(400).json({ error: validated.error || 'Invalid form input.' });
  }

  if (checkDuplicate(validated.data)) {
    return res.status(409).json({
      error: 'An identical inquiry was already submitted recently. Please wait a few minutes before resending.',
    });
  }

  // Optional: If Resend email-ownership verification is also configured, send confirmation link first
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const verificationSecret = process.env.VERIFICATION_SECRET?.trim();
  const senderEmail =
    process.env.VERIFICATION_FROM_EMAIL?.trim() || 'AI CREATIVES TN <onboarding@resend.dev>';

  if (resendApiKey && verificationSecret) {
    const host =
      (Array.isArray(req.headers['x-forwarded-host'])
        ? req.headers['x-forwarded-host'][0]
        : req.headers['x-forwarded-host']) ||
      (Array.isArray(req.headers.host) ? req.headers.host[0] : req.headers.host) ||
      '';
    const proto =
      (Array.isArray(req.headers['x-forwarded-proto'])
        ? req.headers['x-forwarded-proto'][0]
        : req.headers['x-forwarded-proto']) || 'https';

    const token = createVerificationToken(validated.data, verificationSecret);
    const verifyUrl = `${proto}://${host}/api/verify-inquiry?token=${encodeURIComponent(token)}`;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: senderEmail,
        to: [validated.data.email],
        subject: 'Verify your email to complete your inquiry — AI CREATIVES TN',
        text: [
          `Hi ${validated.data.name},`,
          '',
          `Your mobile number (${validated.data.phone}) is verified. Please click below to confirm your email address and deliver your inquiry:`,
          verifyUrl,
          '',
          'This single-use link expires in 15 minutes.',
        ].join('\n'),
      }),
    });

    if (!emailRes.ok) {
      return res.status(502).json({
        error: 'Could not send the email verification link right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      status: 'verification_sent',
      message: `Mobile verified! A single-use email confirmation link was sent to ${validated.data.email}. Click it within 15 minutes to deliver your inquiry.`,
    });
  }

  // Deliver OTP-verified inquiry through Web3Forms server-side
  const web3formsKey =
    process.env.WEB3FORMS_ACCESS_KEY?.trim() ||
    process.env.VITE_WEB3FORMS_ACCESS_KEY?.trim() ||
    'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac';

  const w3Res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: web3formsKey,
      subject: `[OTP Verified] ${validated.data.service} — ${validated.data.businessName}`,
      from_name: 'AI CREATIVES TN Website',
      name: validated.data.name,
      business_name: validated.data.businessName,
      email: validated.data.email,
      mobile_number: `${validated.data.phone} (OTP Verified)`,
      service: validated.data.service,
      message: validated.data.description,
      botcheck: '',
    }),
  });

  const w3Data = (await w3Res.json().catch(() => null)) as
    | { success?: boolean; message?: string }
    | null;

  if (!w3Res.ok || (w3Data && w3Data.success === false)) {
    return res.status(502).json({
      error: w3Data?.message || 'Failed to deliver verified inquiry via Web3Forms.',
    });
  }

  return res.status(200).json({
    status: 'delivered',
    message:
      'Mobile verified and project brief delivered to AI CREATIVES TN! We will get back to you soon.',
  });
}
