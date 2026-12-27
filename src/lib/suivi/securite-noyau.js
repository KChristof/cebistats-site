// Fonctions cryptographiques pures (sans base de données) : utilisables par le site
// et par les scripts Node (scripts/suivi-admin.mjs). Uniquement des modules Node intégrés.
import { createHmac, timingSafeEqual, scryptSync, randomBytes } from 'node:crypto';

/** Comparaison en temps constant. */
export const egal = (a, b) => {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && timingSafeEqual(A, B);
};

// --- Mot de passe de l'administration (scrypt) ---
// Format : scrypt$N$r$p$sel$empreinte (sel et empreinte en base64url)
export function hacherMotDePasse(mdp) {
  const N = 2 ** 15, r = 8, p = 1, sel = randomBytes(16);
  const h = scryptSync(mdp, sel, 64, { N, r, p, maxmem: 128 * N * r * 2 });
  return `scrypt$${N}$${r}$${p}$${sel.toString('base64url')}$${h.toString('base64url')}`;
}
export function motDePasseValide(mdp, stocke) {
  try {
    const [algo, N, r, p, sel, h] = String(stocke).split('$');
    if (algo !== 'scrypt') return false;
    const calc = scryptSync(String(mdp), Buffer.from(sel, 'base64url'), 64, { N: +N, r: +r, p: +p, maxmem: 128 * +N * +r * 2 });
    return egal(calc.toString('base64url'), h);
  } catch { return false; }
}

// --- Code TOTP (RFC 6238 : SHA-1, 30 secondes, 6 chiffres) ---
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Decoder(s) {
  let bits = '', out = [];
  for (const c of s.replace(/=+$/, '').toUpperCase().replace(/\s/g, '')) {
    const v = B32.indexOf(c); if (v < 0) throw new Error('Base32 invalide');
    bits += v.toString(2).padStart(5, '0');
  }
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
export function base32Encoder(buf) {
  let bits = '', out = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out;
}
export function totp(secretBase32, temps = Date.now(), decalage = 0) {
  const compteur = Math.floor(temps / 30000) + decalage;
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(compteur));
  const h = createHmac('sha1', base32Decoder(secretBase32)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, '0');
}
/** Accepte le code courant et ses voisins immédiats (décalage d'horloge de ±30 s). */
export const totpValide = (secret, code) => /^\d{6}$/.test(String(code)) && [-1, 0, 1].some((d) => egal(totp(secret, Date.now(), d), code));

