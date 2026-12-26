import { randomBytes } from 'node:crypto';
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

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
    const keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);

    if (!keyId || !keySecret) {
      return res.status(501).json({
        status: 'razorpay_unconfigured',
        error:
          'Razorpay is not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables.',
      });
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
      string,
      unknown
    >;

    const packageId = typeof body.packageId === 'string' ? body.packageId.trim() : '';
    const pkg = PACKAGE_CATALOG[packageId];
    if (!pkg) {
      return res.status(400).json({ error: 'Invalid package selected.' });
    }

    const customerName = sanitizeField(body.customerName, 80);
    const customerEmail = sanitizeField(body.customerEmail, 150).toLowerCase();
    const customerPhone = sanitizeField(body.customerPhone, 20).replace(/[^\d+]/g, '');

    if (customerName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (customerPhone.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    }

    const receipt = `aicreatives_${randomBytes(6).toString('hex')}`;
    const authHeader = Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64');

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: pkg.amountPaise,
        currency: pkg.currency,
        receipt,
        notes: {
          package_id: pkg.id,
          package_name: pkg.name,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
      }),
    });

    const rzpData = (await rzpRes.json().catch(() => null)) as
      | { id?: string; amount?: number; currency?: string; error?: { description?: string } }
      | null;

    if (!rzpRes.ok || !rzpData?.id) {
      console.error('[razorpay-create-order] Razorpay order creation failed.', {
        status: rzpRes.status,
      });
      return res.status(502).json({
        error: rzpData?.error?.description || 'Could not create Razorpay order.',
      });
    }

    return res.status(200).json({
      orderId: rzpData.id,
      amount: rzpData.amount ?? pkg.amountPaise,
      currency: rzpData.currency ?? pkg.currency,
      keyId,
      packageId: pkg.id,
      packageName: pkg.name,
      amountDisplay: pkg.amountDisplay,
    });
  } catch (err) {
    console.error('[razorpay-create-order] Unhandled error:', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return res.status(500).json({ error: 'Internal server error creating payment order.' });
  }
}
