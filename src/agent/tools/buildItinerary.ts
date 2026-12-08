import { z } from 'zod';
import { tool } from 'ai';

export const buildItineraryInputSchema = z.object({
  days: z.number().int().min(1).max(21).describe('Número de días del itinerario'),
  focus: z
    .string()
    .optional()
    .describe('Enfoque: templos, comida, barrios, día completo, etc.'),
  pace: z.enum(['relajado', 'equilibrado', 'intenso']).optional().default('equilibrado'),
  base: z
    .string()
    .optional()
    .default('Bangkok')
    .describe('Ciudad base o región (p. ej. Bangkok, norte de Tailandia)'),
});

/**
 * Sketch: returns a structured itinerary skeleton the model can expand.
 * Disabled unless TOOLS_ENABLED — the model already plans well without tools.
 */
export const buildItinerary = tool({
  description:
    'Genera un esqueleto de itinerario día a día (sin precios ni horarios inventados) para Bangkok o Tailandia.',
  inputSchema: buildItineraryInputSchema,
  execute: async ({ days, focus, pace = 'equilibrado', base = 'Bangkok' }) => {
    const daysOut = Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      return {
        day,
        title: `Día ${day} en ${base}`,
        morning: 'Bloque mañana (definir según foco; sin inventar horarios exactos)',
        afternoon: 'Bloque tarde',
        evening: 'Bloque noche / cena de barrio',
        notes: [
          pace === 'relajado' ? 'Ritmo suave: deja huecos para el calor.' : null,
          pace === 'intenso' ? 'Ritmo alto: prioriza 2–3 anclas y transporte eficiente.' : null,
          focus ? `Prioriza: ${focus}` : null,
          'Confirma horarios y precios en fuentes oficiales el mismo día.',
        ].filter(Boolean),
      };
    });

    return {
      base,
      days: daysOut,
      disclaimer:
        'Esqueleto orientativo. No incluye precios ni horarios inventados; verifica en destino.',
    };
  },
});
