import { test } from 'node:test';
import { equal, deepEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import * as stack from '../web/stack.mjs';
import { glyphs } from '../web/book.mjs';
import { previewGoodreads } from '../web/goodreads.mjs';
import { normalizeIsbn } from '../web/catalog.mjs';

function withoutIds(books) {
  return books.map(({ id, ...book }) => book);
}

// Exercise the page's actual event handlers with a minimal document and renderer.
async function sandbox(initial = [{ title: 'Existing book', pages: 42 }], findEditions, store) {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', hidden: true,
      children: [], append(...items) { this.children.push(...items); },
      get lastElementChild() { return this.children.at(-1); },
      replaceChildren(...items) { this.children = items; },
      parentElement: { classList: { toggle() {} } }, style: { setProperty() {} },
      addEventListener() {}, removeAttribute() {}, classList: { toggle() {} }, setAttribute() {}, focus() {}, reset() {},
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return elements.get(id);
  };
  const data = new Map();
  const storage = store ?? {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
  if (!store && initial !== null) stack.saveStack(storage, initial);
  const scripts = await Promise.all(['reading', 'main'].map(name =>
    readFile(new URL('../web/' + name + '.mjs', import.meta.url), 'utf8')));
  const source = scripts.join('\n').replace(/^import[\s\S]*?from '[^']+';\n|^export /gm, '');
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [Date.UTC(2026, 3, 5, 12)])); }
    getTimezoneOffset() { return -780; }
  }
  runInNewContext(source, {
    account: null, Date: FixedDate, location: { search: '' }, URLSearchParams,
    ...stack, glyphs, previewGoodreads, normalizeIsbn, findEditions, AbortController, AbortSignal, Intl, setTimeout, clearTimeout,
    window: { localStorage: storage }, Option: class {},
    document: { createElement: () => element(Symbol()), getElementById: element, querySelectorAll: () => [] },
    matchMedia: () => ({ matches: true }), createScene: () => () => {}
  });
  return { element, storage, books: () => stack.readStack(storage) };
}

test('the phone menu opens on a sample and after a confirmed reset', async () => {
  const { element: $, books } = await sandbox(null);
  $('open-menu').onclick();
  equal($('phone-menu').open, true);
  equal($('stack-view').hidden, false);
  $('phone-menu').close();
  $('menu').onclick();
  $('open-reset').onclick();
  $('confirm-reset').onclick();
  $('open-menu').onclick();
  equal($('phone-menu').open, true);
  equal($('stack-view').hidden, true);
  equal($('find').disabled, true);
  deepEqual(books(), []);
});

test('reader controls preserve saved books until reset is confirmed', async () => {
  const page = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
  equal(/quick add|mock-pages|scenario/i.test(page), false);
  const { element: $, books } = await sandbox([{ title: 'Mock book 3', pages: 300 }]);
  $('menu').onclick();
  equal($('settings').open, true);
  $('open-reset').onclick();
  $('cancel-reset').onclick();
  deepEqual(withoutIds(books()), [{ title: 'Mock book 3', pages: 300 }]);
  $('open-reset').onclick();
  $('confirm-reset').onclick();
  deepEqual(books(), []);
});

test('Add book puts undated books on top and selects dated books where they fit', async () => {
  const { element: $, books } = await sandbox([
    { title: 'Early', pages: 70, endDate: '2025-01-01' },
    { title: 'Late', pages: 90, startDate: '2025-03-01' }
  ]);
  addBook($, '300');
  equal(books().at(-1).title, 'New book');
  equal($('number').textContent, 'Book 03');
  for (const [title, date, number] of [
    ['Undated', '', '04'], ['Middle', '2025-02-01', '02'], ['First', '2024-12-01', '01'],
    ['Latest', '2025-04-01', '07']
  ]) {
    $('open-add').onclick();
    $('title').value = title;
    $('pages').value = '120';
    $('end-date').value = date;
    $('add-form').onsubmit({ preventDefault() {} });
    equal($('book-title').textContent, title);
    equal($('number').textContent, 'Book ' + number);
    equal($('move-book').hidden, !!date);
  }
  deepEqual(books().map(b => b.title), ['First', 'Early', 'Middle', 'Late', 'New book', 'Undated', 'Latest']);
});

