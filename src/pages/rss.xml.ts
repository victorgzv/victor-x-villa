import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { SITE } from '../config/site.ts';

export async function GET(context: APIContext) {
  const allGuias = await getCollection('guias', ({ data }) => !data.draft);
  const paises = await getCollection('paises');
  
  const sortedGuias = allGuias.sort((a, b) => 
    b.data.published.getTime() - a.data.published.getTime()
  );
  
  return rss({
    title: `${SITE.name} — Publicaciones`,
    description: SITE.defaultDescription,
    site: context.site?.toString() || 'https://victorxvilla.netlify.app',
    items: sortedGuias.map((guia: any) => {
      const pais = paises.find((p: any) => p.id === guia.data.pais.id);
      return {
        title: guia.data.title,
        description: guia.data.excerpt,
        link: `/guias/${pais?.data.slug}/${guia.id}`,
        pubDate: guia.data.published,
      };
    }),
    customData: '<language>es-ES</language>',
  });
}
