const CACHE_NAME = 'sankatsetu-offline-v2';
const OFFLINE_CACHE_PATHS = [
  '/',
  '/api/resources',
  '/api/scenarios',
  '/api/demo-preview',
  '/manifest.webmanifest',
  '/samples/flooded-school-street.jpg',
  '/samples/highway-accident-scene.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_CACHE_PATHS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache private workspace reports or shared incident tokens
  const isCacheableApi =
    url.pathname === '/api/resources' ||
    url.pathname === '/api/scenarios' ||
    url.pathname === '/api/demo-preview';

  if (isCacheableApi || !url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
