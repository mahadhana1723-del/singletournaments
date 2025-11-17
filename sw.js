// sw.js  (పేరు: sw.js) -> paste at repo root
const CACHE_NAME = "tourney-cache-v1";
const BASE = "/"; // CHANGE to '/<repo>/' if your site is at https://user.github.io/<repo>/
const OFFLINE_URL = BASE + "offline.html";

const ASSETS = [
  BASE, // root or base path
  BASE + "index.html",
  OFFLINE_URL,
  BASE + "styles.css", // మీరు వేరే css file పేరు వాడితే ఆ పేరు ఇక్కడ చేర్చండి
  BASE + "app.js", // optional: మీ main js
  BASE + "default.png", // మీ default images
  BASE + "default_boy.png",
  // add other static files you want cached
];

self.addEventListener("install", (evt) => {
  evt.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (evt) => {
  evt.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k)))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (evt) => {
  // navigation requests -> try cache then network then offline page
  if (evt.request.mode === "navigate") {
    evt.respondWith(
      caches.match(evt.request).then((resp) => {
        return (
          resp || fetch(evt.request).catch(() => caches.match(OFFLINE_URL))
        );
      })
    );
    return;
  }

  // other requests: cache-first then network then fallback (images -> default)
  evt.respondWith(
    caches.match(evt.request).then((cached) => {
      if (cached) return cached;
      return fetch(evt.request)
        .then((response) => {
          if (
            !response ||
            response.status !== 200 ||
            evt.request.method !== "GET"
          )
            return response;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((c) => c.put(evt.request, copy));
          return response;
        })
        .catch(() => {
          if (evt.request.destination === "image")
            return caches.match(BASE + "default.png");
          return caches.match(OFFLINE_URL);
        });
    })
  );
});
