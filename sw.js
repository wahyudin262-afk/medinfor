/* Service worker Jelajah Biner — membuat aplikasi bisa dipasang & tetap terbuka saat sinyal buruk.
   Strategi: jaringan dulu untuk berkas aplikasi (agar pembaruan guru langsung sampai),
   cache sebagai cadangan. Pustaka CDN memakai stale-while-revalidate.
   Data Firestore TIDAK pernah di-cache di sini. */
const VERSION = "jb-v1";
const SHELL = ["./", "./index.html", "./style.css", "./script.js", "./manifest.webmanifest",
  "./assets/images/icon-192.png", "./assets/images/logo-app.png", "./assets/images/logo-sekolah.png"];
const CDN = ["cdn.tailwindcss.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match("./index.html") : Response.error())))
    );
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
