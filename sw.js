const CACHE = "xatpocket-shell-v1";
const BASE = new URL("./", self.location.href);
const ASSETS = [
  "./", "./index.html", "./styles.css", "./app.js", "./manifest.json",
  "./icons/apple-touch-icon.png", "./icons/icon-192.png",
  "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/favicon-32.png"
].map(path => new URL(path, BASE).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("xatpocket-shell-") && key !== CACHE).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE.pathname)) return;
  const clean = url.origin + url.pathname;
  if (!ASSETS.includes(clean)) return;
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(clean);
      const network = fetch(req).then(response => {
        if (response && response.ok && response.type === "basic") cache.put(clean, response.clone());
        return response;
      });
      if (cached) {
        event.waitUntil(network.catch(() => {}));
        return cached;
      }
      try { return await network; }
      catch (error) {
        if (req.mode === "navigate") {
          const fallback = await cache.match(BASE.href);
          if (fallback) return fallback;
        }
        throw error;
      }
    })
  );
});
