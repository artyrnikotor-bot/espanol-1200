'use strict';
const prefix = 'espanol-tests-' + self.registration.scope + ':';
const cacheName = prefix + '%CACHE_VERSION%';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(['./', './index.html', './site.webmanifest', './icon.svg', './icon-180.png'])));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(request) || (request.mode === 'navigate' && await cache.match('./')) || Response.error();
  }));
});
