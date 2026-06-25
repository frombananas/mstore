var CACHE = 'mstore-v1';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll([
      '/',
      '/app',
      '/category',
      '/settings',
      'style.css',
      'config.js',
      'app.js',
      'manifest.json',
      'icons/icon-192.png',
      'icons/icon-512.png'
    ]);
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
});

self.addEventListener('fetch', function (e) {
  e.respondWith(
    fetch(e.request).catch(function () { return caches.match(e.request); })
  );
});
