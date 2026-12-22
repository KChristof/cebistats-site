// Témoignages : extraits de vrais messages reçus. Une entrée n'est affichée
// que lorsque son auteur a donné son accord (accord: true).
// Ne pas modifier les extraits, ne pas en ajouter sans message d'origine.
export const temoignages = [
  {
    extrait: 'Vraiment merci pour la qualité du travail.',
    signature: 'Dr A.',
    travail: 'Survie à 5 ans, cancer du sein',
    annee: '2024',
    accord: false,
  },
  {
    extrait: 'Merci pour [votre] professionnalisme et votre gentillesse.',
    signature: 'Dr Y.',
    travail: 'Thèse, survie à 5 ans, cancer du col de l’utérus',
    annee: '2026',
    accord: false,
  },
];

export const temoignagesVisibles = temoignages.filter((t) => t.accord === true);
