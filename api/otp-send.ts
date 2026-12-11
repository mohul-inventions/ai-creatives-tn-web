import {
  checkOtpSendLimits,
  createOtpChallenge,
  generateSecureOtp,
  normalizePhoneNumber,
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

  const countryCode = typeof body.countryCode === 'string' ? body.countryCode : '+91';
  const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber : '';
  const normalized = normalizePhoneNumber(countryCode, mobileNumber);

  if (!normalized.ok || !normalized.e164) {
    return res.status(400).json({ error: normalized.error || 'Invalid mobile number.' });
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)?.split(',')[0]?.trim() ||
    'unknown';

  const limit = checkOtpSendLimits(ip, normalized.e164);
  if (!limit.allowed) {
    return res.status(429).json({
      error: limit.reason || 'Too many OTP requests.',
      retryAfterSec: limit.retryAfterSec ?? 60,
    });
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  const otpSecret = process.env.OTP_SECRET?.trim();

  if (!accountSid || !authToken || !fromNumber || !otpSecret) {
    return res.status(501).json({
      status: 'sms_unconfigured',
      error:
        'SMS OTP provider is not configured on the server yet. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and OTP_SECRET in Vercel Environment Variables.',
    });
  }

  const otp = generateSecureOtp();
  const challengeToken = createOtpChallenge(normalized.e164, otp, otpSecret);

  const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`, 'utf8').toString('base64');

  const formParams = new URLSearchParams({
    To: normalized.e164,
    From: fromNumber,
    Body: `AI CREATIVES TN verification code: ${otp}. Valid for 5 minutes. Do not share this code.`,
  });

  const smsRes = await fetch(twilioUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formParams.toString(),
  });

  if (!smsRes.ok) {
    const errPayload = (await smsRes.json().catch(() => null)) as { message?: string } | null;
    return res.status(502).json({
      error:
        errPayload?.message ||
        'SMS provider failed to send OTP. Please check your mobile number or try again.',
    });
  }

  return res.status(200).json({
    status: 'otp_sent',
    challengeToken,
    phone: normalized.e164,
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
  });
}
