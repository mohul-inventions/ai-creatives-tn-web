import { motion, useReducedMotion } from 'framer-motion';
import { processSteps } from '../data/agency';
import { SectionHeading } from './MotionPrimitives';

export function Process() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="process" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A020F0]/35 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Process"
          title="From Idea To Launch"
          description="A transparent, four-step creative workflow designed to keep every milestone clear and intentional."
        />

        <div className="relative mt-16">
          {/* Desktop Connecting Line */}
          <div
            className="pointer-events-none absolute top-11 right-8 left-8 hidden h-px bg-gradient-to-r from-[#A020F0]/20 via-[#A020F0]/60 to-[#7200FF]/20 lg:block"
            aria-hidden="true"
          />

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.step}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.55, delay: idx * 0.1 }}
                  className="group relative flex flex-col rounded-3xl border border-white/10 bg-[#0b0b10] p-7 transition-colors hover:border-[#A020F0]/55"
                >
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A020F0]/45 bg-[#050505] text-[#E9D5FF] shadow-[0_0_24px_rgba(160,32,240,0.25)] transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-2xl font-bold text-[#A020F0]/70 transition-colors group-hover:text-[#A020F0]">
                      {step.step}
                    </span>
                  </div>

                  <div className="mt-6">
                    <p className="font-mono text-xs tracking-widest text-[#D8B4FE] uppercase">
                      {step.step} &ndash; {step.title}
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                      {step.subtitle}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                      {step.description}
                    </p>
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
