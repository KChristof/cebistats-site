// Pour chaque outil : contrôle des données, calcul, phrase d'interprétation et code R.
// Résultat : { vedette, p, cles, tableaux, phrase, alertes, r, graphique }
import * as S from '../stats/tests.js';
import { Souci } from './lecture.js';
import { deci, ic, icp, nb, nn, pc, pe, pv, rt, rv } from './format.js';
import { boites, histogramme, nuage, survie as courbes } from './graphiques.js';

const sig = (p) => p < 0.05;
const CONCLUT = 'au seuil de 5 %';
const pasDePreuve = 'Une absence de différence significative ne prouve pas que les groupes sont identiques : l’effectif peut être trop faible.';
const entier = (O) => { if (O.flat().some((v) => !Number.isInteger(v) || v < 0)) throw new Souci('Saisissez des effectifs : des nombres entiers, positifs ou nuls. Pas de pourcentages.'); };
const taille = (g, mini) => g.forEach((v) => { if (v.x.length < mini) throw new Souci(`« ${v.nom} » contient ${v.x.length} valeur${v.x.length > 1 ? 's' : ''} : il en faut au moins ${mini}.`); });
const constant = (x) => x.every((v) => v === x[0]);
const resumeGroupes = (g, d) => ({ titre: 'Résumé par groupe', entetes: ['Groupe', 'n', 'Moyenne ± ET', 'Médiane [Q1 ; Q3]', 'Min – max'], lignes: g.map((v) => { const q = S.descriptif(v.x); return [v.nom, String(q.n), `${nb(q.moyenne, d)} ± ${nb(q.ecartType, d)}`, `${nb(q.mediane, d)} ${ic(q.q1, q.q3, d)}`, `${nn(q.min, 4)} – ${nn(q.max, 4)}`]; }) });
const deuxADeux = (titre, L, g) => ({ titre, entetes: ['Comparaison', 'p ajusté'], lignes: L.map((c) => [`${g[c.i].nom} / ${g[c.j].nom}`, pv(c.p)]), forts: L.map((c) => sig(c.p)) });
const normalite = (g, lien, nom) => {
  const f = g.filter((v) => v.x.length >= 3 && v.x.length < 30 && !constant(v.x) && S.shapiro(v.x).p < 0.05);
  return f.length ? [{ t: `Normalité douteuse (Shapiro-Wilk) dans : ${f.map((v) => v.nom).join(', ')}. Avec un petit effectif, préférez le ${nom}.`, lien }] : [];
};
const med = (g, d) => `${nb(S.mediane(g.x), d)} ${ic(S.quantile(g.x, 0.25), S.quantile(g.x, 0.75), d)}`;
const objets = (g) => g.map((v, i) => `g${i + 1} <- ${rv(v.x)}  # ${v.nom.replace(/\n/g, ' ')}`).join('\n');
const long = (g) => `valeur <- c(\n${g.map((v) => `  ${v.x.join(', ')}`).join(',\n')})\ngroupe <- factor(rep(${rt(g.map((v) => v.nom))},\n  times = ${rv(g.map((v) => v.x.length))}), levels = ${rt(g.map((v) => v.nom))})`;
const matrice = (O, l, c) => `tab <- matrix(${rv(O.flat())},\n  nrow = ${O.length}, byrow = TRUE,\n  dimnames = list(${rt(l)}, ${rt(c)}))`;
const paire = (d) => { const x = d.L.map((l) => l[0]), y = d.L.map((l) => l[1]); return [x, y]; };
const lignesMin = (d, m) => { if (d.L.length < m) throw new Souci(`${d.L.length} ligne${d.L.length > 1 ? 's' : ''} complète${d.L.length > 1 ? 's' : ''} : il en faut au moins ${m}.`); };

function tStudent({ groupes: g, resume }, o) {
  let a, b, d, extra = [], graphique, tab, r;
  if (resume) {
    [a, b] = resume;
    for (const v of resume) { if (!(v.n >= 2 && Number.isInteger(v.n))) throw new Souci('L’effectif de chaque groupe doit être un entier, au moins 2.'); if (!Number.isFinite(v.m) || !(v.s > 0)) throw new Souci('Indiquez la moyenne et un écart-type positif pour chaque groupe.'); }
    d = deci([a.m, b.m, a.s, b.s]);
    tab = { titre: 'Résumé par groupe', entetes: ['Groupe', 'n', 'Moyenne ± ET'], lignes: resume.map((v) => [v.nom, String(v.n), `${nb(v.m, d)} ± ${nb(v.s, d)}`]) };
    r = `# À partir des moyennes et écarts-types\nm <- ${rv([a.m, b.m])}; s <- ${rv([a.s, b.s])}; n <- ${rv([a.n, b.n])}\nse <- sqrt(sum(s^2 / n))\ndf <- se^4 / sum((s^2 / n)^2 / (n - 1))\nt <- (m[1] - m[2]) / se\nc(t = t, df = df, p = 2 * pt(-abs(t), df))  # Welch`;
  } else {
    taille(g, 2);
    if (g.every((v) => constant(v.x))) throw new Souci('Toutes les valeurs sont identiques dans chaque groupe : le test ne peut pas être calculé.');
    [a, b] = g.map((v) => ({ nom: v.nom, n: v.x.length, m: S.moyenne(v.x), s: S.ecartType(v.x) }));
    d = deci(g.flatMap((v) => v.x)); tab = resumeGroupes(g, d); graphique = boites(g, S.quantile);
    extra = normalite(g, 'mann-whitney', 'test de Mann-Whitney');
    r = `${objets(g)}\nt.test(g1, g2)                    # Welch\nt.test(g1, g2, var.equal = TRUE)  # Student, variances égales\nshapiro.test(g1); shapiro.test(g2)`;
  }
  const s = S.studentResume(a, b), v = o.variante === 'egales' ? s.egales : s.welch, nom = o.variante === 'egales' ? 't de Student' : 't de Welch';
  const rapport = Math.max(a.s, b.s) / Math.min(a.s, b.s);
  if (o.variante === 'egales' && rapport > 1.5) extra.push({ t: `Les écarts-types sont assez différents (rapport ${nb(rapport, 1)}). La version de Welch est plus sûre.` });
  return {
    vedette: { label: `p, test ${nom}`, valeur: pv(v.p) }, p: v.p,
    cles: [['Différence des moyennes', `${nb(v.diff, d)}`], ['IC 95 % de la différence', ic(v.bas, v.haut, d)], ['t', nb(v.t, 3)], ['Degrés de liberté', nb(v.df, o.variante === 'egales' ? 0 : 1)], ['d de Cohen', nb(s.cohen, 2)]],
    tableaux: [tab, { titre: 'Les deux versions du test', entetes: ['Version', 't', 'ddl', 'p'], lignes: [['Welch (variances libres)', nb(s.welch.t, 3), nb(s.welch.df, 1), pv(s.welch.p)], ['Student (variances égales)', nb(s.egales.t, 3), nb(s.egales.df, 0), pv(s.egales.p)]] }],
    phrase: `La moyenne était de ${nb(a.m, d)} ± ${nb(a.s, d)} dans le groupe « ${a.nom} » (n = ${a.n}) et de ${nb(b.m, d)} ± ${nb(b.s, d)} dans le groupe « ${b.nom} » (n = ${b.n}). ${sig(v.p) ? 'La différence était statistiquement significative' : 'La différence n’était pas statistiquement significative'} ${CONCLUT} (test ${nom}, ${pe(v.p)} ; différence ${nb(v.diff, d)}, IC 95 % ${ic(v.bas, v.haut, d)}).`,
    alertes: [...extra, ...(sig(v.p) ? [] : [{ t: pasDePreuve }])], r, graphique,
  };
}

