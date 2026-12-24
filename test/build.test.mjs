import { test } from 'node:test';
import { match, equal, doesNotMatch } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the published page and its imports request the same build of each versioned asset', async () => {
  const page = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(page, 'utf8');
  const version = html.match(/src="\.\/main\.mjs\?v=([a-f0-9]+)"/)?.[1];
  match(version ?? '', /^[a-f0-9]+$/);
  for (const file of ['index.html', 'manifest.webmanifest', 'main.mjs', 'account.mjs', 'reading.mjs', 'stack.mjs', 'catalog.mjs', 'goodreads.mjs', 'scene.mjs', 'objects.mjs', 'book.mjs', 'style.css']) {
    const source = await readFile(new URL(file, page), 'utf8');
    for (const [, path] of source.matchAll(/['"](\.\/[^'"]+)['"]/g)) {
      if (path !== './apple-touch-icon.png') equal(new URL(path, page).search, '?v=' + version, path);
      await readFile(new URL(path, page));
    }
  }
});

test('the public dashboard omits preview controls and uses the default iOS status bar', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  doesNotMatch(html, /navigation-prototype/);
  match(html, /name="apple-mobile-web-app-status-bar-style" content="default"/);
});

test('the daily app and Pages build ship without the test Auth client', async () => {
  const file = new URL('../dist/account.mjs', import.meta.url);
  doesNotMatch(await readFile(file, 'utf8'), /sb_publishable_|supabase\.co|signInWithOAuth/);
  equal((await import(file)).account, null);
});

test('each home screen install opens its own site and loads icons from it', async () => {
  const page = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(page, 'utf8');
  const manifestPath = html.match(/rel="manifest" href="([^"]+)"/)?.[1];
  const touchIcon = html.match(/<link rel="apple-touch-icon" [^>]+>/)?.[0] ?? '';
  match(manifestPath ?? '', /^\.\//);
  match(touchIcon, /sizes="180x180"/);
  match(touchIcon, /href="\.\/apple-touch-icon\.png"/);
  const manifest = JSON.parse(await readFile(new URL(manifestPath, page), 'utf8'));
  equal(manifest.name, 'Reading Stack');
  equal(manifest.display, 'standalone');

  for (const root of ['/', '/reading-dashboard/']) {
    const site = new URL(root, 'https://example.org');
    const url = new URL(manifestPath, site);
    equal(new URL(manifest.start_url, url).href, site.href);
    equal(new URL(manifest.scope, url).href, site.href);
    for (const icon of manifest.icons) {
      equal(new URL('.', new URL(icon.src, url)).href, site.href);
    }
  }

  async function checkIcon(src, size) {
    const png = await readFile(new URL(src, page));
    equal(png.toString('ascii', 1, 4), 'PNG');
    equal(png.readUInt32BE(16), size);
    equal(png.readUInt32BE(20), size);
  }
  for (const size of [180, 192, 512]) {
    const icon = manifest.icons.find(icon => icon.sizes === `${size}x${size}` && icon.purpose === 'any');
    if (size === 180) equal(icon.src, './apple-touch-icon.png');
    await checkIcon(icon.src, size);
  }
});
