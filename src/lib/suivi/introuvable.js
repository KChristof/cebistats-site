// Réponse 404 complète, construite sur place. Une réponse 404 vide pousserait Astro à aller
// chercher la page 404 statique par le réseau, ce qui échoue sur Vercel.
export const introuvable = () =>
  new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page introuvable | CEBI Stats</title></head>
<body style="font-family:system-ui,sans-serif;max-width:640px;margin:15vh auto;padding:0 16px;color:#0d1c2b">
<h1>Page introuvable</h1><p>Cette page n’existe pas ou a été déplacée.</p><p><a href="/" style="color:#0b3a63">Retour à l’accueil de CEBI Stats</a></p></body></html>`,
    { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