function mannWhitney({ groupes: g }) {
  taille(g, 2);
  const [x, y] = g.map((v) => v.x), m = S.mannWhitney(x, y), d = deci(g.flatMap((v) => v.x));
  if (constant([...x, ...y])) throw new Souci('Toutes les valeurs sont identiques : le test ne peut pas être calculé.');
  return {
    vedette: { label: 'p, test de Mann-Whitney', valeur: pv(m.p) }, p: m.p,
    cles: [['U (W dans R)', nn(m.U, 1)], ['Calcul de p', m.exact ? 'exact' : 'approximation normale, correction de continuité'], ['Corrélation bisériale des rangs', nb(m.effet, 2)]],
    tableaux: [resumeGroupes(g, d)],
    phrase: `La médiane [Q1 ; Q3] était de ${med(g[0], d)} dans le groupe « ${g[0].nom} » (n = ${x.length}) et de ${med(g[1], d)} dans le groupe « ${g[1].nom} » (n = ${y.length}). ${sig(m.p) ? 'La différence était statistiquement significative' : 'La différence n’était pas statistiquement significative'} ${CONCLUT} (test de Mann-Whitney, ${pe(m.p)}).`,
    alertes: sig(m.p) ? [] : [{ t: pasDePreuve }],
    r: `${objets(g)}\nwilcox.test(g1, g2${m.exact ? '' : ', exact = FALSE'})`, graphique: boites(g, S.quantile),
  };
}

function apparie(D, type) {
  lignesMin(D, type === 't' ? 2 : 1);
  const [x, y] = paire(D), diff = x.map((v, i) => +(y[i] - v).toPrecision(12)), d = deci([...x, ...y]), g = [{ nom: D.noms[0], x }, { nom: D.noms[1], x: y }];
  const tab = [resumeGroupes([...g, { nom: `Différence (${D.noms[1]} − ${D.noms[0]})`, x: diff }], d)], gr = boites(g, S.quantile), code = `avant <- ${rv(x)}  # ${D.noms[0]}\napres <- ${rv(y)}  # ${D.noms[1]}\n`;
  if (type === 't') {
    if (constant(diff)) throw new Souci('Toutes les différences sont identiques : le test ne peut pas être calculé.');
    const t = S.studentApparie(y, x);
    return {
      vedette: { label: 'p, test t apparié', valeur: pv(t.p) }, p: t.p,
      cles: [['Différence moyenne', nb(t.diff, d)], ['IC 95 %', ic(t.bas, t.haut, d)], ['t', nb(t.t, 3)], ['Degrés de liberté', String(t.df)], ['Taille d’effet (dz)', nb(t.dz, 2)]], tableaux: tab,
      phrase: `La moyenne est passée de ${nb(S.moyenne(x), d)} (${D.noms[0]}) à ${nb(S.moyenne(y), d)} (${D.noms[1]}) chez ${t.n} sujets, soit une différence moyenne de ${nb(t.diff, d)} (IC 95 % ${ic(t.bas, t.haut, d)}). ${sig(t.p) ? 'Cette variation était statistiquement significative' : 'Cette variation n’était pas statistiquement significative'} ${CONCLUT} (test t apparié, ${pe(t.p)}).`,
      alertes: [...normalite([{ nom: 'les différences', x: diff }], 'wilcoxon', 'test des rangs signés de Wilcoxon'), ...(sig(t.p) ? [] : [{ t: pasDePreuve }])], r: `${code}t.test(apres, avant, paired = TRUE)\nshapiro.test(apres - avant)`, graphique: gr,
    };
  }
  const w = S.wilcoxon(y, x);
  if (!w.n) throw new Souci('Toutes les différences sont nulles : le test ne peut pas être calculé.');
  return {
    vedette: { label: 'p, test de Wilcoxon apparié', valeur: pv(w.p) }, p: w.p,
    cles: [['V (somme des rangs positifs)', nn(w.V, 1)], ['Paires utilisées', String(w.n)], ['Différences nulles écartées', String(w.nuls)], ['Calcul de p', w.exact ? 'exact' : 'approximation normale, correction de continuité']], tableaux: tab,
    phrase: `La médiane [Q1 ; Q3] était de ${med(g[0], d)} (${D.noms[0]}) et de ${med(g[1], d)} (${D.noms[1]}) chez ${x.length} sujets. ${sig(w.p) ? 'La variation était statistiquement significative' : 'La variation n’était pas statistiquement significative'} ${CONCLUT} (test des rangs signés de Wilcoxon, ${pe(w.p)}).`,
    alertes: [...(w.n < 6 ? [{ t: 'Avec moins de 6 paires, ce test ne peut pas être significatif au seuil de 5 %.' }] : []), ...(sig(w.p) ? [] : [{ t: pasDePreuve }])], r: `${code}wilcox.test(apres, avant, paired = TRUE${w.exact ? '' : ', exact = FALSE'})`, graphique: gr,
  };
}

