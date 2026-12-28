// Tests et estimations. Fonctions pures : des nombres en entrée, des nombres en sortie.
import { binomInf, chi2Sup, fSup, lchoose, ldhyper, lfact, normInf, normSup, qbeta, qnorm, qt, racine, tBi, tukeySup } from './lois.js';

export const somme = (x) => x.reduce((a, b) => a + b, 0);
export const moyenne = (x) => somme(x) / x.length;
export const variance = (x) => { const m = moyenne(x); return somme(x.map((v) => (v - m) ** 2)) / (x.length - 1); };
export const ecartType = (x) => Math.sqrt(variance(x));
const trie = (x) => [...x].sort((a, b) => a - b);
/** Quantile, méthode par défaut de R (type 7) */
export function quantile(x, p) {
  const s = trie(x), h = (s.length - 1) * p, i = Math.floor(h);
  return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]);
}
export const mediane = (x) => quantile(x, 0.5);

/** Rangs moyens et somme des (t³ − t) des ex æquo */
export function rangs(x) {
  const o = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(x.length);
  let ties = 0;
  for (let i = 0; i < o.length; ) {
    let j = i;
    while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++;
    const t = j - i + 1;
    ties += t ** 3 - t;
    for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return { r, ties };
}

/** Correction de Holm : même ordre que l'entrée */
export function holm(ps) {
  const o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), out = [];
  let maxi = 0;
  o.forEach(([p, i], k) => { maxi = Math.max(maxi, Math.min(1, p * (ps.length - k))); out[i] = maxi; });
  return out;
}
const paires = (k) => { const p = []; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) p.push([i, j]); return p; };

export function descriptif(x) {
  const n = x.length, m = moyenne(x), s = n > 1 ? ecartType(x) : NaN;
  const m2 = somme(x.map((v) => (v - m) ** 2)) / n, m3 = somme(x.map((v) => (v - m) ** 3)) / n;
  const marge = n > 1 ? (qt(0.975, n - 1) * s) / Math.sqrt(n) : NaN;
  return { n, moyenne: m, ecartType: s, erreurType: s / Math.sqrt(n), icBas: m - marge, icHaut: m + marge, min: Math.min(...x), q1: quantile(x, 0.25), mediane: mediane(x), q3: quantile(x, 0.75), max: Math.max(...x), cv: (s / Math.abs(m)) * 100, asymetrie: n > 2 && m2 > 0 ? (m3 / m2 ** 1.5) * Math.sqrt(n * (n - 1)) / (n - 2) : NaN };
}

