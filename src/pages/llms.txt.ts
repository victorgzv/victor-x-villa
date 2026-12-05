import { getCollection } from 'astro:content';

export async function GET() {
  const allGuias = await getCollection('guias', ({ data }) => !data.draft);
  const paises = await getCollection('paises');
  const categorias = await getCollection('categorias');
  
  const sortedGuias = allGuias.sort((a, b) => 
    b.data.published.getTime() - a.data.published.getTime()
  );
  
  const siteUrl = (import.meta.env.SITE || 'https://victorxvilla.netlify.app').replace(/\/$/, '');
  
  let content = `# Victor Villa - Guías para vivir en Tailandia

> Guías completas para vivir en Tailandia y otros destinos del Sudeste Asiático
> Autor: Victor Villa
> Instagram: @victorxvilla

## Sobre este sitio

Victor Villa es un creador español viviendo en Bangkok, Tailandia. Este sitio ofrece guías prácticas
basadas en experiencia real para ayudar a personas que quieren vivir, trabajar o viajar en el 
Sudeste Asiático, con especial énfasis en Tailandia.

## Sobre el autor

Victor Gonzalez es un español viviendo en Bangkok desde noviembre de 2024. Ingeniero de software 
especializado en desarrollo web de e-commerce y agentes de IA. Comparte su experiencia viviendo en 
Tailandia en Instagram (@victorxvilla), TikTok (@victorxvilla_) y YouTube. Antes de mudarse a Bangkok, 
vivió cerca de 10 años en Irlanda (sobre todo en Dublín) y viajó por Tailandia durante unos tres años. 
Escribe guías prácticas en español sobre Tailandia desde la perspectiva de alguien que vive allí, 
no desde una agencia de viajes.

Más información: ${siteUrl}/sobre-mi/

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