function anova({ groupes: g }) {
  taille(g, 2);
  if (g.every((v) => constant(v.x))) throw new Souci('Toutes les valeurs sont identiques dans chaque groupe : le test ne peut pas être calculé.');
  const X = g.map((v) => v.x), a = S.anova(X), l = S.levene(X), w = X.some(constant) ? null : S.anovaWelch(X), d = deci(X.flat()), inegales = l.p < 0.05;
  return {
    vedette: { label: 'p, ANOVA à un facteur', valeur: pv(a.p) }, p: a.p,
    cles: [['F', nb(a.F, 3)], ['Degrés de liberté', `${a.df1} et ${a.df2}`], ['Êta carré (part expliquée)', nb(a.eta2, 3)], ['Égalité des variances (Levene)', pe(l.p)], ...(w ? [['ANOVA de Welch', pe(w.p)]] : [])],
    tableaux: [resumeGroupes(g, d), { titre: 'Tableau d’analyse de la variance', entetes: ['Source', 'Somme des carrés', 'ddl', 'Carré moyen', 'F', 'p'], lignes: [['Entre groupes', nb(a.sce, 2), String(a.df1), nb(a.cme, 2), nb(a.F, 3), pv(a.p)], ['Résiduelle', nb(a.scr, 2), String(a.df2), nb(a.cmr, 2), '', '']] }, deuxADeux('Comparaisons deux à deux (Tukey)', S.tukey(X), g)],
    phrase: `Les moyennes étaient de ${g.map((v) => `${nb(S.moyenne(v.x), d)} ± ${nb(S.ecartType(v.x), d)} (${v.nom}, n = ${v.x.length})`).join(', ')}. ${sig(a.p) ? 'Au moins une moyenne différait des autres' : 'Aucune différence statistiquement significative n’a été mise en évidence'} ${CONCLUT} (ANOVA à un facteur, F(${a.df1} ; ${a.df2}) = ${nb(a.F, 2)}, ${pe(a.p)}).`,
    alertes: [...(inegales ? [{ t: `Les variances semblent différentes (test de Levene, ${pe(l.p)}). Présentez plutôt l’ANOVA de Welch${w ? ` (${pe(w.p)})` : ''}.` }] : []), ...normalite(g, 'kruskal-wallis', 'test de Kruskal-Wallis'), ...(sig(a.p) ? [] : [{ t: 'L’ANOVA n’étant pas significative, les comparaisons deux à deux ne sont en principe pas interprétées.' }])],
    r: `${long(g)}\nmodele <- aov(valeur ~ groupe)\nsummary(modele)\nTukeyHSD(modele)\noneway.test(valeur ~ groupe)  # Welch, variances inégales`, graphique: boites(g, S.quantile),
  };
}

function kruskal({ groupes: g }) {
  taille(g, 2);
  const X = g.map((v) => v.x);
  if (constant(X.flat())) throw new Souci('Toutes les valeurs sont identiques : le test ne peut pas être calculé.');
  const k = S.kruskal(X), d = deci(X.flat());
  return {
    vedette: { label: 'p, test de Kruskal-Wallis', valeur: pv(k.p) }, p: k.p,
    cles: [['H', nb(k.H, 3)], ['Degrés de liberté', String(k.df)], ['Rangs moyens', k.rangsMoyens.map((v) => nb(v, 1)).join(' / ')]],
    tableaux: [resumeGroupes(g, d), deuxADeux('Comparaisons deux à deux (Dunn, correction de Holm)', k.dunn, g)],
    phrase: `Les médianes [Q1 ; Q3] étaient de ${g.map((v) => `${med(v, d)} (${v.nom}, n = ${v.x.length})`).join(', ')}. ${sig(k.p) ? 'Au moins un groupe différait des autres' : 'Aucune différence statistiquement significative n’a été mise en évidence'} ${CONCLUT} (test de Kruskal-Wallis, H = ${nb(k.H, 2)}, ddl = ${k.df}, ${pe(k.p)}).`,
    alertes: [...(X.some((x) => x.length < 5) ? [{ t: 'Un groupe compte moins de 5 valeurs : la valeur de p est approximative.' }] : []), ...(sig(k.p) ? [] : [{ t: 'Le test global n’étant pas significatif, les comparaisons deux à deux ne sont en principe pas interprétées.' }])],
    r: `${long(g)}\nkruskal.test(valeur ~ groupe)\n# install.packages("rstatix")\nrstatix::dunn_test(data.frame(valeur, groupe), valeur ~ groupe, p.adjust.method = "holm")`, graphique: boites(g, S.quantile),
  };
}

function friedman(D) {
  lignesMin(D, 3);
  if (D.L.every(constant)) throw new Souci('Les mesures ne varient chez aucun sujet : le test ne peut pas être calculé.');
  const f = S.friedman(D.L), g = D.noms.map((nom, j) => ({ nom, x: D.L.map((l) => l[j]) })), d = deci(D.L.flat());
  return {
    vedette: { label: 'p, test de Friedman', valeur: pv(f.p) }, p: f.p,
    cles: [['Chi-2 de Friedman', nb(f.Q, 3)], ['Degrés de liberté', String(f.df)], ['W de Kendall (concordance)', nb(f.kendallW, 2)], ['Sujets', String(D.L.length)]],
    tableaux: [resumeGroupes(g, d), deuxADeux('Comparaisons deux à deux (Wilcoxon apparié, correction de Holm)', f.posthoc, g)],
    phrase: `Chez ${D.L.length} sujets mesurés ${D.noms.length} fois, les médianes [Q1 ; Q3] étaient de ${g.map((v) => `${med(v, d)} (${v.nom})`).join(', ')}. ${sig(f.p) ? 'Au moins une mesure différait des autres' : 'Aucune différence statistiquement significative n’a été mise en évidence'} ${CONCLUT} (test de Friedman, ${pe(f.p)}).`,
    alertes: D.L.length < 10 ? [{ t: 'Moins de 10 sujets : la valeur de p est approximative.' }] : [],
    r: `mesures <- matrix(${rv(D.L.flat())},\n  ncol = ${D.noms.length}, byrow = TRUE)\nfriedman.test(mesures)`, graphique: boites(g, S.quantile),
  };
}

function cochran(D) {
  lignesMin(D, 3);
  if (D.L.every(constant)) throw new Souci('Aucun sujet ne change de réponse : le test ne peut pas être calculé.');
  const c = S.cochranQ(D.L), utiles = D.L.filter((l) => !constant(l)).length;
  return {
    vedette: { label: 'p, test Q de Cochran', valeur: pv(c.p) }, p: c.p, cles: [['Q', nb(c.Q, 3)], ['Degrés de liberté', String(c.df)], ['Sujets', String(D.L.length)], ['Sujets dont la réponse change', String(utiles)]],
    tableaux: [{ titre: 'Proportion de « oui » par mesure', entetes: ['Mesure', 'Oui', 'Proportion'], lignes: D.noms.map((m, j) => [m, `${S.somme(D.L.map((l) => l[j]))} / ${D.L.length}`, pc(c.proportions[j])]) }],
    phrase: `Les proportions observées étaient de ${D.noms.map((m, j) => `${pc(c.proportions[j])} (${m})`).join(', ')} chez ${D.L.length} sujets. ${sig(c.p) ? 'Elles différaient de façon statistiquement significative' : 'Elles ne différaient pas de façon statistiquement significative'} ${CONCLUT} (test Q de Cochran, Q = ${nb(c.Q, 2)}, ddl = ${c.df}, ${pe(c.p)}).`,
    alertes: utiles * D.noms.length < 24 ? [{ t: 'Peu de sujets changent de réponse : la valeur de p est approximative.' }] : [],
    r: `reponses <- matrix(${rv(D.L.flat())},\n  ncol = ${D.noms.length}, byrow = TRUE)\ndf <- data.frame(id = factor(row(reponses)), temps = factor(col(reponses)),\n  reponse = c(reponses))\n# install.packages("rstatix")\nrstatix::cochran_qtest(df, reponse ~ temps | id)`,
  };
}