// --- Moyennes
/** a et b : { n, m, s } */
export function studentResume(a, b) {
  const d = a.m - b.m;
  const dl = a.n + b.n - 2, vc = ((a.n - 1) * a.s ** 2 + (b.n - 1) * b.s ** 2) / dl;
  const bilan = (se, df) => { const t = d / se, k = qt(0.975, df) * se; return { t, df, p: tBi(t, df), diff: d, bas: d - k, haut: d + k }; };
  const va = a.s ** 2 / a.n, vb = b.s ** 2 / b.n;
  return {
    egales: bilan(Math.sqrt(vc * (1 / a.n + 1 / b.n)), dl),
    welch: bilan(Math.sqrt(va + vb), (va + vb) ** 2 / (va ** 2 / (a.n - 1) + vb ** 2 / (b.n - 1))),
    cohen: d / Math.sqrt(vc),
  };
}
export const student = (x, y) => studentResume({ n: x.length, m: moyenne(x), s: ecartType(x) }, { n: y.length, m: moyenne(y), s: ecartType(y) });
export function studentApparie(x, y) {
  const d = x.map((v, i) => v - y[i]), n = d.length, m = moyenne(d), s = ecartType(d), se = s / Math.sqrt(n), k = qt(0.975, n - 1) * se;
  return { n, diff: m, sd: s, t: m / se, df: n - 1, p: tBi(m / se, n - 1), bas: m - k, haut: m + k, dz: m / s };
}
/** Levene centré sur la médiane (Brown-Forsythe) */
export function levene(g) {
  const { F, df1, df2, p } = anova(g.map((x) => { const m = mediane(x); return x.map((v) => Math.abs(v - m)); }));
  return { F, df1, df2, p };
}
export function anova(g) {
  const tout = g.flat(), N = tout.length, k = g.length, M = moyenne(tout), ms = g.map(moyenne);
  const sce = somme(g.map((x, i) => x.length * (ms[i] - M) ** 2)), scr = somme(g.map((x, i) => somme(x.map((v) => (v - ms[i]) ** 2))));
  const df1 = k - 1, df2 = N - k, cmr = scr / df2, F = sce / df1 / cmr;
  return { sce, scr, df1, df2, cme: sce / df1, cmr, F, p: fSup(F, df1, df2), eta2: sce / (sce + scr) };
}
export function anovaWelch(g) {
  const k = g.length, ms = g.map(moyenne), w = g.map((x) => x.length / variance(x)), W = somme(w), M = somme(w.map((v, i) => v * ms[i])) / W;
  const t = somme(w.map((v, i) => (1 - v / W) ** 2 / (g[i].length - 1))) / (k * k - 1);
  const F = somme(w.map((v, i) => v * (ms[i] - M) ** 2)) / (k - 1) / (1 + 2 * (k - 2) * t), df2 = 1 / (3 * t);
  return { F, df1: k - 1, df2, p: fSup(F, k - 1, df2) };
}
export function tukey(g) {
  const { cmr, df2 } = anova(g), ms = g.map(moyenne);
  return paires(g.length).map(([i, j]) => {
    const q = Math.abs(ms[i] - ms[j]) / Math.sqrt((cmr / 2) * (1 / g[i].length + 1 / g[j].length));
    return { i, j, diff: ms[i] - ms[j], p: tukeySup(q, g.length, df2) };
  });
}

