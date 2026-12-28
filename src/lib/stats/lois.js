// Lois de probabilité utilisées par les outils statistiques. Aucune dépendance.
// Résultats comparés à R et SciPy dans scripts/test-stats.mjs.

const G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = 0.99999999999980993;
  const t = x + 7.5;
  for (let i = 0; i < 8; i++) a += G[i] / (x + i + 1);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
const LF = [0];
/** Logarithme de n! */
export const lfact = (n) => {
  for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i);
  return LF[n];
};
export const lchoose = (n, k) => (k < 0 || k > n ? -Infinity : lfact(n) - lfact(k) - lfact(n - k));

/** Fonction bêta incomplète régularisée I_x(a, b) */
export function ibeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - ibeta(1 - x, b, a);
  const front = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x)) / a;
  const mini = 1e-300;
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  d = 1 / (Math.abs(d) < mini ? mini : d);
  let h = d;
  for (let m = 1; m < 2000; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; d = 1 / (Math.abs(d) < mini ? mini : d);
    c = 1 + aa / c; if (Math.abs(c) < mini) c = mini;
    h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; d = 1 / (Math.abs(d) < mini ? mini : d);
    c = 1 + aa / c; if (Math.abs(c) < mini) c = mini;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return front * h;
}

/** Fonction gamma incomplète supérieure régularisée Q(a, x) */
export function gammaQ(a, x) {
  if (x <= 0) return 1;
  const front = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) {
    let s = 1 / a, t = s;
    for (let n = 1; n < 5000; n++) { t *= x / (a + n); s += t; if (t < s * 1e-16) break; }
    return 1 - s * front;
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 5000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return front * h;
}

/** P(Z > z), loi normale centrée réduite */
export const normSup = (z) => (z >= 0 ? 0.5 * gammaQ(0.5, (z * z) / 2) : 1 - 0.5 * gammaQ(0.5, (z * z) / 2));
export const normInf = (z) => normSup(-z);
/** P(X > x), chi-2 à df degrés de liberté */
export const chi2Sup = (x, df) => gammaQ(df / 2, x / 2);
/** p bilatérale de Student */
export const tBi = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);
/** P(F > f), loi de Fisher-Snedecor */
export const fSup = (f, d1, d2) => (f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2));

/** Racine de f croissante ou décroissante sur [a, b], par dichotomie */
export function racine(f, a, b) {
  const sa = Math.sign(f(a));
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (m === a || m === b) break;
    if (Math.sign(f(m)) === sa) a = m; else b = m;
  }
  return (a + b) / 2;
}
export const qnorm = (p) => (p === 0.5 ? 0 : racine((z) => normInf(z) - p, -40, 40));
/** Quantile de Student : t tel que P(T <= t) = p, p > 0,5 */
export function qt(p, df) {
  const q = 2 * (1 - p);
  let haut = 2;
  while (tBi(haut, df) > q) haut *= 2;
  return racine((t) => tBi(t, df) - q, 0, haut);
}
export const qbeta = (p, a, b) => racine((x) => ibeta(x, a, b) - p, 0, 1);

/** P(K = k), hypergéométrique : m succès, n échecs, tirage de t */
export const ldhyper = (k, m, n, t) => lchoose(m, k) + lchoose(n, t - k) - lchoose(m + n, t);
export function binomInf(k, n, p) {
  let s = 0;
  for (let i = 0; i <= k; i++) s += Math.exp(lchoose(n, i) + i * Math.log(p) + (n - i) * Math.log1p(-p));
  return Math.min(1, s);
}

// --- Étendue studentisée (test de Tukey)
const GL = (() => { // 24 points de Gauss-Legendre
  const n = 24, x = [], w = [];
  for (let i = 0; i < n; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5)), pp = 1;
    for (let k = 0; k < 100; k++) {
      let p1 = 1, p2 = 0;
      for (let j = 0; j < n; j++) { const p3 = p2; p2 = p1; p1 = ((2 * j + 1) * z * p2 - j * p3) / (j + 1); }
      pp = (n * (z * p1 - p2)) / (z * z - 1);
      const z1 = z; z = z1 - p1 / pp;
      if (Math.abs(z - z1) < 1e-15) break;
    }
    x.push(z); w.push(2 / ((1 - z * z) * pp * pp));
  }
  return { x, w };
})();
function integrer(f, a, b, morceaux) {
  let s = 0;
  const h = (b - a) / morceaux;
  for (let m = 0; m < morceaux; m++) for (let i = 0; i < GL.x.length; i++) s += GL.w[i] * f(a + h * (m + 0.5 + GL.x[i] / 2));
  return (s * h) / 2;
}
const phi = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
const etendueInf = (q, k) => (q <= 0 ? 0 : Math.min(1, k * integrer((z) => phi(z) * Math.pow(Math.max(0, normInf(z) - normInf(z - q)), k - 1), -8, 8 + q, 6)));
/** P(Q > q), étendue studentisée de k moyennes à df degrés de liberté */
export function tukeySup(q, k, df) {
  if (q <= 0) return 1;
  if (df > 5000) return Math.max(0, 1 - etendueInf(q, k));
  // s = écart-type estimé / vrai ; densité de s = sqrt(chi2_df / df)
  const lc = Math.log(2) + (df / 2) * Math.log(df / 2) - lgamma(df / 2);
  const et = 1 / Math.sqrt(2 * df);
  const a = Math.max(0, 1 - 9 * et), b = 1 + (df < 5 ? 14 : 9) * et;
  const inf = integrer((s) => (s <= 0 ? 0 : Math.exp(lc + (df - 1) * Math.log(s) - (df * s * s) / 2) * etendueInf(q * s, k)), a, b, 5);
  return Math.min(1, Math.max(0, 1 - inf));
}
