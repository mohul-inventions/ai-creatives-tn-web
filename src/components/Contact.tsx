import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { getWhatsAppUrl, siteConfig } from '../config/site';
import { servicesData } from '../data/services';
import { InstagramIcon, TelegramIcon } from './BrandIcons';
import { Reveal, SectionHeading } from './MotionPrimitives';

interface ContactProps {
  preselectedService?: string;
  preselectedNote?: string;
}

interface FormValues {
  name: string;
  businessName: string;
  email: string;
  service: string;
  description: string;
  humanAnswer: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'verification_sent'; message: string }
  | { status: 'success'; message: string }
  | { status: 'unconfigured'; message: string; formattedBrief: string }
  | { status: 'error'; message: string };

const BLOCKED_DOMAINS = new Set([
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

function sanitizeInput(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

function generateChallenge(): { a: number; b: number } {
  return {
    a: Math.floor(Math.random() * 7) + 2,
    b: Math.floor(Math.random() * 7) + 2,
  };
}

export function Contact({ preselectedService, preselectedNote }: ContactProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    businessName: '',
    email: '',
    service: preselectedService || servicesData[0].title,
    description: preselectedNote || '',
    humanAnswer: '',
  });
  const [botcheck, setBotcheck] = useState('');
  const [challenge, setChallenge] = useState<{ a: number; b: number }>(() => generateChallenge());
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [copied, setCopied] = useState(false);

  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const lastFingerprintRef = useRef<string>('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('verified') === '1') {
      setSubmitState({
        status: 'success',
        message:
          'Email ownership verified! Your inquiry has been securely delivered to AI CREATIVES TN.',
      });
    }
  }, []);

  useEffect(() => {
    if (preselectedService || preselectedNote) {
      setValues((prev) => ({
        ...prev,
        service: preselectedService || prev.service,
        description: preselectedNote || prev.description,
      }));
    }
  }, [preselectedService, preselectedNote]);

  const whatsappUrl = getWhatsAppUrl();

  const validate = (data: FormValues): FormErrors => {
    const next: FormErrors = {};
    const cleanName = sanitizeInput(data.name, 80);
    const cleanBiz = sanitizeInput(data.businessName, 100);
    const cleanEmail = sanitizeInput(data.email, 150).toLowerCase();
    const cleanDesc = sanitizeInput(data.description, 2000);

    if (!cleanName || cleanName.length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!cleanBiz) {
      next.businessName = 'Please enter your business or brand name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      next.email = 'Please enter a valid email address.';
    } else {
      const domain = cleanEmail.split('@')[1] ?? '';
      if (BLOCKED_DOMAINS.has(domain)) {
        next.email = 'Please use a real personal or business email address.';
      }
    }
    if (!data.service.trim()) {
      next.service = 'Please select a service.';
    }
    if (!cleanDesc || cleanDesc.length < 15) {
      next.description = 'Please describe your project (at least 15 characters).';
    }
    if (Number(data.humanAnswer.trim()) !== challenge.a + challenge.b) {
      next.humanAnswer = 'Please solve the quick human verification check correctly.';
    }
    return next;
  };

  const buildBrief = (data: FormValues) =>
    [
      `Project Inquiry — ${siteConfig.brandName}`,
      `Name: ${sanitizeInput(data.name, 80)}`,
      `Business: ${sanitizeInput(data.businessName, 100)}`,
      `Email: ${sanitizeInput(data.email, 150)}`,
      `Service Required: ${sanitizeInput(data.service, 100)}`,
      `Description: ${sanitizeInput(data.description, 2000)}`,
    ].join('\n');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Honeypot check
    if (botcheck.trim().length > 0) {
      setSubmitState({
        status: 'error',
        message: 'Submission blocked by spam protection.',
      });
      return;
    }

    // Minimum submission-time check (3 seconds)
    const now = Date.now();
    if (now - formLoadedAtRef.current < 3000) {
      setSubmitState({
        status: 'error',
        message: 'Please take a moment to review your details before submitting.',
      });
      return;
    }

    // Client-side rate limit (15s cooldown between submissions)
    if (lastSubmitAtRef.current > 0 && now - lastSubmitAtRef.current < 15000) {
      setSubmitState({
        status: 'error',
        message: 'Please wait a few seconds before sending another inquiry.',
      });
      return;
    }

    const validationErrors = validate(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSubmitState({
        status: 'error',
        message: 'Please fix the highlighted fields before submitting.',
      });
      return;
    }

    const cleanPayload = {
      name: sanitizeInput(values.name, 80),
      businessName: sanitizeInput(values.businessName, 100),
      email: sanitizeInput(values.email, 150).toLowerCase(),
      service: sanitizeInput(values.service, 100),
      description: sanitizeInput(values.description, 2000),
      botcheck,
      formLoadedAt: formLoadedAtRef.current,
    };

    // Prevent duplicate submission of identical inquiry
    const fingerprint = `${cleanPayload.email}|${cleanPayload.service}|${cleanPayload.description}`;
    if (lastFingerprintRef.current === fingerprint) {
      setSubmitState({
        status: 'error',
        message: 'You already submitted this exact inquiry. Please update your message if you need to add details.',
      });
      return;
    }

    setSubmitState({ status: 'submitting' });

    // 1. Try secure serverless email-ownership verification endpoint (/api/contact)
    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(cleanPayload),
      });

      const apiData = (await apiRes.json().catch(() => null)) as
        | { status?: string; message?: string; error?: string }
        | null;

      if (apiRes.ok && apiData?.status === 'verification_sent') {
        lastSubmitAtRef.current = Date.now();
        lastFingerprintRef.current = fingerprint;
        setChallenge(generateChallenge());
        setSubmitState({
          status: 'verification_sent',
          message:
            apiData.message ||
            `A verification link has been sent to ${cleanPayload.email}. Click it to complete your inquiry.`,
        });
        return;
      }

      // Hard server rejection (rate limit, duplicate, validation) — do not bypass to Web3Forms
      if (apiRes.status === 400 || apiRes.status === 409 || apiRes.status === 429) {
        setSubmitState({
          status: 'error',
          message: apiData?.error || 'Your submission was rejected by server validation.',
        });
        return;
      }
      // If 404 (local vite dev) or 501 (Resend verification env vars not yet set on Vercel),
      // fall through cleanly to Web3Forms so the live contact form continues working.
    } catch {
      // Network/local dev fallback to Web3Forms below
    }

    // 2. Fallback to Web3Forms when /api/contact verification service is not configured
    const endpoint = siteConfig.contact.formEndpoint.trim();
    const accessKey = siteConfig.contact.web3formsAccessKey.trim();

    if (!endpoint || (endpoint.includes('web3forms.com') && !accessKey)) {
      setSubmitState({
        status: 'unconfigured',
        message: `Form backend is not configured yet — nothing was sent. Copy your formatted brief or send it directly to ${siteConfig.contact.email}.`,
        formattedBrief: buildBrief(values),
      });
      return;
    }

    try {
      const payload = {
        access_key: accessKey,
        subject: `New Project Brief: ${cleanPayload.service} — ${cleanPayload.businessName}`,
        from_name: `${siteConfig.brandName} Website`,
        name: cleanPayload.name,
        business_name: cleanPayload.businessName,
        email: cleanPayload.email,
        service: cleanPayload.service,
        message: cleanPayload.description,
        botcheck: '',
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => null)) as
        | { success?: boolean; message?: string }
        | null;

      if (!response.ok || (result && result.success === false)) {
        throw new Error(result?.message || `Submission failed with status ${response.status}`);
      }

      lastSubmitAtRef.current = Date.now();
      lastFingerprintRef.current = fingerprint;
      setChallenge(generateChallenge());

      setSubmitState({
        status: 'success',
        message:
          'Thank you! Your project brief has been delivered to our inbox. We will get back to you soon.',
      });
      setValues({
        name: '',
        businessName: '',
        email: '',
        service: servicesData[0].title,
        description: '',
        humanAnswer: '',
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'We could not send your inquiry right now. Please try again or reach out via WhatsApp / Email.';
      setSubmitState({
        status: 'error',
        message: errorMessage,
      });
    }
  };

  const handleCopyBrief = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/40 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Get In Touch"
          title="Let's Build Something Extraordinary"
          description={"Tell us about your brand, timeline, and goals. We're ready to help you design, create, and\u00A0grow."}
        />

        <div className="mt-14 grid gap-10 lg:grid-cols-12">
          {/* Left Channels Column */}
          <Reveal className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-[#0b0b10] p-6 sm:p-7">
              <h3 className="text-2xl font-bold text-white">Connect Directly</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                Prefer a quick conversation? Reach us on Instagram, WhatsApp, Email, or
                Telegram to share your ideas directly.
              </p>

              <div className="mt-6 space-y-4">
                {/* Instagram CTA */}
                <a
                  href={siteConfig.social.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A020F0]/40 bg-gradient-to-r from-[#A020F0]/15 to-[#7200FF]/10 p-4 transition-all hover:border-[#A020F0] hover:shadow-[0_0_24px_rgba(160,32,240,0.3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A020F0]/20 text-[#E9D5FF]">
                      <InstagramIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">Instagram</p>
                      <p className="truncate text-xs text-[#D8B4FE]">
                        {siteConfig.social.instagramHandle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white transition-colors group-hover:bg-[#A020F0]">
                    Follow / DM
                  </span>
                </a>

                {/* WhatsApp CTA */}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 transition-all hover:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                        <MessageCircle className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white">WhatsApp</p>
                        <p className="truncate text-xs text-emerald-200/80">
                          {siteConfig.whatsapp.displayNumber}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/30 px-3 py-1 text-xs font-medium text-emerald-200 transition-colors group-hover:bg-emerald-500/20">
                      Chat Now
                    </span>
                  </a>
                )}

                {/* Direct Email CTA */}
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-all hover:border-[#A020F0]/60 hover:bg-[#A020F0]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E9D5FF]">
                      <Mail className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">Email</p>
                      <p className="break-all text-xs text-[#A1A1AA]">
                        {siteConfig.contact.email}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white transition-colors group-hover:bg-[#A020F0]">
                    Send Mail
                  </span>
                </a>

                {/* Telegram Channel CTA */}
                <a
                  href={siteConfig.social.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/35 bg-sky-500/10 p-4 transition-all hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                      <TelegramIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">Telegram Channel</p>
                      <p className="truncate text-xs text-sky-200/80">
                        {siteConfig.social.telegramHandle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-sky-400/30 px-3 py-1 text-xs font-medium text-sky-200 transition-colors group-hover:bg-sky-500/20">
                    Join
                  </span>
                </a>
              </div>

              <div className="mt-6 flex items-center gap-2.5 border-t border-white/10 pt-5 text-xs text-[#A1A1AA]">
                <MapPin className="h-4 w-4 shrink-0 text-[#A020F0]" aria-hidden="true" />
                <span>Based in Tamil&nbsp;Nadu, India • Serving brands digitally</span>
              </div>
            </div>
          </Reveal>

          {/* Right Form Column */}
          <Reveal delay={0.1} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="relative rounded-3xl border border-white/10 bg-[#0b0b10] p-6 sm:p-8"
            >
              {/* Hidden Honeypot Field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-botcheck">Leave this field empty</label>
                <input
                  id="contact-botcheck"
                  name="botcheck"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={botcheck}
                  onChange={(e) => setBotcheck(e.target.value)}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {/* Name */}
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Name <span className="text-[#A020F0]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    maxLength={80}
                    value={values.name}
                    onChange={(e) => setValues({ ...values, name: e.target.value })}
                    placeholder="Your full name"
                    aria-invalid={Boolean(errors.name)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.name}</p>
                  )}
                </div>

                {/* Business Name */}
                <div>
                  <label
                    htmlFor="contact-business"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Business Name <span className="text-[#A020F0]">*</span>
                  </label>
                  <input
                    id="contact-business"
                    type="text"
                    maxLength={100}
                    value={values.businessName}
                    onChange={(e) => setValues({ ...values, businessName: e.target.value })}
                    placeholder="Your brand or company"
                    aria-invalid={Boolean(errors.businessName)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                  />
                  {errors.businessName && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.businessName}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Email <span className="text-[#A020F0]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    maxLength={150}
                    value={values.email}
                    onChange={(e) => setValues({ ...values, email: e.target.value })}
                    placeholder="you@yourcompany.com"
                    aria-invalid={Boolean(errors.email)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>
                  )}
                </div>

                {/* Service Required */}
                <div>
                  <label
                    htmlFor="contact-service"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Service Required <span className="text-[#A020F0]">*</span>
                  </label>
                  <select
                    id="contact-service"
                    value={values.service}
                    onChange={(e) => setValues({ ...values, service: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white transition-colors focus:border-[#A020F0] focus:outline-none"
                  >
                    {servicesData.map((s) => (
                      <option key={s.id} value={s.title} className="bg-[#0b0b10] text-white">
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Project Description */}
              <div className="mt-5">
                <label
                  htmlFor="contact-description"
                  className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                >
                  Project Description <span className="text-[#A020F0]">*</span>
                </label>
                <textarea
                  id="contact-description"
                  rows={4}
                  maxLength={2000}
                  value={values.description}
                  onChange={(e) => setValues({ ...values, description: e.target.value })}
                  placeholder="Share your goals, preferred style, or timeline..."
                  aria-invalid={Boolean(errors.description)}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
                )}
              </div>

              {/* Lightweight Accessible Human Check */}
              <div className="mt-5 rounded-2xl border border-white/10 bg-[#050508]/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label
                    htmlFor="contact-human-check"
                    className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                    <span>
                      Human Check: What is {challenge.a} + {challenge.b}?{' '}
                      <span className="text-[#A020F0]">*</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setChallenge(generateChallenge());
                      setValues((prev) => ({ ...prev, humanAnswer: '' }));
                    }}
                    className="inline-flex items-center gap-1 rounded-md text-xs text-[#A1A1AA] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                    aria-label="Refresh verification question"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>New question</span>
                  </button>
                </div>
                <input
                  id="contact-human-check"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={values.humanAnswer}
                  onChange={(e) => setValues({ ...values, humanAnswer: e.target.value })}
                  placeholder="Enter answer"
                  aria-invalid={Boolean(errors.humanAnswer)}
                  className="mt-2.5 w-full max-w-[180px] rounded-xl border border-white/10 bg-[#0b0b10] px-3.5 py-2 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                />
                {errors.humanAnswer && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.humanAnswer}</p>
                )}
              </div>

              {/* Status Feedback */}
              {submitState.status === 'error' && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  <p>{submitState.message}</p>
                </div>
              )}

              {submitState.status === 'verification_sent' && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-[#A020F0]/50 bg-[#A020F0]/15 p-4 text-sm text-[#E9D5FF]"
                >
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#D8B4FE]" />
                  <p>{submitState.message}</p>
                </div>
              )}

              {submitState.status === 'success' && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <p>{submitState.message}</p>
                </div>
              )}

              {submitState.status === 'unconfigured' && (
                <div
                  role="status"
                  className="mt-5 space-y-3 rounded-2xl border border-[#A020F0]/45 bg-[#A020F0]/10 p-4 text-sm text-[#E9D5FF]"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#A020F0]" />
                    <p>{submitState.message}</p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 pl-8">
                    <button
                      type="button"
                      onClick={() => handleCopyBrief(submitState.formattedBrief)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Brief Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Formatted Brief</span>
                        </>
                      )}
                    </button>
                    <a
                      href={`mailto:${siteConfig.contact.email}?subject=${encodeURIComponent(
                        `Project Inquiry: ${values.service} — ${values.businessName}`,
                      )}&body=${encodeURIComponent(submitState.formattedBrief)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Send via Email</span>
                    </a>
                    <a
                      href={siteConfig.social.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      <InstagramIcon className="h-3.5 w-3.5" />
                      <span>Open Instagram DM</span>
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#A1A1AA]">
                  All fields marked <span className="text-[#A020F0]">*</span> are required.
                </p>
                <button
                  type="submit"
                  disabled={submitState.status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(160,32,240,0.45)] transition-all hover:scale-[1.02] hover:shadow-[0_0_38px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitState.status === 'submitting' ? 'Verifying & Sending...' : 'Send Project Brief'}
                  </span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
