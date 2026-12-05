import { getCollection } from 'astro:content';

export async function GET() {
  const allGuias = await getCollection('guias', ({ data }) => !data.draft);
  const paises = await getCollection('paises');
  const categorias = await getCollection('categorias');
  
  const sortedGuias = allGuias.sort((a, b) => 
    b.data.published.getTime() - a.data.published.getTime()
  );
  
  const siteUrl = (import.meta.env.SITE || 'https://victor-x-villa.netlify.app').replace(/\/$/, '');
  
  let content = `# Victor Villa - Guías para vivir en Tailandia

> Guías completas para vivir en Tailandia y otros destinos del Sudeste Asiático
> Autor: Victor Villa
> Instagram: @victorxvilla

## Sobre este sitio

Victor Villa es un creador español viviendo en Bangkok, Tailandia. Este sitio ofrece guías prácticas
basadas en experiencia real para ayudar a personas que quieren vivir, trabajar o viajar en el 
Sudeste Asiático, con especial énfasis en Tailandia.

## Países cubiertos

`;

  paises.forEach((pais: any) => {
    content += `- ${pais.data.title}: ${siteUrl}/guias/${pais.data.slug}\n`;
  });

  content += `\n## Categorías de guías\n\n`;

  categorias.forEach((cat: any) => {
    content += `- ${cat.data.title}\n`;
  });

  content += `\n## Todas las guías\n\n`;

  sortedGuias.forEach((guia: any) => {
    const pais = paises.find((p: any) => p.id === guia.data.pais.id);
    const categoria = categorias.find((c: any) => c.id === guia.data.categoria.id);
    
    content += `### ${guia.data.title}\n`;
    content += `Categoría: ${categoria?.data.title}\n`;
    content += `País: ${pais?.data.title}\n`;
    content += `URL: ${siteUrl}/guias/${pais?.data.slug}/${guia.id}\n`;
    content += `Descripción: ${guia.data.excerpt}\n`;
    content += `Publicado: ${guia.data.published.toISOString().split('T')[0]}\n\n`;
  });

  content += `## Contacto

Instagram: https://www.instagram.com/victorxvilla/
Sitio web: ${siteUrl}

---
Última actualización: ${new Date().toISOString().split('T')[0]}
`;

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
