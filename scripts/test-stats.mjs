// Contrôle des calculs des outils statistiques : npm run test:stats
// Valeurs attendues calculées avec R 4.6.0 (survie : jeu « aml » du paquet survival ; kappa et risques : Python, statsmodels).
import * as S from '../src/lib/stats/tests.js';
import { lireColonnes, lireLongue, lireSerie, lireSurvie } from '../src/lib/outils/lecture.js';
import { calculs } from '../src/lib/outils/calculs.js';
import { outils } from '../src/data/outils.js';

let ko = 0, n = 0;
const egal = (nom, obtenu, attendu, tol = 1e-7) => {
  attendu.forEach((a, i) => { n++; if (!(Math.abs(obtenu[i] - a) <= tol * Math.max(1, Math.abs(a)))) { ko++; console.error(`ÉCART ${nom}[${i}] : ${obtenu[i]} au lieu de ${a}`); } });
};
const x = [12.5, 13.1, 14, 12.9, 15.2, 11.8, 13.7], y = [15.2, 16.1, 14.8, 17.3, 13.9, 15.8, 16.6], z = [18.1, 17.2, 19.4, 16.9, 18.8], tx = [1, 2, 2, 3, 5, 8], ty = [2, 3, 4, 6, 9, 9, 10];
const D = [[18, 102], [37, 83]], M = [[8, 6, 3], [7, 5, 4], [9, 7, 5], [6, 5, 2], [8, 7, 4], [7, 6, 3]];

const st = S.student(x, y);
egal('Student', [st.egales.t, st.egales.p, st.egales.bas, st.egales.haut], [-3.920430837, 0.002033535481, -3.667145077, -1.047140637]);
egal('Welch', [st.welch.t, st.welch.df, st.welch.p], [-3.920430837, 11.98773149, 0.002037374865]);
const ap = S.studentApparie(x, y); egal('t apparié', [ap.t, ap.p], [-3.1513963, 0.01977965001]);
egal('Mann-Whitney exact', [S.mannWhitney(x, z).U, S.mannWhitney(x, z).p], [0, 0.002525252525]);
egal('Mann-Whitney, ex æquo', [S.mannWhitney(tx, ty).U, S.mannWhitney(tx, ty).p], [9.5, 0.113070375]);
const w = [1.1, -0.4, 2.3, 3.2, -1.7, 2.9], zeros = w.map(() => 0);
egal('Wilcoxon', [S.wilcoxon(x, y).V, S.wilcoxon(x, y).p, S.wilcoxon(w, zeros).V, S.wilcoxon(w, zeros).p], [2, 0.046875, 17, 0.21875]);
const an = S.anova([x, y, z]); egal('ANOVA', [an.F, an.p], [27.27197609, 0.000007002958694]);
egal('Tukey', S.tukey([x, y, z]).map((c) => c.p), [0.002899416869, 0.000004654136127, 0.00504507986], 1e-6);
const kw = S.kruskal([x, y, z]); egal('Kruskal-Wallis', [kw.H, kw.p], [13.71323216, 0.001052469387]);
egal('Friedman', [S.friedman(M).Q, S.friedman(M).p], [12, 0.002478752177]);
const c = S.chi2(D); egal('Chi-2', [c.stat, c.p, c.pYates], [8.514987715, 0.003522333019, 0.005701642243]);
const f = S.fisher22([[9, 2], [4, 8]]); egal('Fisher 2 × 2', [f.p], [0.03607484184]);
egal('Fisher 2 × 2, OR (R arrondit sa solution)', [f.or], [8.042441749], 1e-3);
egal('Fisher 2 × 3', [S.fisherRC([[4, 2, 3], [1, 5, 7]]).p], [0.1847734309]);
const mc = S.mcnemar(6, 19); egal('McNemar', [mc.stat, mc.p, mc.pExact], [5.76, 0.01639507185, 0.01463329792]);
const pe = S.pearson(x, y); egal('Pearson', [pe.r, pe.p, pe.bas, pe.haut], [-0.5478905199, 0.2029436999, -0.9209646811, 0.3492769559]);
egal('Spearman', [S.spearman(x, y).p], [0.3535714286]);
egal('Kendall', [S.kendall(x, y).tau, S.kendall(x, y).p], [-0.3333333333, 0.3813492063]);
const sh = S.shapiro([...x, ...y, ...z]); egal('Shapiro-Wilk', [sh.W, sh.p], [0.9751156598, 0.8719858791]);
const ip = S.icProportion(47, 385); egal('IC proportion', [...ip.wilson, ...ip.exact], [0.09305869763, 0.1585643138, 0.09109322289, 0.1590142411]);
egal('Sujets, proportions', [S.sujetsProportions(0.3, 0.45).n1], [Math.ceil(162.334383)]);
egal('Sujets, moyennes', [S.sujetsMoyennes(5, 12).n1], [Math.ceil(91.38944381)]);
const a1 = { temps: [9, 13, 13, 18, 23, 28, 31, 34, 45, 48, 161], ev: [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0] }, a2 = { temps: [5, 5, 8, 8, 12, 16, 23, 27, 30, 33, 43, 45], ev: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1] };
const lr = S.logrank([a1, a2]); egal('Log-rank', [lr.stat, lr.p, S.kaplanMeier(a1.temps, a1.ev).mediane, S.kaplanMeier(a2.temps, a2.ev).mediane], [3.396388699, 0.06533932204, 31, 23]);

