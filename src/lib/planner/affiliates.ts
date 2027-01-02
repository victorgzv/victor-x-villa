import { AFFILIATE_CATALOG } from '../../agent/catalog.ts';
import type { Interest, TripAnswers } from './types.ts';

export interface PlannerAffiliate {
  id: string;
  name: string;
  blurb: string;
  url: string;
  discount?: string;
  code?: string;
  suggested?: boolean;
}

const GYG_PARTNER =
  'https://www.getyourguide.com/bangkok-l169/?partner_id=DFRNJSB&utm_medium=online_publisher&cmp=explora-bangkok-planner';

/** Interest → suggested GetYourGuide activity (affiliate + VICTORXVILLA5). */
const GYG_BY_INTEREST: Partial<
  Record<
    Interest,
    { title: string; blurb: string; path: string }
  >
> = {
  templos: {
    title: 'Templos y Grand Palace',
    blurb: 'Tour o entrada sugerida para templos y el casco antiguo.',
    path: '/bangkok-l169/grand-palace-ttd/',
  },
  'street-food': {
    title: 'Street food y mercados',
    blurb: 'Tour gastronómico o mercado nocturno con guía.',
    path: '/bangkok-l169/food-tours-tc174/',
  },
  rooftops: {
    title: 'Rooftops y sky bars',
    blurb: 'Vistas y skyline — reserva con descuento de lector.',
    path: '/bangkok-l169/',
  },
  masajes: {
    title: 'Masajes y wellness',
    blurb: 'Spa o masaje tradicional tailandés.',
    path: '/bangkok-l169/spa-wellness-tc31/',
  },
  excursion: {
    title: 'Ayutthaya / Maeklong',
    blurb: 'Excursión de un día a Ayutthaya o al tren del mercado.',
    path: '/ayutthaya-l2706/',
  },
  cafes: {
    title: 'Barrios locales y cafés',
    blurb: 'Paseo por barrios creativos y cafés de Bangkok.',
    path: '/bangkok-l169/',
  },
  compras: {
    title: 'Compras y centros',
    blurb: 'Ideas de shopping y outlets cerca de BTS/MRT.',
    path: '/bangkok-l169/',
  },
  playas: {
    title: 'Playas e islas',
    blurb: 'Excursiones en barco, snorkel o day trips desde la costa.',
    path: '/phuket-l145/',
  },
  norte: {
    title: 'Chiang Mai y norte',
    blurb: 'Templos, Doi Suthep y actividades en el norte.',
    path: '/chiang-mai-l306/',
  },
  bangkok: {
    title: 'Lo mejor de Bangkok',
    blurb: 'Actividades top de la capital con código de descuento.',
    path: '/bangkok-l169/',
  },
};

function gygUrl(path: string): string {
  const base = path.startsWith('http')
    ? path
    : `https://www.getyourguide.com${path}`;
  const u = new URL(base);
  u.searchParams.set('partner_id', 'DFRNJSB');
  u.searchParams.set('utm_medium', 'online_publisher');
  u.searchParams.set('cmp', 'explora-bangkok-planner');
  return u.toString();
}

/**
 * Natural affiliate recommendations. IATI: never claim Victor personally uses it.
 * GetYourGuide suggestions are matched to selected interests (+ VICTORXVILLA5).
 */
export function plannerAffiliates(answers?: TripAnswers): PlannerAffiliate[] {
  const byId = Object.fromEntries(AFFILIATE_CATALOG.map((a) => [a.id, a]));
  const interests = answers?.interests ?? [];

  const suggestedGyg: PlannerAffiliate[] = [];
  const seen = new Set<string>();
  for (const interest of interests) {
    const hit = GYG_BY_INTEREST[interest];
    if (!hit || seen.has(hit.path)) continue;
    seen.add(hit.path);
    suggestedGyg.push({
      id: `gyg-${interest}`,
      name: `GetYourGuide · ${hit.title}`,
      blurb: hit.blurb,
      url: gygUrl(hit.path),
      discount: '5 % de descuento',
      code: 'VICTORXVILLA5',
      suggested: true,
    });
  }

  if (suggestedGyg.length === 0) {
    suggestedGyg.push({
      id: 'getyourguide-bangkok',
      name: byId['getyourguide-bangkok']?.name ?? 'GetYourGuide Bangkok',
      blurb: 'Tours y entradas en Bangkok y el resto del país.',
      url: byId['getyourguide-bangkok']?.url || GYG_PARTNER,
      discount: byId['getyourguide-bangkok']?.discount,
      code: byId['getyourguide-bangkok']?.code,
      suggested: true,
    });
  }

  const rows: Array<{
    id: string;
    blurb: string;
    fallbackUrl?: string;
  }> = [
    {
      id: 'iati',
      blurb: 'Seguro de viaje con descuento para lectores de Explora Bangkok.',
    },
    {
      id: 'saily',
      blurb: 'eSIM para datos en Tailandia: Grab, mapas y WhatsApp desde el aterrizaje.',
    },
    {
      id: 'tu-guia-en-tailandia',
      blurb: 'Tours en español por Tailandia. Menciona el código al reservar.',
      fallbackUrl: 'https://www.google.com/search?q=Tu+Gu%C3%ADa+en+Tailandia+tours',
    },
    {
      id: '12go',
      blurb: 'Trenes, buses y ferris entre ciudades e islas.',
    },
  ];

  const rest = rows.map((row) => {
    const a = byId[row.id];
    return {
      id: row.id,
      name: a?.name ?? row.id,
      blurb: row.blurb,
      url: a?.url || row.fallbackUrl || '#',
      discount: a?.discount,
      code: a?.code,
      suggested: false,
    };
  });

  return [...suggestedGyg, ...rest];
}
