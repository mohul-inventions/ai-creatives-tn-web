import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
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
  service: string;
  websiteOrInstagram: string;
  description: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

type OtpState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'sent'; message: string }
  | { status: 'verifying' }
  | { status: 'verified'; verifiedEmail: string }
  | { status: 'error'; message: string; expired?: boolean }
  | { status: 'unconfigured'; message: string };

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string };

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
    service: preselectedService || servicesData[0].title,
    websiteOrInstagram: '',
    description: preselectedNote || '',
  });
  const [botcheck, setBotcheck] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  // Email OTP state
  const [otpInput, setOtpInput] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [verificationProof, setVerificationProof] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [expiryCountdown, setExpiryCountdown] = useState(0);
  const [otpState, setOtpState] = useState<OtpState>({ status: 'idle' });

  // Cloudflare Turnstile CAPTCHA state
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || '';
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const lastFingerprintRef = useRef<string>('');

  useEffect(() => {
    if (preselectedService || preselectedNote) {
      setValues((prev) => ({
        ...prev,
        service: preselectedService || prev.service,
        description: preselectedNote || prev.description,
      }));
    }
  }, [preselectedService, preselectedNote]);

  // Load Cloudflare Turnstile when VITE_TURNSTILE_SITE_KEY is configured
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

  // 60-second resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  // 5-minute OTP expiry countdown timer
  useEffect(() => {
    if (expiryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setExpiryCountdown((prev) => {
        if (prev <= 1) {
          setOtpState((curr) =>
            curr.status === 'sent'
              ? {
                  status: 'error',
                  expired: true,
                  message: 'Your 5-minute OTP has expired. Please click Resend OTP.',
                }
              : curr,
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiryCountdown]);

  const whatsappUrl = getWhatsAppUrl();

  const validateEmailField = (rawEmail: string): string | undefined => {
    const cleanEmail = sanitizeInput(rawEmail, 150).toLowerCase();
    const syntaxRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
    if (!syntaxRegex.test(cleanEmail)) {
      return 'Please enter a valid email address.';
    }
    const domain = cleanEmail.split('@')[1] ?? '';
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return 'Temporary or disposable email addresses are not accepted. Please use a real personal or business email.';
    }
    return undefined;
  };

  const validateAllFields = (data: FormValues): FormErrors => {
    const next: FormErrors = {};
    const cleanName = sanitizeInput(data.name, 80);
    const cleanBiz = sanitizeInput(data.businessName, 100);
    const cleanDesc = sanitizeInput(data.description, 2500);
    const cleanUrl = sanitizeInput(data.websiteOrInstagram, 200);

    if (cleanName.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(cleanName) || !/[a-zA-Z]{2,}/.test(cleanName)) {
      next.name = 'Please enter a valid customer name using letters (at least 2 characters).';
    }
    if (cleanBiz.length < 2) {
      next.businessName = 'Please enter your business or brand name (at least 2 characters).';
    }

    const emailErr = validateEmailField(data.email);
    if (emailErr) {
      next.email = emailErr;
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

  const handleEmailChange = (nextEmail: string) => {
    setValues((prev) => ({ ...prev, email: nextEmail }));
    // Reset OTP verification whenever email changes
    if (challengeToken || verificationProof || otpState.status !== 'idle') {
      setChallengeToken('');
      setVerificationProof('');
      setOtpInput('');
      setExpiryCountdown(0);
      setOtpState({ status: 'idle' });
    }
  };

  const handleSendOtp = async () => {
    const emailErr = validateEmailField(values.email);
    if (emailErr) {
      setErrors((prev) => ({ ...prev, email: emailErr }));
      setOtpState({ status: 'error', message: emailErr });
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setOtpState({
        status: 'error',
        message: 'Please complete the security CAPTCHA check before requesting an OTP.',
      });
      return;
    }

    setErrors((prev) => ({ ...prev, email: undefined }));
    setOtpState({ status: 'sending' });

    try {
      const res = await fetch('/api/otp-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: sanitizeInput(values.email, 150).toLowerCase(),
          turnstileToken,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            status?: string;
            challengeToken?: string;
            email?: string;
            expiresInSeconds?: number;
            resendCooldownSeconds?: number;
            retryAfterSec?: number;
            error?: string;
          }
        | null;

      if (res.status === 404 || res.status === 501 || data?.status === 'email_otp_unconfigured') {
        setOtpState({
          status: 'unconfigured',
          message:
            'Real Email OTP delivery is not configured on the server yet (missing RESEND_API_KEY and OTP_SECRET in Vercel Environment Variables). Please connect directly via WhatsApp, Instagram, or Email on the left.',
        });
        return;
      }

      if (!res.ok || !data?.challengeToken) {
        if (data?.retryAfterSec) {
          setResendCooldown(data.retryAfterSec);
        }
        setOtpState({
          status: 'error',
          message: data?.error || 'Could not send Email OTP. Please check your email and try again.',
        });
        return;
      }

      setChallengeToken(data.challengeToken);
      setVerificationProof('');
      setOtpInput('');
      setExpiryCountdown(data.expiresInSeconds ?? 300);
      setResendCooldown(data.resendCooldownSeconds ?? 60);
      setOtpState({
        status: 'sent',
        message: `A 6-digit OTP has been sent to ${data.email}. Check your inbox (and spam folder).`,
      });
    } catch {
      setOtpState({
        status: 'unconfigured',
        message:
          'Email OTP endpoint is unreachable in local static preview. Deploy on Vercel with RESEND_API_KEY and OTP_SECRET configured to send real Email OTPs.',
      });
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otpInput.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setOtpState({
        status: 'error',
        message: 'Please enter the 6-digit OTP sent to your email address.',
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
            email?: string;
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
      setExpiryCountdown(0);
      setOtpState({
        status: 'verified',
        verifiedEmail: data.email || sanitizeInput(values.email, 150).toLowerCase(),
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
        message: 'Please wait a few seconds before sending another enquiry.',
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

    if (!verificationProof) {
      setSubmitState({
        status: 'error',
        message: 'Please verify your email via OTP before submitting your project brief.',
      });
      return;
    }

    const cleanPayload = {
      name: sanitizeInput(values.name, 80),
      businessName: sanitizeInput(values.businessName, 100),
      email: sanitizeInput(values.email, 150).toLowerCase(),
      service: sanitizeInput(values.service, 100),
      websiteOrInstagram: sanitizeInput(values.websiteOrInstagram, 200),
      description: sanitizeInput(values.description, 2500),
      verificationProof,
      turnstileToken,
      botcheck,
      formLoadedAt: formLoadedAtRef.current,
    };

    const fingerprint = `${cleanPayload.email}|${cleanPayload.service}|${cleanPayload.description}`;
    if (lastFingerprintRef.current === fingerprint) {
      setSubmitState({
        status: 'error',
        message:
          'You already submitted this exact enquiry. Please update your message if you need to add details.',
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
          message: apiData?.error || 'Could not submit your verified enquiry. Please try again.',
        });
        return;
      }

      lastSubmitAtRef.current = Date.now();
      lastFingerprintRef.current = fingerprint;

      if (window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken('');
      }

      setSubmitState({
        status: 'success',
        message:
          apiData?.message ||
          'Email verified and project brief delivered to AI CREATIVES TN!',
      });
      setValues({
        name: '',
        businessName: '',
        email: '',
        service: servicesData[0].title,
        websiteOrInstagram: '',
        description: '',
      });
      setOtpInput('');
      setChallengeToken('');
      setVerificationProof('');
      setExpiryCountdown(0);
      setOtpState({ status: 'idle' });
    } catch {
      setSubmitState({
        status: 'error',
        message:
          'Network error while submitting your verified enquiry. Please try again or reach us on WhatsApp.',
      });
    }
  };

  const isEmailVerified = otpState.status === 'verified' && Boolean(verificationProof);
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
                {/* Customer Name */}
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

                {/* Optional Website / Instagram URL */}
                <div>
                  <label
                    htmlFor="contact-website"
                    className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                  >
                    Website / Instagram URL <span className="text-[#A1A1AA]">(Optional)</span>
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

              {/* Email + Send OTP */}
              <div className="mt-5">
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                >
                  Email (OTP Verification Required) <span className="text-[#A020F0]">*</span>
                </label>

                <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
                  <div className="relative flex-1">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={150}
                      value={values.email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="you@yourcompany.com"
                      aria-invalid={Boolean(errors.email)}
                      className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={
                      otpState.status === 'sending' ||
                      resendCooldown > 0 ||
                      isEmailVerified
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#A020F0]/60 bg-[#A020F0]/15 px-5 py-3 text-xs font-semibold text-[#E9D5FF] transition-all hover:bg-[#A020F0]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isEmailVerified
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

                {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>}
              </div>

              {/* Email OTP Verification Panel */}
              {(challengeToken || otpState.status !== 'idle') && (
                <div className="mt-4 rounded-2xl border border-[#A020F0]/35 bg-[#050508]/90 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E9D5FF] uppercase">
                      <ShieldCheck className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                      <span>Email OTP Verification</span>
                    </div>

                    {isEmailVerified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Email Verified ({otpState.verifiedEmail})</span>
                      </span>
                    ) : (
                      expiryCountdown > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-0.5 text-xs text-[#D4D4D8]">
                          <Clock className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                          <span>Expires in {formatCountdown(expiryCountdown)}</span>
                        </span>
                      )
                    )}
                  </div>

                  {!isEmailVerified && challengeToken && (
                    <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <input
                        id="contact-otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        aria-label="Enter 6-digit email OTP"
                        className="w-full rounded-xl border border-white/15 bg-[#0b0b10] px-4 py-2.5 text-sm tracking-[0.25em] text-white placeholder-[#A1A1AA]/50 placeholder:tracking-normal focus:border-[#A020F0] focus:outline-none sm:max-w-[210px]"
                      />

                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpState.status === 'verifying'}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(160,32,240,0.4)] transition-all hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:opacity-60 sm:text-sm"
                      >
                        <span>
                          {otpState.status === 'verifying' ? 'Verifying...' : 'Verify OTP'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={resendCooldown > 0 || otpState.status === 'sending'}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-white disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend OTP'}
                        </span>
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

              {/* Cloudflare Turnstile Widget (renders when VITE_TURNSTILE_SITE_KEY is configured) */}
              {turnstileSiteKey && (
                <div className="mt-5">
                  <div ref={turnstileContainerRef} />
                </div>
              )}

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
                  {isEmailVerified
                    ? 'Email verified — ready to submit your brief.'
                    : 'Verify your email via OTP to enable submission.'}
                </p>
                <button
                  type="submit"
                  disabled={!isEmailVerified || submitState.status === 'submitting'}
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
