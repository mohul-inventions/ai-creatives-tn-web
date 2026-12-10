import { MapPin } from 'lucide-react';
import { InstagramIcon, TelegramIcon } from './BrandIcons';
import { siteConfig } from '../config/site';

const footerLinks = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Our Work', href: '#work' },
  { label: 'Contact', href: '#contact' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-[#050505] py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <img
              src={siteConfig.logoPath}
              alt="AI CREATIVES TN Logo"
              loading="lazy"
              className="h-14 w-14 rounded-full border border-[#A020F0]/60 object-cover"
            />
            <div>
              <p className="font-display text-lg font-bold text-white">
                AI CREATIVES <span className="text-[#A020F0]">TN</span>
              </p>
              <p className="text-xs tracking-widest text-[#A1A1AA] uppercase">
                {siteConfig.tagline}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <MapPin className="h-3.5 w-3.5 text-[#A020F0]" />
                <span>{siteConfig.location}</span>
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Footer Navigation">
            {footerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-[#A1A1AA] transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={siteConfig.social.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-[#A020F0]/40 bg-[#A020F0]/10 px-4 py-2 text-xs font-semibold text-[#E9D5FF] transition-colors hover:border-[#A020F0] hover:bg-[#A020F0]/20"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>{siteConfig.social.instagramHandle}</span>
            </a>

            <a
              href={siteConfig.social.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-400 hover:bg-sky-500/20"
            >
              <TelegramIcon className="h-4 w-4" />
              <span>Telegram</span>
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#A1A1AA] sm:flex-row">
          <p>
            &copy; {currentYear} {siteConfig.brandName}. All rights reserved.
          </p>
          <p className="font-mono tracking-wider uppercase">{siteConfig.motto}</p>
        </div>
      </div>
    </footer>
  );
}
