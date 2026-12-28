// Feuille de saisie façon tableur : une variable par colonne, un sujet par ligne.
// On peut taper, coller un bloc copié dans Excel, ou importer un fichier .xlsx ou .csv.
// Tout reste dans le navigateur : rien n'est envoyé ni enregistré.
import { Souci, nombre } from './lecture.js';
import { lireFichier } from './fichier.js';

const el = (balise, attrs = {}, ...enfants) => {
  const e = document.createElement(balise);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.filter((x) => x != null));
  return e;
};

/** Bloc copié dans Excel : lignes séparées par des retours, cellules par des tabulations */
export const decouperCollage = (t) => t.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map((l) => l.split('\t'));
/** La première ligne contient-elle les titres des colonnes ? Oui si un texte y surmonte un nombre. */
export const aTitres = (m) => m.length > 1 && m[0].some((c, j) => c.trim() !== '' && nombre(c) === undefined && typeof nombre(m[1][j] ?? '') === 'number');
const lettre = (j) => (j >= 26 ? lettre(Math.floor(j / 26) - 1) : '') + String.fromCharCode(65 + (j % 26));

let numero = 0;

/**
 * o : { noms, min, max, nomDefaut(j), nomsFixes, texte: [colonnes de texte], lignes, pieds, onChange,
 *       ajout, retrait, surImport(m, titres) → true si l'appelant s'en charge }
 */
