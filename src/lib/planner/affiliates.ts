import { AFFILIATE_CATALOG } from '../../agent/catalog.ts';

export interface PlannerAffiliate {
  id: string;
  name: string;
  blurb: string;
  url: string;
  discount?: string;
  code?: string;
}

/**
 * Natural affiliate recommendations for the unlocked itinerary page.
 * IATI: never claim Victor personally uses it (personalUseClaim: false in catalog).
 */
export function plannerAffiliates(): PlannerAffiliate[] {
  const byId = Object.fromEntries(AFFILIATE_CATALOG.map((a) => [a.id, a]));

  const rows: Array<{
    id: string;
    blurb: string;
    fallbackUrl?: string;
  }> = [
    {
      id: 'iati',
      blurb: 'Seguro de viaje con descuento para lectores de Explora Bangkok.',
    },
    {
      id: 'saily',
      blurb: 'eSIM para datos en Tailandia: Grab, mapas y WhatsApp desde el aterrizaje.',
    },
    {
      id: 'getyourguide-bangkok',
      blurb: 'Tours y entradas en Bangkok y el resto del país.',
    },
    {
      id: 'tu-guia-en-tailandia',
      blurb: 'Tours en español por Tailandia. Menciona el código al reservar.',
      fallbackUrl: 'https://www.google.com/search?q=Tu+Gu%C3%ADa+en+Tailandia+tours',
    },
    {
      id: '12go',
      blurb: 'Trenes, buses y ferris entre ciudades e islas.',
    },
  ];

  return rows.map((row) => {
    const a = byId[row.id];
    return {
      id: row.id,
      name: a?.name ?? row.id,
      blurb: row.blurb,
      url: a?.url || row.fallbackUrl || '#',
      discount: a?.discount,
      code: a?.code,
    };
  });
}
