import type {
  BangkokDuration,
  BangkokInterest,
  Budget,
  Companion,
  DurationChip,
  Interest,
  Pace,
  PlannerMode,
  ReturnFrom,
  StayArea,
  ThailandDuration,
  ThailandInterest,
  UsefulPhone,
} from './types.ts';

export const PLANNER_PRICE_CENTS = 500;
export const PLANNER_CURRENCY = 'eur';
export const DEFAULT_PLANNER_MODEL = 'gpt-4o-mini';
export const NOTE_MAX_CHARS = 200;
export const RETURN_CITY_MAX_CHARS = 80;
export const STORAGE_PREFIX = 'explora-bangkok-planner:';

export const MODE_OPTIONS: Array<{
  id: PlannerMode;
  label: string;
  blurb: string;
}> = [
  {
    id: 'bangkok',
    label: 'Solo Bangkok',
    blurb: 'Barrios, BTS/MRT y planes día a día en la capital.',
  },
  {
    id: 'thailand',
    label: 'Ruta por Tailandia',
    blurb: 'Multi-destino con colchón de ~24 h antes del vuelo.',
  },
];

export function productNameFor(mode: PlannerMode): string {
  return mode === 'bangkok'
    ? 'Itinerario personalizado de Bangkok — Explora Bangkok'
    : 'Itinerario personalizado de Tailandia — Explora Bangkok';
}

export const BANGKOK_DURATION_OPTIONS: Array<{
  id: BangkokDuration;
  label: string;
  days: number;
}> = [
  { id: '2', label: '2 días', days: 2 },
  { id: '3', label: '3 días', days: 3 },
  { id: '4', label: '4 días', days: 4 },
  { id: '5+', label: '5+ días', days: 5 },
];

