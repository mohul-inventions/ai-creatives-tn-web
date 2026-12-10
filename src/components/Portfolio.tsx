import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Eye, Layers, Sparkles, X } from 'lucide-react';
import {
  portfolioCategories,
  portfolioConcepts,
  type PortfolioCategory,
  type PortfolioConcept,
} from '../data/portfolio';
import { Reveal, SectionHeading } from './MotionPrimitives';

interface PortfolioProps {
  onRequestSimilar: (conceptTitle: string) => void;
}

export function Portfolio({ onRequestSimilar }: PortfolioProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('All Concepts');
  const [previewConcept, setPreviewConcept] = useState<PortfolioConcept | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const filtered =
    activeCategory === 'All Concepts'
      ? portfolioConcepts
      : portfolioConcepts.filter((c) => c.category === activeCategory);

  const handleRequestSimilar = (concept: PortfolioConcept) => {
    setPreviewConcept(null);
    onRequestSimilar(concept.title);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section id="work" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/35 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Work"
          title="Selected Concept Showcases"
          description="Explore our design direction through interactive concept builds. Each showcase below is clearly marked as a concept project demonstrating our craft and layout architecture."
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
                className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all sm:px-5 sm:text-sm ${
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

        {/* Concept Grid */}
        <motion.div layout className="mt-12 grid gap-8 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((concept) => (
              <motion.article
                key={concept.id}
                layout
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35 }}
                className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b10] transition-all duration-300 hover:border-[#A020F0]/60 hover:shadow-[0_20px_60px_-15px_rgba(160,32,240,0.3)]"
              >
                {/* Interactive Mini Browser Mockup */}
                <div className="relative overflow-hidden border-b border-white/10 bg-[#07070b] p-4 sm:p-5">
                  {/* Concept Project Badge */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A020F0]/50 bg-[#A020F0]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#E9D5FF] uppercase">
                      <Sparkles className="h-3 w-3 text-[#A020F0]" />
                      {concept.statusLabel}
                    </span>
                    <span className="text-[11px] text-[#A1A1AA]">{concept.category}</span>
                  </div>

                  {/* Mockup Viewport Frame */}
                  <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#050508] p-4 shadow-inner transition-transform duration-500 group-hover:scale-[1.02]">
                    <div
                      className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-35 blur-2xl"
                      style={{ backgroundColor: concept.accentColor }}
                    />

                    {/* Mockup Top Bar */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-white/25" />
                        <span className="h-2 w-2 rounded-full bg-white/25" />
                        <span className="h-2 w-2 rounded-full bg-white/25" />
                      </div>
                      <span className="font-mono text-[9px] tracking-widest text-[#A1A1AA]">
                        {concept.mockup.brandHeader}
                      </span>
                      <div className="flex gap-2 text-[9px] text-[#A1A1AA]">
                        {concept.mockup.navItems.map((item) => (
                          <span key={item}>{item}</span>
                        ))}
                      </div>
                    </div>

                    {/* Mockup Hero Area */}
                    <div className="mt-4 space-y-2.5">
                      <h4 className="font-display text-base leading-snug font-bold text-white">
                        {concept.mockup.heroHeadline}
                      </h4>
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-[#A1A1AA]">
                        {concept.mockup.heroSub}
                      </p>
                      <div className="pt-1">
                        <span
                          className="inline-block rounded-full px-3 py-1 text-[10px] font-semibold text-white"
                          style={{
                            background: `linear-gradient(90deg, ${concept.accentColor}, ${concept.secondaryAccent})`,
                          }}
                        >
                          {concept.mockup.ctaText}
                        </span>
                      </div>
                    </div>

                    {/* Mockup Feature Strip */}
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
                      {concept.mockup.featureCards.map((fc) => (
                        <div
                          key={fc.label}
                          className="rounded-lg border border-white/5 bg-white/[0.03] p-2"
                        >
                          <span className="block text-[9px] text-[#A1A1AA]">{fc.label}</span>
                          <span className="mt-0.5 block font-display text-[10px] font-semibold text-white">
                            {fc.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      {concept.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                      {concept.tagline}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {concept.deliverablesScope.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#D4D4D8]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
                    <button
                      type="button"
                      onClick={() => setPreviewConcept(concept)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#D8B4FE] transition-colors hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Inspect Concept</span>
                    </button>
                    <span className="font-mono text-[11px] text-[#A1A1AA]">Demo Build</span>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Concept Preview Modal */}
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
                className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#A1A1AA] hover:text-white"
                aria-label="Close concept preview"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#A020F0]/50 bg-[#A020F0]/15 px-3 py-1 font-mono text-xs font-semibold text-[#E9D5FF] uppercase">
                  {previewConcept.statusLabel}
                </span>
                <span className="text-xs text-[#A1A1AA]">{previewConcept.category}</span>
              </div>

              <h3
                id="concept-modal-title"
                className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl"
              >
                {previewConcept.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                {previewConcept.description}
              </p>

              {/* Expanded Concept Mockup */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#050508] p-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs text-[#A1A1AA]">
                  <span className="font-mono">{previewConcept.mockup.brandHeader}</span>
                  <span>Interactive Layout Preview</span>
                </div>
                <div className="mt-5">
                  <p className="font-display text-xl font-bold text-white">
                    {previewConcept.mockup.heroHeadline}
                  </p>
                  <p className="mt-2 text-sm text-[#A1A1AA]">
                    {previewConcept.mockup.heroSub}
                  </p>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {previewConcept.mockup.featureCards.map((fc) => (
                    <div
                      key={fc.label}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                    >
                      <span className="text-xs text-[#A1A1AA]">{fc.label}</span>
                      <p className="mt-1 font-display text-sm font-semibold text-white">
                        {fc.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-white uppercase">
                  <Layers className="h-3.5 w-3.5 text-[#A020F0]" />
                  Key Architecture Highlights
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
                  Note: Concept project created to demonstrate agency capability.
                </p>
                <button
                  type="button"
                  onClick={() => handleRequestSimilar(previewConcept)}
                  className="rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)]"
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
