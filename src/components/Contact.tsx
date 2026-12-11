import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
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
  countryCode: string;
  mobileNumber: string;
  service: string;
  description: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

type OtpState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'sent'; message: string }
  | { status: 'verifying' }
  | { status: 'verified'; verifiedPhone: string }
  | { status: 'error'; message: string; expired?: boolean }
  | { status: 'unconfigured'; message: string };

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'verification_sent'; message: string }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string };

const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)' },
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'SG (+65)' },
  { code: '+61', label: 'AU (+61)' },
];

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

export function Contact({ preselectedService, preselectedNote }: ContactProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    businessName: '',
    email: '',
    countryCode: '+91',
    mobileNumber: '',
    service: preselectedService || servicesData[0].title,
    description: preselectedNote || '',
  });
  const [botcheck, setBotcheck] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  // Mobile OTP state
  const [otpInput, setOtpInput] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [verificationProof, setVerificationProof] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpState, setOtpState] = useState<OtpState>({ status: 'idle' });

  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const lastFingerprintRef = useRef<string>('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('verified') === '1') {
      setSubmitState({
        status: 'success',
        message:
          'Email and mobile ownership verified! Your inquiry has been securely delivered to AI CREATIVES TN.',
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

  // 60-second resend countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const whatsappUrl = getWhatsAppUrl();

  const validatePhone = (countryCode: string, mobileNumber: string): string | undefined => {
    const digits = mobileNumber.replace(/\D/g, '');
    if (countryCode === '+91') {
      if (!/^[6-9]\d{9}$/.test(digits)) {
        return 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
      }
      return undefined;
    }
    if (digits.length < 7 || digits.length > 14) {
      return 'Enter a valid mobile number (7–14 digits).';
    }
    return undefined;
  };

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
    const phoneErr = validatePhone(data.countryCode, data.mobileNumber);
    if (phoneErr) {
      next.mobileNumber = phoneErr;
    }
    if (!data.service.trim()) {
      next.service = 'Please select a service.';
    }
    if (!cleanDesc || cleanDesc.length < 15) {
      next.description = 'Please describe your project (at least 15 characters).';
    }
    return next;
  };

  const handlePhoneChange = (countryCode: string, mobileNumber: string) => {
    setValues((prev) => ({ ...prev, countryCode, mobileNumber }));
    // Reset verification if phone number changes
    if (challengeToken || verificationProof || otpState.status !== 'idle') {
      setChallengeToken('');
      setVerificationProof('');
      setOtpInput('');
      setOtpState({ status: 'idle' });
    }
  };

  const handleSendOtp = async () => {
    const phoneErr = validatePhone(values.countryCode, values.mobileNumber);
    if (phoneErr) {
      setErrors((prev) => ({ ...prev, mobileNumber: phoneErr }));
      setOtpState({ status: 'error', message: phoneErr });
      return;
    }

    setErrors((prev) => ({ ...prev, mobileNumber: undefined }));
    setOtpState({ status: 'sending' });

    try {
      const res = await fetch('/api/otp-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          countryCode: values.countryCode,
          mobileNumber: values.mobileNumber,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            status?: string;
            challengeToken?: string;
            phone?: string;
            resendCooldownSeconds?: number;
            retryAfterSec?: number;
            error?: string;
          }
        | null;

      if (res.status === 404 || res.status === 501 || data?.status === 'sms_unconfigured') {
        setOtpState({
          status: 'unconfigured',
          message:
            'Real SMS OTP delivery is not configured on the server yet (missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID, and OTP_SECRET in Vercel). Please connect directly via WhatsApp, Instagram, or Email on the left.',
        });
        return;
      }

      if (!res.ok || !data?.challengeToken) {
        if (data?.retryAfterSec) {
          setResendCooldown(data.retryAfterSec);
        }
        setOtpState({
          status: 'error',
          message: data?.error || 'Could not send OTP. Please check your number and try again.',
        });
        return;
      }

      setChallengeToken(data.challengeToken);
      setVerificationProof('');
      setOtpInput('');
      setResendCooldown(data.resendCooldownSeconds ?? 60);
      setOtpState({
        status: 'sent',
        message: `A 6-digit OTP has been sent via SMS to ${data.phone}. Valid for 5 minutes.`,
      });
    } catch {
      setOtpState({
        status: 'unconfigured',
        message:
          'SMS OTP endpoint is unreachable in local static preview. Deploy on Vercel with Twilio environment variables configured to send real SMS OTPs.',
      });
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otpInput.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setOtpState({
        status: 'error',
        message: 'Please enter the 6-digit OTP sent to your mobile number.',
      });
      return;
    }

    if (!challengeToken) {
      setOtpState({
        status: 'error',
        message: 'No active OTP session. Please click Send OTP first.',
      });
      return;
    }

    setOtpState({ status: 'verifying' });
    try {
      const res = await fetch('/api/otp-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          challengeToken,
          otp: cleanOtp,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            verified?: boolean;
            verificationProof?: string;
            phone?: string;
            code?: string;
            error?: string;
          }
        | null;

      if (!res.ok || !data?.verified || !data.verificationProof) {
        setOtpState({
          status: 'error',
          expired: data?.code === 'OTP_EXPIRED',
          message: data?.error || 'Invalid OTP. Please check the code and try again.',
        });
        return;
      }

      setVerificationProof(data.verificationProof);
      setOtpState({
        status: 'verified',
        verifiedPhone: data.phone || `${values.countryCode}${values.mobileNumber.replace(/\D/g, '')}`,
      });
    } catch {
      setOtpState({
        status: 'error',
        message: 'Could not verify OTP right now. Please try again.',
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (botcheck.trim().length > 0) {
      setSubmitState({
        status: 'error',
        message: 'Submission blocked by spam protection.',
      });
      return;
    }

    const now = Date.now();
    if (now - formLoadedAtRef.current < 3000) {
      setSubmitState({
        status: 'error',
        message: 'Please take a moment to review your details before submitting.',
      });
      return;
    }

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

    if (!verificationProof) {
      setSubmitState({
        status: 'error',
        message: 'Please complete mobile OTP verification before submitting your project brief.',
      });
      return;
    }

    const cleanPayload = {
      name: sanitizeInput(values.name, 80),
      businessName: sanitizeInput(values.businessName, 100),
      email: sanitizeInput(values.email, 150).toLowerCase(),
      countryCode: values.countryCode,
      mobileNumber: values.mobileNumber.replace(/\D/g, ''),
      service: sanitizeInput(values.service, 100),
      description: sanitizeInput(values.description, 2000),
      verificationProof,
      botcheck,
      formLoadedAt: formLoadedAtRef.current,
    };

    const fingerprint = `${cleanPayload.email}|${cleanPayload.mobileNumber}|${cleanPayload.service}|${cleanPayload.description}`;
    if (lastFingerprintRef.current === fingerprint) {
      setSubmitState({
        status: 'error',
        message:
          'You already submitted this exact inquiry. Please update your message if you need to add details.',
      });
      return;
    }

    setSubmitState({ status: 'submitting' });

    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(cleanPayload),
      });

      const apiData = (await apiRes.json().catch(() => null)) as
        | { status?: string; message?: string; error?: string }
        | null;

      if (!apiRes.ok) {
        setSubmitState({
          status: 'error',
          message: apiData?.error || 'Could not submit your verified inquiry. Please try again.',
        });
        return;
      }

      lastSubmitAtRef.current = Date.now();
      lastFingerprintRef.current = fingerprint;

      if (apiData?.status === 'verification_sent') {
        setSubmitState({
          status: 'verification_sent',
          message:
            apiData.message ||
            'Mobile verified! Please click the confirmation link sent to your email.',
        });
      } else {
        setSubmitState({
          status: 'success',
          message:
            apiData?.message ||
            'Mobile verified and project brief delivered to AI CREATIVES TN!',
        });
        setValues({
          name: '',
          businessName: '',
          email: '',
          countryCode: '+91',
          mobileNumber: '',
          service: servicesData[0].title,
          description: '',
        });
        setOtpInput('');
        setChallengeToken('');
        setVerificationProof('');
        setOtpState({ status: 'idle' });
      }
    } catch {
      setSubmitState({
        status: 'error',
        message:
          'Network error while submitting your verified inquiry. Please try again or reach us on WhatsApp.',
      });
    }
  };

  const isMobileVerified = otpState.status === 'verified' && Boolean(verificationProof);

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

              {/* Mobile Number + Send OTP */}
              <div className="mt-5">
                <label
                  htmlFor="contact-mobile"
                  className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                >
                  Mobile Number (OTP Required) <span className="text-[#A020F0]">*</span>
                </label>

                <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
                  <div className="flex flex-1 gap-2">
                    <select
                      aria-label="Country code"
                      value={values.countryCode}
                      onChange={(e) => handlePhoneChange(e.target.value, values.mobileNumber)}
                      className="w-[120px] shrink-0 rounded-xl border border-white/10 bg-[#050508] px-3 py-3 text-sm text-white transition-colors focus:border-[#A020F0] focus:outline-none"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code} className="bg-[#0b0b10] text-white">
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <div className="relative flex-1">
                      <Phone
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                        aria-hidden="true"
                      />
                      <input
                        id="contact-mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={15}
                        value={values.mobileNumber}
                        onChange={(e) => handlePhoneChange(values.countryCode, e.target.value)}
                        placeholder={values.countryCode === '+91' ? '10-digit mobile number' : 'Mobile number'}
                        aria-invalid={Boolean(errors.mobileNumber)}
                        className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={
                      otpState.status === 'sending' ||
                      resendCooldown > 0 ||
                      isMobileVerified
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#A020F0]/60 bg-[#A020F0]/15 px-5 py-3 text-xs font-semibold text-[#E9D5FF] transition-all hover:bg-[#A020F0]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isMobileVerified
                        ? 'Verified'
                        : otpState.status === 'sending'
                          ? 'Sending...'
                          : resendCooldown > 0
                            ? `Resend in ${resendCooldown}s`
                            : challengeToken
                              ? 'Resend OTP'
                              : 'Send OTP'}
                    </span>
                  </button>
                </div>

                {errors.mobileNumber && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.mobileNumber}</p>
                )}
              </div>

              {/* Separate OTP Verification Interface */}
              {(challengeToken || otpState.status !== 'idle') && (
                <div className="mt-4 rounded-2xl border border-[#A020F0]/35 bg-[#050508]/90 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E9D5FF] uppercase">
                      <ShieldCheck className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                      <span>Mobile OTP Verification</span>
                    </div>

                    {isMobileVerified && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verified ({otpState.verifiedPhone})</span>
                      </span>
                    )}
                  </div>

                  {!isMobileVerified && challengeToken && (
                    <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <input
                        id="contact-otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        aria-label="Enter 6-digit OTP"
                        className="w-full rounded-xl border border-white/15 bg-[#0b0b10] px-4 py-2.5 text-sm tracking-[0.25em] text-white placeholder-[#A1A1AA]/50 placeholder:tracking-normal focus:border-[#A020F0] focus:outline-none sm:max-w-[210px]"
                      />

                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpState.status === 'verifying'}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(160,32,240,0.4)] transition-all hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:opacity-60 sm:text-sm"
                      >
                        <span>{otpState.status === 'verifying' ? 'Verifying...' : 'Verify OTP'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={resendCooldown > 0 || otpState.status === 'sending'}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-white disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend OTP'}</span>
                      </button>
                    </div>
                  )}

                  {otpState.status === 'sent' && (
                    <p className="mt-2.5 text-xs text-[#D8B4FE]">{otpState.message}</p>
                  )}
                  {otpState.status === 'error' && (
                    <p role="alert" className="mt-2.5 text-xs text-rose-400">
                      {otpState.expired ? 'Expired OTP: ' : ''}
                      {otpState.message}
                    </p>
                  )}
                  {otpState.status === 'unconfigured' && (
                    <p role="status" className="mt-2.5 text-xs leading-relaxed text-amber-200/90">
                      {otpState.message}
                    </p>
                  )}
                </div>
              )}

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

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#A1A1AA]">
                  {isMobileVerified
                    ? 'Mobile verified — ready to submit your brief.'
                    : 'Verify your mobile number via OTP to enable submission.'}
                </p>
                <button
                  type="submit"
                  disabled={!isMobileVerified || submitState.status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(160,32,240,0.45)] transition-all hover:scale-[1.02] hover:shadow-[0_0_38px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitState.status === 'submitting'
                      ? 'Submitting...'
                      : 'Submit Project Brief'}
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