const marges = (O) => { entier(O); if (O.some((l) => !S.somme(l)) || O[0].some((_, j) => !S.somme(O.map((l) => l[j])))) throw new Souci('Une ligne ou une colonne est entièrement vide. Remplissez-la ou supprimez-la.'); };
const pourcentages = (T) => ({ titre: 'Effectifs et pourcentages en ligne', entetes: ['', ...T.colonnes, 'Total'], lignes: T.O.map((l, i) => { const t = S.somme(l); return [T.lignes[i], ...l.map((v) => `${v} (${pc(v / t)})`), String(t)]; }) });

function chi2(T, o) {
  marges(T.O);
  const c = S.chi2(T.O), carre = c.df === 1, yates = carre && o.yates === 'oui', p = yates ? c.pYates : c.p, st = yates ? c.yates : c.stat, faible = c.minE < 5;
  const al = [];
  if (faible) al.push({ t: `${Math.round(c.partPetits * 100)} % des cases ont un effectif théorique inférieur à 5 (minimum ${nb(c.minE, 1)}). ${c.minE < 1 || c.partPetits > 0.2 ? 'Le Chi-2 n’est pas fiable ici : utilisez le test exact de Fisher.' : 'C’est encore acceptable (20 % des cases au plus, aucune sous 1), mais le test de Fisher est une bonne vérification.'}`, lien: 'fisher' });
  if (!sig(p)) al.push({ t: 'Une absence de liaison significative ne prouve pas que les variables sont indépendantes.' });
  return {
    vedette: { label: `p, Chi-2${yates ? ' avec correction de Yates' : ' de Pearson'}`, valeur: pv(p) }, p,
    cles: [['Chi-2', nb(st, 3)], ['Degrés de liberté', String(c.df)], ['Plus petit effectif théorique', nb(c.minE, 1)], ['V de Cramér', nb(c.cramer, 2)], ...(carre ? [[yates ? 'Sans correction' : 'Avec correction de Yates', pe(yates ? c.p : c.pYates)]] : []), ...(c.tendance ? [['Test de tendance, si les catégories sont ordonnées', pe(c.tendance.p)]] : [])],
    tableaux: [pourcentages(T), { titre: 'Effectifs théoriques', entetes: ['', ...T.colonnes], lignes: c.E.map((l, i) => [T.lignes[i], ...l.map((v) => nb(v, 1))]) }],
    phrase: `${sig(p) ? 'Il existait une liaison statistiquement significative entre les deux variables' : 'Aucune liaison statistiquement significative n’a été mise en évidence entre les deux variables'} ${CONCLUT} (test du Chi-2${yates ? ' avec correction de Yates' : ''}, χ² = ${nb(st, 2)}, ddl = ${c.df}, ${pe(p)}, n = ${c.N}).`,
    alertes: al, r: `${matrice(T.O, T.lignes, T.colonnes)}\nchisq.test(tab${carre ? `, correct = ${yates ? 'TRUE' : 'FALSE'}` : ''})\nchisq.test(tab)$expected  # effectifs théoriques\nprop.table(tab, 1)        # pourcentages en ligne`,
  };
}

function fisher(T) {
  marges(T.O);
  const deux = T.O.length === 2 && T.O[0].length === 2, code = matrice(T.O, T.lignes, T.colonnes);
  let p, cles = [];
  if (deux) {
    const f = S.fisher22(T.O); p = f.p;
    cles = [['Odds ratio (estimation conditionnelle)', nb(f.or, 2)], ['IC 95 % exact', ic(f.bas, f.haut)]];
  } else {
    const f = S.fisherRC(T.O);
    if (!f) throw new Souci(`Trop de tableaux possibles pour un calcul exact dans le navigateur. Utilisez le Chi-2, ou R : fisher.test(tab, simulate.p.value = TRUE).`);
    p = f.p; cles = [['Tableaux énumérés', nn(f.tableaux, 0)]];
  }
  return {
    vedette: { label: 'p, test exact de Fisher', valeur: pv(p) }, p, cles: [...cles, ['Total', String(S.somme(T.O.flat()))]], tableaux: [pourcentages(T)],
    phrase: `${sig(p) ? 'Il existait une liaison statistiquement significative entre les deux variables' : 'Aucune liaison statistiquement significative n’a été mise en évidence entre les deux variables'} ${CONCLUT} (test exact de Fisher bilatéral, ${pe(p)}, n = ${S.somme(T.O.flat())}).`,
    alertes: [...(deux ? [{ t: 'Cet odds ratio diffère légèrement de ad/bc, donné par l’outil Odds ratio et risque relatif : les deux sont corrects, précisez la méthode.', lien: 'odds-ratio-risque-relatif' }] : []), ...(sig(p) ? [] : [{ t: 'Une absence de liaison significative ne prouve pas que les variables sont indépendantes.' }])], r: `${code}\nfisher.test(tab)`,
  };
}

function mcnemar(T) {
  entier(T.O);
  const [[a, b], [c, d]] = T.O, n = a + b + c + d;
  if (!n) throw new Souci('Remplissez le tableau pour lancer le calcul.');
  if (!(b + c)) throw new Souci('Aucun sujet n’a changé de réponse : le test ne peut pas être calculé.');
  const m = S.mcnemar(b, c), exact = m.n < 25, p = exact ? m.pExact : m.p;
  return {
    vedette: { label: `p, McNemar ${exact ? 'exact' : 'corrigé'}`, valeur: pv(p) }, p, cles: [['Paires discordantes', `${b} et ${c}`], ['Chi-2 corrigé', nb(m.stat, 3)], ['p du Chi-2 corrigé', pv(m.p)], ['p exact (binomial)', pv(m.pExact)]],
    tableaux: [{ titre: 'Proportion de « oui »', entetes: ['Moment', 'Oui', 'Proportion'], lignes: [['Avant', `${a + b} / ${n}`, pc((a + b) / n)], ['Après', `${a + c} / ${n}`, pc((a + c) / n)]] }],
    phrase: `La proportion de « oui » était de ${pc((a + b) / n)} avant et de ${pc((a + c) / n)} après chez ${n} sujets. ${sig(p) ? 'Le changement était statistiquement significatif' : 'Le changement n’était pas statistiquement significatif'} ${CONCLUT} (test de McNemar${exact ? ' exact' : ' avec correction de continuité'}, ${pe(p)}).`,
    alertes: exact ? [{ t: `Moins de 25 paires discordantes (${m.n}) : la version exacte est retenue.` }] : [], r: `${matrice(T.O, T.lignes, T.colonnes)}\nmcnemar.test(tab)\nbinom.test(${b}, ${b + c})  # version exacte`,
  };
}

