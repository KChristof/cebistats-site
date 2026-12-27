// Lecture des données collées depuis Excel, Epi Info, R ou saisies à la main.
export class Souci extends Error {}
const MANQUANT = /^(na|n\/a|nd|nan|null|\.|-|–|\?|#n\/a)$/i;

/** Nombre écrit à la française ou à l'anglaise ; null si manquant, undefined si illisible */
export function nombre(s) {
  const t = s.trim().replace(/^["']|["']$/g, '').replace(/[\u00a0\u202f]/g, '').replace(/−/g, '-');
  if (t === '' || MANQUANT.test(t)) return null;
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(t)) return undefined;
  return Number(t.replace(',', '.'));
}

/** Une série : une valeur par ligne, ou séparées par des espaces, points-virgules ou tabulations */
export function lireSerie(texte, nom = 'la série') {
  let t = milliers(texte).replace(/,\s+/g, ' '); // « 12, 15, 18 »
  if (/\d,\d+,\d/.test(t) || (/\d\.\d/.test(t) && /\d,/.test(t))) t = t.replace(/,/g, ' '); // « 12,15,18 » ou « 1.5,2.5 »
  const x = [], illisibles = [];
  let manquants = 0;
  t.split(/[\s;]+/).filter(Boolean).forEach((m, i) => {
    const v = nombre(m);
    if (v === null) manquants++;
    else if (v === undefined) { if (i > 0 || /\d/.test(m)) illisibles.push(m); } // un titre de colonne en tête est accepté
    else x.push(v);
  });
  if (illisibles.length) throw new Souci(`Valeur illisible dans ${nom} : « ${illisibles.slice(0, 3).join(' », « ')} ». Gardez seulement des nombres.`);
  return { x, manquants };
}

/** « 1 250 » copié d’Excel : l’espace insécable des milliers est retirée */
const milliers = (t) => t.replace(/(\d)[\u00a0\u202f](?=\d{3})/g, '$1');
const decouper = (texte) => {
  const lignes = milliers(texte).replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  const sep = lignes.some((l) => l.includes('\t')) ? /\t/ : lignes.some((l) => l.includes(';')) ? /;/ : lignes.every((l) => /,\s/.test(l)) ? /,\s+/ : /\s+/;
  return lignes.map((l) => (sep.source === '\\t' ? l : l.trim()).split(sep).map((c) => c.trim().replace(/^["']|["']$/g, '')));
};

/** Plusieurs colonnes de nombres, un sujet par ligne ; les lignes incomplètes sont écartées */
export function lireColonnes(texte, { min = 2, max = 2, binaire = false } = {}) {
  let cel = decouper(texte);
  if (!cel.length) throw new Souci('Collez vos données pour lancer le calcul.');
  let noms = null;
  if (cel[0].some((c) => nombre(c) === undefined)) { noms = cel[0]; cel = cel.slice(1); }
  const k = Math.max(0, ...cel.map((l) => l.length));
  if (!cel.length || k < min) throw new Souci(`Il faut au moins ${min} colonnes, avec un sujet par ligne.`);
  if (k > max) throw new Souci(max === 2 ? 'Il faut exactement 2 colonnes. Copiez seulement les deux variables à analyser.' : `Au maximum ${max} colonnes.`);
  const L = [];
  let ecartes = 0;
  cel.forEach((l, i) => {
    const v = Array.from({ length: k }, (_, j) => nombre(l[j] ?? ''));
    const j = v.indexOf(undefined);
    if (j >= 0) throw new Souci(`Ligne ${i + 1 + (noms ? 1 : 0)} : « ${l[j]} » n’est pas un nombre.`);
    if (v.includes(null)) { ecartes++; return; }
    if (binaire && v.some((a) => a !== 0 && a !== 1)) throw new Souci(`Ligne ${i + 1 + (noms ? 1 : 0)} : codez chaque réponse par 0 (non) ou 1 (oui).`);
    L.push(v);
  });
  return { noms: Array.from({ length: k }, (_, j) => noms?.[j] || `Mesure ${j + 1}`), L, ecartes };
}

/** Deux colonnes, groupe et valeur, comme dans une base de données */
export function lireLongue(texte, max = 8) {
  let cel = decouper(texte).filter((l) => l.length >= 2);
  if (!cel.length) throw new Souci('Collez deux colonnes : le groupe et la valeur.');
  if (cel.some((l) => l.length > 2)) throw new Souci('Il faut exactement 2 colonnes : le groupe et la valeur.');
  const lisibles = (j, t) => t.filter((l) => typeof nombre(l[j]) === 'number').length;
  if (cel.length > 1 && cel[0].every((c) => nombre(c) === undefined)) cel = cel.slice(1); // titres
  const n0 = lisibles(0, cel), n1 = lisibles(1, cel), dist = (j) => new Set(cel.map((l) => l[j])).size;
  // La valeur est la colonne numérique ; si les deux le sont, celle qui a le plus de valeurs différentes
  const v = n0 === n1 ? (dist(0) > dist(1) ? 0 : 1) : n0 > n1 ? 0 : 1, g = 1 - v, m = new Map();
  let manquants = 0;
  cel.forEach((l, i) => {
    const x = nombre(l[v]);
    if (x === null || l[g] === '' || MANQUANT.test(l[g])) { manquants++; return; }
    if (x === undefined) throw new Souci(`Ligne ${i + 1} : « ${l[v]} » n’est pas un nombre.`);
    m.set(l[g], [...(m.get(l[g]) ?? []), x]);
  });
  if (m.size > max) throw new Souci(max === 2 ? `${m.size} groupes trouvés : ce test en compare 2. Pour davantage, utilisez l’ANOVA ou Kruskal-Wallis.` : `${m.size} groupes trouvés, ${max} au maximum. Vérifiez l’ordre des colonnes.`);
  return { groupes: [...m].map(([nom, x]) => ({ nom, x })), manquants };
}

/** Délai, événement (1/0) et, si besoin, groupe */
export function lireSurvie(texte) {
  let cel = decouper(texte);
  if (!cel.length) throw new Souci('Collez vos données pour lancer le calcul.');
  if (typeof nombre(cel[0][0]) !== 'number') cel = cel.slice(1);
  const m = new Map();
  let ecartes = 0;
  cel.forEach((l, i) => {
    const t = nombre(l[0] ?? ''), e = nombre(l[1] ?? ''), g = l.slice(2).join(' ') || 'Ensemble';
    if (t === null || e === null) { ecartes++; return; }
    if (t === undefined || t < 0) throw new Souci(`Ligne ${i + 1} : le délai « ${l[0]} » doit être un nombre positif.`);
    if (e !== 0 && e !== 1) throw new Souci(`Ligne ${i + 1} : l’événement « ${l[1]} » doit valoir 1 (survenu) ou 0 (censuré).`);
    if (!m.has(g)) m.set(g, { nom: g, temps: [], ev: [] });
    m.get(g).temps.push(t); m.get(g).ev.push(e);
  });
  if (m.size > 6) throw new Souci('6 groupes au maximum. La troisième colonne doit contenir le nom du groupe.');
  return { groupes: [...m.values()], ecartes };
}
