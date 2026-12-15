// Fait fonctionner l'app sans internet : tous ses fichiers sont gardés sur l'iPad.
// Pour publier une mise à jour, change le numéro de VERSION ci-dessous.
const VERSION = 'tbpds-v3';
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'pdf.min.js', 'pdf.worker.min.js',
  'figtree-400.woff2', 'figtree-500.woff2', 'figtree-600.woff2', 'figtree-800.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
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
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
  );
});
