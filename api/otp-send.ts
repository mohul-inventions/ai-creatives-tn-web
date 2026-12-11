import {
  checkOtpSendLimits,
  createVerifySessionChallenge,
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
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
  const otpSecret = process.env.OTP_SECRET?.trim();

  if (!accountSid || !authToken || !verifyServiceSid || !otpSecret) {
    return res.status(501).json({
      status: 'sms_unconfigured',
      error:
        'Twilio Verify is not configured on the server yet. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID, and OTP_SECRET in Vercel Environment Variables.',
    });
  }

  const twilioVerifyUrl = `https://verify.twilio.com/v2/Services/${encodeURIComponent(verifyServiceSid)}/Verifications`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`, 'utf8').toString('base64');

  const formParams = new URLSearchParams({
    To: normalized.e164,
    Channel: 'sms',
  });

  const smsRes = await fetch(twilioVerifyUrl, {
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
        'Twilio Verify failed to send OTP. Please check your mobile number or Twilio configuration.',
    });
  }

  const challengeToken = createVerifySessionChallenge(normalized.e164, otpSecret);

  return res.status(200).json({
    status: 'otp_sent',
    challengeToken,
    phone: normalized.e164,
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
  });
}
