/* Офлайн-кэш справочника. При изменении файлов увеличить номер CACHE. */
var CACHE = "lift-v35";
var ASSETS = [
  "./",
  "index.html",
  "app.css",
  "app.js",
  "panels/5500-display.png",
  "panels/5500-panel.png",
  "panels/hydro-display.png",
  "panels/hydro-panel.png",
  "data.js",
  "catalog.js",
  "details.js",
  "equipment.js",
  "docs/ref-06f297a783f2.pdf",
  "docs/ref-0aeb94fd8e21.pdf",
  "docs/ref-0d8b21d2379d.pdf",
  "docs/ref-18ddcda1ca15.pdf",
  "docs/ref-1b901f7dad9c.pdf",
  "docs/ref-1c2477caab68.pdf",
  "docs/ref-1e84b2d1cdca.pdf",
  "docs/ref-26c9d7890428.pdf",
  "docs/ref-2c7f485c6935.pdf",
  "docs/ref-3264c17d0902.pdf",
  "docs/ref-35554433e596.pdf",
  "docs/ref-356f403423c6.pdf",
  "docs/ref-360fe2cd7f86.pdf",
  "docs/ref-414bf3cf951d.pdf",
  "docs/ref-466b72381a94.pdf",
  "docs/ref-468b136564a5.pdf",
  "docs/ref-47b4c499ce4a.pdf",
  "docs/ref-48f9c9f9111d.pdf",
  "docs/ref-4fe3ac8b7ab1.pdf",
  "docs/ref-59d840779fc7.pdf",
  "docs/ref-5ad79cd8ee0d.pdf",
  "docs/ref-5e3f03d3f8b5.pdf",
  "docs/ref-5e946606900a.pdf",
  "docs/ref-60da0c6e6ee3.pdf",
  "docs/ref-65194a28d873.pdf",
  "docs/ref-6a836a3fbcbf.pdf",
  "docs/ref-717a8586aeba.pdf",
  "docs/ref-74813ab2ed33.pdf",
  "docs/ref-7bf1606136cc.pdf",
  "docs/ref-8995c6633599.pdf",
  "docs/ref-89c0f598a5b5.pdf",
  "docs/ref-8dac83b4ac86.pdf",
  "docs/ref-98492ce9f8ff.pdf",
  "docs/ref-9bcd0b6f6189.pdf",
  "docs/ref-a4e5c66c6007.pdf",
  "docs/ref-abf363a33689.pdf",
  "docs/ref-bedec91bde07.pdf",
  "docs/ref-ccc8be1ba426.pdf",
  "docs/ref-cfc7a856f266.pdf",
  "docs/ref-d47e943ac4e7.pdf",
  "docs/ref-d5b48083a296.pdf",
  "docs/ref-dbe42d9d923c.pdf",
  "docs/ref-dfc33d8b2679.pdf",
  "docs/ref-f042d8a08771.pdf",
  "docs/ref-f24688b737e9.pdf",
  "docs/ref-f4c028975b99.pdf",
  "docs/ref-f8b9f3576618.pdf",
  "reader.html",
  "vendor/pdfjs/pdf.min.mjs",
  "vendor/pdfjs/pdf.worker.min.mjs",
  "docs/abb-acsm1-0.pdf",
  "docs/blain-ev-kv-spare-parts_ru.pdf",
  "docs/blain-ev_adjust_ru.pdf",
  "docs/blain-ev_ru.pdf",
  "docs/blain-ev_trouble-ru.pdf",
  "docs/blain-kv_adjust_ru.pdf",
  "docs/blain-kv_ru.pdf",
  "docs/nku-mppl-0.pdf",
  "docs/nku-mppl-1.pdf",
  "docs/schindler3300-1.pdf",
  "docs/shk6000-0.pdf",
  "docs/shk6000-1.pdf",
  "docs/shulm-0.pdf",
  "docs/shulm-1.pdf",
  "docs/uel-0.pdf",
  "docs/uel-1.pdf",
  "docs/uel-2.pdf",
  "docs/ukl-0.pdf",
  "docs/ul-0.pdf",
  "docs/ul-1.pdf",

  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS.map(function (path) { return new Request(path, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    var old = (await caches.keys()).filter(function (key) {
      return /^lift-v\d+$/.test(key) && key !== CACHE;
    });
    await Promise.all(old.map(function (key) { return caches.delete(key); }));
    await self.clients.claim();
    if (old.length) {
      var pages = await self.clients.matchAll({ type: "window" });
      await Promise.all(pages.filter(function (page) {
        return page.url.startsWith(self.registration.scope);
      }).map(function (page) { return page.navigate(page.url).catch(function () {}); }));
    }
  })());
});

/* Сначала из кэша (мгновенно и без сети), в фоне обновляем кэш с сервера. */
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  var key = req.mode === "navigate" && new URL(req.url).pathname === new URL(self.registration.scope).pathname ? "index.html" : req;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key, { ignoreSearch: true }).then(function (cached) {
      var net = fetch(req, { cache: "no-cache" }).then(function (res) {
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      }).catch(function () { return cached; });
      if (cached) { e.waitUntil(net.catch(function () {})); return cached; }
      return net;
    });
  }));
});
