import { motion, useReducedMotion } from 'framer-motion';
import { Compass, Layers, Sparkles } from 'lucide-react';
import { Reveal, SectionHeading } from './MotionPrimitives';
import { siteConfig } from '../config/site';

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
    <section id="about" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/40 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow="About The Agency"
              title="CREATIVITY MEETS TECHNOLOGY"
              align="left"
            />

            <Reveal delay={0.1} className="mt-6 space-y-5 text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
              <p>
                <span className="font-semibold text-white">AI CREATIVES TN</span> is a
                Tamil Nadu-based creative digital agency helping ambitious businesses
                establish a sharp, unforgettable digital identity.
              </p>
              <p>
                Whether you are launching a local brand or modernizing an established
                business, we blend artistic direction with modern web engineering —
                delivering websites, brand identities, promotional posters, and social
                media creatives built for today&apos;s digital audience.
              </p>
            </Reveal>

            <Reveal delay={0.2} className="mt-8">
              <div className="inline-flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md">
                <img
                  src={siteConfig.logoPath}
                  alt="AI CREATIVES TN"
                  loading="lazy"
                  className="h-12 w-12 rounded-full border border-[#A020F0]/50 object-cover"
                />
                <div>
                  <p className="font-display text-sm font-semibold text-white">
                    {siteConfig.tagline}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Rooted in {siteConfig.location} • Crafting for modern brands
                  </p>
                </div>
              </div>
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
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-bold text-white">
                          {pillar.title}
                        </h3>
                        <span className="font-mono text-xs text-[#A020F0]">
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
      </div>
    </section>
  );
}
