/** GetYourGuide activities from Victor's affiliate links (partner DFRNJSB). */

export interface GygActivity {
  id: string;
  title: string;
  url: string;
  provider: 'getyourguide';
  discount?: string;
  code?: string;
  topics: string[];
}

export const GYG_PARTNER_ID = 'DFRNJSB';
export const GYG_DISCOUNT_CODE = 'VICTORXVILLA5';

/** Destinations / activities curated from published guides. */
export const GYG_ACTIVITIES: GygActivity[] = [
  {
    id: "gyg-1",
    title: "Tours y actividades en Pai",
    url: "https://www.getyourguide.com/pai-l97258/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["pai","tours","northern","thailand","canyon","sunset","tour","aguas","termales","sai","ngam","tailandia","norte","semanas"],
  },
  {
    id: "gyg-2",
    title: "Visita guiada al Gran Palacio, Wat Pho y Wat Arun",
    url: "https://www.getyourguide.com/bangkok-l169/bangkok-grand-palace-wat-pho-and-wat-arun-guided-tour-t840436/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","grand","palace","wat","pho","arun","tour","dia","itinerario","templo","amanecer","buda","reclinado"],
  },
  {
    id: "gyg-3",
    title: "Entradas y tours del Gran Palacio",
    url: "https://www.getyourguide.com/grand-palace-bangkok-l3803/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","grand","palace","wat","pho","arun","tour","dia","itinerario"],
  },
  {
    id: "gyg-4",
    title: "Entradas al Mahanakhon SkyWalk",
    url: "https://www.getyourguide.com/king-power-mahanakhon-l97018/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","grand","palace","wat","pho","arun","tour","mahanakhon","skywalk","ticket","dia","itinerario","king","power"],
  },
  {
    id: "gyg-5",
    title: "Tours al lago Cheow Lan y Khao Sok",
    url: "https://www.getyourguide.com/khao-sok-national-park-l2674/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["cheow","lan","lake","tour","khao","sok","tours","bungalos","flotantes","lago"],
  },
  {
    id: "gyg-6",
    title: "Excursiones de un día a Chiang Rai",
    url: "https://www.getyourguide.com/chiang-rai-l913/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","rai","day","trip","from","mai","tours","northern","thailand","temples","tour","white","temple","dias"],
  },
  {
    id: "gyg-7",
    title: "Tours y actividades en Chiang Mai",
    url: "https://www.getyourguide.com/chiang-mai-l271/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","mai","cooking","class","thailand","tours","old","city","northern","dias","itinerario","bangkok","khao","soi"],
  },
  {
    id: "gyg-8",
    title: "Excursión a Doi Suthep y Wat Pha Lat a pie",
    url: "https://www.getyourguide.com/chiang-mai-l271/chiang-mai-doi-suthep-temple-wat-pha-lat-hike-t797810/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","mai","cooking","class","dias","itinerario"],
  },
  {
    id: "gyg-9",
    title: "Tours en el casco antiguo de Chiang Mai",
    url: "https://www.getyourguide.com/old-city-chiang-mai-l226265/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","mai","cooking","class","old","city","tours","dias","itinerario","mercado","nocturno","domingo"],
  },
  {
    id: "gyg-10",
    title: "Actividades en Bangkok",
    url: "https://www.getyourguide.com/bangkok-l169/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["thailand","tours","bangkok","photo","tour","krabi","island","temples","chiang","mai","primer","viaje","lugares","fotogenicos"],
  },
  {
    id: "gyg-11",
    title: "Tours al Templo Blanco",
    url: "https://www.getyourguide.com/wat-rong-khun-l88928/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","rai","day","trip","from","mai","tours","white","temple","tour","dias","templo","blanco","wat"],
  },
  {
    id: "gyg-12",
    title: "Tour gastronómico nocturno por Chinatown",
    url: "https://www.getyourguide.com/bangkok-l169/bangkok-chinatown-night-food-tour-t13339/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","chinatown","food","tour","yaowarat","talat","noi"],
  },
  {
    id: "gyg-13",
    title: "Tour de comida callejera en Chinatown con puesto Michelin",
    url: "https://www.getyourguide.com/bangkok-l169/bangkok-chinatown-food-tour-with-michelin-food-stall-t840665/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","chinatown","food","tour","walking","yaowarat","song","wat","road"],
  },
  {
    id: "gyg-14",
    title: "Excursiones a Doi Inthanon",
    url: "https://www.getyourguide.com/doi-inthanon-national-park-l88850/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["doi","inthanon","tour","chiang","mai","tours"],
  },
  {
    id: "gyg-15",
    title: "Tour ecológico a Doi Inthanon",
    url: "https://www.getyourguide.com/chiang-mai-l271/chiang-mai-doi-inthanon-national-park-eco-friendly-tour-t318498/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["doi","inthanon","tour","chiang","mai"],
  },
  {
    id: "gyg-16",
    title: "Sendero Kew Mae Pan",
    url: "https://www.getyourguide.com/kew-mae-pan-nature-trail-l198193/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["doi","inthanon","tour","chiang","mai"],
  },
  {
    id: "gyg-17",
    title: "Excursiones y tours en Ayutthaya",
    url: "https://www.getyourguide.com/ayutthaya-l2399/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["ayutthaya","day","trip","from","bangkok","excursion"],
  },
  {
    id: "gyg-18",
    title: "Excursión guiada a los templos de Ayutthaya con comida",
    url: "https://www.getyourguide.com/bangkok-l169/from-bangkok-ayutthaya-temples-guided-tour-with-lunch-t383879/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["ayutthaya","day","trip","from","bangkok","excursion"],
  },
  {
    id: "gyg-19",
    title: "Tour de 4 islas desde Koh Lanta",
    url: "https://www.getyourguide.com/ko-lanta-l32301/koh-lanta-4-islands-tour-shared-or-private-longtail-boat-t466582/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["koh","lanta","island","hopping","tours","excursiones","islas"],
  },
  {
    id: "gyg-20",
    title: "Actividades en Koh Lanta",
    url: "https://www.getyourguide.com/ko-lanta-l32301/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["koh","lanta","island","hopping","tours","excursiones","islas"],
  },
  {
    id: "gyg-21",
    title: "Parque Nacional de Mu Ko Lanta",
    url: "https://www.getyourguide.com/mu-ko-lanta-national-park-l168934/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["koh","lanta","island","hopping","excursiones","islas"],
  },
  {
    id: "gyg-22",
    title: "Excursiones a las islas Phi Phi",
    url: "https://www.getyourguide.com/phi-phi-islands-l9477/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["koh","lanta","island","hopping","phuket","tours","thailand","photo","excursiones","islas","dias","lugares","fotogenicos","tailandia"],
  },
  {
    id: "gyg-23",
    title: "Excursiones a los mercados flotante y del tren",
    url: "https://www.getyourguide.com/samut-songkhram-l90831/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["bangkok","tours","photo","tour","chatuchak","weekend","market","primer","viaje","lugares","fotogenicos","mercado"],
  },
  {
    id: "gyg-24",
    title: "Tours al templo de Doi Suthep",
    url: "https://www.getyourguide.com/wat-phra-that-doi-suthep-l88793/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chiang","mai","tours"],
  },
  {
    id: "gyg-25",
    title: "Excursiones de un día a Khao Sok",
    url: "https://www.getyourguide.com/khao-sok-national-park-l2674/day-trips-tc172/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["khao","sok","tours"],
  },
  {
    id: "gyg-26",
    title: "Tours y actividades en Phuket",
    url: "https://www.getyourguide.com/phuket-l32123/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["phuket","tours","krabi","island","dias","tailandia","bangkok"],
  },
  {
    id: "gyg-27",
    title: "Actividades en Tailandia",
    url: "https://www.getyourguide.com/thailand-l169040/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["thailand","photo","tours","lugares","fotogenicos","tailandia","semanas","itinerario","enero"],
  },
  {
    id: "gyg-28",
    title: "Tours por Wat Arun y Bangkok",
    url: "https://www.getyourguide.com/bangkok-l169/bangkok-longtail-boat-canal-tour-to-wat-arun-t432685/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["thailand","photo","tours","wat","arun","bangkok","tour","lugares","fotogenicos","tailandia","templo","amanecer"],
  },
  {
    id: "gyg-29",
    title: "Actividades y tours en el mercado de Chatuchak",
    url: "https://www.getyourguide.com/chatuchak-weekend-market-l92294/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["chatuchak","weekend","market","mercado","bangkok"],
  },
  {
    id: "gyg-30",
    title: "Excursiones en Krabi",
    url: "https://www.getyourguide.com/krabi-l2174/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["krabi","island","tours","thailand","tailandia","dias","bangkok","phuket","semanas","itinerario"],
  },
  {
    id: "gyg-31",
    title: "Excursión a Phi Phi Leh desde Krabi",
    url: "https://www.getyourguide.com/krabi-l2174/day-trips-tc360/ko-phi-phi-le-tl89237/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["krabi","island","tours","tailandia","dias","bangkok","phuket"],
  },
  {
    id: "gyg-32",
    title: "Tours y entradas para Wat Pho",
    url: "https://www.getyourguide.com/wat-pho-l3802/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-chat",
    provider: 'getyourguide' as const,
    discount: '5 % de descuento',
    code: 'VICTORXVILLA5',
    topics: ["wat","pho","bangkok","buda","reclinado"],
  },
];

