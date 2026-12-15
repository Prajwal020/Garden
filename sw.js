// Opt-in offline snapshots. Always try the live deployment first. Never
// write visited URLs, share data or exported files to the snapshot.
const scope = self.registration.scope;
const cacheName = 'garden-offline-' + scope;
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  event.respondWith(fetch(req).catch(async error => {
    const url = new URL(req.url);
    url.search = url.hash = '';
    const cache = await caches.open(cacheName);
    const saved = await cache.match(url.href === scope ? scope + 'index.html' : url.href);
    if (!saved) throw error;
    return saved;
  }));
});
