const CACHE_NAME = "school-bill-generator-v67";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/base.css",
  "./css/bill-layout.css",
  "./css/components.css",
  "./js/app.js",
  "./js/zoom-mobile.js",
  "./js/zoom-desktop.js",
  "./js/pwa.js",
  "./assets/icons/icon-192.webp",
  "./assets/icons/icon-512.webp",
  "./assets/fonts/DemandSans-Regular.ttf",
  "./assets/fonts/DemandSans-Bold.ttf",
  "./assets/fonts/DemandHeading.ttf"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);

    // Pre-cache QRCode.js for UPI bill rendering after the first online install.
    try {
      const qrUrl = "https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js";
      const qrResponse = await fetch(qrUrl, { mode: "cors", credentials: "omit", cache: "no-cache" });
      if (qrResponse.ok && qrResponse.type !== "opaque") {
        await cache.put(new Request(qrUrl, { mode: "cors" }), qrResponse.clone());
      }
    } catch (error) {
      // UPI QR generation will report unavailable if the library was not cached.
    }

    // Pre-cache jsQR so QR image decoding remains available offline after install.
    try {
      const jsQrUrl = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
      const jsQrResponse = await fetch(jsQrUrl, { mode: "cors", credentials: "omit", cache: "no-cache" });
      if (jsQrResponse.ok && jsQrResponse.type !== "opaque") {
        await cache.put(new Request(jsQrUrl, { mode: "cors" }), jsQrResponse.clone());
      }
    } catch (error) {
      // Image decoding reports unavailable if the library could not be cached.
    }

    // Pre-cache SheetJS while the updated app is installed online. This makes
    // the first Excel import work offline after the service worker update.
    // Failure to reach the CDN must not prevent the app shell from installing.
    try {
      const xlsxUrl = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
      const xlsxResponse = await fetch(xlsxUrl, { mode: "cors", credentials: "omit", cache: "no-cache" });
      if (xlsxResponse.ok && xlsxResponse.type !== "opaque") {
        await cache.put(new Request(xlsxUrl, { mode: "cors" }), xlsxResponse.clone());
      }
    } catch (error) {
      // Excel will show a clear offline-not-cached message; CSV/manual entry still work.
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Keep the app shell available offline and prefer fresh same-origin files.
  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith((async () => {
        try {
          const fresh = await fetch(request);
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", fresh.clone());
          return fresh;
        } catch (_) {
          return (await caches.match("./index.html")) || (await caches.match("./"));
        }
      })());
      return;
    }

    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        return new Response("Offline: this resource is not available in the app cache.", {
          status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  // Serve cached QRCode.js offline after a successful online fetch.
  if (url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("/qrcodejs@1.0.0/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cacheKey = new Request(request.url, { mode: "cors" });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type !== "opaque") {
          await cache.put(cacheKey, response.clone());
        }
        return response;
      } catch (_) {
        return (await cache.match(cacheKey)) || new Response("", { status: 503 });
      }
    })());
    return;
  }

  // Serve cached jsQR offline after a successful online fetch.
  if (url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("/jsqr@1.4.0/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cacheKey = new Request(request.url, { mode: "cors" });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type !== "opaque") {
          await cache.put(cacheKey, response.clone());
        }
        return response;
      } catch (_) {
        return (await cache.match(cacheKey)) || new Response("", { status: 503 });
      }
    })());
    return;
  }

  // Cache the SheetJS library after its first successful online load so
  // Excel import can also work offline on later visits.
  if (url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("/xlsx@0.18.5/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cacheKey = new Request(request.url, { mode: "cors" });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type !== "opaque") {
          await cache.put(cacheKey, response.clone());
        }
        return response;
      } catch (_) {
        return (await cache.match(cacheKey)) || new Response("", { status: 503 });
      }
    })());
  }
});
