import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://victorvilla.com',
  integrations: [sitemap()],
  output: 'static',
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
