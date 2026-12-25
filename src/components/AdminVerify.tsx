import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';

interface AdminLead {
  id: string;
  name: string;
  business_name: string;
  email: string;
  mobile_number: string | null;
  verification_code: string | null;
  verification_status: string;
  verification_expires_at: string | null;
  whatsapp_verified: boolean;
  lead_status: string;
  service_required: string;
  project_description: string;
  spam_risk: string;
  created_at: string;
}

export function AdminVerify() {
  const [adminSecret, setAdminSecret] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadLeads = async (secret: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin-verify', {
        headers: { 'x-admin-secret': secret },
      });
      const data = (await res.json().catch(() => null)) as
        | { leads?: AdminLead[]; error?: string }
        | null;

      if (!res.ok || !data?.leads) {
        setError(
          data?.error ||
            (res.status === 401
              ? 'Unauthorized admin secret.'
              : `Server error (HTTP ${res.status}) while loading enquiries.`),
        );
        setAuthenticated(false);
        return;
      }

      setLeads(data.leads);
      setAuthenticated(true);
    } catch {
      setError('Network error while contacting /api/admin-verify.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!adminSecret.trim()) {
      setError('Enter your ADMIN_VERIFY_SECRET.');
      return;
    }
    void loadLeads(adminSecret.trim());
  };

  const handleAction = async (leadId: string, action: 'approve' | 'reject') => {
    setBusyId(leadId);
    setError('');
    try {
      const res = await fetch('/api/admin-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': adminSecret.trim(),
        },
        body: JSON.stringify({ leadId, action }),
      });

      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setError(data?.error || 'Action failed.');
        return;
      }
      await loadLeads(adminSecret.trim());
    } catch {
      setError('Network error while updating enquiry status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] px-4 py-14 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3 py-1 text-xs font-semibold text-[#E9D5FF] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
              <span>Admin Verification Console</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              WhatsApp Enquiry Verification
            </h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Match the incoming WhatsApp sender number and verification code before approving.
            </p>
          </div>

          <a
            href="/"
            className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-[#A020F0]"
          >
            Back to Website
          </a>
        </div>

        {!authenticated ? (
          <form
            onSubmit={handleLogin}
            className="mx-auto mt-12 max-w-md rounded-3xl border border-white/10 bg-[#0b0b10] p-7"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Lock className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
              <span>Enter Admin Secret</span>
            </div>
            <input
              type="password"
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              placeholder="ADMIN_VERIFY_SECRET"
              className="mt-4 w-full rounded-xl border border-white/15 bg-[#050508] px-4 py-3 text-sm text-white focus:border-[#A020F0] focus:outline-none"
            />
            {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-3 text-sm font-semibold text-white"
            >
              {loading ? 'Loading...' : 'Unlock Verification Queue'}
            </button>
          </form>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#A1A1AA]">Showing {leads.length} recent enquiries</p>
              <button
                type="button"
                onClick={() => void loadLeads(adminSecret.trim())}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-white hover:border-[#A020F0]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            {leads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-2xl border border-white/10 bg-[#0b0b10] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#A020F0]/45 bg-[#A020F0]/15 px-3 py-0.5 text-xs font-bold text-[#E9D5FF]">
                        {lead.verification_code || 'NO CODE'}
                      </span>
                      <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-[#D4D4D8]">
                        {lead.verification_status}
                      </span>
                      <span className="text-xs text-[#A1A1AA]">
                        Spam risk: {lead.spam_risk}
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-lg font-bold text-white">
                      {lead.name} — {lead.business_name}
                    </h2>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      Mobile: <span className="text-white">{lead.mobile_number || 'N/A'}</span> •
                      Email: <span className="text-white">{lead.email}</span> • Service:{' '}
                      {lead.service_required}
                    </p>
                    <p className="mt-3 text-sm text-[#D4D4D8]">{lead.project_description}</p>
                  </div>

                  {lead.verification_status === 'pending_whatsapp' && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={busyId === lead.id}
                        onClick={() => void handleAction(lead.id, 'approve')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === lead.id}
                        onClick={() => void handleAction(lead.id, 'reject')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
