export type PortfolioCategory =
  | 'All Work'
  | 'Brand Identity'
  | 'Dining & Hospitality'
  | 'Artisan & Bakery'
  | 'Fashion & Retail';

export interface PortfolioShowcase {
  id: string;
  title: string;
  category: Exclude<PortfolioCategory, 'All Work'>;
  statusLabel: 'Live Brand Identity' | 'Concept Project';
  isConcept: boolean;
  presentationType: 'brand-identity' | 'restaurant' | 'bakery' | 'boutique';
  tagline: string;
  description: string;
  accentColor: string;
  secondaryAccent: string;
  liveUrl?: string;
  highlights: string[];
  deliverablesScope: string[];
  mockup: {
    brandHeader: string;
    heroHeadline: string;
    heroSub: string;
    ctaText: string;
    navItems: string[];
    featureCards: { label: string; value: string }[];
  };
}

export const portfolioCategories: PortfolioCategory[] = [
  'All Work',
  'Brand Identity',
  'Dining & Hospitality',
  'Artisan & Bakery',
  'Fashion & Retail',
];

export const portfolioShowcases: PortfolioShowcase[] = [
  {
    id: 'ai-creatives-brand-build',
    title: 'AI CREATIVES TN — Brand Identity & Agency Site',
    category: 'Brand Identity',
    statusLabel: 'Live Brand Identity',
    isConcept: false,
    presentationType: 'brand-identity',
    tagline:
      'Our official agency emblem, dark obsidian-and-violet color system, and live responsive web platform.',
    description:
      'Built around our supplied circular emblem (/logo.jpg), combining deep obsidian (#050505), neon purple (#A020F0), and electric violet (#7200FF) with Cambria editorial typography and accessible interactive flows.',
    accentColor: '#A020F0',
    secondaryAccent: '#7200FF',
    liveUrl: '#home',
    highlights: [
      'Official circular emblem & favicon integration (/logo.jpg)',
      'Obsidian & neon-purple visual system with reduced-motion support',
      'Live responsive single-page architecture with Web3Forms inquiry delivery',
    ],
    deliverablesScope: ['Brand Emblem', 'Color System', 'Live Web Build'],
    mockup: {
      brandHeader: 'AI CREATIVES TN',
      heroHeadline: 'Your Brand, Our Creativity.',
      heroSub: 'Design • Create • Grow — Tamil Nadu Creative Digital Agency.',
      ctaText: 'View Live Top',
      navItems: ['About', 'Services', 'Work'],
      featureCards: [
        { label: 'Primary', value: '#A020F0' },
        { label: 'Secondary', value: '#7200FF' },
        { label: 'Surface', value: '#050505' },
      ],
    },
  },
  {
    id: 'restaurant-concept',
    title: 'Restaurant Website Concept',
    category: 'Dining & Hospitality',
    statusLabel: 'Concept Project',
    isConcept: true,
    presentationType: 'restaurant',
    tagline: 'Atmospheric dining showcase with interactive menu & table reservation flow.',
    description:
      'A concept web experience crafted for modern South Indian & fusion restaurants — pairing moody culinary storytelling with instant menu browsing and mobile table booking.',
    accentColor: '#A020F0',
    secondaryAccent: '#F59E0B',
    highlights: [
      'Mobile-first digital menu with dietary & spice-level tags',
      'One-tap table reservation & WhatsApp inquiry flow',
      'Chef specials spotlight with atmospheric dark-mode UI',
    ],
    deliverablesScope: ['UI/UX Concept', 'Responsive Web Layout', 'Reservation Flow'],
    mockup: {
      brandHeader: 'SPICE & EMBERS',
      heroHeadline: 'Fire-Crafted Flavors. Modern Table.',
      heroSub: 'Signature coastal & tandoor plates served in an intimate evening setting.',
      ctaText: 'Reserve a Table',
      navItems: ['Menu', 'Specials', 'Book'],
      featureCards: [
        { label: 'Starters', value: '8 Plates' },
        { label: 'Mains', value: '12 Plates' },
        { label: 'Booking', value: 'Instant Slots' },
      ],
    },
  },
  {
    id: 'bakery-concept',
    title: 'Bakery Website Concept',
    category: 'Artisan & Bakery',
    statusLabel: 'Concept Project',
    isConcept: true,
    presentationType: 'bakery',
    tagline: 'Warm, sensory storefront for custom cakes, pastries, and pre-order pickups.',
    description:
      'A concept digital storefront for boutique bakeries and patisseries — designed to showcase daily bakes, custom celebration cake inquiries, and seamless pickup scheduling.',
    accentColor: '#EC4899',
    secondaryAccent: '#A020F0',
    highlights: [
      'Daily bake showcase with flavor & allergen clarity',
      'Custom cake inquiry builder (tier, flavor, date)',
      'Clean gift-box & festive pre-order layout',
    ],
    deliverablesScope: ['Storefront Concept', 'Custom Order UX', 'Visual Identity'],
    mockup: {
      brandHeader: 'VELVET CRUMB',
      heroHeadline: 'Small-Batch Pastries & Bespoke Cakes.',
      heroSub: 'Hand-laminated croissants and custom celebration cakes baked fresh every morning.',
      ctaText: 'Order Custom Cake',
      navItems: ['Bakes', 'Custom', 'Visit'],
      featureCards: [
        { label: 'Morning Batch', value: '08:00 AM' },
        { label: 'Cake Tiers', value: '1–3 Tiers' },
        { label: 'Pickup', value: 'Same-Day' },
      ],
    },
  },
  {
    id: 'boutique-concept',
    title: 'Boutique Website Concept',
    category: 'Fashion & Retail',
    statusLabel: 'Concept Project',
    isConcept: true,
    presentationType: 'boutique',
    tagline: 'Editorial lookbook experience for curated apparel, silk, and designer labels.',
    description:
      'An editorial-grade concept site for fashion boutiques — balancing minimalist garment presentation, collection lookbooks, and direct styling consultation requests.',
    accentColor: '#7200FF',
    secondaryAccent: '#C084FC',
    highlights: [
      'Editorial lookbook grid with fabric & fit details',
      'Collection filtering by occasion & silhouette',
      'Direct styling appointment & boutique locator',
    ],
    deliverablesScope: ['Editorial Lookbook', 'Collection Filtering', 'Brand Direction'],
    mockup: {
      brandHeader: 'KAAVYA ATELIER',
      heroHeadline: 'Timeless Drapes. Contemporary Craft.',
      heroSub: 'Curated handloom silhouettes and festive ensembles tailored for modern wardrobes.',
      ctaText: 'Explore Collection',
      navItems: ['Lookbook', 'Bridal', 'Studio'],
      featureCards: [
        { label: 'Silk Edit', value: 'Handloom' },
        { label: 'Bridal', value: 'Bespoke Fit' },
        { label: 'Studio', value: '1-on-1 Visit' },
      ],
    },
  },
];