export const THAILAND_DURATION_OPTIONS: Array<{
  id: ThailandDuration;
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

export const STAY_OPTIONS: Array<{ id: StayArea; label: string }> = [
  { id: 'unknown', label: 'Todavía no tengo hotel' },
  { id: 'sukhumvit', label: 'Sukhumvit / Asok / Thonglor' },
  { id: 'silom', label: 'Silom / Sathorn' },
  { id: 'riverside', label: 'Río Chao Phraya / Riverside' },
  { id: 'siam', label: 'Siam / Pratunam' },
  { id: 'old-town', label: 'Casco Antiguo / Khao San' },
];

export const RETURN_OPTIONS: Array<{ id: ReturnFrom; label: string }> = [
  { id: 'bangkok', label: 'Bangkok (BKK / DMK)' },
  { id: 'other', label: 'Otra ciudad / aeropuerto' },
];

export const BANGKOK_INTEREST_OPTIONS: Array<{
  id: BangkokInterest;
  label: string;
}> = [
  { id: 'templos', label: 'Templos y casco antiguo' },
  { id: 'street-food', label: 'Street food y mercados nocturnos' },
  { id: 'cafes', label: 'Cafeterías y barrios locales' },
  { id: 'rooftops', label: 'Rooftops y vida nocturna' },
  { id: 'compras', label: 'Compras y centros comerciales' },
  { id: 'masajes', label: 'Masajes y wellness' },
  {
    id: 'excursion',
    label: 'Excursión de 1 día (Ayutthaya / Tren del Mercado)',
  },
];

export const THAILAND_INTEREST_OPTIONS: Array<{
  id: ThailandInterest;
  label: string;
}> = [
  { id: 'bangkok', label: 'Bangkok a fondo' },
  { id: 'templos', label: 'Templos y cultura' },
  { id: 'street-food', label: 'Street food y mercados' },
  { id: 'playas', label: 'Playas e islas' },
  { id: 'norte', label: 'Norte / Chiang Mai' },
  { id: 'rooftops', label: 'Rooftops y noche' },
  { id: 'compras', label: 'Compras y masajes' },
];

export const BANGKOK_STEPS = [
  {
    id: 'duration',
    title: '¿Cuántos días estás en Bangkok?',
    hint: 'Elige duración y mes aproximado del viaje.',
  },
  {
    id: 'companion',
    title: '¿Con quién viajas?',
    hint: 'Así afinamos ritmo y tipo de planes.',
  },
  {
    id: 'style',
    title: 'Presupuesto, ritmo y experiencia',
    hint: 'Presupuesto diario, ritmo y si es tu primera vez.',
  },
  {
    id: 'stay',
    title: '¿En qué zona te alojas?',
    hint: 'Sirve para afinar BTS, MRT, barco y trayectos.',
  },
  {
    id: 'interests',
    title: '¿Qué priorizar en Bangkok?',
    hint: 'Puedes marcar varias. Ordenamos el plan por zonas.',
  },
  {
    id: 'note',
    title: '¿Algo más?',
    hint: 'Opcional: llegada, vegetariano, restricciones…',
  },
] as const;

export const THAILAND_STEPS = [
  {
    id: 'duration',
    title: '¿Cuántos días tienes?',
    hint: 'Elige duración y mes aproximado.',
  },
  {
    id: 'companion',
    title: '¿Con quién viajas?',
    hint: 'Así afinamos ritmo y tipo de planes.',
  },
  {
    id: 'style',
    title: 'Presupuesto, ritmo y experiencia',
    hint: 'Presupuesto diario, ritmo y si es tu primera vez.',
  },
  {
    id: 'interests',
    title: '¿Qué te apetece?',
    hint: 'Puedes marcar varias. Priorizamos las primeras.',
  },
  {
    id: 'return',
    title: '¿Desde dónde sale tu vuelo de vuelta?',
    hint: 'Dejamos ~24 h de margen en la ciudad de salida.',
  },
  {
    id: 'note',
    title: '¿Algo más?',
    hint: 'Opcional: ciudad de llegada o un deseo concreto.',
  },
] as const;

export const VALUE_INCLUDES = [
  'Ruta sin dar vueltas: días agrupados por zona (BTS, MRT, ferry, Grab)',
  'Mapa interactivo con pines, ruta del día y «Abrir en Google Maps» en cada stop',
  'Cómo llegar entre paradas + trucos locales y errores de novato a evitar',
  'Presupuesto orientativo diario en THB y € (alojamiento, comida, transporte, entradas)',
  'Plan B si llueve o hace demasiado calor',
  'Checklist guardada en el móvil + PDF listo para imprimir',
  'Teléfonos útiles (1155, 191, 1669, 199, BKK, DMK) y chuleta de aeropuertos',
  'Acceso permanente en Mis guías + email con enlace mágico',
] as const;

export const HERO_HIGHLIGHTS = [
  'Ruta sin dar vueltas',
  'Mapa + Google Maps',
  'Transporte real',
  'Presupuesto THB/€',
  'Plan B lluvia/calor',
  'Checklist + PDF',
] as const;

export const EXPERIENCE_OPTIONS: Array<{
  id: import('./types.ts').Experience;
  label: string;
}> = [
  { id: 'first', label: 'Primera vez en Tailandia' },
  { id: 'returning', label: 'Ya he estado / vuelvo' },
];

export const BANGKOK_EMERGENCY_PHONES: UsefulPhone[] = [
  {
    label: 'Policía Turística',
    number: '1155',
    note: '24 h, atención en inglés',
  },
  { label: 'Policía', number: '191' },
  { label: 'Emergencias médicas / ambulancia', number: '1669' },
  { label: 'Bomberos', number: '199' },
  { label: 'Aeropuerto Suvarnabhumi (BKK)', number: '02-132-1888' },
  { label: 'Aeropuerto Don Mueang (DMK)', number: '02-535-1111' },
];

export function stepsFor(mode: PlannerMode) {
  return mode === 'bangkok' ? BANGKOK_STEPS : THAILAND_STEPS;
}

export function durationOptionsFor(mode: PlannerMode) {
  return mode === 'bangkok' ? BANGKOK_DURATION_OPTIONS : THAILAND_DURATION_OPTIONS;
}

export function interestOptionsFor(mode: PlannerMode) {
  return mode === 'bangkok' ? BANGKOK_INTEREST_OPTIONS : THAILAND_INTEREST_OPTIONS;
}

export function daysFromDuration(mode: PlannerMode, duration: DurationChip): number {
  const opts = durationOptionsFor(mode);
  const hit = opts.find((d) => d.id === duration);
  return hit?.days ?? (mode === 'bangkok' ? 3 : 9);
}

export function labelForInterest(mode: PlannerMode, id: Interest): string {
  const opts = interestOptionsFor(mode);
  return opts.find((i) => i.id === id)?.label ?? id;
}

export function labelForStay(id: StayArea): string {
  return STAY_OPTIONS.find((s) => s.id === id)?.label ?? id;
}

export function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function defaultAnswers(mode: PlannerMode = 'bangkok'): import('./types.ts').TripAnswers {
  return {
    mode,
    duration: mode === 'bangkok' ? '3' : '8-10',
    month: 'Aún no lo sé',
    companion: 'pareja',
    budget: 'equilibrado',
    pace: 'equilibrado',
    experience: 'first',
    stayArea: 'unknown',
    returnFrom: 'bangkok',
    returnCity: '',
    interests: [],
    note: '',
  };
}
