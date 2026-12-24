const version = 'c16f53451df54e49';
const assets = {
  "./": "sha256-N0xEwgD/0ImqdWC3t07Hj5HXds1bYmJJYx74JNzFm2A=",
  "./style.css?v=c16f53451df54e49": "sha256-5SX1CSjGtCNHIt6mq7nh7YuJHPPo/TkZc3bCd0oSKtM=",
  "./main.mjs?v=c16f53451df54e49": "sha256-p3I0bw2+VcuSvtShdRNPCyR7PWEp8mSNPyOkO0Oxsz4=",
  "./account.mjs?v=c16f53451df54e49": "sha256-eVm0O4JLf2ySGeJVNYVWZAvkRc5je6qNP/jg7tuRa7M=",
  "./offline.mjs?v=c16f53451df54e49": "sha256-voAdQFSMbUMDgKJf1UovBt6cinvG9wk9GB2RyvNNHZo=",
  "./reading.mjs?v=c16f53451df54e49": "sha256-52PqAf0yzfYVy6n16cZLlaW5jdbps2ah3jRH6brj8z8=",
  "./catalog.mjs?v=c16f53451df54e49": "sha256-kX9sX2c9xIx4Xzl+zlHbDOmrOnQXU2tt7AfvW1dFO0M=",
  "./goodreads.mjs?v=c16f53451df54e49": "sha256-EfyXK21NFlTxMHMchzVBdsGwxb8zRxr8WM1GxsEFFQ4=",
  "./stack.mjs?v=c16f53451df54e49": "sha256-qzK6u4zRelrV5UHRZl1rBDDSHBszq6xehaE3hJ/XtGM=",
  "./scene.mjs?v=c16f53451df54e49": "sha256-0Va0IwLZrZvFDh1VWF9c/S+qUzhqjuK9vAG1S9Zjjs0=",
  "./objects.mjs?v=c16f53451df54e49": "sha256-zkjSaErrKZtt7ITpUdT0GeX2bTlSIEZM7rofhiUJSFc=",
  "./book.mjs?v=c16f53451df54e49": "sha256-FBfM9AfDupz8/aGTiNZnyZT+lrjYW5mfjRp/DNoBmkM=",
  "./manifest.webmanifest?v=c16f53451df54e49": "sha256-YLdWSCb67mda2uwnvsKs3sgdPOj5zXtz7PaKm8hXpzs=",
  "./apple-touch-icon.png": "sha256-d2JucpVcXjBT6H694xkRlVPW7pCz1yTm1pBZG+yMx2M=",
  "./icon-192.png?v=c16f53451df54e49": "sha256-1gf24+EQ0KX+tNio+ydREYFf5ucoAa5T7uGymZg8Pho=",
  "./icon-512.png?v=c16f53451df54e49": "sha256-HbC2sNpGYKvsK4559mPG68LaM3+fJXQ2dIsKYKt+06c=",
  "./model-mug.webp?v=c16f53451df54e49": "sha256-JN6WXWD7Mv2770qvdod+Zeuzr4mogOIdhp2SaUt0C9U=",
  "./model-duck.webp?v=c16f53451df54e49": "sha256-jrc4WN50Y3U3xGUR7a5FTd1i1bwyEhUbN7ZEF2NBcJQ=",
  "./model-gnome.webp?v=c16f53451df54e49": "sha256-m8XbcwlJIRaV/oRKlPBMFUtbPCv38x1j0RvXnMuQWLc=",
  "./model-cat.webp?v=c16f53451df54e49": "sha256-+pb0eRnklD/rBjy0hgqXJ9+4/VVRSiUod3DR0Zy8tMs=",
  "./model-penguin.webp?v=c16f53451df54e49": "sha256-5RD2KDfTcTFb+DJbMs8mUUGONAOnYU4PM3TrgPYOU54=",
  "./model-bat.webp?v=c16f53451df54e49": "sha256-Av7SFjGTmFyw7RO43l01LAFZhP/V4W5m4KDCmAw20iM=",
  "./model-flamingo.webp?v=c16f53451df54e49": "sha256-liSdyAZi7Sm+50mDilpSZZEy2MLwGFURxlhLbsJmiVo=",
  "./model-reader.webp?v=c16f53451df54e49": "sha256-56zfaFO//zds+gFCkp6tP4iJxre3kI7HKMC9Xrq18Tk=",
  "./model-ladder.webp?v=c16f53451df54e49": "sha256-LsnyTyPkcQmgBb5QgI5w0Unel+kJFU47GXZdMTUB+s8=",
  "./model-ostrich.webp?v=c16f53451df54e49": "sha256-tJEH9mSwh4E9wtRgs9WM/u3uHcpvGUp7HDizP05IzT4=",
  "./model-surfboard.webp?v=c16f53451df54e49": "sha256-UMOjbXiA5XBr6lrPSPa1MlXQZy09qHfVK8myQYiPwDI=",
  "./model-lamp.webp?v=c16f53451df54e49": "sha256-3vHGkgD4hqtM+ouQ0F/YdhBAjujgTN2B2R1hMIvPZDA=",
  "./model-giraffe.webp?v=c16f53451df54e49": "sha256-1p6tA8ho4TBHXK+5BJQMjAmoQzwztUbXsoZpFpn6FJo=",
  "./model-cypress.webp?v=c16f53451df54e49": "sha256-SWZQ4ss2ycKK89YJq4HiWFuHF0iSUQe2Ouypgf85mrc=",
  "./inter.woff2?v=c16f53451df54e49": "sha256-dgc1Txx8Ov+qg9XvvHCzVSjV9KnSl29VN8IaX/ycqpA=",
  "./plex.woff2?v=c16f53451df54e49": "sha256-bmGDRDNcxDb/0l3rpPTLWmDKbDpIMuZ/I2ykOSL3Tuo="
};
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