test('the first visit previews the sample without saving it and a reader can start with one book', async () => {
  const { element: $, books, storage } = await sandbox(null);
  equal($('count').textContent, '22');
  equal($('total-pages').textContent, '11,346');
  equal(stack.readStack(storage, null), null);
  $('open-add').onclick();
  equal($('include').hidden, false);
  $('keep').checked = false;
  $('title').value = 'First';
  $('pages').value = '10';
  $('series').value = 'One';
  $('add-form').onsubmit({ preventDefault() {} });
  deepEqual(withoutIds(books()), [{ title: 'First', pages: 10, series: 'One' }]);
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

test('adding or clearing either date updates history without moving the book', async () => {
  const { element: $, books } = await sandbox();
  const save = () => $('add-form').onsubmit({ preventDefault() {} });
  equal($('open-history').hidden, true);
  $('open-add').onclick();
  $('title').value = 'New';
  $('pages').value = '91';
  $('end-date').value = '2024-02-29';
  save();
  const { id } = books()[1];
  equal(books()[1].endDate, '2024-02-29');
  equal($('open-history').hidden, false);
  $('reading-dates').onclick();
  equal($('end-date').value, '2024-02-29');
  $('start-date').value = '2024-03-01';
  save();
  equal($('form-error').hidden, false);
  equal(books()[1].startDate, undefined);
  $('start-date').value = '2024-02-28';
  save();
  equal($('duration').textContent, '2 days');
  $('older').onclick();
  $('open-history').onclick();
  equal($('timeline').children.length, 1);
  $('timeline').children[0].onclick();
  equal($('book-title').textContent, 'New');
  $('edit').onclick();
  $('start-date').value = $('end-date').value = '';
  save();
  equal($('open-history').hidden, true);
  deepEqual(books()[1], { id, title: 'New', pages: 91 });
});

test('the dated scenario shows monthly totals, cross-year books and one-sided dates', async () => {
  const { element: $ } = await sandbox(stack.sampleStack('dated'));
  $('open-history').onclick();
  equal($('month-total').textContent, '9 books finished in 2025');
  equal($('months').children[2].children[0], 3);
  equal($('timeline').children.length, 10);
  $('starts').onclick();
  equal($('month-total').textContent, '8 books started in 2025');
  $('year').value = '2024';
  $('year').onchange();
  equal($('month-total').textContent, '1 book started in 2024');
  equal($('timeline').children.length, 1);
  $('timeline').children[0].onclick();
  equal($('duration').textContent, '11 days');
  $('reading-dates').onclick();
  $('end-clear').onclick();
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('date-label').textContent, 'Started 24 Dec 2024');
  equal($('duration').textContent, '');
});

test('old stacks, additions and edits follow finish dates and keep the changed book selected', async () => {
  const { element: $, books } = await sandbox([
    { title: 'Newest', pages: null, endDate: '2025-03-01' },
    { title: 'Unknown', pages: null },
    { title: 'Early', pages: null, endDate: '2024-01-01' }
  ]);
  const titles = () => books().map(b => b.title);
  const save = () => $('add-form').onsubmit({ preventDefault() {} });
  deepEqual(titles(), ['Unknown', 'Early', 'Newest']);
  $('open-add').onclick();
  $('title').value = 'Middle';
  $('pages').value = '36';
  $('end-date').value = '2024-01-01';
  save();
  deepEqual(titles(), ['Unknown', 'Early', 'Middle', 'Newest']);
  equal($('book-title').textContent, 'Middle');
  $('edit').onclick();
  $('end-date').value = '2025-04-04';
  save();
  deepEqual(titles(), ['Unknown', 'Early', 'Newest', 'Middle']);
  equal($('book-title').textContent, 'Middle');
  $('edit').onclick();
  $('end-date').value = '';
  save();
  deepEqual(titles(), ['Unknown', 'Middle', 'Early', 'Newest']);
  equal($('book-title').textContent, 'Middle');
});

test('the import preview shows inferred details before saving and keeps the selected spine', async () => {
  const { element: $, books } = await sandbox([
    { title: 'Moon (Sky, #2)', pages: 57 }, { title: 'Sun', pages: 81, endDate: '2023-02-01' }
  ]);
  $('chart').children[0].onclick();
  const file = 'Title,Exclusive Shelf,Book Id,Author,My Rating,Date Read\n"Moon (Sky, #2)",read,37,A. Vale,3.75,2024/03/15';
  $('open-import').onclick();
  $('import-file').files = [{ text: async () => file }];
  await $('import-file').onchange();
  const details = $('import-preview').children[0].children[1].children[1].textContent;
  for (const value of ['Sky #2', 'A. Vale', '3.75/5', 'Goodreads ID 37']) equal(details.includes(value), true);
  equal(books()[0].title, 'Moon (Sky, #2)');
  $('save-import').onclick();
  equal(books()[1].title, 'Moon');
  equal($('book-title').textContent, 'Moon');
  equal($('series-name').textContent, 'Sky #2');
  equal($('byline').textContent, 'A. Vale · My rating 3.75/5');
  $('open-import').onclick();
  await $('import-file').onchange();
  equal($('save-import').disabled, true);
});

test('choosing an edition fills an editable draft and leaves the saved stack alone', async () => {
  const { element: $, books } = await sandbox(undefined, async () => [
    { title: 'Moon', author: 'A. Vale', edition: 'North Press, 2022', pages: 221, isbn: '9781234567897' },
    { title: 'Moon', author: 'A. Vale', edition: 'South Press, 2024', pages: null }
  ]);
  $('open-add').onclick();
  $('end-date').value = '2025-01-03';
  $('open-lookup').onclick();
  $('lookup-query').value = 'Moon';
  await $('lookup-form').onsubmit({ preventDefault() {} });
  const [first, second] = $('editions').children;
  equal(first.children[1].textContent.includes('North Press, 2022'), true);
  equal(first.children[1].textContent.includes('221 pages'), true);
  equal(second.children[1].textContent.includes('Page count unknown'), true);
  first.onclick();
  equal(books().length, 1);
  equal($('title').value, 'Moon');
  equal($('author').value, 'A. Vale');
  equal($('isbn').value, '9781234567897');
  equal(String($('pages').value), '221');
  $('author').value = 'Ada Vale';
  $('pages').value = '222';
  $('add-form').onsubmit({ preventDefault() {} });
  deepEqual(withoutIds(books())[1], {
    title: 'Moon', author: 'Ada Vale', isbn: '9781234567897', pages: 222, endDate: '2025-01-03'
  });
  $('edit').onclick();
  equal($('open-lookup').hidden, true);
  equal($('author').value, 'Ada Vale');
  $('isbn').value = '';
  $('add-form').onsubmit({ preventDefault() {} });
  equal(books()[1].isbn, undefined);

  $('open-add').onclick();
  $('pages').value = '100';
  $('open-lookup').onclick();
  $('lookup-query').value = 'Moon';
  await $('lookup-form').onsubmit({ preventDefault() {} });
  $('editions').children[1].onclick();
  equal($('pages').value, '');
  $('add-form').onsubmit({ preventDefault() {} });
  equal(books().length, 2);
  equal($('page-error').textContent, 'Enter a page count to save this book.');
  $('pages').value = '178';
  $('pages').oninput();
  equal($('page-error').hidden, true);
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('length').textContent, '178');
});

