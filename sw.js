// Keeps the whole game on the device, one version at a time. version.json names the version and all its files. A new version is used
// only when every one of its files is here, so a weak signal never mixes two versions. If that takes longer than WAIT, the stored one
// opens, and the new one is ready the next time.
const SET = 'holdfast-v', WAIT = 4000;
const get = f => fetch(f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(`${f}: ${r.status}`); return r; });
const latest = () => get('./version.json').then(r => r.json());

// version.json goes in last: a set without it is not complete.
async function stored() {
  for (const k of await caches.keys()) if (k.startsWith(SET)) { const c = await caches.open(k); if (await c.match('./version.json')) return { k, c }; }
  return null;
}
async function bring() {
  const v = await latest(), k = SET + v.version, now = await stored();
  if (now && now.k === k) return;
  await caches.delete(k);
  const c = await caches.open(k);
  await Promise.all(v.files.map(async f => c.put(f, await get(f))));
  if ((await latest()).version !== v.version) throw Error('A newer version came out meanwhile');
  await c.put('./version.json', new Response(JSON.stringify(v)));
  for (const o of await caches.keys()) if (o.startsWith('holdfast-') && o !== k) await caches.delete(o);
}
let busy = null;
const update = () => busy || (busy = bring().finally(() => { busy = null; }));

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(update()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), home = new URL('./', self.registration.scope).pathname;
  // The update check must always ask the network, so it is left alone.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('version.json')) return;
  const page = url.pathname === home || url.pathname === home + 'index.html';
  const up = page ? update().catch(() => {}) : null;
  if (up) e.waitUntil(up);
  e.respondWith((async () => {
    if (up) await Promise.race([up, new Promise(done => setTimeout(done, WAIT))]);
    const s = await stored();
    return (s && await s.c.match(page ? './index.html' : url.pathname)) || fetch(e.request);
  })());
});
