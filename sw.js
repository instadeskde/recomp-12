// Legt die ganze App beim ersten Öffnen im Cache ab. Danach startet sie ohne Netz.
// Bei jeder Änderung an den Dateien CACHE hochzählen, sonst bleibt die alte Fassung.
const CACHE = 'recomp12-v2';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'fonts/bc700.woff2',
  'js/main.js', 'js/views.js', 'js/more.js', 'js/session.js', 'js/timer.js', 'js/ui.js', 'js/state.js', 'js/store.js', 'js/logic.js', 'js/plan.js', 'js/food.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('recomp12-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
