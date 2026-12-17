import type {
  Budget,
  Companion,
  DurationChip,
  Interest,
  Pace,
} from './types.ts';

export const PLANNER_PRICE_CENTS = 500;
export const PLANNER_CURRENCY = 'eur';
export const PLANNER_PRODUCT_NAME =
  'Itinerario personalizado de Tailandia — Explora Bangkok';
export const DEFAULT_PLANNER_MODEL = 'gpt-4o-mini';
export const NOTE_MAX_CHARS = 200;
export const STORAGE_PREFIX = 'explora-bangkok-planner:';

export const DURATION_OPTIONS: Array<{
  id: DurationChip;
  label: string;
  days: number;
}> = [
  { id: '5-7', label: '5–7 días', days: 6 },
  { id: '8-10', label: '8–10 días', days: 9 },
  { id: '11-14', label: '11–14 días', days: 12 },
  { id: '15+', label: '15+ días', days: 16 },
];

export const MONTH_OPTIONS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
  'Aún no lo sé',
] as const;

export const COMPANION_OPTIONS: Array<{ id: Companion; label: string }> = [
  { id: 'solo', label: 'Solo/a' },
  { id: 'pareja', label: 'En pareja' },
  { id: 'amigos', label: 'Con amigos' },
  { id: 'familia', label: 'En familia' },
];

export const BUDGET_OPTIONS: Array<{ id: Budget; label: string }> = [
  { id: 'economico', label: 'Económico' },
  { id: 'equilibrado', label: 'Equilibrado' },
  { id: 'confort', label: 'Confort / boutique' },
];

export const PACE_OPTIONS: Array<{ id: Pace; label: string }> = [
  { id: 'relajado', label: 'Relajado' },
  { id: 'equilibrado', label: 'Equilibrado' },
  { id: 'a-tope', label: 'A tope' },
];

export const INTEREST_OPTIONS: Array<{ id: Interest; label: string }> = [
  { id: 'bangkok', label: 'Bangkok a fondo' },
  { id: 'templos', label: 'Templos y cultura' },
  { id: 'street-food', label: 'Street food y mercados' },
  { id: 'playas', label: 'Playas e islas' },
  { id: 'norte', label: 'Norte / Chiang Mai' },
  { id: 'rooftops', label: 'Rooftops y noche' },
  { id: 'compras', label: 'Compras y masajes' },
];

export const QUESTION_STEPS = [
  { id: 'duration', title: '¿Cuántos días tienes?', hint: 'Elige duración y mes aproximado.' },
  { id: 'companion', title: '¿Con quién viajas?', hint: 'Así afinamos ritmo y tipo de planes.' },
  { id: 'style', title: 'Estilo y presupuesto', hint: 'Presupuesto diario y ritmo del viaje.' },
  { id: 'interests', title: '¿Qué te apetece?', hint: 'Puedes marcar varias. Priorizamos las primeras.' },
  { id: 'note', title: '¿Algo más?', hint: 'Opcional: ciudad de llegada o un deseo concreto.' },
] as const;

export function daysFromDuration(duration: DurationChip): number {
  return DURATION_OPTIONS.find((d) => d.id === duration)?.days ?? 9;
}

export function labelForInterest(id: Interest): string {
  return INTEREST_OPTIONS.find((i) => i.id === id)?.label ?? id;
}

export function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