// --- Rangs
/** Effectifs de U pour n1, n2 sans ex æquo */
function loiU(n1, n2) {
  let f = [1];
  for (let j = 1; j <= n2; j++) { // produit de (1 − q^(n1+j)) / (1 − q^j)
    const g = new Array(n1 * j + 1).fill(0);
    const a = n1 + j;
    for (let i = 0; i < g.length; i++) g[i] = (f[i] ?? 0) - (i >= a ? (f[i - a] ?? 0) : 0) + (i >= j ? g[i - j] : 0);
    f = g;
  }
  return f;
}
export function mannWhitney(x, y) {
  const n1 = x.length, n2 = y.length, { r, ties } = rangs([...x, ...y]);
  const U = somme(r.slice(0, n1)) - (n1 * (n1 + 1)) / 2, mu = (n1 * n2) / 2, N = n1 + n2;
  const effet = (2 * U) / (n1 * n2) - 1;
  if (!ties && n1 < 50 && n2 < 50) {
    const f = loiU(n1, n2), tot = somme(f), u = Math.min(U, n1 * n2 - U);
    return { U, p: Math.min(1, (2 * somme(f.slice(0, u + 1))) / tot), exact: true, effet };
  }
  const s = Math.sqrt(((n1 * n2) / 12) * (N + 1 - ties / (N * (N - 1))));
  const z = Math.max(0, Math.abs(U - mu) - 0.5) / s;
  return { U, z, p: Math.min(1, 2 * normSup(z)), exact: false, effet };
}
export function wilcoxon(x, y) {
  const d = x.map((v, i) => +(v - y[i]).toPrecision(12)).filter((v) => v !== 0), nuls = x.length - d.length, n = d.length;
  if (!n) return { V: 0, n: 0, nuls, p: 1, exact: false };
  const { r, ties } = rangs(d.map(Math.abs)), V = somme(r.filter((_, i) => d[i] > 0));
  if (!ties && !nuls && n < 50) {
    let f = [1];
    for (let k = 1; k <= n; k++) { const g = new Array(f.length + k).fill(0); f.forEach((v, i) => { g[i] += v; g[i + k] += v; }); f = g; }
    const v = Math.min(V, (n * (n + 1)) / 2 - V);
    return { V, n, nuls, p: Math.min(1, (2 * somme(f.slice(0, v + 1))) / 2 ** n), exact: true };
  }
  const s = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24 - ties / 48), z = Math.max(0, Math.abs(V - (n * (n + 1)) / 4) - 0.5) / s;
  return { V, n, nuls, z, p: Math.min(1, 2 * normSup(z)), exact: false };
}
export function kruskal(g) {
  const { r, ties } = rangs(g.flat()), N = r.length;
  let i = 0;
  const S = g.map((x) => { const s = somme(r.slice(i, i + x.length)); i += x.length; return s; });
  const H = ((12 / (N * (N + 1))) * somme(S.map((s, k) => s * s / g[k].length)) - 3 * (N + 1)) / (1 - ties / (N ** 3 - N));
  const v = (N * (N + 1)) / 12 - ties / (12 * (N - 1)), rm = S.map((s, k) => s / g[k].length);
  const couples = paires(g.length), ps = couples.map(([a, b]) => 2 * normSup(Math.abs(rm[a] - rm[b]) / Math.sqrt(v * (1 / g[a].length + 1 / g[b].length)))), aj = holm(ps);
  return { H, df: g.length - 1, p: chi2Sup(H, g.length - 1), rangsMoyens: rm, dunn: couples.map(([a, b], k) => ({ i: a, j: b, p: aj[k] })) };
}
/** lignes : sujets ; colonnes : mesures */
export function friedman(L) {
  const n = L.length, k = L[0].length;
  let ties = 0;
  const S = new Array(k).fill(0);
  for (const l of L) { const q = rangs(l); ties += q.ties; q.r.forEach((v, j) => { S[j] += v; }); }
  const Q = (12 * somme(S.map((s) => (s - (n * (k + 1)) / 2) ** 2))) / (n * k * (k + 1) - ties / (k - 1));
  const couples = paires(k), aj = holm(couples.map(([a, b]) => wilcoxon(L.map((l) => l[a]), L.map((l) => l[b])).p));
  return { Q, df: k - 1, p: chi2Sup(Q, k - 1), kendallW: Q / (n * (k - 1)), rangsMoyens: S.map((s) => s / n), posthoc: couples.map(([a, b], i) => ({ i: a, j: b, p: aj[i] })) };
}
export function cochranQ(L) {
  const k = L[0].length, C = L[0].map((_, j) => somme(L.map((l) => l[j]))), R = L.map(somme), T = somme(R);
  const Q = ((k - 1) * (k * somme(C.map((c) => c * c)) - T * T)) / (k * T - somme(R.map((r) => r * r)));
  return { Q, df: k - 1, p: chi2Sup(Q, k - 1), proportions: C.map((c) => c / L.length) };
}

