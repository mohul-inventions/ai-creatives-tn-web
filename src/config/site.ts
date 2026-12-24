/**
 * Central site configuration for AI CREATIVES TN.
 * Update contact channels, official WhatsApp Channel, and Web3Forms configuration here.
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
   * Official AI CREATIVES TN WhatsApp Channel (broadcast updates & showcase).
   */
  whatsapp: {
    channelUrl: 'https://whatsapp.com/channel/0029VbEAqM8BadmRaxrPIE2P',
    channelLabel: 'Official WhatsApp Channel',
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
