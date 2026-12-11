import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

interface OtpChallengeClaims {
  jti: string;
  phone: string;
  otpHash: string;
  salt: string;
  exp: number;
}

interface VerificationProofClaims {
  jti: string;
  phone: string;
  exp: number;
}

const ipSendRateMap = new Map<string, number[]>();
const phoneSendRateMap = new Map<string, number[]>();
const phoneLastSentMap = new Map<string, number>();
const attemptCountMap = new Map<string, number>();
const usedChallengeIds = new Map<string, number>();
const usedProofIds = new Map<string, number>();

export function normalizePhoneNumber(countryCode: string, rawNumber: string): {
  ok: boolean;
  e164?: string;
  error?: string;
} {
  const cc = countryCode.replace(/[^\d+]/g, '');
  const digits = rawNumber.replace(/\D/g, '');

  if (!cc.startsWith('+') || cc.length < 2 || cc.length > 5) {
    return { ok: false, error: 'Please select a valid country code.' };
  }

  if (cc === '+91') {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        ok: false,
        error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).',
      };
    }
    return { ok: true, e164: `+91${digits}` };
  }

  const combined = `${cc}${digits}`;
  if (!/^\+[1-9]\d{7,14}$/.test(combined)) {
    return { ok: false, error: 'Please enter a valid mobile number with country code.' };
  }
  return { ok: true, e164: combined };
}

export function checkOtpSendLimits(
  ip: string,
  phone: string,
): { allowed: boolean; retryAfterSec?: number; reason?: string } {
  const now = Date.now();

  // 60-second resend cooldown per phone number
  const lastSent = phoneLastSentMap.get(phone);
  if (lastSent && now - lastSent < 60_000) {
    const retryAfterSec = Math.ceil((60_000 - (now - lastSent)) / 1000);
    return {
      allowed: false,
      retryAfterSec,
      reason: `Please wait ${retryAfterSec}s before requesting a new OTP.`,
    };
  }

  const windowMs = 15 * 60 * 1000;
  const maxPerWindow = 5;

  const ipTimestamps = (ipSendRateMap.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (ipTimestamps.length >= maxPerWindow) {
    const retryAfterSec = Math.ceil((windowMs - (now - ipTimestamps[0])) / 1000);
    return {
      allowed: false,
      retryAfterSec,
      reason: 'Too many OTP requests from this network. Please try again later.',
    };
  }

  const phoneTimestamps = (phoneSendRateMap.get(phone) ?? []).filter((t) => now - t < windowMs);
  if (phoneTimestamps.length >= maxPerWindow) {
    const retryAfterSec = Math.ceil((windowMs - (now - phoneTimestamps[0])) / 1000);
    return {
      allowed: false,
      retryAfterSec,
      reason: 'Too many OTP requests for this mobile number. Please try again later.',
    };
  }

  ipTimestamps.push(now);
  phoneTimestamps.push(now);
  ipSendRateMap.set(ip, ipTimestamps);
  phoneSendRateMap.set(phone, phoneTimestamps);
  phoneLastSentMap.set(phone, now);

  return { allowed: true };
}

export function generateSecureOtp(): string {
  return randomInt(100000, 1000000).toString();
}

function hashOtp(otp: string, salt: string, secret: string): string {
  return createHmac('sha256', secret).update(`${salt}:${otp}`).digest('hex');
}

function signPayload(data: unknown, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(token: string, secret: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function createOtpChallenge(phone: string, otp: string, secret: string): string {
  const salt = randomBytes(16).toString('hex');
  const claims: OtpChallengeClaims = {
    jti: randomBytes(16).toString('hex'),
    phone,
    otpHash: hashOtp(otp, salt, secret),
    salt,
    exp: Date.now() + 5 * 60 * 1000, // 5 minutes
  };
  return signPayload(claims, secret);
}

export function verifyOtpChallenge(
  challengeToken: string,
  otpInput: string,
  secret: string,
): { ok: boolean; error?: string; code?: string; proofToken?: string; phone?: string } {
  const claims = verifySignedPayload<OtpChallengeClaims>(challengeToken, secret);
  if (!claims) {
    return { ok: false, code: 'INVALID_CHALLENGE', error: 'Invalid OTP session. Please request a new OTP.' };
  }

  const now = Date.now();
  for (const [id, exp] of usedChallengeIds.entries()) {
    if (now > exp) usedChallengeIds.delete(id);
  }

  if (usedChallengeIds.has(claims.jti)) {
    return {
      ok: false,
      code: 'OTP_USED',
      error: 'This OTP has already been used. Please request a new OTP.',
    };
  }

  if (now > claims.exp) {
    return {
      ok: false,
      code: 'OTP_EXPIRED',
      error: 'Your OTP has expired (5-minute limit). Please click Resend OTP.',
    };
  }

  const attempts = (attemptCountMap.get(claims.jti) ?? 0) + 1;
  if (attempts > 5) {
    usedChallengeIds.set(claims.jti, claims.exp);
    return {
      ok: false,
      code: 'MAX_ATTEMPTS',
      error: 'Maximum 5 verification attempts exceeded. Please request a new OTP.',
    };
  }
  attemptCountMap.set(claims.jti, attempts);

  const cleanOtp = otpInput.replace(/\D/g, '');
  if (cleanOtp.length !== 6) {
    return {
      ok: false,
      code: 'INVALID_OTP',
      error: `Please enter the 6-digit OTP. (${5 - attempts} attempts remaining)`,
    };
  }

  const expectedHash = hashOtp(cleanOtp, claims.salt, secret);
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(claims.otpHash, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    const remaining = 5 - attempts;
    if (remaining <= 0) {
      usedChallengeIds.set(claims.jti, claims.exp);
      return {
        ok: false,
        code: 'MAX_ATTEMPTS',
        error: 'Incorrect OTP. Maximum attempts reached — please request a new OTP.',
      };
    }
    return {
      ok: false,
      code: 'INVALID_OTP',
      error: `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  // Mark challenge single-use
  usedChallengeIds.set(claims.jti, claims.exp);

  const proofClaims: VerificationProofClaims = {
    jti: randomBytes(16).toString('hex'),
    phone: claims.phone,
    exp: Date.now() + 15 * 60 * 1000, // 15 min to submit verified enquiry
  };

  return {
    ok: true,
    phone: claims.phone,
    proofToken: signPayload(proofClaims, secret),
  };
}

export function consumeVerificationProof(
  proofToken: string,
  expectedPhone: string,
  secret: string,
): { ok: boolean; error?: string } {
  const claims = verifySignedPayload<VerificationProofClaims>(proofToken, secret);
  if (!claims) {
    return { ok: false, error: 'Invalid mobile verification proof. Please verify your number again.' };
  }

  const now = Date.now();
  for (const [id, exp] of usedProofIds.entries()) {
    if (now > exp) usedProofIds.delete(id);
  }

  if (usedProofIds.has(claims.jti)) {
    return { ok: false, error: 'This mobile verification session has already been used.' };
  }

  if (now > claims.exp) {
    return { ok: false, error: 'Mobile verification expired. Please verify your number again.' };
  }

  if (claims.phone !== expectedPhone) {
    return { ok: false, error: 'Mobile number does not match the verified number.' };
  }

  usedProofIds.set(claims.jti, claims.exp);
  return { ok: true };
}
