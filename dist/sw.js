'use strict';
/* Сторінка завжди береться з мережі в обхід HTTP-кешу (інакше Safari до 10 хвилин після оновлення
   сайту показує стару версію, зокрема без кнопки Google-входу). Кеш — лише для роботи без інтернету. */
const prefix = 'espanol-tests-' + self.registration.scope + ':';
const cacheName = prefix + 'c01df91b0e88aca3';
const shell = ['./', './site.webmanifest', './icon.svg', './icon-180.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName)
    .then(cache => cache.addAll(shell.map(url => new Request(url, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return;
  const page = request.mode === 'navigate';
  const fresh = page ? fetch(request.url, {cache: 'no-cache', credentials: 'same-origin'}) : fetch(request);
  event.respondWith(fresh.then(response => {
    if (page && response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(cacheName).then(cache => cache.put('./', copy)).catch(() => {}));
    }
    return response;
  }).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(request, {ignoreSearch: page}) || (page && await cache.match('./')) || Response.error();
  }));
});
