const CACHE = "herbal-ph-v2";
const PRECACHE = ["/", "/manifest.webmanifest", "/data/metadata.json", "/data/classifier.json", "/models/mobilenet/model.json", "/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        await c.addAll(PRECACHE);
        try {
          const meta = await fetch("/data/metadata.json").then((r) => r.json());
          const thumbs = meta.map((m) => `/thumbs/${m.thumb}`);
          await c.addAll(thumbs);
        } catch {}
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;

  if (url.pathname.startsWith("/images/") || url.pathname.startsWith("/thumbs/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/models/")) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) =>
          hit ||
          fetch(e.request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(e.request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && (url.pathname === "/" || url.pathname.endsWith(".js") || url.pathname.endsWith(".css") || url.pathname === "/data/metadata.json" || url.pathname === "/data/classifier.json")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