function correlation(D, o) {
  lignesMin(D, 4);
  const [x, y] = paire(D);
  if (constant(x) || constant(y)) throw new Souci('Une des deux variables ne varie pas : la corrélation ne peut pas être calculée.');
  const P = S.pearson(x, y), s = S.spearman(x, y), k = S.kendall(x, y), n = x.length;
  const c = { pearson: ['r de Pearson', P.r, P.p], spearman: ['rho de Spearman', s.rho, s.p], kendall: ['tau de Kendall', k.tau, k.p] }[o.methode] ?? ['r de Pearson', P.r, P.p], [nom, v, p] = c, f = Math.abs(v), sens = v > 0 ? 'positive' : 'négative';
  return {
    vedette: { label: nom, valeur: nb(v, 3) }, p,
    cles: [['p', pv(p)], ...(o.methode === 'pearson' || !o.methode ? [['IC 95 % de r', ic(P.bas, P.haut)], ['R² (part de variance)', nb(P.r2, 3)]] : []), ['Paires', String(n)]],
    tableaux: [{ titre: 'Les trois coefficients', entetes: ['Coefficient', 'Valeur', 'p'], lignes: [['Pearson (liaison linéaire)', nb(P.r, 3), pv(P.p)], ['Spearman (rangs)', nb(s.rho, 3), pv(s.p)], ['Kendall (rangs, tau-b)', nb(k.tau, 3), pv(k.p)]] }, { titre: 'Régression linéaire simple', entetes: ['Élément', 'Valeur'], lignes: [['Équation', `${D.noms[1]} = ${nb(P.origine, 3)} ${P.pente < 0 ? '−' : '+'} ${nb(Math.abs(P.pente), 3)} × ${D.noms[0]}`], ['IC 95 % de la pente', ic(P.penteBas, P.penteHaut, 3)]] }],
    phrase: sig(p) ? `Il existait une corrélation ${sens} statistiquement significative ${CONCLUT} entre « ${D.noms[0]} » et « ${D.noms[1]} » (${nom} = ${nb(v, 2)}, ${pe(p)}, n = ${n}).` : `Aucune corrélation statistiquement significative n’a été mise en évidence ${CONCLUT} entre « ${D.noms[0]} » et « ${D.noms[1]} » (${nom} = ${nb(v, 2)}, ${pe(p)}, n = ${n}).`,
    alertes: [{ t: 'Une corrélation ne démontre pas un lien de cause à effet.' }, ...(Math.abs(P.r - s.rho) > 0.2 ? [{ t: 'Pearson et Spearman diffèrent nettement : regardez le nuage de points, il y a peut-être une valeur extrême ou une relation courbe.' }] : []), ...(sig(p) && f < 0.3 ? [{ t: 'La liaison est significative mais faible : ne la surinterprétez pas.' }] : [])],
    r: `x <- ${rv(x)}  # ${D.noms[0]}\ny <- ${rv(y)}  # ${D.noms[1]}\ncor.test(x, y)\ncor.test(x, y, method = "spearman"${s.exact ? '' : ', exact = FALSE'})\ncor.test(x, y, method = "kendall"${k.exact ? '' : ', exact = FALSE'})\nsummary(lm(y ~ x))`, graphique: nuage(x, y, D.noms, P),
  };
}

function shapiro({ x }) {
  if (x.length < 3 || x.length > 5000) throw new Souci('Le test de Shapiro-Wilk demande entre 3 et 5 000 valeurs.');
  if (constant(x)) throw new Souci('Toutes les valeurs sont identiques : le test ne peut pas être calculé.');
  const s = S.shapiro(x), d = S.descriptif(x);
  return {
    vedette: { label: 'p, test de Shapiro-Wilk', valeur: pv(s.p) }, p: s.p, cles: [['W', nb(s.W, 4)], ['Effectif', String(d.n)], ['Asymétrie', nb(d.asymetrie, 2)]], tableaux: [resumeGroupes([{ nom: 'Série', x }], deci(x))],
    phrase: sig(s.p) ? `L’hypothèse d’une distribution normale était rejetée ${CONCLUT} (test de Shapiro-Wilk, W = ${nb(s.W, 3)}, ${pe(s.p)}, n = ${d.n}).` : `L’hypothèse d’une distribution normale n’était pas rejetée ${CONCLUT} (test de Shapiro-Wilk, W = ${nb(s.W, 3)}, ${pe(s.p)}, n = ${d.n}).`,
    alertes: [...(d.n < 20 && !sig(s.p) ? [{ t: 'Avec un petit effectif, le test détecte mal les écarts à la normalité. Regardez aussi l’histogramme.' }] : []), ...(d.n > 100 && sig(s.p) ? [{ t: 'Avec un grand effectif, un écart sans importance pratique suffit à rejeter la normalité. Fiez-vous surtout à l’histogramme.' }] : [])],
    r: `x <- ${rv(x)}\nshapiro.test(x)\nhist(x)\nqqnorm(x); qqline(x)`, graphique: histogramme(x),
  };
}

function descriptives({ x, manquants }) {
  if (x.length < 2) throw new Souci('Saisissez au moins 2 valeurs.');
  const s = S.descriptif(x), d = deci(x);
  return {
    vedette: { label: 'Moyenne ± écart-type', valeur: `${nb(s.moyenne, d)} ± ${nb(s.ecartType, d)}` },
    cles: [['Effectif', String(s.n)], ...(manquants ? [['Valeurs manquantes', String(manquants)]] : []), ['Médiane [Q1 ; Q3]', `${nb(s.mediane, d)} ${ic(s.q1, s.q3, d)}`], ['Minimum – maximum', `${nn(s.min, 4)} – ${nn(s.max, 4)}`], ['IC 95 % de la moyenne', ic(s.icBas, s.icHaut, d)]],
    tableaux: [{ titre: 'Autres indicateurs', entetes: ['Indicateur', 'Valeur'], lignes: [['Variance', nb(s.ecartType ** 2, d + 1)], ['Erreur type', nb(s.erreurType, d + 1)], ['Coefficient de variation', s.moyenne ? `${nb(s.cv, 1)} %` : '—'], ['Asymétrie', nb(s.asymetrie, 2)], ['Étendue interquartile', nb(s.q3 - s.q1, d)]] }],
    phrase: `La moyenne était de ${nb(s.moyenne, d)} ± ${nb(s.ecartType, d)}, avec des extrêmes de ${nn(s.min, 4)} et ${nn(s.max, 4)}. La médiane était de ${nb(s.mediane, d)} ${ic(s.q1, s.q3, d)} (n = ${s.n}).`,
    alertes: Math.abs(s.asymetrie) > 1 ? [{ t: 'La distribution est nettement asymétrique : présentez plutôt la médiane et l’intervalle interquartile.' }] : [], r: `x <- ${rv(x)}\nmean(x); sd(x)\nmedian(x); quantile(x)\nt.test(x)$conf.int  # IC 95 % de la moyenne\nhist(x)`, graphique: histogramme(x),
  };
}

