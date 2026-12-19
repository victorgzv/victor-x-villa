import { STORAGE_PREFIX, defaultAnswers } from './constants.ts';
import type { FullItinerary, PlannerMode, TripAnswers } from './types.ts';

const ANSWERS_KEY = `${STORAGE_PREFIX}answers`;

export function saveAnswers(answers: TripAnswers): void {
  try {
    localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
  } catch {
    /* ignore */
  }
}

export function loadAnswers(): TripAnswers | null {
  try {
    const raw = localStorage.getItem(ANSWERS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TripAnswers>;
    const mode: PlannerMode = parsed.mode === 'thailand' ? 'thailand' : 'bangkok';
    const base = defaultAnswers(mode);
    return {
      ...base,
      ...parsed,
      mode,
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      returnFrom: parsed.returnFrom === 'other' ? 'other' : 'bangkok',
      returnCity: parsed.returnCity ?? '',
      stayArea: parsed.stayArea ?? 'unknown',
      experience: parsed.experience === 'returning' ? 'returning' : 'first',
      note: parsed.note ?? '',
    };
  } catch {
    return null;
  }
}

export function saveItinerary(sessionId: string, itinerary: FullItinerary): void {
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}itinerary:${sessionId}`,
      JSON.stringify(itinerary),
    );
  } catch {
    /* ignore */
  }
}

export function loadItinerary(sessionId: string): FullItinerary | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}itinerary:${sessionId}`);
    return raw ? (JSON.parse(raw) as FullItinerary) : null;
  } catch {
    return null;
  }
}

export function saveChecklist(
  guideKey: string,
  checklist: Record<string, boolean>,
): void {
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}checklist:${guideKey}`,
      JSON.stringify(checklist),
    );
  } catch {
    /* ignore */
  }
}

export function loadChecklist(guideKey: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}checklist:${guideKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
