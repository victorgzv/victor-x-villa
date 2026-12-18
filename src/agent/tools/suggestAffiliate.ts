import { z } from 'zod';
import { tool } from 'ai';
import { AFFILIATE_CATALOG } from '../catalog.ts';

export const suggestAffiliateInputSchema = z.object({
  need: z
    .enum(['esim', 'insurance', 'tours', 'activities', 'transport', 'any'])
    .describe(
      'Tipo de necesidad del usuario. Usa «any» para listar afiliados relevantes al viaje en general.',
    ),
  query: z
    .string()
    .optional()
    .describe('Contexto opcional (destino, producto) para filtrar'),
});

function matchQuery(hay: string, query?: string): boolean {
  if (!query?.trim()) return true;
  const tokens = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/\s+/)
    .filter((t) => t.length > 2);
  if (tokens.length === 0) return true;
  const h = hay.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return tokens.some((t) => h.includes(t));
}

/** Return affiliate offers from Victor's catalog. Always available. */
export const suggestAffiliate = tool({
  description:
    'Devuelve ofertas de afiliado del catálogo de Explora Bangkok (eSIM, seguro, tours en español, transporte, GetYourGuide). Úsala cuando encaje eSIM, seguro, 12Go, Tu Guía en Tailandia u otras reservas comerciales.',
  inputSchema: suggestAffiliateInputSchema,
  execute: async ({ need, query }) => {
    const pool =
      need === 'any'
        ? AFFILIATE_CATALOG
        : AFFILIATE_CATALOG.filter((a) => a.category === need);

    const offers = pool
      .filter((a) =>
        matchQuery(`${a.name} ${a.description} ${a.whenToSuggest} ${a.category}`, query),
      )
      .slice(0, 4)
      .map((offer) => ({
        id: offer.id,
        title: offer.name,
        url: offer.url || null,
        discount: offer.discount ?? null,
        code: offer.code ?? null,
        personalUseClaim: offer.personalUseClaim,
        category: offer.category,
        kind: 'affiliate' as const,
        note: offer.whenToSuggest,
      }));

    if (offers.length === 0) {
      return {
        results: [],
        note: 'No hay afiliado para esa categoría. Prueba searchGetYourGuide para actividades.',
      };
    }

    return {
      results: offers,
      disclosure:
        'Algunos enlaces son de afiliado: si reservas a través de ellos, Explora Bangkok recibe una pequeña comisión sin coste extra para ti. Menciona códigos de descuento cuando existan. No inventes URLs vacías.',
      reminder:
        'No abras la respuesta con la oferta comercial. En el texto, resume y deja que las tarjetas del chat muestren los enlaces.',
    };
  },
});
