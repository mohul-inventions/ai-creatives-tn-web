import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, MapPin, Sparkles } from 'lucide-react';
import { siteConfig } from '../config/site';

const particles = [
  { id: 1, top: '18%', left: '12%', size: 6, delay: 0, duration: 7 },
  { id: 2, top: '28%', left: '84%', size: 8, delay: 1.2, duration: 9 },
  { id: 3, top: '65%', left: '16%', size: 5, delay: 0.6, duration: 8 },
  { id: 4, top: '72%', left: '78%', size: 7, delay: 1.8, duration: 6.5 },
  { id: 5, top: '42%', left: '48%', size: 4, delay: 0.9, duration: 10 },
  { id: 6, top: '14%', left: '62%', size: 6, delay: 2.1, duration: 8.5 },
  { id: 7, top: '82%', left: '38%', size: 5, delay: 1.5, duration: 7.5 },
];

export function Hero() {
  const shouldReduceMotion = useReducedMotion();

  const headlineLines = ['WE TURN IDEAS', 'INTO DIGITAL', 'EXPERIENCES.'];

  return (
    <section
      id="home"
      className="relative flex min-h-screen items-center overflow-hidden bg-[#050505] pt-28 pb-20 sm:pt-32 sm:pb-24"
    >
      {/* Animated Purple & Electric Violet Mesh Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="bg-cyber-grid absolute inset-0 opacity-60" />

        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  scale: [1, 1.12, 1],
                  opacity: [0.35, 0.5, 0.35],
                }
          }
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -left-32 h-[420px] w-[420px] rounded-full bg-[#A020F0]/30 blur-[130px] sm:h-[560px] sm:w-[560px]"
        />
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  scale: [1.08, 1, 1.08],
                  opacity: [0.25, 0.42, 0.25],
                }
          }
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-[-10%] bottom-[-15%] h-[420px] w-[420px] rounded-full bg-[#7200FF]/30 blur-[140px] sm:h-[600px] sm:w-[600px]"
        />

        {/* Subtle Floating Particles */}
        {particles.map((p) => (
          <motion.span
            key={p.id}
            style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    y: [-10, 12, -10],
                    opacity: [0.25, 0.85, 0.25],
                  }
            }
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute rounded-sm bg-[#A020F0] shadow-[0_0_12px_#A020F0]"
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Copy Column */}
        <div className="lg:col-span-7">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#A020F0]/35 bg-[#A020F0]/10 px-4 py-1.5 text-xs font-medium tracking-[0.16em] text-[#E9D5FF] uppercase"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#A020F0]" />
            <span>{siteConfig.motto}</span>
            <span className="hidden text-white/30 sm:inline">•</span>
            <span className="hidden items-center gap-1 whitespace-nowrap text-[#A1A1AA] sm:inline-flex">
              <MapPin className="h-3 w-3 text-[#A020F0]" aria-hidden="true" />
              Tamil&nbsp;Nadu
            </span>
          </motion.div>

          {/* Staggered Headline Reveal */}
          <h1 className="mt-6 font-display text-4xl leading-[1.06] font-bold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-[4.25rem]">
            {headlineLines.map((line, i) => (
              <span key={line} className="block overflow-hidden">
                <motion.span
                  initial={shouldReduceMotion ? false : { y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.7,
                    delay: 0.1 + i * 0.12,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`block ${
                    i === 2
                      ? 'bg-gradient-to-r from-[#E9D5FF] via-[#A020F0] to-[#7200FF] bg-clip-text text-transparent'
                      : ''
                  }`}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.45 }}
            className="mt-6 max-w-2xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg md:text-xl"
          >
            From stunning websites to powerful brand identities, we help businesses build,
            create and grow in the digital world.
          </motion.p>

          {/* Hero CTAs */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.58 }}
            className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center"
          >
            <a
              href="#work"
              className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(160,32,240,0.5)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(160,32,240,0.8)] sm:text-base"
            >
              <span>Explore Our Work</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>

            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:border-[#A020F0]/70 hover:bg-[#A020F0]/10 sm:text-base"
            >
              <span>Start Your Project</span>
            </a>
          </motion.div>

          {/* Brand Discipline Strip */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.75 }}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs font-medium tracking-wider text-[#A1A1AA] uppercase"
          >
            <span>Websites &amp; UI</span>
            <span className="h-1 w-1 rounded-full bg-[#A020F0]" />
            <span>Posters &amp; Ads</span>
            <span className="h-1 w-1 rounded-full bg-[#A020F0]" />
            <span>Social Media Creatives</span>
            <span className="h-1 w-1 rounded-full bg-[#A020F0]" />
            <span>Brand Identity</span>
          </motion.div>
        </div>

        {/* Right Visual Showcase Column */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex items-center justify-center lg:col-span-5"
        >
          {/* Floating Geometric Decorative Elements */}
          <motion.div
            animate={shouldReduceMotion ? undefined : { y: [-8, 8, -8], rotate: [0, 6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-4 right-6 z-20 hidden rounded-xl border border-[#A020F0]/40 bg-[#0d0d14]/90 px-3.5 py-2 text-xs font-mono text-[#E9D5FF] shadow-[0_0_24px_rgba(160,32,240,0.3)] backdrop-blur-md sm:block"
          >
            {siteConfig.handle}
          </motion.div>

          <motion.div
            animate={shouldReduceMotion ? undefined : { y: [8, -8, 8] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-3 left-4 z-20 hidden rounded-xl border border-white/10 bg-[#0d0d14]/90 px-4 py-2.5 text-xs text-white shadow-xl backdrop-blur-md sm:block"
          >
            <span className="block text-[10px] tracking-widest text-[#A020F0] uppercase">
              Tagline
            </span>
            <span className="font-display font-semibold">{siteConfig.tagline}</span>
          </motion.div>

          {/* Central Brand Emblem Card */}
          <div className="relative flex w-full max-w-[380px] flex-col items-center rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-9">
            <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-[#A020F0]/25" />

            <div className="relative">
              <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-[#A020F0] to-[#7200FF] opacity-40 blur-2xl" />
              <div className="relative h-48 w-48 overflow-hidden rounded-full border-2 border-[#A020F0]/70 shadow-[0_0_40px_rgba(160,32,240,0.45)] sm:h-56 sm:w-56">
                <img
                  src={siteConfig.logoPath}
                  alt="AI CREATIVES TN Official Brand Identity"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-6 space-y-1.5">
              <p className="font-display text-lg font-bold tracking-wide text-white">
                AI CREATIVES <span className="text-[#A020F0]">TN</span>
              </p>
              <p className="text-xs tracking-[0.2em] text-[#A1A1AA] uppercase">
                Creative Digital Agency • Tamil&nbsp;Nadu
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
