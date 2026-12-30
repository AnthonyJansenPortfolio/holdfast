// Network first, so updates arrive right away. Offline, or when the signal is too weak to answer
// within WAIT, the stored copy opens instead.
const CACHE = 'holdfast-cache', WAIT = 4000;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './touch-icon-180.png',
  './fonts/alegreya-sans-500.woff2', './fonts/alegreya-sans-700.woff2', './fonts/alegreya-sans-800.woff2', './fonts/grenze-gotisch-700.woff2'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

// Earlier versions stored a copy of version.json for every check. Clear those out.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const q of await c.keys()) if (q.url.includes('version.json')) await c.delete(q);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // The update check must always ask the network, so it is left alone.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('version.json')) return;
  const stored = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }));
  const live = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); await (await caches.open(CACHE)).put(url.origin + url.pathname, copy); }
    return r;
  });
  e.waitUntil(live.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise(done => setTimeout(done, WAIT)).then(stored);
    const first = await Promise.race([live.catch(stored), slow]);
    return first || live;
  })());
});
