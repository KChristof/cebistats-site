// Contenus du site dans la langue de la page : donnees('en') reprend site.js avec les textes de site-en.js.
import * as fr from './site.js';
import * as en from './site-en.js';

export function donnees(lang) {
  const d = lang === 'en' ? { ...fr, ...en } : { ...fr };
  // Message WhatsApp prérempli dans la langue de la page
  d.whatsapp = (texte) => fr.whatsapp(texte ?? (lang === 'en' ? en.waDefaut : undefined));
  return d;
}
