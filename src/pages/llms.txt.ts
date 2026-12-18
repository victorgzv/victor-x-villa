import { getCollection } from 'astro:content';
import { SITE } from '../config/site.ts';

export async function GET() {
  const allGuias = await getCollection('guias', ({ data }) => !data.draft);
  const paises = await getCollection('paises');
  const categorias = await getCollection('categorias');

  const sortedGuias = allGuias.sort(
    (a, b) => b.data.published.getTime() - a.data.published.getTime(),
  );

  const siteUrl = (import.meta.env.SITE || 'https://victorxvilla.netlify.app').replace(/\/$/, '');

  let content = `# ${SITE.name}

> ${SITE.defaultDescription}
> Marca editorial: ${SITE.name}
> Instagram: ${SITE.brandInstagramHandle}

## Sobre este sitio

${SITE.name} es un sitio en español (España) sobre Bangkok y Tailandia: actualidad, itinerarios,
mapas y publicaciones prácticas. Las URLs de archivo están bajo /guias/ por compatibilidad.

## Sobre la marca

${SITE.name} publica guías prácticas e itinerarios actualizados en español para viajar por Bangkok
y Tailandia. Enfoque útil y profesional.

Más información: ${siteUrl}/sobre-mi/

`;

  if (categorias.length > 0) {
    content += `\n## Categorías de publicaciones\n\n`;
    categorias.forEach((cat: any) => {
      content += `- ${cat.data.title}\n`;
    });
  }

  content += `\n## Todas las publicaciones\n\n`;

  sortedGuias.forEach((guia: any) => {
    const pais = paises.find((p: any) => p.id === guia.data.pais.id);
    content += `- [${guia.data.title}](${siteUrl}/guias/${pais?.data.slug}/${guia.id}/): ${guia.data.excerpt}\n`;
  });

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}