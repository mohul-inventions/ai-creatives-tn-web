export interface AuthoritativePackage {
  id: string;
  name: string;
  amountPaise: number;
  amountDisplay: string;
  currency: 'INR';
}

/**
 * Authoritative server-side package prices in paise (1 INR = 100 paise).
 * Keep synchronized with src/data/pricing.ts. Never trust client-supplied amounts.
 */
export const PACKAGE_CATALOG: Record<string, AuthoritativePackage> = {
  'web-starter': {
    id: 'web-starter',
    name: 'Starter Website',
    amountPaise: 499900,
    amountDisplay: '₹4,999',
    currency: 'INR',
  },
  'web-business': {
    id: 'web-business',
    name: 'Business Website',
    amountPaise: 999900,
    amountDisplay: '₹9,999',
    currency: 'INR',
  },
  'web-premium': {
    id: 'web-premium',
    name: 'Premium Website',
    amountPaise: 1799900,
    amountDisplay: '₹17,999',
    currency: 'INR',
  },
  'poster-single': {
    id: 'poster-single',
    name: 'Single Poster',
    amountPaise: 49900,
    amountDisplay: '₹499',
    currency: 'INR',
  },
  'poster-bundle-5': {
    id: 'poster-bundle-5',
    name: '5 Poster Bundle',
    amountPaise: 219900,
    amountDisplay: '₹2,199',
    currency: 'INR',
  },
  'poster-bundle-10': {
    id: 'poster-bundle-10',
    name: '10 Poster Bundle',
    amountPaise: 399900,
    amountDisplay: '₹3,999',
    currency: 'INR',
  },
};
