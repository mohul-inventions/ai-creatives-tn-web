import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { resolve4, resolve6, resolveMx } from 'node:dns/promises';

interface EmailOtpChallengeClaims {
  jti: string;
  email: string;
  otpHash: string;
  salt: string;
  exp: number;
}

interface EmailVerificationProofClaims {
  jti: string;
  email: string;
  verifiedAt: string;
  exp: number;
}

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  'burnermail.io',
  'dispostable.com',
  'domain.com',
  'dropmail.me',
  'emailondeck.com',
  'example.com',
  'example.net',
  'example.org',
  'fakeinbox.com',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'harakirimail.com',
  'inboxbear.com',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'mytemp.email',
  'sharklasers.com',
  'spam4.me',
  'spamgourmet.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.net',
  'tempmailo.com',
  'test.com',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

// Ephemeral per-instance stores (paired with signed HMAC tokens)
const ipSendRateMap = new Map<string, number[]>();
const emailSendRateMap = new Map<string, number[]>();
const emailLastSentMap = new Map<string, number>();
const attemptCountMap = new Map<string, number>();
const usedChallengeIds = new Map<string, number>();
const usedProofIds = new Map<string, number>();

export function normalizeAndValidateEmailSyntax(rawEmail: unknown): {
  ok: boolean;
  email?: string;
  domain?: string;
  error?: string;
} {
  if (typeof rawEmail !== 'string') {
    return { ok: false, error: 'Email address is required.' };
  }

  const email = rawEmail.trim().toLowerCase().slice(0, 150);
  const syntaxRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

  if (!syntaxRegex.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1] || parts[1].length > 120) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const domain = parts[1];
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      ok: false,
      error:
        'Temporary or disposable email addresses are not accepted. Please use a real personal or business email (e.g., Gmail, Outlook, Yahoo, or your company domain).',
    };
  }

  return { ok: true, email, domain };
}

export async function verifyEmailDomainMx(domain: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    const mxRecords = await resolveMx(domain);
    const validMx = mxRecords.filter((r) => r.exchange && r.exchange.trim().length > 0);
    if (validMx.length > 0) {
      return { ok: true };
    }
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'ENOTFOUND' || code === 'NXDOMAIN') {
      return {
        ok: false,
        error: `The email domain "${domain}" does not exist. Please check for typos.`,
      };
    }
    // If DNS lookup temporarily timed out (ETIMEOUT/SERVFAIL), allow through rather than false-blocking
    if (code === 'ETIMEOUT' || code === 'ESERVFAIL' || code === 'EAI_AGAIN') {
      return { ok: true };
    }
  }

  // RFC 5321 fallback: if no explicit MX record, check if domain resolves A/AAAA
  try {
    const [v4, v6] = await Promise.allSettled([resolve4(domain), resolve6(domain)]);
    const hasA = v4.status === 'fulfilled' && v4.value.length > 0;
    const hasAAAA = v6.status === 'fulfilled' && v6.value.length > 0;
    if (hasA || hasAAAA) {
      return { ok: true };
    }
  } catch {
    // ignore
  }

  return {
    ok: false,
    error: `The domain "${domain}" has no valid mail (MX) records and cannot receive emails.`,
  };
}

export function checkEmailOtpSendLimits(
  ip: string,
  email: string,
): { allowed: boolean; retryAfterSec?: number; reason?: string } {
  const now = Date.now();

  const lastSent = emailLastSentMap.get(email);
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
      reason: 'Too many OTP requests from this network. Please try again in a few minutes.',
    };
  }

  const emailTimestamps = (emailSendRateMap.get(email) ?? []).filter((t) => now - t < windowMs);
  if (emailTimestamps.length >= maxPerWindow) {
    const retryAfterSec = Math.ceil((windowMs - (now - emailTimestamps[0])) / 1000);
    return {
      allowed: false,
      retryAfterSec,
      reason: 'Too many OTP requests for this email address. Please try again later.',
    };
  }

  ipTimestamps.push(now);
  emailTimestamps.push(now);
  ipSendRateMap.set(ip, ipTimestamps);
  emailSendRateMap.set(email, emailTimestamps);
  emailLastSentMap.set(email, now);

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

export function createEmailOtpChallenge(email: string, otp: string, secret: string): string {
  const salt = randomBytes(16).toString('hex');
  const claims: EmailOtpChallengeClaims = {
    jti: randomBytes(16).toString('hex'),
    email,
    otpHash: hashOtp(otp, salt, secret),
    salt,
    exp: Date.now() + 5 * 60 * 1000, // 5 minutes
  };
  return signPayload(claims, secret);
}

export function verifyEmailOtpChallenge(
  challengeToken: string,
  otpInput: string,
  secret: string,
): {
  ok: boolean;
  error?: string;
  code?: string;
  proofToken?: string;
  email?: string;
  verifiedAt?: string;
} {
  const claims = verifySignedPayload<EmailOtpChallengeClaims>(challengeToken, secret);
  if (!claims) {
    return {
      ok: false,
      code: 'INVALID_CHALLENGE',
      error: 'Invalid OTP session. Please request a new OTP.',
    };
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
    const remaining = 5 - attempts;
    return {
      ok: false,
      code: 'INVALID_OTP',
      error: `Please enter the 6-digit OTP. (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`,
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
        error: 'Incorrect OTP. Maximum 5 attempts reached — please request a new OTP.',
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

  const verifiedAt = new Date().toISOString();
  const proofClaims: EmailVerificationProofClaims = {
    jti: randomBytes(16).toString('hex'),
    email: claims.email,
    verifiedAt,
    exp: Date.now() + 15 * 60 * 1000, // 15 minutes to submit verified enquiry
  };

  return {
    ok: true,
    email: claims.email,
    verifiedAt,
    proofToken: signPayload(proofClaims, secret),
  };
}

export function consumeEmailVerificationProof(
  proofToken: string,
  expectedEmail: string,
  secret: string,
): { ok: boolean; verifiedAt?: string; error?: string } {
  const claims = verifySignedPayload<EmailVerificationProofClaims>(proofToken, secret);
  if (!claims) {
    return {
      ok: false,
      error: 'Invalid email verification proof. Please verify your email via OTP again.',
    };
  }

  const now = Date.now();
  for (const [id, exp] of usedProofIds.entries()) {
    if (now > exp) usedProofIds.delete(id);
  }

  if (usedProofIds.has(claims.jti)) {
    return { ok: false, error: 'This verification session has already been used.' };
  }

  if (now > claims.exp) {
    return { ok: false, error: 'Email verification expired. Please verify your email again.' };
  }

  if (claims.email !== expectedEmail) {
    return { ok: false, error: 'Submitted email does not match the verified email address.' };
  }

  usedProofIds.set(claims.jti, claims.exp);
  return { ok: true, verifiedAt: claims.verifiedAt };
}

export async function verifyTurnstileToken(
  token: string,
  ip: string,
  secretKey: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!token) {
    return { ok: false, error: 'Please complete the security CAPTCHA check.' };
  }

  try {
    const formData = new URLSearchParams({
      secret: secretKey,
      response: token,
      remoteip: ip,
    });

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });

    const data = (await res.json().catch(() => null)) as
      | { success?: boolean; 'error-codes'?: string[] }
      | null;

    if (!res.ok || !data?.success) {
      return {
        ok: false,
        error: 'CAPTCHA verification failed. Please refresh the check and try again.',
      };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not verify CAPTCHA right now. Please try again.' };
  }
}
