/**
 * Multi-destination Thailand routes + day content (guides-grounded).
 * Always ends with ~24h buffer at the return departure city.
 */
import { daysFromDuration } from './constants.ts';
import type {
  DayBlock,
  GuideLink,
  ItineraryDay,
  RouteStop,
  ThailandInterest,
  TripAnswers,
} from './types.ts';

export const RETURN_BUFFER_NIGHTS = 1;

type CityId =
  | 'Bangkok'
  | 'Ayutthaya'
  | 'Chiang Mai'
  | 'Pai'
  | 'Chiang Rai'
  | 'Phuket'
  | 'Krabi'
  | 'Koh Lanta'
  | 'Khao Sok';

interface DayTemplate {
  city: CityId;
  title: string;
  tags: ThailandInterest[];
  morning: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips?: string[];
  transport?: string;
  guideLinks?: GuideLink[];
  isArrival?: boolean;
  isBuffer?: boolean;
}

const TEMPLATES: DayTemplate[] = [
  {
    city: 'Bangkok',
    title: 'Llegada y primera noche en Bangkok',
    tags: ['bangkok', 'street-food'],
    isArrival: true,
    morning: {
      title: 'Llegada y check-in',
      activities: [
        'Traslado desde BKK/DMK al barrio elegido.',
        'Ducha y café con aire antes de salir.',
      ],
      tip: 'Evita tuk-tuks del aeropuerto; Airport Rail Link + BTS o Grab.',
      mapsQuery: 'Suvarnabhumi Airport Bangkok',
    },
    afternoon: {
      title: 'Primer paseo suave',
      activities: ['Paseo corto por el barrio o masaje de pies si llegas temprano.'],
    },
    evening: {
      title: 'Cena en Chinatown',
      activities: ['Yaowarat: street food y vuelta sin trayectos largos.'],
      mapsQuery: 'Yaowarat Road Bangkok',
    },
    tips: ['Rellena la TDAC gratis hasta 3 días antes.'],
    guideLinks: [
      { title: 'Aeropuerto al centro', url: '/guias/tailandia/aeropuerto-bangkok-al-centro/' },
      { title: 'Chinatown', url: '/guias/tailandia/chinatown-bangkok-yaowarat/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Templos: Gran Palacio, Wat Pho y Wat Arun',
    tags: ['bangkok', 'templos'],
    morning: {
      title: 'Gran Palacio',
      activities: ['Entra ~8:30. Hombros y rodillas cubiertos.'],
      tip: 'Ignora el timo de «está cerrado hoy».',
      mapsQuery: 'Grand Palace Bangkok',
    },
    afternoon: {
      title: 'Wat Pho y Wat Arun',
      activities: ['Wat Pho + ferry a Wat Arun desde Tha Tien.'],
      mapsQuery: 'Wat Pho Bangkok',
    },
    evening: {
      title: 'Atardecer en el río',
      activities: ['Café con vistas o vuelta temprana a tu barrio.'],
    },
    guideLinks: [
      { title: 'Bangkok en un día', url: '/guias/tailandia/bangkok-en-un-dia-itinerario/' },
      { title: 'Wat Pho', url: '/guias/tailandia/wat-pho-buda-reclinado-bangkok/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Mercados, barrios y rooftop',
    tags: ['bangkok', 'street-food', 'rooftops', 'compras'],
    morning: {
      title: 'Mercado o barrio',
      activities: ['Chatuchak (finde) o Talat Noi + Song Wat (entre semana).'],
      mapsQuery: 'Chatuchak Weekend Market Bangkok',
    },
    afternoon: {
      title: 'Parque y masaje',
      activities: ['Lumphini/Benjakitti + masaje 60–90 min.'],
    },
    evening: {
      title: 'Rooftop o skywalk',
      activities: ['Mahanakhon o rooftop en Silom/Sathorn.'],
      mapsQuery: 'King Power Mahanakhon Bangkok',
    },
    guideLinks: [
      { title: 'Mahanakhon', url: '/guias/tailandia/king-power-mahanakhon-skywalk/' },
    ],
  },
  {
    city: 'Bangkok',
    title: 'Última noche en Bangkok y margen antes del vuelo',
    tags: ['bangkok', 'compras'],
    isBuffer: true,
    morning: {
      title: 'Mañana calmada',
      activities: [
        'Compras ligeras, masaje o café. Sin planes que dependan de un traslado largo.',
      ],
      mapsQuery: 'Siam Square Bangkok',
    },
    afternoon: {
      title: 'Buffer y maleta',
      activities: ['Empaqueta con calma. Calcula 2–3 h hasta BKK o 1,5–2 h hasta DMK.'],
    },
    evening: {
      title: 'Cena de despedida o vuelo',
      activities: ['Si vuelas de noche: cena temprana cerca del hotel o del aeropuerto.'],
    },
    tips: [
      'Colchón de ~24 h en Bangkok antes del vuelo internacional: evita llegar justo tras un ferry o vuelo interno.',
    ],
  },
  {
    city: 'Chiang Mai',
    title: 'Llegada a Chiang Mai y casco antiguo',
    tags: ['norte', 'templos'],
    isArrival: true,
    morning: {
      title: 'Traslado',
      activities: ['Vuelo ~1 h o tren nocturno; check-in cerca del casco o Nimman.'],
      mapsQuery: 'Chiang Mai Old City',
    },
    afternoon: {
      title: 'Templos del casco',
      activities: ['Wat Chedi Luang y Wat Phra Singh.'],
    },
    evening: {
      title: 'Mercado nocturno',
      activities: ['Sunday Walking Street si coincide; si no, Night Bazaar + khao soi.'],
    },
    guideLinks: [
      { title: 'Cómo ir a Chiang Mai', url: '/guias/tailandia/bangkok-a-chiang-mai-como-ir/' },
      { title: 'Chiang Mai en 3 días', url: '/guias/tailandia/chiang-mai-en-3-dias-itinerario/' },
    ],
  },
  {
    city: 'Chiang Mai',
    title: 'Doi Suthep y ritmo local',
    tags: ['norte', 'templos', 'street-food'],
    morning: {
      title: 'Doi Suthep',
      activities: ['Sube temprano (songthaew o Grab).'],
      mapsQuery: 'Doi Suthep Chiang Mai',
    },
    afternoon: {
      title: 'Nimman',
      activities: ['Cafés, tiendas y masaje en Nimman.'],
    },
    evening: {
      title: 'Cena norteña',
      activities: ['Khao soi u otra especialidad local.'],
    },
  },
  {
    city: 'Pai',
    title: 'Curvas a Pai y atardecer en el cañón',
    tags: ['norte'],
    isArrival: true,
    morning: {
      title: 'Chiang Mai → Pai',
      activities: ['Minivan ~3 h (762 curvas). Pastilla para el mareo si la necesitas.'],
      mapsQuery: 'Pai Thailand',
    },
    afternoon: {
      title: 'Paseo por Pai',
      activities: ['Puente de bambú, río y cafés.'],
    },
    evening: {
      title: 'Pai Canyon',
      activities: ['Atardecer en el cañón; calzado con agarre.'],
      mapsQuery: 'Pai Canyon',
    },
    guideLinks: [
      { title: 'Guía de Pai', url: '/guias/tailandia/guia-pai-tailandia/' },
    ],
  },
  {
    city: 'Chiang Rai',
    title: 'Templo Blanco y alrededores',
    tags: ['norte', 'templos'],
    morning: {
      title: 'Wat Rong Khun',
      activities: ['Templo Blanco a primera hora.'],
      mapsQuery: 'Wat Rong Khun White Temple',
    },
    afternoon: {
      title: 'Templo Azul / Huay Pla Kang',
      activities: ['Circuito de templos modernos.'],
    },
    evening: {
      title: 'Noche en Chiang Rai',
      activities: ['Night bazaar con ritmo más calmado.'],
    },
    guideLinks: [
      { title: 'Templo Blanco', url: '/guias/tailandia/templo-blanco-chiang-rai-wat-rong-khun/' },
    ],
  },
  {
    city: 'Phuket',
    title: 'Llegada a Phuket y Old Town',
    tags: ['playas'],
    isArrival: true,
    morning: {
      title: 'Vuelo a Phuket',
      activities: ['~1 h desde Bangkok; evita Patong si buscas calma.'],
      mapsQuery: 'Phuket Airport',
    },
    afternoon: {
      title: 'Phuket Old Town',
      activities: ['Casas sino-portuguesas y cafés.'],
    },
    evening: {
      title: 'Cena con brisa',
      activities: ['Mariscos o cocina sureña fuera de la zona más saturada.'],
    },
    guideLinks: [
      { title: 'Phuket en 3 días', url: '/guias/tailandia/guia-phuket-3-dias/' },
    ],
  },
  {
    city: 'Phuket',
    title: 'Playas del sur y Promthep',
    tags: ['playas', 'templos'],
    morning: {
      title: 'Gran Buda',
      activities: ['Gran Buda y Wat Chalong por la mañana.'],
      mapsQuery: 'Big Buddha Phuket',
    },
    afternoon: {
      title: 'Nai Harn / Kata',
      activities: ['Baño y sombra; UV fuerte al mediodía.'],
    },
    evening: {
      title: 'Promthep',
      activities: ['Atardecer en el cabo; llega 45 min antes.'],
      mapsQuery: 'Promthep Cape Phuket',
    },
  },
  {
    city: 'Krabi',
    title: 'Krabi / Railay entre acantilados',
    tags: ['playas'],
    isArrival: true,
    morning: {
      title: 'Traslado a Krabi',
      activities: ['Ferry o furgoneta; longtail si te alojas en Railay.'],
      mapsQuery: 'Railay Beach Krabi',
    },
    afternoon: {
      title: 'Primera playa',
      activities: ['Railay West o Ao Nang para soltar el viaje.'],
    },
    evening: {
      title: 'Atardecer en caliza',
      activities: ['Paseo a Phra Nang si estás en Railay.'],
    },
  },
  {
    city: 'Krabi',
    title: 'Tour de islas desde Ao Nang',
    tags: ['playas'],
    morning: {
      title: '4 islas u Hong',
      activities: ['Pregunta si la tasa del parque va incluida.'],
      mapsQuery: 'Four Islands Tour Krabi',
    },
    afternoon: {
      title: 'Snorkel',
      activities: ['Hidrátate; crema reef-safe.'],
    },
    evening: {
      title: 'Vuelta a tierra',
      activities: ['Masaje de pies en Ao Nang y cena.'],
    },
  },
  {
    city: 'Koh Lanta',
    title: 'Llegada a Koh Lanta',
    tags: ['playas'],
    isArrival: true,
    morning: {
      title: 'Ferry a Lanta',
      activities: ['Check-in en la costa oeste.'],
      mapsQuery: 'Koh Lanta Thailand',
    },
    afternoon: {
      title: 'Long Beach',
      activities: ['Ritmo lento, menos ruido que Phuket.'],
    },
    evening: {
      title: 'Atardecer playero',
      activities: ['Cena en la playa.'],
    },
    guideLinks: [
      { title: 'Guía Koh Lanta', url: '/guias/tailandia/guia-koh-lanta/' },
    ],
  },
  {
    city: 'Ayutthaya',
    title: 'Excursión a Ayutthaya',
    tags: ['templos', 'bangkok'],
    morning: {
      title: 'Salida temprano',
      activities: ['Tren o minivan; bici/tuk-tuk en el parque histórico.'],
      mapsQuery: 'Ayutthaya Historical Park',
    },
    afternoon: {
      title: 'Templos',
      activities: ['Wat Mahathat, Wat Phra Si Sanphet, Wat Chaiwatthanaram.'],
    },
    evening: {
      title: 'Vuelta a Bangkok',
      activities: ['Tren de regreso; cena ligera.'],
    },
    guideLinks: [
      { title: 'Ayutthaya desde Bangkok', url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/' },
    ],
  },
];

const KNOWN_RETURN: Array<{ match: RegExp; city: CityId }> = [
  { match: /\bbangkok\b|\bbkk\b|\bdmk\b/i, city: 'Bangkok' },
  { match: /\bphuket\b|\bhkt\b/i, city: 'Phuket' },
  { match: /\bchiang\s*mai\b|\bcnx\b/i, city: 'Chiang Mai' },
  { match: /\bchiang\s*rai\b/i, city: 'Chiang Rai' },
  { match: /\bkrabi\b|\bkbv\b/i, city: 'Krabi' },
  { match: /\blanta\b/i, city: 'Koh Lanta' },
];

export function resolveReturnCity(answers: TripAnswers): string {
  if (answers.returnFrom !== 'other') return 'Bangkok';
  const raw = answers.returnCity.trim();
  if (!raw) return 'Bangkok';
  for (const row of KNOWN_RETURN) {
    if (row.match.test(raw)) return row.city;
  }
  return raw.replace(/\s+/g, ' ').slice(0, 60);
}

function distribute(totalDays: number, weights: Array<[string, number]>): RouteStop[] {
  const filtered = weights.filter(([, n]) => n > 0);
  if (!filtered.length) return [{ city: 'Bangkok', nights: Math.max(1, totalDays) }];
  let sum = filtered.reduce((a, [, n]) => a + n, 0);
  const scaled = filtered.map(([city, n]) => ({
    city,
    nights: Math.max(1, Math.round((n / sum) * totalDays)),
  }));
  sum = scaled.reduce((a, s) => a + s.nights, 0);
  let diff = totalDays - sum;
  let i = 0;
  while (diff !== 0 && scaled.length && i < 100) {
    const idx = i % scaled.length;
    if (diff > 0) {
      scaled[idx].nights += 1;
      diff -= 1;
    } else if (scaled[idx].nights > 1) {
      scaled[idx].nights -= 1;
      diff += 1;
    }
    i += 1;
  }
  return scaled;
}

function coreWeights(answers: TripAnswers, days: number): Array<[string, number]> {
  const wants = new Set(answers.interests);
  const north = wants.has('norte');
  const beaches = wants.has('playas');

  if (north && beaches && days >= 14) {
    return [
      ['Bangkok', 3],
      ['Chiang Mai', 3],
      ['Pai', 2],
      ['Chiang Rai', 2],
      ['Phuket', 2],
      ['Krabi', Math.max(2, days - 12)],
    ];
  }
  if (north && !beaches) {
    if (days <= 7) return [['Bangkok', 2], ['Chiang Mai', Math.max(3, days - 2)]];
    if (days <= 10) {
      return [['Bangkok', 2], ['Chiang Mai', 4], ['Chiang Rai', Math.max(2, days - 6)]];
    }
    return [
      ['Bangkok', 2],
      ['Chiang Mai', 4],
      ['Pai', 3],
      ['Chiang Rai', Math.max(2, days - 9)],
    ];
  }
  if (beaches && !north) {
    if (days <= 7) return [['Bangkok', 2], ['Krabi', Math.max(3, days - 2)]];
    if (days <= 10) {
      return [['Bangkok', 3], ['Phuket', 3], ['Krabi', Math.max(3, days - 6)]];
    }
    if (days <= 14) {
      return [
        ['Bangkok', 3],
        ['Phuket', 3],
        ['Krabi', 3],
        ['Koh Lanta', Math.max(2, days - 9)],
      ];
    }
    return [
      ['Bangkok', 3],
      ['Phuket', 3],
      ['Khao Sok', 2],
      ['Krabi', 3],
      ['Koh Lanta', Math.max(2, days - 11)],
    ];
  }
  if (days <= 7) {
    return [['Bangkok', 3], ['Chiang Mai', Math.max(2, days - 3)]];
  }
  if (days <= 10) {
    return [['Bangkok', 4], ['Chiang Mai', 3], ['Krabi', Math.max(2, days - 7)]];
  }
  return [
    ['Bangkok', 4],
    ['Chiang Mai', 3],
    ['Phuket', 3],
    ['Krabi', Math.max(2, days - 10)],
  ];
}

export function applyReturnBuffer(
  route: RouteStop[],
  answers: TripAnswers,
): RouteStop[] {
  const returnCity = resolveReturnCity(answers);
  const working = route.map((s) => ({ ...s, isReturnBuffer: false })).filter((s) => s.nights > 0);
  if (!working.length) {
    return [{ city: returnCity, nights: RETURN_BUFFER_NIGHTS, isReturnBuffer: true }];
  }

  const last = working[working.length - 1];
  if (last.city.toLowerCase() === returnCity.toLowerCase()) {
    if (last.nights > RETURN_BUFFER_NIGHTS && working.length > 1) {
      working[working.length - 1] = {
        ...last,
        nights: last.nights - RETURN_BUFFER_NIGHTS,
        isReturnBuffer: false,
      };
      working.push({
        city: returnCity,
        nights: RETURN_BUFFER_NIGHTS,
        isReturnBuffer: true,
      });
    } else {
      working[working.length - 1] = {
        ...last,
        nights: Math.max(RETURN_BUFFER_NIGHTS, last.nights),
        isReturnBuffer: true,
      };
    }
    return working;
  }

  let need = RETURN_BUFFER_NIGHTS;
  for (let i = working.length - 1; i >= 0 && need > 0; i--) {
    const canTake = Math.max(0, working[i].nights - 1);
    const take = Math.min(canTake, need);
    if (take > 0) {
      working[i] = { ...working[i], nights: working[i].nights - take };
      need -= take;
    }
  }
  const cleaned = working.filter((s) => s.nights > 0);
  cleaned.push({
    city: returnCity,
    nights: RETURN_BUFFER_NIGHTS,
    isReturnBuffer: true,
  });
  return cleaned;
}

function annotate(route: RouteStop[], answers: TripAnswers): RouteStop[] {
  return route.map((stop, index) => ({
    ...stop,
    highlight: stop.isReturnBuffer
      ? answers.returnFrom === 'bangkok' || /^bangkok$/i.test(stop.city)
        ? 'Margen de ~24 h antes del vuelo: última noche en Bangkok + mañana calmada.'
        : `Margen de ~24 h en ${stop.city} antes de tu vuelo de vuelta.`
      : index === 0
        ? 'Arranque del viaje.'
        : `Parada ${index + 1} según tus intereses.`,
  }));
}

export function buildThailandRoute(answers: TripAnswers): RouteStop[] {
  const days = daysFromDuration('thailand', answers.duration);
  // Distribute the full trip length, then carve/flag the final ~24h buffer
  // so total nights always match the selected duration.
  const explored = distribute(days, coreWeights(answers, days));
  return annotate(applyReturnBuffer(explored, answers), answers);
}

export function thailandBufferNote(answers: TripAnswers, route: RouteStop[]): string {
  const buffer = [...route].reverse().find((s) => s.isReturnBuffer) ?? route[route.length - 1];
  const city = buffer?.city ?? resolveReturnCity(answers);
  if (answers.returnFrom === 'bangkok' || /^bangkok$/i.test(city)) {
    return 'Incluimos al menos 24 h finales en Bangkok antes del vuelo (BKK/DMK): última noche en la capital y un día calmado para compras, masaje o imprevistos.';
  }
  return `Incluimos al menos 24 h finales en ${city} antes de tu vuelo de vuelta.`;
}

function pickCityTemplates(city: string, count: number, interests: TripAnswers['interests'], preferBuffer: boolean): DayTemplate[] {
  const pool = TEMPLATES.filter((t) => t.city.toLowerCase() === city.toLowerCase());
  const genericPool = pool.length ? pool : TEMPLATES.filter((t) => t.city === 'Bangkok');
  const scored = [...genericPool].sort((a, b) => {
    const sa = a.tags.filter((t) => interests.includes(t)).length;
    const sb = b.tags.filter((t) => interests.includes(t)).length;
    return sb - sa;
  });
  const arrival = scored.find((t) => t.isArrival);
  const buffer = scored.find((t) => t.isBuffer);
  const rest = scored.filter((t) => !t.isArrival && !t.isBuffer);
  const ordered = preferBuffer && buffer
    ? [buffer, ...rest]
    : arrival
      ? [arrival, ...rest, ...(buffer ? [buffer] : [])]
      : [...rest, ...(buffer ? [buffer] : [])];
  const out: DayTemplate[] = [];
  for (let i = 0; i < count; i++) out.push(ordered[i % ordered.length]);
  return out;
}

export function buildThailandDays(answers: TripAnswers): ItineraryDay[] {
  const route = buildThailandRoute(answers);
  const tips: string[] = [];
  if (answers.pace === 'relajado') tips.push('Ritmo suave: no encadenes dos traslados largos el mismo día.');
  if (answers.pace === 'a-tope') tips.push('Ritmo alto: prioriza 2–3 anclas y transporte eficiente.');
  const days: ItineraryDay[] = [];
  let n = 1;
  let first = true;
  for (const stop of route) {
    const templates = pickCityTemplates(
      stop.city,
      stop.nights,
      answers.interests,
      Boolean(stop.isReturnBuffer),
    );
    for (let i = 0; i < stop.nights; i++) {
      const t = templates[i];
      const title =
        stop.isReturnBuffer && i === stop.nights - 1
          ? `Última noche en ${stop.city} y margen antes del vuelo`
          : t.title;
      days.push({
        day: n,
        title,
        zones: [stop.city],
        city: stop.city,
        morning: t.morning,
        afternoon: t.afternoon,
        evening: t.evening,
        tips: [
          ...(t.tips ?? []),
          ...tips.slice(0, 1),
          ...(stop.isReturnBuffer
            ? [`Vuelo de vuelta desde ${resolveReturnCity(answers)}.`]
            : []),
        ],
        transport: t.transport,
        guideLinks: t.guideLinks,
      });
      n += 1;
    }
    first = false;
  }
  void first;
  const target = daysFromDuration('thailand', answers.duration);
  return days.slice(0, target).map((d, i) => ({ ...d, day: i + 1 }));
}

export function formatThailandRouteStrip(route: RouteStop[]): string {
  return route
    .map((r) => {
      const nights = `${r.nights} ${r.nights === 1 ? 'noche' : 'noches'}`;
      return r.isReturnBuffer ? `${r.city} (${nights} · vuelta)` : `${r.city} (${nights})`;
    })
    .join(' → ');
}