test('no match, a failed search and a late response leave manual entry available', async () => {
  let finish;
  const { element: $, books } = await sandbox([], async query => {
    if (query === 'Missing') return [];
    if (query === 'Slow') return new Promise(resolve => { finish = resolve; });
    throw new Error('Offline');
  });
  $('open-add').onclick();
  $('title').value = 'My draft';
  $('pages').value = '13';
  $('open-lookup').onclick();
  const search = query => {
    $('lookup-query').value = query;
    return $('lookup-form').onsubmit({ preventDefault() {} });
  };
  const pending = search('Slow');
  await search('Missing');
  equal($('lookup-status').textContent.includes('No matches'), true);
  finish([{ title: 'Stale' }]);
  await pending;
  equal($('editions').children.length, 0);
  await search('Offline');
  equal($('lookup-status').textContent.includes('unavailable'), true);
  $('manual').onclick();
  equal($('lookup').open, false);
  $('add-form').onsubmit({ preventDefault() {} });
  deepEqual(withoutIds(books()), [{ title: 'My draft', pages: 13 }]);
});

test('confirming deletion updates the dashboard and Undo restores the selected copy', async () => {
  const copies = [{ id: 'one', title: 'Echo', pages: 100 }, { id: 'two', title: 'Echo', pages: 200, endDate: '2025-02-02' }];
  const { element: $, books } = await sandbox(copies);
  $('chart').children[1].onclick();
  $('delete-book').onclick();
  equal($('delete-dialog').open, true);
  equal($('delete-note').textContent.includes('Echo'), true);
  deepEqual(books(), copies);
  $('confirm-delete').onclick();
  deepEqual(books(), [copies[0]]);
  equal($('count').textContent, '1');
  equal($('total-pages').textContent, '100');
  equal($('height').textContent, '0.6');
  equal($('open-history').hidden, true);
  equal($('deleted').hidden, false);
  $('undo-delete').onclick();
  equal($('deleted').hidden, true);
  deepEqual(books(), copies);
  equal($('length').textContent, '200');
  equal($('open-history').hidden, false);
  equal($('total-pages').textContent, '300');
});

test('deleting the last book shows an empty stack and adding a book retires Undo', async () => {
  const { element: $, books } = await sandbox();
  $('delete-book').onclick();
  $('confirm-delete').onclick();
  deepEqual(books(), []);
  equal($('empty').hidden, false);
  addBook($, '300');
  equal($('deleted').hidden, true);
  equal(books().length, 1);
});

test('a change in another tab blocks deletion without hiding the selected book', async () => {
  const { element: $, storage, books } = await sandbox();
  $('delete-book').onclick();
  const changed = [{ id: 'other', title: 'Another tab', pages: 10 }];
  stack.saveStack(storage, changed);
  $('confirm-delete').onclick();
  deepEqual(books(), changed);
  equal($('book-title').textContent, 'Existing book');
  equal($('storage-warning').hidden, false);
  equal($('deleted').hidden, true);
});

function addBook($, pages) {
  $('open-add').onclick();
  $('title').value = 'New book';
  $('pages').value = pages;
  $('add-form').onsubmit({ preventDefault() {} });
}

