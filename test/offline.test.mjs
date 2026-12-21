import { test } from 'node:test';
import { equal, rejects } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { files } from '../scripts/assets.mjs';

const dist = new URL('../dist/', import.meta.url);

// Exercise the built worker against the bytes a static host would serve.
async function worker(path, stores, brokenFile) {
  const scope = 'https://example.org' + path;
  const events = {};
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async addAll(requests) {
          const responses = await Promise.all(requests.map(async request => {
            const url = new URL(request.url);
            equal(url.origin, 'https://example.org');
            equal(url.pathname.startsWith(path), true);
            equal(request.credentials, 'omit');
            equal(request.redirect, 'error');
            const file = url.pathname.slice(path.length) || 'index.html';
            const bytes = file === brokenFile ? 'interrupted' : await readFile(new URL(file, dist));
            const digest = createHash('sha256').update(bytes).digest('base64');
            if (request.integrity !== 'sha256-' + digest) throw Error('Incomplete ' + file);
            return [url.href, file];
          }));
          for (const [url, file] of responses) store.set(url, file);
        },
        match: async url => store.get(url)
      };
    }
  };
  const self = { registration: { scope }, addEventListener(type, fn) { events[type] = fn; } };
  runInNewContext(await readFile(new URL('sw.js', dist), 'utf8'), { self, caches, Request, URL });
  function dispatch(type, request) {
    let result;
    function capture(value) { result = value; }
    events[type]({ request, waitUntil: capture, respondWith: capture });
    return result;
  }
  return {
    install: () => dispatch('install'),
    activate: () => dispatch('activate'),
    get: (url, method = 'GET', headers) => dispatch('fetch', {
      url: new URL(url, scope).href, method, headers: new Headers(headers)
    })
  };
}

test('each installation serves only its own complete build offline', async () => {
  const stores = new Map();
  for (const path of ['/', '/reading-dashboard/', '/reading-dashboard/preview/']) {
    const app = await worker(path, stores);
    await app.install();
    await app.activate();
    equal(await app.get('./'), 'index.html');
    equal(await app.get('index.html'), 'index.html');
    const html = await readFile(new URL('index.html', dist), 'utf8');
    const version = html.match(/main\.mjs(\?v=\w+)/)[1];
    for (const file of files) {
      if (file === 'index.html' || file.endsWith('.txt')) continue;
      equal(await app.get(file === 'apple-touch-icon.png' ? file : file + version), file);
    }
    for (const url of ['revision.txt', 'account', '?token=private', 'preview/', 'main.mjs?v=old',
      'https://openlibrary.org/search.json', 'https://other.org' + path]) {
      equal(app.get(url), undefined, url);
    }
    equal(app.get('./', 'POST'), undefined);
    equal(app.get('./', 'GET', { Authorization: 'Bearer fixture' }), undefined);
    equal(app.get('inter.woff2' + version, 'GET', { Range: 'bytes=0-9' }), undefined);
  }
  equal(stores.size, 3);
});

test('a partial update leaves the previous install intact until a complete build activates', async () => {
  const stores = new Map();
  const app = await worker('/', stores, 'plex.woff2');
  const previous = 'reading-stack:https://example.org/:previous';
  const old = new Map([['https://example.org/', 'old page']]);
  stores.set(previous, old);
  stores.set('other-app', new Map());
  await rejects(app.install(), /Incomplete plex.woff2/);
  equal(stores.get(previous), old);
  const update = await worker('/', stores);
  await update.install();
  equal(stores.get(previous), old);
  await update.activate();
  equal(stores.has(previous), false);
  equal(stores.has('other-app'), true);
  equal(await update.get('./'), 'index.html');
});
