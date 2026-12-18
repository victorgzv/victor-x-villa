/** Affiliate offers and on-site guides the assistant may mention. */

export interface AffiliateOffer {
  id: string;
  name: string;
  category: 'esim' | 'insurance' | 'tours' | 'activities' | 'transport';
  description: string;
  url: string;
  discount?: string;
  code?: string;
  /** If false, never imply anyone on the team personally uses the product. */
  personalUseClaim: boolean;
  whenToSuggest: string;
}

export interface SiteGuide {
  id: string;
  title: string;
  url: string;
  topics: string[];
}

export const AFFILIATE_CATALOG: AffiliateOffer[] = [
  {
    id: 'saily',
    name: 'Saily eSIM',
    category: 'esim',
    description: 'eSIM para datos en Tailandia y en el viaje.',
    url: 'https://saily.com/',
    discount: '4 € de descuento',
    code: 'VICTORXVILLA',
    personalUseClaim: true,
    whenToSuggest: 'Cuando el usuario pregunta por datos móviles, eSIM o internet en el móvil.',
  },
  {
    id: 'iati',
    name: 'IATI seguros de viaje',
    category: 'insurance',
    description: 'Seguro de viaje con descuento para lectores.',
    url: 'https://www.iatiseguros.com/?r=25956201275549&utm_source=colaboradores&utm_medium=referral',
    discount: '5 % de descuento',
    personalUseClaim: false,
    whenToSuggest:
      'Cuando preguntan por seguro de viaje. No digas que Explora Bangkok o alguien del equipo lo usa personalmente.',
  },
  {
    id: 'tu-guia-en-tailandia',
    name: 'Tu Guía en Tailandia',
    category: 'tours',
    description: 'Tours en español por Tailandia.',
    // Official booking URL TBD — do not invent links; mention name + code only until set.
    url: '',
    code: 'victorxvilla',
    personalUseClaim: false,
    whenToSuggest:
      'Cuando buscan un tour guiado en español. Menciona el nombre y el código; no inventes una URL si está vacía.',
  },
  {
    id: 'getyourguide-bangkok',
    name: 'GetYourGuide Bangkok',
    category: 'activities',
    description:
      'Actividades y tours en Bangkok (y el resto de Tailandia). Usa searchGetYourGuide para devolver actividades concretas con enlace de afiliado.',
    url: 'https://www.getyourguide.com/bangkok-l169/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat',
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    personalUseClaim: false,
    whenToSuggest:
      'Cuando quieren reservar actividades, tours o atracciones. Prefiere searchGetYourGuide para resultados concretos; este enlace es el fallback de destino.',
  },
  {
    id: '12go',
    name: '12Go',
    category: 'transport',
    description: 'Trenes, buses y ferris en Tailandia y el Sudeste Asiático.',
    url: 'https://12go.asia/?z=17647174',
    personalUseClaim: false,
    whenToSuggest: 'Cuando preguntan cómo reservar transporte entre ciudades o islas.',
  },
];

