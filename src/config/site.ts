/**
 * Central site configuration for AI CREATIVES TN.
 * Update contact channels, WhatsApp number, and backend form endpoint here.
 */
export const siteConfig = {
  brandName: 'AI CREATIVES TN',
  handle: '@aicr.eativestn',
  tagline: 'Your Brand, Our Creativity',
  motto: 'DESIGN • CREATE • GROW',
  location: 'Tamil Nadu, India',
  logoPath: '/logo.jpg',

  social: {
    instagramUrl: 'https://www.instagram.com/aicr.eativestn/',
    instagramHandle: '@aicr.eativestn',
    telegramUrl: 'https://t.me/aicreativestn',
    telegramHandle: '@aicreativestn',
  },

  /**
   * Configure WhatsApp phone number in international format without '+' or spaces
   * (e.g. '919876543210'). Leave empty until a live business number is set.
   */
  whatsapp: {
    phoneNumber: '916381761164',
    displayNumber: '+91 6381761164',
    defaultMessage:
      'Hello AI CREATIVES TN! I would like to discuss a creative project for my brand.',
  },

  /**
   * Web3Forms backend integration.
   * Set VITE_WEB3FORMS_ACCESS_KEY in your Vercel Environment Variables (recommended)
   * or paste your Web3Forms access key directly below.
   */
  contact: {
    email: 'mohulram07@gmail.com',
    formEndpoint: 'https://api.web3forms.com/submit',
    web3formsAccessKey:
      (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined) ||
      '0a17c3c3-4a94-4d53-a88d-5c20cbdf2850',
  },
} as const;

export function getWhatsAppUrl(customMessage?: string): string | null {
  const digits = siteConfig.whatsapp.phoneNumber.replace(/\D/g, '');
  if (!digits) return null;
  const text = encodeURIComponent(customMessage ?? siteConfig.whatsapp.defaultMessage);
  return `https://wa.me/${digits}?text=${text}`;
}
