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
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(withScheme);
    return parsed.origin;
  } catch {
    return null;
  }
}

function extractAdminSecret(req: VercelReq): string {
  const headerSecret = req.headers['x-admin-secret'];
  const direct = (Array.isArray(headerSecret) ? headerSecret[0] : headerSecret)?.trim();
  if (direct) return direct;

  const authHeader = req.headers.authorization;
  const authValue = (Array.isArray(authHeader) ? authHeader[0] : authHeader)?.trim();
  if (authValue && /^Bearer\s+/i.test(authValue)) {
    return authValue.replace(/^Bearer\s+/i, '').trim();
  }

  return '';
}

function isAuthorizedAdmin(req: VercelReq): { ok: boolean; error?: string; status?: number } {
  const expectedSecret = cleanEnv(process.env.ADMIN_VERIFY_SECRET);
  if (!expectedSecret) {
    console.error('[admin-verify] Missing ADMIN_VERIFY_SECRET environment variable.');
    return {
      ok: false,
      status: 500,
      error: 'ADMIN_VERIFY_SECRET is not configured on the server.',
    };
  }

  const provided = extractAdminSecret(req);
  if (!provided) {
    return { ok: false, status: 401, error: 'Missing admin secret.' };
  }

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expectedSecret, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Invalid admin secret.' };
  }

  return { ok: true };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  try {
    const auth = isAuthorizedAdmin(req);
    if (!auth.ok) {
      return res.status(auth.status ?? 401).json({ error: auth.error });
    }

    const rawSupabaseUrl = cleanEnv(process.env.SUPABASE_URL);
    const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
    const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[admin-verify] Invalid or missing Supabase configuration.', {
        hasUrl: Boolean(rawSupabaseUrl),
        validUrl: Boolean(supabaseUrl),
        hasServiceRoleKey: Boolean(serviceRoleKey),
      });
      return res.status(500).json({
        error: !supabaseUrl
          ? 'Server configuration error: SUPABASE_URL is missing or not a valid URL.'
          : 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is missing.',
      });
    }

    if (req.method === 'GET') {
      const endpoint = `${supabaseUrl}/rest/v1/leads?select=id,name,business_name,email,mobile_number,verification_code,verification_status,verification_expires_at,whatsapp_verified,lead_status,service_required,project_description,spam_risk,created_at&order=created_at.desc&limit=50`;
      const dbRes = await fetch(endpoint, {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      });

      if (!dbRes.ok) {
        const errText = await dbRes.text().catch(() => '');
        console.error('[admin-verify] Supabase GET leads failed.', {
          status: dbRes.status,
          detail: errText.slice(0, 200),
        });
        return res.status(502).json({
          error: `Database query failed (HTTP ${dbRes.status}). Ensure supabase/leads_schema.sql has been applied.`,
        });
      }

      const leads = (await dbRes.json().catch(() => null)) as unknown;
      if (!Array.isArray(leads)) {
        console.error('[admin-verify] Unexpected non-array response from Supabase GET leads.');
        return res.status(502).json({ error: 'Unexpected response format from database.' });
      }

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

      const getRes = await fetch(
        `${supabaseUrl}/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}&limit=1`,
        {
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        },
      );

      if (!getRes.ok) {
        console.error('[admin-verify] Supabase lookup failed during POST.', {
          status: getRes.status,
        });
        return res.status(502).json({ error: 'Failed to look up enquiry in database.' });
      }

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
        console.error('[admin-verify] Supabase PATCH failed.', { status: patchRes.status });
        return res.status(502).json({ error: 'Failed to update enquiry status in database.' });
      }

      const updatedRows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
      return res.status(200).json({ ok: true, lead: updatedRows[0] ?? null });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Unknown error';
    const causeCode =
      err && typeof err === 'object' && 'cause' in err && err.cause && typeof err.cause === 'object'
        ? (err.cause as { code?: string }).code
        : undefined;
    console.error('[admin-verify] Unhandled server error:', {
      message: rawMsg,
      causeCode,
    });
    return res.status(500).json({
      error: `Server error (${causeCode || rawMsg}). Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.`,
    });
  }
}
