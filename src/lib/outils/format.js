// Nombres et phrases à la française
export const nb = (x, d = 2) => {
  if (!Number.isFinite(x)) return x === Infinity ? '∞' : x === -Infinity ? '−∞' : '—';
  const petit = x !== 0 && Math.abs(x) < 0.5 * 10 ** -d; // garder des chiffres utiles
  return x.toLocaleString('fr-FR', petit ? { maximumSignificantDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−').replace(/\u202f/g, '\u00a0');
};
/** Nombre sans zéros inutiles */
export const nn = (x, d = 2) => (Number.isFinite(x) ? x.toLocaleString('fr-FR', { maximumFractionDigits: d }).replace('-', '−').replace(/\u202f/g, '\u00a0') : '—');
export const pc = (x, d = 1) => `${nb(100 * x, d)}\u00a0%`;
export const pv = (p) => (!Number.isFinite(p) ? '—' : p < 0.001 ? '< 0,001' : nb(p, 3));
/** « p = 0,032 » ou « p < 0,001 » */
export const pe = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${nb(p, 3)}`);
export const ic = (a, b, d = 2) => `[${nb(a, d)} ; ${nb(b, d)}]`;
export const icp = (a, b) => `[${nb(100 * a, 1)} ; ${nb(100 * b, 1)}]`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Nombre de décimales utile pour des moyennes */
export const deci = (x) => Math.min(4, Math.max(0, ...x.slice(0, 200).map((v) => (String(v).split('.')[1] ?? '').length)) + 1);
// Écriture R
const rs = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
export const rv = (x) => `c(${x.join(', ')})`;
export const rt = (x) => `c(${x.map(rs).join(', ')})`;
