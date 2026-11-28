const SHELL_CACHE = 'coffee-fm-shell-v1';
const MEDIA_CACHE = 'coffee-fm-media-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(['/', '/index.html', '/manifest.webmanifest']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== MEDIA_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isMedia(pathname) {
  return (
    pathname.startsWith('/audio/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/sounds/')
  );
}

async function cacheResponse(cacheName, request, response) {
  if (!response || !response.ok || response.status === 206) return response;
  const copy = response.clone();
  const cache = await caches.open(cacheName);
  await cache.put(request, copy);
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const fontHost = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !fontHost) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => cacheResponse(SHELL_CACHE, '/index.html', response))
        .catch(async () => (await caches.match('/index.html')) || (await caches.match('/')))
    );
    return;
  }

  if (sameOrigin && isMedia(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => cacheResponse(MEDIA_CACHE, request, response))
          .catch(() => cached);
      })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => cacheResponse(SHELL_CACHE, request, response))
      .catch(() => caches.match(request))
  );
});

self.addEventListener('message', (event) => {
  const urls = event.data?.type === 'cache-urls' ? event.data.urls : null;
  if (!Array.isArray(urls)) return;
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      const media = await caches.open(MEDIA_CACHE);
      await Promise.all(
        urls.map(async (raw) => {
          try {
            const url = new URL(raw, self.location.origin);
            const allowed =
              url.origin === self.location.origin ||
              url.hostname === 'fonts.googleapis.com' ||
              url.hostname === 'fonts.gstatic.com';
            if (!allowed) return;
            const cache = url.origin === self.location.origin && isMedia(url.pathname) ? media : shell;
            const existing = await cache.match(url.href);
            if (existing) return;
            await cache.add(url.href);
          } catch {
            // Ignore a single asset that cannot be cached
          }
        })
      );
    })()
  );
});
