// SKYOPS service worker — network-first for app shell (same fix as LEDGERAPP)
const CACHE = "skyops-v34";
const ASSETS = ["./", "./index.html", "./books.html", "./books-fonts.js", "./manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith("skyops-v") && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Never cache Supabase API calls
  if (url.hostname.endsWith("supabase.co")) return;
  if (e.request.method !== "GET") return;
  // Network-first so updates always show; saved copy when offline.
  // v30: an error page from the server is never saved, and the saved copy is shown instead of it.
  e.respondWith(
    fetch(e.request).then(res => {
      if (url.origin !== location.origin) return res;
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
        return res;
      }
      return caches.match(e.request).then(saved => saved || res);
    }).catch(() => caches.match(e.request).then(saved => saved || Response.error()))
  );
});