const STOPWORDS = new Set([
  'para',
  'por',
  'con',
  'una',
  'uno',
  'las',
  'los',
  'del',
  'que',
  'the',
  'and',
  'tour',
  'tours',
  'quiero',
  'busca',
  'buscar',
  'recomienda',
  'recomendacion',
  'actividad',
  'actividades',
]);

const INTENT_GROUPS: Array<{ keys: string[]; boost: string[] }> = [
  {
    keys: ['comida', 'gastro', 'gastronomico', 'food', 'street', 'callejera', 'michelin', 'comer'],
    boost: ['comida', 'gastro', 'gastronomico', 'food', 'street', 'chinatown', 'yaowarat', 'mercado', 'callejera', 'michelin'],
  },
  {
    keys: ['templo', 'templos', 'wat', 'palace', 'palacio', 'buddha', 'buda'],
    boost: ['templo', 'wat', 'palace', 'palacio', 'pho', 'arun', 'buda'],
  },
  {
    keys: ['mercado', 'market', 'chatuchak', 'flotante'],
    boost: ['mercado', 'market', 'chatuchak', 'flotante', 'tren'],
  },
];

const DESTINATIONS = [
  'bangkok',
  'chinatown',
  'ayutthaya',
  'chiang',
  'mai',
  'rai',
  'phuket',
  'krabi',
  'pai',
  'lanta',
  'sok',
  'mahanakhon',
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

function tokenize(query: string): string[] {
  return normalize(query)
    .split(/[^a-z0-9áéíóúñü]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

/**
 * Rank GetYourGuide offers tightly to the query.
 * Prefers 2–3 strong matches over a long list of weak/generic ones.
 */
export function searchGygActivities(query: string, limit = 3): GygActivity[] {
  const capped = Math.min(Math.max(limit, 1), 3);
  const tokens = tokenize(query);

  if (tokens.length === 0) {
    return GYG_ACTIVITIES.filter((a) =>
      normalize(a.title).includes('bangkok') && /tour|actividades|visita|entradas/i.test(a.title),
    ).slice(0, capped);
  }

  const activeIntents = INTENT_GROUPS.filter((g) =>
    g.keys.some((k) => tokens.some((t) => t.includes(normalize(k)) || normalize(k).includes(t))),
  );
  const askedDestinations = DESTINATIONS.filter((d) => tokens.includes(d));

  const scored = GYG_ACTIVITIES.map((activity) => {
    const hay = normalize(`${activity.title} ${activity.topics.join(' ')}`);
    let score = 0;

    for (const token of tokens) {
      if (hay.includes(token)) score += 2;
      if (normalize(activity.title).includes(token)) score += 2;
    }

    for (const intent of activeIntents) {
      const hits = intent.boost.filter((b) => hay.includes(normalize(b))).length;
      if (hits === 0) score -= 8; // hard penalty: wrong category
      else score += hits * 3;
    }

    if (askedDestinations.length > 0) {
      const destHits = askedDestinations.filter((d) => hay.includes(d)).length;
      if (destHits === 0) score -= 10;
      else score += destHits * 4;
      // Disambiguate Chiang Mai vs Chiang Rai when the query is specific.
      if (askedDestinations.includes('mai') && !hay.includes('mai')) score -= 12;
      if (askedDestinations.includes('rai') && !hay.includes('rai')) score -= 12;
    }

    // Soft-penalize ultra-generic destination dumps when the query is specific.
    if (
      (activeIntents.length > 0 || askedDestinations.length > 0) &&
      /^(tours y actividades|actividades en)\b/i.test(activity.title)
    ) {
      score -= 4;
    }

    return { activity, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];

  const top = scored[0].score;
  // Keep only near-top matches so food tours don't drag in temples, etc.
  const relevant = scored.filter((x) => x.score >= Math.max(3, top - 4));
  return relevant.slice(0, capped).map((x) => x.activity);
}
