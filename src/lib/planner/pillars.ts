/**
 * Live Explora Bangkok pillar guides (PR #19 — 18 guides).
 * Planner templates and RAG UI must only link these slugs.
 */
export const PILLAR = {
  comidaCallejera: {
    title: 'Comida callejera en Bangkok',
    url: '/guias/tailandia/comida-callejera-bangkok/',
  },
  consejos: {
    title: 'Consejos prácticos para Tailandia',
    url: '/guias/tailandia/consejos-practicos-tailandia/',
  },
  alojarse: {
    title: 'Dónde alojarse en Bangkok',
    url: '/guias/tailandia/donde-alojarse-en-bangkok-barrios/',
  },
  ayutthaya: {
    title: 'Excursión a Ayutthaya',
    url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/',
  },
  bangkokPrimer: {
    title: 'Guía Bangkok primer viaje',
    url: '/guias/tailandia/guia-bangkok-primer-viaje/',
  },
  chiangMai: {
    title: 'Guía Chiang Mai',
    url: '/guias/tailandia/guia-chiang-mai/',
  },
  chiangRai: {
    title: 'Guía Chiang Rai',
    url: '/guias/tailandia/guia-chiang-rai-3-dias/',
  },
  khaoSok: {
    title: 'Guía Khao Sok',
    url: '/guias/tailandia/guia-khao-sok/',
  },
  kohLanta: {
    title: 'Guía Koh Lanta',
    url: '/guias/tailandia/guia-koh-lanta/',
  },
  pai: {
    title: 'Guía Pai',
    url: '/guias/tailandia/guia-pai-tailandia/',
  },
  phuket: {
    title: 'Guía Phuket',
    url: '/guias/tailandia/guia-phuket-3-dias/',
  },
  itinerarios: {
    title: 'Itinerarios clásicos por Tailandia',
    url: '/guias/tailandia/itinerarios-clasicos-tailandia/',
  },
  mercados: {
    title: 'Mercados y barrios de Bangkok',
    url: '/guias/tailandia/mercados-y-barrios-bangkok/',
  },
  transporte: {
    title: 'Moverse por Bangkok',
    url: '/guias/tailandia/moverse-por-bangkok-transporte/',
  },
  norte: {
    title: 'Norte de Tailandia en 2 semanas',
    url: '/guias/tailandia/norte-de-tailandia-2-semanas-itinerario/',
  },
  rooftops: {
    title: 'Rooftops y miradores en Bangkok',
    url: '/guias/tailandia/rooftops-miradores-bangkok/',
  },
  templos: {
    title: 'Templos y Chao Phraya',
    url: '/guias/tailandia/templos-y-chao-phraya-bangkok/',
  },
  visado: {
    title: 'Visado Tailandia para españoles',
    url: '/guias/tailandia/visado-tailandia-espanoles/',
  },
} as const;

export const PILLAR_URLS = new Set(
  Object.values(PILLAR).map((p) => p.url.replace(/\/$/, '') + '/'),
);

export function isLivePillarUrl(url: string): boolean {
  try {
    const path = url.startsWith('http') ? new URL(url).pathname : url;
    const normalized = path.endsWith('/') ? path : `${path}/`;
    return PILLAR_URLS.has(normalized);
  } catch {
    return false;
  }
}
