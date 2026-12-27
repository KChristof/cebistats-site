// Étapes d'un projet suivi. Module sans dépendance : utilisé par la maquette
// et, plus tard, côté serveur (page client, administration, e-mails).

export const ETAPES_DEFAUT = [
  'Projet confirmé',
  'Base de données reçue',
  'Base vérifiée et nettoyée',
  'Analyse en cours',
  'Contrôle des résultats',
  'Résultats livrés',
  'Corrections',
  'Projet terminé',
];

/** Crée la liste d'étapes d'un nouveau projet. */
export const nouvellesEtapes = () => ETAPES_DEFAUT.map((libelle) => ({ libelle, masquee: false, date: null }));

/**
 * Étapes visibles, numérotées de 1 à N (les étapes masquées sont retirées et la
 * numérotation s'adapte). `courante` est l'index dans projet.etapes.
 */
export function etapesVisibles(projet) {
  const out = [];
  projet.etapes.forEach((e, index) => {
    if (e.masquee) return;
    const statut = index < projet.courante ? 'faite' : index === projet.courante ? 'en-cours' : 'a-venir';
    out.push({ ...e, index, numero: out.length + 1, statut });
  });
  return out;
}

/** { numero, total, libelle } de l'étape courante. */
export function etapeCourante(projet) {
  const vis = etapesVisibles(projet);
  const cur = vis.find((e) => e.index === projet.courante) ?? vis[vis.length - 1];
  return { numero: cur.numero, total: vis.length, libelle: cur.libelle };
}

/** « Étape 4 sur 8 : analyse en cours » */
export function phraseEtape(projet) {
  const { numero, total, libelle } = etapeCourante(projet);
  return `Étape ${numero} sur ${total} : ${libelle.charAt(0).toLowerCase()}${libelle.slice(1)}`;
}

/** Index de l'étape visible suivante ou précédente, ou null. */
export function voisine(projet, sens) {
  for (let i = projet.courante + sens; i >= 0 && i < projet.etapes.length; i += sens) {
    if (!projet.etapes[i].masquee) return i;
  }
  return null;
}

export const estTermine = (projet) => voisine(projet, +1) === null;

/** Date de suppression automatique : 6 mois après la clôture. */
export function dateSuppression(dateCloture) {
  if (!dateCloture) return null;
  const d = new Date(dateCloture + 'T00:00:00');
  d.setMonth(d.getMonth() + 6);
  return d.toISOString().slice(0, 10);
}
