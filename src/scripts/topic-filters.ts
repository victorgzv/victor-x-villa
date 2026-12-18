import {
  type GuideIndexEntry,
  guideMatchesQueryMetadata,
  normalize,
  termMatchesInText,
} from './guias-search.ts';

export const TOPIC_PILLS = [
  { id: 'bangkok', label: 'Bangkok' },
  { id: 'transporte', label: 'Transporte' },
  { id: 'visados', label: 'Visados' },
  { id: 'itinerarios', label: 'Itinerarios' },
  { id: 'destinos', label: 'Destinos' },
] as const;

export type TopicId = (typeof TOPIC_PILLS)[number]['id'];
export type TopicPill = (typeof TOPIC_PILLS)[number];

export function topicLabel(topic: TopicId): string {
  const pill = TOPIC_PILLS.find((p) => p.id === topic);
  return pill?.label ?? topic;
}

const CATEGORIA_BY_TOPIC: Partial<Record<TopicId, string[]>> = {
  transporte: ['transporte'],
  visados: ['visados y entrada'],
  itinerarios: ['itinerarios'],
  destinos: ['destinos', 'islas y playas'],
};

const TERMS_BY_TOPIC: Record<TopicId, string[]> = {
  bangkok: [
    'bangkok',
    'yaowarat',
    'chinatown',
    'sukhumvit',
    'chatuchak',
    'wat arun',
    'wat pho',
    'siam',
    'silom',
    'talat',
    'song wat',
    'chinatown',
    'lumphini',
    'benchakitti',
    'mahanakhon',
    'ayutthaya',
  ],
  transporte: [
    'transporte',
    'aeropuerto',
    'tren',
    'bus',
    'autobus',
    'moverse',
    'como ir',
    'ferry',
    'avion',
    'grab',
    'bts',
    'mrt',
    'songthaew',
    'metro',
    'taxi',
  ],
  visados: ['visado', 'visa', 'tdac', 'inmigracion', 'entrada', 'pasaporte', 'dtv', 'prorroga'],
  itinerarios: ['itinerario', 'dias', 'semana', 'semanas', 'ruta', '10 dias', '3 semanas', '2 semanas'],
  destinos: [
    'chiang mai',
    'chiang rai',
    'phuket',
    'koh lanta',
    'koh',
    'pai',
    'krabi',
    'isla',
    'playa',
    'khao sok',
    'ayutthaya',
    'lanta',
  ],
};

export interface TopicCatalogEntry {
  caption?: string;
  transcript?: string;
  title?: string;
  topics?: string[];
  places?: string[];
  keywords?: string[];
  summary?: string;
}

/**
 * Pills backed by at least one guía. When `requireReels` is true, each pill must also match a reel.
 */
export function topicPillsForCatalog(
  guides: GuideIndexEntry[],
  reels: TopicCatalogEntry[],
  requireReels = false,
): TopicPill[] {
  return TOPIC_PILLS.filter((pill) => {
    const hasGuide = guides.some((g) => guideMatchesTopic(g, pill.id));
    if (!hasGuide) return false;
    if (!requireReels) return true;
    return reels.some((r) => reelMatchesTopic(r, pill.id));
  });
}

function guideHaystack(guide: GuideIndexEntry): string {
  return normalize(
    `${guide.title} ${guide.description} ${guide.slug.replace(/-/g, ' ')} ${guide.categoria}`,
  );
}

export function textMatchesTopic(text: string, topic: TopicId): boolean {
  const normalizedCategoria = normalize(text);
  const categorias = CATEGORIA_BY_TOPIC[topic];
  if (categorias?.some((cat) => normalizedCategoria.includes(cat))) {
    return true;
  }

  const terms = TERMS_BY_TOPIC[topic];
  return terms.some((term) => termMatchesInText(term, text));
}

export function guideMatchesTopic(guide: GuideIndexEntry, topic: TopicId): boolean {
  const cat = normalize(guide.categoria);
  const categorias = CATEGORIA_BY_TOPIC[topic];
  if (categorias?.some((c) => cat === c || cat.includes(c))) {
    return true;
  }
  return textMatchesTopic(guideHaystack(guide), topic);
}

export function reelMatchesTopic(reel: TopicCatalogEntry, topic: TopicId): boolean {
  // Prefer curated thematic fields when present (same rule as typed search).
  const curated = [
    reel.title || '',
    reel.summary || '',
    ...(reel.topics || []),
    ...(reel.places || []),
    ...(reel.keywords || []),
  ]
    .filter(Boolean)
    .join(' ');
  if (curated.trim()) {
    return textMatchesTopic(curated, topic);
  }
  const corpus = `${reel.caption || ''} ${reel.transcript || ''}`;
  return textMatchesTopic(corpus, topic);
}

/** Combined query + optional topic for search panels. */
export function guideMatchesSearchFilters(
  guide: GuideIndexEntry,
  query: string,
  topic: TopicId | null,
): boolean {
  if (topic && !guideMatchesTopic(guide, topic)) return false;
  if (!query.trim()) return Boolean(topic);
  return guideMatchesQueryMetadata(guide, query);
}