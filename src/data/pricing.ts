export interface PricingTier {
  id: string;
  name: string;
  category: 'website' | 'poster';
  price: string;
  billingNote: string;
  description: string;
  featured?: boolean;
  badge?: string;
  features: string[];
  revisions: string;
  deliveryEstimate: string;
}

/**
 * Restored original pricing data for Website and Poster packages.
 * Update amounts, deliverables, and revision limits here.
 */
export const websitePackages: PricingTier[] = [
  {
    id: 'web-starter',
    name: 'Starter Website',
    category: 'website',
    price: '₹4,999',
    billingNote: 'Starting price • One-time build',
    description:
      'Ideal for local businesses and solo founders needing a clean, credible online presence.',
    features: [
      'Single-page responsive landing website',
      'Mobile, tablet & desktop optimization',
      'Brand color & typography alignment',
      'Contact form + Instagram / WhatsApp links',
      'Basic on-page SEO & metadata setup',
    ],
    revisions: '2 Rounds of Revisions included',
    deliveryEstimate: '5–7 business days',
  },
  {
    id: 'web-business',
    name: 'Business Website',
    category: 'website',
    price: '₹9,999',
    billingNote: 'Starting price • One-time build',
    description:
      'Built for growing brands that need multi-section storytelling, animations, and conversion polish.',
    featured: true,
    badge: 'Most Popular',
    features: [
      'Up to 5 custom-designed sections or pages',
      'Smooth Framer Motion scroll animations',
      'Interactive gallery / service showcase',
      'Performance & image optimization',
      'Open Graph & local SEO structure',
    ],
    revisions: '3 Rounds of Revisions included',
    deliveryEstimate: '7–12 business days',
  },
  {
    id: 'web-premium',
    name: 'Premium Website',
    category: 'website',
    price: '₹17,999',
    billingNote: 'Starting price • Custom scope',
    description:
      'Tailored digital flagship for ambitious brands seeking bespoke motion, UI craft, and launch support.',
    features: [
      'Custom multi-page architecture & UI system',
      'Bespoke micro-interactions & motion direction',
      'Interactive product/concept showcases',
      'Brand visual alignment (logo & social kit)',
      'Priority launch check & speed tuning',
    ],
    revisions: '4 Rounds of Revisions included',
    deliveryEstimate: '12–18 business days',
  },
];

export const posterPackages: PricingTier[] = [
  {
    id: 'poster-single',
    name: 'Single Poster',
    category: 'poster',
    price: '₹499',
    billingNote: 'Per design',
    description:
      'A single high-impact promotional poster for an offer, announcement, or event.',
    features: [
      '1 custom promotional poster design',
      'Social media & WhatsApp-ready export',
      'Print-ready high-resolution file (upon request)',
      'Brand logo & contact details integration',
    ],
    revisions: '2 Rounds of Revisions included',
    deliveryEstimate: '24–48 hours',
  },
  {
    id: 'poster-bundle-5',
    name: '5 Poster Bundle',
    category: 'poster',
    price: '₹2,199',
    billingNote: '5-poster campaign pack',
    description:
      'Cohesive set of 5 posters for monthly promotions, product highlights, or festive campaigns.',
    featured: true,
    badge: 'Popular Pack',
    features: [
      '5 custom-designed campaign posters',
      'Consistent visual theme across all creatives',
      'Instagram feed + story aspect ratio exports',
      'Priority turnaround per batch',
    ],
    revisions: '2 Rounds of Revisions per poster',
    deliveryEstimate: '3–5 business days',
  },
  {
    id: 'poster-bundle-10',
    name: '10 Poster Bundle',
    category: 'poster',
    price: '₹3,999',
    billingNote: '10-poster campaign pack',
    description:
      'Complete monthly creative pack for active brands running regular social & ad promotions.',
    features: [
      '10 custom posters & social creatives',
      'Structured content mix (offers, products, brand)',
      'Multi-format exports (1:1, 4:5, 9:16)',
      'Coordinated color & typography system',
    ],
    revisions: '2 Rounds of Revisions per poster',
    deliveryEstimate: '5–8 business days',
  },
];
