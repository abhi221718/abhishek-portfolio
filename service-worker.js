const CACHE_NAME = "abhishek-portfolio-v39";
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css?v=profile-sides-glow-1",
  "./snake-cursor.css?v=3",
  "./dog-runner.css?v=6",
  "./dog-runner.js?v=7",
  "./dog-runner.svg",
  "./snake-cursor.js?v=12",
  "./script.js?v=10",
  "./assets/abhishek-sharma.png",
  "./assets/pg-life/1d4f0757fdb86d5f.jpg",
  "./assets/pg-life/eace7b9114fd6046.jpg",
  "./assets/pg-life/46ebbb537aa9fb0a.jpg",
  "./projects/clock.html",
  "./projects/clock.css",
  "./projects/clock.js",
  "./projects/pg-life.html",
  "./projects/pg-life.css",
  "./projects/pg-life.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(APP_FILES.map((file) => new URL(file, self.registration.scope)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("abhishek-portfolio-") && key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const networkFirst = request.mode === "navigate" || request.destination === "script" || request.destination === "style";

    if (networkFirst) {
      try {
        const response = await fetch(new Request(request, { cache: "reload" }));
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) return cachedResponse;
        if (request.mode === "navigate") {
          const cachedHome = await cache.match(new URL("./index.html", self.registration.scope));
          if (cachedHome) return cachedHome;
        }
        throw error;
      }
    }

    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});
