import { z } from 'zod';
import { tool } from 'ai';
import { SITE_GUIDES } from '../catalog.ts';

export const searchGuidesInputSchema = z.object({
  query: z
    .string()
    .min(2)
    .describe('Consulta en español sobre un tema de Bangkok o Tailandia'),
  limit: z.number().int().min(1).max(8).optional().default(5),
});

/** Sketch: search published site guides by topic keywords. Disabled unless TOOLS_ENABLED. */
export const searchGuides = tool({
  description:
    'Busca guías publicadas en Explora Bangkok relevantes para la consulta del usuario.',
  inputSchema: searchGuidesInputSchema,
  execute: async ({ query, limit = 5 }) => {
    const tokens = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    const scored = SITE_GUIDES.map((guide) => {
      const hay = `${guide.title} ${guide.topics.join(' ')} ${guide.id}`.toLowerCase();
      const score = tokens.reduce((acc, t) => (hay.includes(t) ? acc + 1 : acc), 0);
      return { guide, score };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ guide }) => ({
        id: guide.id,
        title: guide.title,
        url: guide.url,
        topics: guide.topics,
      }));

    return { results: scored, query };
  },
});
