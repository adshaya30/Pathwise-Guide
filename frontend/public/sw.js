/* PathWise PWA: navigation fallback only. Never persist authenticated responses. */
const CACHE = 'pathwise-pwa-offline-v1';
const CACHE_PREFIX = 'pathwise-pwa-offline-';
const OFFLINE_URL = '/pwa/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(OFFLINE_URL, { cache: 'reload', credentials: 'omit' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Ignore API/data/RSC requests, POSTs, external services and all non-navigation traffic.
  if (request.method !== 'GET' || request.mode !== 'navigate' || url.origin !== self.location.origin ||
      /^\/(?:api|backend-api|_next)(?:\/|$)/i.test(url.pathname)) return;

  event.respondWith((async () => {
    try {
      // Live network response only; never put HTML or account data in Cache Storage.
      return await fetch(request);
    } catch {
      const offline = await (await caches.open(CACHE)).match(OFFLINE_URL);
      return offline || new Response('PathWise is offline. Please reconnect and try again.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  })());
});
