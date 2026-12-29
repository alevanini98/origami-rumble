// Tiene una copia completa del gioco sul dispositivo, così si apre anche senza rete.
// VERSION e FILES vengono scritti da tools/build.js: con 'dev' non conserva nulla.
const VERSION = 'dev', FILES = [];
const PRE = 'origami-rumble-', NAME = PRE + VERSION;
self.addEventListener('install', e => {
  if (VERSION === 'dev') { self.skipWaiting(); return; }
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PRE) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (VERSION === 'dev' || q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true })).then(r => r || fetch(q)));
});
