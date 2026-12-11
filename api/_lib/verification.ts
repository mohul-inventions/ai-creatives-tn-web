import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export interface InquiryPayload {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  service: string;
  description: string;
}

interface TokenClaims {
  jti: string;
  exp: number;
  payload: InquiryPayload;
}

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'domain.com',
  'test.com',
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'yopmail.com',
  'trashmail.com',
]);

// Ephemeral in-memory stores (effective per warm serverless instance)
const ipRateMap = new Map<string, number[]>();
const duplicateMap = new Map<string, number>();
const usedTokenIds = new Map<string, number>();

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function validateInquiry(
  raw: Record<string, unknown>,
  verifiedPhone: string,
): {
  ok: boolean;
  error?: string;
  data?: InquiryPayload;
} {
  const name = sanitizeText(raw.name, 80);
  const businessName = sanitizeText(raw.businessName, 100);
  const email = sanitizeText(raw.email, 150).toLowerCase();
  const service = sanitizeText(raw.service, 100);
  const description = sanitizeText(raw.description, 2000);

  if (name.length < 2) {
    return { ok: false, error: 'Please enter a valid name (at least 2 characters).' };
  }
  if (businessName.length < 1) {
    return { ok: false, error: 'Please enter your business or brand name.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const domain = email.split('@')[1] ?? '';
  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    return {
      ok: false,
      error: 'Please use a real business or personal email address (disposable/example domains are blocked).',
    };
  }

  if (service.length < 2) {
    return { ok: false, error: 'Please select a valid service.' };
  }
  if (description.length < 15) {
    return { ok: false, error: 'Project description must be at least 15 characters.' };
  }

  return {
    ok: true,
    data: { name, businessName, email, phone: verifiedPhone, service, description },
  };
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 5;

  const timestamps = (ipRateMap.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    ipRateMap.set(ip, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  ipRateMap.set(ip, timestamps);
  return { allowed: true };
}

export function checkDuplicate(data: InquiryPayload): boolean {
  const now = Date.now();
  const cooldownMs = 5 * 60 * 1000;

  for (const [k, ts] of duplicateMap.entries()) {
    if (now - ts > cooldownMs) duplicateMap.delete(k);
  }

  const fingerprint = createHmac('sha256', 'dedup')
    .update(`${data.email}|${data.service}|${data.description}`)
    .digest('hex');

  const prev = duplicateMap.get(fingerprint);
  if (prev && now - prev < cooldownMs) {
    return true;
  }

  duplicateMap.set(fingerprint, now);
  return false;
}

function encodeBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function decodeBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function createVerificationToken(payload: InquiryPayload, secret: string): string {
  const claims: TokenClaims = {
    jti: randomUUID(),
    exp: Date.now() + 15 * 60 * 1000, // 15 minutes
    payload,
  };
  const encoded = encodeBase64Url(JSON.stringify(claims));
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAndConsumeToken(
  token: string,
  secret: string,
): { ok: boolean; error?: string; payload?: InquiryPayload } {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { ok: false, error: 'Invalid verification token format.' };
  }

  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false, error: 'Verification token signature is invalid.' };
  }

  let claims: TokenClaims;
  try {
    claims = JSON.parse(decodeBase64Url(encoded)) as TokenClaims;
  } catch {
    return { ok: false, error: 'Malformed verification token payload.' };
  }

  if (!claims.exp || Date.now() > claims.exp) {
    return { ok: false, error: 'Verification link has expired. Please submit your inquiry again.' };
  }

  // Prune expired jtis and enforce single-use
  const now = Date.now();
  for (const [id, exp] of usedTokenIds.entries()) {
    if (now > exp) usedTokenIds.delete(id);
  }

  if (usedTokenIds.has(claims.jti)) {
    return { ok: false, error: 'This verification link has already been used.' };
  }

  usedTokenIds.set(claims.jti, claims.exp);
  return { ok: true, payload: claims.payload };
}
