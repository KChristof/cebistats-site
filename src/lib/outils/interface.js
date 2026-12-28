// Interface commune à tous les outils : saisie, calcul immédiat, affichage du résultat.
// Tout reste dans le navigateur : aucune donnée n'est envoyée ni enregistrée.
import { calculs } from './calculs.js';
import { largeurGraphiques } from './graphiques.js';
import { Souci, lireColonnes, lireLongue, lireSerie, lireSurvie, nombre } from './lecture.js';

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

  if (s.type === 'serie' || s.type === 'colonnes' || s.type === 'survie') {
    const t = texte({ rows: 12, placeholder: s.type === 'serie' ? 'Une valeur par ligne' : 'Copiez les colonnes dans Excel, puis collez-les ici' });
    zone.append(champ('Vos données', t, s.aide ?? 'Une valeur par ligne, ou séparées par des espaces. Virgule ou point décimal.'));
    return { noeud: zone, vide: () => !t.value.trim(), remplir: (e) => { t.value = e?.texte.replace(s.type === 'serie' ? / /g : /$^/, '\n') ?? ''; }, lire: () => { const d = s.type === 'serie' ? lireSerie(t.value) : s.type === 'colonnes' ? lireColonnes(t.value, s) : lireSurvie(t.value); return { d, ecartes: d.ecartes }; } };
  }

  if (s.type === 'groupes') {
    let mode = 'cases', cartes = [], resume = [];
    const cases = el('div'), grille = el('div', { class: 'groupes' }), longue = el('div', { hidden: true }), moyennes = el('div', { hidden: true });
    const carte = (nom, val = '') => {
      const n = el('input', { type: 'text', value: nom, 'aria-label': 'Nom du groupe', oninput: maj }), t = texte({ 'aria-label': `Valeurs, ${nom}`, value: val, placeholder: 'Une valeur par ligne' }), compte = el('small', {}, '');
      const c = { n, t, compte, noeud: el('div', { class: 'groupe' }, n, t, compte) };
      if (s.max > 2) c.noeud.append(el('button', { type: 'button', class: 'lien', onclick: () => { if (cartes.length > 2) { cartes = cartes.filter((x) => x !== c); c.noeud.remove(); plus.hidden = false; maj(); } } }, 'Retirer ce groupe'));
      cartes.push(c); grille.append(c.noeud);
    };
    const plus = el('button', { type: 'button', class: 'btn btn--line petit', onclick: () => { carte(`Groupe ${String.fromCharCode(65 + cartes.length)}`); plus.hidden = cartes.length >= s.max; maj(); } }, 'Ajouter un groupe');
    cases.append(grille, el('p', { class: 'aide' }, 'Copiez une colonne d’Excel et collez-la dans chaque case. Virgule ou point décimal.'));
    if (s.max > 2) cases.append(plus);
    const tl = texte({ rows: 12, placeholder: 'Traitement\t12,5\nTraitement\t13,1\nTémoin\t15,2' });
    longue.append(champ('Deux colonnes : groupe et valeur', tl, 'Le format habituel d’une base Excel ou Epi Info. L’ordre des deux colonnes est reconnu.'));
    if (s.resume) for (let i = 0; i < 2; i++) {
      const f = { nom: el('input', { type: 'text', value: s.noms[i], oninput: maj }) };
      for (const k of ['n', 'm', 's']) f[k] = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', oninput: maj });
      resume.push(f);
      moyennes.append(el('div', { class: 'resume' }, champ('Groupe', f.nom), champ('Effectif', f.n), champ('Moyenne', f.m), champ('Écart-type', f.s)));
    }
    zone.append(boutonsRadio('Façon de saisir', [['cases', 'Un groupe par case'], ['longue', 'Deux colonnes'], ...(s.resume ? [['resume', 'Moyennes connues']] : [])], 'cases', (m) => { mode = m; cases.hidden = m !== 'cases'; longue.hidden = m !== 'longue'; moyennes.hidden = m !== 'resume'; maj(); }), cases, longue, moyennes);
    return {
      noeud: zone,
      vide: () => (mode === 'cases' ? cartes.every((c) => !c.t.value.trim()) : mode === 'longue' ? !tl.value.trim() : resume.every((f) => !f.n.value && !f.m.value)),
      remplir: (e) => {
        cartes = []; grille.replaceChildren();
        (e?.groupes ?? s.noms.map((n) => [n, ''])).forEach(([n, v]) => carte(n, v.replace(/ /g, '\n')));
        plus.hidden = cartes.length >= s.max;
        tl.value = e ? e.groupes.flatMap(([n, v]) => v.split(' ').map((x) => `${n}\t${x}`)).join('\n') : '';
        resume.forEach((f, i) => { const v = e?.resume?.[i]; f.nom.value = v?.[0] ?? s.noms[i]; f.n.value = v?.[1] ?? ''; f.m.value = v ? String(v[2]).replace('.', ',') : ''; f.s.value = v ? String(v[3]).replace('.', ',') : ''; });
      },
      lire: () => {
        if (mode === 'resume') return { d: { resume: resume.map((f, i) => ({ nom: f.nom.value.trim() || s.noms[i], n: nombre(f.n.value) ?? NaN, m: nombre(f.m.value) ?? NaN, s: nombre(f.s.value) ?? NaN })) } };
        if (mode === 'longue') { const d = lireLongue(tl.value, s.max); if (d.groupes.length < 2) throw new Souci('Un seul groupe trouvé : il en faut au moins 2.'); return { d, ecartes: d.manquants }; }
        let ecartes = 0;
        const groupes = cartes.map((c, i) => { const nom = c.n.value.trim() || `Groupe ${i + 1}`; c.compte.textContent = ''; const v = lireSerie(c.t.value, `« ${nom} »`); ecartes += v.manquants; c.compte.textContent = `n = ${v.x.length}${v.manquants ? `, ${v.manquants} manquante${v.manquants > 1 ? 's' : ''}` : ''}`; return { nom, x: v.x }; });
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
        el('tbody', {}, ...O.map((l, i) => el('tr', {}, el('th', { scope: 'row' }, nomChamp(lignes, i, 'ligne')), ...l.map((v, j) => el('td', {}, el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: v, 'aria-label': `${lignes[i]}, ${colonnes[j]}`, oninput: (e) => { O[i][j] = e.target.value; maj(); } }))))))));
      if (s.fixe) return;
      const b = (t, actif, f) => el('button', { type: 'button', class: 'btn btn--line petit', disabled: !actif, onclick: () => { f(); dessiner(); maj(); } }, t), L = O.length, C = O[0].length;
      const ajL = () => { O.push(new Array(O[0].length).fill('')); lignes.push(`Ligne ${O.length}`); }, ajC = () => { O.forEach((l) => l.push('')); colonnes.push(`Colonne ${O[0].length}`); }, moL = () => { O.pop(); lignes.pop(); }, moC = () => { O.forEach((l) => l.pop()); colonnes.pop(); };
      outils.replaceChildren(...(s.carre ? [b('Ajouter une catégorie', L < s.max, () => { ajL(); ajC(); lignes[L] = colonnes[L] = `Catégorie ${L + 1}`; }), b('Retirer', L > 2, () => { moL(); moC(); })] : [b('+ ligne', L < s.max, ajL), b('− ligne', L > 2, moL), b('+ colonne', C < s.max, ajC), b('− colonne', C > 2, moC)]));
    };
    zone.append(cadre, el('p', { class: 'aide' }, 'Saisissez des effectifs, pas des pourcentages.'), outils);
    return {
      noeud: zone, vide: () => O.flat().every((v) => String(v).trim() === ''),
      remplir: (e) => { lignes = [...s.lignes]; colonnes = [...s.colonnes]; O = e ? e.O.map((l) => l.map(String)) : lignes.map(() => colonnes.map(() => '')); dessiner(); },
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
  const vider = el('button', { type: 'button', class: 'btn btn--primary petit', onclick: () => { z.remplir(null); montreExemple = false; etat(); calculer(); z.noeud.querySelector('textarea, .grille td input, .champs input')?.focus(); } }, 'Saisir mes données');
  const revoir = el('button', { type: 'button', class: 'lien', onclick: () => { z.remplir(exemple); montreExemple = true; etat(); calculer(); } }, 'Revoir l’exemple');
  const effacer = el('button', { type: 'button', class: 'lien', onclick: () => { z.remplir(null); calculer(); } }, 'Tout effacer');
  const etat = () => { badge.hidden = vider.hidden = !montreExemple; revoir.hidden = effacer.hidden = montreExemple; };
  const reglages = options.map((o) => (o.nombre ? champ(o.label, el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', oninput: (e) => { choix[o.id] = nombre(e.target.value) ?? NaN; maj(); } })) : champ(o.label, el('select', { onchange: (e) => { choix[o.id] = e.target.value; calculer(); } }, ...o.choix.map(([v, l]) => el('option', { value: v }, l))))));
  entree.replaceChildren(el('div', { class: 'barre' }, badge, vider, revoir, effacer), z.noeud, ...(reglages.length ? [el('div', { class: 'reglages' }, ...reglages)] : []));

  function calculer() {
    clearTimeout(attente);
    if (z.vide()) { sortie.replaceChildren(el('p', { class: 'vide' }, 'Collez vos données : le résultat s’affiche ici aussitôt.')); annonce.textContent = ''; return; }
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
