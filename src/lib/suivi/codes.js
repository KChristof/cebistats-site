// Références et codes d'accès. Le code n'est jamais conservé en clair :
// seule son empreinte (HMAC côté serveur) sera enregistrée dans la base.

// Sans caractères ambigus : ni O ni 0, ni I ni 1, ni L.
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 10;

/** Code aléatoire (tirage cryptographique, sans biais de modulo). */
export function genererCode(longueur = LONGUEUR_CODE) {
  const n = ALPHABET.length;
  const limite = 256 - (256 % n);
  let code = '';
  while (code.length < longueur) {
    const octets = crypto.getRandomValues(new Uint8Array(longueur * 2));
    for (const o of octets) {
      if (o < limite && code.length < longueur) code += ALPHABET[o % n];
    }
  }
  return code;
}

/** CEBI-2026-001 */
export const formaterReference = (annee, numero) => `CEBI-${annee}-${String(numero).padStart(3, '0')}`;

/** Normalise la saisie du client : majuscules, sans espaces ni tirets superflus. */
export const normaliserReference = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
export const normaliserCode = (s) => String(s || '').toUpperCase().replace(/[\s-]/g, '');

// Limite d'essais : 5 échecs, puis 15 minutes d'attente.
export const ESSAIS_MAX = 5;
export const ATTENTE_MS = 15 * 60 * 1000;
export const MESSAGE_ERREUR = 'Référence ou code incorrect.';