// --- Tableaux d'effectifs
export function chi2(O) {
  const R = O.map(somme), C = O[0].map((_, j) => somme(O.map((l) => l[j]))), N = somme(R);
  const E = O.map((_, i) => C.map((c) => (R[i] * c) / N)), cases = O.flatMap((l, i) => l.map((o, j) => [o, E[i][j]]));
  const stat = somme(cases.map(([o, e]) => (o - e) ** 2 / e)), df = (R.length - 1) * (C.length - 1);
  const res = { stat, df, p: chi2Sup(stat, df), E, R, C, N, minE: Math.min(...cases.map((c) => c[1])), partPetits: cases.filter((c) => c[1] < 5).length / cases.length, cramer: Math.sqrt(stat / (N * Math.min(R.length - 1, C.length - 1))) };
  if (df === 1) { const c = Math.min(0.5, ...cases.map(([o, e]) => Math.abs(o - e))); res.yates = somme(cases.map(([o, e]) => (Math.abs(o - e) - c) ** 2 / e)); res.pYates = chi2Sup(res.yates, 1); }
  const T = O.length === 2 ? O : O[0].length === 2 ? O[0].map((_, j) => O.map((l) => l[j])) : null; // 2 × k
  if (T && T[0].length > 2) { // tendance de Cochran-Armitage, scores 1..k
    const n = T[0].map((v, j) => v + T[1][j]), p = somme(T[0]) / N, sc = n.map((_, j) => j + 1), ms = somme(sc.map((s, j) => s * n[j])) / N;
    const z2 = somme(sc.map((s, j) => (s - ms) * T[0][j])) ** 2 / (p * (1 - p) * somme(sc.map((s, j) => n[j] * (s - ms) ** 2)));
    res.tendance = { stat: z2, p: chi2Sup(z2, 1) };
  }
  return res;
}
/** Fisher exact 2 × 2 : p bilatérale, OR conditionnel et IC 95 % exacts, comme fisher.test() de R */
export function fisher22([[a, b], [c, d]]) {
  const m = a + c, n = b + d, k = a + b, lo = Math.max(0, k - n), hi = Math.min(k, m), sup = [];
  for (let x = lo; x <= hi; x++) sup.push(x);
  const ld = sup.map((x) => ldhyper(x, m, n, k));
  const loi = (lw) => { const l = ld.map((v, i) => v + lw * sup[i]), M = Math.max(...l), e = l.map((v) => Math.exp(v - M)), s = somme(e); return e.map((v) => v / s); };
  const p0 = loi(0), po = p0[a - lo], p = Math.min(1, somme(p0.filter((v) => v <= po * (1 + 1e-7))));
  const moy = (lw) => somme(loi(lw).map((v, i) => v * sup[i])), B = 40;
  const infE = (lw) => somme(loi(lw).filter((_, i) => sup[i] <= a)), supE = (lw) => somme(loi(lw).filter((_, i) => sup[i] >= a));
  return {
    p,
    or: a === lo ? 0 : a === hi ? Infinity : Math.exp(racine((w) => moy(w) - a, -B, B)),
    bas: a === lo ? 0 : Math.exp(racine((w) => supE(w) - 0.025, -B, B)),
    haut: a === hi ? Infinity : Math.exp(racine((w) => infE(w) - 0.025, -B, B)),
  };
}
/** Fisher exact l × c par énumération ; null si trop de tableaux possibles */
export function fisherRC(O, limite = 8e5) {
  const R = O.map(somme), C = O[0].map((_, j) => somme(O.map((l) => l[j]))), N = somme(R);
  const cst = somme(R.map(lfact)) + somme(C.map(lfact)) - lfact(N), lpo = cst - somme(O.flat().map(lfact)), seuil = lpo + 1e-7;
  let vus = 0, p = 0;
  const reste = [...R];
  function colonne(j, lp) {
    if (j === C.length - 1) {
      if (++vus > limite) throw new RangeError();
      const l = lp - somme(reste.map(lfact));
      if (l <= seuil) p += Math.exp(l);
      return;
    }
    const pose = (i, r, l) => {
      if (i === reste.length - 1) { if (r > reste[i]) return; reste[i] -= r; colonne(j + 1, l - lfact(r)); reste[i] += r; return; }
      for (let v = 0; v <= Math.min(r, reste[i]); v++) { reste[i] -= v; pose(i + 1, r - v, l - lfact(v)); reste[i] += v; }
    };
    pose(0, C[j], lp);
  }
  try { colonne(0, cst); } catch (e) { if (e instanceof RangeError) return null; throw e; }
  return { p: Math.min(1, p), tableaux: vus };
}
export function mcnemar(b, c) {
  const n = b + c;
  if (!n) return { stat: 0, p: 1, pExact: 1, n };
  const stat = Math.max(0, Math.abs(b - c) - 1) ** 2 / n;
  return { stat, p: chi2Sup(stat, 1), pExact: Math.min(1, 2 * binomInf(Math.min(b, c), n, 0.5)), n };
}
/** a, b : exposés malades / non malades ; c, d : non exposés */
export function risques(a, b, c, d) {
  const zero = [a, b, c, d].some((v) => v === 0), z = qnorm(0.975);
  const ic = (v, se) => ({ v, bas: v * Math.exp(-z * se), haut: v * Math.exp(z * se) });
  const [A, B, C, D] = zero ? [a + 0.5, b + 0.5, c + 0.5, d + 0.5] : [a, b, c, d];
  const r1 = a / (a + b), r0 = c / (c + d), se = Math.sqrt((r1 * (1 - r1)) / (a + b) + (r0 * (1 - r0)) / (c + d));
  return { zero, r1, r0, or: ic((A * D) / (B * C), Math.sqrt(1 / A + 1 / B + 1 / C + 1 / D)), rr: ic(A / (A + B) / (C / (C + D)), Math.sqrt(1 / A - 1 / (A + B) + 1 / C - 1 / (C + D))), dr: { v: r1 - r0, bas: r1 - r0 - z * se, haut: r1 - r0 + z * se } };
}

