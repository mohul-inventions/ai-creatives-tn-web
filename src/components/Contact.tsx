import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig } from '../config/site';
import { servicesData } from '../data/services';
import { InstagramIcon, TelegramIcon } from './BrandIcons';
import { Reveal, SectionHeading } from './MotionPrimitives';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'dark' | 'light' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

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
  websiteOrInstagram: string;
  description: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'otp_sent'; challengeToken: string; phone: string; message: string }
  | { status: 'verifying'; challengeToken: string; phone: string }
  | { status: 'verified'; verifiedPhone: string; message: string }
  | { status: 'unconfigured'; message: string }
  | { status: 'error'; message: string };

const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)' },
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'SG (+65)' },
  { code: '+61', label: 'AU (+61)' },
];

const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  'burnermail.io',
  'dispostable.com',
  'domain.com',
  'dropmail.me',
  'emailondeck.com',
  'example.com',
  'example.net',
  'example.org',
  'fakeinbox.com',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'harakirimail.com',
  'inboxbear.com',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'mytemp.email',
  'sharklasers.com',
  'spam4.me',
  'spamgourmet.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.net',
  'tempmailo.com',
  'test.com',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

function sanitizeInput(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function Contact({ preselectedService, preselectedNote }: ContactProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    businessName: '',
    email: '',
    countryCode: '+91',
    mobileNumber: '',
    service: preselectedService || servicesData[0].title,
    websiteOrInstagram: '',
    description: preselectedNote || '',
  });
  const [botcheck, setBotcheck] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [expiryCountdown, setExpiryCountdown] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const turnstileSiteKey =
    (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || '';
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);

  useEffect(() => {
    if (preselectedService || preselectedNote) {
      setValues((prev) => ({
        ...prev,
        service: preselectedService || prev.service,
        description: preselectedNote || prev.description,
      }));
    }
  }, [preselectedService, preselectedNote]);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileContainerRef.current) return;

    const renderWidget = () => {
      if (!window.turnstile || !turnstileContainerRef.current || turnstileWidgetIdRef.current) {
        return;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        theme: 'dark',
        callback: (token: string) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, [turnstileSiteKey]);

  useEffect(() => {
    if (expiryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setExpiryCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiryCountdown]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const validateAllFields = (data: FormValues): FormErrors => {
    const next: FormErrors = {};
    const cleanName = sanitizeInput(data.name, 80);
    const cleanBiz = sanitizeInput(data.businessName, 100);
    const cleanEmail = sanitizeInput(data.email, 150).toLowerCase();
    const digits = data.mobileNumber.replace(/\D/g, '');
    const cleanDesc = sanitizeInput(data.description, 2500);
    const cleanUrl = sanitizeInput(data.websiteOrInstagram, 200);

    if (cleanName.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(cleanName) || !/[a-zA-Z]{2,}/.test(cleanName)) {
      next.name = 'Please enter a valid customer name using letters (at least 2 characters).';
    }
    if (cleanBiz.length < 2) {
      next.businessName = 'Please enter your business or brand name (at least 2 characters).';
    }

    const syntaxRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
    if (!syntaxRegex.test(cleanEmail)) {
      next.email = 'Please enter a valid email address.';
    } else {
      const domain = cleanEmail.split('@')[1] ?? '';
      if (DISPOSABLE_DOMAINS.has(domain)) {
        next.email =
          'Temporary or disposable email addresses are not accepted. Please use a real personal or business email.';
      }
    }

    if (data.countryCode === '+91') {
      if (!/^[6-9]\d{9}$/.test(digits)) {
        next.mobileNumber = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
      }
    } else if (digits.length < 7 || digits.length > 14) {
      next.mobileNumber = 'Enter a valid mobile number (7–14 digits).';
    }

    if (!data.service.trim()) {
      next.service = 'Please select a service.';
    }

    if (cleanUrl) {
      const isHttpUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(cleanUrl);
      const isIgHandle = /^@[a-zA-Z0-9._]{2,30}$/.test(cleanUrl);
      if (!isHttpUrl && !isIgHandle) {
        next.websiteOrInstagram =
          'Enter a valid URL starting with https:// or an @instagram handle.';
      }
    }

    const alphaNum = cleanDesc.replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const words = alphaNum.split(/\s+/).filter((w) => w.length >= 2);
    const uniqueChars = new Set(alphaNum.replace(/\s+/g, '').toLowerCase()).size;
    if (alphaNum.length < 30 || words.length < 5 || uniqueChars < 6) {
      next.description =
        'Please provide a meaningful project description (at least 30 characters and 5 words).';
    }

    return next;
  };

  const initiateVerification = async () => {
    if (botcheck.trim().length > 0) {
      setSubmitState({ status: 'error', message: 'Submission blocked by spam protection.' });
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
        message: 'Please wait a few seconds before sending another verification request.',
      });
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setSubmitState({
        status: 'error',
        message: 'Please complete the security CAPTCHA check before submitting.',
      });
      return;
    }

    const validationErrors = validateAllFields(values);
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
      countryCode: values.countryCode,
      mobileNumber: values.mobileNumber.replace(/\D/g, ''),
      service: sanitizeInput(values.service, 100),
      websiteOrInstagram: sanitizeInput(values.websiteOrInstagram, 200),
      description: sanitizeInput(values.description, 2500),
      turnstileToken,
      botcheck,
      formLoadedAt: formLoadedAtRef.current,
    };

    setOtpError('');
    setSubmitState({ status: 'submitting' });

    try {
      const apiRes = await fetch('/api/whatsapp-enquiry-init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(cleanPayload),
      });

      const apiData = (await apiRes.json().catch(() => null)) as
        | {
            status?: string;
            challengeToken?: string;
            phone?: string;
            expiresInSeconds?: number;
            message?: string;
            error?: string;
          }
        | null;

      if (
        apiRes.status === 404 ||
        apiRes.status === 501 ||
        apiData?.status === 'whatsapp_api_unconfigured'
      ) {
        setSubmitState({
          status: 'unconfigured',
          message:
            apiData?.error ||
            'Automatic WhatsApp verification requires WHATSAPP_CLOUD_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_VERIFY_NUMBER, and OTP_SECRET configured on Vercel.',
        });
        return;
      }

      if (!apiRes.ok || !apiData?.challengeToken || !apiData?.phone) {
        setSubmitState({
          status: 'error',
          message:
            apiData?.error ||
            'Could not send WhatsApp verification code right now. Please try again.',
        });
        return;
      }

      lastSubmitAtRef.current = Date.now();
      setOtpInput('');
      setExpiryCountdown(apiData.expiresInSeconds ?? 600);
      setResendCooldown(60);

      if (window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken('');
      }

      setSubmitState({
        status: 'otp_sent',
        challengeToken: apiData.challengeToken,
        phone: apiData.phone,
        message:
          apiData.message ||
          `A 6-digit verification code has been sent to your WhatsApp (${apiData.phone}).`,
      });
    } catch {
      setSubmitState({
        status: 'unconfigured',
        message:
          'WhatsApp verification API is unreachable in local Vite dev. Deploy on Vercel with WhatsApp Cloud API credentials configured.',
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await initiateVerification();
  };

  const handleVerifyOtp = async () => {
    if (submitState.status !== 'otp_sent') return;

    const cleanOtp = otpInput.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setOtpError('Please enter the 6-digit verification code sent to your WhatsApp.');
      return;
    }

    const { challengeToken, phone } = submitState;
    setOtpError('');
    setSubmitState({ status: 'verifying', challengeToken, phone });

    try {
      const res = await fetch('/api/whatsapp-verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ challengeToken, otp: cleanOtp }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            verified?: boolean;
            verifiedPhone?: string;
            message?: string;
            error?: string;
          }
        | null;

      if (!res.ok || !data?.verified) {
        setSubmitState({
          status: 'otp_sent',
          challengeToken,
          phone,
          message: `Verification code sent to ${phone}.`,
        });
        setOtpError(data?.error || 'Incorrect or expired verification code.');
        return;
      }

      setExpiryCountdown(0);
      setSubmitState({
        status: 'verified',
        verifiedPhone: data.verifiedPhone || phone,
        message:
          data.message ||
          'WhatsApp verified! Your enquiry is now VERIFIED and has been sent to AI CREATIVES TN.',
      });
      setValues({
        name: '',
        businessName: '',
        email: '',
        countryCode: '+91',
        mobileNumber: '',
        service: servicesData[0].title,
        websiteOrInstagram: '',
        description: '',
      });
      setOtpInput('');
    } catch {
      setSubmitState({
        status: 'otp_sent',
        challengeToken,
        phone,
        message: `Verification code sent to ${phone}.`,
      });
      setOtpError('Network error while verifying your code. Please try again.');
    }
  };

  const meaningfulChars = sanitizeInput(values.description, 2500).replace(/[^a-zA-Z0-9\s]/g, '').trim().length;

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
                Follow our official updates or reach us through Instagram, Email, or Telegram.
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

                <a
                  href={siteConfig.whatsapp.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 transition-all hover:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                      <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">WhatsApp Channel</p>
                      <p className="truncate text-xs text-emerald-200/80">
                        Follow AI CREATIVES TN updates
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-emerald-400/30 px-3 py-1 text-xs font-medium text-emerald-200 transition-colors group-hover:bg-emerald-500/20">
                    Join Channel
                  </span>
                </a>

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
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Customer Name <span className="text-[#A020F0]">*</span>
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
                  {errors.name && <p className="mt-1.5 text-xs text-rose-400">{errors.name}</p>}
                </div>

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

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Email <span className="text-[#A020F0]">*</span>
                  </label>
                  <div className="relative mt-2">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={150}
                      value={values.email}
                      onChange={(e) => setValues({ ...values, email: e.target.value })}
                      placeholder="you@yourcompany.com"
                      aria-invalid={Boolean(errors.email)}
                      className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>
                  {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>}
                </div>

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

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-mobile"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    WhatsApp Mobile Number <span className="text-[#A020F0]">*</span>
                  </label>
                  <div className="mt-2 flex gap-2">
                    <select
                      aria-label="Country code"
                      value={values.countryCode}
                      onChange={(e) => setValues({ ...values, countryCode: e.target.value })}
                      className="w-[110px] shrink-0 rounded-xl border border-white/10 bg-[#050508] px-2.5 py-3 text-sm text-white transition-colors focus:border-[#A020F0] focus:outline-none"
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
                        onChange={(e) => setValues({ ...values, mobileNumber: e.target.value })}
                        placeholder={values.countryCode === '+91' ? '10-digit number' : 'Mobile number'}
                        aria-invalid={Boolean(errors.mobileNumber)}
                        className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-3 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                      />
                    </div>
                  </div>
                  {errors.mobileNumber && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.mobileNumber}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-website"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Website / Instagram <span className="text-[#A1A1AA]">(Optional)</span>
                  </label>
                  <div className="relative mt-2">
                    <Globe
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-website"
                      type="text"
                      maxLength={200}
                      value={values.websiteOrInstagram}
                      onChange={(e) =>
                        setValues({ ...values, websiteOrInstagram: e.target.value })
                      }
                      placeholder="https://... or @yourbrand"
                      aria-invalid={Boolean(errors.websiteOrInstagram)}
                      className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>
                  {errors.websiteOrInstagram && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.websiteOrInstagram}</p>
                  )}
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="contact-description"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Project Description <span className="text-[#A020F0]">*</span>
                  </label>
                  <span
                    className={`text-xs ${
                      meaningfulChars >= 30 ? 'text-emerald-400' : 'text-[#A1A1AA]'
                    }`}
                  >
                    {meaningfulChars}/30 min chars
                  </span>
                </div>
                <textarea
                  id="contact-description"
                  rows={4}
                  maxLength={2500}
                  value={values.description}
                  onChange={(e) => setValues({ ...values, description: e.target.value })}
                  placeholder="Describe your project goals, target audience, style preferences, and timeline (minimum 30 characters)..."
                  aria-invalid={Boolean(errors.description)}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
                )}
              </div>

              {turnstileSiteKey && (
                <div className="mt-5">
                  <div ref={turnstileContainerRef} />
                </div>
              )}

              {/* Automatic WhatsApp OTP Verification Panel */}
              {(submitState.status === 'otp_sent' || submitState.status === 'verifying') && (
                <div className="mt-5 space-y-3 rounded-2xl border border-[#A020F0]/45 bg-[#050508]/90 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E9D5FF] uppercase">
                      <ShieldCheck className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                      <span>Verify WhatsApp Code</span>
                    </div>
                    {expiryCountdown > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-0.5 text-xs text-[#D4D4D8]">
                        <Clock className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                        <span>Expires in {formatCountdown(expiryCountdown)}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#D4D4D8]">
                    Enter the 6-digit verification code sent to{' '}
                    <span className="font-semibold text-white">{submitState.phone}</span>.
                  </p>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <input
                      id="contact-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      aria-label="Enter 6-digit WhatsApp verification code"
                      className="w-full rounded-xl border border-white/15 bg-[#0b0b10] px-4 py-2.5 text-sm tracking-[0.25em] text-white placeholder-[#A1A1AA]/50 placeholder:tracking-normal focus:border-[#A020F0] focus:outline-none sm:max-w-[200px]"
                    />

                    <button
                      type="button"
                      onClick={() => void handleVerifyOtp()}
                      disabled={submitState.status === 'verifying'}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(160,32,240,0.4)] disabled:opacity-60 sm:text-sm"
                    >
                      <span>
                        {submitState.status === 'verifying' ? 'Verifying...' : 'Verify & Complete'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void initiateVerification()}
                      disabled={resendCooldown > 0}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend Code'}
                      </span>
                    </button>
                  </div>

                  {otpError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {otpError}
                    </p>
                  )}
                </div>
              )}

              {submitState.status === 'verified' && (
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
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  <p>{submitState.message}</p>
                </div>
              )}

              {submitState.status === 'error' && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  <p>{submitState.message}</p>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#A1A1AA]">
                  Automatic WhatsApp OTP verification — no manual approval delay.
                </p>
                <button
                  type="submit"
                  disabled={
                    submitState.status === 'submitting' ||
                    submitState.status === 'otp_sent' ||
                    submitState.status === 'verifying'
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(160,32,240,0.45)] transition-all hover:scale-[1.02] hover:shadow-[0_0_38px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:opacity-55"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitState.status === 'submitting'
                      ? 'Sending WhatsApp Code...'
                      : 'Submit & Verify WhatsApp'}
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
