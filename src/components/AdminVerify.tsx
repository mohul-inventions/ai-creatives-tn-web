import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Lock, RefreshCw, ShieldCheck } from 'lucide-react';

interface AdminLead {
  id: string;
  name: string;
  business_name: string;
  email: string;
  email_verified?: boolean;
  mobile_number: string | null;
  whatsapp_optional?: string | null;
  verification_code: string | null;
  verification_status: string;
  verified_at: string | null;
  admin_notified_at: string | null;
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
  const [filter, setFilter] = useState<'all' | 'verified' | 'pending'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const filteredLeads = leads.filter((lead) => {
    const isVerified = Boolean(lead.email_verified || lead.whatsapp_verified);
    if (filter === 'verified') return isVerified;
    if (filter === 'pending') return !isVerified;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#050505] px-4 py-14 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3 py-1 text-xs font-semibold text-[#E9D5FF] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
              <span>Admin Enquiries Dashboard</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              Verified Customer Enquiries
            </h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Enquiries are automatically marked VERIFIED when customers complete WhatsApp OTP
              verification.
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
              {loading ? 'Loading...' : 'View Enquiries'}
            </button>
          </form>
        ) : (
          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['all', 'verified', 'pending'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      filter === tab
                        ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white'
                        : 'border border-white/15 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void loadLeads(adminSecret.trim())}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-white hover:border-[#A020F0]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh ({filteredLeads.length})</span>
              </button>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            {filteredLeads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-2xl border border-white/10 bg-[#0b0b10] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {lead.email_verified || lead.whatsapp_verified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>VERIFIED</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-200">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PENDING</span>
                      </span>
                    )}

                    {lead.verification_code && (
                      <span className="rounded-full border border-[#A020F0]/45 bg-[#A020F0]/15 px-3 py-0.5 text-xs font-bold text-[#E9D5FF]">
                        {lead.verification_code}
                      </span>
                    )}

                    <span className="text-xs text-[#A1A1AA]">Spam risk: {lead.spam_risk}</span>
                  </div>

                  <span className="text-xs text-[#A1A1AA]">
                    {lead.verified_at
                      ? `Verified ${new Date(lead.verified_at).toLocaleString()}`
                      : `Submitted ${new Date(lead.created_at).toLocaleString()}`}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-white">
                  {lead.name} — {lead.business_name}
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  WhatsApp: <span className="text-white">{lead.mobile_number || 'N/A'}</span> •
                  Email: <span className="text-white">{lead.email}</span> • Service:{' '}
                  {lead.service_required}
                </p>
                <p className="mt-3 text-sm text-[#D4D4D8]">{lead.project_description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