// Lecture des données collées
const pareil = (nom, o, a) => { n++; if (JSON.stringify(o) !== JSON.stringify(a)) { ko++; console.error(`ÉCART ${nom} :`, JSON.stringify(o), 'au lieu de', JSON.stringify(a)); } };
pareil('virgule décimale', lireSerie('12,5\n13\n1\u202f250,5').x, [12.5, 13, 1250.5]);
pareil('point décimal', lireSerie('1.5,2.5, 3').x, [1.5, 2.5, 3]);
pareil('virgules séparatrices', lireSerie('12, 15, 18').x, [12, 15, 18]);
pareil('titre et manquants', lireSerie('Age\n34\nNA\n41'), { x: [34, 41], manquants: 1 });
pareil('colonnes Excel', lireColonnes('Avant\tAprès\n1,5\t2\n3\t\n4\t5').L, [[1.5, 2], [4, 5]]);
pareil('groupe et valeur', lireLongue('sexe;poids\nF;60,5\nM;72\nF;58').groupes, [{ nom: 'F', x: [60.5, 58] }, { nom: 'M', x: [72] }]);
pareil('survie', lireSurvie('12\t1\tStade avancé\n15\t0\tStade avancé').groupes[0], { nom: 'Stade avancé', temps: [12, 15], ev: [1, 0] });

// L'exemple de chaque page doit donner un résultat
for (const o of outils) {
  const s = o.saisie, e = o.exemple, opt = Object.fromEntries((o.options ?? []).map((q) => [q.id, q.choix?.[0][0]]));
  const d = { groupes: () => ({ groupes: e.groupes.map(([nom, t]) => ({ nom, ...lireSerie(t) })) }), colonnes: () => lireColonnes(e.texte, s), serie: () => lireSerie(e.texte), survie: () => lireSurvie(e.texte), tableau: () => ({ ...s, O: e.O }), champs: () => ({ champs: e.champs, mode: s.modes?.[0][0] }) }[s.type]();
  n++;
  const r = calculs[o.slug](d, opt);
  if (!r.vedette.valeur || /NaN|undefined/.test(JSON.stringify(r))) { ko++; console.error(`Exemple en échec : ${o.slug}`); }
}
console.log(ko ? `${ko} écart(s) sur ${n} contrôles` : `${n} contrôles réussis`);
process.exit(ko ? 1 : 0);
