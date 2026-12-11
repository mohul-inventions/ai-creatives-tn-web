import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Clock, MessageCircle, RefreshCw } from 'lucide-react';
import { getWhatsAppUrl } from '../config/site';
import { posterPackages, websitePackages, type PricingTier } from '../data/pricing';
import { Reveal, SectionHeading } from './MotionPrimitives';

interface PricingProps {
  onSelectPackage: (tier: PricingTier) => void;
}

export function Pricing({ onSelectPackage }: PricingProps) {
  const [activeTab, setActiveTab] = useState<'website' | 'poster'>('website');
  const shouldReduceMotion = useReducedMotion();

  const tiers = activeTab === 'website' ? websitePackages : posterPackages;

  const handleChoose = (tier: PricingTier) => {
    onSelectPackage(tier);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section id="pricing" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Transparent Packages"
          title="Flexible Creative Pricing"
          description="Clear deliverables, defined revision rounds, and honest timelines — choose a package tailored to your current stage."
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
          {tiers.map((tier, idx) => {
            const whatsappUrl = getWhatsAppUrl(
              `Hello AI CREATIVES TN! I am interested in the ${tier.name} package (${tier.price}).`,
            );

            return (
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
                    onClick={() => handleChoose(tier)}
                    className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] ${
                      tier.featured
                        ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] hover:shadow-[0_0_36px_rgba(160,32,240,0.75)]'
                        : 'border border-white/15 bg-white/[0.04] text-white hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15'
                    }`}
                  >
                    <span>Select {tier.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-6 py-2.5 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Enquire on WhatsApp</span>
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
