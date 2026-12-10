import type { LucideIcon } from 'lucide-react';
import {
  Globe,
  Megaphone,
  Share2,
  PenTool,
  TrendingUp,
  Building2,
} from 'lucide-react';

export interface ServiceItem {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  icon: LucideIcon;
  tag: string;
  deliverables: string[];
  idealFor: string;
}

export const servicesData: ServiceItem[] = [
  {
    id: 'website-design-dev',
    title: 'Website Design & Development',
    shortDescription:
      'Custom, fast-loading responsive websites engineered to convert visitors into customers.',
    fullDescription:
      'We design and build modern, mobile-first websites tailored to your business goals — combining sharp visual hierarchy, smooth motion, and clean frontend architecture.',
    icon: Globe,
    tag: 'Web Experience',
    deliverables: [
      'Custom UI/UX layout & visual direction',
      'Mobile, tablet & desktop responsive build',
      'On-page SEO & performance optimization',
      'Contact & inquiry flow integration',
    ],
    idealFor: 'Local businesses, startups, restaurants, boutiques, and service brands',
  },
  {
    id: 'poster-design-ads',
    title: 'Poster Design & Advertisements',
    shortDescription:
      'High-impact promotional posters and ad creatives built to stop the scroll and drive action.',
    fullDescription:
      'From product launches to seasonal offers and event promotions, we craft bold, legible, print- and digital-ready posters that make your message impossible to ignore.',
    icon: Megaphone,
    tag: 'Visual Ads',
    deliverables: [
      'Print & digital resolution exports',
      'Typography & visual hierarchy tailored to offers',
      'Brand-consistent color & lighting treatment',
      'Platform-adapted aspect ratios',
    ],
    idealFor: 'Product launches, festival campaigns, retail offers, and events',
  },
  {
    id: 'social-media-creatives',
    title: 'Social Media Creative Designs',
    shortDescription:
      'Cohesive carousels, reels covers, and feed visuals that elevate your brand presence daily.',
    fullDescription:
      'Consistent, recognizable social media visuals build trust before a customer ever messages you. We design structured post templates, carousels, and story creatives.',
    icon: Share2,
    tag: 'Social Growth',
    deliverables: [
      'Instagram feed posts & story formats',
      'Swipeable educational or promo carousels',
      'Cohesive grid aesthetic & typography system',
      'Ready-to-publish high-DPI exports',
    ],
    idealFor: 'Growing brands on Instagram, Facebook, and WhatsApp Business',
  },
  {
    id: 'logo-brand-identity',
    title: 'Logo & Brand Identity',
    shortDescription:
      'Memorable logos, color systems, and visual guidelines that define who you are.',
    fullDescription:
      'Your logo is the anchor of your business identity. We craft distinctive marks, typography pairings, and color palettes that work across signage, packaging, and screens.',
    icon: PenTool,
    tag: 'Brand Systems',
    deliverables: [
      'Primary logo & versatile icon mark',
      'Curated color palette & font pairing',
      'Dark & light background variations',
      'Social profile & favicon-ready exports',
    ],
    idealFor: 'New ventures and businesses refreshing an outdated look',
  },
  {
    id: 'digital-marketing-creatives',
    title: 'Digital Marketing Creatives',
    shortDescription:
      'Conversion-focused ad visuals designed for Meta, Google, and campaign funnels.',
    fullDescription:
      'Great campaigns need creatives that communicate value in under three seconds. We design campaign-ready ad sets with clear hooks, contrast, and calls to action.',
    icon: TrendingUp,
    tag: 'Performance Design',
    deliverables: [
      'Campaign-specific ad creative variations',
      'Clear offer framing & CTA placement',
      'Square, portrait & banner sizing',
      'A/B visual hook concepts',
    ],
    idealFor: 'Businesses running targeted local or regional digital promotions',
  },
  {
    id: 'business-digital-presence',
    title: 'Business Digital Presence',
    shortDescription:
      'End-to-end digital setup unifying your website, branding, and social touchpoints.',
    fullDescription:
      'We help offline and emerging businesses establish a cohesive, credible digital footprint so customers can discover, trust, and contact you effortlessly.',
    icon: Building2,
    tag: 'Complete Setup',
    deliverables: [
      'Unified website + social visual alignment',
      'WhatsApp & Instagram bio/link readiness',
      'Digital brand kit for ongoing use',
      'Structured launch checklist',
    ],
    idealFor: 'Brick-and-mortar shops and founders launching online',
  },
];
