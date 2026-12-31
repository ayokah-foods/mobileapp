self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request).catch(() => {
      if (event.request.mode === "navigate") {
        return caches.match(event.request).then(
          (cached) =>
            cached ||
            new Response("Offline. Check your connection and try again.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            }),
        );
      }
      return new Response(
        JSON.stringify({ detail: "Network unavailable. Please try again." }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        },
      );
    }),
  );
});
