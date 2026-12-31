---
name: CEBI Stats
description: Le rapport d'analyse vivant, bleu marine et sarcelle sur fond clair
colors:
  navy: "#0b3a63"
  navy-900: "#06223d"
  navy-700: "#0f4a7c"
  teal: "#0e9a9a"
  teal-700: "#0a7676"
  teal-50: "#e3f4f3"
  ink: "#0d1c2b"
  text: "#2a3946"
  muted: "#5c6c7a"
  line: "#d9e1e7"
  bg: "#f5f7f8"
  surface: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 6vw, 4.6rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.6vw, 2.7rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.6
rounded:
  small: "4px"
  base: "6px"
  frame: "10px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.surface}"
    rounded: "{rounded.base}"
    padding: "14px 22px"
  button-primary-hover:
    backgroundColor: "{colors.navy-900}"
  button-line:
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "14px 22px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "12px 14px"
---

# Design System: CEBI Stats

## Overview

**Creative North Star: "Le rapport d'analyse vivant"**

Le site ressemble à un rapport de biostatistique bien composé : fond clair, filets fins, titres affirmés, chiffres alignés. Les images sont de vrais objets du métier (courbe de survie, base avant et après, journal des corrections, formulaire de collecte, tableau de bord), jamais du décor. La scène 3D de l'accueil raconte la même chose : des données en vrac deviennent une base contrôlée, puis un résultat.

Ce document décrit le système tel que le code le contient au 31 décembre 2026, après la phase 4 de l'affinage (contrôle). Les écarts encore ouverts sont signalés dans leur section.

**Key Characteristics:**
- Bleu marine pour l'action et l'autorité, sarcelle pour les repères et les données.
- Filets de 1px et grille alignée plutôt que boîtes et ombres.
- Titres Archivo larges et gras, texte Public Sans calme.
- Données simulées toujours étiquetées.

## Colors

Une palette froide et sobre, tirée du monogramme CB.

