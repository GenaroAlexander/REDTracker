// Offline support. The build fills in the two placeholders (see vite.config.ts).
const CACHE = 'flex-tracker-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // 'reload' skips the HTTP cache, so a new version never precaches stale files.
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('flex-tracker-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Cache first, so the app opens instantly on bad venue wifi. Updates apply on the next launch.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // Every page load is the same app, whatever its query string (?split=1).
  const key = request.mode === 'navigate' ? './index.html' : request;
  event.respondWith(
    caches
      .open(CACHE)
      // ignoreVary: servers send Vary headers that would otherwise make the module
      // script and stylesheet miss their own cached copies when offline.
      .then((cache) => cache.match(key, { ignoreVary: true }))
      .then((hit) => hit ?? fetch(request)),
  );
});
