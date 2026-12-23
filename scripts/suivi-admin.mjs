// Prépare les secrets du suivi, à lancer UNE fois sur votre ordinateur :
//   node scripts/suivi-admin.mjs
// Le script vous demande un mot de passe, puis affiche les valeurs à copier dans
// Vercel > Settings > Environment Variables. Rien n'est envoyé ni enregistré ailleurs.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { hacherMotDePasse, base32Encoder } from '../src/lib/suivi/securite-noyau.js';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const mdp = await rl.question('Mot de passe de l’administration (12 caractères au moins) : ');
rl.close();
if (mdp.length < 12) {
  console.error('Mot de passe trop court : 12 caractères au moins.');
  process.exit(1);
}

const totp = base32Encoder(randomBytes(20));
const cle = randomBytes(12).toString('base64url');
const lignes = {
  SUIVI_ADMIN_CLE: cle,
  SUIVI_ADMIN_MDP_HASH: hacherMotDePasse(mdp),
  SUIVI_ADMIN_TOTP: totp,
  SUIVI_CODE_PEPPER: randomBytes(32).toString('base64url'),
  SUIVI_SESSION_SECRET: randomBytes(32).toString('base64url'),
  CRON_SECRET: randomBytes(24).toString('base64url'),
};

console.log('\nÀ copier dans Vercel (Production), une variable par ligne :\n');
for (const [k, v] of Object.entries(lignes)) console.log(`${k}=${v}`);
console.log(`\nAdresse de l’administration : https://cebistats.com/gestion/${cle}`);
console.log('\nApplication d’authentification (Google Authenticator, Microsoft Authenticator…) :');
console.log('  ajoutez un compte « avec une clé », nom : CEBI Stats suivi, clé :');
console.log(`  ${totp.match(/.{1,4}/g).join(' ')}`);
console.log('  (type : basé sur le temps)');
console.log(`\nOu ce lien, à ouvrir sur le téléphone : otpauth://totp/CEBI%20Stats:suivi?secret=${totp}&issuer=CEBI%20Stats`);
console.log('\nNe gardez pas cet affichage : fermez le terminal une fois les valeurs copiées.');
