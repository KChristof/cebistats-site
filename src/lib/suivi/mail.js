// Envoi des e-mails au client : messagerie Hostinger de contact@cebistats.com (SMTP chiffré).
// Identifiants dans les variables d'environnement, saisis par le cabinet.
// MAIL_REDIRECT_TO : pendant les tests, tous les e-mails partent vers cette seule adresse.
// En développement sans SMTP : aucun envoi, le message est gardé dans `boiteDev`.
import nodemailer from 'nodemailer';
import { emailOuverture, emailEtape } from './messages.js';
import { etapeCourante } from './etapes.js';
import { journaliserEmail } from './repo.js';

export const boiteDev = [];
const enLigne = () => !!process.env.VERCEL || process.env.NODE_ENV === 'production';
const EXPEDITEUR = () => process.env.MAIL_FROM || 'CEBI Stats <contact@cebistats.com>';

let transport;
function transporteur() {
  if (transport) return transport;
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.hostinger.com',
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465, // SSL/TLS dès la connexion
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });
  } else if (!enLigne()) {
    transport = nodemailer.createTransport({ jsonTransport: true });
  } else {
    transport = null;
  }
  return transport;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Version HTML sobre, aux couleurs du site. Le texte vient de messages.js. */
function html(texte, { gras } = {}) {
  const paragraphes = texte.split('\n\n').map((bloc) => {
    let h = esc(bloc).replace(/\n/g, '<br>');
    if (gras) h = h.replace(esc(gras), `<strong>${esc(gras)}</strong>`);
    h = h.replace('cebistats.com/suivi', '<a href="https://cebistats.com/suivi" style="color:#0b3a63">cebistats.com/suivi</a>');
    return `<p style="margin:0 0 16px">${h}</p>`;
  }).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f5f7f8;font-family:Arial,Helvetica,sans-serif;color:#2a3946">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #d9e1e7;border-radius:8px">
<tr><td style="background:#0b3a63;color:#ffffff;padding:16px 24px;font-size:18px;font-weight:bold;border-radius:8px 8px 0 0">CEBI <span style="color:#5fd0cb;font-weight:normal">Stats</span></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.55">${paragraphes}</td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * Envoie un e-mail au client et l'inscrit dans l'historique (objet, statut ; jamais le code).
 * Ne lève jamais d'erreur : un échec d'envoi ne bloque pas le changement d'étape.
 * Renvoie { statut, erreur } ou null si le client n'a pas d'e-mail ou a demandé l'arrêt.
 */
export async function envoyer(projet, type, { code } = {}) {
  if (!projet.client.email || !projet.client.emailsActifs) return null;
  const { numero, total, libelle } = etapeCourante(projet);
  const mail = type === 'ouverture'
    ? emailOuverture({ ref: projet.ref, code })
    : emailEtape({ ref: projet.ref, numero, total, libelle, attente: !!projet.attente });
  const dest = process.env.MAIL_REDIRECT_TO || projet.client.email;
  let statut = 'envoyé', erreur = null;
  try {
    if (process.env.SUIVI_MAIL_ECHEC === '1' && !enLigne()) throw new Error('Échec simulé (test)');
    const t = transporteur();
    if (!t) throw new Error('Messagerie non configurée (SMTP_USER / SMTP_PASS).');
    const corpsHtml = html(mail.texte, { gras: type === 'etape' ? libelle : null });
    const info = await t.sendMail({
      from: EXPEDITEUR(),
      replyTo: 'contact@cebistats.com',
      to: dest,
      subject: (process.env.MAIL_REDIRECT_TO ? '[TEST] ' : '') + mail.objet,
      text: mail.texte,
      html: corpsHtml,
    });
    if (!enLigne() && !process.env.SMTP_USER) boiteDev.push({ to: dest, subject: mail.objet, text: mail.texte, html: corpsHtml, type, ref: projet.ref, id: info.messageId });
  } catch (e) {
    statut = 'échec';
    erreur = String(e?.message || e).slice(0, 300);
  }
  await journaliserEmail(projet.id, { objet: mail.objet, type, statut, numero: type === 'etape' ? numero : null, erreur });
  return { statut, erreur };
}
