/** Site-wide branding (Explora Bangkok). */
export const SITE = {
  name: 'Explora Bangkok',
  nameHeader: 'EXPLORA BANGKOK',
  /** Optimized stacked (vertical) wordmark (footer / schema); PNG kept as fallback in <picture>. */
  logo: '/images/logo-explora-bangkok.webp',
  logoPng: '/images/logo-explora-bangkok-sm.png',
  logoWidth: 520,
  logoHeight: 304,
  /**
   * White stacked wordmark (transparent). Used as the favicon source
   * (composited onto brand-blue badges via scripts/generate-favicons.py).
   */
  logoVerticalWhite: '/images/logo-explora-bangkok-vertical-white.png',
  /** Horizontal wordmark for the site header. */
  logoNav: '/images/logo-explora-bangkok-horizontal.png',
  logoNavWidth: 1927,
  logoNavHeight: 304,
  brandBlue: '#2457D6',
  defaultDescription:
    'Planifica tu viaje a Bangkok y Tailandia con el asistente IA de Explora Bangkok: itinerarios día a día, dudas prácticas y guías en español.',
  /** JPG kept for OG/Twitter compatibility; WebP/AVIF variants exist for on-page use. */
  defaultOgImage: '/images/hero-explora-bangkok.jpg',
  /** Public editorial byline / chat voice. */
  author: 'Explora Bangkok',
  /** Legal data-controller name (privacy / terms). Not used in public CTAs. */
  authorFullName: 'Víctor González',
  /** Personal Instagram kept only for legal contact where required. */
  authorInstagram: 'https://www.instagram.com/victorxvilla/',
  /** Brand Instagram for public CTAs (@explorabangkok). */
  brandInstagram: 'https://www.instagram.com/explorabangkok/',
  brandInstagramHandle: '@explorabangkok',
  /** No public email on the site yet — privacy/terms mark this as TODO. */
  authorEmail: null as string | null,
  locale: 'es_ES',
} as const;

export function pageTitle(segment: string): string {
  return `${segment} | Explora Bangkok`;
}
