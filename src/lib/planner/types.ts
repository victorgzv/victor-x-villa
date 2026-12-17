/** Shared types for the Planificador con IA (chip questionnaire → 5 € unlock). */

export type DurationChip = '5-7' | '8-10' | '11-14' | '15+';
export type Companion = 'solo' | 'pareja' | 'amigos' | 'familia';
export type Budget = 'economico' | 'equilibrado' | 'confort';
export type Pace = 'relajado' | 'equilibrado' | 'a-tope';
export type Interest =
  | 'bangkok'
  | 'templos'
  | 'street-food'
  | 'playas'
  | 'norte'
  | 'rooftops'
  | 'compras';

export interface TripAnswers {
  duration: DurationChip;
  month: string;
  companion: Companion;
  budget: Budget;
  pace: Pace;
  interests: Interest[];
  note: string;
}

export interface GuideLink {
  title: string;
  url: string;
}

export interface DayBlock {
  title: string;
  activities: string[];
  tip?: string;
  mapsQuery?: string;
}

export interface ItineraryDay {
  day: number;
  title: string;
  city: string;
  morning: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips: string[];
  transport?: string;
  guideLinks?: GuideLink[];
}

export interface RouteStop {
  city: string;
  nights: number;
}

export interface TripBlueprint {
  days: number;
  route: RouteStop[];
  dailyBudgetEur: { min: number; max: number };
  summary: string;
  day1: ItineraryDay;
  lockedDays: Array<{ day: number; title: string; city: string }>;
}

export interface FullItinerary {
  days: ItineraryDay[];
  route: RouteStop[];
  dailyBudgetEur: { min: number; max: number };
  summary: string;
  checklist: string[];
  answers: TripAnswers;
  generatedAt: string;
  source: 'ai' | 'deterministic' | 'preview';
  sessionId?: string;
}

export interface PlannerStatus {
  stripeConfigured: boolean;
  openaiConfigured: boolean;
  previewMode: boolean;
  model: string;
}
