// Same file works in all three repos: the cache name includes each app's own path.
const PREFIX = 'rl:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v2';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(k => k === 'rl-v1' || (k.startsWith(PREFIX) && k !== CACHE))
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Only this app's own files: map tiles and other sites are left alone.
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;

  const network = fetch(req, {cache: 'no-cache'}).then(async res => {
    if (res.ok) {
      const copy = res.clone();
      try { await (await caches.open(CACHE)).put(req, copy); } catch (err) {}
    }
    return res;
  });
  e.waitUntil(network.catch(() => {}));

  e.respondWith((async () => {
    const wait = new Promise(done => setTimeout(done, 4000));
    const first = await Promise.race([network.catch(() => null), wait]);
    if (first && first.ok) return first;
    const saved = await (await caches.open(CACHE)).match(req, {ignoreSearch: true});
    return saved || network;
  })());
});