// --- Proportions et accord
export function icProportion(x, n) {
  const z = qnorm(0.975), p = x / n, c = (p + (z * z) / (2 * n)) / (1 + (z * z) / n), h = (z / (1 + (z * z) / n)) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)), w = z * Math.sqrt((p * (1 - p)) / n);
  return { p, wilson: [Math.max(0, c - h), Math.min(1, c + h)], exact: [x === 0 ? 0 : qbeta(0.025, x, n - x + 1), x === n ? 1 : qbeta(0.975, x + 1, n - x)], wald: [Math.max(0, p - w), Math.min(1, p + w)] };
}
export function diagnostic(vp, fp, fn, vn) {
  const z = qnorm(0.975), prop = (x, n) => { const { p, wilson } = icProportion(x, n); return { v: p, bas: wilson[0], haut: wilson[1] }; };
  const se = prop(vp, vp + fn), sp = prop(vn, vn + fp);
  const [a, b, c, d] = [vp, fp, fn, vn].some((v) => v === 0) ? [vp + 0.5, fp + 0.5, fn + 0.5, vn + 0.5] : [vp, fp, fn, vn];
  const rap = (x, nx, y, ny) => { const v = x / nx / (y / ny), s = Math.sqrt(1 / x - 1 / nx + 1 / y - 1 / ny); return { v, bas: v * Math.exp(-z * s), haut: v * Math.exp(z * s) }; };
  return { se, sp, vpp: prop(vp, vp + fp), vpn: prop(vn, vn + fn), exactitude: prop(vp + vn, vp + fp + fn + vn), youden: se.v + sp.v - 1, rvp: rap(a, a + c, b, b + d), rvn: rap(c, a + c, d, b + d), prevalence: (vp + fn) / (vp + fp + fn + vn) };
}
export const valeursPredictives = (se, sp, prev) => ({ vpp: (se * prev) / (se * prev + (1 - sp) * (1 - prev)), vpn: (sp * (1 - prev)) / (sp * (1 - prev) + (1 - se) * prev) });
/** Kappa de Cohen, éventuellement pondéré ; erreur type de Fleiss, Cohen et Everitt */
export function kappa(O, poids = 'aucun') {
  const k = O.length, N = somme(O.flat()), P = O.map((l) => l.map((v) => v / N)), r = P.map(somme), c = P[0].map((_, j) => somme(P.map((l) => l[j])));
  const w = (i, j) => (poids === 'aucun' ? Number(i === j) : poids === 'lineaire' ? 1 - Math.abs(i - j) / (k - 1) : 1 - (i - j) ** 2 / (k - 1) ** 2);
  let po = 0, pe = 0;
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { po += w(i, j) * P[i][j]; pe += w(i, j) * r[i] * c[j]; }
  const K = (po - pe) / (1 - pe), wl = r.map((_, i) => somme(c.map((v, j) => v * w(i, j)))), wc = c.map((_, j) => somme(r.map((v, i) => v * w(i, j))));
  let s = 0;
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) s += P[i][j] * (w(i, j) - (wl[i] + wc[j]) * (1 - K)) ** 2;
  const se = Math.sqrt(Math.max(0, s - (K - pe * (1 - K)) ** 2)) / ((1 - pe) * Math.sqrt(N)), z = qnorm(0.975);
  return { kappa: K, se, bas: Math.max(-1, K - z * se), haut: Math.min(1, K + z * se), po, pe, N, accord: somme(P.map((l, i) => l[i])) };
}
/** lignes : répondants ; colonnes : questions */
export function cronbach(L) {
  const k = L[0].length, col = (j) => L.map((l) => l[j]);
  const alpha = (js) => (js.length / (js.length - 1)) * (1 - somme(js.map((j) => variance(col(j)))) / variance(L.map((l) => somme(js.map((j) => l[j])))));
  const tous = [...Array(k).keys()];
  return { alpha: alpha(tous), n: L.length, k, items: tous.map((j) => { const autres = tous.filter((i) => i !== j); return { j, r: pearson(col(j), L.map((l) => somme(autres.map((i) => l[i])))).r, sans: k > 2 ? alpha(autres) : NaN }; }) };
}

