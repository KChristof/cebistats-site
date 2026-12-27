// Accès à la base. Production : Neon (variable DATABASE_URL). Développement et tests :
// PGlite, un vrai PostgreSQL local en mémoire ou dans un dossier (.data/pglite), jamais en production.
import schema from './schema.sql?raw';

let pret = null;

async function connecter() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    // Tables créées au premier appel si elles n'existent pas (instructions « IF NOT EXISTS », une par requête)
    for (const instr of schema.split(';').map((s) => s.replace(/--.*$/gm, '').trim()).filter(Boolean)) await sql.query(instr);
    return { query: (texte, params = []) => sql.query(texte, params) };
  }
  const enLigne = !!process.env.VERCEL || process.env.NODE_ENV === 'production';
  if (enLigne && !process.env.SUIVI_DB_TEST) {
    throw new Error('Base de données non configurée (DATABASE_URL manquante).');
  }
  // Base de test locale : nom du module masqué au bundler (dépendance de développement)
  const mod = '@electric-sql/pglite';
  const { PGlite } = await import(/* @vite-ignore */ mod);
  const db = new PGlite(process.env.SUIVI_DB_DIR || undefined);
  await db.exec(schema);
  return { query: async (texte, params = []) => (await db.query(texte, params)).rows };
}

/** Exécute une requête paramétrée ($1, $2…) et renvoie les lignes. */
export async function q(texte, params = []) {
  if (!pret) pret = connecter().catch((e) => { pret = null; throw e; });
  const db = await pret;
  return db.query(texte, params);
}

export const SCHEMA = schema;
