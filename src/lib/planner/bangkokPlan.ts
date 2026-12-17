/**
 * Bangkok day templates grounded in Explora Bangkok published guides.
 * Days are grouped by neighborhood to cut traffic time.
 */
import { daysFromDuration, labelForStay } from './constants.ts';
import type {
  BangkokInterest,
  DayBlock,
  GuideLink,
  ItineraryDay,
  RouteStop,
  StayArea,
  TripAnswers,
} from './types.ts';

export interface DayTemplate {
  id: string;
  title: string;
  zones: string[];
  tags: BangkokInterest[];
  morning: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips?: string[];
  transport?: string;
  guideLinks?: GuideLink[];
}

export const DAY_TEMPLATES: DayTemplate[] = [
  {
    id: 'arrival-chinatown',
    title: 'Llegada, check-in y primera noche en Chinatown',
    zones: ['Tu barrio', 'Chinatown / Yaowarat'],
    tags: ['street-food'],
    morning: {
      title: 'Del aeropuerto al hotel',
      activities: [
        'Suvarnabhumi: Airport Rail Link + BTS, o Grab/Bolt. Don Mueang: A1/A2 + BTS o Grab.',
        'Check-in, ducha y un café con aire antes de salir.',
      ],
      tip: 'Evita tuk-tuks fijados en la puerta del aeropuerto.',
      mapsQuery: 'Suvarnabhumi Airport Bangkok',
    },
    afternoon: {
      title: 'Paseo suave cerca del hotel',
      activities: [
        'Si llegas con energía: vuelta corta por el barrio y un masaje de pies (30–45 min).',
        'Si aterrizas tarde: quédate cerca y guarda fuerza para mañana.',
      ],
    },
    evening: {
      title: 'Cena en Yaowarat',
      activities: [
        'Street food en Chinatown: fideos, dumplings o sopa de puesto.',
        'Vuelta en MRT Hua Lamphong o Grab corto.',
      ],
      tip: 'Lleva efectivo: muchos puestos no aceptan tarjeta.',
      mapsQuery: 'Yaowarat Road Bangkok',
    },
    tips: [
      'Rellena la TDAC gratis hasta 3 días antes.',
      'Guía: aeropuerto → centro.',
    ],
    transport: 'Airport Rail Link + BTS, o Grab/Bolt.',
    guideLinks: [
      { title: 'Del aeropuerto al centro', url: '/guias/tailandia/aeropuerto-bangkok-al-centro/' },
      { title: 'Chinatown (Yaowarat)', url: '/guias/tailandia/chinatown-bangkok-yaowarat/' },
      { title: 'TDAC digital', url: '/guias/tailandia/tdac-tarjeta-llegada-digital-tailandia/' },
    ],
  },
  {
    id: 'old-town-temples',
    title: 'Casco Antiguo, Río Chao Phraya y templos',
    zones: ['Casco Antiguo', 'Río Chao Phraya', 'Wat Arun'],
    tags: ['templos'],
    morning: {
      title: 'Gran Palacio y Wat Phra Kaew',
      activities: [
        'Entra ~8:30 para esquivar colas y calor.',
        'Hombros y rodillas cubiertos; calzado fácil de quitar.',
      ],
      tip: 'Si alguien dice que «está cerrado hoy», ignóralo: es el timo clásico.',
      mapsQuery: 'Grand Palace Bangkok',
    },
    afternoon: {
      title: 'Wat Pho y ferry a Wat Arun',
      activities: [
        'Wat Pho y el Buda Reclinado (10 min andando desde el Palacio).',
        'Ferry Tha Tien → Wat Arun; sube a la primera terraza del prang.',
      ],
      mapsQuery: 'Wat Pho Bangkok',
    },
    evening: {
      title: 'Atardecer junto al río',
      activities: [
        'Vuelve al río o un café con vistas en Thonburi.',
        'Cena ligera cerca de tu hotel para no cruzar la ciudad otra vez.',
      ],
      mapsQuery: 'Wat Arun Bangkok',
    },
    tips: [
      'Usa el río: dos templos «cerca» en el mapa pueden ser 1 h en coche.',
      'Entradas de templos: efectivo.',
    ],
    transport: 'A pie + ferry del Chao Phraya (bandera naranja si circula).',
    guideLinks: [
      { title: 'Bangkok en un día', url: '/guias/tailandia/bangkok-en-un-dia-itinerario/' },
      { title: 'Wat Pho', url: '/guias/tailandia/wat-pho-buda-reclinado-bangkok/' },
      { title: 'Wat Arun', url: '/guias/tailandia/wat-arun-templo-amanecer-bangkok/' },
      { title: 'Transporte en Bangkok', url: '/guias/tailandia/moverse-por-bangkok-transporte/' },
    ],
  },
  {
    id: 'talat-noi-songwat',
    title: 'Talat Noi, Song Wat y cafés de barrio',
    zones: ['Talat Noi', 'Song Wat', 'Chinatown'],
    tags: ['cafes', 'street-food'],
    morning: {
      title: 'Talat Noi a primera hora',
      activities: [
        'Arte urbano, talleres y la Iglesia del Santo Rosario sin aglomeraciones.',
        'Café en una casa antigua del barrio.',
      ],
      mapsQuery: 'Talat Noi Bangkok',
    },
    afternoon: {
      title: 'Song Wat Road',
      activities: [
        'Almacenes centenarios, tiendas de diseño y cafés de especialidad.',
        'Pausa con aire acondicionado a mediodía.',
      ],
      mapsQuery: 'Song Wat Road Bangkok',
    },
    evening: {
      title: 'Cena de barrio',
      activities: [
        'Vuelve a Yaowarat o quédate en un local de Song Wat.',
        'Si quieres noche suave: paseo corto y Grab a casa.',
      ],
    },
    tips: ['Ideal si priorizas cafés y barrios locales sin saturar templos.'],
    transport: 'MRT Hua Lamphong + a pie, o Grab corto desde tu zona.',
    guideLinks: [
      { title: 'Talat Noi', url: '/guias/tailandia/talat-noi-bangkok/' },
      { title: 'Song Wat Road', url: '/guias/tailandia/song-wat-road-bangkok/' },
    ],
  },
  {
    id: 'markets-rooftop',
    title: 'Mercados, Silom y rooftop al atardecer',
    zones: ['Chatuchak o mercados', 'Silom / Sathorn', 'Mahanakhon'],
    tags: ['street-food', 'compras', 'rooftops'],
    morning: {
      title: 'Mercado (según día)',
      activities: [
        'Fin de semana: Chatuchak (llega pronto). Entre semana: mercados cubiertos o Pratunam.',
        'Café + sombra a media mañana.',
      ],
      mapsQuery: 'Chatuchak Weekend Market Bangkok',
    },
    afternoon: {
      title: 'Parque y ritmo suave',
      activities: [
        'Lumphini o Benjakitti para respirar verde.',
        'Masaje tailandés 60–90 min si el calor aprieta.',
      ],
      mapsQuery: 'Lumphini Park Bangkok',
    },
    evening: {
      title: 'Rooftop o skywalk',
      activities: [
        'Atardecer en King Power Mahanakhon (reserva franja) o rooftop en Silom/Sathorn.',
        'Cena en Silom después.',
      ],
      tip: 'Los rooftops son caros en bebidas; un skywalk a veces sale más claro.',
      mapsQuery: 'King Power Mahanakhon Bangkok',
    },
    tips: ['BTS/MRT + caminatas cortas: Bangkok se come el día en taxis mal elegidos.'],
    transport: 'BTS y MRT; último tramo a pie o Grab corto.',
    guideLinks: [
      { title: 'Chatuchak', url: '/guias/tailandia/mercado-chatuchak-bangkok/' },
      { title: 'Mahanakhon Skywalk', url: '/guias/tailandia/king-power-mahanakhon-skywalk/' },
      { title: 'Parques de Bangkok', url: '/guias/tailandia/parques-bangkok-lumphini-benchakitti/' },
    ],
  },
  {
    id: 'ari-local',
    title: 'Ari, cafés locales y noche tranquila',
    zones: ['Ari', 'Phaya Thai'],
    tags: ['cafes', 'masajes'],
    morning: {
      title: 'Mañana en Ari',
      activities: [
        'Brunch o café de especialidad en Ari (BTS Ari).',
        'Paseo por sois tranquilos y tiendas pequeñas.',
      ],
      mapsQuery: 'Ari Bangkok',
    },
    afternoon: {
      title: 'Wellness',
      activities: [
        'Masaje o spa (90 min) y siesta corta.',
        'Opcional: compras ligeras en Terminal 21 o Siam si te alojas hacia ese lado.',
      ],
    },
    evening: {
      title: 'Cena de barrio',
      activities: [
        'Restaurante local en Ari / Phaya Thai sin cruzar media ciudad.',
        'Noche temprana si mañana hay excursión o templos.',
      ],
    },
    tips: ['Ari encaja muy bien si viajas en pareja o quieres ritmo local.'],
    transport: 'BTS Ari; casi todo andando en el barrio.',
    guideLinks: [
      { title: 'Dónde alojarse (barrios)', url: '/guias/tailandia/donde-alojarse-en-bangkok-barrios/' },
    ],
  },
  {
    id: 'photos-swing',
    title: 'Columpio Gigante, fotos y night vibes',
    zones: ['Casco Antiguo', 'Giant Swing', 'Rooftops'],
    tags: ['templos', 'rooftops', 'compras'],
    morning: {
      title: 'Wat Suthat y el Columpio',
      activities: [
        'Fotos en el Giant Swing y visita a Wat Suthat (menos masificado).',
        'Paseo por Rattanakosin sin prisas.',
      ],
      mapsQuery: 'Giant Swing Bangkok',
    },
    afternoon: {
      title: 'Spots fotogénicos',
      activities: [
        'Elige 2–3 lugares de la guía de spots; no intentes hacerlos todos.',
        'Escapa del sol del mediodía en un café con aire.',
      ],
      mapsQuery: 'Song Wat Road Bangkok',
    },
    evening: {
      title: 'Rooftop o azotea',
      activities: [
        'Atardecer en azotea (gasto mínimo) o skywalk si aún no lo has hecho.',
        'Cena cerca de tu hotel.',
      ],
    },
    tips: ['Menos spots, más tiempo en cada uno.'],
    guideLinks: [
      { title: 'Lugares fotogénicos', url: '/guias/tailandia/lugares-fotogenicos-bangkok/' },
      { title: 'Wat Suthat y el Columpio', url: '/guias/tailandia/wat-suthat-columpio-gigante-bangkok/' },
    ],
  },
  {
    id: 'shopping-massage',
    title: 'Compras, Siam y masaje de cierre',
    zones: ['Siam / Pratunam', 'Wellness'],
    tags: ['compras', 'masajes'],
    morning: {
      title: 'Siam y alrededores',
      activities: [
        'Siam Paragon / Center One / MBK según presupuesto.',
        'Pratunam si buscas ropa a buen precio.',
      ],
      mapsQuery: 'Siam Square Bangkok',
    },
    afternoon: {
      title: 'Masaje largo',
      activities: [
        'Masaje 90–120 min para recuperar piernas.',
        'Café lento antes de la última noche.',
      ],
    },
    evening: {
      title: 'Última cena a tu estilo',
      activities: [
        'Vuelve a tu puesto favorito de street food o un rooftop de despedida.',
        'Empaqueta con calma si vuelas mañana.',
      ],
    },
    tips: ['Deja un día flexible si tienes 5+ días.'],
    transport: 'BTS Siam / Chit Lom; todo el eje peatonal.',
    guideLinks: [
      { title: 'Guía Bangkok primer viaje', url: '/guias/tailandia/guia-bangkok-primer-viaje/' },
    ],
  },
  {
    id: 'ayutthaya-daytrip',
    title: 'Excursión de un día a Ayutthaya',
    zones: ['Ayutthaya (día completo)', 'Vuelta a Bangkok'],
    tags: ['excursion', 'templos'],
    morning: {
      title: 'Salida temprano',
      activities: [
        'Tren o minivan desde Bangkok; llega a primera hora.',
        'Bici o tuk-tuk para el circuito de templos.',
      ],
      mapsQuery: 'Ayutthaya Historical Park',
    },
    afternoon: {
      title: 'Templos principales',
      activities: [
        'Wat Mahathat, Wat Phra Si Sanphet y Wat Chaiwatthanaram.',
        'Comida cerca del río antes de volver.',
      ],
      mapsQuery: 'Wat Mahathat Ayutthaya',
    },
    evening: {
      title: 'Regreso a Bangkok',
      activities: [
        'Tren de vuelta al atardecer.',
        'Cena ligera en tu barrio.',
      ],
    },
    tips: ['Un día basta si madrugas; no intentes ver «todos» los templos.'],
    transport: 'Tren o tour/minivan ida y vuelta.',
    guideLinks: [
      { title: 'Excursión a Ayutthaya', url: '/guias/tailandia/excursion-ayutthaya-desde-bangkok/' },
    ],
  },
];

