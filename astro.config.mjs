import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://cebistats.com',
  trailingSlash: 'never',
  // Pages statiques par défaut ; seules /suivi, /gestion/… et /api/suivi/… passent par le serveur
  adapter: vercel(),
  redirects: { '/sitemap.xml': '/sitemap-index.xml' },
  // Contrôle d'origine fait par le suivi lui-même (src/lib/suivi/securite.js, memeOrigine) :
  // celui d'Astro compare à l'adresse interne de la fonction et refuse à tort les formulaires sur Vercel.
  security: { checkOrigin: false },
  integrations: [
    // Adresses sans barre finale, identiques aux balises canonical des pages
    sitemap({
      // Pages de suivi exclues : réservées aux clients, non indexées
      filter: (page) => !/\/(suivi|gestion|api)(\/|$)/.test(new URL(page).pathname),
      serialize: (item) => {
        const u = new URL(item.url);
        if (u.pathname !== '/' && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
        return { ...item, url: u.href };
      },
    }),
  ],
});
