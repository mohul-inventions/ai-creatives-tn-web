import {
  checkEmailOtpSendLimits,
  createEmailOtpChallenge,
  generateSecureOtp,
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

  const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
    string,
    unknown
  >;

  const forwardedFor = req.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)?.split(',')[0]?.trim() ||
    'unknown';

  // Optional Cloudflare Turnstile verification before issuing OTP
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
    const captchaCheck = await verifyTurnstileToken(turnstileToken, ip, turnstileSecret);
    if (!captchaCheck.ok) {
      return res.status(400).json({ error: captchaCheck.error || 'CAPTCHA verification failed.' });
    }
  }

  // 1. Validate email syntax and block disposable providers
  const syntaxCheck = normalizeAndValidateEmailSyntax(body.email);
  if (!syntaxCheck.ok || !syntaxCheck.email || !syntaxCheck.domain) {
    return res.status(400).json({ error: syntaxCheck.error || 'Invalid email address.' });
  }

  // 2. Check domain DNS / MX records
  const mxCheck = await verifyEmailDomainMx(syntaxCheck.domain);
  if (!mxCheck.ok) {
    return res.status(400).json({ error: mxCheck.error || 'Invalid email domain.' });
  }

  // 3. Enforce IP & email rate limits + 60s resend cooldown
  const limit = checkEmailOtpSendLimits(ip, syntaxCheck.email);
  if (!limit.allowed) {
    return res.status(429).json({
      error: limit.reason || 'Too many OTP requests.',
      retryAfterSec: limit.retryAfterSec ?? 60,
    });
  }

  // 4. Require real email delivery credentials (never mock or return OTP)
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const otpSecret = process.env.OTP_SECRET?.trim();
  const fromEmail =
    process.env.VERIFICATION_FROM_EMAIL?.trim() || 'AI CREATIVES TN <onboarding@resend.dev>';

  if (!resendApiKey || !otpSecret) {
    return res.status(501).json({
      status: 'email_otp_unconfigured',
      error:
        'Email OTP delivery is not configured on the server yet (missing RESEND_API_KEY and OTP_SECRET in Vercel Environment Variables).',
    });
  }

  // 5. Generate CSPRNG 6-digit OTP & signed 5-minute challenge token (OTP hashed, never plaintext)
  const otp = generateSecureOtp();
  const challengeToken = createEmailOtpChallenge(syntaxCheck.email, otp, otpSecret);

  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [syntaxCheck.email],
      subject: 'Your Verification Code — AI CREATIVES TN',
      text: [
        'AI CREATIVES TN — Email Verification',
        '',
        `Your 6-digit verification code is: ${otp}`,
        '',
        'This code expires in 5 minutes and can only be used once.',
        'If you did not request this code, you can safely ignore this email.',
      ].join('\n'),
    }),
  });

  if (!emailRes.ok) {
    const errBody = (await emailRes.json().catch(() => null)) as { message?: string } | null;
    return res.status(502).json({
      error:
        errBody?.message ||
        'Email provider could not deliver the OTP right now. Please verify your email address or try again.',
    });
  }

  return res.status(200).json({
    status: 'otp_sent',
    challengeToken,
    email: syntaxCheck.email,
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
  });
}
