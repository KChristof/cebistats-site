// Lecture et écriture des projets suivis. Chaque fonction prend une référence et ne
// touche qu'au projet correspondant : les droits sont vérifiés par l'appelant
// (session client liée à une référence, ou session d'administration).
import { q } from './db.js';
import { ETAPES_DEFAUT, voisine, estTermine } from './etapes.js';
import { genererCode, formaterReference } from './codes.js';
import { empreinteCode } from './securite.js';

const jour = (d) => (d ? (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10)) : null);
const iso = (d) => (d instanceof Date ? d.toISOString() : String(d));

/** Projet complet (même forme que celle attendue par etapes.js). */
export async function lireProjet(ref, { avecEmails = false } = {}) {
  const [p] = await q('SELECT * FROM projets WHERE ref = $1', [ref]);
  if (!p) return null;
  const etapes = await q('SELECT rang, libelle, masquee, date FROM etapes WHERE projet_id = $1 ORDER BY rang', [p.id]);
  const messages = await q('SELECT date, texte FROM messages WHERE projet_id = $1 ORDER BY date DESC LIMIT 20', [p.id]);
  const emails = avecEmails ? await q('SELECT id, date, objet, type, statut, numero, erreur FROM emails WHERE projet_id = $1 ORDER BY date DESC', [p.id]) : [];
  return {
    id: p.id,
    ref: p.ref,
    prestation: p.prestation,
    livraison: jour(p.livraison),
    client: { nom: p.client_nom, email: p.client_email, emailsActifs: p.emails_actifs },
    emailAChaqueEtape: p.email_chaque_etape,
    codeHash: p.code_hash,
    courante: p.courante,
    attente: p.attente,
    cloture: jour(p.cloture),
    archive: p.archive,
    maj: iso(p.maj_le),
    etapes: etapes.map((e) => ({ libelle: e.libelle, masquee: e.masquee, date: jour(e.date) })),
    messages: messages.map((m) => ({ date: iso(m.date), texte: m.texte })),
    emails: emails.map((e) => ({ ...e, date: iso(e.date) })),
  };
}

/** Liste pour l'administration, triée par échéance. */
export async function listerProjets({ archives = false } = {}) {
  const rows = await q(`SELECT ref FROM projets ${archives ? '' : 'WHERE NOT archive'} ORDER BY livraison, ref`);
  const out = [];
  for (const r of rows) out.push(await lireProjet(r.ref, { avecEmails: true }));
  return out;
}

const toucher = (id) => q('UPDATE projets SET maj_le = now() WHERE id = $1', [id]);

/** Crée un projet ; renvoie la référence et le code en clair (lisible une seule fois). */
export async function creerProjet({ prestation, livraison, nom, email }) {
  const annee = new Date().getFullYear();
  // Incrément atomique : deux créations simultanées ne peuvent pas obtenir le même numéro,
  // et un numéro n'est jamais réattribué après la suppression d'un projet.
  const [{ n }] = await q(
    `INSERT INTO compteurs (annee, n) VALUES ($1, 1) ON CONFLICT (annee) DO UPDATE SET n = compteurs.n + 1 RETURNING n`,
    [annee],
  );
  const ref = formaterReference(annee, Number(n));
  const code = genererCode();
  const [{ id }] = await q(
    `INSERT INTO projets (ref, prestation, livraison, client_nom, client_email, code_hash) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [ref, prestation, livraison, nom, email || null, empreinteCode(code)],
  );
  for (const [rang, libelle] of ETAPES_DEFAUT.entries()) {
    await q('INSERT INTO etapes (projet_id, rang, libelle, date) VALUES ($1, $2, $3, $4)', [id, rang, libelle, rang === 0 ? new Date().toISOString().slice(0, 10) : null]);
  }
  return { ref, code };
}

/** Avance ou recule d'une étape visible. Renvoie le projet à jour, ou null si impossible. */
export async function changerEtape(ref, sens) {
  const p = await lireProjet(ref);
  if (!p) return null;
  const i = voisine(p, sens);
  if (i === null) return null;
  if (sens > 0) {
    await q('UPDATE etapes SET date = CURRENT_DATE WHERE projet_id = $1 AND rang = $2', [p.id, i]);
  } else {
    await q('UPDATE etapes SET date = NULL WHERE projet_id = $1 AND rang = $2', [p.id, p.courante]);
  }
  const fini = estTermine({ ...p, courante: i });
  await q('UPDATE projets SET courante = $2, cloture = $3, maj_le = now() WHERE id = $1', [p.id, i, fini ? new Date().toISOString().slice(0, 10) : null]);
  return lireProjet(ref);
}

export async function masquerEtape(ref, rang, masquee) {
  const p = await lireProjet(ref);
  if (!p || rang === p.courante || rang < 0 || rang >= p.etapes.length) return;
  await q('UPDATE etapes SET masquee = $3 WHERE projet_id = $1 AND rang = $2', [p.id, rang, masquee]);
  await toucher(p.id);
}

export async function definirAttente(ref, texte) {
  await q('UPDATE projets SET attente = $2, maj_le = now() WHERE ref = $1', [ref, texte || null]);
}

export async function ajouterMessage(ref, texte) {
  const [p] = await q('SELECT id FROM projets WHERE ref = $1', [ref]);
  if (!p) return;
  await q('INSERT INTO messages (projet_id, texte) VALUES ($1, $2)', [p.id, texte]);
  await toucher(p.id);
}

export async function definirOptions(ref, { emailAChaqueEtape, emailsActifs }) {
  await q('UPDATE projets SET email_chaque_etape = $2, emails_actifs = $3, maj_le = now() WHERE ref = $1', [ref, !!emailAChaqueEtape, !!emailsActifs]);
}

/** Nouveau code : l'ancien cesse aussitôt de fonctionner. Renvoie le code en clair. */
export async function nouveauCode(ref) {
  const code = genererCode();
  await q('UPDATE projets SET code_hash = $2, maj_le = now() WHERE ref = $1', [ref, empreinteCode(code)]);
  return code;
}

export const archiver = (ref, oui) => q('UPDATE projets SET archive = $2, maj_le = now() WHERE ref = $1', [ref, !!oui]);
export const supprimer = (ref) => q('DELETE FROM projets WHERE ref = $1', [ref]);

export async function journaliserEmail(projetId, { objet, type, statut, numero = null, erreur = null }) {
  await q('INSERT INTO emails (projet_id, objet, type, statut, numero, erreur) VALUES ($1, $2, $3, $4, $5, $6)', [projetId, objet, type, statut, numero, erreur]);
}

/** Suppression automatique : 6 mois après la clôture. Renvoie le nombre de projets supprimés. */
export async function purger() {
  const rows = await q(`DELETE FROM projets WHERE cloture IS NOT NULL AND cloture < CURRENT_DATE - interval '6 months' RETURNING ref`);
  await q(`DELETE FROM essais WHERE maj_le < now() - interval '1 day' AND (jusqua IS NULL OR jusqua < now())`);
  return rows.length;
}