export function creerFeuille(o) {
  const id = `f${++numero}`, minLignes = o.lignes ?? 8, texte = new Set(o.texte ?? []);
  let noms = [...o.noms], cel = [], pieds = [];
  const cadre = el('div', { class: 'feuille-cadre', tabindex: '-1' }), outils = el('div', { class: 'feuille-outils' });
  const message = el('p', { class: 'feuille-msg', role: 'status', hidden: true }), choix = el('div', { class: 'feuille-choix', hidden: true });
  const fichier = el('input', { type: 'file', id: `${id}-fichier`, class: 'visually-hidden', accept: '.xlsx,.xlsm,.csv,.tsv,.txt', onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); } });
  const noeud = el('div', { class: 'feuille' }, cadre, message, choix, outils);

  const largeur = () => noms.length;
  const ligneVide = () => new Array(largeur()).fill('');
  const completer = () => {
    while (cel.length < minLignes) cel.push(ligneVide());
    if (cel[cel.length - 1].some((c) => c !== '')) cel.push(ligneVide()); // toujours une ligne libre en bas
  };
  const dire = (t) => { message.textContent = t ?? ''; message.hidden = !t; };

  const caseValeur = (i, j) => el('input', { type: 'text', inputmode: texte.has(j) ? 'text' : 'decimal', autocomplete: 'off', spellcheck: 'false', value: cel[i][j], 'data-i': i, 'data-j': j, 'aria-label': `${noms[j] || o.nomDefaut(j)}, ligne ${i + 1}` });
  const ligne = (i) => el('tr', {}, el('th', { scope: 'row' }, String(i + 1)), ...noms.map((_, j) => el('td', {}, caseValeur(i, j))));
  let corps;
  function dessiner() {
    completer();
    corps = el('tbody', {}, ...cel.map((_, i) => ligne(i)));
    const tete = el('tr', {}, el('th', { class: 'coin', 'aria-hidden': 'true' }), ...noms.map((n, j) => el('th', { scope: 'col' }, o.nomsFixes ? el('span', {}, n) : el('input', { type: 'text', value: n, 'data-titre': j, autocomplete: 'off', 'aria-label': `Nom de la colonne ${j + 1}`, placeholder: o.nomDefaut(j) }))));
    const pied = o.pieds ? el('tfoot', {}, el('tr', {}, el('th'), ...noms.map((_, j) => el('td', {}, pieds[j] ?? '')))) : null;
    cadre.replaceChildren(el('table', { class: 'feuille-table' }, el('thead', {}, tete), corps, pied));
    if (!o.nomsFixes && o.max > o.min) {
      const b = (t, actif, f) => el('button', { type: 'button', class: 'btn btn--line petit', disabled: !actif, onclick: () => { f(); dessiner(); o.onChange(); } }, t);
      outils.replaceChildren(b(o.ajout ?? 'Ajouter une colonne', largeur() < o.max, () => { noms.push(o.nomDefaut(largeur())); cel.forEach((l) => l.push('')); }), b(o.retrait ?? 'Retirer la dernière colonne', largeur() > o.min, () => { noms.pop(); cel.forEach((l) => l.pop()); }), boutonImport());
    } else outils.replaceChildren(boutonImport());
  }
  const boutonImport = () => el('span', { class: 'feuille-import' }, fichier, el('label', { for: fichier.id, class: 'btn btn--line petit' }, 'Importer un fichier Excel ou CSV'));

  const caseEn = (i, j) => corps.querySelector(`input[data-i="${i}"][data-j="${j}"]`);
  const aller = (i, j) => {
    if (i < 0) return cadre.querySelector(`[data-titre="${j}"]`)?.focus();
    while (cel.length <= i) { cel.push(ligneVide()); corps.append(ligne(cel.length - 1)); }
    const c = caseEn(i, j);
    c?.focus(); c?.select();
  };

  cadre.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.titre != null) { noms[+t.dataset.titre] = t.value; o.onChange(); return; }
    if (t.dataset.i == null) return;
    const i = +t.dataset.i, j = +t.dataset.j;
    cel[i][j] = t.value;
    if (i === cel.length - 1 && t.value !== '') { cel.push(ligneVide()); corps.append(ligne(cel.length - 1)); }
    o.onChange();
  });
  cadre.addEventListener('keydown', (e) => {
    const t = e.target, j = Number(t.dataset.j ?? t.dataset.titre);
    if (Number.isNaN(j) || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = t.dataset.i == null ? -1 : +t.dataset.i;
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); aller(i + (e.shiftKey && e.key === 'Enter' ? -1 : 1), j); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); aller(i - 1, j); }
  });
  cadre.addEventListener('paste', (e) => {
    const t = e.target, txt = e.clipboardData?.getData('text/plain') ?? '';
    if (!/[\t\n]/.test(txt.replace(/\r?\n$/, ''))) return; // une seule valeur : collage ordinaire
    e.preventDefault();
    const m = decouperCollage(txt), dansTitre = t.dataset.titre != null, i0 = dansTitre ? 0 : +t.dataset.i, j0 = Number(dansTitre ? t.dataset.titre : t.dataset.j);
    const titres = (dansTitre || i0 === 0) && aTitres(m) ? m.shift() : null;
    poser(m, i0, j0, titres);
    aller(i0, j0);
  });

  /** Place un bloc de valeurs à partir de la case (i0, j0) */
  function poser(m, i0, j0, titres) {
    const large = Math.max(...m.map((l) => l.length), titres?.length ?? 0);
    const place = o.nomsFixes ? largeur() : o.max;
    while (!o.nomsFixes && largeur() < Math.min(place, j0 + large)) { noms.push(o.nomDefaut(largeur())); cel.forEach((l) => l.push('')); }
    const coupees = j0 + large - largeur();
    m.forEach((l, k) => { while (cel.length <= i0 + k) cel.push(ligneVide()); l.forEach((v, c) => { if (j0 + c < largeur()) cel[i0 + k][j0 + c] = v.trim(); }); });
    if (titres && !o.nomsFixes) titres.forEach((n, c) => { if (j0 + c < largeur() && n.trim()) noms[j0 + c] = n.trim(); });
    dessiner();
    dire(coupees > 0 ? `${coupees} colonne${coupees > 1 ? 's' : ''} en trop ignorée${coupees > 1 ? 's' : ''} : cet outil en accepte ${place}.` : `${m.length} ligne${m.length > 1 ? 's' : ''} collée${m.length > 1 ? 's' : ''}.`);
    o.onChange();
  }

  /** Remplace tout le contenu par un tableau importé */
  function charger(m, titres, source) {
    choix.hidden = true;
    const place = o.nomsFixes ? largeur() : o.max, large = Math.max(...m.map((l) => l.length));
    if (large > place) return choisir(m, titres, place, source);
    if (!o.nomsFixes) noms = Array.from({ length: Math.max(o.min, large) }, (_, j) => titres?.[j]?.trim() || o.nomDefaut(j));
    cel = m.map((l) => Array.from({ length: largeur() }, (_, j) => (l[j] ?? '').trim()));
    dessiner();
    dire(`${m.length} ligne${m.length > 1 ? 's' : ''} importée${m.length > 1 ? 's' : ''}${source ? ` depuis « ${source} »` : ''}.`);
    o.onChange();
  }

  /** Trop de colonnes dans le fichier : l'utilisateur coche celles à analyser */
  function choisir(m, titres, place, source) {
    const large = Math.max(...m.map((l) => l.length)), cases = [];
    const liste = el('div', { class: 'feuille-choix__liste' }, ...Array.from({ length: large }, (_, j) => {
      const c = el('input', { type: 'checkbox', checked: j < place, onchange: () => { const n = cases.filter((x) => x.checked).length; ok.disabled = n < 1 || n > place; } });
      cases.push(c);
      return el('label', {}, c, ` ${titres?.[j]?.trim() || `Colonne ${lettre(j)}`}`);
    }));
    const ok = el('button', { type: 'button', class: 'btn btn--primary petit', onclick: () => { const g = cases.map((c, j) => (c.checked ? j : -1)).filter((j) => j >= 0), m2 = m.map((l) => g.map((j) => l[j] ?? '')), t2 = titres && g.map((j) => titres[j] ?? ''); choix.hidden = true; if (!o.surImport?.(m2, t2, source)) charger(m2, t2, source); } }, 'Utiliser ces colonnes');
    const non = el('button', { type: 'button', class: 'lien', onclick: () => { choix.hidden = true; } }, 'Annuler');
    choix.replaceChildren(el('p', {}, el('strong', {}, `Le fichier contient ${large} colonnes.`), ` Cochez ${place === 1 ? 'celle' : `les ${place} au plus`} à analyser${o.nomsFixes ? `, dans l’ordre : ${noms.join(', ')}` : ''}.`), liste, el('div', { class: 'btn-row' }, ok, non));
    choix.hidden = false;
    dire('');
    ok.focus();
  }

  async function importer(f) {
    dire('Lecture du fichier…');
    try {
      const m = await lireFichier(f), titres = aTitres(m) ? m.shift() : null;
      if (!m.length) throw new Souci('Le fichier ne contient que des titres.');
      if (o.surImport?.(m, titres, f.name)) { dire(''); return; }
      charger(m, titres, f.name);
    } catch (e) {
      if (!(e instanceof Souci)) console.error(e);
      dire(e instanceof Souci ? e.message : 'Ce fichier n’a pas pu être lu. Enregistrez-le au format .xlsx ou .csv, ou copiez-collez les colonnes.');
    }
  }

  return {
    noeud,
    charger,
    /** Noms des colonnes et lignes remplies (les lignes vides du bas sont retirées) */
    valeurs: () => {
      let n = cel.length;
      while (n > 0 && cel[n - 1].every((c) => c.trim() === '')) n--;
      return { noms: noms.map((x, j) => x.trim() || o.nomDefaut(j)), lignes: cel.slice(0, n).map((l) => l.map((c) => c.trim())) };
    },
    vide: () => cel.every((l) => l.every((c) => c.trim() === '')),
    remplir: (nouveauxNoms, lignes = []) => { noms = [...nouveauxNoms]; cel = lignes.map((l) => Array.from({ length: noms.length }, (_, j) => String(l[j] ?? ''))); choix.hidden = true; dire(''); dessiner(); },
    pieds: (t) => { pieds = t; const p = cadre.querySelectorAll('tfoot td'); p.forEach((c, j) => { c.textContent = t[j] ?? ''; }); },
    /** Refuse un texte dans une colonne de nombres, en citant la ligne et la colonne */
    verifier: () => {
      cel.forEach((l, i) => l.forEach((c, j) => {
        if (!texte.has(j) && c.trim() !== '' && nombre(c) === undefined) throw new Souci(`Ligne ${i + 1}, « ${noms[j].trim() || o.nomDefaut(j)} » : « ${c.trim()} » n’est pas un nombre.`);
      }));
    },
  };
}