/** Key guides already published on Explora Bangkok (18 consolidated pillars). */
export const SITE_GUIDES: SiteGuide[] = [
  {
    id: 'guia-bangkok-primer-viaje',
    title: 'Guía de Bangkok para tu primer viaje',
    url: '/guias/tailandia/guia-bangkok-primer-viaje/',
    topics: ['primer viaje', 'presupuesto', 'cuántos días', 'bangkok', 'itinerario'],
  },
  {
    id: 'donde-alojarse-en-bangkok-barrios',
    title: 'Dónde alojarse en Bangkok: barrios',
    url: '/guias/tailandia/donde-alojarse-en-bangkok-barrios/',
    topics: ['alojamiento', 'barrios', 'hotel', 'bangkok'],
  },
  {
    id: 'moverse-por-bangkok-transporte',
    title: 'Moverse por Bangkok y aeropuertos',
    url: '/guias/tailandia/moverse-por-bangkok-transporte/',
    topics: ['bts', 'mrt', 'grab', 'transporte', 'aeropuerto', 'bangkok'],
  },
  {
    id: 'templos-y-chao-phraya-bangkok',
    title: 'Templos y Chao Phraya en Bangkok',
    url: '/guias/tailandia/templos-y-chao-phraya-bangkok/',
    topics: ['templos', 'wat pho', 'wat arun', 'gran palacio', 'río'],
  },
  {
    id: 'comida-callejera-bangkok',
    title: 'Comida callejera en Bangkok',
    url: '/guias/tailandia/comida-callejera-bangkok/',
    topics: ['comida', 'street food', 'chinatown', 'yaowarat'],
  },
  {
    id: 'rooftops-miradores-bangkok',
    title: 'Rooftops y miradores en Bangkok',
    url: '/guias/tailandia/rooftops-miradores-bangkok/',
    topics: ['rooftop', 'mahanakhon', 'miradores', 'parques'],
  },
  {
    id: 'mercados-y-barrios-bangkok',
    title: 'Mercados y barrios de Bangkok',
    url: '/guias/tailandia/mercados-y-barrios-bangkok/',
    topics: ['chatuchak', 'chinatown', 'talat noi', 'song wat', 'mercados'],
  },
  {
    id: 'excursion-ayutthaya-desde-bangkok',
    title: 'Excursión a Ayutthaya desde Bangkok',
    url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/',
    topics: ['ayutthaya', 'excursión', 'día'],
  },
  {
    id: 'visado-tailandia-espanoles',
    title: 'Visado y TDAC Tailandia para españoles',
    url: '/guias/tailandia/visado-tailandia-espanoles/',
    topics: ['visado', 'tdac', 'entrada', 'españoles'],
  },
  {
    id: 'consejos-practicos-tailandia',
    title: 'Consejos prácticos para Tailandia',
    url: '/guias/tailandia/consejos-practicos-tailandia/',
    topics: ['seguridad', 'dinero', 'esim', 'apps', 'agua'],
  },
  {
    id: 'itinerarios-clasicos-tailandia',
    title: 'Itinerarios clásicos por Tailandia',
    url: '/guias/tailandia/itinerarios-clasicos-tailandia/',
    topics: ['10 días', '3 semanas', 'itinerario', 'época'],
  },
  {
    id: 'guia-chiang-mai',
    title: 'Guía de Chiang Mai',
    url: '/guias/tailandia/guia-chiang-mai/',
    topics: ['chiang mai', 'norte', 'templos', 'comida'],
  },
  {
    id: 'guia-chiang-rai-3-dias',
    title: 'Chiang Rai en 3 días',
    url: '/guias/tailandia/guia-chiang-rai-3-dias/',
    topics: ['chiang rai', 'templo blanco', 'templo azul'],
  },
  {
    id: 'guia-pai-tailandia',
    title: 'Guía de Pai',
    url: '/guias/tailandia/guia-pai-tailandia/',
    topics: ['pai', 'canyon', 'aguas termales'],
  },
  {
    id: 'norte-de-tailandia-2-semanas-itinerario',
    title: 'Norte de Tailandia en 2 semanas',
    url: '/guias/tailandia/norte-de-tailandia-2-semanas-itinerario/',
    topics: ['norte', 'tren', 'bangkok chiang mai', 'itinerario'],
  },
  {
    id: 'guia-phuket-3-dias',
    title: 'Phuket en 3 días',
    url: '/guias/tailandia/guia-phuket-3-dias/',
    topics: ['phuket', 'playas', 'islas'],
  },
  {
    id: 'guia-koh-lanta',
    title: 'Guía de Koh Lanta',
    url: '/guias/tailandia/guia-koh-lanta/',
    topics: ['koh lanta', 'islas', 'snorkel'],
  },
  {
    id: 'guia-khao-sok',
    title: 'Guía de Khao Sok',
    url: '/guias/tailandia/guia-khao-sok/',
    topics: ['khao sok', 'cheow lan', 'jungla'],
  },
];

export function formatCatalogForPrompt(): string {
  const affiliates = AFFILIATE_CATALOG.map((a) => {
    const bits = [
      `- ${a.name} (${a.id}): ${a.description}`,
      a.url ? `  URL: ${a.url}` : '  URL: (sin URL publicada; no inventes enlace)',
      a.discount ? `  Descuento: ${a.discount}` : null,
      a.code ? `  Código: ${a.code}` : null,
      `  Cuándo sugerirlo: ${a.whenToSuggest}`,
      a.personalUseClaim
        ? '  Nota: puedes mencionar el descuento; no inventes anécdotas personales.'
        : '  Nota: NO digas que Explora Bangkok o alguien del equipo lo usa personalmente.',
    ];
    return bits.filter(Boolean).join('\n');
  }).join('\n');

  const guides = SITE_GUIDES.map(
    (g) => `- ${g.title} → ${g.url} (temas: ${g.topics.join(', ')})`,
  ).join('\n');

  return `## Herramientas de ofertas (úsalas; el chat muestra tarjetas)
- \`searchGetYourGuide\`: actividades/tours GetYourGuide con enlaces de afiliado (partner DFRNJSB, código VICTORXVILLA5).
- \`suggestAffiliate\`: eSIM (Saily), seguro (IATI), tours en español (Tu Guía en Tailandia), 12Go, GetYourGuide genérico.
Cuando el usuario pida tours, entradas, excursiones, eSIM, seguro o transporte entre ciudades, llama a la herramienta adecuada antes de responder. No inventes URLs fuera del catálogo.

## Catálogo de afiliados
${affiliates}

## Guías del sitio (enlaza cuando encajen)
${guides}`;
}
