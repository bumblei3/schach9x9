// Install event: precache the app shell.
//
// The list has to match what the build actually ships. `BUILD_PRECACHE` is
// empty here and gets filled by a small Vite plugin (see vite.config.ts) that
// reads the emitted `dist/index.html` and rewrites this file in `dist/` — so
// the hashed `assets/*` entries can never go stale. The stable files in
// `SHELL_PRECACHE` live in `public/` and keep their names across builds.
const SHELL_PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './opening-book.json',
  './opening-book-8x8.json',
];
const BUILD_PRECACHE = [];

const CACHE_PREFIX = 'schach9x9-';
const CACHE_NAME = `${CACHE_PREFIX}v9`;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      // One entry per `add()`: `addAll` rejects as a whole, so a single missing
      // file used to leave the cache completely empty (that is what happened
      // with the old `/style.css` entry — the file is bundled into
      // `assets/main-*.css` and never shipped under that name).
      const failures = [];
      for (const url of [...SHELL_PRECACHE, ...BUILD_PRECACHE]) {
        try {
          await cache.add(url);
        } catch (err) {
          failures.push(url);
          console.warn('[SW] precache fehlgeschlagen:', url, err);
        }
      }
      if (failures.length > 0) {
        console.warn('[SW] precache unvollstaendig, fehlen:', failures.join(', '));
      }
    })
  );
  self.skipWaiting();
});

// Fetch event: Network-First strategy
self.addEventListener('fetch', event => {
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(async response => {
        // Ein Deploy löscht die gehashten Dateien des vorigen Builds. Ein noch
        // offener Tab braucht sie aber weiter: dann die Kopie aus dem Cache.
        if (response && response.status === 404 && event.request.url.includes('/assets/')) {
          return (await caches.match(event.request)) || response;
        }

        // Check if we received a valid response
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        // Clone the response
        const responseToCache = response.clone();

        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });

        return response;
      })
      .catch(() => {
        // If network fails, try to serve from cache
        return caches.match(event.request).then(response => {
          if (response) {
            return response;
          }
          // Fallback for missing resources
          return new Response('Network error and not in cache', {
            status: 408,
            headers: { 'Content-Type': 'text/plain' },
          });
        });
      })
  );
});

// Activate event: Clean up our own old caches. CacheStorage is per origin and
// bumblei3.github.io also hosts Trischach, Mage Knight and base3, so foreign
// caches must be left alone.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
