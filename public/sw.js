const SW_VERSION = "easel-v3-admin-auth";
const STATIC_CACHE = `static-${SW_VERSION}`;
const DYNAMIC_CACHE = `dynamic-${SW_VERSION}`;
const PREFETCH_CACHE = `prefetch-${SW_VERSION}`;

const PRECACHE_ASSETS = ["/", "/index.html"];

const isApiRequest = (url) =>
  url.includes("/rest/v1/") ||
  url.includes("/auth/v1/") ||
  url.includes("/functions/v1/") ||
  url.includes("api.easelmode.com/v1/");

const isImmutableAsset = (pathname) =>
  /\.(js|css|woff2?|png|jpe?g|gif|svg|webp|ico)$/.test(pathname);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key !== STATIC_CACHE &&
              key !== DYNAMIC_CACHE &&
              key !== PREFETCH_CACHE
          )
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Background prefetch via postMessage from the app
self.addEventListener("message", (event) => {
  if (
    event.data?.type === "PREFETCH_ASSETS" &&
    Array.isArray(event.data.urls)
  ) {
    event.waitUntil(
      caches.open(PREFETCH_CACHE).then((cache) =>
        Promise.all(
          event.data.urls.map(async (url) => {
            try {
              const existing = await cache.match(url);
              if (existing) return;
              const response = await fetch(url);
              if (response.status === 200) {
                await cache.put(url, response.clone());
              }
            } catch {
              // Silently ignore failed background prefetches
            }
          })
        )
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only cache HTTP/HTTPS requests (skip chrome-extension, data:, etc.)
  if (!request.url.startsWith("http")) return;

  if (request.method !== "GET") return;
  if (isApiRequest(request.url)) return;

  const url = new URL(request.url);

  // Immutable hashed assets: cache-first (hashed URLs never change)
  if (isImmutableAsset(url.pathname)) {
    event.respondWith(
      caches.open(PREFETCH_CACHE).then((prefetchCache) =>
        prefetchCache.match(request).then((cached) => {
          if (cached) return cached;

          return caches
            .open(DYNAMIC_CACHE)
            .then((dynamicCache) =>
              dynamicCache.match(request).then((dynCached) => {
                if (dynCached) return dynCached;

                return fetch(request).then((response) => {
                  if (response.status === 200) {
                    dynamicCache.put(request, response.clone());
                  }
                  return response;
                });
              })
            );
        })
      )
    );
    return;
  }

  // HTML + navigation: network-first, fallback to offline shell
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.status === 200) {
          const clone = response.clone();
          caches
            .open(DYNAMIC_CACHE)
            .then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;

          if (request.mode === "navigate") {
            return caches.match("/index.html");
          }

          return new Response("Offline", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          });
        })
      )
  );
});
