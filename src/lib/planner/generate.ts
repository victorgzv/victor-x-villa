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
import {
  chunksToRelatedSources,
  retrieveForAnswersSync,
} from './rag.ts';
import type {
  FullItinerary,
  RouteStop,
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

export function dailyBudgetRange(answers: TripAnswers): { min: number; max: number } {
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
  if (answers.mode === 'bangkok') {
    return `Itinerario de Bangkok para un ${companion}${month}: ${route.length} días por zonas. Ritmo ${answers.pace.replace('a-tope', 'alto')}.`;
  }
  return `Ruta por Tailandia para un ${companion}${month}: ${formatThailandRouteStrip(route)}. Ritmo ${answers.pace.replace('a-tope', 'alto')}.`;
}

export function buildChecklist(answers: TripAnswers): string[] {
  const items = [
    'Pasaporte con validez y TDAC rellenada (gratis, hasta 3 días antes)',
    'eSIM o SIM local para Grab/Bolt y mapas',
    'Seguro de viaje con cobertura médica',
    'Efectivo en baht + tarjeta',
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

export function buildPreviewBlueprint(answers: TripAnswers): TripBlueprint {
  const allDays = buildDayPlan(answers);
  const route = buildRoute(answers);
  const interestLabels = answers.interests
    .map((i) => labelForInterest(answers.mode, i))
    .join(', ');
  const summary = `${routeSummaryText(answers, route)}${
    interestLabels ? ` Prioridades: ${interestLabels}.` : ''
  } Día 1 abierto; destinos/zonas y títulos visibles antes de pagar.`;

  return {
    days: allDays.length,
    route,
    dailyBudgetEur: dailyBudgetRange(answers),
    summary,
    bufferNote: bufferNoteFor(answers, route),
    day1: allDays[0],
    lockedDays: allDays.slice(1).map((d) => ({
      day: d.day,
      title: d.title,
      city: d.city,
      zones: d.zones,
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
  const relatedSources = chunksToRelatedSources(retrieved);

  // Attach matching guide links onto days when the template left them empty.
  const enrichedDays = days.map((day) => {
    if (day.guideLinks?.length) return day;
    const zoneBlob = normalizeJoin(day.zones);
    const hits = retrieved
      .filter((c) => c.type === 'guide')
      .filter((c) => {
        const z = normalizeJoin(c.zones);
        return day.zones.some((dz) => z.includes(normalizeJoin([dz]))) || zoneBlob.includes(z);
      })
      .slice(0, 2)
      .map((c) => ({ title: c.title, url: c.url }));
    return hits.length ? { ...day, guideLinks: hits } : day;
  });

  return {
    days: enrichedDays,
    route,
    dailyBudgetEur: dailyBudgetRange(answers),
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
