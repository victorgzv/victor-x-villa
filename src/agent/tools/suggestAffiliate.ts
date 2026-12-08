import { z } from 'zod';
import { tool } from 'ai';
import { AFFILIATE_CATALOG } from '../catalog.ts';

export const suggestAffiliateInputSchema = z.object({
  need: z
    .enum(['esim', 'insurance', 'tours', 'activities', 'transport'])
    .describe('Tipo de necesidad del usuario'),
});

/** Sketch: pick at most one affiliate offer for a need. Disabled unless TOOLS_ENABLED. */
export const suggestAffiliate = tool({
  description:
    'Devuelve como máximo una oferta de afiliado del catálogo que encaje con la necesidad. Respeta el código de descuento y las notas de uso personal.',
  inputSchema: suggestAffiliateInputSchema,
  execute: async ({ need }) => {
    const offer = AFFILIATE_CATALOG.find((a) => a.category === need) ?? null;
    if (!offer) {
      return { offer: null, note: 'No hay afiliado para esa categoría.' };
    }
    return {
      offer: {
        id: offer.id,
        name: offer.name,
        url: offer.url,
        discount: offer.discount ?? null,
        code: offer.code ?? null,
        personalUseClaim: offer.personalUseClaim,
        whenToSuggest: offer.whenToSuggest,
      },
      reminder:
        'Como máximo una sugerencia comercial por respuesta; nunca al inicio; menciona el código si existe.',
    };
  },
});