export function templateScore(
  tags: BangkokInterest[],
  interests: TripAnswers['interests'],
): number {
  const bkk = interests.filter((i): i is BangkokInterest =>
    ['templos', 'street-food', 'cafes', 'rooftops', 'compras', 'masajes', 'excursion'].includes(
      i,
    ),
  );
  if (bkk.length === 0) return tags.includes('templos') ? 1 : 0;
  return tags.filter((t) => bkk.includes(t)).length;
}

export function materializeDay(
  template: DayTemplate,
  dayNumber: number,
  paceTips: string[],
  stayHint?: string,
): ItineraryDay {
  return {
    day: dayNumber,
    title: template.title,
    zones: template.zones,
    city: template.zones.join(' · '),
    morning: template.morning,
    afternoon: template.afternoon,
    evening: template.evening,
    tips: [...(template.tips ?? []), ...paceTips, ...(stayHint ? [stayHint] : [])].filter(
      Boolean,
    ),
    transport: template.transport,
    guideLinks: template.guideLinks,
  };
}

export function stayTransportHint(stay: StayArea): string {
  switch (stay) {
    case 'sukhumvit':
      return 'Desde Sukhumvit/Asok: BTS + MRT cubren casi todo; al casco antiguo combina BTS + barco o MRT.';
    case 'silom':
      return 'Desde Silom/Sathorn: BTS Sala Daeng / Chong Nonsi y MRT Silom; al río en 15–25 min.';
    case 'riverside':
      return 'Desde Riverside: prioriza el Chao Phraya Express Boat hacia templos y Chinatown.';
    case 'siam':
      return 'Desde Siam/Pratunam: BTS Siam es el hub; casi cualquier plan empieza aquí.';
    case 'old-town':
      return 'Desde Casco Antiguo/Khao San: muchos templos andando o en barco; Grab corto a BTS.';
    default:
      return 'Si aún no tienes hotel: Ari, Asok o cerca de BTS/MRT te ahorran trayectos el primer día.';
  }
}

