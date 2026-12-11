import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Eye, ImagePlus, Layers, Sparkles, X } from 'lucide-react';
import { siteConfig } from '../config/site';
import {
  portfolioCategories,
  portfolioShowcases,
  type PortfolioCategory,
  type PortfolioShowcase,
} from '../data/portfolio';
import { Reveal, SectionHeading } from './MotionPrimitives';

interface PortfolioProps {
  onRequestSimilar: (conceptTitle: string) => void;
}

function ShowcaseVisual({ item }: { item: PortfolioShowcase }) {
  if (item.presentationType === 'brand-identity') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-[#A020F0]/35 bg-[#050508] p-4">
        <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#A020F0]/30 blur-2xl" />
        <div className="flex items-center gap-4">
          <img
            src={siteConfig.logoPath}
            alt="AI CREATIVES TN Brand Emblem"
            loading="lazy"
            className="h-20 w-20 shrink-0 rounded-full border-2 border-[#A020F0]/70 object-cover shadow-[0_0_24px_rgba(160,32,240,0.45)]"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-[#E9D5FF] uppercase">
              {item.mockup.brandHeader}
            </p>
            <p className="mt-1 text-base leading-snug font-bold text-white">
              {item.mockup.heroHeadline}
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">{siteConfig.handle}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
          {item.mockup.featureCards.map((swatch) => (
            <div
              key={swatch.label}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2"
            >
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                style={{ backgroundColor: swatch.value }}
              />
              <div className="min-w-0">
                <span className="block truncate text-[10px] text-[#A1A1AA]">{swatch.label}</span>
                <span className="block truncate text-[10px] font-semibold text-white">
                  {swatch.value}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.presentationType === 'restaurant') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-[#140d0a] to-[#050508] p-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <span className="text-[11px] font-bold tracking-widest text-amber-300 uppercase">
            {item.mockup.brandHeader}
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
            Table Booking UI
          </span>
        </div>
        <h4 className="mt-3 text-base leading-snug font-bold text-white">
          {item.mockup.heroHeadline}
        </h4>
        <div className="mt-3 space-y-1.5">
          {item.mockup.featureCards.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-3 py-1.5 text-xs"
            >
              <span className="text-[#D4D4D8]">{row.label}</span>
              <span className="font-semibold text-amber-300">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.presentationType === 'bakery') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-pink-500/25 bg-gradient-to-br from-[#170b14] to-[#050508] p-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <span className="text-[11px] font-bold tracking-widest text-pink-300 uppercase">
            {item.mockup.brandHeader}
          </span>
          <span className="rounded-full border border-pink-400/30 bg-pink-500/10 px-2 py-0.5 text-[10px] text-pink-200">
            Patisserie Storefront
          </span>
        </div>
        <h4 className="mt-3 text-base leading-snug font-bold text-white">
          {item.mockup.heroHeadline}
        </h4>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.mockup.featureCards.map((pill) => (
            <div
              key={pill.label}
              className="flex-1 min-w-[90px] rounded-xl border border-pink-400/20 bg-pink-500/10 px-2.5 py-2 text-center"
            >
              <span className="block text-[10px] text-pink-200/80">{pill.label}</span>
              <span className="mt-0.5 block text-xs font-bold text-white">{pill.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#7200FF]/35 bg-gradient-to-br from-[#100a1c] to-[#050508] p-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <span className="text-[11px] font-bold tracking-widest text-[#D8B4FE] uppercase">
          {item.mockup.brandHeader}
        </span>
        <span className="rounded-full border border-[#A020F0]/35 bg-[#A020F0]/15 px-2 py-0.5 text-[10px] text-[#E9D5FF]">
          Editorial Lookbook
        </span>
      </div>
      <div className="mt-3 grid grid-cols-12 gap-3 items-center">
        <div className="col-span-7">
          <h4 className="text-base leading-snug font-bold text-white">
            {item.mockup.heroHeadline}
          </h4>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#A1A1AA]">
            {item.mockup.heroSub}
          </p>
        </div>
        <div className="col-span-5 space-y-1.5">
          {item.mockup.featureCards.map((tag) => (
            <div
              key={tag.label}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px]"
            >
              <span className="block text-[9px] text-[#A1A1AA] uppercase">{tag.label}</span>
              <span className="font-semibold text-white">{tag.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Portfolio({ onRequestSimilar }: PortfolioProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('All Work');
  const [previewConcept, setPreviewConcept] = useState<PortfolioShowcase | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!previewConcept) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewConcept(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewConcept]);

  const filtered =
    activeCategory === 'All Work'
      ? portfolioShowcases
      : portfolioShowcases.filter((c) => c.category === activeCategory);

  const handleRequestSimilar = (concept: PortfolioShowcase) => {
    setPreviewConcept(null);
    onRequestSimilar(concept.title);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section id="work" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/35 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Work"
          title="Brand Identity & Concept Showcases"
          description="Explore our live agency brand identity alongside clearly labelled concept builds demonstrating our layout and UX direction."
        />

        {/* Category Filters */}
        <Reveal delay={0.1} className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
          {portfolioCategories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:px-5 sm:text-sm ${
                  isActive
                    ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)]'
                    : 'border border-white/10 bg-white/[0.03] text-[#A1A1AA] hover:border-[#A020F0]/40 hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </Reveal>

        {/* Showcase Grid (2 cols on tablet/desktop for clean balance with 4 items) */}
        <motion.div layout className="mt-12 grid gap-8 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => (
              <motion.article
                key={item.id}
                layout
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35 }}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b10] transition-all duration-300 hover:border-[#A020F0]/60 hover:shadow-[0_20px_60px_-15px_rgba(160,32,240,0.3)]"
              >
                <div className="border-b border-white/10 bg-[#07070b] p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                        item.isConcept
                          ? 'border-[#A020F0]/50 bg-[#A020F0]/15 text-[#E9D5FF]'
                          : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {item.statusLabel}
                    </span>
                    <span className="text-xs text-[#A1A1AA]">{item.category}</span>
                  </div>

                  <ShowcaseVisual item={item} />
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="text-xl font-bold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                      {item.tagline}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {item.deliverablesScope.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-[#D4D4D8]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                    <button
                      type="button"
                      onClick={() => setPreviewConcept(item)}
                      className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-[#D8B4FE] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>{item.isConcept ? 'Inspect Concept' : 'Inspect Brand System'}</span>
                    </button>

                    {item.liveUrl ? (
                      <a
                        href={item.liveUrl}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-md"
                      >
                        <span>Live Preview</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#A1A1AA]">Demo Build</span>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Honest Asset Readiness Notice */}
        <Reveal delay={0.15} className="mt-10">
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ImagePlus className="mt-0.5 h-5 w-5 shrink-0 text-[#A020F0]" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
                <span className="font-semibold text-white">Portfolio Transparency:</span>{' '}
                Only our official brand emblem and live agency site are published as completed
                work. The Restaurant, Bakery, and Boutique entries are clearly marked{' '}
                <span className="text-[#E9D5FF]">Concept Projects</span> until client website
                screenshots, live URLs, and poster/ad exports are added.
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Showcase Preview Modal */}
      <AnimatePresence>
        {previewConcept && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewConcept(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="concept-modal-title"
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#A020F0]/45 bg-[#0b0b12] p-6 shadow-[0_24px_80px_rgba(160,32,240,0.3)] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setPreviewConcept(null)}
                className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#A1A1AA] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                aria-label="Close project preview"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex flex-wrap items-center gap-2 pr-10">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                    previewConcept.isConcept
                      ? 'border-[#A020F0]/50 bg-[#A020F0]/15 text-[#E9D5FF]'
                      : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  {previewConcept.statusLabel}
                </span>
                <span className="text-xs text-[#A1A1AA]">{previewConcept.category}</span>
              </div>

              <h3
                id="concept-modal-title"
                className="mt-4 text-2xl font-bold text-white sm:text-3xl"
              >
                {previewConcept.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                {previewConcept.description}
              </p>

              <div className="mt-6">
                <ShowcaseVisual item={previewConcept} />
              </div>

              <div className="mt-6">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-white uppercase">
                  <Layers className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                  Key Highlights
                </p>
                <ul className="mt-3 space-y-2 text-sm text-[#D4D4D8]">
                  {previewConcept.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A020F0]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#A1A1AA]">
                  {previewConcept.isConcept
                    ? 'Concept project created to demonstrate agency capability.'
                    : 'Live agency brand identity & website.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleRequestSimilar(previewConcept)}
                  className="rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                >
                  Build Something Similar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
