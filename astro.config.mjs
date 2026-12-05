import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { rehypeGyg } from './src/lib/rehype-gyg.ts';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://victorxvilla.netlify.app',
  integrations: [sitemap()],
  output: 'static',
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
