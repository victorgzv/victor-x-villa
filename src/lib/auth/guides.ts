import type { FullItinerary, TripAnswers } from '../planner/types.ts';
import { kvGetJson, kvListKeys, kvSetJson } from '../store/kv.ts';
import { STORE_GUIDES, type GuideRecord } from './types.ts';

function titleFor(answers: TripAnswers, days: number): string {
  if (answers.mode === 'bangkok') {
    return `Guía Bangkok · ${days} días`;
  }
  return `Ruta Tailandia · ${days} días`;
}

export async function createGuide(input: {
  userId: string;
  sessionId: string;
  answers: TripAnswers;
  itinerary: FullItinerary;
  previewMode: boolean;
}): Promise<GuideRecord> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const record: GuideRecord = {
    id,
    userId: input.userId,
    title: titleFor(input.answers, input.itinerary.days.length),
    mode: input.answers.mode,
    sessionId: input.sessionId,
    answers: input.answers,
    itinerary: input.itinerary,
    previewMode: input.previewMode,
    createdAt: now,
    updatedAt: now,
  };
  await kvSetJson(STORE_GUIDES, id, record);
  await kvSetJson(STORE_GUIDES, `user:${input.userId}:${id}`, {
    guideId: id,
    createdAt: now,
  });
  return record;
}

export async function getGuide(id: string): Promise<GuideRecord | null> {
  return kvGetJson<GuideRecord>(STORE_GUIDES, id);
}

export async function listGuidesForUser(userId: string): Promise<GuideRecord[]> {
  const keys = await kvListKeys(STORE_GUIDES, `user:${userId}:`);
  const guides: GuideRecord[] = [];
  for (const key of keys) {
    const meta = await kvGetJson<{ guideId: string }>(STORE_GUIDES, key);
    if (!meta?.guideId) continue;
    const g = await getGuide(meta.guideId);
    if (g) guides.push(g);
  }
  guides.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return guides;
}
