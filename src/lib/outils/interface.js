// Interface commune à tous les outils : saisie, calcul immédiat, affichage du résultat.
// Tout reste dans le navigateur : aucune donnée n'est envoyée ni enregistrée.
import { calculs } from './calculs.js';
import { largeurGraphiques } from './graphiques.js';
import { Souci, lireColonnes, lireLongue, lireSurvie, nombre } from './lecture.js';
import { creerFeuille, decouperCollage, aTitres } from './feuille.js';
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
/** Espaces insécables à la française, pour l'écran comme pour Word */
const insecables = (t) => t.replace(/ ([;:%»?!])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ ([=<±]) /g, '\u00a0$1\u00a0');
let numero = 0;
const uid = (p) => `${p}-${++numero}`;
const champ = (label, controle, aide) => { controle.id ||= uid('c'); return el('div', { class: 'field' }, el('label', { for: controle.id }, label), controle, aide ? el('small', {}, aide) : null); };
const boutonsRadio = (legende, choix, valeur, change) => {
  const nom = uid('r');
  return el('fieldset', { class: 'modes' }, el('legend', { class: 'visually-hidden' }, legende), ...choix.map(([v, l]) => el('label', {}, el('input', { type: 'radio', name: nom, value: v, checked: v === valeur, onchange: () => change(v) }), el('span', {}, l))));
};
async function copier(bouton, texte, html) {
  const libelle = bouton.textContent;
  try {
    if (html && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([texte], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(texte);
    bouton.textContent = 'Copié';
  } catch { bouton.textContent = 'Copie impossible : sélectionnez le texte'; }
  setTimeout(() => { bouton.textContent = libelle; }, 2000);
}

/** Construit la zone de saisie ; renvoie { noeud, lire, remplir } */
function saisir(s, maj) {
  const zone = el('div', { class: 'saisie' });
  const texte = (attrs = {}) => el('textarea', { spellcheck: 'false', autocomplete: 'off', rows: 8, oninput: maj, ...attrs });

  const AIDE = 'Tapez vos valeurs, ou copiez les colonnes dans Excel et collez-les dans la première case (Ctrl+V). La ligne des titres est reconnue.';
  // Valeurs d'une colonne : les cases vides sont ignorées, « NA » ou « . » comptent comme manquantes
  const colonne = (lignes, j) => { const x = []; let manquants = 0; lignes.forEach((l) => { if (l[j] === '') return; const v = nombre(l[j]); if (v === null) manquants++; else x.push(v); }); return { x, manquants }; };
  const versTexte = (lignes) => lignes.map((l) => l.join('\t')).join('\n');

  if (s.type === 'serie' || s.type === 'colonnes' || s.type === 'survie') {
    const survie = s.type === 'survie', serie = s.type === 'serie';
    const nomsDefaut = survie ? ['Délai', 'Événement (1/0)', 'Groupe'] : serie ? ['Variable 1'] : (s.noms ?? Array.from({ length: s.min }, (_, j) => `Variable ${j + 1}`));
    const nomDefaut = (j) => (survie || s.noms ? nomsDefaut[j] ?? `Variable ${j + 1}` : `Variable ${j + 1}`);
    const f = creerFeuille({ noms: nomsDefaut, min: serie ? 1 : survie ? 3 : s.min, max: serie ? 1 : survie ? 3 : s.max, nomsFixes: survie, texte: survie ? [2] : [], nomDefaut, onChange: maj, lignes: 10, ajout: 'Ajouter une variable', retrait: 'Retirer la dernière variable' });
    zone.append(el('p', { class: 'aide' }, s.aide ? `${s.aide} ` : '', AIDE), f.noeud);
    // Exemple : texte avec une ligne de titres (colonnes) ou valeurs séparées par des espaces (série)
    const exemple = (e) => {
      if (serie) return [nomsDefaut, e.texte.trim().split(/\s+/).map((v) => [v])];
      const m = decouperCollage(e.texte), titres = aTitres(m) ? m.shift() : null;
      return [survie ? nomsDefaut : titres ?? nomsDefaut, m];
    };
    return {
      noeud: zone, vide: f.vide,
      remplir: (e) => (e ? f.remplir(...exemple(e)) : f.remplir(nomsDefaut)),
      lire: () => {
        f.verifier();
        const { noms, lignes } = f.valeurs();
        if (serie) { const d = colonne(lignes, 0); if (!d.x.length) throw new Souci('Saisissez ou collez vos valeurs pour lancer le calcul.'); return { d, ecartes: d.ecartes }; }
        if (survie) { const d = lireSurvie(versTexte(lignes)); return { d, ecartes: d.ecartes }; }
        // Colonnes entièrement vides retirées : seules les variables remplies sont analysées
        const utiles = noms.map((_, j) => j).filter((j) => lignes.some((l) => l[j] !== ''));
        const d = lireColonnes(versTexte(lignes.map((l) => utiles.map((j) => l[j]))), s);
        d.noms = utiles.map((j) => noms[j]);
        return { d, ecartes: d.ecartes };
      },
    };
  }

  if (s.type === 'groupes') {
    let mode = 'cases', resume = [];
    const nomGroupe = (j) => `Groupe ${j + 1}`;
    const cases = el('div'), longue = el('div', { hidden: true }), moyennes = el('div', { hidden: true });
    const radio = boutonsRadio('Façon de saisir', [['cases', 'Un groupe par colonne'], ['longue', 'Colonnes groupe et valeur'], ...(s.resume ? [['resume', 'Moyennes connues']] : [])], 'cases', (m) => changer(m));
    const changer = (m) => { mode = m; cases.hidden = m !== 'cases'; longue.hidden = m !== 'longue'; moyennes.hidden = m !== 'resume'; radio.querySelector(`input[value="${m}"]`).checked = true; maj(); };
    // Un fichier au format « base de données » (groupe, valeur) bascule vers la bonne saisie, et inversement
    const enTexte = (m, j) => m.filter((l) => (l[j] ?? '').trim() !== '' && nombre(l[j]) === undefined).length > m.length / 2;
    const estLongue = (m) => Math.max(...m.map((l) => l.length)) === 2 && (enTexte(m, 0) || enTexte(m, 1));
    const fc = creerFeuille({ noms: s.noms, min: 2, max: s.max, nomDefaut: nomGroupe, pieds: true, onChange: maj, lignes: 10, ajout: 'Ajouter un groupe', retrait: 'Retirer le dernier groupe', surImport: (m, t, nom) => { if (!estLongue(m)) return false; changer('longue'); fl.charger(m, t, nom); return true; } });
    const fl = creerFeuille({ noms: ['Groupe', 'Valeur'], min: 2, max: 2, nomsFixes: true, texte: [0], nomDefaut: (j) => ['Groupe', 'Valeur'][j], onChange: maj, lignes: 10, surImport: (m, t, nom) => { if (estLongue(m) || m.some((l) => l.some((c) => c.trim() !== '' && nombre(c) === undefined))) return false; changer('cases'); fc.charger(m, t, nom); return true; } });
    cases.append(el('p', { class: 'aide' }, 'Une colonne par groupe. Tapez les valeurs, ou copiez les colonnes dans Excel et collez-les dans la première case (Ctrl+V).'), fc.noeud);
    longue.append(el('p', { class: 'aide' }, 'Le format habituel d’une base Excel ou Epi Info : une ligne par sujet, son groupe puis sa valeur.'), fl.noeud);
    if (s.resume) for (let i = 0; i < 2; i++) {
      const f = { nom: el('input', { type: 'text', value: s.noms[i], oninput: maj }) };
      for (const k of ['n', 'm', 's']) f[k] = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', oninput: maj });
      resume.push(f);
      moyennes.append(el('div', { class: 'resume' }, champ('Groupe', f.nom), champ('Effectif', f.n), champ('Moyenne', f.m), champ('Écart-type', f.s)));
    }
    zone.append(radio, cases, longue, moyennes);
    return {
      noeud: zone,
      vide: () => (mode === 'cases' ? fc.vide() : mode === 'longue' ? fl.vide() : resume.every((f) => !f.n.value && !f.m.value)),
      remplir: (e) => {
        const g = e?.groupes ?? [];
        const longueur = Math.max(0, ...g.map(([, v]) => v.split(' ').length));
        fc.remplir(e ? g.map(([n]) => n) : s.noms, Array.from({ length: longueur }, (_, i) => g.map(([, v]) => v.split(' ')[i] ?? '')));
        fl.remplir(['Groupe', 'Valeur'], g.flatMap(([n, v]) => v.split(' ').map((x) => [n, x])));
        resume.forEach((f, i) => { const v = e?.resume?.[i]; f.nom.value = v?.[0] ?? s.noms[i]; f.n.value = v?.[1] ?? ''; f.m.value = v ? String(v[2]).replace('.', ',') : ''; f.s.value = v ? String(v[3]).replace('.', ',') : ''; });
      },
      lire: () => {
        if (mode === 'resume') return { d: { resume: resume.map((f, i) => ({ nom: f.nom.value.trim() || s.noms[i], n: nombre(f.n.value) ?? NaN, m: nombre(f.m.value) ?? NaN, s: nombre(f.s.value) ?? NaN })) } };
        if (mode === 'longue') { const d = lireLongue(versTexte(fl.valeurs().lignes), s.max); if (d.groupes.length < 2) throw new Souci('Un seul groupe trouvé : il en faut au moins 2.'); return { d, ecartes: d.manquants }; }
        fc.pieds([]);
        fc.verifier();
        const { noms, lignes } = fc.valeurs();
        let ecartes = 0;
        const v = noms.map((_, j) => colonne(lignes, j));
        fc.pieds(v.map((c) => `n = ${c.x.length}${c.manquants ? `, ${c.manquants} manq.` : ''}`));
        const groupes = noms.map((nom, j) => { ecartes += v[j].manquants; return { nom, x: v[j].x }; });
        return { d: { groupes }, ecartes };
      },
    };
  }

  if (s.type === 'tableau') {
    let lignes, colonnes, O;
    const cadre = el('div', { class: 'cadre' }), outils = el('div', { class: 'btn-row' });
    const dessiner = () => {
      const nomChamp = (liste, i, quoi) => (s.fixe ? el('span', {}, liste[i]) : el('input', { type: 'text', value: liste[i], 'aria-label': `Nom, ${quoi} ${i + 1}`, oninput: (e) => { liste[i] = e.target.value; if (s.carre) { lignes[i] = colonnes[i] = e.target.value; const autre = cadre.querySelectorAll(`[data-nom="${i}"]`); autre.forEach((a) => { if (a !== e.target) a.value = e.target.value; }); } maj(); }, 'data-nom': i }));
      cadre.replaceChildren(el('table', { class: 'grille' }, el('thead', {}, el('tr', {}, el('td'), ...colonnes.map((_, j) => el('th', { scope: 'col' }, nomChamp(colonnes, j, 'colonne'))))),
        el('tbody', {}, ...O.map((l, i) => el('tr', {}, el('th', { scope: 'row' }, nomChamp(lignes, i, 'ligne')), ...l.map((v, j) => el('td', {}, el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: v, 'data-i': i, 'data-j': j, 'aria-label': `${lignes[i]}, ${colonnes[j]}`, oninput: (e) => { O[i][j] = e.target.value; maj(); } }))))))));
      if (s.fixe) { outils.replaceChildren(importer); return; }
      const b = (t, actif, f) => el('button', { type: 'button', class: 'btn btn--line petit', disabled: !actif, onclick: () => { f(); dessiner(); maj(); } }, t), L = O.length, C = O[0].length;
      const ajL = () => { O.push(new Array(O[0].length).fill('')); lignes.push(`Ligne ${O.length}`); }, ajC = () => { O.forEach((l) => l.push('')); colonnes.push(`Colonne ${O[0].length}`); }, moL = () => { O.pop(); lignes.pop(); }, moC = () => { O.forEach((l) => l.pop()); colonnes.pop(); };
      outils.replaceChildren(...(s.carre ? [b('Ajouter une catégorie', L < s.max, () => { ajL(); ajC(); lignes[L] = colonnes[L] = `Catégorie ${L + 1}`; }), b('Retirer', L > 2, () => { moL(); moC(); })] : [b('+ ligne', L < s.max, ajL), b('− ligne', L > 2, moL), b('+ colonne', C < s.max, ajC), b('− colonne', C > 2, moC)]), importer);
    };
    // Bloc copié dans Excel : effectifs, avec ou sans les noms des lignes et des colonnes
    const poser = (m, i0 = 0, j0 = 0) => {
      m = m.map((l) => l.map((c) => c.trim()));
      const tC = aTitres(m) ? m.shift() : null, tL = m.length && m.every((l) => l[0] !== '' && nombre(l[0]) === undefined) && m.some((l) => typeof nombre(l[1] ?? '') === 'number') ? m.map((l) => l.shift()) : null;
      if (tC && tL && tC.length > m[0].length) tC.shift();
      if (!s.fixe) {
        const nL = Math.min(s.max, Math.max(O.length, i0 + m.length)), nC = Math.min(s.max, Math.max(O[0].length, j0 + Math.max(...m.map((l) => l.length))));
        const n = s.carre ? Math.max(nL, nC) : 0;
        while (O.length < (n || nL)) { O.push(new Array(O[0].length).fill('')); lignes.push(s.carre ? `Catégorie ${O.length}` : `Ligne ${O.length}`); }
        while (O[0].length < (n || nC)) { O.forEach((l) => l.push('')); colonnes.push(s.carre ? `Catégorie ${O[0].length}` : `Colonne ${O[0].length}`); }
        if (s.carre) lignes = lignes.slice(0, O.length);
        tL?.forEach((t, k) => { if (i0 + k < lignes.length && t) lignes[i0 + k] = t; });
        tC?.forEach((t, k) => { if (j0 + k < colonnes.length && t) colonnes[j0 + k] = t; });
        if (s.carre) colonnes = [...lignes];
      }
      m.forEach((l, k) => l.forEach((v, c) => { if (i0 + k < O.length && j0 + c < O[0].length) O[i0 + k][j0 + c] = v; }));
      dessiner(); maj();
    };
    cadre.addEventListener('paste', (e) => {
      const t = e.target, txt = e.clipboardData?.getData('text/plain') ?? '';
      if (t.dataset.i == null || !/[\t\n]/.test(txt.replace(/\r?\n$/, ''))) return;
      e.preventDefault();
      poser(decouperCollage(txt), +t.dataset.i, +t.dataset.j);
    });
    const fichierT = el('input', { type: 'file', class: 'visually-hidden', id: uid('fichier'), accept: '.xlsx,.xlsm,.csv,.tsv,.txt', onchange: async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { poser(await lireFichier(f)); avis.textContent = ''; } catch (err) { avis.textContent = err instanceof Souci ? err.message : 'Ce fichier n’a pas pu être lu.'; } } });
    const avis = el('p', { class: 'feuille-msg', role: 'status' });
    const importer = el('span', { class: 'feuille-import' }, fichierT, el('label', { for: fichierT.id, class: 'btn btn--line petit' }, 'Importer un fichier Excel ou CSV'));
    zone.append(cadre, el('p', { class: 'aide' }, 'Saisissez des effectifs, pas des pourcentages. Vous pouvez aussi coller le tableau depuis Excel (Ctrl+V dans la première case).'), avis, outils);
    return {
      noeud: zone, vide: () => O.flat().every((v) => String(v).trim() === ''),
      remplir: (e) => { lignes = e || s.fixe ? [...s.lignes] : s.lignes.map((_, i) => (s.carre ? `Catégorie ${i + 1}` : `Ligne ${i + 1}`)); colonnes = e || s.fixe ? [...s.colonnes] : s.carre ? [...lignes] : s.colonnes.map((_, j) => `Colonne ${j + 1}`); O = e ? e.O.map((l) => l.map(String)) : lignes.map(() => colonnes.map(() => '')); dessiner(); },
      lire: () => { const M = O.map((l) => l.map((v) => nombre(String(v)))); if (M.flat().some((v) => v == null)) throw new Souci('Remplissez toutes les cases avec un nombre (0 si aucun sujet).'); const nommer = (L, m) => L.map((v, i) => v.trim() || `${m} ${i + 1}`); return { d: { lignes: nommer(lignes, 'Ligne'), colonnes: nommer(colonnes, 'Colonne'), O: M } }; },
    };
  }

  // Champs simples
  let mode = s.modes?.[0][0];
  const ch = s.champs.map((c) => { const i = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', oninput: maj }); return { ...c, i, noeud: champ(c.label, i) }; }), montrer = () => ch.forEach((c) => { c.noeud.hidden = Boolean(c.modes && !c.modes.includes(mode)); });
  if (s.modes) zone.append(boutonsRadio('Type de comparaison', s.modes, mode, (m) => { mode = m; montrer(); maj(); }));
  zone.append(el('div', { class: 'champs' }, ...ch.map((c) => c.noeud)));
  montrer();
  // Réglages usuels conservés quand on efface l'exemple
  const garder = ['puissance', 'alpha', 'ratio', 'pertes'];
  return { noeud: zone, vide: () => ch.filter((c) => !c.noeud.hidden && !garder.includes(c.id)).every((c) => !c.i.value.trim()), remplir: (e) => ch.forEach((c) => { if (e) c.i.value = String(e.champs[c.id]).replace('.', ','); else if (!garder.includes(c.id)) c.i.value = ''; }), lire: () => ({ d: { mode, champs: Object.fromEntries(ch.map((c) => [c.id, nombre(c.i.value) ?? NaN])) } }) };
}

function tableau(t) {
  const table = el('table', {}, el('thead', {}, el('tr', {}, ...t.entetes.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, ...t.lignes.map((l, i) => el('tr', { class: t.forts?.[i] ? 'fort' : null }, ...l.map((c, j) => el(j ? 'td' : 'th', j ? {} : { scope: 'row' }, c))))));
  const b = el('button', { type: 'button', class: 'lien', onclick: () => copier(b, [t.entetes, ...t.lignes].map((l) => l.join('\t')).join('\n'), table.outerHTML) }, 'Copier');
  return el('section', { class: 'bloc' }, el('div', { class: 'bloc__tete' }, el('h3', {}, t.titre), b), el('div', { class: 'defile', tabindex: '0', role: 'region', 'aria-label': t.titre }, table));
}

export function monter(racine) {
  const { slug, saisie: s, options = [], exemple } = JSON.parse(racine.querySelector('script[type="application/json"]').textContent);
  const entree = racine.querySelector('[data-entree]'), sortie = racine.querySelector('[data-sortie]'), annonce = racine.querySelector('[data-annonce]');
  const choix = Object.fromEntries(options.map((o) => [o.id, o.choix?.[0][0] ?? NaN]));
  let attente = 0, montreExemple = true;
  const maj = () => { clearTimeout(attente); attente = setTimeout(calculer, 180); };
  const editer = () => { if (montreExemple) { montreExemple = false; etat(); } maj(); };
  const z = saisir(s, editer);

  const badge = el('p', { class: 'badge' }, 'Exemple, données simulées');
  const vider = el('button', { type: 'button', class: 'btn btn--primary petit', onclick: () => { z.remplir(null); montreExemple = false; etat(); calculer(); z.noeud.querySelector('.feuille-table td input, .grille td input, .champs input')?.focus(); } }, 'Saisir mes données');
  const revoir = el('button', { type: 'button', class: 'lien', onclick: () => { z.remplir(exemple); montreExemple = true; etat(); calculer(); } }, 'Revoir l’exemple');
  const effacer = el('button', { type: 'button', class: 'lien', onclick: () => { z.remplir(null); calculer(); } }, 'Tout effacer');
  const etat = () => { badge.hidden = vider.hidden = !montreExemple; revoir.hidden = effacer.hidden = montreExemple; };
  const reglages = options.map((o) => (o.nombre ? champ(o.label, el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', oninput: (e) => { choix[o.id] = nombre(e.target.value) ?? NaN; maj(); } })) : champ(o.label, el('select', { onchange: (e) => { choix[o.id] = e.target.value; calculer(); } }, ...o.choix.map(([v, l]) => el('option', { value: v }, l))))));
  entree.replaceChildren(el('div', { class: 'barre' }, badge, vider, revoir, effacer), z.noeud, ...(reglages.length ? [el('div', { class: 'reglages' }, ...reglages)] : []));

  function calculer() {
    clearTimeout(attente);
    if (z.vide()) { sortie.replaceChildren(el('p', { class: 'vide' }, 'Saisissez, collez ou importez vos données : le résultat s’affiche ici aussitôt.')); annonce.textContent = ''; return; }
    let r, ecartes;
    largeurGraphiques(sortie.clientWidth);
    try { const l = z.lire(); ecartes = l.ecartes; r = calculs[slug](l.d, choix); r.phrase = insecables(r.phrase); r.alertes?.forEach((a) => { a.t = insecables(a.t); }); } catch (e) {
      if (!(e instanceof Souci)) console.error(e);
      const m = e instanceof Souci ? e.message : 'Le calcul a échoué avec ces données. Vérifiez la saisie.';
      sortie.replaceChildren(el('p', { class: 'souci' }, m)); annonce.textContent = m; return;
    }
    const bPhrase = el('button', { type: 'button', class: 'btn btn--line petit', onclick: () => copier(bPhrase, r.phrase) }, 'Copier la phrase'), bR = el('button', { type: 'button', class: 'lien', onclick: () => copier(bR, r.r) }, 'Copier le code');
    const ouvert = sortie.querySelector('details')?.open;
    const n = [
      el('div', { class: 'vedette' }, el('p', { class: 'vedette__l' }, r.vedette.label), el('p', { class: 'vedette__v' }, r.vedette.valeur), r.p == null || !Number.isFinite(r.p) ? null : el('p', { class: 'vedette__s' }, r.p < 0.05 ? (slug === 'shapiro-wilk' ? 'La distribution s’écarte de la loi normale' : 'Significatif au seuil de 5 %') : slug === 'shapiro-wilk' ? 'Compatible avec une loi normale' : 'Non significatif au seuil de 5 %')),
      el('section', { class: 'bloc phrase' }, el('h3', {}, 'Phrase pour vos résultats'), el('p', {}, r.phrase), bPhrase),
    ];
    if (ecartes) n.push(el('p', { class: 'alerte' }, `${ecartes} donnée${ecartes > 1 ? 's manquantes ou lignes incomplètes écartées' : ' manquante ou ligne incomplète écartée'} du calcul.`));
    (r.alertes ?? []).forEach((a) => n.push(el('p', { class: 'alerte' }, a.t, a.lien && a.lien !== slug ? ' ' : null, a.lien && a.lien !== slug ? el('a', { href: `/outils/${a.lien}` }, 'Ouvrir l’outil') : null)));
    n.push(el('dl', { class: 'cles' }, ...r.cles.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))));
    if (r.graphique) {
      const f = el('figure', { class: 'bloc graphe' }, el('figcaption', {}, r.graphique.titre));
      f.insertAdjacentHTML('beforeend', r.graphique.svg); // SVG construit par nos soins, textes échappés
      if (r.graphique.legende) f.append(el('ul', { class: 'legende' }, ...r.graphique.legende.map(([t, c]) => el('li', {}, el('i', { style: `background:${c}` }), t))));
      n.push(f);
    }
    r.tableaux.forEach((t) => n.push(tableau(t)));
    n.push(el('details', { class: 'code', open: ouvert || null }, el('summary', {}, 'Code R pour refaire ce calcul'), bR, el('pre', {}, el('code', {}, r.r))));
    sortie.replaceChildren(...n);
    annonce.textContent = `${r.vedette.label} : ${r.vedette.valeur}`;
  }
  z.remplir(exemple); etat(); calculer();
  // Écran tourné ou fenêtre redimensionnée : on redessine le graphique à la nouvelle largeur.
  let pause = 0;
  addEventListener('resize', () => { clearTimeout(pause); pause = setTimeout(() => { if (sortie.querySelector('.graphe') && largeurGraphiques(sortie.clientWidth)) calculer(); }, 250); });
}
document.querySelectorAll('[data-calculateur]').forEach(monter);
