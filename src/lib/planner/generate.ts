import { daysFromDuration, labelForInterest, labelForStay } from './constants.ts';
import {
  buildBangkokDays,
  buildBangkokRoute,
} from './bangkokPlan.ts';
import {
  buildThailandDays,
  buildThailandRoute,
  formatThailandRouteStrip,
  thailandBufferNote,
} from './thailandPlan.ts';
import { isLivePillarUrl, PILLAR } from './pillars.ts';
import {
  chunksToRelatedSources,
  retrieveForAnswersSync,
} from './rag.ts';
import type {
  BudgetRange,
  FullItinerary,
  RouteStop,
  StayRecommendation,
  TripAnswers,
  TripBlueprint,
} from './types.ts';

export function buildRoute(answers: TripAnswers): RouteStop[] {
  return answers.mode === 'bangkok'
    ? buildBangkokRoute(answers)
    : buildThailandRoute(answers);
}

export function buildDayPlan(answers: TripAnswers) {
  return answers.mode === 'bangkok'
    ? buildBangkokDays(answers)
    : buildThailandDays(answers);
}

export function formatRouteStrip(answers: TripAnswers, route: RouteStop[]): string {
  if (answers.mode === 'thailand') return formatThailandRouteStrip(route);
  return route
    .map((r) => `Día ${r.day ?? '?'}: ${r.title || r.city}`)
    .join(' → ');
}

export function bufferNoteFor(answers: TripAnswers, route: RouteStop[]): string {
  if (answers.mode === 'thailand') return thailandBufferNote(answers, route);
  return `Plan pensado para Bangkok ciudad: cada día se mueve por un bloque de barrios cercanos (BTS, MRT y barco). Alojamiento de referencia: ${labelForStay(answers.stayArea)}.`;
}

export function dailyBudgetRange(answers: TripAnswers): BudgetRange {
  switch (answers.budget) {
    case 'economico':
      return { min: 25, max: 45 };
    case 'confort':
      return answers.mode === 'bangkok'
        ? { min: 70, max: 130 }
        : { min: 70, max: 120 };
    default:
      return answers.mode === 'bangkok'
        ? { min: 40, max: 80 }
        : { min: 40, max: 75 };
  }
}

/** Orientative THB range (rough ~36 THB/EUR; labeled as orientativo in UI). */
export function dailyBudgetThbRange(answers: TripAnswers): BudgetRange {
  const eur = dailyBudgetRange(answers);
  return { min: Math.round(eur.min * 36), max: Math.round(eur.max * 36) };
}

export function stayRecommendationFor(answers: TripAnswers): StayRecommendation {
  if (answers.mode === 'thailand') {
    return {
      zones: ['Bangkok (inicio/final)', 'Según ruta: norte y/o sur'],
      blurb:
        'En rutas largas: 2–3 noches en Bangkok al inicio, noches en destino, y ≥24 h finales en la ciudad de tu vuelo de vuelta.',
      guideUrl: PILLAR.itinerarios.url,
    };
  }
  switch (answers.stayArea) {
    case 'sukhumvit':
      return {
        zones: ['Sukhumvit / Asok / Thonglor'],
        blurb: 'Ideal si priorizas BTS, restaurantes y noches largas. Bien conectado a casi todo.',
        guideUrl: PILLAR.alojarse.url,
      };
    case 'silom':
      return {
        zones: ['Silom / Sathorn'],
        blurb: 'Buen equilibrio centro/negocios, cerca de Lumpini y skyline.',
        guideUrl: PILLAR.alojarse.url,
      };
    case 'riverside':
      return {
        zones: ['Río Chao Phraya / Riverside'],
        blurb: 'Perfecto para templos y barco; menos BTS directo, más ferry + Grab.',
        guideUrl: PILLAR.alojarse.url,
      };
    case 'siam':
      return {
        zones: ['Siam / Pratunam'],
        blurb: 'Hub del BTS: compras, malls y traslados cortos a casi cualquier plan.',
        guideUrl: PILLAR.alojarse.url,
      };
    case 'old-town':
      return {
        zones: ['Casco Antiguo / Khao San'],
        blurb: 'Templos a pie; más caótico de noche. Combina con barco al resto de la ciudad.',
        guideUrl: PILLAR.alojarse.url,
      };
    default: {
      if (answers.budget === 'economico') {
        return {
          zones: ['Ari', 'cerca de BTS/MRT'],
          blurb: 'Sin hotel aún: Ari o Asok te dan metro + barrio local sin pagar Riverside.',
          guideUrl: PILLAR.alojarse.url,
        };
      }
      if (answers.budget === 'confort') {
        return {
          zones: ['Riverside', 'Thonglor', 'Sathorn'],
          blurb: 'Sin hotel aún: Riverside o Thonglor encajan con un presupuesto más alto.',
          guideUrl: PILLAR.alojarse.url,
        };
      }
      return {
        zones: ['Asok / Phrom Phong', 'Siam'],
        blurb: 'Sin hotel aún: Asok o Siam son la opción más práctica para un primer viaje.',
        guideUrl: PILLAR.alojarse.url,
      };
    }
  }
}

export function tripTitleFor(answers: TripAnswers, route: RouteStop[]): string {
  const days = daysFromDuration(answers.mode, answers.duration);
  if (answers.mode === 'bangkok') {
    return `Bangkok a tu medida · ${days} días`;
  }
  const cities = route
    .filter((r) => !r.isReturnBuffer)
    .map((r) => r.city)
    .filter((c, i, arr) => arr.indexOf(c) === i)
    .slice(0, 4);
  return `Ruta Tailandia · ${cities.join(' · ')} · ${days} días`;
}