test('invalid page counts block saving until a legacy estimate is corrected', async () => {
  const { element: $, books } = await sandbox([{ title: 'Legacy', pages: null }]);
  $('edit').onclick();
  for (const value of ['', '0', '-1', '1.2', 'abc', '10001']) {
    $('pages').value = value;
    $('pages').oninput();
    $('add-form').onsubmit({ preventDefault() {} });
    equal($('page-error').hidden, false);
    equal(books()[0].pages, null);
  }
  $('pages').value = '120';
  $('pages').oninput();
  equal($('page-error').hidden, true);
  $('add-form').onsubmit({ preventDefault() {} });
  equal(books()[0].pages, 120);
  equal($('total-pages').textContent, '120');
  equal($('estimate').hidden, true);
});

test('Goodreads lets the reader correct one count and skip another before saving', async () => {
  const { element: $, books } = await sandbox([]);
  const csv = 'Title,Exclusive Shelf,Number of Pages\nA,read,100\nB,read,\nC,read,0';
  $('import-file').files = [{ text: async () => csv }];
  await $('import-file').onchange();
  const input = $('import-preview').children[0].children[1].children[2];
  input.value = '1.2';
  input.oninput();
  equal($('save-import').disabled, true);
  input.value = '52';
  input.oninput();
  equal($('save-import').disabled, false);
  $('save-import').onclick();
  deepEqual(withoutIds(books()), [{ title: 'A', pages: 100 }, { title: 'B', pages: 52 }]);
  await $('import-file').onchange();
  equal($('save-import').disabled, true);
});

test('choose an imported series on focus, then keep, replace or clear its suggested number', async () => {
  const csv = ['Title,Exclusive Shelf,Number of Pages', ...[1, 2, 3, 4].map(n =>
    `"Story ${n} (${n === 2 ? 'red   rising saga' : 'Red Rising Saga'}, #${n})",read,120`)].join('\n');
  const { element: $, books } = await sandbox(previewGoodreads([], csv).books);
  const save = () => $('add-form').onsubmit({ preventDefault() {} });
  $('open-add').onclick();
  $('title').value = 'Story 5';
  $('pages').value = '400';
  $('series').onfocus();
  equal($('suggestions').children.length, 1);
  $('suggestions').children[0].onclick();
  equal($('volume').value, '5');
  equal($('suggested').hidden, false);
  save();
  equal(books().every(book => book.series === 'Red Rising Saga'), true);
  const reload = await sandbox(books());
  reload.element('chart').children[4].onclick();
  equal(reload.element('series-name').textContent, 'Red Rising Saga #5');
  $('edit').onclick();
  $('series').onfocus();
  $('suggestions').children[0].onclick();
  equal($('volume').value, '5');
  equal($('suggested').hidden, true);
  $('volume').value = '1.5';
  $('volume').oninput();
  save();
  equal($('series-name').textContent, 'Red Rising Saga #1.5');
  $('edit').onclick();
  $('volume').value = '';
  $('volume').oninput();
  save();
  equal($('series-name').textContent, 'Red Rising Saga');
  equal(books().at(-1).volume, undefined);
});

test('Move in stack uses the displayed book number and keeps the moved book selected', async () => {
  const { element: $, books } = await sandbox([
    { title: 'Moon', pages: 70 }, { title: 'Sun', pages: 100, endDate: '2024-01-01' },
    { title: 'Star', pages: 90, startDate: '2025-01-01' }
  ]);
  for (const i of [1, 2]) {
    $('chart').children[i].onclick();
    equal($('move-book').hidden, true);
    equal($('grip').hidden, true);
  }
  $('chart').children[0].onclick();
  equal($('move-book').hidden, false);
  equal($('grip').hidden, false);
  $('grip').onclick();
  equal($('move-dialog').open, true);
  $('destination').value = '3';
  $('destination').oninput();
  equal($('neighbors').textContent, 'At the top, above Star');
  $('cancel-move').onclick();
  equal(books()[0].title, 'Moon');
  $('move-book').onclick();
  $('destination').value = '2';
  $('destination').oninput();
  $('move-form').onsubmit({ preventDefault() {} });
  deepEqual(books().map(book => book.title), ['Sun', 'Moon', 'Star']);
  equal($('book-title').textContent, 'Moon');
  equal($('number').textContent, 'Book 02');
});

test('opening book forms leaves text entry to the reader', async () => {
  const { element: $ } = await sandbox(stack.sampleStack());
  const focused = [];
  for (const id of ['title', 'series', 'start-date', 'end-date', 'destination']) {
    $(id).focus = () => focused.push(id);
    $(id).select = () => focused.push(id);
  }
  for (const id of ['open-add', 'edit', 'series-tag', 'reading-dates']) {
    $(id).onclick();
    equal($('add-dialog').open, true);
    $('add-dialog').close();
  }
  $('move-book').onclick();
  deepEqual(focused, []);
});

