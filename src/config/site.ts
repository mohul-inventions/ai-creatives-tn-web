/**
 * Central site configuration for AI CREATIVES TN.
 * Update contact channels, WhatsApp number, and Web3Forms configuration here.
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
   * Business WhatsApp number in international format without '+' or spaces.
   */
  whatsapp: {
    phoneNumber: '916381761164',
    displayNumber: '+91 6381761164',
    defaultMessage:
      'Hello AI CREATIVES TN! I would like to discuss a creative project for my brand.',
  },

  /**
   * Web3Forms backend integration for aicreativestn@gmail.com.
   * Note: Web3Forms access keys are public client-side identifiers designed for browser forms.
   */
  contact: {
    email: 'aicreativestn@gmail.com',
    formEndpoint: 'https://api.web3forms.com/submit',
    web3formsAccessKey:
      (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined) ||
      'd3b27e47-66e0-4842-9ba0-ab53d6dad2ac',
  },
} as const;

export function getWhatsAppUrl(customMessage?: string): string | null {
  const digits = siteConfig.whatsapp.phoneNumber.replace(/\D/g, '');
  if (!digits) return null;
  const text = encodeURIComponent(customMessage ?? siteConfig.whatsapp.defaultMessage);
  return `https://wa.me/${digits}?text=${text}`;
}
