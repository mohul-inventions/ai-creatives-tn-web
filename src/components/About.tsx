import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Compass, ExternalLink, Layers, Sparkles, UserCheck } from 'lucide-react';
import { founderProfile } from '../data/agency';
import { InstagramIcon } from './BrandIcons';
import { Reveal, SectionHeading } from './MotionPrimitives';

const pillars = [
  {
    number: '01',
    title: 'Design',
    description:
      'Purposeful visual systems, bold typography, and dark-mode elegance tailored to make your brand memorable.',
    icon: Layers,
  },
  {
    number: '02',
    title: 'Create',
    description:
      'High-converting websites, posters, and social media creatives engineered with modern frontend precision.',
    icon: Sparkles,
  },
  {
    number: '03',
    title: 'Grow',
    description:
      'Digital touchpoints aligned to attract attention, build trust, and turn everyday visitors into inquiries.',
    icon: Compass,
  },
];

export function About() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="about" className="relative overflow-hidden py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/40 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow="About The Agency"
              title="CREATIVITY MEETS TECHNOLOGY"
              align="left"
            />

            <Reveal
              delay={0.1}
              className="mt-6 space-y-5 text-base leading-relaxed text-[#A1A1AA] sm:text-lg"
            >
              <p>
                <span className="font-semibold text-white">AI CREATIVES TN</span> is a
                Tamil&nbsp;Nadu-based creative digital agency helping ambitious businesses
                establish a sharp, unforgettable digital identity.
              </p>
              <p>
                Whether you are launching a local brand or modernizing an established
                business, we blend artistic direction with modern web engineering —
                delivering websites, brand identities, promotional posters, and social
                media creatives built for today&apos;s digital audience.
              </p>
            </Reveal>
          </div>

          {/* Right Visual Storytelling Cards */}
          <div className="space-y-4 lg:col-span-6">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.number}
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.55, delay: idx * 0.1 }}
                  whileHover={shouldReduceMotion ? undefined : { x: 6 }}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#0e0e15] to-[#08080c] p-6 transition-colors hover:border-[#A020F0]/50"
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#A020F0]/10 blur-2xl transition-opacity duration-300 group-hover:bg-[#A020F0]/25" />

                  <div className="flex items-start gap-5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#A020F0]/35 bg-[#A020F0]/10 text-[#D8B4FE] transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-bold text-white">{pillar.title}</h3>
                        <span className="text-xs font-semibold text-[#A020F0]">
                          {pillar.number}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Premium Founder Profile Card */}
        <Reveal delay={0.15} className="mt-16">
          <div className="relative overflow-hidden rounded-3xl border border-[#A020F0]/35 bg-gradient-to-br from-[#0e0b16] via-[#08080c] to-[#050505] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#A020F0]/15 blur-[100px]" />

            <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Uploaded Founder Photograph with Subtle Reveal */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto w-full max-w-[280px] lg:col-span-4 lg:max-w-none"
              >
                <div className="relative overflow-hidden rounded-2xl border-2 border-[#A020F0]/50 bg-[#050508] shadow-[0_0_40px_rgba(160,32,240,0.28)]">
                  <img
                    src={founderProfile.photoPath}
                    alt={`${founderProfile.founderName} — ${founderProfile.role}`}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050505]/85 to-transparent" />
                  <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050505]/80 px-3 py-2 backdrop-blur-md">
                    <span className="truncate text-xs font-bold text-white">
                      {founderProfile.founderName}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold tracking-wider text-[#D8B4FE] uppercase">
                      {founderProfile.location}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Founder Introduction & CTAs */}
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#E9D5FF] uppercase">
                  <UserCheck className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                  <span>Meet The Founder</span>
                </div>

                <h3 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {founderProfile.founderName}
                </h3>
                <p className="mt-1.5 text-base font-semibold text-[#D8B4FE] sm:text-lg">
                  {founderProfile.role}
                </p>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A1A1AA]">
                  {founderProfile.bio}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {founderProfile.focusAreas.map((area) => (
                    <span
                      key={area}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#D4D4D8]"
                    >
                      {area}
                    </span>
                  ))}
                </div>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href={founderProfile.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] transition-all hover:scale-[1.02] hover:shadow-[0_0_34px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                  >
                    <span>View My Portfolio</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <a
                    href={founderProfile.agencyInstagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white transition-all hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                  >
                    <InstagramIcon className="h-4 w-4" />
                    <span>Explore AI Creatives TN</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
