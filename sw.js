// POS Lite service worker.
//
// Its only job is to keep the app shell available offline. It caches the
// app's own files and never sees business data: products, sales and settings
// live in localStorage, which service workers cannot read.
//
// Strategy: stale-while-revalidate. Pages open instantly from the cache (a
// cashier never waits on a slow connection) and a fresh copy is fetched in the
// background for the next visit. Bump CACHE_VERSION when the precache list
// changes so old caches are cleaned up.

var CACHE_VERSION = "poslite-v2.0.2"

var PRECACHE = [
  "./",
  "./index.html",
  "./sales.html",
  "./product.html",
  "./config.html",
  "./receipt.html",
  "./manifest.webmanifest",
  "./css/pos.css",
  "./js/localstoragedb.min.js",
  "./js/database.js",
  "./js/alerts.js",
  "./js/csv.js",
  "./js/backup.js",
  "./js/format.js",
  "./js/report.js",
  "./js/app.js",
  "./assets/beep.mp3",
  "./assets/error.mp3",
  "./assets/logo.png",
  "./assets/icons/favicon-48.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./vendor/bootstrap-5.3.8/bootstrap.min.css",
  "./vendor/fontawesome-6.1.1/css/all.min.css",
  "./vendor/fontawesome-6.1.1/webfonts/fa-solid-900.woff2",
  "./vendor/fontawesome-6.1.1/webfonts/fa-regular-400.woff2",
  "./vendor/fontawesome-6.1.1/webfonts/fa-brands-400.woff2",
  "./vendor/fontawesome-6.1.1/webfonts/fa-v4compatibility.woff2",
  "./vendor/html5-qrcode-2.3.8/html5-qrcode.min.js"
]

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      // cache: "reload" skips the browser's HTTP cache, so an update never
      // precaches a stale copy of a file that just changed on the server.
      return cache.addAll(PRECACHE.map(function (url) {
        return new Request(url, { cache: "reload" })
      }))
    }).then(function () {
      return self.skipWaiting()
    })
  )
})

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf("poslite-") === 0 && key !== CACHE_VERSION
      }).map(function (key) {
        return caches.delete(key)
      }))
    }).then(function () {
      return self.clients.claim()
    })
  )
})

self.addEventListener("fetch", function (event) {
  var request = event.request
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return
  }

  event.respondWith(
    caches.open(CACHE_VERSION).then(function (cache) {
      // receipt.html?ref=... and index.html?edit=... share one cached page.
      return cache.match(request, { ignoreSearch: true }).then(function (cached) {
        // Revalidate with the server (ETag/Last-Modified) instead of trusting
        // the HTTP cache, so the next visit gets the latest version.
        var network = fetch(new Request(request.url, { cache: "no-cache" })).then(function (response) {
          if (response && response.ok && response.type === "basic") {
            var url = new URL(request.url)
            cache.put(url.origin + url.pathname, response.clone())
          }
          return response
        }).catch(function () {
          return cached || Response.error()
        })
        if (cached) {
          event.waitUntil(network)
          return cached
        }
        return network
      })
    })
  )
})
