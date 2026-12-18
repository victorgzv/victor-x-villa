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

/** Loose terms used for *guide* text matching (and unenriched reel fallback). */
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
  visados: ['visado', 'visa', 'tdac', 'inmigracion', 'pasaporte', 'dtv', 'prorroga'],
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

/**
 * Strict aliases for curated Reel `topics[]` → category pills.
 * Pill filters must use these (not keywords/summary), so a restaurant that
 * mentions "BTS" in passing does not appear under Transporte.
 */
export const REEL_PILL_TOPIC_ALIASES: Record<
  Exclude<TopicId, 'bangkok' | 'destinos'>,
  string[]
> = {
  transporte: ['transporte', 'tren', 'bus', 'ferry', 'avion', 'tuk tuk', 'tuktuk', 'songthaew'],
  visados: ['visado', 'visados', 'visa', 'tdac', 'dtv', 'inmigracion', 'migración'],
  itinerarios: ['itinerario', 'itinerarios', 'ruta'],
};

/** Places that count as "Destinos" (outside the Bangkok pill). */
export const DESTINO_PLACE_ALIASES = [
  'chiang mai',
  'chiang rai',
  'phuket',
  'krabi',
  'koh lanta',
  'koh phi phi',
  'pai',
  'ayutthaya',
  'khao sok',
  'khao yai',
  'kanchanaburi',
  'erawan',
  'hua hin',
  'pattaya',
  'sukhothai',
  'vietnam',
];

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

function listHasAlias(values: string[] | undefined, aliases: string[]): boolean {
  if (!values?.length) return false;
  const normalized = values.map((value) => normalize(value)).filter(Boolean);
  return aliases.some((alias) => {
    const needle = normalize(alias);
    return normalized.some(
      (value) => value === needle || value.includes(needle) || needle.includes(value),
    );
  });
}

function reelHasCuratedFields(reel: TopicCatalogEntry): boolean {
  return Boolean(
    reel.title?.trim() ||
      reel.summary?.trim() ||
      reel.topics?.some((t) => t?.trim()) ||
      reel.places?.some((p) => p?.trim()) ||
      reel.keywords?.some((k) => k?.trim()),
  );
}

/**
 * Category-pill match for Reels.
 * With curated metadata: only primary `topics` / geographic `places` — never
 * keywords/summary, so passing mentions ("fui en BTS", "la entrada no incluye")
 * cannot activate Transporte / Visados.
 */
export function reelMatchesTopic(reel: TopicCatalogEntry, topic: TopicId): boolean {
  if (reelHasCuratedFields(reel)) {
    if (topic === 'bangkok') {
      return listHasAlias(reel.places, ['bangkok']) || listHasAlias(reel.topics, ['bangkok']);
    }
    if (topic === 'destinos') {
      return listHasAlias(reel.places, DESTINO_PLACE_ALIASES) || listHasAlias(reel.topics, DESTINO_PLACE_ALIASES);
    }
    const aliases = REEL_PILL_TOPIC_ALIASES[topic];
    return listHasAlias(reel.topics, aliases);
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
