// SAPA — Service Worker sederhana
// Fungsinya: cache file inti biar app tetap kebuka meski koneksi lemah,
// dan supaya browser mengenali ini sebagai PWA yang bisa di-install.

const CACHE_NAME = "sapa-cache-v1";
const CORE_ASSETS = [
  "/index.html",
  "/css/style.css",
  "/js/app.js",
  "/manifest.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  // Network-first untuk API call (biar data AI selalu real-time, bukan cache basi)
  if (event.request.url.includes("api.anthropic.com")) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