// --- Liaisons
export function pearson(x, y) {
  const n = x.length, mx = moyenne(x), my = moyenne(y), sxy = somme(x.map((v, i) => (v - mx) * (y[i] - my))), sxx = somme(x.map((v) => (v - mx) ** 2)), syy = somme(y.map((v) => (v - my) ** 2));
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))), df = n - 2, t = r * Math.sqrt(df / (1 - r * r)), z = Math.atanh(r), e = n > 3 ? qnorm(0.975) / Math.sqrt(n - 3) : NaN;
  const pente = sxy / sxx, origine = my - pente * mx, scr = Math.max(0, syy - pente * sxy), sp = Math.sqrt(scr / df / sxx), k = df > 0 ? qt(0.975, df) * sp : NaN;
  return { r, n, t, df, p: Math.abs(r) === 1 ? 0 : tBi(t, df), bas: Math.tanh(z - e), haut: Math.tanh(z + e), pente, origine, penteBas: pente - k, penteHaut: pente + k, r2: r * r };
}
export function spearman(x, y) {
  const a = rangs(x), b = rangs(y), n = x.length, { r, p, t } = pearson(a.r, b.r);
  if (n <= 9 && !a.ties && !b.ties) { // toutes les permutations
    const S = (u) => somme(u.map((v, i) => (v - b.r[i]) ** 2)), centre = (n ** 3 - n) / 6, obs = Math.abs(S(a.r) - centre) - 1e-9;
    let plus = 0, tot = 0;
    const u = [...Array(n).keys()].map((i) => i + 1), ref = [...u];
    (function perm(k, s) { if (k === n) { tot++; if (Math.abs(s - centre) >= obs) plus++; return; } for (let i = k; i < n; i++) { [u[k], u[i]] = [u[i], u[k]]; perm(k + 1, s + (u[k] - ref[k]) ** 2); [u[k], u[i]] = [u[i], u[k]]; } })(0, 0);
    return { rho: r, n, p: plus / tot, exact: true };
  }
  return { rho: r, n, t, p, exact: false };
}
export function kendall(x, y) {
  const n = x.length;
  let S = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S += Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j]);
  const g = (v) => [...v.reduce((m, a) => m.set(a, (m.get(a) ?? 0) + 1), new Map()).values()].filter((t) => t > 1), tx = g(x), ty = g(y), n0 = (n * (n - 1)) / 2, f = (t, h) => somme(t.map(h));
  const tau = S / Math.sqrt((n0 - f(tx, (t) => (t * (t - 1)) / 2)) * (n0 - f(ty, (t) => (t * (t - 1)) / 2)));
  if (!tx.length && !ty.length && n < 50) {
    let c = [1];
    for (let k = 2; k <= n; k++) { const d = new Array(c.length + k - 1).fill(0); c.forEach((v, i) => { for (let j = 0; j < k; j++) d[i + j] += v / k; }); c = d; }
    const T = (S + n0) / 2, q = Math.min(T, n0 - T);
    return { tau, n, p: Math.min(1, 2 * somme(c.slice(0, Math.round(q) + 1))), exact: true };
  }
  const v = (n * (n - 1) * (2 * n + 5) - f(tx, (t) => t * (t - 1) * (2 * t + 5)) - f(ty, (t) => t * (t - 1) * (2 * t + 5))) / 18 + (f(tx, (t) => t * (t - 1)) * f(ty, (t) => t * (t - 1))) / (2 * n * (n - 1)) + (n > 2 ? (f(tx, (t) => t * (t - 1) * (t - 2)) * f(ty, (t) => t * (t - 1) * (t - 2))) / (9 * n * (n - 1) * (n - 2)) : 0);
  const z = S / Math.sqrt(v);
  return { tau, n, z, p: Math.min(1, 2 * normSup(Math.abs(z))), exact: false };
}

