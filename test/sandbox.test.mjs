import { test } from 'node:test';
import { equal, deepEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import * as stack from '../web/stack.mjs';

// Exercise the page's actual event handlers with a minimal document and renderer.
async function sandbox() {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      value: id === 'mock-pages' ? '300' : 'reveal', hidden: true,
      style: {}, classList: { toggle() {} }, setAttribute() {}, focus() {},
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return elements.get(id);
  };
  let saved = JSON.stringify([{ title: 'Existing book', pages: 42 }]);
  const storage = {
    getItem: () => saved, setItem: (_, value) => { saved = value; },
    removeItem: () => { saved = null; }
  };
  const source = (await readFile(new URL('../web/main.mjs', import.meta.url), 'utf8'))
    .replace(/^import[\s\S]*?from '[^']+';\n/gm, '');
  runInNewContext(source, {
    ...stack, choices: {}, Intl, window: { localStorage: storage },
    document: { getElementById: element, querySelectorAll: () => [], fonts: { ready: new Promise(() => {}) } },
    showStack: (_, __, callbacks) => { callbacks?.contact(); callbacks?.done(); }
  });
  return { element, storage, books: () => stack.readStack(storage) };
}

test('one stack combines quick additions, scenarios and reset with saved storage', async () => {
  const { element: $, books } = await sandbox();
  $('quick-add').onclick();
  equal(books().length, 2);
  equal(books().at(-1).pages, 300);
  $('mock-pages').value = '1000';
  $('quick-add').onclick();
  equal(books().at(-1).pages, 1000);
  const before = books();
  $('sample-preset').value = 'hundred';
  $('load-scenario').onclick();
  deepEqual(books(), before);
  $('cancel-reset').onclick();
  deepEqual(books(), before);
  $('load-scenario').onclick();
  $('confirm-reset').onclick();
  equal(books().length, 100);
  equal(books()[0].pages, 300);
  $('quick-add').onclick();
  equal(books().length, 101);
  equal(books().at(-1).pages, 1000);
  $('mock-pages').value = '0';
  $('quick-add').onclick();
  equal(books().length, 101);
  equal($('settings').open, true);
  equal($('mock-error').hidden, false);
  $('open-reset').onclick();
  $('confirm-reset').onclick();
  deepEqual(books(), []);
});
