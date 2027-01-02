/**
 * Bangkok day templates grounded in the 18 Explora Bangkok pillar guides.
 * Days clustered by neighborhood; heat-aware pacing (outdoor AM, AC midday).
 */
import { daysFromDuration, labelForStay } from './constants.ts';
import { PILLAR } from './pillars.ts';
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
  midday?: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips?: string[];
  transport?: string;
  planB?: string;
  guideLinks?: GuideLink[];
}

const block = (
  partial: DayBlock & { title: string; activities: string[] },
): DayBlock => partial;

export const DAY_TEMPLATES: DayTemplate[] = [
  {
    id: 'arrival-chinatown',
    title: 'Llegada, check-in y primera noche en Chinatown',
    zones: ['Tu barrio', 'Chinatown / Yaowarat'],
    tags: ['street-food'],
    morning: block({
      slot: 'morning',
      title: 'Del aeropuerto al hotel',
      durationMins: 90,
      activities: [
        'BKK: Airport Rail Link → Phaya Thai + BTS, o Grab/Bolt.',
        'DMK: A1/A2 + BTS o Grab. Check-in, ducha y café con aire.',
      ],
      tip: 'Evita tuk-tuks fijados en la puerta del aeropuerto.',
      howToGetThere: 'Airport Rail Link / bus oficial o Grab con pin del hotel.',
      localTip: 'Cambia solo un poco de efectivo en el aeropuerto; el tipo mejora en la ciudad.',
      avoid: 'No aceptes «taxi especial» ni tours improvisados a la salida.',
      mapsQuery: 'Suvarnabhumi Airport Bangkok',
      lat: 13.69,
      lng: 100.7501,
      food: 'Café o congee ligero cerca del hotel antes de salir.',
    }),
    midday: block({
      slot: 'midday',
      title: 'Pausa con aire acondicionado',
      durationMins: 60,
      activities: [
        'Si llegas con jet lag: siesta corta o masaje de pies 30–45 min.',
        'Hidratación y crema solar antes del primer paseo.',
      ],
      howToGetThere: 'Andando o Grab corto desde el hotel.',
      mapsQuery: 'Asok BTS Station Bangkok',
      lat: 13.7373,
      lng: 100.5604,
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Paseo suave cerca del hotel',
      durationMins: 90,
      activities: [
        'Vuelta corta por el barrio para orientar BTS/MRT.',
        'Si aterrizas tarde: quédate cerca y guarda fuerza para mañana.',
      ],
      howToGetThere: 'A pie desde el hotel.',
      mapsQuery: 'Sukhumvit Road Bangkok',
      lat: 13.7367,
      lng: 100.5612,
    }),
    evening: block({
      slot: 'evening',
      title: 'Cena en Yaowarat',
      durationMins: 120,
      activities: [
        'Street food en Chinatown: fideos, dumplings o sopa de puesto.',
        'Vuelta en MRT Hua Lamphong o Grab corto.',
      ],
      tip: 'Lleva efectivo: muchos puestos no aceptan tarjeta.',
      howToGetThere: 'MRT hasta Hua Lamphong + 10 min andando, o Grab 15–25 min.',
      localTip: 'Empieza por un puesto con cola local; suele ser buena señal.',
      avoid: 'No te dejes llevar a «restaurante especial» lejos de Yaowarat.',
      mapsQuery: 'Yaowarat Road Bangkok',
      lat: 13.7401,
      lng: 100.5103,
      food: 'Guay tiew o dumplings en Yaowarat; fruta fresca de postre.',
    }),
    tips: [
      'Rellena la TDAC gratis hasta 3 días antes.',
      'Guarda Policía Turística 1155 en el móvil.',
    ],
    planB: 'Si llueve o llegas agotado: cena cerca del hotel y mueve Chinatown al día siguiente.',
    transport: 'Airport Rail Link + BTS, o Grab/Bolt.',
    guideLinks: [
      PILLAR.transporte,
      PILLAR.mercados,
      PILLAR.comidaCallejera,
      PILLAR.consejos,
    ],
  },
  {
    id: 'old-town-temples',
    title: 'Casco Antiguo, Río Chao Phraya y templos',
    zones: ['Rattanakosin', 'Río Chao Phraya', 'Wat Arun'],
    tags: ['templos'],
    morning: block({
      slot: 'morning',
      title: 'Gran Palacio y Wat Phra Kaew',
      durationMins: 150,
      activities: [
        'Entra ~8:30 para esquivar colas y calor.',
        'Hombros y rodillas cubiertos; calzado fácil de quitar.',
      ],
      tip: 'Si alguien dice que «está cerrado hoy», ignóralo: es el timo clásico.',
      howToGetThere:
        'Desde Siam/Asok: BTS → Chang Phueak no; mejor MRT + taxi corto, o Chao Phraya Express Boat a Tha Chang.',
      localTip: 'Lleva pañuelo/pareo por si el control de vestimenta es estricto.',
      avoid: 'Timo «Grand Palace cerrado» cerca de las entradas.',
      mapsQuery: 'Grand Palace Bangkok',
      lat: 13.75,
      lng: 100.4915,
      food: 'Agua y snack antes de entrar; dentro hay poca sombra.',
    }),
    midday: block({
      slot: 'midday',
      title: 'Sombra y aire cerca del río',
      durationMins: 45,
      activities: [
        'Café con A/C o descanso a la sombra antes de Wat Pho.',
        'Recarga móvil y protector solar.',
      ],
      howToGetThere: '5–10 min andando desde la salida del Palacio.',
      mapsQuery: 'Tha Tien Pier Bangkok',
      lat: 13.7439,
      lng: 100.491,
      food: 'Café helado o mango sticky rice en un local con aire.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Wat Pho y ferry a Wat Arun',
      durationMins: 150,
      activities: [
        'Wat Pho y el Buda Reclinado (≈10 min andando desde el Palacio).',
        'Ferry Tha Tien → Wat Arun; sube solo a la primera terraza del prang.',
      ],
      howToGetThere: 'Andando Palacio → Wat Pho; ferry cruzando el río a Wat Arun.',
      localTip: 'El ferry es barato y evita el tráfico del puente.',
      mapsQuery: 'Wat Pho Bangkok',
      lat: 13.7465,
      lng: 100.4927,
      food: 'Comida sencilla en Tha Tien antes o después del ferry.',
    }),
    evening: block({
      slot: 'evening',
      title: 'Atardecer junto al río',
      durationMins: 90,
      activities: [
        'Vuelve al río o un café con vistas en Thonburi.',
        'Cena ligera cerca de tu hotel para no cruzar la ciudad otra vez.',
      ],
      howToGetThere: 'Barco de vuelta a un muelle BTS/MRT o Grab al hotel.',
      mapsQuery: 'Wat Arun Bangkok',
      lat: 13.7437,
      lng: 100.4888,
      food: 'Cena ligera en tu barrio; evita otro trayecto largo.',
    }),
    tips: [
      'Usa el río: dos templos «cerca» en el mapa pueden ser 1 h en coche.',
      'Entradas de templos: efectivo.',
    ],
    planB: 'Si llueve fuerte: prioriza Gran Palacio + museo/café con aire y deja Wat Arun para un atardecer despejado.',
    transport: 'A pie + ferry Chao Phraya (bandera naranja si circula).',
    guideLinks: [PILLAR.templos, PILLAR.transporte, PILLAR.bangkokPrimer],
  },
  {
    id: 'talat-noi-songwat',
    title: 'Talat Noi, Song Wat y cafés de barrio',
    zones: ['Talat Noi', 'Song Wat', 'Chinatown'],
    tags: ['cafes', 'street-food'],
    morning: block({
      slot: 'morning',
      title: 'Talat Noi a primera hora',
      durationMins: 120,
      activities: [
        'Calles tranquilas, murales y arquitectura sino-portuguesa.',
        'Fotos temprano antes del calor y los tours.',
      ],
      howToGetThere: 'MRT Hua Lamphong + 15 min andando, o Grab a Talat Noi.',
      mapsQuery: 'Talat Noi Bangkok',
      lat: 13.7345,
      lng: 100.5135,
      food: 'Café de especialidad en Song Wat / Talat Noi.',
      localTip: 'Respeta viviendas: no entres en patios privados por la foto.',
    }),
    midday: block({
      slot: 'midday',
      title: 'Café con aire en Song Wat',
      durationMins: 60,
      activities: ['Pausa larga con A/C; revisa el plan de la tarde.'],
      howToGetThere: '5–10 min andando por Song Wat Road.',
      mapsQuery: 'Song Wat Road Bangkok',
      lat: 13.7358,
      lng: 100.5098,
      food: 'Brunch o café + pan en un local con sombra.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Song Wat y ribera',
      durationMins: 120,
      activities: [
        'Paseo por almacenes reconvertidos y vistas al río.',
        'Compra pequeña en tiendas de barrio si te apetece.',
      ],
      howToGetThere: 'Andando por Song Wat.',
      mapsQuery: 'Song Wat Bangkok',
      lat: 13.7358,
      lng: 100.5098,
    }),
    evening: block({
      slot: 'evening',
      title: 'Cena callejera en Yaowarat',
      durationMins: 100,
      activities: ['Cierra el día en Chinatown sin cruzar toda la ciudad.'],
      howToGetThere: '10–15 min andando hacia Yaowarat.',
      mapsQuery: 'Yaowarat Road Bangkok',
      lat: 13.7401,
      lng: 100.5103,
      food: 'Street food: prueba un plato y comparte si vais en grupo.',
    }),
    tips: ['Ideal si te gustan cafés y barrios con personalidad.'],
    planB: 'Si llueve: café largo + museo/centro comercial cercano (River City / Iconsiam en ferry).',
    transport: 'MRT + a pie; Grab solo si llueve.',
    guideLinks: [PILLAR.mercados, PILLAR.comidaCallejera, PILLAR.bangkokPrimer],
  },
  {
    id: 'sukhumvit-rooftops',
    title: 'Sukhumvit, Thonglor y rooftops',
    zones: ['Sukhumvit', 'Thonglor / Ekkamai', 'Rooftops'],
    tags: ['rooftops', 'compras'],
    morning: block({
      slot: 'morning',
      title: 'Eje Sukhumvit / Asok',
      durationMins: 120,
      activities: [
        'BTS Asok / Phrom Phong: compras ligeras o errands.',
        'Terminal 21 o centros cercanos si necesitas A/C.',
      ],
      howToGetThere: 'BTS Sukhumvit line hasta Asok o Phrom Phong.',
      mapsQuery: 'Terminal 21 Asok Bangkok',
      lat: 13.7376,
      lng: 100.5609,
    }),
    midday: block({
      slot: 'midday',
      title: 'Comida y aire en centro comercial',
      durationMins: 75,
      activities: ['Food court o restaurante con A/C; evita la calle al mediodía.'],
      howToGetThere: 'Andando dentro del mismo complejo BTS.',
      mapsQuery: 'EmQuartier Bangkok',
      lat: 13.7308,
      lng: 100.5695,
      food: 'Food court: platos tailandeses a buen precio.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Thonglor / Ekkamai',
      durationMins: 120,
      activities: [
        'Cafés, boutiques y ambiente local en Thonglor.',
        'Masaje corto si el ritmo te pesa.',
      ],
      howToGetThere: 'BTS Thong Lo o Ekkamai (1–2 paradas desde Phrom Phong).',
      mapsQuery: 'Thonglor Bangkok',
      lat: 13.7245,
      lng: 100.578,
    }),
    evening: block({
      slot: 'evening',
      title: 'Rooftop o mirador',
      durationMins: 120,
      activities: [
        'Atardecer en rooftop (Mahanakhon SkyWalk u otro con vistas).',
        'Reserva o llega temprano; códigos de vestimenta en algunos bares.',
      ],
      howToGetThere: 'BTS Chong Nonsi + 10 min andando a Mahanakhon, o Grab.',
      localTip: 'El cielo se pone mejor 30–40 min antes del sunset.',
      mapsQuery: 'Maha Nakhon Bangkok',
      lat: 13.7234,
      lng: 100.5277,
      food: 'Cena después del rooftop en Silom/Sathorn para no pagar solo vistas.',
    }),
    tips: ['Combina compras + A/C + rooftop sin cruzar al casco antiguo el mismo día.'],
    planB: 'Si hay tormenta: mall + cine/café; mueve el rooftop a otra tarde despejada.',
    transport: 'BTS Sukhumvit casi todo el día.',
    guideLinks: [PILLAR.rooftops, PILLAR.transporte, PILLAR.alojarse],
  },
  {
    id: 'chatuchak-ari',
    title: 'Chatuchak (si toca) y barrio Ari',
    zones: ['Chatuchak', 'Ari'],
    tags: ['compras', 'cafes', 'street-food'],
    morning: block({
      slot: 'morning',
      title: 'Chatuchak Weekend Market',
      durationMins: 180,
      activities: [
        'Solo sábado/domingo: entra pronto, agua y mapa de secciones.',
        'Entre semana: salta a Ari directamente.',
      ],
      howToGetThere: 'BTS Mo Chit o MRT Chatuchak Park.',
      localTip: 'Negocia con sonrisa; empieza un 20–30 % por debajo.',
      mapsQuery: 'Chatuchak Weekend Market Bangkok',
      lat: 13.7999,
      lng: 100.5503,
      food: 'Smoothie y snack dentro del mercado; evita horas punta de comida.',
    }),
    midday: block({
      slot: 'midday',
      title: 'Traslado fresco a Ari',
      durationMins: 45,
      activities: ['BTS/MRT + café con aire en Ari.'],
      howToGetThere: 'BTS hasta Sanam Pao / Ari (pocas paradas desde Mo Chit).',
      mapsQuery: 'Ari BTS Station Bangkok',
      lat: 13.7796,
      lng: 100.5446,
      food: 'Café de especialidad en Soi Ari.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Ari a ritmo de barrio',
      durationMins: 120,
      activities: [
        'Calles laterales, tiendas pequeñas y ambiente residencial.',
        'Ideal para fotos y un ritmo más local.',
      ],
      howToGetThere: 'A pie desde BTS Ari.',
      mapsQuery: 'Ari Bangkok',
      lat: 13.7796,
      lng: 100.5446,
    }),
    evening: block({
      slot: 'evening',
      title: 'Cena en Ari o vuelta a tu eje',
      durationMins: 90,
      activities: ['Cena de barrio; BTS de vuelta si te alojas en Sukhumvit/Siam.'],
      howToGetThere: 'BTS línea Sukhumvit de vuelta.',
      mapsQuery: 'Ari Bangkok restaurants',
      lat: 13.7796,
      lng: 100.5446,
      food: 'Restaurante local en Ari; presupuesta 150–400 THB/pp orientativo.',
    }),
    tips: ['Chatuchak solo fines de semana; entre semana prioriza Ari.'],
    planB: 'Lluvia en Chatuchak: refúgiate en pasillos cubiertos o cancela y quédate en cafés de Ari.',
    transport: 'BTS / MRT; evita Grab en hora punta hacia Chatuchak.',
    guideLinks: [PILLAR.mercados, PILLAR.transporte, PILLAR.comidaCallejera],
  },
  {
    id: 'silom-lumpini',
    title: 'Silom, Lumpini y skyline',
    zones: ['Silom / Sathorn', 'Lumpini', 'Mahanakhon'],
    tags: ['rooftops', 'templos'],
    morning: block({
      slot: 'morning',
      title: 'Lumpini Park',
      durationMins: 90,
      activities: [
        'Paseo temprano antes del calor; monitoraas de agua.',
        'Ideal si viajas en familia o quieres un respiro verde.',
      ],
      howToGetThere: 'MRT Lumpini o Silom + 10 min andando.',
      mapsQuery: 'Lumphini Park Bangkok',
      lat: 13.7308,
      lng: 100.541,
    }),
    midday: block({
      slot: 'midday',
      title: 'A/C en Silom',
      durationMins: 60,
      activities: ['Centro comercial o café; pausa real al mediodía.'],
      howToGetThere: 'MRT/BTS Sala Daeng / Chong Nonsi.',
      mapsQuery: 'Silom Road Bangkok',
      lat: 13.728,
      lng: 100.535,
      food: 'Food court en Silom Complex / nearby mall.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'SkyWalk o mirador',
      durationMins: 120,
      activities: ['Mahanakhon SkyWalk u otro mirador con vistas 360°.'],
      howToGetThere: 'BTS Chong Nonsi + paseo corto.',
      mapsQuery: 'Maha Nakhon Bangkok',
      lat: 13.7234,
      lng: 100.5277,
      localTip: 'Compra entrada online si puedes; evita colas al sol.',
    }),
    evening: block({
      slot: 'evening',
      title: 'Cena en Silom / Sathorn',
      durationMins: 100,
      activities: ['Cena de barrio o rooftop más informal.'],
      howToGetThere: 'Andando o Grab corto dentro de Silom/Sathorn.',
      mapsQuery: 'Sathorn Bangkok',
      lat: 13.723,
      lng: 100.528,
      food: 'Cena 200–600 THB/pp orientativo según nivel.',
    }),
    tips: ['Buen día «centro» sin ir al casco antiguo.'],
    planB: 'Si el parque está cerrado por evento/lluvia: mall + mirador con A/C.',
    transport: 'BTS Silom line + MRT Blue.',
    guideLinks: [PILLAR.rooftops, PILLAR.transporte, PILLAR.bangkokPrimer],
  },
  {
    id: 'shopping-massage',
    title: 'Compras, Siam y masaje de cierre',
    zones: ['Siam / Pratunam', 'Wellness'],
    tags: ['compras', 'masajes'],
    morning: block({
      slot: 'morning',
      title: 'Siam y alrededores',
      durationMins: 150,
      activities: [
        'Siam Paragon / Center One / MBK según presupuesto.',
        'Pratunam si buscas ropa a buen precio.',
      ],
      howToGetThere: 'BTS Siam (hub central).',
      mapsQuery: 'Siam Square Bangkok',
      lat: 13.746,
      lng: 100.534,
    }),
    midday: block({
      slot: 'midday',
      title: 'Comida en food court',
      durationMins: 60,
      activities: ['Come dentro del mall; evita el sol de mediodía.'],
      howToGetThere: 'Dentro del mismo complejo.',
      mapsQuery: 'Siam Paragon Bangkok',
      lat: 13.7466,
      lng: 100.5347,
      food: 'Food court: 80–200 THB/pp orientativo.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Masaje largo',
      durationMins: 120,
      activities: [
        'Masaje 90–120 min para recuperar piernas.',
        'Café lento antes de la última noche.',
      ],
      howToGetThere: 'BTS + 5–10 min andando a un spa de confianza.',
      mapsQuery: 'Thai massage Siam Bangkok',
      lat: 13.746,
      lng: 100.534,
      localTip: 'Acuerda precio y duración antes de empezar.',
    }),
    evening: block({
      slot: 'evening',
      title: 'Última cena a tu estilo',
      durationMins: 90,
      activities: [
        'Vuelve a tu puesto favorito o un rooftop de despedida.',
        'Empaqueta con calma si vuelas mañana.',
      ],
      howToGetThere: 'BTS de vuelta a tu barrio.',
      mapsQuery: 'Siam Bangkok',
      lat: 13.746,
      lng: 100.534,
    }),
    tips: ['Deja un día flexible si tienes 5+ días.'],
    planB: 'Sin ganas de mall: café de barrio + masaje + cena temprana.',
    transport: 'BTS Siam / Chit Lom; eje peatonal.',
    guideLinks: [PILLAR.bangkokPrimer, PILLAR.alojarse, PILLAR.transporte],
  },
  {
    id: 'ayutthaya-daytrip',
    title: 'Excursión de un día a Ayutthaya',
    zones: ['Ayutthaya (día completo)', 'Vuelta a Bangkok'],
    tags: ['excursion', 'templos'],
    morning: block({
      slot: 'morning',
      title: 'Salida temprano',
      durationMins: 180,
      activities: [
        'Tren o minivan desde Bangkok; llega a primera hora.',
        'Bici o tuk-tuk para el circuito de templos.',
      ],
      howToGetThere: 'Tren desde Hua Lamphong / Bang Sue, o tour/minivan.',
      mapsQuery: 'Ayutthaya Historical Park',
      lat: 14.3692,
      lng: 100.5877,
      food: 'Desayuno en Bangkok antes de salir; lleva agua.',
    }),
    midday: block({
      slot: 'midday',
      title: 'Comida y sombra',
      durationMins: 60,
      activities: ['Comida cerca del río; sombra obligatoria al mediodía.'],
      howToGetThere: 'Tuk-tuk o bici dentro del parque histórico.',
      mapsQuery: 'Ayutthaya riverfront restaurants',
      lat: 14.355,
      lng: 100.569,
      food: 'Menú local 100–250 THB/pp orientativo.',
    }),
    afternoon: block({
      slot: 'afternoon',
      title: 'Templos principales',
      durationMins: 150,
      activities: [
        'Wat Mahathat, Wat Phra Si Sanphet y Wat Chaiwatthanaram.',
        'No intentes «todos» los templos: elige 3–4.',
      ],
      howToGetThere: 'Circuito en bici/tuk-tuk.',
      mapsQuery: 'Wat Mahathat Ayutthaya',
      lat: 14.357,
      lng: 100.567,
      localTip: 'Sombrero, agua y pausas: el calor en Ayutthaya aprieta.',
    }),
    evening: block({
      slot: 'evening',
      title: 'Regreso a Bangkok',
      durationMins: 150,
      activities: [
        'Tren de vuelta al atardecer.',
        'Cena ligera en tu barrio.',
      ],
      howToGetThere: 'Tren o minivan de regreso.',
      mapsQuery: 'Bangkok Hua Lamphong',
      lat: 13.738,
      lng: 100.517,
    }),
    tips: ['Un día basta si madrugas.'],
    planB: 'Lluvia intensa: reduce templos a 2 + museo; o reagenda si puedes.',
    transport: 'Tren o tour/minivan ida y vuelta.',
    guideLinks: [PILLAR.ayutthaya, PILLAR.transporte, PILLAR.templos],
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
  budget?: { eur: { min: number; max: number }; thb: { min: number; max: number } },
): ItineraryDay {
  return {
    day: dayNumber,
    title: template.title,
    zones: template.zones,
    city: template.zones.join(' · '),
    morning: template.morning,
    midday: template.midday,
    afternoon: template.afternoon,
    evening: template.evening,
    tips: [...(template.tips ?? []), ...paceTips, ...(stayHint ? [stayHint] : [])].filter(
      Boolean,
    ),
    transport: template.transport,
    planB: template.planB,
    dailyBudgetEur: budget?.eur,
    dailyBudgetThb: budget?.thb,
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
    // Prefer day 3+ so temples stay early; keep last day free if possible.
    const insertAt = Math.min(Math.max(2, ordered.length - 1), ordered.length);
    ordered.splice(insertAt, 0, excursion);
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
  if (answers.experience === 'first') {
    tips.push('Primera vez: prioriza BTS/MRT/barco y evita trayectos cruzados al mediodía.');
  }
  const stayHint = stayTransportHint(answers.stayArea);
  const dayBudget = dayBudgetFor(answers);
  return pickBangkokTemplates(answers).map((t, i) =>
    materializeDay(t, i + 1, tips.slice(0, 2), stayHint, dayBudget),
  );
}

function dayBudgetFor(answers: TripAnswers) {
  switch (answers.budget) {
    case 'economico':
      return { eur: { min: 25, max: 45 }, thb: { min: 900, max: 1600 } };
    case 'confort':
      return { eur: { min: 70, max: 130 }, thb: { min: 2500, max: 4800 } };
    default:
      return { eur: { min: 40, max: 80 }, thb: { min: 1400, max: 2900 } };
  }
}