export function pickBangkokTemplates(answers: TripAnswers): DayTemplate[] {
  const days = daysFromDuration('bangkok', answers.duration);
  const wants = new Set(answers.interests);
  const pool = DAY_TEMPLATES.filter((t) => {
    if (t.id === 'ayutthaya-daytrip') return wants.has('excursion') && days >= 3;
    return true;
  });

  const scored = [...pool].sort(
    (a, b) => templateScore(b.tags, answers.interests) - templateScore(a.tags, answers.interests),
  );

  const ordered: DayTemplate[] = [];
  const arrival = pool.find((t) => t.id === 'arrival-chinatown');
  const temples = pool.find((t) => t.id === 'old-town-temples');
  const excursion = pool.find((t) => t.id === 'ayutthaya-daytrip');

  if (arrival) ordered.push(arrival);
  if (temples && days >= 2) ordered.push(temples);

  const used = new Set(ordered.map((t) => t.id));
  for (const t of scored) {
    if (ordered.length >= days) break;
    if (used.has(t.id)) continue;
    if (t.id === 'ayutthaya-daytrip') continue;
    ordered.push(t);
    used.add(t.id);
  }

  if (excursion && days >= 3 && ordered.length >= 2 && !used.has(excursion.id)) {
    ordered.splice(Math.min(2, ordered.length), 0, excursion);
  }

  while (ordered.length < days) {
    const fallback =
      scored.find((t) => !ordered.includes(t) && t.id !== 'ayutthaya-daytrip') ||
      DAY_TEMPLATES.find((t) => t.id === 'shopping-massage')!;
    ordered.push(fallback);
  }

  return ordered.slice(0, days);
}