export function routeSummaryText(answers: TripAnswers, route: RouteStop[]): string {
  const companion =
    answers.companion === 'solo'
      ? 'viaje en solitario'
      : answers.companion === 'pareja'
        ? 'viaje en pareja'
        : answers.companion === 'amigos'
          ? 'viaje con amigos'
          : 'viaje en familia';
  const month =
    answers.month && answers.month !== 'Aún no lo sé' ? ` en ${answers.month}` : '';
  const exp =
    answers.experience === 'returning' ? ' (ya conoces Tailandia)' : ' (primera vez)';
  if (answers.mode === 'bangkok') {
    return `Itinerario de Bangkok para un ${companion}${month}${exp}: ${route.length} días por zonas. Ritmo ${answers.pace.replace('a-tope', 'alto')}.`;
  }
  return `Ruta por Tailandia para un ${companion}${month}${exp}: ${formatThailandRouteStrip(route)}. Ritmo ${answers.pace.replace('a-tope', 'alto')}.`;
}

export function buildChecklist(answers: TripAnswers): string[] {
  const items = [
    'Pasaporte con validez y TDAC rellenada (gratis, hasta 3 días antes)',
    'eSIM o SIM local (Saily u otra) para Grab/Bolt y mapas',
    'Seguro de viaje con cobertura médica',
    'Efectivo en baht + tarjeta',
    'Apps: Grab o Bolt, Google Maps, Google Translate (offline thai)',
    'Ropa que cubra hombros y rodillas para templos',
    'Guarda en el móvil: Policía Turística 1155 y ambulancia 1669',
  ];
  if (answers.mode === 'bangkok') {
    if (answers.interests.includes('excursion')) {
      items.push('Si haces Ayutthaya: tren/tour y calzado cómodo');
    }
    if (answers.stayArea === 'unknown') {
      items.push('Elige barrio con BTS/MRT (Ari, Asok, Siam o Silom)');
    }
  } else {
    items.push(
      `Confirma el vuelo de vuelta y deja ~24 h en ${answers.returnFrom === 'bangkok' ? 'Bangkok (BKK/DMK)' : answers.returnCity || 'la ciudad de salida'}`,
    );
    if (answers.interests.includes('playas')) {
      items.push('Snorkel opcional y crema reef-safe');
    }
    if (answers.interests.includes('norte')) {
      items.push('Capa fina para montaña / A/C del tren nocturno');
    }
  }
  if (answers.note.trim()) items.push(`Nota personal: ${answers.note.trim()}`);
  return items;
}

function stopCountForDay(day: {
  morning?: unknown;
  midday?: unknown;
  afternoon?: unknown;
  evening?: unknown;
}): number {
  return [day.morning, day.midday, day.afternoon, day.evening].filter(Boolean).length;
}

export function buildPreviewBlueprint(answers: TripAnswers): TripBlueprint {
  const allDays = buildDayPlan(answers);
  const route = buildRoute(answers);
  const interestLabels = answers.interests
    .map((i) => labelForInterest(answers.mode, i))
    .join(', ');
  const summary = `${routeSummaryText(answers, route)}${
    interestLabels ? ` Prioridades: ${interestLabels}.` : ''
  } Día 1 abierto al completo; el resto de títulos y zonas visibles antes de pagar.`;

  return {
    days: allDays.length,
    tripTitle: tripTitleFor(answers, route),
    route,
    dailyBudgetEur: dailyBudgetRange(answers),
    dailyBudgetThb: dailyBudgetThbRange(answers),
    stayRecommendation: stayRecommendationFor(answers),
    summary,
    bufferNote: bufferNoteFor(answers, route),
    day1: allDays[0],
    lockedDays: allDays.slice(1).map((d) => ({
      day: d.day,
      title: d.title,
      city: d.city,
      zones: d.zones,
      stopCount: stopCountForDay(d),
    })),
  };
}

export function buildFullItinerary(
  answers: TripAnswers,
  source: FullItinerary['source'] = 'deterministic',
  sessionId?: string,
): FullItinerary {
  const days = buildDayPlan(answers);
  const route = buildRoute(answers);
  const retrieved = retrieveForAnswersSync(answers, { limit: 16 });
  const relatedSources = chunksToRelatedSources(retrieved).filter((s) => {
    if (s.type === 'reel') return Boolean(s.url);
    return isLivePillarUrl(s.url);
  });

  const enrichedDays = days.map((day) => {
    const links = (day.guideLinks || []).filter((g) => isLivePillarUrl(g.url));
    if (links.length) return { ...day, guideLinks: links };
    const zoneBlob = normalizeJoin(day.zones);
    const hits = retrieved
      .filter((c) => c.type === 'guide' && isLivePillarUrl(c.url))
      .filter((c) => {
        const z = normalizeJoin(c.zones);
        return day.zones.some((dz) => z.includes(normalizeJoin([dz]))) || zoneBlob.includes(z);
      })
      .slice(0, 2)
      .map((c) => ({ title: c.title, url: c.url }));
    return hits.length ? { ...day, guideLinks: hits } : { ...day, guideLinks: links };
  });

  return {
    days: enrichedDays,
    route,
    tripTitle: tripTitleFor(answers, route),
    dailyBudgetEur: dailyBudgetRange(answers),
    dailyBudgetThb: dailyBudgetThbRange(answers),
    stayRecommendation: stayRecommendationFor(answers),
    summary: `${routeSummaryText(answers, route)} ${bufferNoteFor(answers, route)}`,
    checklist: buildChecklist(answers),
    answers,
    generatedAt: new Date().toISOString(),
    source,
    sessionId,
    relatedSources,
  };
}

function normalizeJoin(parts: string[]): string {
  return parts
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

export { daysFromDuration };
