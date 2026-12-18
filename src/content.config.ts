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
    /** Spanish alt text describing the actual cover photo. */
    coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
    published: z.date(),
    updated: z.date().optional(),
    metaDescription: z.string().optional(),
    keywords: z.array(z.string()).optional(),
    faq: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        })
      )
      .optional(),
    gyg: z
      .object({
        query: z.string(),
        links: z.array(
          z.object({
            title: z.string(),
            url: z.string(),
          })
        ),
      })
      .optional(),
  }),
});

/** Instagram API may omit fields or send null; coerce to trimmed strings for the site. */
const reelText = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => (value ?? '').trim());

/** Optional curated thematic tags — empty/missing stays compatible with legacy reel JSON. */
const reelStringList = z
  .union([z.array(z.union([z.string(), z.null(), z.undefined()])), z.null(), z.undefined()])
  .transform((value) => {
    if (!value) return undefined;
    const cleaned = value
      .map((item) => (item ?? '').trim())
      .filter(Boolean);
    return cleaned.length > 0 ? cleaned : undefined;
  });

const reelsCollection = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/reels' }),
  schema: z.object({
    id: z.coerce.string().min(1),
    permalink: reelText,
    caption: reelText,
    transcript: reelText,
    timestamp: reelText,
    thumbnailPath: reelText,
    /** Short thematic title for search (not the raw Instagram caption). */
    title: reelText.optional(),
    /** What the Reel is genuinely about (themes, activities, categories). */
    topics: reelStringList,
    /** Destinations, venues, neighborhoods, regions. */
    places: reelStringList,
    /** Extra search terms; avoid incidental caption verbs/stop-words. */
    keywords: reelStringList,
    /** One-sentence thematic summary in Spanish. */
    summary: reelText.optional(),
  }),
});

export const collections = {
  paises: paisesCollection,
  categorias: categoriasCollection,
  guias: guiasCollection,
  reels: reelsCollection,
};
