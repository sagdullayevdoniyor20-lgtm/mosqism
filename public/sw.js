// Mosqism service worker.
// - /_next/static, /icons, logo: cache-first (fayl nomlarida hash bor yoki kam o'zgaradi)
// - sahifalar (navigatsiya): har doim tarmoqdan; tarmoq yo'q bo'lsa — /offline.html
// Sahifalar HTML'i keshlanmaydi: savat, buyurtmalar shaxsiy ma'lumot, eskirgan narx ko'rsatmaslik kerak.
// Ilova ichidagi (soft) navigatsiya va server actionlar uchun Next'ning experimental.useOffline ishlaydi.
const VERSION = "v1";
const STATIC_CACHE = `mosqism-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/logo-mark.svg", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("mosqism-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /^\/logo[\w-]*\.svg$/.test(url.pathname))
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
