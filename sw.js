// Fait fonctionner l'app sans internet : tous ses fichiers sont gardés sur l'appareil.
// Pour publier une mise à jour, change le numéro de VERSION ci-dessous.
const VERSION = 'tbpds-v10';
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

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Ouvrir l'app (avec ou sans « / » final, depuis l'icône ou le navigateur) : toujours la page gardée.
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.match('index.html').then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
  );
});
