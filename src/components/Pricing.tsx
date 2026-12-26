import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { siteConfig } from '../config/site';
import { posterPackages, websitePackages, type PricingTier } from '../data/pricing';
import { Reveal, SectionHeading } from './MotionPrimitives';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface PricingProps {
  onSelectPackage: (tier: PricingTier) => void;
}

type PaymentStatus =
  | { status: 'idle' }
  | { status: 'creating_order' }
  | { status: 'verifying' }
  | { status: 'paid'; paymentId: string; orderId: string; amountDisplay: string }
  | { status: 'unconfigured'; message: string }
  | { status: 'error'; message: string };

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function Pricing({ onSelectPackage }: PricingProps) {
  const [activeTab, setActiveTab] = useState<'website' | 'poster'>('website');
  const [checkoutTier, setCheckoutTier] = useState<PricingTier | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>({ status: 'idle' });
  const shouldReduceMotion = useReducedMotion();

  const tiers = activeTab === 'website' ? websitePackages : posterPackages;

  useEffect(() => {
    if (!checkoutTier) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCheckoutTier(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [checkoutTier]);

  const handleChoose = (tier: PricingTier) => {
    onSelectPackage(tier);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  const openPaymentModal = (tier: PricingTier) => {
    setCheckoutTier(tier);
    setPaymentStatus({ status: 'idle' });
  };

  const handleStartPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!checkoutTier) return;

    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim().toLowerCase();
    const cleanPhone = customerPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setPaymentStatus({ status: 'error', message: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setPaymentStatus({ status: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPhone.length < 10) {
      setPaymentStatus({ status: 'error', message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    setPaymentStatus({ status: 'creating_order' });

    try {
      const orderRes = await fetch('/api/razorpay-create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          packageId: checkoutTier.id,
          customerName: cleanName,
          customerEmail: cleanEmail,
          customerPhone: cleanPhone,
        }),
      });

      const orderData = (await orderRes.json().catch(() => null)) as
        | {
            status?: string;
            orderId?: string;
            amount?: number;
            currency?: string;
            keyId?: string;
            packageName?: string;
            amountDisplay?: string;
            error?: string;
          }
        | null;

      if (
        orderRes.status === 404 ||
        orderRes.status === 501 ||
        orderData?.status === 'razorpay_unconfigured'
      ) {
        setPaymentStatus({
          status: 'unconfigured',
          message:
            orderData?.error ||
            'Razorpay is not configured on the server yet (add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables).',
        });
        return;
      }

      if (!orderRes.ok || !orderData?.orderId || !orderData?.keyId) {
        setPaymentStatus({
          status: 'error',
          message: orderData?.error || 'Could not initiate Razorpay order.',
        });
        return;
      }

      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        setPaymentStatus({
          status: 'error',
          message: 'Failed to load Razorpay Checkout script. Please check your connection.',
        });
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: siteConfig.brandName,
        description: `${checkoutTier.name} (${checkoutTier.price})`,
        image: siteConfig.logoPath,
        order_id: orderData.orderId,
        prefill: {
          name: cleanName,
          email: cleanEmail,
          contact: cleanPhone,
        },
        theme: {
          color: '#A020F0',
        },
        modal: {
          ondismiss: () => {
            setPaymentStatus((curr) =>
              curr.status === 'creating_order' ? { status: 'idle' } : curr,
            );
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setPaymentStatus({ status: 'verifying' });
          try {
            const verifyRes = await fetch('/api/razorpay-verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                ...response,
                packageId: checkoutTier.id,
                customerName: cleanName,
                customerEmail: cleanEmail,
                customerPhone: cleanPhone,
              }),
            });

            const verifyData = (await verifyRes.json().catch(() => null)) as
              | {
                  verified?: boolean;
                  paymentId?: string;
                  orderId?: string;
                  amountDisplay?: string;
                  error?: string;
                }
              | null;

            if (!verifyRes.ok || !verifyData?.verified) {
              setPaymentStatus({
                status: 'error',
                message:
                  verifyData?.error ||
                  'Payment signature verification failed. Please contact aicreativestn@gmail.com.',
              });
              return;
            }

            // Relay verified receipt to agency email via Web3Forms
            await fetch(siteConfig.contact.formEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                access_key: siteConfig.contact.web3formsAccessKey,
                subject: `[RAZORPAY PAID: ${checkoutTier.price}] ${checkoutTier.name} — ${cleanName}`,
                from_name: 'AI CREATIVES TN Payments',
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                package: checkoutTier.name,
                amount: checkoutTier.price,
                razorpay_payment_id: verifyData.paymentId,
                razorpay_order_id: verifyData.orderId,
                message: `Verified Razorpay payment for ${checkoutTier.name} (${checkoutTier.price}).`,
                botcheck: '',
              }),
            }).catch(() => null);

            setPaymentStatus({
              status: 'paid',
              paymentId: verifyData.paymentId || response.razorpay_payment_id,
              orderId: verifyData.orderId || response.razorpay_order_id,
              amountDisplay: verifyData.amountDisplay || checkoutTier.price,
            });
          } catch {
            setPaymentStatus({
              status: 'error',
              message: 'Network error while verifying payment signature.',
            });
          }
        },
      });

      rzp.open();
    } catch {
      setPaymentStatus({
        status: 'unconfigured',
        message:
          'Razorpay order API is unreachable in local Vite dev. Deploy on Vercel with RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET configured.',
      });
    }
  };

  return (
    <section id="pricing" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Transparent Packages"
          title="Flexible Creative Pricing"
          description="Clear deliverables, defined revision rounds, and honest timelines — choose a package or pay securely online."
        />

        {/* Package Type Switcher */}
        <Reveal delay={0.1} className="mt-10 flex justify-center">
          <div
            className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-white/10 bg-[#0b0b10] p-1.5"
            role="tablist"
            aria-label="Pricing package categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'website'}
              onClick={() => setActiveTab('website')}
              className={`rounded-full px-5 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:px-7 sm:text-sm ${
                activeTab === 'website'
                  ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)]'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Website Packages
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'poster'}
              onClick={() => setActiveTab('poster')}
              className={`rounded-full px-5 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:px-7 sm:text-sm ${
                activeTab === 'poster'
                  ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)]'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Poster Packages
            </button>
          </div>
        </Reveal>

        {/* Pricing Cards */}
        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {tiers.map((tier, idx) => (
            <motion.div
              key={tier.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className={`relative flex h-full flex-col justify-between rounded-3xl border p-6 sm:p-8 ${
                tier.featured
                  ? 'border-[#A020F0]/70 bg-gradient-to-b from-[#140d1f] to-[#09090e] shadow-[0_20px_70px_-15px_rgba(160,32,240,0.35)]'
                  : 'border-white/10 bg-[#0b0b10]'
              }`}
            >
              {tier.badge && (
                <span className="absolute -top-3.5 right-6 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-3.5 py-1 text-xs font-semibold text-white shadow-[0_0_16px_rgba(160,32,240,0.6)]">
                  {tier.badge}
                </span>
              )}

              <div>
                <h3 className="text-2xl font-bold text-white">{tier.name}</h3>
                <p className="mt-2 min-h-[44px] text-sm leading-relaxed text-[#A1A1AA]">
                  {tier.description}
                </p>

                <div className="mt-6 border-y border-white/10 py-5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-white">{tier.price}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#A1A1AA]">{tier.billingNote}</p>
                </div>

                <ul className="mt-6 space-y-3">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3 text-sm text-[#D4D4D8]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A020F0]/20 text-[#D8B4FE]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-3">
                <div className="space-y-1.5 rounded-2xl border border-white/5 bg-white/[0.02] p-3.5 text-xs text-[#A1A1AA]">
                  <p className="flex items-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#A020F0]" aria-hidden="true" />
                    <span>{tier.revisions}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#A020F0]" aria-hidden="true" />
                    <span>Estimated delivery: {tier.deliveryEstimate}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openPaymentModal(tier)}
                  className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] ${
                    tier.featured
                      ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] hover:shadow-[0_0_36px_rgba(160,32,240,0.75)]'
                      : 'border border-[#A020F0]/55 bg-[#A020F0]/15 text-white hover:bg-[#A020F0]/25'
                  }`}
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  <span>Pay Now ({tier.price})</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChoose(tier)}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3 text-xs font-semibold text-white transition-all duration-300 hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:text-sm"
                >
                  <span>Enquire First ({tier.name})</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href={siteConfig.whatsapp.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-6 py-2.5 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Join Our WhatsApp Channel</span>
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Razorpay Checkout Modal */}
      <AnimatePresence>
        {checkoutTier && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCheckoutTier(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="razorpay-modal-title"
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-[#A020F0]/45 bg-[#0b0b12] p-6 shadow-[0_24px_80px_rgba(160,32,240,0.3)] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setCheckoutTier(null)}
                className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#A1A1AA] hover:text-white"
                aria-label="Close payment checkout"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3 py-1 text-xs font-semibold text-[#E9D5FF] uppercase">
                <ShieldCheck className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                <span>Secure Razorpay Checkout</span>
              </div>

              <h3 id="razorpay-modal-title" className="mt-4 text-2xl font-bold text-white">
                {checkoutTier.name}
              </h3>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                Amount: <span className="font-bold text-white">{checkoutTier.price}</span> •{' '}
                {checkoutTier.deliveryEstimate}
              </p>

              {paymentStatus.status === 'paid' ? (
                <div className="mt-6 space-y-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-sm text-emerald-200">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span>Payment Verified!</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    Thank you! Your payment of {paymentStatus.amountDisplay} has been verified and
                    our team has been notified.
                  </p>
                  <div className="space-y-1 rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-[#D4D4D8]">
                    <p>Payment ID: {paymentStatus.paymentId}</p>
                    <p>Order ID: {paymentStatus.orderId}</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleStartPayment(e)} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="rzp-name"
                      className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                    >
                      Full Name <span className="text-[#A020F0]">*</span>
                    </label>
                    <input
                      id="rzp-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-2.5 text-sm text-white focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rzp-email"
                      className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                    >
                      Email for Receipt <span className="text-[#A020F0]">*</span>
                    </label>
                    <input
                      id="rzp-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-2.5 text-sm text-white focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rzp-phone"
                      className="block text-xs font-semibold tracking-wider text-[#D4D4D8] uppercase"
                    >
                      Mobile Number <span className="text-[#A020F0]">*</span>
                    </label>
                    <input
                      id="rzp-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050508] px-4 py-2.5 text-sm text-white focus:border-[#A020F0] focus:outline-none"
                    />
                  </div>

                  {paymentStatus.status === 'error' && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <p>{paymentStatus.message}</p>
                    </div>
                  )}

                  {paymentStatus.status === 'unconfigured' && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <p>{paymentStatus.message}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      paymentStatus.status === 'creating_order' ||
                      paymentStatus.status === 'verifying'
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {paymentStatus.status === 'creating_order'
                        ? 'Creating Order...'
                        : paymentStatus.status === 'verifying'
                          ? 'Verifying Payment...'
                          : `Proceed to Pay ${checkoutTier.price}`}
                    </span>
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
