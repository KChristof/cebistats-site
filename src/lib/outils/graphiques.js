// Graphiques SVG simples, sans bibliothèque
import { esc, nn } from './format.js';
const COUL = ['#0b3a63', '#0e9a9a', '#d9822b', '#45a149', '#7a4fa3', '#b3364b'];
function graduations(a, b, n = 5) {
  if (a === b) { a -= 1; b += 1; }
  const brut = (b - a) / n, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= brut - 1e-12), t = [];
  for (let v = Math.ceil(a / pas - 1e-9) * pas; v <= b + pas * 1e-6; v += pas) t.push(+v.toPrecision(12));
  return t;
}
const svg = (titre, w, h, corps) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(titre)}">${corps}</svg>`;
const txt = (x, y, s, a = 'middle', c = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${c}>${esc(s)}</text>`;
const etendue = (v) => { const a = Math.min(...v), b = Math.max(...v), m = (b - a || 1) * 0.06; return [a - m, b + m]; };
const court = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// Largeur de dessin : celle de l’écran, entre 300 et 480. Le texte garde ainsi sa taille sur téléphone.
let LARG = 480;
export const largeurGraphiques = (px) => { const w = Math.round(Math.min(480, Math.max(300, px || 480))), change = w !== LARG; LARG = w; return change; };
const etroit = () => LARG < 400;

/** Boîtes à moustaches avec les points */
export function boites(groupes, quantile) {
  const W = LARG, H = 270, x0 = 52, y0 = 14, y1 = 232, [a, b] = etendue(groupes.flatMap((g) => g.x)), y = (v) => y1 - ((v - a) / (b - a)) * (y1 - y0), pas = (W - x0 - 12) / groupes.length;
  let s = graduations(a, b).map((t) => `<line class="gx" x1="${x0}" x2="${W - 12}" y1="${y(t)}" y2="${y(t)}"/>${txt(x0 - 8, y(t) + 4, nn(t, 4), 'end')}`).join('');
  groupes.forEach((g, i) => {
    const c = COUL[i % 6], cx = x0 + pas * (i + 0.5), l = Math.min(34, pas * 0.3), [q1, m, q3] = [0.25, 0.5, 0.75].map((p) => quantile(g.x, p)), e = 1.5 * (q3 - q1);
    const bas = Math.min(...g.x.filter((v) => v >= q1 - e)), haut = Math.max(...g.x.filter((v) => v <= q3 + e));
    s += `<g stroke="${c}" stroke-width="1.8" fill="none"><path d="M${cx},${y(haut)}V${y(q3)}M${cx},${y(q1)}V${y(bas)}"/><rect x="${cx - l}" y="${y(q3)}" width="${2 * l}" height="${Math.max(1, y(q1) - y(q3))}" fill="${c}" fill-opacity=".12"/><path stroke-width="3" d="M${cx - l},${y(m)}H${cx + l}"/></g>`;
    if (g.x.length <= 150) s += `<g fill="${c}" fill-opacity=".55">${g.x.map((v, j) => `<circle cx="${(cx + (((j * 7) % 11) - 5) * (l / 9)).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6"/>`).join('')}</g>`;
    s += txt(cx, y1 + 20, court(g.nom, Math.max(5, Math.floor(pas / 6.5)))) + txt(cx, y1 + 35, `n = ${g.x.length}`);
  });
  return { titre: 'Boîtes à moustaches', svg: svg('Boîtes à moustaches par groupe', W, H, s) };
}
export function histogramme(x) {
  const W = LARG, H = 260, x0 = 40, y0 = 12, y1 = 222, mi = Math.min(...x), ma = Math.max(...x);
  const t = graduations(mi, ma, Math.min(20, Math.ceil(Math.log2(x.length) + 1))), pas = t.length > 1 ? t[1] - t[0] : 1, deb = Math.floor(mi / pas + 1e-9) * pas, k = Math.max(1, Math.floor((ma - deb) / pas + 1e-9) + 1), n = new Array(k).fill(0);
  x.forEach((v) => { n[Math.min(k - 1, Math.floor((v - deb) / pas + 1e-9))]++; });
  const mx = Math.max(...n), X = (v) => x0 + ((v - deb) / (k * pas)) * (W - x0 - 14), Y = (v) => y1 - (v / mx) * (y1 - y0);
  let s = graduations(0, mx, 4).filter((v) => Number.isInteger(v)).map((v) => `<line class="gx" x1="${x0}" x2="${W - 14}" y1="${Y(v)}" y2="${Y(v)}"/>${txt(x0 - 8, Y(v) + 4, String(v), 'end')}`).join('');
  n.forEach((v, i) => { const a = X(deb + i * pas); s += `<rect x="${a + 1}" y="${Y(v)}" width="${X(deb + (i + 1) * pas) - a - 2}" height="${y1 - Y(v)}" fill="${COUL[1]}"/>`; });
  const saut = Math.ceil(k / Math.max(4, Math.floor((W - x0 - 14) / 47)));
  for (let i = 0; i <= k; i += saut) s += txt(X(deb + i * pas), y1 + 18, nn(deb + i * pas, 4));
  return { titre: 'Histogramme (effectifs)', svg: svg('Histogramme', W, H, s) };
}
export function nuage(x, y, noms, droite) {
  const W = LARG, H = 300, x0 = 56, y0 = 12, y1 = 246, [a, b] = etendue(x), [c, d] = etendue(y), X = (v) => x0 + ((v - a) / (b - a)) * (W - x0 - 14), Y = (v) => y1 - ((v - c) / (d - c)) * (y1 - y0);
  let s = graduations(c, d).map((t) => `<line class="gx" x1="${x0}" x2="${W - 14}" y1="${Y(t)}" y2="${Y(t)}"/>${txt(x0 - 8, Y(t) + 4, nn(t, 4), 'end')}`).join('') + graduations(a, b, etroit() ? 4 : 5).map((t) => txt(X(t), y1 + 18, nn(t, 4))).join('');
  if (droite) { // droite limitée au cadre
    const f = (v) => droite.origine + droite.pente * v, p = [a, b].map((v) => { const w = Math.min(d, Math.max(c, f(v))); return droite.pente ? [(w - droite.origine) / droite.pente, w] : [v, w]; });
    s += `<path d="M${X(p[0][0])},${Y(p[0][1])}L${X(p[1][0])},${Y(p[1][1])}" stroke="${COUL[1]}" stroke-width="2.4"/>`;
  }
  s += `<g fill="${COUL[0]}" fill-opacity=".65">${x.slice(0, 2000).map((v, i) => `<circle cx="${X(v).toFixed(1)}" cy="${Y(y[i]).toFixed(1)}" r="3.4"/>`).join('')}</g>` + txt((x0 + W) / 2, H - 14, court(noms[0], Math.floor((W - x0) / 7))) + txt(14, (y0 + y1) / 2, court(noms[1], 26), 'middle', ` transform="rotate(-90 14 ${(y0 + y1) / 2})"`);
  return { titre: 'Nuage de points et droite de régression', svg: svg('Nuage de points', W, H, s) };
}
export function survie(groupes) { // [{ nom, km }]
  const W = LARG, H = 300, x0 = 46, y0 = 12, y1 = 240, mx = Math.max(1e-9, ...groupes.map((g) => g.km.pts.at(-1).t)), X = (t) => x0 + (t / mx) * (W - x0 - 16), Y = (p) => y1 - p * (y1 - y0);
  let s = [0, 0.25, 0.5, 0.75, 1].map((v) => `<line class="gx" x1="${x0}" x2="${W - 16}" y1="${Y(v)}" y2="${Y(v)}"/>${txt(x0 - 8, Y(v) + 4, `${v * 100}`, 'end')}`).join('') + graduations(0, mx, etroit() ? 4 : 6).map((t) => txt(X(t), y1 + 18, nn(t, 3))).join('');
  groupes.forEach((g, i) => {
    const c = COUL[i % 6];
    s += `<path fill="none" stroke="${c}" stroke-width="2.4" d="M${X(0)},${Y(1)}${g.km.pts.map((p) => `H${X(p.t).toFixed(1)}V${Y(p.S).toFixed(1)}`).join('')}"/><g stroke="${c}" stroke-width="1.6">${g.km.pts.filter((p) => p.cens).map((p) => `<line x1="${X(p.t).toFixed(1)}" x2="${X(p.t).toFixed(1)}" y1="${(Y(p.S) - 5).toFixed(1)}" y2="${(Y(p.S) + 5).toFixed(1)}"/>`).join('')}</g>`;
  });
  s += txt((x0 + W) / 2, y1 + 38, 'Délai');
  return { titre: 'Survie estimée (%) ; les traits verticaux marquent les censures', svg: svg('Courbes de Kaplan-Meier', W, H, s), legende: groupes.length > 1 ? groupes.map((g, i) => [g.nom, COUL[i % 6]]) : null };
}
