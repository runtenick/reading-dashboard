import { test } from 'node:test';
import { match, equal, doesNotMatch } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the published page and its imports request the same version of every asset', async () => {
  const page = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(page, 'utf8');
  const version = html.match(/src="\.\/main\.mjs\?v=([a-f0-9]+)"/)?.[1];
  match(version ?? '', /^[a-f0-9]+$/);
  for (const file of ['index.html', 'main.mjs', 'reading.mjs', 'stack.mjs', 'catalog.mjs', 'goodreads.mjs', 'scene.mjs', 'objects.mjs', 'book.mjs', 'style.css']) {
    const source = await readFile(new URL(file, page), 'utf8');
    for (const [, path] of source.matchAll(/['"](\.\/[^'"]+)['"]/g)) {
      equal(new URL(path, page).search, '?v=' + version, path);
      await readFile(new URL(path, page));
    }
  }
});

test('the public dashboard omits preview controls and uses the default iOS status bar', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  doesNotMatch(html, /navigation-prototype/);
  match(html, /name="apple-mobile-web-app-status-bar-style" content="default"/);
});
