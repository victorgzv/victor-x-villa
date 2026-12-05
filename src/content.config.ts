import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const paisesCollection = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/paises' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    intro: z.string(),
    cover: z.string().optional(),
    order: z.number(),
  }),
});

const categoriasCollection = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/categorias' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
  }),
});

const guiasCollection = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guias' }),
  schema: z.object({
    title: z.string(),
    pais: reference('paises'),
    categoria: reference('categorias'),
    excerpt: z.string(),
    cover: z.string().optional(),
    draft: z.boolean().default(false),
    published: z.date(),
    updated: z.date().optional(),
    metaDescription: z.string().optional(),
  }),
});

export const collections = {
  paises: paisesCollection,
  categorias: categoriasCollection,
  guias: guiasCollection,
};