function kaplan({ groupes: g }) {
  g.forEach((v) => { if (v.temps.length < 2) throw new Souci(`« ${v.nom} » contient un seul sujet : il en faut au moins 2.`); });
  if (!g.some((v) => v.ev.includes(1))) throw new Souci('Aucun événement (1) dans les données : la survie ne peut pas être estimée.');
  const K = g.map((v) => ({ nom: v.nom, km: S.kaplanMeier(v.temps, v.ev) })), lr = g.length > 1 ? S.logrank(g) : null, m = (v) => (v == null ? 'non atteinte' : nn(v, 2));
  const fin = Math.min(...K.map((k) => k.km.pts.at(-1).t)), reperes = [...new Set([0.25, 0.5, 0.75, 1].map((f) => +(fin * f).toPrecision(2)))].filter((t) => t > 0 && t <= fin), en = (k, t) => k.km.pts.filter((p) => p.t <= t).at(-1);
  return {
    vedette: lr ? { label: 'p, test du log-rank', valeur: pv(lr.p) } : { label: 'Médiane de survie', valeur: m(K[0].km.mediane) }, p: lr?.p,
    cles: lr ? [['Chi-2 du log-rank', nb(lr.stat, 3)], ['Degrés de liberté', String(lr.df)]] : [['Sujets', String(K[0].km.n)], ['Événements', String(K[0].km.evenements)]],
    tableaux: [{ titre: 'Résumé', entetes: ['Groupe', 'Sujets', 'Événements', ...(lr ? ['Attendus'] : []), 'Médiane de survie'], lignes: K.map((k, i) => [k.nom, String(k.km.n), String(k.km.evenements), ...(lr ? [nb(lr.E[i], 1)] : []), m(k.km.mediane)]) },
      { titre: 'Survie estimée, en % [IC 95 %]', entetes: ['Délai', ...K.map((k) => k.nom)], lignes: reperes.map((t) => [nn(t, 2), ...K.map((k) => { const p = en(k, t); return p ? `${nb(p.S * 100, 1)} ${p.S > 0 ? icp(p.bas, p.haut) : ''}` : '100,0'; })]) }],
    phrase: lr ? `La médiane de survie était de ${K.map((k) => `${m(k.km.mediane)} (${k.nom}, n = ${k.km.n})`).join(' et de ').replace(/de non atteinte/g, 'non atteinte')}. ${sig(lr.p) ? 'Les courbes de survie différaient de façon statistiquement significative' : 'Les courbes de survie ne différaient pas de façon statistiquement significative'} ${CONCLUT} (test du log-rank, ${pe(lr.p)}).`.replace('était de non atteinte', 'était non atteinte') : `Sur ${K[0].km.n} sujets, ${K[0].km.evenements} ont présenté l’événement. La médiane de survie ${K[0].km.mediane == null ? 'n’était pas atteinte' : `était de ${m(K[0].km.mediane)}`} (méthode de Kaplan-Meier).`,
    alertes: [...(g.some((v) => S.somme(v.ev) < 5) ? [{ t: 'Un groupe compte moins de 5 événements : les estimations sont peu précises.' }] : []), ...(lr ? [{ t: 'Le log-rank ne tient pas compte des autres facteurs (âge, stade…). Pour un effet ajusté, il faut un modèle de Cox.' }] : [])],
    r: `library(survival)\ndelai <- ${rv(g.flatMap((v) => v.temps))}\nevenement <- ${rv(g.flatMap((v) => v.ev))}\n${lr ? `groupe <- rep(${rt(g.map((v) => v.nom))}, times = ${rv(g.map((v) => v.temps.length))})\n` : ''}courbe <- survfit(Surv(delai, evenement) ~ ${lr ? 'groupe' : '1'})\ncourbe; plot(courbe)${lr ? '\nsurvdiff(Surv(delai, evenement) ~ groupe)' : ''}`, graphique: courbes(K),
  };
}

function risques(T, o) {
  marges(T.O);
  const [[a, b], [c, d]] = T.O, r = S.risques(a, b, c, d), ct = o.schema === 'castemoins', tv = o.schema === 'transversale', f = (v) => `${nb(v.v)} ${ic(v.bas, v.haut)}`, m = ct ? r.or : r.rr, nom = ct ? 'Odds ratio' : tv ? 'Rapport de prévalences' : 'Risque relatif', chi = S.chi2(T.O), p = chi.minE < 5 ? S.fisher22(T.O).p : chi.p, tp = chi.minE < 5 ? 'test exact de Fisher' : 'test du Chi-2', prob = m.bas > 1 || m.haut < 1;
  return {
    vedette: { label: `${nom} [IC 95 %]`, valeur: f(m) }, p,
    cles: [...(ct ? [] : [['Odds ratio [IC 95 %]', f(r.or)], [tv ? 'Différence de prévalence' : 'Différence de risque', `${nb(100 * r.dr.v, 1)} points ${icp(r.dr.bas, r.dr.haut)}`]]), [`p (${tp})`, pv(p)]],
    tableaux: [ct ? { titre: 'Exposition', entetes: ['Groupe', 'Exposés', 'Proportion'], lignes: [['Malades (cas)', `${a} / ${a + c}`, pc(a / (a + c))], ['Non malades (témoins)', `${b} / ${b + d}`, pc(b / (b + d))]] } : { titre: `${tv ? 'Prévalence' : 'Risque'} dans chaque groupe`, entetes: ['Groupe', 'Malades', tv ? 'Prévalence' : 'Risque'], lignes: [[T.lignes[0], `${a} / ${a + b}`, pc(r.r1)], [T.lignes[1], `${c} / ${c + d}`, pc(r.r0)]] }],
    phrase: ct ? `L’exposition était retrouvée chez ${pc(a / (a + c))} des cas et ${pc(b / (b + d))} des témoins, soit un odds ratio de ${nb(m.v)} (IC 95 % ${ic(m.bas, m.haut)} ; ${tp}, ${pe(p)}). ${prob ? 'L’association était statistiquement significative.' : 'L’intervalle contient 1 : l’association n’était pas statistiquement significative.'}` : `${tv ? 'La prévalence' : 'Le risque'} était de ${pc(r.r1)} chez les exposés et de ${pc(r.r0)} chez les non-exposés, soit un ${tv ? 'rapport de prévalences' : 'risque relatif'} de ${nb(m.v)} (IC 95 % ${ic(m.bas, m.haut)} ; ${tp}, ${pe(p)}). ${prob ? 'L’association était statistiquement significative.' : 'L’intervalle contient 1 : l’association n’était pas statistiquement significative.'}`,
    alertes: [...(prob !== sig(p) ? [{ t: `Résultat à la limite : l’intervalle de confiance et le ${tp} ne concluent pas de la même façon. Restez prudent.` }] : []), ...(r.zero ? [{ t: 'Une case vaut 0 : 0,5 a été ajouté à chaque case pour estimer les rapports (correction de Haldane-Anscombe).' }] : []), ...(ct ? [{ t: 'Dans une étude cas-témoins, le risque relatif ne peut pas être calculé : seul l’odds ratio est affiché.' }] : (r.r0 > 0.1 && Math.abs(Math.log(r.or.v) - Math.log(r.rr.v)) > 0.1 ? [{ t: `La maladie est fréquente : l’odds ratio (${nb(r.or.v)}) s’éloigne du ${tv ? 'rapport de prévalences' : 'risque relatif'} (${nb(r.rr.v)}). Ne lisez pas l’OR comme un risque.` }] : [])), { t: 'Ces mesures sont brutes. Pour tenir compte d’autres facteurs, il faut une régression.' }],
    r: `${matrice(T.O, T.lignes, T.colonnes)}\n# install.packages("epiR")\nepiR::epi.2by2(tab, method = "${ct ? 'case.control' : o.schema === 'transversale' ? 'cross.sectional' : 'cohort.count'}")`,
  };
}

