const CACHE = "xatpocket-shell-v2";
const BASE = new URL("./", self.location.href);
const ASSETS = [
  "./", "./index.html", "./styles.css", "./app.js", "./parser.js", "./cosmic.svg", "./manifest.json",
  "./icons/apple-touch-icon.png", "./icons/icon-192.png",
  "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/favicon-32.png"
].map(path => new URL(path, BASE).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, {cache:"reload"})))).then(() => self.skipWaiting()));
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
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(req, {cache:"no-cache"});
      if (response && response.ok && response.type === "basic") {
        await cache.put(clean, response.clone());
        return response;
      }
      const cached = await cache.match(clean);
      return cached || response;
    } catch (error) {
      const cached = await cache.match(clean);
      if (cached) return cached;
      throw error;
    }
  })());
});