### Primary
- **Bleu marine du monogramme** (#0b3a63) : boutons principaux, groupe A des graphiques, états sélectionnés.
- **Bleu nuit** (#06223d) : section sombre du tableau de bord, pied de page, survol des boutons.
- **Bleu lien** (#0f4a7c) : liens dans le texte.

### Secondary
- **Sarcelle** (#0e9a9a) : groupe B des graphiques, soulignements, repères, contour de focus.
- **Sarcelle profonde** (#0a7676) : tout texte ou bouton sarcelle.
- **Sarcelle pâle** (#e3f4f3) : encadrés d'aide, cellules corrigées.

### Neutral
- **Encre** (#0d1c2b), **Texte** (#2a3946), **Texte discret** (#5c6c7a, 5,0:1 sur le fond), **Filet** (#d9e1e7), **Fond** (#f5f7f8), **Surface** (#ffffff).

### Named Rules
**La règle du blanc sur sarcelle.** Jamais de texte blanc sur #0e9a9a (3,44:1) : le fond d'un bouton sarcelle est #0a7676 (5,43:1).
**La règle de l'anomalie.** Le rouge #b42318 et l'orange #d9822b signalent une anomalie dans des données, jamais une décoration.

**Vert WhatsApp** (#15803d, texte blanc à 5,0:1) : réservé à WhatsApp. À côté d'un bouton principal, il passe en contour.

Écart connu : une trentaine de gris et de teintes sont écrits en dur dans les composants.

## Typography

**Display Font:** Archivo (chasse 104 % à 115 %)
**Body Font:** Public Sans

Archivo élargi donne de l'assise aux titres ; Public Sans laisse la place aux tableaux et aux chiffres (chiffres tabulaires).

### Hierarchy
Neuf tailles, en variables dans `src/styles/global.css` :
- **`--t-accueil`** (clamp(2.4rem, 6vw, 4.6rem)) : H1 de l'accueil.
- **`--t-h1`** (clamp(2.2rem, 5vw, 3.8rem)) : H1 des pages internes.
- **`--t-h2`** (clamp(1.75rem, 3.6vw, 2.7rem)) : titres de section, H1 des articles et des outils.
- **`--t-titre-l`** (24 à 30px), **`--t-titre-m`** (24px), **`--t-titre-s`** (20px) : titres de bloc, chapeaux.
- **`--t-corps`** (17px, 1.6) : texte courant, boutons, champs.
- **`--t-petit`** (15px) : navigation, tableaux, libellés.
- **`--t-note`** (13px) : étiquettes, légendes, sources.

### Named Rules
**La règle des neuf tailles.** Aucune taille écrite en dur ; seul le nom à côté du logo garde la sienne. Rien sous 13px, aucun paragraphe sous 17px.
**La règle de l'insécable.** Sur les pages françaises, `scripts/typographie.mjs` pose les espaces insécables à la construction.

Les polices sont hébergées sur le site (`src/assets/polices`). Un graphique est dessiné deux fois, large et étroit, plutôt que réduit : son texte reste à 13px environ sur téléphone.

## Layout

Largeur 1280px, gouttières comprises (1200px utiles), gouttière clamp(16px, 4vw, 40px), sections espacées de clamp(52px, 8vw, 112px). Grilles de 2 à 4 colonnes ramenées à une colonne sous 900 à 1000px. L'en-tête passe en menu plein écran sous 1300px.

L'en-tête est aligné sur la grille avec ses neuf liens. Dans l'en-tête des pages principales, la moitié droite porte un visuel propre à la page ; sur /outils, c'est le guide de choix du test (`haut`). Aucun surtitre au-dessus des titres.

## Elevation & Depth

Surfaces plates séparées par des filets. Les ombres accompagnent une surface réellement au-dessus de la page (menus déroulants, bouton WhatsApp flottant), une feuille de rapport, ou un survol.

### Shadow Vocabulary
- **Survol de bouton** (`box-shadow: 0 10px 20px -12px rgba(6, 34, 61, .45)`)
- **Bouton flottant** (`box-shadow: 0 10px 24px -8px rgba(0, 0, 0, .35)`)

## Shapes

Trois arrondis : 4px (`--r-s`, étiquettes et barres), 6px (`--radius`, boutons et champs), 10px (`--r-l`, cadres et panneaux). Le cercle reste pour le bouton WhatsApp et les puces.

## Components

### Buttons
Nets et compacts, 14px 22px, une ombre légère au survol, `scale(.98)` au clic.
- **Principal :** fond bleu marine, texte blanc. Réservé à l'action attendue, un seul par écran hors en-tête.
- **Choix sélectionné** (états de la 3D, modes de saisie) : fond sarcelle pâle, bordure et texte bleu marine. Il ne ressemble jamais au bouton principal.
- **Contour :** bordure encre, fond transparent, inversé au survol.
- **Sarcelle, WhatsApp, clair sur fond sombre :** variantes de contexte.
- **Focus :** contour de 3px sarcelle, décalé de 2px.

### Apparition au défilement
Les blocs sous l'écran montent de 16px en fondu (0,32 s, décalage de 135 ms au plus). Un bloc dépassé d'un coup s'affiche tout de suite, et rien ne bouge avec `prefers-reduced-motion`.

### Inputs
Bordure de 1.5px, fond blanc ; au focus, bordure sarcelle et halo sarcelle pâle. Erreur : bordure #b42318 et message sous le champ.

### WhatsApp
Bulle dans la marge droite à partir de 1360px, icône dans l'en-tête sous 1300px : elle ne couvre jamais le contenu. Pas de bulle sur /contact.

### Cibles tactiles
44px de haut au moins sous 1100px, pied de page, listes et cases de saisie compris.

### Navigation
En-tête collant, soulignement sarcelle de la page active, menus déroulants pleine largeur. Sous 1300px, liste plein écran dépliable.

### Scène de données (signature)
Des cubes, chacun une donnée : gris en vrac, orange pour les anomalies, puis bleu marine et sarcelle pour deux groupes. three.js se charge après la page sur ordinateur, et seulement au toucher d'un état sur téléphone. Avant, sans WebGL ou en économie de données, trois images AVIF tirées de la même scène (`src/assets/rendus`). Les mêmes rendus illustrent /tarifs, /tableaux-de-bord et /analyse-statistique-abidjan.

### Base avant / après (signature)
Deux tableaux et un journal des corrections. Rouge pour l'anomalie, sarcelle pour la correction, italique pour le manquant.

### Visuels de page (signature)
`ExtraitRapport` (/services), `SurvieAnnotee` (/realisations) et `FicheCollecte` (/a-propos). Leurs statistiques sont calculées par `src/lib/stats` à la construction, et chacun porte la mention « données simulées » ou « exemple simulé ».

### Tableau de bord de démonstration (signature)
Filtres, quatre indicateurs, une courbe et des barres, sur fond bleu nuit.

## Do's and Don'ts

### Do:
- **Do** remplacer un décor par un objet du métier.
- **Do** écrire « données simulées » à côté de chaque exemple.
- **Do** utiliser #0a7676 pour tout texte ou bouton sarcelle.
- **Do** séparer par un filet de 1px (#d9e1e7) avant d'ajouter une boîte.

### Don't:
- **Don't** employer de dégradé violet, de néon ni d'effet verre décoratif.
- **Don't** mettre une carte dans une carte, ni aligner trois cartes à icônes.
- **Don't** utiliser de photo de banque d'images.
- **Don't** laisser un contenu masqué plus d'une demi-seconde après son arrivée à l'écran.
