/**
 * OpenFitnessPal service worker.
 *
 * Strategy (deliberately conservative so updates are never locked out):
 *  - Navigations (the HTML shell): network-first, falling back to the cached
 *    shell when offline. The app is a SPA, so every route serves the shell.
 *  - Hashed build assets (/_expo/static/, /assets/): cache-first — their URLs
 *    change on every build, so they are immutable.
 *  - Other same-origin GETs (manifest, icons): stale-while-revalidate.
 *
 * All data lives in SQLite (OPFS) / localStorage on the device, so caching the
 * app shell is enough for full offline use.
 */
const CACHE = 'ofp-v1';
const SHELL = '/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([SHELL, '/manifest.json']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // SPA navigations → network-first, cache fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(SHELL, copy));
          return res;
        })
        .catch(() => caches.match(SHELL).then((cached) => cached || Response.error())),
    );
    return;
  }

  // Hashed, immutable build output → cache-first.
  const immutable =
    url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/');
  if (immutable) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Everything else same-origin → stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        // Never resolve respondWith with undefined — that throws a TypeError.
        .catch(() => cached || Response.error());
      return cached || refresh;
    }),
  );
});
