import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://cebistats.com',
  trailingSlash: 'never',
  integrations: [
    // Adresses sans barre finale, identiques aux balises canonical des pages
    sitemap({
      // Pages de suivi exclues : réservées aux clients, non indexées
      filter: (page) => !/\/suivi/.test(page),
      serialize: (item) => {
        const u = new URL(item.url);
        if (u.pathname !== '/' && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
        return { ...item, url: u.href };
      },
    }),
  ],
});
