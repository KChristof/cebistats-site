// Textes envoyés au client (WhatsApp et e-mails). Aucun nom, aucun thème de
// recherche, aucun message libre dans l'e-mail de changement d'étape.

export const URL_SUIVI = 'cebistats.com/suivi';
export const NUMERO_WHATSAPP = '2250152714898';

/** Message « Prévenir sur WhatsApp » (le cabinet choisit le contact dans WhatsApp). */
export const whatsappAvancement = (ref, libelleEtape) =>
  `Bonjour, votre projet ${ref} avance : ${libelleEtape}. Suivez-le sur ${URL_SUIVI}.`;

/** Lien du bouton WhatsApp de la page client, référence déjà écrite. */
export const lienWhatsappClient = (ref) =>
  `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(`Bonjour CEBI Stats, au sujet de mon projet ${ref} : `)}`;

/** E-mail 1 : ouverture du suivi (seul e-mail qui contient le code). */
export function emailOuverture({ ref, code }) {
  return {
    objet: `Suivez votre projet ${ref}`,
    texte: [
      'Bonjour,',
      '',
      'Votre projet est enregistré chez CEBI Stats. Vous pouvez suivre son avancement à tout moment :',
      '',
      URL_SUIVI,
      `Référence : ${ref}`,
      `Code d’accès : ${code}`,
      '',
      'Gardez ce code pour vous. Si vous le perdez, répondez à cet e-mail et nous vous en enverrons un nouveau.',
      '',
      'L’équipe CEBI Stats',
    ].join('\n'),
  };
}

/** E-mail 2 : changement d'étape. */
export function emailEtape({ ref, numero, total, libelle, attente }) {
  const lignes = [
    'Bonjour,',
    '',
    `Votre projet ${ref} est à l’étape ${numero} sur ${total} : ${libelle}.`,
  ];
  if (attente) lignes.push('Nous attendons une réponse de votre part. Le détail est sur votre page de suivi.');
  lignes.push('', `Voir l’avancement : ${URL_SUIVI}`, '', 'L’équipe CEBI Stats', '', 'Pour ne plus recevoir ces e-mails, répondez « stop ».');
  return { objet: `Votre projet ${ref} avance`, texte: lignes.join('\n') };
}
