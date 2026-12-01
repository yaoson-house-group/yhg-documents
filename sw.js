// Garde l'application sur le téléphone : elle s'ouvre tout de suite, même avec un réseau faible ou absent.
// La page vient du téléphone ; la version en ligne est rangée en arrière-plan pour l'ouverture suivante.
// Les polices et le lecteur PDF venant d'Internet sont gardés aussi. Les documents passent par l'application.
// Après chaque modification de index.html, augmentez le numéro de VERSION.
const VERSION = 'yhg-v4.1';
const EXTERNES = 'yhg-ext';
const GARDER = [VERSION, EXTERNES, 'yhg-fichiers'];
const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/app-192.png',
  './icons/app-512.png',
  './icons/app-maskable-512.png',
  './icons/app-apple-180.png',
  './icons/app-favicon-64.png',
];
const HOTES_EXTERNES = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => !GARDER.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      // copie du téléphone tout de suite ; la version en ligne remplace la copie pour la prochaine fois
      const enLigne = fetch(req, { cache: 'no-cache' }).then((r) => {
        if (r.ok) { const copie = r.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copie)); }
        return r;
      });
      e.respondWith(caches.match('./index.html').then((r) => r || enLigne).catch(() => enLigne));
      e.waitUntil(enLigne.then(() => {}, () => {}));
      return;
    }
    e.respondWith(caches.match(req).then((r) => r || fetch(req)));
    return;
  }
  if (HOTES_EXTERNES.includes(url.hostname)) {
    e.respondWith(caches.open(EXTERNES).then((c) => c.match(req).then((r) => r || fetch(req).then((rep) => {
      if (rep.ok || rep.type === 'opaque') c.put(req, rep.clone());
      return rep;
    }))));
  }
});
