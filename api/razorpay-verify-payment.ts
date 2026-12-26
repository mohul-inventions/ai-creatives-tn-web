import { createHmac, timingSafeEqual } from 'node:crypto';
import { sanitizeField } from './_lib/leads.js';
import { PACKAGE_CATALOG } from './_lib/packages.js';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

function cleanEnv(value: string | undefined): string {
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

function normalizeSupabaseUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).origin;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
    if (!keySecret) {
      return res.status(501).json({ error: 'RAZORPAY_KEY_SECRET is not configured on the server.' });
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
      string,
      unknown
    >;

    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId =
      typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature =
      typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';
    const packageId = typeof body.packageId === 'string' ? body.packageId.trim() : '';

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ verified: false, error: 'Missing Razorpay payment fields.' });
    }

    const expectedSig = createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const a = Buffer.from(signature, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(400).json({
        verified: false,
        error: 'Payment signature verification failed.',
      });
    }

    const pkg = PACKAGE_CATALOG[packageId];
    const customerName = sanitizeField(body.customerName, 80);
    const customerEmail = sanitizeField(body.customerEmail, 150).toLowerCase();
    const customerPhone = sanitizeField(body.customerPhone, 20);
    const paidAtIso = new Date().toISOString();

    // Record verified payment in Supabase if configured
    const supabaseUrl = normalizeSupabaseUrl(
      cleanEnv(process.env.SUPABASE_URL) || cleanEnv(process.env.VITE_SUPABASE_URL),
    );
    const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
    let paymentStored = false;

    if (supabaseUrl && serviceRoleKey) {
      const dbRes = await fetch(`${supabaseUrl}/rest/v1/payments`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          package_id: pkg?.id || packageId,
          package_name: pkg?.name || packageId,
          amount_paise: pkg?.amountPaise ?? 0,
          currency: 'INR',
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone || null,
          payment_status: 'verified',
          paid_at: paidAtIso,
        }),
      }).catch(() => null);

      paymentStored = Boolean(dbRes?.ok);
    }

    return res.status(200).json({
      verified: true,
      paymentId,
      orderId,
      packageName: pkg?.name || packageId,
      amountDisplay: pkg?.amountDisplay || '',
      paidAt: paidAtIso,
      paymentStored,
    });
  } catch (err) {
    console.error('[razorpay-verify-payment] Unhandled error:', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return res.status(500).json({ verified: false, error: 'Internal payment verification error.' });
  }
}