function diagnostic(T, o) {
  marges(T.O);
  const [[vp, fp], [fn, vn]] = T.O, d = S.diagnostic(vp, fp, fn, vn), f = (v) => `${nb(100 * v.v, 1)} ${icp(v.bas, v.haut)}`, prev = o.prevalence, ok = prev > 0 && prev < 100, v = ok ? S.valeursPredictives(d.se.v, d.sp.v, prev / 100) : null;
  return {
    vedette: { label: 'Sensibilité / spécificité', valeur: `${nb(100 * d.se.v, 1)} % / ${nb(100 * d.sp.v, 1)} %` },
    cles: [['Indice de Youden', nb(d.youden, 2)], ['Prévalence dans l’échantillon', pc(d.prevalence)], ...(v ? [[`VPP pour une prévalence de ${nn(prev)} %`, pc(v.vpp)], [`VPN pour une prévalence de ${nn(prev)} %`, pc(v.vpn)]] : [])],
    tableaux: [{ titre: 'Performances du test', entetes: ['Indicateur', 'Valeur [IC 95 %]'], lignes: [['Sensibilité (%)', f(d.se)], ['Spécificité (%)', f(d.sp)], ['Valeur prédictive positive (%)', f(d.vpp)], ['Valeur prédictive négative (%)', f(d.vpn)], ['Exactitude (%)', f(d.exactitude)], ['Rapport de vraisemblance positif', `${nb(d.rvp.v)} ${ic(d.rvp.bas, d.rvp.haut)}`], ['Rapport de vraisemblance négatif', `${nb(d.rvn.v)} ${ic(d.rvn.bas, d.rvn.haut)}`]] }],
    phrase: `La sensibilité du test était de ${nb(100 * d.se.v, 1)} % (IC 95 % ${icp(d.se.bas, d.se.haut)}) et sa spécificité de ${nb(100 * d.sp.v, 1)} % (IC 95 % ${icp(d.sp.bas, d.sp.haut)}). Dans cet échantillon, où la prévalence était de ${pc(d.prevalence)}, la valeur prédictive positive était de ${nb(100 * d.vpp.v, 1)} % et la valeur prédictive négative de ${nb(100 * d.vpn.v, 1)} %.`,
    alertes: [{ t: 'Les valeurs prédictives dépendent de la prévalence. Si votre échantillon ne reflète pas la population, indiquez la prévalence réelle.' }],
    r: `${matrice(T.O, T.lignes, T.colonnes)}\n# install.packages("epiR")\nepiR::epi.tests(tab)`,
  };
}

function kappa(T, o) {
  entier(T.O);
  if (S.somme(T.O.flat()) < 2) throw new Souci('Remplissez le tableau pour lancer le calcul.');
  const k = S.kappa(T.O, o.poids), v = k.kappa;
  if (!Number.isFinite(v)) throw new Souci('Tous les sujets sont dans la même catégorie : le kappa ne peut pas être calculé.');
  const niv = v < 0 ? 'inférieur au hasard' : v <= 0.2 ? 'très faible' : v <= 0.4 ? 'faible' : v <= 0.6 ? 'modéré' : v <= 0.8 ? 'fort' : 'presque parfait', pond = o.poids && o.poids !== 'aucun', nom = pond ? `kappa pondéré (poids ${o.poids === 'lineaire' ? 'linéaires' : 'quadratiques'})` : 'kappa de Cohen';
  return {
    vedette: { label: nom[0].toUpperCase() + nom.slice(1), valeur: nb(v) }, cles: [['IC 95 %', ic(k.bas, k.haut)], ['Accord (Landis et Koch)', niv], ['Concordance observée', pc(k.accord)], ['Sujets', String(k.N)]], tableaux: [],
    phrase: `Les deux observateurs étaient d’accord dans ${pc(k.accord)} des cas (n = ${k.N}). L’accord au-delà du hasard était ${niv} (${nom} = ${nb(v)}, IC 95 % ${ic(k.bas, k.haut)}).`,
    alertes: [...(k.accord > 0.85 && v < 0.6 ? [{ t: 'Forte concordance mais kappa bas : cela arrive quand une catégorie est très majoritaire. Présentez les deux chiffres.' }] : []), ...(k.N < 30 ? [{ t: 'Moins de 30 sujets : l’intervalle de confiance est approximatif.' }] : [])],
    r: `${matrice(T.O, T.lignes, T.colonnes)}\n# install.packages("vcd")\nk <- vcd::Kappa(tab${o.poids === 'quadratique' ? ', weights = "Fleiss-Cohen"' : ''})\nk; confint(k)  # ligne « ${pond ? 'Weighted' : 'Unweighted'} »`,
  };
}

function cronbach(D) {
  lignesMin(D, 3);
  const c = S.cronbach(D.L), a = c.alpha;
  if (!Number.isFinite(a)) throw new Souci('Le score total ne varie pas : l’alpha ne peut pas être calculé.');
  const niv = a < 0.6 ? 'insuffisante' : a < 0.7 ? 'discutable' : a < 0.8 ? 'acceptable' : a < 0.9 ? 'bonne' : 'très élevée', neg = c.items.filter((i) => i.r < 0);
  return {
    vedette: { label: 'Alpha de Cronbach', valeur: nb(a) }, cles: [['Cohérence interne', niv], ['Questions', String(c.k)], ['Répondants', String(c.n)]],
    tableaux: [{ titre: 'Analyse par question', entetes: ['Question', 'Corrélation avec le reste', 'Alpha sans cette question'], lignes: c.items.map((i) => [D.noms[i.j], nb(i.r), nb(i.sans)]) }],
    phrase: `La cohérence interne de l’échelle (${c.k} questions, ${c.n} répondants) était ${niv} (alpha de Cronbach = ${nb(a)}).`,
    alertes: [...(neg.length ? [{ t: `Corrélation négative pour : ${neg.map((i) => D.noms[i.j]).join(', ')}. Cette question est peut-être formulée à l’envers : inversez son codage avant de calculer.` }] : []), ...(a > 0.95 ? [{ t: 'Un alpha supérieur à 0,95 suggère des questions redondantes.' }] : []), ...(c.n < 30 ? [{ t: 'Moins de 30 répondants : l’estimation est peu précise.' }] : [])],
    r: `reponses <- as.data.frame(matrix(${rv(D.L.flat())},\n  ncol = ${c.k}, byrow = TRUE))\n# install.packages("psych")\npsych::alpha(reponses)`,
  };
}

