// The build supplies the exact public URLs and integrity hashes for this release.
const scope = self.registration.scope;
const prefix = 'reading-stack:' + scope + ':';
const cacheName = prefix + version;
const urls = new Set(Object.keys(assets).map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  const requests = Object.entries(assets).map(([path, integrity]) =>
    new Request(new URL(path, scope), {
      integrity, cache: 'reload', credentials: 'omit', mode: 'same-origin', redirect: 'error'
    }));
  // addAll commits the batch only if every download succeeds.
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});

// Let the browser wait until all windows using the previous release close.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name))
  )));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || request.headers.has('Range')) return;
  const url = request.url === scope + 'index.html' ? scope : request.url;
  if (!urls.has(url)) return;
  event.respondWith(caches.open(cacheName).then(cache => cache.match(url))
    .then(response => response || fetch(request)));
});
