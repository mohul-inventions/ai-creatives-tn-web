import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { servicesData, type ServiceItem } from '../data/services';
import { SectionHeading } from './MotionPrimitives';

interface ServicesProps {
  onSelectService: (serviceTitle: string) => void;
}

export function Services({ onSelectService }: ServicesProps) {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!selectedService) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedService(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedService]);

  const handleInquire = (service: ServiceItem) => {
    setSelectedService(null);
    onSelectService(service.title);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section id="services" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Capabilities"
          title="Creative & Digital Services"
          description={'Everything your business needs to look extraordinary, communicate clearly, and grow\u00A0online.'}
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {servicesData.map((service, idx) => {
            const Icon = service.icon;
            return (
              <motion.article
                key={service.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
                whileHover={shouldReduceMotion ? undefined : { y: -6 }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b10] p-7 transition-all duration-300 hover:border-[#A020F0]/60 hover:shadow-[0_18px_50px_-12px_rgba(160,32,240,0.3)]"
              >
                <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#A020F0]/10 blur-3xl transition-all duration-500 group-hover:bg-[#A020F0]/25" />

                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-[#A020F0]/35 bg-gradient-to-br from-[#A020F0]/20 to-[#7200FF]/10 text-[#E9D5FF] transition-transform duration-300 group-hover:scale-110 group-hover:border-[#A020F0]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-[#A1A1AA]">
                      {service.tag}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-xl font-bold text-white">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="mt-7 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#D8B4FE] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] rounded-md"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Service Detail Modal */}
      <AnimatePresence>
        {selectedService && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedService(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#A020F0]/40 bg-[#0b0b12] p-6 shadow-[0_24px_80px_rgba(160,32,240,0.28)] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#A1A1AA] transition-colors hover:border-white/25 hover:text-white"
                aria-label="Close service details"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="inline-flex items-center gap-2 rounded-full border border-[#A020F0]/35 bg-[#A020F0]/10 px-3 py-1 font-mono text-xs text-[#D8B4FE]">
                {selectedService.tag}
              </div>

              <h3
                id="service-modal-title"
                className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl"
              >
                {selectedService.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                {selectedService.fullDescription}
              </p>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <p className="text-xs font-semibold tracking-wider text-white uppercase">
                  What&apos;s Included
                </p>
                <ul className="mt-3 space-y-2.5">
                  {selectedService.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#D4D4D8]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A020F0]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 text-xs text-[#A1A1AA]">
                <span className="font-semibold text-white">Ideal for:</span>{' '}
                {selectedService.idealFor}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-white"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleInquire(selectedService)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] transition-transform hover:scale-[1.02]"
                >
                  <span>Inquire About This</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
