import {
  issueVerificationProof,
  markChallengeFailure,
  validateVerifySessionBeforeCheck,
} from './_lib/otp.js';

interface VercelReq {
  method?: string;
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

  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
  const otpSecret = process.env.OTP_SECRET?.trim();

  if (!accountSid || !authToken || !verifyServiceSid || !otpSecret) {
    return res.status(501).json({
      error:
        'Twilio Verify is not configured on the server (missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID, or OTP_SECRET).',
    });
  }

  const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
    string,
    unknown
  >;
  const challengeToken = typeof body.challengeToken === 'string' ? body.challengeToken : '';
  const otp = typeof body.otp === 'string' ? body.otp : '';

  if (!challengeToken || !otp) {
    return res.status(400).json({ error: 'OTP challenge token and 6-digit code are required.' });
  }

  const sessionCheck = validateVerifySessionBeforeCheck(challengeToken, otpSecret);
  if (!sessionCheck.ok || !sessionCheck.claims || !sessionCheck.attemptsUsed) {
    return res.status(400).json({
      verified: false,
      code: sessionCheck.code || 'INVALID_CHALLENGE',
      error: sessionCheck.error || 'OTP session is invalid or expired.',
    });
  }

  const cleanOtp = otp.replace(/\D/g, '');
  if (cleanOtp.length < 4 || cleanOtp.length > 8) {
    const failure = markChallengeFailure(sessionCheck.claims, sessionCheck.attemptsUsed);
    return res.status(400).json({
      verified: false,
      code: failure.code,
      error: failure.error,
    });
  }

  const twilioCheckUrl = `https://verify.twilio.com/v2/Services/${encodeURIComponent(verifyServiceSid)}/VerificationCheck`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`, 'utf8').toString('base64');

  const formParams = new URLSearchParams({
    To: sessionCheck.claims.phone,
    Code: cleanOtp,
  });

  const verifyRes = await fetch(twilioCheckUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formParams.toString(),
  });

  const verifyData = (await verifyRes.json().catch(() => null)) as
    | { status?: string; valid?: boolean; message?: string }
    | null;

  if (!verifyRes.ok) {
    if (verifyRes.status === 404) {
      return res.status(400).json({
        verified: false,
        code: 'OTP_EXPIRED',
        error: 'OTP verification expired or not found. Please click Resend OTP.',
      });
    }
    return res.status(502).json({
      verified: false,
      error: verifyData?.message || 'Twilio Verify check failed. Please try again.',
    });
  }

  if (verifyData?.status !== 'approved' || verifyData?.valid !== true) {
    const failure = markChallengeFailure(sessionCheck.claims, sessionCheck.attemptsUsed);
    return res.status(400).json({
      verified: false,
      code: failure.code,
      error: failure.error,
    });
  }

  const verificationProof = issueVerificationProof(sessionCheck.claims, otpSecret);

  return res.status(200).json({
    verified: true,
    verificationProof,
    phone: sessionCheck.claims.phone,
  });
}
