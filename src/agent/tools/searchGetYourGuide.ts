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
  limit: z.number().int().min(1).max(3).optional().default(3),
});

/** Search Victor's GetYourGuide affiliate activity list. Always available. */
export const searchGetYourGuide = tool({
  description:
    'Busca 2–3 actividades GetYourGuide muy relevantes a la consulta (enlaces de afiliado). Si piden food tours, solo comida; no mezcles templos u otros destinos.',
  inputSchema: searchGetYourGuideInputSchema,
  execute: async ({ query, limit = 3 }) => {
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
        'Enlaces de afiliado GetYourGuide (partner DFRNJSB). Si reserva por ellos, Explora Bangkok recibe comisión sin coste extra. Código VICTORXVILLA5 = 5 % cuando aplique.',
    };
  },
});
