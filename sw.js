// Lets the app open without a signal. Always tries the network first, so updates show up right away.
const CACHE = "chw-hours-v1";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      // The github.io address is shared with other sites, so only clean up this app's caches.
      .then(keys => Promise.all(keys.filter(k => k.startsWith("chw-hours-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = () => cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async res => {
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    });
    // On a weak signal, show the saved copy after 4 seconds instead of a blank page.
    const slow = new Promise(r => setTimeout(r, 4000)).then(saved);
    e.waitUntil(fresh.catch(() => {}));
    try {
      return (await Promise.race([fresh, slow])) || (await fresh);
    } catch (err) {
      return (await saved()) || Response.error();
    }
  })());
});
