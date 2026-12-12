import { test } from 'node:test';
import { equal, deepEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import * as stack from '../web/stack.mjs';

// Exercise the page's actual event handlers with a minimal document and renderer.
async function sandbox(initial = [{ title: 'Existing book', pages: 42 }]) {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      value: id === 'mock-pages' ? '300' : 'reveal', hidden: true,
      children: [], replaceChildren(...items) { this.children = items; },
      parentElement: { classList: { toggle() {} } }, style: { setProperty() {} },
      removeAttribute() {}, classList: { toggle() {} }, setAttribute() {}, focus() {}, reset() {},
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return elements.get(id);
  };
  let saved = initial === null ? null : JSON.stringify(initial);
  const storage = {
    getItem: () => saved, setItem: (_, value) => { saved = value; },
    removeItem: () => { saved = null; }
  };
  const source = (await readFile(new URL('../web/main.mjs', import.meta.url), 'utf8'))
    .replace(/^import[\s\S]*?from '[^']+';\n/gm, '');
  runInNewContext(source, {
    ...stack, Intl, window: { localStorage: storage }, Option: class {},
    document: { createElement: () => element(Symbol()), getElementById: element, querySelectorAll: () => [] },
    matchMedia: () => ({ matches: true }), createScene: () => () => {}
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

test('the first visit previews the sample without saving it and a reader can start with one book', async () => {
  const { element: $, books, storage } = await sandbox(null);
  equal($('count').textContent, '22');
  equal($('total-pages').textContent, '11,346');
  equal(storage.getItem(), null);
  $('open-add').onclick();
  equal($('include').hidden, false);
  $('keep').checked = false;
  $('title').value = 'First';
  $('pages').value = '10';
  $('series').value = 'One';
  $('add-form').onsubmit({ preventDefault() {} });
  deepEqual(books(), [{ title: 'First', pages: 10, series: 'One' }]);
  $('open-reset').onclick();
  $('confirm-reset').onclick();
  deepEqual(stack.readStack(storage, null), []);
  const reset = await sandbox(books());
  equal(reset.element('empty').hidden, false);
});

test('a chart selection, view switch and edit keep the same book in focus and update totals', async () => {
  const { element: $, books } = await sandbox(stack.sampleStack('reading-list'));
  $('chart').children[10].onclick();
  $('full').onclick();
  equal($('length').textContent, '90');
  equal($('insight').textContent, 'Shortest book');
  equal($('thickness').textContent, '5.4');
  equal($('share').textContent, '0.8%');
  $('edit').onclick();
  $('pages').value = '100';
  $('series').value = 'Sea';
  $('add-form').onsubmit({ preventDefault() {} });
  equal(books()[10].series, 'Sea');
  equal($('series-name').textContent, 'Sea');
  equal($('length').textContent, '100');
  equal($('total-pages').textContent, '11,356');
  $('older').onclick();
  equal($('length').textContent, '472');
  $('newer').onclick();
  equal($('length').textContent, '100');
});
