import { milestones } from '../web/stack.mjs';

export const mime = {
  html: 'text/html', css: 'text/css', mjs: 'text/javascript', webp: 'image/webp',
  png: 'image/png', webmanifest: 'application/manifest+json',
  woff2: 'font/woff2', txt: 'text/plain'
};
export const files = [
  'index.html', 'style.css', 'main.mjs', 'account.mjs', 'offline.mjs', 'reading.mjs', 'catalog.mjs', 'goodreads.mjs', 'stack.mjs', 'scene.mjs', 'objects.mjs', 'book.mjs',
  'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  ...milestones.map(({ src }) => src.slice(2)),
  'inter.woff2', 'plex.woff2', 'inter-license.txt', 'plex-license.txt'
];