/** Shapiro-Wilk, algorithme AS R94 de Royston (3 à 5000 valeurs) */
export function shapiro(x) {
  const n = x.length, s = trie(x), poly = (c, v) => c.reduceRight((a, b) => a * v + b, 0), n2 = Math.floor(n / 2);
  let a;
  if (n === 3) a = [Math.SQRT1_2];
  else {
    const m = Array.from({ length: n2 }, (_, i) => qnorm((i + 1 - 0.375) / (n + 0.25))), ssm = 2 * somme(m.map((v) => v * v)), rs = 1 / Math.sqrt(n), sq = Math.sqrt(ssm);
    const a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], rs) - m[0] / sq;
    if (n > 5) {
      const a2 = -m[1] / sq + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], rs), fac = Math.sqrt((ssm - 2 * m[0] ** 2 - 2 * m[1] ** 2) / (1 - 2 * a1 ** 2 - 2 * a2 ** 2));
      a = [a1, a2, ...m.slice(2).map((v) => -v / fac)];
    } else { const fac = Math.sqrt((ssm - 2 * m[0] ** 2) / (1 - 2 * a1 ** 2)); a = [a1, ...m.slice(1).map((v) => -v / fac)]; }
  }
  const mo = moyenne(s), W = Math.min(1, somme(a.map((v, i) => v * (s[n - 1 - i] - s[i]))) ** 2 / somme(s.map((v) => (v - mo) ** 2)));
  if (n === 3) return { W, p: Math.max(0, (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75)))) };
  const w1 = Math.log(1 - W), ln = Math.log(n);
  let y, mu, sg;
  if (n <= 11) {
    const g = poly([-2.273, 0.459], n);
    if (w1 >= g) return { W, p: 1e-99 };
    y = -Math.log(g - w1); mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n); sg = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
  } else { y = w1; mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], ln); sg = Math.exp(poly([-0.4803, -0.082676, 0.0030302], ln)); }
  return { W, p: normSup((y - mu) / sg) };
}