test('Full stack compares a short pile with the mug and keeps previews out of saved progress', async () => {
  const { element: $ } = await sandbox(null);
  $('full').onclick();
  equal($('object-name').textContent, 'Penguin');
  $('open-add').onclick();
  $('keep').checked = false;
  $('title').value = 'First';
  $('pages').value = '100';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('objects').hidden, true);
  $('full').onclick();
  equal($('objects').hidden, false);
  equal($('object-name').textContent, 'Coffee mug');
  equal($('object-height').textContent, '10 cm');
  equal($('next-unlock').textContent, '? · 14.4 cm to next unlock');
  equal($('next-object').disabled, true);
  $('toggle-object').onclick();
  equal($('object-picker').hidden, true);
  $('toggle-object').onclick();
  equal($('object-picker').hidden, false);
  $('focus').onclick();
  equal($('objects').hidden, true);
});

test('one import unlocks every comparison reached and corrections and deletions keep them', async () => {
  const { element: $, storage } = await sandbox([]);
  const csv = 'Title,Exclusive Shelf,Number of Pages\nA,read,10000\nB,read,8333\nC,read,2900';
  $('import-file').files = [{ text: async () => csv }];
  await $('import-file').onchange();
  $('save-import').onclick();
  $('full').onclick();
  equal($('object-name').textContent, 'Flamingo');
  equal($('next-unlock').textContent, '? · 42.6 cm to next unlock');
  for (const name of ['Baseball bat', 'Penguin', 'Sitting cat', 'Garden gnome', 'Rubber duck', 'Coffee mug', 'Flamingo']) {
    $('previous-object').onclick();
    equal($('object-name').textContent, name);
  }
  $('chart').children[2].onclick();
  $('delete-book').onclick();
  $('confirm-delete').onclick();
  $('undo-delete').onclick();
  $('edit').onclick();
  $('pages').value = '1';
  $('add-form').onsubmit({ preventDefault() {} });
  const reload = (await sandbox([], undefined, storage)).element;
  reload('full').onclick();
  equal(reload('object-name').textContent, 'Baseball bat');
  reload('next-object').onclick();
  equal(reload('object-name').textContent, 'Flamingo');
  reload('delete-book').onclick();
  reload('confirm-delete').onclick();
  equal(reload('object-name').textContent, 'Penguin');
  reload('next-object').onclick();
  equal(reload('object-name').textContent, 'Baseball bat');
  reload('next-object').onclick();
  equal(reload('object-name').textContent, 'Flamingo');
  reload('undo-delete').onclick();
});

test('the tallest comparisons show their full heights and wrap to the mug', async () => {
  const { element: $ } = await sandbox(Array.from({ length: 17 }, (_, i) => ({ title: String(i), pages: 10000 })));
  $('full').onclick();
  equal($('object-name').textContent, 'Italian cypress');
  equal($('next-unlock').hidden, true);
  $('next-object').onclick();
  equal($('object-name').textContent, 'Coffee mug');
  for (const [name, height] of [
    ['Italian cypress', '1,000 cm'], ['Giraffe', '550 cm'], ['Street lamp', '400 cm'],
    ['Longboard surfboard', '305 cm'], ['Ostrich', '250 cm'], ['Library ladder', '200 cm'],
    ['Standing reader', '170 cm'], ['Flamingo', '120 cm'], ['Baseball bat', '85 cm']
  ]) {
    $('previous-object').onclick();
    equal($('object-name').textContent, name);
    equal($('object-height').textContent, height);
  }
});

test('the first milestone includes the exact threshold and celebrates only once', async () => {
  const { element: $, storage } = await sandbox([{ title: 'First', pages: 2499 }]);
  $('full').onclick();
  equal($('object-name').textContent, 'Coffee mug');
  equal($('next-unlock').textContent, '? · <0.1 cm to next unlock');
  addBook($, '1');
  equal($('reward').hidden, false);
  equal($('reward').textContent, 'Rubber duck unlocked');
  $('full').onclick();
  equal($('object-name').textContent, 'Rubber duck');
  const reload = (await sandbox([], undefined, storage)).element;
  reload('full').onclick();
  equal(reload('reward').hidden, true);
  reload('open-reset').onclick();
  reload('confirm-reset').onclick();
  addBook(reload, '1');
  reload('full').onclick();
  equal(reload('next-object').disabled, true);
});

function startBook($, title, pages, page = '0') {
  $('add-reading').onclick();
  $('title').value = title;
  $('pages').value = pages;
  $('initial-page').value = page;
  $('start-date').value = '2025-03-16';
  $('add-form').onsubmit({ preventDefault() {} });
}

test('bookmarks survive reload independently without adding to charts, history or milestones', async () => {
  const finished = [{ id: 'moon', title: 'Moon', pages: 2499, endDate: '2025-01-03' }];
  const { element: $, storage, books } = await sandbox(finished);
  $('full').onclick();
  $('open-reading').onclick();
  startBook($, 'Echo', '200');
  startBook($, 'Echo', '400', '120');
  $('reading-list').children[0].onclick();
  equal($('current-page').value, '0');
  $('page-slider').value = '199';
  $('page-slider').oninput();
  equal($('current-page').value, '199');
  $('progress-form').onsubmit({ preventDefault() {} });
  deepEqual(books(), finished);
  equal($('objects').hidden, false);

  const reload = (await sandbox([], undefined, storage)).element;
  equal(Boolean(reload('reading').open), false);
  equal(reload('count').textContent, '1');
  equal(reload('total-pages').textContent, '2,499');
  equal(reload('height').textContent, '14.994');
  equal(reload('chart').children.length, 1);
  reload('full').onclick();
  equal(reload('next-object').disabled, true);
  reload('open-history').onclick();
  equal(reload('timeline').children.length, 1);
  reload('history').close();
  reload('open-reading').onclick();
  reload('reading-list').children[1].onclick();
  equal(reload('current-page').value, '120');
  reload('reading-list').children[0].onclick();
  equal(reload('current-page').value, '199');
});

