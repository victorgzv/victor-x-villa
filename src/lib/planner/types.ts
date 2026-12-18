/** Dual-mode Planificador: Solo Bangkok | Ruta por Tailandia → 5 € unlock. */

export type PlannerMode = 'bangkok' | 'thailand';

export type BangkokDuration = '2' | '3' | '4' | '5+';
export type ThailandDuration = '5-7' | '8-10' | '11-14' | '15+';
export type DurationChip = BangkokDuration | ThailandDuration;

export type Companion = 'solo' | 'pareja' | 'amigos' | 'familia';
export type Budget = 'economico' | 'equilibrado' | 'confort';
export type Pace = 'relajado' | 'equilibrado' | 'a-tope';
export type Experience = 'first' | 'returning';
export type StayArea =
  | 'unknown'
  | 'sukhumvit'
  | 'silom'
  | 'riverside'
  | 'siam'
  | 'old-town';
export type ReturnFrom = 'bangkok' | 'other';

export type BangkokInterest =
  | 'templos'
  | 'street-food'
  | 'cafes'
  | 'rooftops'
  | 'compras'
  | 'masajes'
  | 'excursion';

export type ThailandInterest =
  | 'bangkok'
  | 'templos'
  | 'street-food'
  | 'playas'
  | 'norte'
  | 'rooftops'
  | 'compras';

export type Interest = BangkokInterest | ThailandInterest;

export type TimeSlot = 'morning' | 'midday' | 'afternoon' | 'evening';

export interface TripAnswers {
  mode: PlannerMode;
  duration: DurationChip;
  month: string;
  companion: Companion;
  budget: Budget;
  pace: Pace;
  experience: Experience;
  /** Bangkok mode: hotel zone for BTS/MRT/boat logistics. */
  stayArea: StayArea;
  /** Thailand mode: international return departure. */
  returnFrom: ReturnFrom;
  returnCity: string;
  interests: Interest[];
  note: string;
}

export interface GuideLink {
  title: string;
  url: string;
}

/** One time-block stop with actionable logistics. */
export interface DayBlock {
  title: string;
  activities: string[];
  tip?: string;
  mapsQuery?: string;
  /** Realistic duration in minutes. */
  durationMins?: number;
  /** How to reach this stop from the previous one. */
  howToGetThere?: string;
  /** Insider tip / what to avoid. */
  localTip?: string;
  avoid?: string;
  /** Nearby food/drink suggestion. */
  food?: string;
  lat?: number;
  lng?: number;
  slot?: TimeSlot;
}

export interface BudgetRange {
  min: number;
  max: number;
}

export interface ItineraryDay {
  day: number;
  title: string;
  /** Zones (Bangkok) or city focus labels — shown unblurred in preview. */
  zones: string[];
  city: string;
  morning: DayBlock;
  midday?: DayBlock;
  afternoon: DayBlock;
  evening: DayBlock;
  tips: string[];
  transport?: string;
  /** Plan B if rain / extreme heat. */
  planB?: string;
  /** Orientative daily spend for this day. */
  dailyBudgetEur?: BudgetRange;
  dailyBudgetThb?: BudgetRange;
  guideLinks?: GuideLink[];
}

export interface RouteStop {
  city: string;
  nights: number;
  highlight?: string;
  isReturnBuffer?: boolean;
  day?: number;
  title?: string;
  zones?: string[];
}

export interface StayRecommendation {
  zones: string[];
  blurb: string;
  guideUrl: string;
}

export interface TripBlueprint {
  days: number;
  tripTitle: string;
  route: RouteStop[];
  dailyBudgetEur: BudgetRange;
  dailyBudgetThb: BudgetRange;
  stayRecommendation: StayRecommendation;
  summary: string;
  /** Mode-specific planning note (zones logistics or 24h return buffer). */
  bufferNote: string;
  day1: ItineraryDay;
  lockedDays: Array<{
    day: number;
    title: string;
    city: string;
    zones: string[];
    stopCount: number;
  }>;
}

export interface RelatedSource {
  type: 'guide' | 'reel';
  title: string;
  url: string;
  excerpt: string;
}

export interface FullItinerary {
  days: ItineraryDay[];
  route: RouteStop[];
  tripTitle: string;
  dailyBudgetEur: BudgetRange;
  dailyBudgetThb: BudgetRange;
  stayRecommendation: StayRecommendation;
  summary: string;
  checklist: string[];
  answers: TripAnswers;
  generatedAt: string;
  source: 'ai' | 'deterministic' | 'preview';
  sessionId?: string;
  /** Retrieved Explora Bangkok guides & Reels grounding this plan. */
  relatedSources?: RelatedSource[];
}

export interface PlannerStatus {
  stripeConfigured: boolean;
  openaiConfigured: boolean;
  previewMode: boolean;
  model: string;
  authenticated?: boolean;
  user?: { id: string; email: string; name: string } | null;
  googleConfigured?: boolean;
  emailConfigured?: boolean;
}

export interface UsefulPhone {
  label: string;
  number: string;
  note?: string;
}