// --- Survie
/** Kaplan-Meier avec IC 95 % de type log, comme survfit() de R */
export function kaplanMeier(temps, ev) {
  const z = qnorm(0.975), ts = [...new Set(temps)].sort((a, b) => a - b), pts = [];
  let S = 1, g = 0;
  for (const t of ts) {
    const risque = temps.filter((v) => v >= t).length, d = temps.filter((v, i) => v === t && ev[i] === 1).length, cens = temps.filter((v, i) => v === t && ev[i] === 0).length;
    if (d) { S *= 1 - d / risque; g += risque > d ? d / (risque * (risque - d)) : Infinity; }
    const e = z * Math.sqrt(g);
    pts.push({ t, risque, d, cens, S, bas: S > 0 ? S * Math.exp(-e) : NaN, haut: S > 0 ? Math.min(1, S * Math.exp(e)) : NaN });
  }
  const i = pts.findIndex((p) => p.S <= 0.5 + 1e-12);
  // Palier exactement à 50 % : R prend le milieu du palier
  const med = i < 0 ? null : Math.abs(pts[i].S - 0.5) < 1e-12 ? ((q) => (q ? (pts[i].t + q.t) / 2 : pts[i].t))(pts.slice(i + 1).find((p) => p.d)) : pts[i].t;
  return { pts, n: temps.length, evenements: somme(ev), mediane: med };
}
export function logrank(gr) { // gr : [{ temps, ev }]
  const k = gr.length, tous = [...new Set(gr.flatMap((g) => g.temps.filter((_, i) => g.ev[i] === 1)))].sort((a, b) => a - b), O = new Array(k).fill(0), E = new Array(k).fill(0), V = Array.from({ length: k }, () => new Array(k).fill(0));
  for (const t of tous) {
    const n = gr.map((g) => g.temps.filter((v) => v >= t).length), d = gr.map((g) => g.temps.filter((v, i) => v === t && g.ev[i] === 1).length), N = somme(n), D = somme(d);
    for (let i = 0; i < k; i++) { O[i] += d[i]; E[i] += (D * n[i]) / N; if (N > 1) for (let j = 0; j < k; j++) V[i][j] += ((D * (N - D)) / (N - 1)) * (n[i] / N) * (Number(i === j) - n[j] / N); }
  }
  // Résolution de V x = (O − E) sur les k − 1 premiers groupes
  const m = k - 1, u = O.slice(0, m).map((o, i) => o - E[i]), A = V.slice(0, m).map((l, i) => [...l.slice(0, m), u[i]]);
  for (let i = 0; i < m; i++) { let q = i; for (let r = i; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[q][i])) q = r; [A[i], A[q]] = [A[q], A[i]]; if (Math.abs(A[i][i]) < 1e-14) return { stat: NaN, df: m, p: NaN, O, E }; for (let r = 0; r < m; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c]; } }
  const stat = somme(u.map((v, i) => (v * A[i][m]) / A[i][i]));
  return { stat, df: m, p: chi2Sup(stat, m), O, E };
}

// --- Nombre de sujets nécessaires. k = effectif du groupe 2 / effectif du groupe 1
export function sujetsProportions(p1, p2, { alpha = 0.05, puissance = 0.8, k = 1, bilateral = true } = {}) {
  const za = qnorm(1 - alpha / (bilateral ? 2 : 1)), zb = qnorm(puissance), pm = (p1 + k * p2) / (1 + k);
  const n1 = (za * Math.sqrt((1 + 1 / k) * pm * (1 - pm)) + zb * Math.sqrt(p1 * (1 - p1) + (p2 * (1 - p2)) / k)) ** 2 / (p1 - p2) ** 2;
  return { brut: n1, n1: Math.ceil(n1 - 1e-9), n2: Math.ceil(n1 * k - 1e-9) };
}
export function sujetsMoyennes(diff, sd, { alpha = 0.05, puissance = 0.8, k = 1, bilateral = true } = {}) {
  const za = qnorm(1 - alpha / (bilateral ? 2 : 1)), zb = qnorm(puissance);
  const n1 = ((1 + 1 / k) * (za + zb) ** 2 * sd ** 2) / diff ** 2 + za ** 2 / (2 * (1 + k)); // correction de Guenther
  return { brut: n1, n1: Math.ceil(n1 - 1e-9), n2: Math.ceil(n1 * k - 1e-9) };
}
/** Cas-témoins : p0 = exposition chez les témoins, k témoins par cas */
export function sujetsCasTemoins(p0, or, o = {}) {
  const p1 = (or * p0) / (1 + p0 * (or - 1));
  return { p1, ...sujetsProportions(p1, p0, o) };
}