test('invalid bookmarks keep the last saved page and never save the sample', async () => {
  const { element: $, storage } = await sandbox(null);
  $('open-reading').onclick();
  startBook($, 'Lake', '75', '76');
  equal($('add-dialog').open, true);
  equal($('form-error').hidden, false);
  $('initial-page').value = '24';
  $('add-form').onsubmit({ preventDefault() {} });
  for (const value of ['-1', '76', '', '1.5', 'abc']) {
    $('current-page').value = value;
    $('current-page').oninput();
    $('progress-form').onsubmit({ preventDefault() {} });
    equal($('progress-error').hidden, false);
    equal(stack.readBookmarks(storage)[0].currentPage, 24);
  }
  $('current-page').value = '0';
  $('current-page').oninput();
  $('progress-form').onsubmit({ preventDefault() {} });
  equal(stack.readBookmarks(storage)[0].currentPage, 0);
  equal(stack.readStack(storage, null), null);
  equal($('count').textContent, '22');
});

test('editing or removing a bookmark leaves the other copy and the empty stack alone', async () => {
  const { element: $, books, storage } = await sandbox([]);
  $('open-reading').onclick();
  equal($('reading-empty').hidden, false);
  startBook($, 'Echo', '42', '7');
  startBook($, 'Echo', '300', '150');
  const { id } = stack.readBookmarks(storage)[1];
  $('edit-reading').onclick();
  equal($('finish-field').hidden, true);
  $('pages').value = '120';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('add-dialog').open, true);
  equal(stack.readBookmarks(storage)[1].pages, 300);
  $('initial-page').value = '110';
  $('author').value = 'Ada Vale';
  $('series').value = 'Sound';
  $('volume').value = '2';
  $('add-form').onsubmit({ preventDefault() {} });
  $('reading-list').children[0].onclick();
  $('remove-reading').onclick();
  $('confirm-delete').onclick();
  deepEqual(stack.readBookmarks(storage), [{
    id, title: 'Echo', pages: 120, currentPage: 110, mark: 1, author: 'Ada Vale',
    series: 'Sound', volume: '2', startDate: '2025-03-16'
  }]);
  equal($('current-page').value, '110');
  $('remove-reading').onclick();
  $('confirm-delete').onclick();
  equal($('reading-empty').hidden, false);
  deepEqual(stack.readBookmarks(storage), []);
  deepEqual(books(), []);
  $('reading').close();
  $('open-add').onclick();
  equal($('finish-field').hidden, false);
  equal($('initial-field').hidden, true);
  equal($('save').textContent, 'Add to stack');
});

test('a stale tab cannot overwrite another saved page', async () => {
  const { element: $, storage } = await sandbox([]);
  $('open-reading').onclick();
  startBook($, 'The Sea', '100');
  const other = (await sandbox([], undefined, storage)).element;
  other('open-reading').onclick();
  other('current-page').value = '70';
  other('progress-form').onsubmit({ preventDefault() {} });
  $('current-page').value = '80';
  $('progress-form').onsubmit({ preventDefault() {} });
  equal($('progress-error').hidden, false);
  equal($('saved-page').textContent, '');
  $('reading').close();
  $('open-reading').onclick();
  equal($('current-page').value, '70');
});

test('percentage tracking works without a page count and keeps decimals across reloads', async () => {
  const { element: $, storage, books } = await sandbox([]);
  $('open-reading').onclick();
  $('first-reading').onclick();
  $('initial-percent-mode').onclick();
  $('title').value = 'Audio';
  $('pages').value = '';
  $('initial-page').value = '101';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('form-error').hidden, false);
  deepEqual(stack.readBookmarks(storage), []);
  $('initial-page').value = '23.75';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('add-dialog').open, false);
  equal($('current-page').value, '23.75');
  equal($('page-slider').max, 100);
  equal($('page-mode').disabled, true);
  for (const invalid of ['-1', '100.1', '99.995', '', '1e2', 'abc']) {
    $('current-page').value = invalid;
    $('progress-form').onsubmit({ preventDefault() {} });
    equal($('progress-error').hidden, false);
    equal(stack.readBookmarks(storage)[0].percent, 23.75);
  }
  $('current-page').value = '68,5';
  $('progress-form').onsubmit({ preventDefault() {} });
  const reload = (await sandbox([], undefined, storage)).element;
  reload('open-reading').onclick();
  equal(reload('current-page').value, '68.5');
  reload('edit-reading').onclick();
  reload('pages').value = '315';
  reload('add-form').onsubmit({ preventDefault() {} });
  equal(reload('current-page').value, '68.5');
  reload('page-mode').onclick();
  equal(reload('current-page').value, '216');
  reload('percent-mode').onclick();
  equal(reload('current-page').value, '68.5');
  deepEqual(books(), []);
});

