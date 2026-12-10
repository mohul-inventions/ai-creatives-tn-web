export type PortfolioCategory =
  | 'All Concepts'
  | 'Dining & Hospitality'
  | 'Artisan & Bakery'
  | 'Fashion & Retail';

export interface PortfolioConcept {
  id: string;
  title: string;
  category: Exclude<PortfolioCategory, 'All Concepts'>;
  statusLabel: 'Concept Project';
  tagline: string;
  description: string;
  accentColor: string;
  secondaryAccent: string;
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
  'All Concepts',
  'Dining & Hospitality',
  'Artisan & Bakery',
  'Fashion & Retail',
];

export const portfolioConcepts: PortfolioConcept[] = [
  {
    id: 'restaurant-concept',
    title: 'Restaurant Website Concept',
    category: 'Dining & Hospitality',
    statusLabel: 'Concept Project',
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
      brandHeader: 'SPICE & EMBERS — CONCEPT',
      heroHeadline: 'Fire-Crafted Flavors. Modern Table.',
      heroSub: 'Signature coastal & tandoor plates served in an intimate evening setting.',
      ctaText: 'Reserve a Table',
      navItems: ['Menu', 'Specials', 'Book'],
      featureCards: [
        { label: 'Interactive Menu', value: 'Course Filters' },
        { label: 'Quick Booking', value: 'Instant Slots' },
        { label: 'Location', value: 'Maps + Hours' },
      ],
    },
  },
  {
    id: 'bakery-concept',
    title: 'Bakery Website Concept',
    category: 'Artisan & Bakery',
    statusLabel: 'Concept Project',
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
      brandHeader: 'VELVET CRUMB — CONCEPT',
      heroHeadline: 'Small-Batch Pastries & Bespoke Cakes.',
      heroSub: 'Hand-laminated croissants and custom celebration cakes baked fresh every morning.',
      ctaText: 'Order Custom Cake',
      navItems: ['Bakes', 'Custom', 'Visit'],
      featureCards: [
        { label: 'Daily Menu', value: 'Fresh Batches' },
        { label: 'Cake Studio', value: 'Custom Tiers' },
        { label: 'Pre-Order', value: 'Pickup Ready' },
      ],
    },
  },
  {
    id: 'boutique-concept',
    title: 'Boutique Website Concept',
    category: 'Fashion & Retail',
    statusLabel: 'Concept Project',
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
      brandHeader: 'KAAVYA ATELIER — CONCEPT',
      heroHeadline: 'Timeless Drapes. Contemporary Craft.',
      heroSub: 'Curated handloom silhouettes and festive ensembles tailored for modern wardrobes.',
      ctaText: 'Explore Collection',
      navItems: ['Lookbook', 'Bridal', 'Studio'],
      featureCards: [
        { label: 'Collections', value: 'Seasonal Edit' },
        { label: 'Craft Notes', value: 'Fabric Detail' },
        { label: 'Styling', value: '1-on-1 Visit' },
      ],
    },
  },
];
