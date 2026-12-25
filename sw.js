/* PixelPalette Service Worker – offline app shell caching */
"use strict";

const VERSION = "v10";
const CACHE_NAME = `pixelpalette-${VERSION}`;

const PRECACHE_URLS = [
  ".",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "css/fonts.css",
  "js/main.js",
  "js/vendor/lucide.min.js",
  "Assets/fonts/dm-mono-400.woff2",
  "Assets/fonts/dm-mono-500.woff2",
  "Assets/fonts/inter-400.woff2",
  "Assets/fonts/inter-500.woff2",
  "Assets/fonts/inter-600.woff2",
  "Assets/fonts/space-grotesk-600.woff2",
  "Assets/fonts/space-grotesk-700.woff2",
  "Assets/Favicon/favicon.ico",
  "Assets/Favicon/favicon.svg",
  "Assets/Favicon/favicon-96x96.png",
  "Assets/Favicon/apple-touch-icon.png",
  "Assets/Favicon/web-app-manifest-192x192.png",
  "Assets/Favicon/web-app-manifest-512x512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: network first so updates arrive, fall back to the cached shell offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("index.html", copy));
          return response;
        })
        .catch(() => caches.match("index.html").then((cached) => cached || caches.match(".")))
    );
    return;
  }

  // Static assets: cache first, then network (and cache the result for next time).
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});