test('each book keeps its unit and the last update floats above the finished books', async () => {
  const { element: $, storage } = await sandbox();
  equal($('floating-book').hidden, true);
  $('open-reading').onclick();
  startBook($, 'Coast', '301', '27');
  startBook($, 'Island', '55', '12');
  $('reading-list').children[0].onclick();
  $('percent-mode').onclick();
  $('current-page').value = '99.99';
  $('progress-form').onsubmit({ preventDefault() {} });
  const reload = (await sandbox([], undefined, storage)).element;
  equal(reload('floating-book').hidden, false);
  reload('floating-book').onclick();
  equal(reload('reading-title').textContent, 'Coast');
  equal(reload('current-page').value, '99.99');
  equal(reload('page-slider').max, 100);
  reload('reading-list').children[1].onclick();
  equal(reload('current-page').value, '12');
  equal(reload('page-slider').max, 55);
  equal(reload('total-pages').textContent, '42');
});

test('existing page bookmarks can switch units without affecting the other book', async () => {
  const { storage } = await sandbox([]);
  const old = stack.saveBookmarks(storage, [
    { title: 'North', pages: 299, currentPage: 203 }, { title: 'South', pages: 500, currentPage: 0 }
  ], []);
  const { element: $ } = await sandbox([], undefined, storage);
  $('open-reading').onclick();
  $('reading-list').children[0].onclick();
  $('percent-mode').onclick();
  equal($('current-page').value, '67.89');
  $('page-mode').onclick();
  equal($('current-page').value, '203');
  deepEqual(stack.readBookmarks(storage), old);
  $('percent-mode').onclick();
  $('current-page').value = '0';
  $('progress-form').onsubmit({ preventDefault() {} });
  const [north, south] = stack.readBookmarks(storage);
  equal(north.id, old[0].id);
  equal(south.id, old[1].id);
  equal(north.percent, 0);
  equal(north.currentPage, undefined);
  equal(south.currentPage, 0);
  equal(south.percent, undefined);
});

test('removing a different title leaves the last updated book on top', async () => {
  const { element: $ } = await sandbox();
  $('open-reading').onclick();
  for (const title of ['Night', 'Morning', 'Noon']) startBook($, title, '130');
  $('reading-list').children[0].onclick();
  $('remove-reading').onclick();
  $('confirm-delete').onclick();
  $('reading').close();
  $('floating-book').onclick();
  equal($('reading-title').textContent, 'Noon');
});

test('saving the last page lands just that copy, dates it locally and updates history once', async () => {
  const { element: $, books, storage } = await sandbox([{ title: 'Moon', pages: 2499, endDate: '2025-01-03' }]);
  $('open-reading').onclick();
  startBook($, 'Echo', '200', '150');
  startBook($, 'Echo', '400', '120');
  const [first, second] = stack.readBookmarks(storage);
  $('reading-list').children[0].onclick();
  $('page-slider').value = '200';
  $('page-slider').oninput();
  equal(books().length, 1);
  equal($('save-page').textContent, 'Finish');
  for (let i = 0; i < 2; i++) $('progress-form').onsubmit({ preventDefault() {} });
  equal($('reading').open, false);
  equal($('book-title').textContent, 'Echo');
  equal(books().length, 2);
  equal(stack.readBookmarks(storage)[0].id, second.id);
  deepEqual(books()[1], { id: first.id, title: 'Echo', pages: 200, startDate: '2025-03-16', endDate: '2026-04-06' });
  const reload = (await sandbox([], undefined, storage)).element;
  equal(reload('chart').children.length, 2);
  equal(reload('total-pages').textContent, '2,699');
  equal(reload('height').textContent, '16.194');
  reload('full').onclick();
  equal(reload('object-name').textContent, 'Rubber duck');
  reload('open-history').onclick();
  equal(reload('timeline').children.length, 1);
  reload('history').close();
  reload('floating-book').onclick();
  equal(reload('current-page').value, '120');
  equal(reload('shelf').hidden, true);
});

test('finishing an e-book uses the stack estimate, keeps its details and respects date order', async () => {
  const { element: $, books, storage } = await sandbox([{ title: 'Later', pages: 42, endDate: '2026-05-01' }]);
  const detail = { id: 'lake', title: 'Lake', pages: null, author: 'Ada', rating: 4, series: 'Water', volume: '2' };
  stack.saveBookmarks(storage, [{ ...detail, percent: 75 }], []);
  $('open-reading').onclick();
  $('current-page').value = '100';
  $('progress-form').onsubmit({ preventDefault() {} });
  deepEqual(books()[0], { ...detail, endDate: '2026-04-06' });
  equal($('floating-book').hidden, true);
  equal($('book-title').textContent, 'Lake');
  equal($('length').textContent, '≈ 300');
  deepEqual(stack.readBookmarks(storage), []);
});

