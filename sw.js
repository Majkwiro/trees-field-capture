/* TREES Field Capture, the service worker.
 *
 * Copyright (c) 2026 Pomerayi Mutete. All rights reserved.
 *
 * Its whole job is to make the form open with no connection. On the first visit
 * it takes a copy of the page. From then on every request is answered from that
 * copy, and the network is consulted quietly, to find out whether a newer
 * version has been issued.
 *
 * Officer entries are NOT here. They are in the browser's own storage against
 * this address, which is the point of installing rather than opening a file: an
 * address does not change, and a downloaded file's does. Changing the version
 * below replaces the copy of the form and leaves every saved entry untouched.
 */
var CACHE = "trees-field-capture-v5.9-417d3dfd";

/* The page is the only file that must be cached: the form carries its own
 * styling and its own script. The rest are nice to have, and a missing one is
 * ignored rather than allowed to break the install. */
var ESSENTIAL = ["./", "./index.html"];
var OPTIONAL = ["./manifest.json", "./icon-192.png", "./icon-512.png",
                "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      var must = Promise.all(ESSENTIAL.map(function (f) { return c.add(f); }));
      OPTIONAL.forEach(function (f) { c.add(f).catch(function () {}); });
      return must;
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  // Remove the copies belonging to older versions, or a telephone would keep
  // opening last season's form for ever.
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      if (hit) {
        // Answer from the copy at once, and quietly look for a newer one so the
        // next opening is up to date. An officer in the field never waits.
        fetch(e.request).then(function (fresh) {
          if (fresh && fresh.ok) {
            caches.open(CACHE).then(function (c) { c.put(e.request, fresh.clone()); });
          }
        }).catch(function () { /* no connection, which is the normal case */ });
        return hit;
      }
      return fetch(e.request).catch(function () {
        return caches.match("./index.html");
      });
    })
  );
});
