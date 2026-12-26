import { z } from 'zod';
import type { TripAnswers } from './types.ts';
import { NOTE_MAX_CHARS, RETURN_CITY_MAX_CHARS } from './constants.ts';

const bangkokInterest = z.enum([
  'templos',
  'street-food',
  'cafes',
  'rooftops',
  'compras',
  'masajes',
  'excursion',
]);

const thailandInterest = z.enum([
  'bangkok',
  'templos',
  'street-food',
  'playas',
  'norte',
  'rooftops',
  'compras',
]);

export const tripAnswersSchema = z
  .object({
    mode: z.enum(['bangkok', 'thailand']).default('bangkok'),
    duration: z.string(),
    month: z.string().max(40).default('Aún no lo sé'),
    companion: z.enum(['solo', 'pareja', 'amigos', 'familia']),
    budget: z.enum(['economico', 'equilibrado', 'confort']),
    pace: z.enum(['relajado', 'equilibrado', 'a-tope']),
    experience: z.enum(['first', 'returning']).default('first'),
    stayArea: z
      .enum(['unknown', 'sukhumvit', 'silom', 'riverside', 'siam', 'old-town'])
      .default('unknown'),
    returnFrom: z.enum(['bangkok', 'other']).default('bangkok'),
    returnCity: z.string().max(RETURN_CITY_MAX_CHARS).default(''),
    interests: z.array(z.string()).max(7).default([]),
    note: z.string().max(NOTE_MAX_CHARS).default(''),
  })
  .superRefine((val, ctx) => {
    if (val.mode === 'bangkok') {
      if (!['2', '3', '4', '5+'].includes(val.duration)) {
        ctx.addIssue({ code: 'custom', message: 'Duración de Bangkok no válida.', path: ['duration'] });
      }
      for (const [i, interest] of val.interests.entries()) {
        if (!bangkokInterest.safeParse(interest).success) {
          ctx.addIssue({
            code: 'custom',
            message: 'Interés de Bangkok no válido.',
            path: ['interests', i],
          });
        }
      }
    } else {
      if (!['5-7', '8-10', '11-14', '15+'].includes(val.duration)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Duración de Tailandia no válida.',
          path: ['duration'],
        });
      }
      for (const [i, interest] of val.interests.entries()) {
        if (!thailandInterest.safeParse(interest).success) {
          ctx.addIssue({
            code: 'custom',
            message: 'Interés de Tailandia no válido.',
            path: ['interests', i],
          });
        }
      }
      if (val.returnFrom === 'other' && !val.returnCity.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'Indica la ciudad o aeropuerto de vuelta.',
          path: ['returnCity'],
        });
      }
    }
  });

export function parseTripAnswers(input: unknown): TripAnswers {
  const parsed = tripAnswersSchema.parse(input);
  return {
    mode: parsed.mode,
    duration: parsed.duration as TripAnswers['duration'],
    month: parsed.month,
    companion: parsed.companion,
    budget: parsed.budget,
    pace: parsed.pace,
    experience: parsed.experience,
    stayArea: parsed.stayArea,
    returnFrom: parsed.returnFrom,
    returnCity: parsed.returnFrom === 'bangkok' ? '' : parsed.returnCity.trim(),
    interests: parsed.interests as TripAnswers['interests'],
    note: parsed.note,
  };
}