test('finishing leaves both lists intact on a stale stack or a failed bookmark write', async () => {
  const { element: $, books, storage } = await sandbox([]);
  $('open-reading').onclick();
  startBook($, 'Hill', '80', '24');
  const before = stack.readBookmarks(storage);
  $('current-page').value = '80';
  stack.saveStack(storage, [{ title: 'Elsewhere', pages: 12 }]);
  $('progress-form').onsubmit({ preventDefault() {} });
  equal($('progress-error').hidden, false);
  deepEqual(stack.readBookmarks(storage), before);
  equal(books()[0].title, 'Elsewhere');
  stack.saveStack(storage, []);
  const write = storage.setItem;
  storage.setItem = (key, value) => {
    if (key.endsWith('.reading')) throw new Error('Storage unavailable');
    write(key, value);
  };
  $('progress-form').onsubmit({ preventDefault() {} });
  equal($('reading').open, true);
  deepEqual(books(), []);
  deepEqual(stack.readBookmarks(storage), before);
});

test('starting at 100% goes straight to the stack without creating a bookmark', async () => {
  const { element: $, books, storage } = await sandbox([]);
  $('open-reading').onclick();
  $('first-reading').onclick();
  $('title').value = 'Peak';
  $('pages').value = '800';
  $('initial-percent-mode').onclick();
  $('initial-page').value = '100';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('reading').open, false);
  equal(books()[0].pages, 800);
  equal($('thickness').textContent, '48');
  deepEqual(stack.readBookmarks(storage), []);
});

test('converting a nearly finished percentage to pages cannot round it into the stack', async () => {
  const { element: $, books, storage } = await sandbox([]);
  $('open-reading').onclick();
  startBook($, 'Coast', '300', '100');
  $('percent-mode').onclick();
  $('current-page').value = '99.99';
  $('page-mode').onclick();
  equal($('current-page').value, '299');
  $('percent-mode').onclick();
  equal($('current-page').value, '99.99');
  $('progress-form').onsubmit({ preventDefault() {} });
  deepEqual(books(), []);
  equal(stack.readBookmarks(storage)[0].percent, 99.99);
});

test('the first finish can leave the demo stack out, including for a legacy 100% bookmark', async () => {
  const { element: $, storage, books } = await sandbox(null);
  stack.saveBookmarks(storage, [{ title: 'Sand', pages: 800, percent: 100 }], []);
  $('open-reading').onclick();
  equal($('finish-include').hidden, false);
  equal($('save-page').textContent, 'Finish');
  equal(stack.readStack(storage, null), null);
  $('keep-finished').checked = false;
  $('progress-form').onsubmit({ preventDefault() {} });
  equal(books().length, 1);
  equal(books()[0].title, 'Sand');
});

test('a failed upgrade or unreadable bookmark shows a warning and leaves the old data intact', async () => {
  const key = 'reading-dashboard.stack.v1';
  const original = '[{"title":"Echo","pages":120}]';
  const invalid = '[{"title":"Echo","pages":120,"currentPage":150}]';
  const data = new Map([[key, original], [key + '.reading', invalid]]);
  const storage = {
    getItem: name => data.get(name) ?? null,
    setItem() { throw new Error('Full'); }
  };
  const { element: $ } = await sandbox(null, undefined, storage);
  equal($('storage-warning').hidden, false);
  $('open-reading').onclick();
  equal($('reading-warning').hidden, false);
  equal(data.get(key), original);
  equal(data.get(key + '.reading'), invalid);
  storage.setItem = (name, value) => data.set(name, value);
  const reload = await sandbox(null, undefined, storage);
  equal(reload.element('book-title').textContent, 'Echo');
  equal(typeof reload.books()[0].id, 'string');
  equal(data.get(key + '.reading'), invalid);
});

test('a stale sample tab cannot undo a reset in another tab', async () => {
  const { element: $, storage, books } = await sandbox(null);
  const other = (await sandbox(null, undefined, storage)).element;
  other('open-reset').onclick();
  other('confirm-reset').onclick();
  addBook($, '300');
  equal($('storage-warning').hidden, false);
  deepEqual(books(), []);
});

test('a failed edit keeps the draft open for retry and the original copy saved', async () => {
  const { element: $, storage, books } = await sandbox();
  const [original] = books();
  const write = storage.setItem;
  storage.setItem = () => { throw new Error('Full'); };
  $('edit').onclick();
  $('title').value = 'Revised';
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('add-dialog').open, true);
  equal($('form-error').hidden, false);
  equal($('title').value, 'Revised');
  deepEqual(books(), [original]);
  storage.setItem = write;
  $('add-form').onsubmit({ preventDefault() {} });
  equal($('add-dialog').open, false);
  deepEqual(books(), [{ ...original, title: 'Revised' }]);
});
