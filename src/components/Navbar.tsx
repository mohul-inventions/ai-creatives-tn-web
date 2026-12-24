import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Menu, Sparkles, X } from 'lucide-react';
import { siteConfig } from '../config/site';
import { ThemeToggle } from './ThemeToggle';

interface NavLink {
  label: string;
  href: string;
  featured?: boolean;
}

const navLinks: NavLink[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Our Work', href: '#work' },
  { label: 'Demo Websites', href: '#demo-projects', featured: true },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('#home');
  const shouldReduceMotion = useReducedMotion();
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);

      const sections = navLinks.map((l) => l.href.slice(1));
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            setActiveSection(`#${sections[i]}`);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock background scrolling cleanly while mobile drawer is open
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [mobileOpen]);

  // Close mobile drawer on Escape key & restore focus to trigger
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      firstMobileLinkRef.current?.focus();
    }, 50);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [mobileOpen]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    setActiveSection(href);
  };

  return (
    <>
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-[#A020F0] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled || mobileOpen
            ? 'border-b border-white/10 bg-[#050505]/90 backdrop-blur-xl py-3 shadow-[0_10px_40px_rgba(0,0,0,0.65)]'
            : 'bg-transparent py-4 sm:py-5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <a
            href="#home"
            onClick={() => handleNavClick('#home')}
            className="group flex min-w-0 items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
            aria-label="AI CREATIVES TN Home"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#A020F0]/60 shadow-[0_0_18px_rgba(160,32,240,0.4)] transition-transform duration-300 group-hover:scale-105">
              <img
                src={siteConfig.logoPath}
                alt="AI CREATIVES TN Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold tracking-wider text-white sm:text-base">
                AI CREATIVES <span className="text-[#A020F0]">TN</span>
              </span>
              <span className="truncate text-[10px] tracking-[0.16em] text-[#A1A1AA] uppercase">
                {siteConfig.tagline}
              </span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            {navLinks.map((link) => {
              const isActive = activeSection === link.href;
              if (link.featured) {
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => handleNavClick(link.href)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative mx-1 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] xl:px-4 ${
                      isActive
                        ? 'border-[#A020F0] bg-gradient-to-r from-[#A020F0]/30 via-[#7200FF]/25 to-[#3B82F6]/25 text-white'
                        : 'border-[#A020F0]/45 bg-gradient-to-r from-[#A020F0]/15 via-[#7200FF]/15 to-[#3B82F6]/15 text-[#E9D5FF] hover:border-[#A020F0]/80 hover:text-white'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#D8B4FE]" aria-hidden="true" />
                    <span>{link.label}</span>
                  </a>
                );
              }

              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => handleNavClick(link.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] xl:px-4 ${
                    isActive ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 30 }
                      }
                      className="absolute inset-0 -z-10 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/15"
                    />
                  )}
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Theme Toggle + Desktop CTA + Mobile Menu Toggle */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <ThemeToggle />

            <a
              href="#contact"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_32px_rgba(160,32,240,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
            >
              <span>Let&apos;s Talk</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] lg:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer rendered outside <header> so backdrop-blur never traps fixed positioning */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setMobileOpen(false);
                menuButtonRef.current?.focus();
              }
            }}
            className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#050505]/95 px-6 pt-24 pb-8 backdrop-blur-xl lg:hidden"
          >
            <nav className="flex flex-col gap-2.5" aria-label="Mobile Navigation">
              {navLinks.map((link, idx) => {
                const isActive = activeSection === link.href;
                return (
                  <motion.a
                    key={link.href}
                    ref={idx === 0 ? firstMobileLinkRef : undefined}
                    href={link.href}
                    onClick={() => handleNavClick(link.href)}
                    aria-current={isActive ? 'page' : undefined}
                    initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-lg font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] ${
                      link.featured
                        ? 'border-[#A020F0]/55 bg-gradient-to-r from-[#A020F0]/20 via-[#7200FF]/15 to-[#3B82F6]/15 text-white'
                        : isActive
                          ? 'border-[#A020F0]/60 bg-[#A020F0]/15 text-white'
                          : 'border-white/10 bg-white/[0.03] text-[#A1A1AA] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {link.featured && (
                        <Sparkles className="h-4 w-4 text-[#D8B4FE]" aria-hidden="true" />
                      )}
                      <span>{link.label}</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#A020F0]" aria-hidden="true" />
                  </motion.a>
                );
              })}
            </nav>

            <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold tracking-wider text-[#A1A1AA] uppercase">
                  Appearance
                </span>
                <ThemeToggle showLabel />
              </div>

              <a
                href="#contact"
                onClick={() => handleNavClick('#contact')}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A020F0] to-[#7200FF] px-6 py-3.5 text-base font-semibold text-white shadow-[0_0_24px_rgba(160,32,240,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0]"
              >
                <span>Let&apos;s Talk</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="text-center text-xs tracking-widest text-[#A1A1AA] uppercase">
                {siteConfig.motto} • Tamil&nbsp;Nadu
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
