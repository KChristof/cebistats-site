// MAQUETTE UNIQUEMENT : projets fictifs gardés dans le navigateur (localStorage).
// La version réelle lira et écrira ces mêmes objets dans la base de données, côté serveur.
import { nouvellesEtapes } from './etapes.js';

const CLE = 'cebi-suivi-maquette-v1';

// Dates relatives à aujourd'hui, pour que la maquette reste vraisemblable
const jour = (decalage) => {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  return d.toISOString().slice(0, 10);
};

// Code de démonstration du projet 1, affiché dans la bannière de la maquette.
// En vrai, seul un hachage est stocké et le code n'est lisible qu'à sa création.
export const CODE_DEMO = 'K7MP4X9R2T';

function projetsInitiaux() {
  const p1 = {
    ref: 'CEBI-2026-001',
    prestation: 'Analyse de thèse',
    livraison: jour(17),
    client: { nom: 'Client fictif A', email: 'client-a@example.com', emailsActifs: true },
    etapes: nouvellesEtapes(),
    courante: 3,
    attente: 'Confirmez votre date de dépôt du manuscrit.',
    messages: [
      { date: jour(-4) + 'T10:12', texte: 'Plan d’analyse validé, merci. L’analyse a commencé.' },
      { date: jour(-7) + 'T16:40', texte: 'Votre base est vérifiée. Le journal des corrections vous sera remis avec les résultats.' },
    ],
    emailAChaqueEtape: false,
    emails: [{ date: jour(-13) + 'T09:05', objet: 'Suivez votre projet CEBI-2026-001', statut: 'envoyé', type: 'ouverture' }],
    codeDemo: CODE_DEMO,
    cloture: null,
    archive: false,
    maj: new Date(Date.now() - 3600e3).toISOString(),
  };
  [-13, -11, -7, -4].forEach((d, i) => { p1.etapes[i].date = jour(d); });

  const p2 = {
    ref: 'CEBI-2026-002',
    prestation: 'Analyse de mémoire',
    livraison: jour(-2),
    client: { nom: 'Client fictif B', email: null, emailsActifs: true },
    etapes: nouvellesEtapes(),
    courante: 2,
    attente: 'Validez le plan d’analyse envoyé sur WhatsApp.',
    messages: [{ date: jour(-3) + 'T18:20', texte: 'Base vérifiée. Le plan d’analyse vous a été envoyé pour validation.' }],
    emailAChaqueEtape: false,
    emails: [],
    codeDemo: 'H3QW8NZ5RT',
    cloture: null,
    archive: false,
    maj: new Date(Date.now() - 86400e3).toISOString(),
  };
  p2.etapes[6].masquee = true; // « Corrections » inutile pour ce mémoire : la numérotation passe à 7 étapes
  [-9, -6, -3].forEach((d, i) => { p2.etapes[i].date = jour(d); });

  const p3 = {
    ref: 'CEBI-2026-003',
    prestation: 'Protocole de recherche',
    livraison: jour(-25),
    client: { nom: 'Client fictif C', email: 'client-c@example.com', emailsActifs: false },
    etapes: nouvellesEtapes(),
    courante: 7,
    attente: null,
    messages: [{ date: jour(-22) + 'T11:00', texte: 'Protocole livré. Bonne continuation !' }],
    emailAChaqueEtape: true,
    emails: [{ date: jour(-22) + 'T11:02', objet: 'Votre projet CEBI-2026-003 avance', statut: 'échec', type: 'etape' }],
    codeDemo: 'P9TX4MC7KD',
    cloture: jour(-22),
    archive: false,
    maj: new Date(Date.now() - 22 * 86400e3).toISOString(),
  };
  [1, 2, 4, 5].forEach((i) => { p3.etapes[i].masquee = true; }); // protocole : pas de base ni d'analyse
  [0, 3, 6, 7].forEach((i, k) => { p3.etapes[i].date = jour(-40 + k * 6); });

  return [p1, p2, p3];
}

export function lire() {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) return JSON.parse(brut);
  } catch {}
  const init = projetsInitiaux();
  ecrire(init);
  return init;
}

export function ecrire(projets) {
  try { localStorage.setItem(CLE, JSON.stringify(projets)); } catch {}
}

export function reinitialiser() {
  const init = projetsInitiaux();
  ecrire(init);
  return init;
}

export const CLE_STOCKAGE = CLE;
