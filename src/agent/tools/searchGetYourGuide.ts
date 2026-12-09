import { z } from 'zod';
import { tool } from 'ai';
import { searchGygActivities } from '../gygCatalog.ts';

export const searchGetYourGuideInputSchema = z.object({
  query: z
    .string()
    .min(2)
    .describe(
      'Destino o actividad en español (p. ej. «templos Bangkok», «Chiang Mai», «Ayutthaya», «Chinatown»)',
    ),
  limit: z.number().int().min(1).max(6).optional().default(4),
});

/** Search Victor's GetYourGuide affiliate activity list. Always available. */
export const searchGetYourGuide = tool({
  description:
    'Busca actividades y tours de GetYourGuide con enlaces de afiliado de Explora Bangkok. Úsala cuando el usuario pide tours, entradas, excursiones o actividades.',
  inputSchema: searchGetYourGuideInputSchema,
  execute: async ({ query, limit = 4 }) => {
    const results = searchGygActivities(query, limit).map((a) => ({
      id: a.id,
      title: a.title,
      url: a.url,
      provider: a.provider,
      discount: a.discount ?? null,
      code: a.code ?? null,
      kind: 'getyourguide' as const,
    }));

    return {
      results,
      query,
      disclosure:
        'Enlaces de afiliado GetYourGuide (partner DFRNJSB). Si reserva por ellos, Víctor recibe comisión sin coste extra. Código VICTORXVILLA5 = 5 % cuando aplique.',
    };
  },
});
