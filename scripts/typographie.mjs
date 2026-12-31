// Après « astro build » : espaces insécables dans les pages françaises.
// Le français met une espace avant : ; ? ! » et après « ; sans espace insécable, le signe peut passer seul à la ligne.
// Seul le texte visible du <body> change : ni le <head> (titres, descriptions, JSON-LD), ni les attributs, ni les scripts.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const NB = '\u00a0';
const VERBATIM = /^(script|style|textarea|pre|code|svg)$/i;

export const insecables = (t) => t
  .replace(/(?<=\S)[ \n\t]+(?=[:;?!»](?!\/\/))/g, NB)
  .replace(/^[ \n\t]+(?=[:;?!»](\s|$))/g, NB) // signe placé après une balise fermante
  .replace(/«[ \n\t]+/g, `«${NB}`)
  .replace(/(?<=\d) (?=\d{3}(?!\d))/g, NB)
  .replace(/(?<=\d) (?=(%|FCFA|Ko|Mo|px)(?![\p{L}]))/gu, NB);

export function traiter(html) {
  if (!/<html[^>]*\blang="fr"/.test(html)) return html;
  const debut = html.search(/<body[\s>]/);
  if (debut < 0) return html;
  let pile = null; // balise à laisser telle quelle
  const corps = html.slice(debut).replace(/<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g, (m, balise) => {
    if (m.startsWith('<!--')) return m;
    if (balise) {
      if (pile) { if (m.startsWith('</') && balise.toLowerCase() === pile) pile = null; }
      else if (VERBATIM.test(balise) && !m.startsWith('</') && !m.endsWith('/>')) pile = balise.toLowerCase();
      return m;
    }
    return pile ? m : insecables(m);
  });
  return html.slice(0, debut) + corps;
}

const pages = (d) => readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => join(d, f));
let n = 0;
for (const dossier of ['dist/client', '.vercel/output/static']) {
  if (!existsSync(dossier)) continue;
  for (const f of pages(dossier)) {
    const avant = readFileSync(f, 'utf8');
    const apres = traiter(avant);
    if (apres !== avant) { writeFileSync(f, apres); n++; }
  }
}
console.log(`[typographie] espaces insécables posées dans ${n} fichiers`);
