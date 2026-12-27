# Suivi de projet : mise en service

Le suivi ajoute au site trois éléments servis par Vercel à chaque requête :

| Adresse | Rôle |
| --- | --- |
| `/suivi` | Page client : référence + code d’accès, étape en cours, messages |
| `/gestion/<clé secrète>` | Administration : projets, étapes, messages, e-mails, codes |
| `/api/suivi/purge` | Suppression automatique, chaque jour à 3 h, 6 mois après la clôture |

Toutes les autres pages restent statiques. Aucune donnée de patient, aucun thème de recherche, aucun fichier.

## 1. Base de données (Neon, offre gratuite)

1. Vercel → projet **cebistats** → **Storage** → **Create Database** → **Neon**.
2. Choisir l’offre gratuite, région proche (Europe), puis **Connect** au projet cebistats.
   Vercel ajoute la variable `DATABASE_URL`.
3. Rien d’autre à faire : les tables sont créées au premier passage sur `/suivi`.

## 2. Secrets de l’administration

Sur votre ordinateur, dans le dossier du site :

```bash
node scripts/suivi-admin.mjs
```

Le script demande un mot de passe (12 caractères au moins) et affiche :

- six variables à copier dans Vercel → **Settings** → **Environment Variables** :
  `SUIVI_ADMIN_CLE`, `SUIVI_ADMIN_MDP_HASH`, `SUIVI_ADMIN_TOTP`, `SUIVI_CODE_PEPPER`,
  `SUIVI_SESSION_SECRET`, `CRON_SECRET` ;
- l’adresse de l’administration ;
- la clé à saisir dans votre application d’authentification (Google Authenticator,
  Microsoft Authenticator…).

Ne réutilisez pas ce mot de passe ailleurs. Fermez le terminal une fois les valeurs copiées.

## 3. Messagerie (Hostinger)

Dans Vercel → **Environment Variables** :

| Variable | Valeur |
| --- | --- |
| `SMTP_USER` | `contact@cebistats.com` |
| `SMTP_PASS` | mot de passe de la boîte (à saisir vous-même) |
| `MAIL_REDIRECT_TO` | **pendant les tests seulement** : l’adresse qui recevra tous les e-mails |

Par défaut : serveur `smtp.hostinger.com`, port `465` (SSL), expéditeur
`CEBI Stats <contact@cebistats.com>`, réponses vers contact@cebistats.com.
Retirez `MAIL_REDIRECT_TO` quand les tests sont terminés.

### Réglages DNS constatés (22 décembre 2026)

- SPF : `v=spf1 include:_spf.mail.hostinger.com ~all` : correct.
- DKIM : `hostingermail-a/b/c._domainkey` : en place.
- DMARC : `v=DMARC1; p=none` : surveillance seulement. Après quelques semaines d’envois
  sans problème, passer à `v=DMARC1; p=quarantine; rua=mailto:contact@cebistats.com`
  dans la zone DNS de Hostinger.

## 4. Vérifier

1. Ouvrir l’adresse d’administration, se connecter (mot de passe + code de l’application).
2. Créer un projet de test avec l’adresse de `MAIL_REDIRECT_TO`.
3. Sur `/suivi`, saisir la référence et le code : l’étape 1 s’affiche.
4. Changer d’étape dans l’administration : la page client se met à jour en 60 secondes au plus.
5. Supprimer le projet de test, puis retirer `MAIL_REDIRECT_TO`.

## Développement

Sans `DATABASE_URL`, `npm run dev` utilise une base PostgreSQL locale en mémoire (PGlite)
et n’envoie aucun e-mail (`/api/suivi/dev-boite` les affiche). Administration :
`/gestion/dev`, mot de passe `dev-admin`, clé TOTP `JBSWY3DPEHPK3PXP`. Ces valeurs de
développement sont refusées en ligne : sans les variables ci-dessus, le suivi affiche
« momentanément indisponible ».

## Évolutions prévues

Le code est organisé pour accueillir plus tard des documents et la signature électronique
(`src/lib/suivi/`). Rien n’est développé ni affiché à ce sujet pour l’instant.
