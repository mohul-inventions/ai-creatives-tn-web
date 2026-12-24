import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ExternalLink, Layers, MessageCircle } from 'lucide-react';
import { siteConfig } from '../config/site';
import { demoFilterGroups, demoProjects, type DemoGroup } from '../data/demos';
import { Reveal, SectionHeading } from './MotionPrimitives';

export function DemoProjects() {
  const [activeGroup, setActiveGroup] = useState<DemoGroup>('All Demos');
  const shouldReduceMotion = useReducedMotion();

  const filteredDemos =
    activeGroup === 'All Demos'
      ? demoProjects
      : demoProjects.filter((d) => d.group === activeGroup);

  return (
    <section id="demo-projects" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/40 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Demo Projects • Website Demo Concepts"
          title="Ideas We've Brought to Life."
          description="Explore our creative website concepts crafted for businesses across Tamil Nadu. Every demo represents what your business could become online."
        />

        {/* Industry Group Filters */}
        <Reveal delay={0.1} className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
          {demoFilterGroups.map((group) => {
            const isActive = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:px-5 sm:text-sm ${
                  isActive
                    ? 'bg-gradient-to-r from-[#A020F0] to-[#7200FF] text-white shadow-[0_0_24px_rgba(160,32,240,0.45)]'
                    : 'border border-white/10 bg-white/[0.03] text-[#A1A1AA] hover:border-[#A020F0]/40 hover:text-white'
                }`}
              >
                {group}
              </button>
            );
          })}
        </Reveal>

        {/* 8-Card Responsive Grid */}
        <motion.div
          layout
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredDemos.map((demo, idx) => {
              const Icon = demo.icon;
              return (
                <motion.article
                  key={demo.id}
                  layout
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
                  whileHover={shouldReduceMotion ? undefined : { y: -5 }}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b10] transition-all duration-300 hover:border-[#A020F0]/65 hover:shadow-[0_20px_50px_-15px_rgba(160,32,240,0.35)]"
                >
                  {/* Website-Inspired Visual Preview Header (No raw URLs shown) */}
                  <div className="relative overflow-hidden border-b border-white/10 bg-[#07070c] p-4">
                    <div
                      className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-25 blur-2xl transition-opacity duration-300 group-hover:opacity-45"
                      style={{ backgroundColor: demo.accentHex }}
                    />

                    {/* Top Category + Demo Concept Pill */}
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#E9D5FF] uppercase">
                        {demo.category}
                      </span>
                      <span className="text-[10px] font-medium text-[#A1A1AA]">
                        Demo Concept
                      </span>
                    </div>

                    {/* Mini Browser / Brand Preview Card */}
                    <div className="relative rounded-2xl border border-white/10 bg-[#050508] p-3.5 transition-transform duration-300 group-hover:scale-[1.02]">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <div className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                        </div>
                        <span className="text-[10px] font-semibold text-[#D4D4D8]">
                          {demo.badgeText}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 text-white"
                          style={{
                            backgroundColor: `${demo.accentHex}22`,
                            borderColor: `${demo.accentHex}55`,
                          }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">{demo.name}</p>
                          <p className="truncate text-[11px] text-[#A1A1AA]">
                            {demo.previewTagline}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-2.5">
                        {demo.previewStats.map((stat) => (
                          <span
                            key={stat}
                            className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#D4D4D8]"
                          >
                            {stat}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Body + Explore Website CTA */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-lg font-bold text-white">{demo.name}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
                        {demo.description}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-white/5 pt-4">
                      <a
                        href={demo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Explore ${demo.name} demo website in a new tab`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(160,32,240,0.35)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(160,32,240,0.65)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:text-sm"
                      >
                        <span>Explore Website</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Bottom Conversion CTA */}
        <Reveal delay={0.15} className="mt-14">
          <div className="relative overflow-hidden rounded-3xl border border-[#A020F0]/40 bg-gradient-to-r from-[#120b1d] via-[#0b0b12] to-[#0d0816] p-7 text-center shadow-[0_20px_70px_-15px_rgba(160,32,240,0.3)] sm:p-10">
            <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full bg-[#A020F0]/20 blur-[90px]" />

            <div className="relative mx-auto max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#E9D5FF] uppercase">
                <Layers className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                <span>Custom Website Builds</span>
              </div>

              <h3 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Have a Business Idea? Let&apos;s Build Your Website!
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                Start your project through our verified enquiry form or follow our official
                WhatsApp Channel for design updates and new concept releases.
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href="#contact"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.5)] transition-all hover:scale-[1.03] hover:shadow-[0_0_36px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] sm:w-auto"
                >
                  <span>Start Your Project</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={siteConfig.whatsapp.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-6 py-3.5 text-sm font-semibold text-emerald-200 transition-colors hover:border-emerald-400 hover:bg-emerald-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Join Our WhatsApp Channel</span>
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
