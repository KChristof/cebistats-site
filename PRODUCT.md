# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primaires :** étudiants en thèse ou en mémoire de santé (médecine, pharmacie, odontostomatologie). Ils ont une échéance (dépôt ou soutenance), une base de données souvent imparfaite, et doivent défendre des résultats qu'ils comprennent. Beaucoup consultent le site sur téléphone.
- **Secondaires :** chercheurs et équipes hospitalières (articles, études cliniques), ONG et programmes de santé (enquêtes, suivi d'indicateurs, tableaux de bord).

## Product Purpose

cebistats.com présente CEBI Stats, cabinet de biostatistique et d'informatique à Abidjan, et amène le visiteur à **demander un devis**, par le formulaire de contact ou par WhatsApp. Le site offre aussi des outils statistiques gratuits et des articles de méthode, utiles même sans devis. Le site réussit quand une demande arrive déjà cadrée : besoin, état des données, échéance.

## Positioning

La méthode est choisie avec le client, expliquée, et chaque correction de la base est tracée. Le client reste l'auteur de son travail et reçoit des résultats qu'il peut défendre. Les prix de départ sont affichés.

## Operating Context

- Objets du métier : fiches papier, bases Excel, formulaires KoboToolbox et ODK, DHIS2, plan d'analyse, journal des corrections, tableaux de résultats, courbes de survie, rapport interprété, soutenance.
- Logiciels : R, Shiny, Stata, SPSS, Python, Epi Info, Excel.
- WhatsApp est un canal de contact courant, à égalité avec le formulaire.

## Capabilities and Constraints

- Site Astro hébergé sur Vercel, en français (principal) et en anglais (`/en`, dix pages). Les outils, le blog et l'espace de suivi n'existent qu'en français.
- 21 outils statistiques, calculés dans le navigateur : aucune donnée saisie n'est envoyée ni enregistrée. Les calculs ont été comparés à R (`npm run test:stats`) et ne se réécrivent pas.
- Le formulaire de devis prépare un message (e-mail ou WhatsApp) : c'est le visiteur qui l'envoie.
- L'espace de suivi (`/suivi`, `/gestion`, `/api`) est hors du périmètre de design.
- Les URL, titres, descriptions et données structurées sont stables.
- Aucune dépendance nouvelle sans accord.

## Brand Commitments

- Nom : CEBI Stats. Monogramme CB, polices Archivo et Public Sans, palette bleu marine et sarcelle tirée du logo.
- Voix : claire, précise, sans jargon inutile ni promesse exagérée. Vouvoiement.
- Le site ne donne ni nom de personne, ni photo, ni adresse postale. « Ingénieur statisticien » convient ; « fondateur » ne s'emploie pas.
- Direction demandée : « le rapport d'analyse vivant ». De vrais objets du métier remplacent le décor.

## Evidence on Hand

- Études : 9, dans `src/data/site.js` (sujet et méthodes, jamais les résultats non publiés).
- Témoignages : 2 extraits publiés avec l'accord de leurs auteurs, `src/data/temoignages.js`.
- Prix de départ et délais : `src/data/site.js`, à reprendre au mot près.
- Démonstrations à données simulées, toujours étiquetées comme telles : scène 3D, base avant/après, tableau de bord, livrables types.
- **Absents, à ne pas inventer :** chiffres d'activité, logos de clients, certifications, notes d'avis, extrait d'un vrai rapport anonymisé.

## Product Principles

1. Montrer le travail plutôt que le vanter : un objet du métier vaut mieux qu'une affirmation.
2. Ne rien affirmer sans preuve ; étiqueter toute donnée simulée.
3. Rendre le prix, le délai et la suite visibles avant la prise de contact.
4. Le téléphone d'abord, y compris sur une connexion lente.
5. Expliquer les termes statistiques sans les déformer.

## Accessibility & Inclusion

WCAG AA pour tous les textes, navigation complète au clavier, respect de `prefers-reduced-motion`, cibles tactiles de 44 px, version sans WebGL.
