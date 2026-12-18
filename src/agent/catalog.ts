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

/** Key guides already published on Explora Bangkok. */
export const SITE_GUIDES: SiteGuide[] = [
  {
    id: 'guia-bangkok-primer-viaje',
    title: 'Guía de Bangkok para tu primer viaje',
    url: '/guias/tailandia/guia-bangkok-primer-viaje/',
    topics: ['primer viaje', 'presupuesto', 'cuántos días', 'bangkok'],
  },
  {
    id: 'bangkok-en-un-dia-itinerario',
    title: 'Bangkok en un día',
    url: '/guias/tailandia/bangkok-en-un-dia-itinerario/',
    topics: ['1 día', 'itinerario corto', 'bangkok'],
  },
  {
    id: 'donde-alojarse-en-bangkok-barrios',
    title: 'Dónde alojarse en Bangkok: barrios',
    url: '/guias/tailandia/donde-alojarse-en-bangkok-barrios/',
    topics: ['alojamiento', 'barrios', 'hotel', 'bangkok'],
  },
  {
    id: 'moverse-por-bangkok-transporte',
    title: 'Moverse por Bangkok: transporte',
    url: '/guias/tailandia/moverse-por-bangkok-transporte/',
    topics: ['bts', 'mrt', 'grab', 'transporte', 'bangkok'],
  },
  {
    id: 'aeropuerto-bangkok-al-centro',
    title: 'Del aeropuerto de Bangkok al centro',
    url: '/guias/tailandia/aeropuerto-bangkok-al-centro/',
    topics: ['aeropuerto', 'suvarnabhumi', 'don mueang', 'llegada'],
  },
  {
    id: 'visado-tailandia-espanoles',
    title: 'Visado Tailandia para españoles',
    url: '/guias/tailandia/visado-tailandia-espanoles/',
    topics: ['visado', 'entrada', 'españoles'],
  },
  {
    id: 'tdac-tarjeta-llegada-digital-tailandia',
    title: 'TDAC: tarjeta de llegada digital',
    url: '/guias/tailandia/tdac-tarjeta-llegada-digital-tailandia/',
    topics: ['tdac', 'llegada', 'formulario'],
  },
  {
    id: 'chinatown-bangkok-yaowarat',
    title: 'Chinatown Bangkok (Yaowarat)',
    url: '/guias/tailandia/chinatown-bangkok-yaowarat/',
    topics: ['chinatown', 'yaowarat', 'comida'],
  },
  {
    id: 'wat-arun-templo-amanecer-bangkok',
    title: 'Wat Arun al amanecer',
    url: '/guias/tailandia/wat-arun-templo-amanecer-bangkok/',
    topics: ['wat arun', 'templos', 'amanecer'],
  },
  {
    id: 'wat-pho-buda-reclinado-bangkok',
    title: 'Wat Pho y el Buda reclinado',
    url: '/guias/tailandia/wat-pho-buda-reclinado-bangkok/',
    topics: ['wat pho', 'templos'],
  },
  {
    id: 'lugares-fotogenicos-bangkok',
    title: 'Lugares fotogénicos en Bangkok',
    url: '/guias/tailandia/lugares-fotogenicos-bangkok/',
    topics: ['fotos', 'instagram', 'miradores'],
  },
  {
    id: 'mercado-chatuchak-bangkok',
    title: 'Mercado Chatuchak',
    url: '/guias/tailandia/mercado-chatuchak-bangkok/',
    topics: ['chatuchak', 'mercado'],
  },
  {
    id: 'parques-bangkok-lumphini-benchakitti',
    title: 'Parques de Bangkok',
    url: '/guias/tailandia/parques-bangkok-lumphini-benchakitti/',
    topics: ['parques', 'lumphini', 'benchakitti'],
  },
  {
    id: 'excursion-ayutthaya-desde-bangkok',
    title: 'Excursión a Ayutthaya desde Bangkok',
    url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/',
    topics: ['ayutthaya', 'excursión'],
  },
  {
    id: 'bangkok-a-chiang-mai-como-ir',
    title: 'Cómo ir de Bangkok a Chiang Mai',
    url: '/guias/tailandia/bangkok-a-chiang-mai-como-ir/',
    topics: ['chiang mai', 'tren', 'avion'],
  },
  {
    id: 'tailandia-10-dias-bangkok-phuket-krabi',
    title: 'Tailandia en 10 días',
    url: '/guias/tailandia/tailandia-10-dias-bangkok-phuket-krabi/',
    topics: ['10 días', 'itinerario', 'phuket', 'krabi'],
  },
  {
    id: 'tailandia-3-semanas-itinerario',
    title: 'Tailandia en 3 semanas',
    url: '/guias/tailandia/tailandia-3-semanas-itinerario/',
    topics: ['3 semanas', 'itinerario largo'],
  },
  {
    id: 'norte-de-tailandia-2-semanas-itinerario',
    title: 'Norte de Tailandia en 2 semanas',
    url: '/guias/tailandia/norte-de-tailandia-2-semanas-itinerario/',
    topics: ['norte', 'chiang mai', 'chiang rai', 'pai'],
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
