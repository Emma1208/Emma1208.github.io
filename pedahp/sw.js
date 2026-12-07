// pedahp Service Worker - PWA Offline Support
const CACHE_NAME = 'pedahp-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];

// Install - cache core assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Activate - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch - network first, fallback to cache
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        // Cache successful responses
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, responseClone));
        }
        return response;
      })
      .catch(() => {
        // Offline fallback
        return caches.match(request)
          .then(cached => cached || caches.match('./index.html'));
      })
  );
});

// Handle install prompt
let deferredPrompt = null;

self.addEventListener('message', event => {
  if (event.data === 'get-install-prompt') {
    event.ports[0].postMessage({ canInstall: !!deferredPrompt });
  }
  if (event.data === 'install-app' && deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
    });
  }
});

// Listen for beforeinstallprompt (only fires on some browsers/contexts)
self.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
});

// Periodic background sync for data (if supported)
self.addEventListener('periodicsync', event => {
  if (event.tag === 'pedahp-sync') {
    event.waitUntil(syncData());
  }
});

async function syncData() {
  // Placeholder for future data synchronization
  console.log('[SW] Periodic sync triggered');
}