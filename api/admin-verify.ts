import { timingSafeEqual } from 'node:crypto';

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

function isAuthorizedAdmin(req: VercelReq): { ok: boolean; error?: string; status?: number } {
  const expectedSecret = process.env.ADMIN_VERIFY_SECRET?.trim();
  if (!expectedSecret) {
    return {
      ok: false,
      status: 501,
      error: 'ADMIN_VERIFY_SECRET is not configured in Vercel Environment Variables.',
    };
  }

  const headerSecret = req.headers['x-admin-secret'];
  const provided = (Array.isArray(headerSecret) ? headerSecret[0] : headerSecret)?.trim() || '';

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expectedSecret, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Unauthorized admin secret.' };
  }

  return { ok: true };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  const auth = isAuthorizedAdmin(req);
  if (!auth.ok) {
    return res.status(auth.status ?? 401).json({ error: auth.error });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(501).json({
      error: 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for the Admin Verification panel.',
    });
  }

  if (req.method === 'GET') {
    const dbRes = await fetch(
      `${supabaseUrl}/rest/v1/leads?select=id,name,business_name,email,mobile_number,verification_code,verification_status,verification_expires_at,whatsapp_verified,lead_status,service_required,project_description,spam_risk,created_at&order=created_at.desc&limit=50`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      },
    );

    if (!dbRes.ok) {
      return res.status(502).json({ error: 'Failed to load leads from Supabase.' });
    }

    const leads = await dbRes.json();
    return res.status(200).json({ leads });
  }

  if (req.method === 'POST') {
    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
      string,
      unknown
    >;
    const leadId = typeof body.leadId === 'string' ? body.leadId.trim() : '';
    const action = body.action === 'approve' || body.action === 'reject' ? body.action : null;

    if (!leadId || !action) {
      return res.status(400).json({ error: 'leadId and action (approve | reject) are required.' });
    }

    // Fetch lead first to verify it is pending and single-use
    const getRes = await fetch(
      `${supabaseUrl}/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}&limit=1`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      },
    );

    const rows = (await getRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    const lead = rows[0];
    if (!lead) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }

    if (lead.verification_status !== 'pending_whatsapp') {
      return res.status(409).json({
        error: `Enquiry already processed (status: ${String(lead.verification_status)}).`,
      });
    }

    const updatePayload =
      action === 'approve'
        ? {
            whatsapp_verified: true,
            verification_status: 'verified',
            lead_status: 'approved',
            verified_at: new Date().toISOString(),
          }
        : {
            whatsapp_verified: false,
            verification_status: 'rejected',
            lead_status: 'rejected',
          };

    const patchRes = await fetch(
      `${supabaseUrl}/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}&verification_status=eq.pending_whatsapp`,
      {
        method: 'PATCH',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(updatePayload),
      },
    );

    if (!patchRes.ok) {
      return res.status(502).json({ error: 'Failed to update enquiry status in Supabase.' });
    }

    const updatedRows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    return res.status(200).json({ ok: true, lead: updatedRows[0] ?? null });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
