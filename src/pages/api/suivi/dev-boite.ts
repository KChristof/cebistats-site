// DÉVELOPPEMENT UNIQUEMENT : e-mails simulés (aucun envoi réel) et simulation d'échec d'envoi.
// Renvoie 404 en ligne.
export const prerender = false;
import type { APIRoute } from 'astro';
import { boiteDev } from '../../../lib/suivi/mail.js';
import { introuvable } from '../../../lib/suivi/introuvable.js';

const horsLigne = () => !process.env.VERCEL && process.env.NODE_ENV !== 'production';

export const GET: APIRoute = () => {
  if (!horsLigne()) return introuvable();
  return Response.json(boiteDev);
};

export const POST: APIRoute = async ({ request }) => {
  if (!horsLigne()) return introuvable();
  const { echec } = await request.json();
  process.env.SUIVI_MAIL_ECHEC = echec ? '1' : '';
  return Response.json({ echec: !!echec });
};
