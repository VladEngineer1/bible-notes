// Сначала сеть (чтобы приходили обновления), при плохой связи копия с телефона.
const CACHE = 'manna-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('manna-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // ping.txt нужен для сверки времени и никогда не берётся из кэша
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/ping.txt')) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    const net = fetch(e.request).then(res => {
      if (res.ok && !res.redirected && res.type === 'basic') { e.waitUntil(cache.put(key, res.clone())); return res; }
      return cached || res;
    });
    if (!cached) return net;
    const slow = new Promise(r => setTimeout(() => r(cached), 2500));
    return Promise.race([net.catch(() => cached), slow]);
  })());
});
