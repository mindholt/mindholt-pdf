/**
 * Site configuration — MindHolt PDF (pdf.mindholt.com)
 * Based on PDFCraft (AGPL-3.0).
 */
export const siteConfig = {
  name: 'MindHolt PDF',
  description:
    'MindHolt PDF — browser-based PDF workspace. Core editing runs locally; optional online AI and signing services send only the information disclosed before you choose to use them.',
  url: 'https://pdf.mindholt.com',
  ogImage: '/images/og-image.png',
  links: {
    home: 'https://mindholt.com/',
    github: '',
    licenses: '/licenses/',
    upstream: 'https://github.com/PDFCraftTool/pdfcraft',
    twitter: 'https://mindholt.com/',
  },
  creator: 'MindHolt',
  keywords: [
    'MindHolt PDF',
    'PDF tools',
    'PDF editor',
    'merge PDF',
    'split PDF',
    'compress PDF',
    'convert PDF',
    'free PDF tools',
    'online PDF editor',
    'browser-based PDF',
    'local-first PDF',
    'private PDF processing',
  ],
  // SEO-related settings
  seo: {
    titleTemplate: '%s | MindHolt PDF',
    defaultTitle: 'MindHolt PDF — 100% Local-First Privacy PDF Studio',
    twitterHandle: '@mindholt',
    locale: 'en_US',
  },
};

/**
 * Navigation configuration
 */
export const navConfig = {
  mainNav: [
    { title: 'Home', href: '/' },
    { title: 'About', href: '/about' },
    { title: 'FAQ', href: '/faq' },
  ],
  footerNav: [
    { title: 'Privacy', href: '/privacy' },
    { title: 'Contact', href: '/contact' },
  ],
};
