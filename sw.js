/* Offline cache for App Name TBD.
   The app shell is cached on install, so the bundled deals still open
   without a network. The live feed is always requested fresh. */

var CACHE = "appname-tbd-v6";
var SHELL = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "data/seed.js",
  "manifest.webmanifest",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/products/coat.jpg",
  "assets/products/shirts.jpg",
  "assets/products/sneakers.jpg",
  "assets/products/sportswear.jpg",
  "assets/products/accessories.jpg",
  "assets/products/kids.jpg",
  "assets/products/jeans.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key !== CACHE;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);

  /* Never cache the live feed or anything from another origin. */
  if (url.origin !== location.origin || /deals\.json$/.test(url.pathname)) return;

  /* Network first, so a new app version arrives at once.
     The cache only answers when the phone is offline. */
  event.respondWith(
    fetch(request)
      .then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(request);
      })
  );
});
