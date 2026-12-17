import { z } from 'zod';
import type { TripAnswers } from './types.ts';
import { NOTE_MAX_CHARS } from './constants.ts';

export const tripAnswersSchema = z.object({
  duration: z.enum(['5-7', '8-10', '11-14', '15+']),
  month: z.string().max(40).default('Aún no lo sé'),
  companion: z.enum(['solo', 'pareja', 'amigos', 'familia']),
  budget: z.enum(['economico', 'equilibrado', 'confort']),
  pace: z.enum(['relajado', 'equilibrado', 'a-tope']),
  interests: z
    .array(
      z.enum([
        'bangkok',
        'templos',
        'street-food',
        'playas',
        'norte',
        'rooftops',
        'compras',
      ]),
    )
    .max(7)
    .default([]),
  note: z.string().max(NOTE_MAX_CHARS).default(''),
});

export function parseTripAnswers(input: unknown): TripAnswers {
  return tripAnswersSchema.parse(input);
}
