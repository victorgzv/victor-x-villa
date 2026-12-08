/** Site-wide branding (Explora Bangkok). */
export const SITE = {
  name: 'Explora Bangkok',
  nameHeader: 'EXPLORA BANGKOK',
  defaultDescription:
    'Bangkok en español: qué está pasando, itinerarios, mapas y publicaciones para descubrir la ciudad.',
  defaultOgImage: '/images/hero-explora-bangkok.jpg',
  author: 'Víctor',
  authorInstagram: 'https://www.instagram.com/victorxvilla/',
  locale: 'es_ES',
} as const;

export function pageTitle(segment: string): string {
  return `${segment} | Explora Bangkok`;
}