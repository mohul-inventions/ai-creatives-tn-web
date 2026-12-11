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

  const validated = validateInquiry(body);
  if (!validated.ok || !validated.data) {
    return res.status(400).json({ error: validated.error || 'Invalid form input.' });
  }

  if (checkDuplicate(validated.data)) {
    return res.status(409).json({
      error: 'An identical inquiry was already submitted recently. Please wait a few minutes before resending.',
    });
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const verificationSecret = process.env.VERIFICATION_SECRET?.trim();
  const senderEmail = process.env.VERIFICATION_FROM_EMAIL?.trim() || 'AI CREATIVES TN <onboarding@resend.dev>';

  if (!resendApiKey || !verificationSecret) {
    return res.status(501).json({
      status: 'verification_unavailable',
      error:
        'Server-side email ownership verification is not configured yet (missing RESEND_API_KEY and VERIFICATION_SECRET).',
    });
  }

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
      subject: 'Verify your email to submit your inquiry — AI CREATIVES TN',
      text: [
        `Hi ${validated.data.name},`,
        '',
        'Please confirm your email address to deliver your project inquiry to AI CREATIVES TN:',
        verifyUrl,
        '',
        'This single-use link expires in 15 minutes. If you did not submit this inquiry, you can ignore this email.',
      ].join('\n'),
    }),
  });

  if (!emailRes.ok) {
    return res.status(502).json({
      error: 'Could not send the verification email right now. Please try again shortly.',
    });
  }

  return res.status(200).json({
    status: 'verification_sent',
    message: `A single-use verification link has been sent to ${validated.data.email}. Click it within 15 minutes to deliver your inquiry to AI CREATIVES TN.`,
  });
}
