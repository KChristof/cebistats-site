// Après « astro build » : inscrit la tâche quotidienne de suppression (Vercel Cron) dans la
// configuration générée par l'adaptateur Vercel (.vercel/output/config.json).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const fichier = '.vercel/output/config.json';
if (!existsSync(fichier)) {
  console.log('[crons] pas de sortie Vercel, rien à faire');
  process.exit(0);
}
const config = JSON.parse(readFileSync(fichier, 'utf8'));
config.crons = [{ path: '/api/suivi/purge', schedule: '0 3 * * *' }]; // chaque jour à 3 h (UTC = Abidjan)
writeFileSync(fichier, JSON.stringify(config, null, 2));
console.log('[crons] tâche de suppression inscrite');
