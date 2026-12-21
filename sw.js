// TBPDS version 2.19
// Fait fonctionner l'app sans internet : tous ses fichiers sont gardés sur l'appareil.
// Mise à jour (depuis la v2.9) : avec internet, la page index.html est toujours reprise sur GitHub
// (si GitHub ne répond pas en 4 secondes, ou sans internet, on prend la copie gardée).
// Pour publier une mise à jour, change quand même le numéro de VERSION ci-dessous.
const VERSION = 'tbpds-v22';
const FICHIERS = [
  'index.html', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'pdf.min.js', 'pdf.worker.min.js',
  'figtree-400.woff2', 'figtree-500.woff2', 'figtree-600.woff2', 'figtree-800.woff2'
];

// Safari refuse d'afficher hors ligne une page gardée après une redirection :
// on enregistre donc une copie « propre » de chaque fichier.
const propre = r => r.redirected
  ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers }))
  : Promise.resolve(r);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.all(FICHIERS.map(async f => {
      const r = await fetch(f, { cache: 'reload' });
      if (!r.ok) throw new Error('Fichier manquant : ' + f);
      await c.put(f, await propre(r));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// la page : d'abord GitHub (version la plus récente), sinon la copie gardée
async function page() {
  const c = await caches.open(VERSION);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('index.html', { cache: 'no-store', signal: ctl.signal });
    clearTimeout(t);
    if (r.ok && !r.redirected) { await c.put('index.html', r.clone()); return r; }
    if (r.ok) { const p = await propre(r); await c.put('index.html', p.clone()); return p; }
  } catch (e) {}
  return (await c.match('index.html')) || (await caches.match('index.html')) || fetch('index.html');
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Ouvrir l'app (avec ou sans « / » final, depuis l'icône ou le navigateur)
  if (e.request.mode === 'navigate' || (u.origin === location.origin && u.pathname.endsWith('/index.html'))) {
    e.respondWith(page());
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
  );
});
