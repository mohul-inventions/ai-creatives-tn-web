import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig } from '../config/site';
import { servicesData } from '../data/services';
import { isSupabaseAuthConfigured, supabase } from '../lib/supabase';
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
  service: string;
  whatsappOptional: string;
  websiteOrInstagram: string;
  description: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string };

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.5l3.2 2.3C7.7 7.7 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 8.2 2.5 4.9 4.7 3.6 7.5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.8 5.5 8.8 5.5z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.5-2.1 3.1l3 2.5c1.8-1.6 2.8-4.1 2.8-7.9z"
      />
    </svg>
  );
}

function sanitizeInput(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function Contact({ preselectedService, preselectedNote }: ContactProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [values, setValues] = useState<FormValues>({
    name: '',
    businessName: '',
    service: preselectedService || servicesData[0].title,
    whatsappOptional: '',
    websiteOrInstagram: '',
    description: preselectedNote || '',
  });
  const [botcheck, setBotcheck] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const turnstileSiteKey =
    (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || '';
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const lastFingerprintRef = useRef<string>('');

  // Listen to Supabase Auth session for Google Sign-In
  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      const googleName =
        (data.session?.user?.user_metadata?.full_name as string | undefined) || '';
      if (googleName) {
        setValues((prev) => ({ ...prev, name: prev.name || googleName }));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      const googleName =
        (nextSession?.user?.user_metadata?.full_name as string | undefined) || '';
      if (googleName) {
        setValues((prev) => ({ ...prev, name: prev.name || googleName }));
      }
      if (event === 'SIGNED_IN') {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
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

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setAuthError(
        'Google Sign-In requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel Environment Variables.',
      );
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        setAuthError(error.message);
        setAuthLoading(false);
      }
    } catch {
      setAuthError('Could not start Google Sign-In. Please try again.');
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setSubmitState({ status: 'idle' });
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!session?.access_token) {
      setSubmitState({
        status: 'error',
        message: 'Please sign in with Google before submitting your project brief.',
      });
      return;
    }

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
      service: sanitizeInput(values.service, 100),
      whatsappOptional: sanitizeInput(values.whatsappOptional, 25),
      websiteOrInstagram: sanitizeInput(values.websiteOrInstagram, 200),
      description: sanitizeInput(values.description, 2500),
      turnstileToken,
      botcheck,
      formLoadedAt: formLoadedAtRef.current,
    };

    const fingerprint = `${session.user.email ?? ''}|${cleanPayload.service}|${cleanPayload.description}`;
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
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(cleanPayload),
      });

      const apiData = (await apiRes.json().catch(() => null)) as
        | {
            status?: string;
            deliveredOnServer?: boolean;
            verifiedEmail?: string;
            verifiedAt?: string;
            spamRisk?: string;
            message?: string;
            error?: string;
          }
        | null;

      if (!apiRes.ok) {
        setSubmitState({
          status: 'error',
          message: apiData?.error || 'Could not submit your project brief. Please try again.',
        });
        return;
      }

      // If Web3Forms blocked Vercel's server IP, deliver directly from the browser after server JWT verification
      if (!apiData?.deliveredOnServer) {
        const w3Res = await fetch(siteConfig.contact.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: siteConfig.contact.web3formsAccessKey,
            subject: `[Google Verified] ${cleanPayload.service} — ${cleanPayload.businessName}`,
            from_name: 'AI CREATIVES TN Website',
            verification_status: 'GOOGLE ACCOUNT VERIFIED',
            verified_at: apiData?.verifiedAt || new Date().toISOString(),
            name: cleanPayload.name,
            business_name: cleanPayload.businessName,
            email: apiData?.verifiedEmail || session.user.email || '',
            service: cleanPayload.service,
            website_or_instagram: cleanPayload.websiteOrInstagram || 'Not provided',
            whatsapp_optional: cleanPayload.whatsappOptional || 'Not provided',
            spam_risk: apiData?.spamRisk || 'low',
            message: cleanPayload.description,
            botcheck: '',
          }),
        });

        const w3Data = (await w3Res.json().catch(() => null)) as
          | { success?: boolean; message?: string }
          | null;

        if (!w3Res.ok || (w3Data && w3Data.success === false)) {
          setSubmitState({
            status: 'error',
            message:
              w3Data?.message ||
              'Google verification succeeded, but Web3Forms could not deliver the message right now.',
          });
          return;
        }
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
          'Thank you! Your Google-verified project brief has been delivered to AI CREATIVES TN.',
      });
      setValues((prev) => ({
        ...prev,
        businessName: '',
        whatsappOptional: '',
        websiteOrInstagram: '',
        description: '',
      }));
    } catch {
      setSubmitState({
        status: 'error',
        message:
          'Network error while submitting your project brief. Please try again or reach us via our direct channels.',
      });
    }
  };

  const meaningfulChars = sanitizeInput(values.description, 2500).replace(/[^a-zA-Z0-9\s]/g, '').trim().length;
  const verifiedEmail = session?.user?.email || '';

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
              {/* Google Sign-In Gate for Spam-Free Enquiries */}
              <div className="mb-6 rounded-2xl border border-[#A020F0]/35 bg-[#050508]/90 p-4 sm:p-5">
                {session ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold tracking-wider text-emerald-300 uppercase">
                          Signed in with Google
                        </p>
                        <p className="truncate text-sm font-medium text-white">
                          {verifiedEmail}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#A1A1AA] transition-colors hover:text-white"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E9D5FF] uppercase">
                        <ShieldCheck className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                        <span>Verify Identity to Submit Enquiry</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                        Sign in with Google to verify your real email and prevent spam. Public
                        browsing requires no login.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleGoogleSignIn()}
                      disabled={authLoading}
                      className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:border-[#A020F0] hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:opacity-60"
                    >
                      <GoogleGlyph />
                      <span>{authLoading ? 'Redirecting...' : 'Continue with Google'}</span>
                    </button>
                  </div>
                )}

                {!isSupabaseAuthConfigured && !session && (
                  <p className="mt-3 text-xs text-amber-200/90">
                    Setup needed: Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in Vercel Environment
                    Variables and enable Google Provider in Supabase Auth.
                  </p>
                )}

                {authError && (
                  <p role="alert" className="mt-2.5 text-xs text-rose-400">
                    {authError}
                  </p>
                )}
              </div>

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
                    Verified Google Email
                  </label>
                  <div className="relative mt-2">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-email"
                      type="email"
                      readOnly
                      value={verifiedEmail}
                      placeholder="Sign in with Google above"
                      className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-[#D4D4D8] placeholder-[#A1A1AA]/50 focus:outline-none"
                    />
                  </div>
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
                    WhatsApp / Phone <span className="text-[#A1A1AA]">(Optional)</span>
                  </label>
                  <div className="relative mt-2">
                    <Phone
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-mobile"
                      type="tel"
                      maxLength={20}
                      value={values.whatsappOptional}
                      onChange={(e) =>
                        setValues({ ...values, whatsappOptional: e.target.value })
                      }
                      placeholder="+91 ..."
                      className="w-full rounded-xl border border-white/10 bg-[#050508] py-3 pr-4 pl-10 text-sm text-white placeholder-[#A1A1AA]/50 transition-colors focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>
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
                  {session
                    ? 'Google account verified — ready to submit.'
                    : 'Sign in with Google above to enable submission.'}
                </p>
                <button
                  type="submit"
                  disabled={!session || submitState.status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(160,32,240,0.45)] transition-all hover:scale-[1.02] hover:shadow-[0_0_38px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitState.status === 'submitting' ? 'Submitting...' : 'Submit Project Brief'}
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
