import type { LucideIcon } from 'lucide-react';
import {
  Camera,
  Coffee,
  Croissant,
  Dumbbell,
  Flower2,
  Gem,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';

export type DemoGroup =
  | 'All Demos'
  | 'Food & Dining'
  | 'Fashion & Beauty'
  | 'Studios & Lifestyle';

export interface DemoProject {
  id: string;
  name: string;
  category: string;
  group: Exclude<DemoGroup, 'All Demos'>;
  url: string;
  description: string;
  accentHex: string;
  badgeText: string;
  previewTagline: string;
  previewStats: string[];
  icon: LucideIcon;
}

export const demoFilterGroups: DemoGroup[] = [
  'All Demos',
  'Food & Dining',
  'Fashion & Beauty',
  'Studios & Lifestyle',
];

export const demoProjects: DemoProject[] = [
  {
    id: 'mullai-pure-veg',
    name: 'Mullai Pure Veg Restaurant',
    category: 'Hotel & Restaurant',
    group: 'Food & Dining',
    url: 'https://mullai-pure-veg-restaurant.vercel.app/',
    description:
      'Authentic South Indian dining website concept featuring a curated menu showcase, family dining highlights, and instant reservation flow.',
    accentHex: '#F59E0B',
    badgeText: 'Dining Showcase',
    previewTagline: 'Traditional Flavors • Family Dining',
    previewStats: ['Digital Menu', 'Table Booking', 'Location Map'],
    icon: UtensilsCrossed,
  },
  {
    id: 'butter-and-bliss',
    name: 'Butter & Bliss',
    category: 'Bakery',
    group: 'Food & Dining',
    url: 'https://butter-and-bliss-two.vercel.app/',
    description:
      'Warm artisan patisserie website concept designed to highlight freshly baked pastries, celebration cakes, and custom pre-orders.',
    accentHex: '#EC4899',
    badgeText: 'Artisan Bakery',
    previewTagline: 'Freshly Baked • Custom Cakes',
    previewStats: ['Daily Bakes', 'Cake Studio', 'Pre-Orders'],
    icon: Croissant,
  },
  {
    id: 'elora-luxury-boutique',
    name: 'Elora Luxury Boutique',
    category: 'Fashion Boutique',
    group: 'Fashion & Beauty',
    url: 'https://elora-luxury-boutique.vercel.app/',
    description:
      'Editorial fashion boutique concept presenting curated designer collections, lookbook storytelling, and styling appointments.',
    accentHex: '#A020F0',
    badgeText: 'Luxury Fashion',
    previewTagline: 'Curated Drapes • Bespoke Fit',
    previewStats: ['Lookbook', 'Bridal Edit', 'Studio Visit'],
    icon: Gem,
  },
  {
    id: 'eclat-beauty-studio',
    name: 'Éclat Beauty Studio',
    category: 'Beauty Parlour',
    group: 'Fashion & Beauty',
    url: 'https://eclat-beauty-studio.vercel.app/',
    description:
      'Modern salon & bridal studio concept built to showcase beauty treatments, bridal packages, and effortless appointment booking.',
    accentHex: '#D946EF',
    badgeText: 'Salon & Bridal',
    previewTagline: 'Glow Rituals • Bridal Styling',
    previewStats: ['Treatments', 'Bridal Care', 'Book Slot'],
    icon: Sparkles,
  },
  {
    id: 'brew-and-bloom',
    name: 'Brew & Bloom',
    category: 'Café',
    group: 'Food & Dining',
    url: 'https://brew-and-bloom-black.vercel.app/',
    description:
      'Cozy specialty café website concept pairing atmospheric coffee storytelling with seasonal brews, desserts, and hangout vibes.',
    accentHex: '#D97706',
    badgeText: 'Specialty Café',
    previewTagline: 'Craft Coffee • Cozy Space',
    previewStats: ['Brew Menu', 'Roast Notes', 'Visit Us'],
    icon: Coffee,
  },
  {
    id: 'petals-and-presents',
    name: 'Petals & Presents',
    category: 'Flower & Gift Shop',
    group: 'Studios & Lifestyle',
    url: 'https://petals-and-presents.vercel.app/',
    description:
      'Vibrant floral & gifting storefront concept tailored for handcrafted bouquets, festive hampers, and same-day occasion orders.',
    accentHex: '#F43F5E',
    badgeText: 'Floral & Gifts',
    previewTagline: 'Fresh Blooms • Curated Gifts',
    previewStats: ['Bouquets', 'Gift Boxes', 'Occasions'],
    icon: Flower2,
  },
  {
    id: 'frame-and-focus-studio',
    name: 'Frame & Focus Studio',
    category: 'Photography Studio',
    group: 'Studios & Lifestyle',
    url: 'https://frame-focus-studio-tan.vercel.app/',
    description:
      'Visual-first photography portfolio concept crafted for wedding, portrait, and commercial shoots with gallery storytelling.',
    accentHex: '#8B5CF6',
    badgeText: 'Visual Studio',
    previewTagline: 'Weddings • Portraits • Stories',
    previewStats: ['Galleries', 'Packages', 'Book Shoot'],
    icon: Camera,
  },
  {
    id: 'iron-pulse-fitness',
    name: 'Iron Pulse Fitness',
    category: 'Gym & Fitness',
    group: 'Studios & Lifestyle',
    url: 'https://iron-pulse-sooty.vercel.app/',
    description:
      'High-energy fitness club website concept highlighting strength programs, personal coaching, and membership trial signups.',
    accentHex: '#7200FF',
    badgeText: 'Fitness Club',
    previewTagline: 'Strength • Conditioning • Coaching',
    previewStats: ['Programs', 'Trainers', 'Free Trial'],
    icon: Dumbbell,
  },
];
