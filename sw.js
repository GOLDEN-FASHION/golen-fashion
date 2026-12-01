const CACHE_NAME = "golden-fashion-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/app-icon.svg",
  "./assets/app-icon-192.png",
  "./assets/app-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(cacheName => cacheName.startsWith("golden-fashion-") && cacheName !== CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (!response.ok) {
            return response;
          }
          return caches.open(CACHE_NAME)
            .then(cache => cache.put(request, response.clone()))
            .catch(error => console.error("Could not cache the latest page:", error))
            .then(() => response);
        })
        .catch(() => caches.match(new URL("./index.html", self.registration.scope)))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then(response => {
        if (!response.ok) {
          return response;
        }
        return caches.open(CACHE_NAME)
          .then(cache => cache.put(request, response.clone()))
          .catch(error => console.error("Could not cache the requested resource:", error))
          .then(() => response);
      });
    })
  );
});
