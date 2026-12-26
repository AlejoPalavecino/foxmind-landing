// @ts-check
import { defineConfig } from 'astro/config';

// En GitHub Pages el sitio vive en una subcarpeta (/<repo>/). El workflow de publicación pasa
// SITE_URL y BASE_PATH; en local quedan vacíos y el sitio funciona en la raíz.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
