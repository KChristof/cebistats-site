// Prépare les secrets du suivi, à lancer UNE fois sur votre ordinateur :
//   node scripts/suivi-admin.mjs
// Le script vous demande un mot de passe, puis affiche les valeurs à copier dans
// Vercel > Settings > Environment Variables. Rien n'est envoyé ni enregistré ailleurs.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { hacherMotDePasse, base32Encoder } from '../src/lib/suivi/securite-noyau.js';

// Saisie masquée : le mot de passe ne s'affiche pas à l'écran
async function demanderMasque(question) {
  if (!process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const r = await rl.question(question);
    rl.close();
    return r;
  }
  process.stdout.write(question);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding('utf8');
  return new Promise((resolve) => {
    let saisie = '';
    const touche = (c) => {
      if (c === '\r' || c === '\n') {
        process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', touche);
        process.stdout.write('\n'); resolve(saisie);
      } else if (c === '\u0003') { process.stdout.write('\n'); process.exit(1); }       // Ctrl+C
      else if (c === '\u0008' || c === '\u007f') { if (saisie) { saisie = saisie.slice(0, -1); process.stdout.write('\b \b'); } }
      else { saisie += c; process.stdout.write('*'.repeat([...c].length)); }
    };
    process.stdin.on('data', touche);
  });
}

const mdp = await demanderMasque('Mot de passe de l’administration (12 caractères au moins) : ');
const confirmation = await demanderMasque('Retapez le mot de passe : ');
if (mdp !== confirmation) {
  console.error('Les deux saisies ne sont pas identiques. Recommencez.');
  process.exit(1);
}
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
