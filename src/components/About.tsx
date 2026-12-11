import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Layers,
  Mail,
  Sparkles,
  Users,
} from 'lucide-react';
import { teamLeadership } from '../data/agency';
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

        {/* Studio Leadership / Our Team */}
        <div className="mt-20">
          <Reveal className="flex flex-col items-start justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/35 bg-[#A020F0]/10 px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-[#E9D5FF] uppercase">
                <Users className="h-3.5 w-3.5 text-[#A020F0]" aria-hidden="true" />
                <span>Studio Leadership</span>
              </div>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Our Team
              </h3>
            </div>
            <p className="max-w-md text-sm text-[#A1A1AA]">
              The leadership driving creative direction and technical execution at
              AI CREATIVES TN.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {teamLeadership.map((member, idx) => (
              <motion.article
                key={member.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.55, delay: idx * 0.1 }}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#A020F0]/35 bg-gradient-to-br from-[#0e0b16] via-[#08080c] to-[#050505] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] transition-colors hover:border-[#A020F0]/70 sm:p-7"
              >
                <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#A020F0]/12 blur-[90px] transition-opacity group-hover:bg-[#A020F0]/22" />

                <div className="relative flex flex-1 flex-col gap-6 sm:flex-row sm:items-start">
                  {/* Member Photograph */}
                  <div className="mx-auto w-full max-w-[200px] shrink-0 sm:mx-0 sm:w-[170px]">
                    <div className="relative overflow-hidden rounded-2xl border-2 border-[#A020F0]/50 bg-[#050508] shadow-[0_0_32px_rgba(160,32,240,0.22)]">
                      <img
                        src={member.photoPath}
                        alt={`${member.name} — ${member.designation}`}
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#050505]/80 to-transparent" />
                    </div>
                  </div>

                  {/* Member Details */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <span className="inline-block rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#E9D5FF] uppercase">
                        {member.designation}
                      </span>

                      <h4 className="mt-3 text-2xl font-bold tracking-tight text-white">
                        {member.name}
                      </h4>
                      <p className="mt-1 text-xs text-[#A1A1AA]">{member.location}</p>

                      <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                        {member.bio}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {member.focusAreas.map((area) => (
                          <span
                            key={area}
                            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-[#D4D4D8]"
                          >
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2.5 border-t border-white/10 pt-4">
                      {member.portfolioUrl && (
                        <a
                          href={member.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(160,32,240,0.4)] transition-all hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                        >
                          <span>View My Portfolio</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}

                      {member.agencyInstagramUrl && (
                        <a
                          href={member.agencyInstagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-all hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                        >
                          <InstagramIcon className="h-3.5 w-3.5" />
                          <span>Explore AI Creatives TN</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}

                      {member.authorizedPublicEmail && (
                        <a
                          href={`mailto:${member.authorizedPublicEmail}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-all hover:border-[#A020F0]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