function proportion({ champs: { x, n } }) {
  if (!Number.isInteger(x) || !Number.isInteger(n) || x < 0 || n < 1 || x > n) throw new Souci('Indiquez deux entiers : le nombre de cas ne peut pas dépasser l’effectif.');
  const p = S.icProportion(x, n);
  return {
    vedette: { label: 'Proportion [IC 95 %]', valeur: `${pc(p.p)} ${icp(...p.wilson)}` }, cles: [['Cas / effectif', `${x} / ${n}`]],
    tableaux: [{ titre: 'Selon la méthode', entetes: ['Méthode', 'IC 95 % (en %)'], lignes: [['Wilson (recommandée)', icp(...p.wilson)], ['Exacte de Clopper-Pearson', icp(...p.exact)], ['Classique de Wald', icp(...p.wald)]] }],
    phrase: `La proportion était de ${pc(p.p)} (${x}/${n} ; IC 95 % ${icp(...p.wilson)}, méthode de Wilson).`,
    alertes: Math.min(x, n - x) < 5 ? [{ t: 'Moins de 5 cas (ou de 5 non-cas) : n’utilisez pas la méthode de Wald.' }] : [], r: `prop.test(${x}, ${n}, correct = FALSE)$conf.int  # Wilson\nbinom.test(${x}, ${n})$conf.int                  # exact`,
  };
}

function sujets({ champs: c, mode }) {
  const o = { alpha: c.alpha / 100, puissance: c.puissance / 100, k: c.ratio, bilateral: true }, perte = c.pertes / 100;
  if (!(o.alpha > 0 && o.alpha < 0.5) || !(o.puissance >= 0.5 && o.puissance < 1) || !(o.k > 0) || !(perte >= 0 && perte < 0.9)) throw new Souci('Vérifiez le risque alpha, la puissance (50 à 99 %), le rapport et les pertes attendues.');
  let n, phrase, r;
  if (mode === 'proportions') {
    const [a, b] = [c.p1 / 100, c.p2 / 100];
    if (!(a > 0 && a < 1 && b > 0 && b < 1) || a === b) throw new Souci('Indiquez deux proportions différentes, entre 0 et 100 %.');
    n = S.sujetsProportions(a, b, o); phrase = `détecter une différence entre ${nn(c.p1)} % et ${nn(c.p2)} %`; r = `power.prop.test(p1 = ${a}, p2 = ${b}, sig.level = ${o.alpha}, power = ${o.puissance})`;
  } else if (mode === 'moyennes') {
    if (!(c.diff !== 0 && Number.isFinite(c.diff)) || !(c.sd > 0)) throw new Souci('Indiquez une différence non nulle et un écart-type positif.');
    n = S.sujetsMoyennes(c.diff, c.sd, o); phrase = `détecter une différence de moyennes de ${nn(Math.abs(c.diff), 4)}, avec un écart-type de ${nn(c.sd, 4)}`; r = `power.t.test(delta = ${Math.abs(c.diff)}, sd = ${c.sd}, sig.level = ${o.alpha}, power = ${o.puissance})`;
  } else {
    const p0 = c.p0 / 100;
    if (!(p0 > 0 && p0 < 1) || !(c.or > 0) || c.or === 1) throw new Souci('Indiquez une exposition entre 0 et 100 % et un odds ratio différent de 1.');
    n = S.sujetsCasTemoins(p0, c.or, o); phrase = `détecter un odds ratio de ${nn(c.or)}, avec ${nn(c.p0)} % de témoins exposés`; r = `p0 <- ${p0}; or <- ${c.or}\np1 <- or * p0 / (1 + p0 * (or - 1))  # exposition chez les cas\npower.prop.test(p1 = p1, p2 = p0, sig.level = ${o.alpha}, power = ${o.puissance})`;
  }
  const maj = (v) => Math.ceil(v / (1 - perte) - 1e-9), [n1, n2] = [maj(n.n1), maj(n.n2)], [g1, g2] = mode === 'castemoins' ? ['Cas', 'Témoins'] : ['Groupe 1', 'Groupe 2'];
  if (o.k !== 1) r += '\n# Cette fonction suppose des groupes de même taille.';
  return {
    vedette: { label: 'Nombre total de sujets', valeur: nn(n1 + n2, 0) }, cles: [[g1, nn(n1, 0)], [g2, nn(n2, 0)], ...(perte ? [['Avant majoration pour les pertes', `${nn(n.n1, 0)} et ${nn(n.n2, 0)}`]] : []), ...(n.p1 ? [['Exposition attendue chez les cas', pc(n.p1)]] : [])], tableaux: [],
    phrase: `Pour ${phrase}, avec une puissance de ${nn(c.puissance)} % et un risque alpha bilatéral de ${nn(c.alpha)} %, il faut inclure ${mode === 'castemoins' ? `${nn(n1, 0)} cas et ${nn(n2, 0)} témoins` : `${nn(n1, 0)} sujets dans le groupe 1 et ${nn(n2, 0)} dans le groupe 2`}${perte ? `, en prévoyant ${nn(c.pertes)} % de pertes` : ''}.`,
    alertes: [{ t: 'Justifiez vos hypothèses par la littérature ou une pré-enquête : elles déterminent tout le calcul.' }, ...(n.n1 < 10 || n.n2 < 10 ? [{ t: 'Effectif très faible : la formule devient approximative. Faites vérifier ce calcul.' }] : [])], r,
  };
}

export const calculs = {
  'test-t-student': tStudent, 'mann-whitney': mannWhitney, 'test-t-apparie': (d) => apparie(d, 't'), wilcoxon: (d) => apparie(d, 'w'), anova, 'kruskal-wallis': kruskal, friedman, 'cochran-q': cochran, chi2, fisher, mcnemar, correlation,
  'shapiro-wilk': shapiro, 'statistiques-descriptives': descriptives, 'kaplan-meier': kaplan, 'odds-ratio-risque-relatif': risques, 'test-diagnostique': diagnostic, 'kappa-cohen': kappa, 'alpha-cronbach': cronbach, 'intervalle-confiance-proportion': proportion, 'nombre-de-sujets': sujets,
};
