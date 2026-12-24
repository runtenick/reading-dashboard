const version = '15e4ff9f3724b5cb';
const assets = {
  "./": "sha256-VzIFax4UF7Io1gcyayZxkkjB1ilNkjzaXX0jVRs1dvI=",
  "./style.css?v=15e4ff9f3724b5cb": "sha256-6f+t70DLorxfKaOTWEsm65AjWS0S7PEpp5eMicLVz0Y=",
  "./main.mjs?v=15e4ff9f3724b5cb": "sha256-hKvUKkep2gkg9qCUvv5s+mFWjQ7HdUgVJ8adHHPCHDM=",
  "./account.mjs?v=15e4ff9f3724b5cb": "sha256-eVm0O4JLf2ySGeJVNYVWZAvkRc5je6qNP/jg7tuRa7M=",
  "./offline.mjs?v=15e4ff9f3724b5cb": "sha256-voAdQFSMbUMDgKJf1UovBt6cinvG9wk9GB2RyvNNHZo=",
  "./reading.mjs?v=15e4ff9f3724b5cb": "sha256-kIVQqdh5uNY1gyOuOTvV3G9nYEvpBTNQyZLh90yIrvo=",
  "./catalog.mjs?v=15e4ff9f3724b5cb": "sha256-kX9sX2c9xIx4Xzl+zlHbDOmrOnQXU2tt7AfvW1dFO0M=",
  "./goodreads.mjs?v=15e4ff9f3724b5cb": "sha256-eYsl6m2VkwKwqj7GDumwAIYkNYiBfR7koIFBa57RFjQ=",
  "./stack.mjs?v=15e4ff9f3724b5cb": "sha256-lxGTbRXcYShDP5vdtVBXo2YXCyNOdDx37j94c5HBeiA=",
  "./scene.mjs?v=15e4ff9f3724b5cb": "sha256-eAp+945i39BeG8RV8Iuu1A5+zhBI9O5RGENYl3DaCb8=",
  "./objects.mjs?v=15e4ff9f3724b5cb": "sha256-zkjSaErrKZtt7ITpUdT0GeX2bTlSIEZM7rofhiUJSFc=",
  "./book.mjs?v=15e4ff9f3724b5cb": "sha256-FBfM9AfDupz8/aGTiNZnyZT+lrjYW5mfjRp/DNoBmkM=",
  "./manifest.webmanifest?v=15e4ff9f3724b5cb": "sha256-vCG9T74RRu/8bQ3L0MCCH3g56lFmhld6Z1YGYp0D7ws=",
  "./apple-touch-icon.png": "sha256-d2JucpVcXjBT6H694xkRlVPW7pCz1yTm1pBZG+yMx2M=",
  "./icon-192.png?v=15e4ff9f3724b5cb": "sha256-1gf24+EQ0KX+tNio+ydREYFf5ucoAa5T7uGymZg8Pho=",
  "./icon-512.png?v=15e4ff9f3724b5cb": "sha256-HbC2sNpGYKvsK4559mPG68LaM3+fJXQ2dIsKYKt+06c=",
  "./model-mug.webp?v=15e4ff9f3724b5cb": "sha256-JN6WXWD7Mv2770qvdod+Zeuzr4mogOIdhp2SaUt0C9U=",
  "./model-duck.webp?v=15e4ff9f3724b5cb": "sha256-jrc4WN50Y3U3xGUR7a5FTd1i1bwyEhUbN7ZEF2NBcJQ=",
  "./model-gnome.webp?v=15e4ff9f3724b5cb": "sha256-m8XbcwlJIRaV/oRKlPBMFUtbPCv38x1j0RvXnMuQWLc=",
  "./model-cat.webp?v=15e4ff9f3724b5cb": "sha256-+pb0eRnklD/rBjy0hgqXJ9+4/VVRSiUod3DR0Zy8tMs=",
  "./model-penguin.webp?v=15e4ff9f3724b5cb": "sha256-5RD2KDfTcTFb+DJbMs8mUUGONAOnYU4PM3TrgPYOU54=",
  "./model-bat.webp?v=15e4ff9f3724b5cb": "sha256-Av7SFjGTmFyw7RO43l01LAFZhP/V4W5m4KDCmAw20iM=",
  "./model-flamingo.webp?v=15e4ff9f3724b5cb": "sha256-liSdyAZi7Sm+50mDilpSZZEy2MLwGFURxlhLbsJmiVo=",
  "./model-reader.webp?v=15e4ff9f3724b5cb": "sha256-56zfaFO//zds+gFCkp6tP4iJxre3kI7HKMC9Xrq18Tk=",
  "./model-ladder.webp?v=15e4ff9f3724b5cb": "sha256-LsnyTyPkcQmgBb5QgI5w0Unel+kJFU47GXZdMTUB+s8=",
  "./model-ostrich.webp?v=15e4ff9f3724b5cb": "sha256-tJEH9mSwh4E9wtRgs9WM/u3uHcpvGUp7HDizP05IzT4=",
  "./model-surfboard.webp?v=15e4ff9f3724b5cb": "sha256-UMOjbXiA5XBr6lrPSPa1MlXQZy09qHfVK8myQYiPwDI=",
  "./model-lamp.webp?v=15e4ff9f3724b5cb": "sha256-3vHGkgD4hqtM+ouQ0F/YdhBAjujgTN2B2R1hMIvPZDA=",
  "./model-giraffe.webp?v=15e4ff9f3724b5cb": "sha256-1p6tA8ho4TBHXK+5BJQMjAmoQzwztUbXsoZpFpn6FJo=",
  "./model-cypress.webp?v=15e4ff9f3724b5cb": "sha256-SWZQ4ss2ycKK89YJq4HiWFuHF0iSUQe2Ouypgf85mrc=",
  "./inter.woff2?v=15e4ff9f3724b5cb": "sha256-dgc1Txx8Ov+qg9XvvHCzVSjV9KnSl29VN8IaX/ycqpA=",
  "./plex.woff2?v=15e4ff9f3724b5cb": "sha256-bmGDRDNcxDb/0l3rpPTLWmDKbDpIMuZ/I2ykOSL3Tuo="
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
