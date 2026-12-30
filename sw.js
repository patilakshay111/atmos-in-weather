/* Atmos service worker — offline app shell + last-seen weather fallback.
   Bump CACHE_VERSION on every release that changes static assets. */
const CACHE_VERSION = 'atmos-v1.8.14';
const PRECACHE = [
  './',
  'index.html',
  'js/app.js',
  'js/api.js',
  'js/icons.js',
  'js/i18n.js',
  'js/moon.js',
  'js/sky.js',
  'js/utils.js',
  'js/weather-codes.js',
  'assets/site.webmanifest',
  'assets/icons/favicon.svg',
  'assets/icons/favicon.ico',
  'assets/icons/favicon-16.png',
  'assets/icons/favicon-32.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Weather APIs: network first, fall back to the last cached response.
  if (url.hostname.endsWith('open-meteo.com')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Own API (auth/session/push): always network, never cached — a cached
  // pre-login 401 here would hide the signed-in state.
  if (url.pathname.startsWith('/api/')) return;

  // Navigations: network first, cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('index.html')));
    return;
  }

  // Same-origin statics: cache first, refresh in background.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetched = fetch(request)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
  }
});
