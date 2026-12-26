import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import netlify from '@astrojs/netlify';
import { unified } from '@astrojs/markdown-remark';
import { rehypeGyg } from './src/lib/rehype-gyg.ts';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://victorxvilla.netlify.app',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/admin') &&
        !page.includes('/api/') &&
        !page.includes('/cuenta') &&
        !page.includes('/guia/'),
    }),
    react(),
  ],
  // Static by default; API routes opt into SSR with `export const prerender = false`.
  output: 'static',
  adapter: netlify(),
  // Avoid auto Netlify Blobs sessions in local/edge emulation (chat uses its own rate-limit store).
  session: false,
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeGyg],
    }),
  },
  build: {
    inlineStylesheets: 'always',
    assets: '_astro',
  },
  compressHTML: true,
  vite: {
    build: {
      cssCodeSplit: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1000,
    },
    ssr: {
      noExternal: ['@fontsource-variable/inter'],
    },
  },
});
