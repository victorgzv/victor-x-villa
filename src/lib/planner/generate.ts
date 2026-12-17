import { daysFromDuration, labelForInterest } from './constants.ts';
import {
  DAY_TEMPLATES,
  materializeDay,
  templateMatches,
  type CityId,
} from './dayBank.ts';
import {
  buildRoute,
  dailyBudgetRange,
  routeSummaryText,
} from './routeBuilder.ts';
import type {
  FullItinerary,
  Interest,
  ItineraryDay,
  TripAnswers,
  TripBlueprint,
} from './types.ts';

function paceTips(answers: TripAnswers): string[] {
  const tips: string[] = [];
  if (answers.pace === 'relajado') {
    tips.push('Ritmo suave: deja huecos a mediodía; el calor de Bangkok castiga los planes densos.');
  }
  if (answers.pace === 'a-tope') {
    tips.push('Ritmo alto: prioriza 2–3 anclas al día y usa BTS/MRT/barco antes que taxi.');
  }
  if (answers.companion === 'familia') {
    tips.push('Con familia: acorta tramos a pie y añade un parque o zona con sombra.');
  }
  if (answers.companion === 'pareja') {
    tips.push('En pareja: reserva un atardecer con vistas (rooftop o mirador) sin saturar la mañana.');
  }
  if (answers.budget === 'economico') {
    tips.push('Presupuesto ajustado: street food, transporte público y un solo mirador de pago.');
  }
  if (answers.budget === 'confort') {
    tips.push('Presupuesto confort: un hotel bien situado te ahorra trayectos y cansancio.');
  }
  return tips;
}

function pickTemplatesForCity(
  city: CityId,
  interests: Interest[],
  count: number,
  isFirstStop: boolean,
): typeof DAY_TEMPLATES {
  const pool = DAY_TEMPLATES.filter((t) => t.city === city);
  if (pool.length === 0) {
    return DAY_TEMPLATES.filter((t) => t.city === 'Bangkok').slice(0, count);
  }

  // Prefer an arrival / transfer day as the first night in the first city.
  const arrival = pool.find((t) => /llegada/i.test(t.title));
  const rest = pool
    .filter((t) => t !== arrival)
    .sort(
      (a, b) => templateMatches(b.tags, interests) - templateMatches(a.tags, interests),
    );

  const ordered =
    isFirstStop && arrival ? [arrival, ...rest] : [...rest, ...(arrival ? [arrival] : [])];

  const out: typeof DAY_TEMPLATES = [];
  for (let i = 0; i < count; i++) {
    out.push(ordered[i % ordered.length]);
  }
  return out;
}

export function buildDayPlan(answers: TripAnswers): ItineraryDay[] {
  const route = buildRoute(answers);
  const tips = paceTips(answers);
  const days: ItineraryDay[] = [];
  let dayNum = 1;

  let firstStop = true;
  for (const stop of route) {
    const templates = pickTemplatesForCity(
      stop.city as CityId,
      answers.interests,
      stop.nights,
      firstStop,
    );
    firstStop = false;
    for (let i = 0; i < stop.nights; i++) {
      days.push(materializeDay(templates[i], dayNum, tips.slice(0, 2)));
      dayNum += 1;
    }
  }

  // Ensure exact day count
  const target = daysFromDuration(answers.duration);
  while (days.length < target) {
    const fallback = DAY_TEMPLATES.find((t) => t.city === 'Bangkok')!;
    days.push(materializeDay(fallback, days.length + 1, tips.slice(0, 1)));
  }
  return days.slice(0, target).map((d, idx) => ({ ...d, day: idx + 1 }));
}

export function buildChecklist(answers: TripAnswers): string[] {
  const items = [
    'Pasaporte con validez y TDAC rellenada (gratis, hasta 3 días antes)',
    'Visado: españoles suelen entrar sin visado hasta 30 días (confirma normativa vigente)',
    'eSIM o SIM local para Grab/Bolt y mapas',
    'Seguro de viaje con cobertura médica',
    'Efectivo en baht + tarjeta; los cajeros cobran comisión fija',
    'Ropa que cubra hombros y rodillas para templos',
    'Protector solar, repelente y botella reutilizable',
    'Reservas de vuelos internos y primer hotel',
  ];
  if (answers.interests.includes('playas')) {
    items.push('Snorkel propio (opcional) y crema reef-safe');
  }
  if (answers.interests.includes('norte')) {
    items.push('Capa fina para montaña / aire acondicionado del tren nocturno');
  }
  if (answers.note.trim()) {
    items.push(`Nota personal: ${answers.note.trim()}`);
  }
  return items;
}

export function buildPreviewBlueprint(answers: TripAnswers): TripBlueprint {
  const allDays = buildDayPlan(answers);
  const route = buildRoute(answers);
  const day1 = allDays[0];
  const lockedDays = allDays.slice(1).map((d) => ({
    day: d.day,
    title: d.title,
    city: d.city,
  }));

  const interestLabels = answers.interests.map(labelForInterest).join(', ');
  const summary = `${routeSummaryText(route, answers)}${
    interestLabels ? ` Enfoque: ${interestLabels}.` : ''
  } Día 1 desbloqueado gratis; el resto se abre con el itinerario completo.`;

  return {
    days: allDays.length,
    route,
    dailyBudgetEur: dailyBudgetRange(answers.budget),
    summary,
    day1,
    lockedDays,
  };
}

export function buildFullItinerary(
  answers: TripAnswers,
  source: FullItinerary['source'] = 'deterministic',
  sessionId?: string,
): FullItinerary {
  const days = buildDayPlan(answers);
  const route = buildRoute(answers);
  return {
    days,
    route,
    dailyBudgetEur: dailyBudgetRange(answers.budget),
    summary: routeSummaryText(route, answers),
    checklist: buildChecklist(answers),
    answers,
    generatedAt: new Date().toISOString(),
    source,
    sessionId,
  };
}
