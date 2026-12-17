import { STORAGE_PREFIX } from './constants.ts';
import type { FullItinerary, TripAnswers } from './types.ts';

const ANSWERS_KEY = `${STORAGE_PREFIX}answers`;

export function saveAnswers(answers: TripAnswers): void {
  try {
    localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
  } catch {
    /* ignore quota */
  }
}

export function loadAnswers(): TripAnswers | null {
  try {
    const raw = localStorage.getItem(ANSWERS_KEY);
    return raw ? (JSON.parse(raw) as TripAnswers) : null;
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
