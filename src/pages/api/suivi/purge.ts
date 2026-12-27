// Suppression automatique des projets 6 mois après leur clôture.
// Appelé chaque jour par Vercel Cron (voir vercel.json), avec l'en-tête Authorization: Bearer <CRON_SECRET>.
export const prerender = false;
import type { APIRoute } from 'astro';
import { purger } from '../../../lib/suivi/repo.js';

export const GET: APIRoute = async ({ request }) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Non autorisé.', { status: 401 });
  }
  const n = await purger();
  return Response.json({ supprimes: n });
};
