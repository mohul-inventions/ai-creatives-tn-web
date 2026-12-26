import { createHmac } from 'node:crypto';
import { normalizeAndValidateEmailSyntax } from './otp.js';

export interface VerifiedLeadInput {
  name: string;
  businessName: string;
  email: string;
  mobileNumber?: string;
  service: string;
  description: string;
  websiteOrInstagram: string;
  whatsappOptional: string;
}

export interface SpamAssessment {
  spamScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  spamFlags: string[];
}

const ipSubmitRateMap = new Map<string, number[]>();
const duplicateLeadMap = new Map<string, number>();

export function sanitizeField(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function normalizeWhatsAppPhone(
  countryCode: string,
  rawNumber: string,
): { ok: boolean; e164?: string; error?: string } {
  const cc = countryCode.replace(/[^\d+]/g, '');
  const digits = rawNumber.replace(/\D/g, '');

  if (!cc.startsWith('+') || cc.length < 2 || cc.length > 5) {
    return { ok: false, error: 'Please select a valid country code.' };
  }

  if (cc === '+91') {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        ok: false,
        error: 'Please enter a valid 10-digit Indian WhatsApp mobile number (starting with 6–9).',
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

export function validateLeadQuality(
  raw: Record<string, unknown>,
  verifiedEmail: string,
  mobileNumber?: string,
): { ok: boolean; error?: string; data?: VerifiedLeadInput } {
  const name = sanitizeField(raw.name, 80);
  const businessName = sanitizeField(raw.businessName, 100);
  const service = sanitizeField(raw.service, 100);
  const description = sanitizeField(raw.description, 2500);
  const websiteOrInstagram = sanitizeField(raw.websiteOrInstagram, 200);
  const whatsappOptional = sanitizeField(raw.whatsappOptional, 25);

  const emailCheck = normalizeAndValidateEmailSyntax(verifiedEmail);
  if (!emailCheck.ok || !emailCheck.email) {
    return { ok: false, error: emailCheck.error || 'Invalid email.' };
  }

  if (name.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(name) || !/[a-zA-Z]{2,}/.test(name)) {
    return {
      ok: false,
      error: 'Please enter a valid customer name using letters (at least 2 characters).',
    };
  }

  if (businessName.length < 2) {
    return { ok: false, error: 'Please enter your business or brand name (at least 2 characters).' };
  }

  if (service.length < 2) {
    return { ok: false, error: 'Please select a service.' };
  }

  const alphaNumText = description.replace(/[^a-zA-Z0-9\s]/g, '').trim();
  const words = alphaNumText.split(/\s+/).filter((w) => w.length >= 2);
  const uniqueChars = new Set(alphaNumText.replace(/\s+/g, '').toLowerCase()).size;
  if (alphaNumText.length < 30 || words.length < 5 || uniqueChars < 6) {
    return {
      ok: false,
      error:
        'Please provide a meaningful project description (at least 30 characters and 5 words).',
    };
  }

  if (websiteOrInstagram) {
    const isHttpUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(websiteOrInstagram);
    const isIgHandle = /^@[a-zA-Z0-9._]{2,30}$/.test(websiteOrInstagram);
    if (!isHttpUrl && !isIgHandle) {
      return {
        ok: false,
        error:
          'Website / Instagram URL must start with https:// (or http://) or be an @instagram handle.',
      };
    }
  }

  return {
    ok: true,
    data: {
      name,
      businessName,
      email: emailCheck.email,
      mobileNumber,
      service,
      description,
      websiteOrInstagram,
      whatsappOptional,
    },
  };
}

export function assessLeadSpam(
  data: VerifiedLeadInput,
  elapsedMs: number,
): SpamAssessment {
  const spamFlags: string[] = [];
  let spamScore = 0;

  if (elapsedMs < 6000) {
    spamScore += 25;
    spamFlags.push('fast_form_completion');
  }

  const words = data.description.toLowerCase().split(/\s+/).filter(Boolean);
  const uniqueRatio = words.length > 0 ? new Set(words).size / words.length : 1;
  if (words.length >= 6 && uniqueRatio < 0.45) {
    spamScore += 30;
    spamFlags.push('low_word_diversity');
  }

  if (/https?:\/\//i.test(data.description)) {
    spamScore += 15;
    spamFlags.push('url_inside_description');
  }

  if (/\b(crypto|forex|casino|viagra|seo backlinks|loan)\b/i.test(data.description)) {
    spamScore += 50;
    spamFlags.push('promotional_keywords');
  }

  const riskLevel: SpamAssessment['riskLevel'] =
    spamScore >= 50 ? 'high' : spamScore >= 20 ? 'medium' : 'low';

  return { spamScore, riskLevel, spamFlags };
}

export function checkSubmitRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxSubmissions = 5;

  const timestamps = (ipSubmitRateMap.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxSubmissions) {
    const retryAfterSec = Math.ceil((windowMs - (now - timestamps[0])) / 1000);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  ipSubmitRateMap.set(ip, timestamps);
  return { allowed: true };
}

export function checkDuplicateLead(data: VerifiedLeadInput): boolean {
  const now = Date.now();
  const cooldownMs = 10 * 60 * 1000;

  for (const [k, ts] of duplicateLeadMap.entries()) {
    if (now - ts > cooldownMs) duplicateLeadMap.delete(k);
  }

  const fingerprint = createHmac('sha256', 'lead-dedup')
    .update(`${data.email}|${data.mobileNumber ?? ''}|${data.service}|${data.description}`)
    .digest('hex');

  const prev = duplicateLeadMap.get(fingerprint);
  if (prev && now - prev < cooldownMs) {
    return true;
  }

  duplicateLeadMap.set(fingerprint, now);
  return false;
}

function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.replace(/[\r\n]/g, '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export async function storeLeadInSupabase(record: Record<string, unknown>): Promise<{
  stored: boolean;
  reason?: string;
}> {
  const rawUrl = cleanEnvValue(process.env.SUPABASE_URL);
  const serviceRoleKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!rawUrl || !serviceRoleKey) {
    return { stored: false, reason: 'supabase_unconfigured' };
  }

  let supabaseOrigin: string;
  try {
    supabaseOrigin = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`).origin;
  } catch {
    console.error('[leads] Invalid SUPABASE_URL format.');
    return { stored: false, reason: 'invalid_supabase_url' };
  }

  try {
    const res = await fetch(`${supabaseOrigin}/rest/v1/leads`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(record),
    });

    if (!res.ok) {
      return { stored: false, reason: `supabase_http_${res.status}` };
    }
    return { stored: true };
  } catch {
    return { stored: false, reason: 'supabase_network_error' };
  }
}
