// Français et anglais : adresses des pages traduites et petits outils de traduction.
// Les outils, le blog et le suivi de projet n'existent qu'en français.

// Adresse française → adresse anglaise
export const paires = {
  '/': '/en',
  '/services': '/en/services',
  '/tarifs': '/en/pricing',
  '/tableaux-de-bord': '/en/dashboards',
  '/realisations': '/en/projects',
  '/a-propos': '/en/about',
  '/contact': '/en/contact',
  '/analyse-statistique-abidjan': '/en/statistical-analysis-abidjan',
  '/mentions-legales': '/en/legal-notice',
  '/confidentialite': '/en/privacy',
};
const versFr = Object.fromEntries(Object.entries(paires).map(([fr, en]) => [en, fr]));

const propre = (chemin) => chemin.replace(/\/$/, '') || '/';

/** Langue d'une page d'après son adresse. */
export const langueDe = (chemin) => (/^\/en(\/|$)/.test(chemin) ? 'en' : 'fr');

/** Adresses de la page dans chaque langue, ou null si elle n'existe qu'en français. */
export function versions(chemin) {
  const p = propre(chemin);
  if (paires[p]) return { fr: p, en: paires[p] };
  if (versFr[p]) return { fr: versFr[p], en: p };
  return null;
}

/** Choisit le texte de la langue : T('Bonjour', 'Hello'). */
export const traducteur = (lang) => (fr, en) => (lang === 'en' ? en : fr);

/** Lien interne écrit en français, rendu dans la langue de la page quand la page traduite existe :
 *  L('/contact?type=formation') donne /en/contact?type=formation sur une page anglaise. */
export const lienPour = (lang) => (href) => {
  if (lang !== 'en') return href;
  const [, chemin, suite = ''] = href.match(/^([^?#]*)(.*)$/);
  return paires[propre(chemin)] ? paires[propre(chemin)] + suite : href;
};
