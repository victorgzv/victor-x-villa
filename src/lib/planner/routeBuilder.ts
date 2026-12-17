import { daysFromDuration } from './constants.ts';
import type { CityId } from './dayBank.ts';
import type { Budget, RouteStop, TripAnswers } from './types.ts';

export function buildRoute(answers: TripAnswers): RouteStop[] {
  const days = daysFromDuration(answers.duration);
  const wants = new Set(answers.interests);
  const north = wants.has('norte');
  const beaches = wants.has('playas');
  const bangkokDeep = wants.has('bangkok') || wants.has('templos') || wants.has('street-food') || wants.has('rooftops') || wants.has('compras');

  // Allocate nights (sum ≈ days - last-day travel buffer handled as nights in cities)
  if (north && beaches && days >= 14) {
    return distribute(days, [
      ['Bangkok', 3],
      ['Chiang Mai', 3],
      ['Pai', 2],
      ['Chiang Rai', 2],
      ['Phuket', 2],
      ['Krabi', Math.max(2, days - 12)],
    ]);
  }

  if (north && !beaches) {
    if (days <= 7) {
      return distribute(days, [
        ['Bangkok', 2],
        ['Chiang Mai', Math.max(3, days - 2)],
      ]);
    }
    if (days <= 10) {
      return distribute(days, [
        ['Bangkok', 2],
        ['Chiang Mai', 4],
        ['Chiang Rai', Math.max(2, days - 6)],
      ]);
    }
    return distribute(days, [
      ['Bangkok', 2],
      ['Chiang Mai', 4],
      ['Pai', 3],
      ['Chiang Rai', Math.max(2, days - 9)],
    ]);
  }

  if (beaches && !north) {
    if (days <= 7) {
      return distribute(days, [
        ['Bangkok', 2],
        ['Krabi', Math.max(3, days - 2)],
      ]);
    }
    if (days <= 10) {
      return distribute(days, [
        ['Bangkok', 3],
        ['Phuket', 3],
        ['Krabi', Math.max(3, days - 6)],
      ]);
    }
    if (days <= 14) {
      return distribute(days, [
        ['Bangkok', 3],
        ['Phuket', 3],
        ['Krabi', 3],
        ['Koh Lanta', Math.max(2, days - 9)],
      ]);
    }
    return distribute(days, [
      ['Bangkok', 3],
      ['Phuket', 3],
      ['Khao Sok', 2],
      ['Krabi', 3],
      ['Koh Lanta', Math.max(2, days - 11)],
    ]);
  }

  // Bangkok-heavy / default mixed short trip
  if (days <= 7) {
    const bkk = bangkokDeep ? Math.min(5, days) : 3;
    return distribute(days, [
      ['Bangkok', bkk],
      ['Ayutthaya', days > 4 ? 1 : 0],
      ['Chiang Mai', Math.max(0, days - bkk - (days > 4 ? 1 : 0))],
    ]);
  }

  if (days <= 10) {
    return distribute(days, [
      ['Bangkok', 4],
      ['Chiang Mai', 3],
      ['Krabi', Math.max(2, days - 7)],
    ]);
  }

  return distribute(days, [
    ['Bangkok', 4],
    ['Chiang Mai', 3],
    ['Phuket', 3],
    ['Krabi', Math.max(2, days - 10)],
  ]);
}

function distribute(
  totalDays: number,
  weights: Array<[CityId, number]>,
): RouteStop[] {
  const filtered = weights.filter(([, n]) => n > 0);
  if (filtered.length === 0) {
    return [{ city: 'Bangkok', nights: Math.max(1, totalDays - 1) }];
  }

  // nights ≈ days spent; last day may be departure — treat total city-days = totalDays
  let sum = filtered.reduce((acc, [, n]) => acc + n, 0);
  const scaled = filtered.map(([city, n]) => {
    const nights = Math.max(1, Math.round((n / sum) * totalDays));
    return { city, nights };
  });

  sum = scaled.reduce((acc, s) => acc + s.nights, 0);
  let diff = totalDays - sum;
  let i = 0;
  while (diff !== 0 && scaled.length > 0) {
    const idx = i % scaled.length;
    if (diff > 0) {
      scaled[idx].nights += 1;
      diff -= 1;
    } else if (scaled[idx].nights > 1) {
      scaled[idx].nights -= 1;
      diff += 1;
    }
    i += 1;
    if (i > 100) break;
  }

  return scaled.map((s) => ({ city: s.city, nights: s.nights }));
}

export function dailyBudgetRange(budget: Budget): { min: number; max: number } {
  switch (budget) {
    case 'economico':
      return { min: 25, max: 45 };
    case 'confort':
      return { min: 70, max: 120 };
    default:
      return { min: 40, max: 75 };
  }
}

export function routeSummaryText(route: RouteStop[], answers: TripAnswers): string {
  const parts = route.map((r) => `${r.city} (${r.nights} ${r.nights === 1 ? 'noche' : 'noches'})`);
  const companion =
    answers.companion === 'solo'
      ? 'viaje en solitario'
      : answers.companion === 'pareja'
        ? 'viaje en pareja'
        : answers.companion === 'amigos'
          ? 'viaje con amigos'
          : 'viaje en familia';
  const month = answers.month && answers.month !== 'Aún no lo sé' ? ` en ${answers.month}` : '';
  return `Ruta orientativa para un ${companion}${month}: ${parts.join(' → ')}. Ritmo ${answers.pace.replace('a-tope', 'alto')} y presupuesto ${answers.budget === 'confort' ? 'confort / boutique' : answers.budget}.`;
}
