-- Suivi de projet CEBI Stats : schéma PostgreSQL (Neon en production, PGlite en test).
-- Aucune donnée de patient, aucun thème de recherche, aucun fichier.
-- Le code d'accès n'est jamais stocké en clair : seulement son empreinte HMAC.

CREATE TABLE IF NOT EXISTS projets (
  id                 SERIAL PRIMARY KEY,
  ref                TEXT NOT NULL UNIQUE,          -- CEBI-2026-001
  prestation         TEXT NOT NULL,
  livraison          DATE NOT NULL,
  client_nom         TEXT NOT NULL,                 -- visible par l'administration seulement
  client_email       TEXT,                          -- facultatif
  emails_actifs      BOOLEAN NOT NULL DEFAULT TRUE, -- « arrêter les e-mails à ce client »
  email_chaque_etape BOOLEAN NOT NULL DEFAULT FALSE,
  code_hash          TEXT NOT NULL,
  courante           INTEGER NOT NULL DEFAULT 0,    -- rang de l'étape en cours
  attente            TEXT,                          -- « En attente de votre part : … »
  cloture            DATE,                          -- date de fin, point de départ des 6 mois
  archive            BOOLEAN NOT NULL DEFAULT FALSE,
  cree_le            TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS etapes (
  projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
  rang      INTEGER NOT NULL,
  libelle   TEXT NOT NULL,
  masquee   BOOLEAN NOT NULL DEFAULT FALSE,
  date      DATE,
  PRIMARY KEY (projet_id, rang)
);

CREATE TABLE IF NOT EXISTS messages (
  id        SERIAL PRIMARY KEY,
  projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
  date      TIMESTAMPTZ NOT NULL DEFAULT now(),
  texte     TEXT NOT NULL
);

-- Historique des e-mails : jamais le contenu, jamais le code
CREATE TABLE IF NOT EXISTS emails (
  id        SERIAL PRIMARY KEY,
  projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
  date      TIMESTAMPTZ NOT NULL DEFAULT now(),
  objet     TEXT NOT NULL,
  type      TEXT NOT NULL CHECK (type IN ('ouverture', 'etape')),
  statut    TEXT NOT NULL CHECK (statut IN ('envoyé', 'échec')),
  numero    INTEGER,                                -- étape annoncée (pour « Renvoyer »)
  erreur    TEXT
);

-- Limitation des essais : 5 échecs puis 15 minutes d'attente (par adresse IP et par référence)
CREATE TABLE IF NOT EXISTS essais (
  cle     TEXT PRIMARY KEY,                         -- empreinte, jamais l'IP en clair
  n       INTEGER NOT NULL DEFAULT 0,
  jusqua  TIMESTAMPTZ,
  maj_le  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Compteur des références par année : jamais réutilisé, même après suppression d'un projet
CREATE TABLE IF NOT EXISTS compteurs (
  annee INTEGER PRIMARY KEY,
  n     INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS projets_livraison ON projets (livraison);
CREATE INDEX IF NOT EXISTS projets_cloture ON projets (cloture);
