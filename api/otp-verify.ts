import { verifyEmailOtpChallenge } from './_lib/otp.js';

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

  const otpSecret = process.env.OTP_SECRET?.trim();
  if (!otpSecret) {
    return res.status(501).json({
      error: 'OTP_SECRET is not configured on the server.',
    });
  }

  const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
    string,
    unknown
  >;
  const challengeToken = typeof body.challengeToken === 'string' ? body.challengeToken : '';
  const otp = typeof body.otp === 'string' ? body.otp : '';

  if (!challengeToken || !otp) {
    return res.status(400).json({ error: 'OTP session token and 6-digit code are required.' });
  }

  const result = verifyEmailOtpChallenge(challengeToken, otp, otpSecret);
  if (!result.ok || !result.proofToken || !result.email) {
    return res.status(400).json({
      verified: false,
      code: result.code || 'INVALID_OTP',
      error: result.error || 'OTP verification failed.',
    });
  }

  return res.status(200).json({
    verified: true,
    verificationProof: result.proofToken,
    email: result.email,
    verifiedAt: result.verifiedAt,
  });
}
