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
  { id: 'hoteles', label: 'Hoteles' },
] as const;

export type TopicId = (typeof TOPIC_PILLS)[number]['id'];

export function topicLabel(topic: TopicId): string {
  const pill = TOPIC_PILLS.find((p) => p.id === topic);
  return pill?.label ?? topic;
}

const CATEGORIA_BY_TOPIC: Partial<Record<TopicId, string[]>> = {
  transporte: ['transporte'],
  visados: ['visados y entrada'],
  itinerarios: ['itinerarios'],
  hoteles: ['barrios y vivienda'],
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
  hoteles: ['hotel', 'aloj', 'hostal', 'airbnb', 'donde alojarse', 'barrio', 'vivienda', 'hosped', 'resort'],
};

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

export function reelMatchesTopic(
  reel: { caption?: string; transcript?: string },
  topic: TopicId,
): boolean {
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