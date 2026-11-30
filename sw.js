// Garde l'application elle-même sur le téléphone : elle s'ouvre même avec un réseau faible.
// Les documents, eux, passent toujours par le serveur.
// Après chaque modification de index.html, augmentez le numéro de VERSION.
const VERSION = 'yhg-v4';
const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Pages de l'application : réseau d'abord (dernière version), copie locale si pas de réseau.
// Autres fichiers de l'application : copie locale d'abord.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => { const copie = r.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copie)); return r; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
