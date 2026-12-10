import { motion, useReducedMotion } from 'framer-motion';
import { whyChooseUsData } from '../data/agency';
import { SectionHeading } from './MotionPrimitives';

export function WhyChooseUs() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="why-us" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Crafted With Purpose & Precision"
          description="We combine creative originality with modern engineering so your brand stands out with clarity and confidence."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
          {whyChooseUsData.map((item, idx) => {
            const Icon = item.icon;
            // First 2 cards span 3 cols each on lg; last 3 cards span 2 cols each on lg
            const colSpanClass = idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';

            return (
              <motion.div
                key={item.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0e0e15] to-[#07070b] p-7 transition-colors hover:border-[#A020F0]/55 ${colSpanClass}`}
              >
                <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-[#7200FF]/15 blur-3xl transition-opacity group-hover:bg-[#A020F0]/30" />

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A020F0]/35 bg-[#A020F0]/10 text-[#E9D5FF] transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </div>

                <h3 className="mt-5 font-display text-xl font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
