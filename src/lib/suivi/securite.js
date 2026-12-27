// Sécurité du suivi : empreinte des codes, sessions signées, limitation des essais,
// mot de passe (scrypt) et code TOTP de l'administration. Uniquement des modules Node intégrés.
import { createHmac, createHash } from 'node:crypto';
import { egal } from './securite-noyau.js';
export { hacherMotDePasse, motDePasseValide, base32Decoder, base32Encoder, totp, totpValide } from './securite-noyau.js';
import { q } from './db.js';
import { ESSAIS_MAX, ATTENTE_MS } from './codes.js';

const env = (nom, defautDev) => {
  const v = process.env[nom];
  if (v) return v;
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Error(`Variable ${nom} manquante.`);
  return defautDev; // valeurs de développement uniquement
};
const PEPPER = () => env('SUIVI_CODE_PEPPER', 'dev-pepper-non-secret');
const SECRET = () => env('SUIVI_SESSION_SECRET', 'dev-session-non-secrete');


// --- Codes d'accès ---
export const empreinteCode = (code) => createHmac('sha256', PEPPER()).update(String(code)).digest('hex');
export const codeValide = (code, empreinte) => egal(empreinteCode(code), empreinte);

// --- Jetons signés (cookies de session) ---
const b64 = (s) => Buffer.from(s).toString('base64url');
export function signer(donnees, dureeMs) {
  const corps = b64(JSON.stringify({ ...donnees, exp: Date.now() + dureeMs }));
  return `${corps}.${createHmac('sha256', SECRET()).update(corps).digest('base64url')}`;
}
export function verifier(jeton) {
  if (!jeton || typeof jeton !== 'string' || !jeton.includes('.')) return null;
  const [corps, sig] = jeton.split('.');
  if (!egal(sig, createHmac('sha256', SECRET()).update(corps).digest('base64url'))) return null;
  try {
    const d = JSON.parse(Buffer.from(corps, 'base64url').toString());
    return d.exp > Date.now() ? d : null;
  } catch { return null; }
}

export const COOKIE_CLIENT = 'suivi_session';
export const COOKIE_ADMIN = 'suivi_admin';
export const DUREE_CLIENT = 30 * 60 * 1000;   // session courte : 30 minutes
export const DUREE_ADMIN = 2 * 60 * 60 * 1000; // 2 heures
export const optionsCookie = (path, maxAgeMs) => ({
  path, httpOnly: true, sameSite: 'strict', secure: !!process.env.VERCEL || process.env.NODE_ENV === 'production', maxAge: Math.floor(maxAgeMs / 1000),
});

// --- Limitation des essais (par IP et par référence) ---
const cleEssai = (portee, valeur) => createHash('sha256').update(`${portee}|${valeur}|${PEPPER()}`).digest('hex');

export async function bloque(cles) {
  const rows = await q('SELECT jusqua FROM essais WHERE cle = ANY($1) AND jusqua > now()', [cles]);
  if (!rows.length) return 0;
  return Math.max(...rows.map((r) => new Date(r.jusqua).getTime())) - Date.now();
}
export async function echec(cles) {
  for (const cle of cles) {
    // Compteur remis à zéro si le dernier échec date de plus de 15 minutes
    await q(`INSERT INTO essais (cle, n, maj_le) VALUES ($1, 1, now())
      ON CONFLICT (cle) DO UPDATE SET
        n = CASE WHEN essais.maj_le < now() - interval '15 minutes' THEN 1 ELSE essais.n + 1 END,
        maj_le = now()`, [cle]);
    await q(`UPDATE essais SET jusqua = now() + ($2::int * interval '1 millisecond'), n = 0 WHERE cle = $1 AND n >= $3`, [cle, ATTENTE_MS, ESSAIS_MAX]);
  }
}
export const reussite = (cles) => q('DELETE FROM essais WHERE cle = ANY($1)', [cles]);
export const clesClient = (ip, ref) => [cleEssai('ip', ip), cleEssai('ref', ref)];
export const clesAdmin = (ip) => [cleEssai('admin', ip)];

/** Adresse IP du visiteur (derrière Vercel), utilisée seulement sous forme d'empreinte. */
export const ipDe = (request, clientAddress) =>
  request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress || 'inconnue';

/**
 * Refuse les envois de formulaire venant d'un autre site.
 * Sur Vercel, l'adresse vue par la fonction (request.url) peut différer de l'adresse publique :
 * on compare donc l'hôte de l'en-tête Origin à l'hôte annoncé par Vercel (x-forwarded-host, Host).
 * Un site tiers ne peut pas modifier ces en-têtes depuis le navigateur d'un visiteur.
 */
export function memeOrigine(request) {
  const origine = request.headers.get('origin');
  if (!origine) return true; // navigateurs anciens : le cookie SameSite=Strict protège déjà
  let hote;
  try { hote = new URL(origine).host; } catch { return false; }
  const hotes = [
    request.headers.get('x-forwarded-host'),
    request.headers.get('host'),
    new URL(request.url).host,
  ].filter(Boolean).map((h) => h.split(',')[0].trim());
  const ok = hotes.includes(hote);
  if (!ok) console.warn('[suivi] origine refusée', { origine, hotes });
  return ok;
}