export function buildBangkokRoute(answers: TripAnswers): RouteStop[] {
  return pickBangkokTemplates(answers).map((t, i) => ({
    city: t.zones.join(' · '),
    nights: 1,
    day: i + 1,
    title: t.title,
    zones: t.zones,
    highlight:
      t.id === 'arrival-chinatown'
        ? `Arranque suave según tu zona (${labelForStay(answers.stayArea)}).`
        : t.id === 'old-town-temples'
          ? 'Templos agrupados en el río para no perder el día en tráfico.'
          : t.id === 'ayutthaya-daytrip'
            ? 'Excursión de 1 día (solo porque la pediste).'
            : 'Día agrupado por zonas para minimizar trayectos.',
  }));
}

export function buildBangkokDays(answers: TripAnswers): ItineraryDay[] {
  const tips: string[] = [];
  if (answers.pace === 'relajado') {
    tips.push('Ritmo suave: deja huecos a mediodía; el calor castiga los planes densos.');
  }
  if (answers.pace === 'a-tope') {
    tips.push('Ritmo alto: 2–3 anclas al día y BTS/MRT/barco antes que taxi.');
  }
  if (answers.companion === 'familia') {
    tips.push('Con familia: acorta tramos a pie y añade un parque con sombra.');
  }
  const stayHint = stayTransportHint(answers.stayArea);
  return pickBangkokTemplates(answers).map((t, i) =>
    materializeDay(t, i + 1, tips.slice(0, 2), stayHint),
  );
}
