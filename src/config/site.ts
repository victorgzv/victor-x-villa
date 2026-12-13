/** Site-wide branding (Explora Bangkok). */
export const SITE = {
  name: 'Explora Bangkok',
  nameHeader: 'EXPLORA BANGKOK',
  logo: '/images/logo-explora-bangkok.png',
  logoWidth: 1040,
  logoHeight: 607,
  brandBlue: '#2457D6',
  defaultDescription:
    'Planifica tu viaje a Bangkok y Tailandia con el asistente IA de Explora Bangkok: itinerarios día a día, dudas prácticas y guías en español.',
  defaultOgImage: '/images/hero-explora-bangkok.jpg',
  author: 'Víctor',
  authorInstagram: 'https://www.instagram.com/victorxvilla/',
  locale: 'es_ES',
} as const;

export function pageTitle(segment: string): string {
  return `${segment} | Explora Bangkok`;
}