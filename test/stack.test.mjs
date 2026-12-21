import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import { readBookmarks, saveBookmarks, deleteBook, readingYear, appendBook, readStack, resetStack, saveStack, stackHeightMm } from '../web/stack.mjs';

test('five 300-page books stack to 90 mm', () => {
  let books = [];
  for (let i = 1; i <= 5; i++) books = appendBook(books, { title: 'Book ' + i, pages: '300' });
  equal(stackHeightMm(books), 90);
});

test('a legacy blank page count keeps its estimate and a long book adds more height', () => {
  const first = readStack({ getItem: () => '[{"id":"paper","title":"Paper Moons","pages":null}]' });
  deepEqual(first, [{ id: 'paper', title: 'Paper Moons', pages: null }]);
  equal(stackHeightMm(first), 18);
  const stack = appendBook(first, { title: 'Quiet Orbit', pages: '700' });
  equal(stackHeightMm(stack), 60);
  equal(first.length, 1);
});

test('empty titles and invalid page counts cannot add a book', () => {
  throws(() => appendBook([], { title: '  ', pages: '' }), RangeError);
  for (const pages of [undefined, null, '', ' ', '0', '1.2', '-20', '10001', 'many']) {
    throws(() => appendBook([], { title: 'Test', pages }), RangeError);
  }
});

test('a fresh browser stack is empty and reads saved books in order', () => {
  const map = new Map();
  const storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  deepEqual(readStack(storage), []);
  const stack = appendBook(appendBook([], { title: 'First', pages: '24' }), { title: 'Second', pages: '80' });
  const saved = saveStack(storage, stack);
  deepEqual(readStack(storage), saved);
});

test('unreadable saved data is reported rather than silently replaced', () => {
  throws(() => readStack({ getItem: () => 'not JSON' }));
  throws(() => readStack({ getItem: () => '[{"title":"Test","pages":-1}]' }));
});

test('adding a book leaves unreadable data untouched even if it changed after load', () => {
  let saved = '[]';
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const next = appendBook(readStack(storage), { title: 'River Glass', pages: 12 });
  for (const invalid of ['broken', '[{"title":"Test","pages":{}}]', '[{"title":"Test"}]']) {
    saved = invalid;
    throws(() => saveStack(storage, next));
    equal(saved, invalid);
  }
});

test('the original browser key and page estimates survive adding another book', () => {
  const key = 'reading-dashboard.stack.v1';
  const map = new Map([[key, '[{"title":"First","pages":null}]']]);
  const storage = { getItem: name => map.get(name) ?? null, setItem: (name, value) => map.set(name, value) };
  saveStack(storage, appendBook(readStack(storage), { title: 'Second', pages: '200' }));
  deepEqual(JSON.parse(map.get(key)).map(({ id, ...book }) => book), [{ title: 'First', pages: null }, { title: 'Second', pages: 200 }]);
});

test('reset clears only the saved stack and the next book starts a fresh pile', () => {
  const data = new Map([['theme', 'dark']]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const books = appendBook([], { title: 'Moon', pages: '1500' });
  const saved = saveStack(storage, books);
  resetStack(storage, saved);
  deepEqual(readStack(storage), []);
  equal(data.get('theme'), 'dark');
  saveStack(storage, appendBook(readStack(storage), { title: 'Sun', pages: 14 }));
  deepEqual(readStack(storage).map(({ id, ...book }) => book), [{ title: 'Sun', pages: 14 }]);
});

test('reset protects unreadable books and changes made in another tab', () => {
  for (const value of ['broken', '[{"title":"Another book","pages":null}]']) {
    let saved = value;
    const storage = { getItem: () => saved, removeItem: () => { saved = null; } };
    throws(() => resetStack(storage, [{ title: 'Moon', pages: null }]));
    equal(saved, value);
  }
});

test('delete targets one copy, updates History and height, and preserves the original for Undo', () => {
  const first = { id: 'first', title: 'Echo', pages: 100, endDate: '2025-01-02', series: 'Sound', volume: '1' };
  const second = { id: 'second', title: 'Echo', pages: 200, endDate: '2025-02-02' };
  const original = [first, second];
  let saved = JSON.stringify(original);
  const storage = { getItem: () => saved, setItem: (key, value) => saved = value };
  const remaining = deleteBook(original, 0);
  saveStack(storage, remaining, original);
  deepEqual(readStack(storage), [second]);
  equal(stackHeightMm(remaining), 12);
  deepEqual(readingYear(remaining, 2025).finishes.slice(0, 2), [0, 1]);
  saveStack(storage, original, remaining);
  deepEqual(readStack(storage), [first, second]);
  equal(stackHeightMm(original), 18);
  saveStack(storage, deleteBook(remaining, 0));
  deepEqual(readStack(storage, null), []);
  throws(() => deleteBook(original, -1), RangeError);
});

test('unreadable bookmarks block changes to Currently reading without blocking the stack', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  };
  const book = { id: 'lake', title: 'Lake', pages: 100, currentPage: 25 };
  saveBookmarks(storage, [book], []);
  const [key] = data.keys();
  for (const page of [101, -1, 0.1, null, '2']) {
    const invalid = [{ ...book, currentPage: page }];
    throws(() => saveBookmarks(storage, invalid, [book]));
    deepEqual(readBookmarks(storage), [book]);
    const raw = JSON.stringify(invalid);
    data.set(key, raw);
    throws(() => readBookmarks(storage));
    throws(() => saveBookmarks(storage, [], [book]));
    saveStack(storage, [{ title: 'Other', pages: 60 }]);
    equal(data.get(key), raw);
    equal(readStack(storage).length, 1);
    data.set(key, JSON.stringify([book]));
  }
});

test('GitHub Pages keeps the development stack separate from personal reading data', async t => {
  const data = new Map([
    ['reading-dashboard.stack.v1', '[{"title":"Personal","pages":30}]'],
    ['reading-dashboard.stack.v1.reading', '[{"title":"Private","pages":30,"currentPage":4}]'],
    ['reading-dashboard.stack.v1.milestone', '40'],
    ['reading-dashboard.preview.pr5.v1.reading', '[{"title":"Test","pages":20,"percent":50}]'],
    ['reading-dashboard.preview.pr5.v1', '[{"title":"Test","pages":20}]']
  ]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  const personal = [...data].filter(([key]) => key.startsWith('reading-dashboard.stack.v1'));
  globalThis.location = new URL('https://runtenick.github.io/reading-dashboard/');
  t.after(() => { delete globalThis.location; });
  const dev = await import('../web/stack.mjs?pages');
  equal(dev.readStack(storage)[0].title, 'Test');
  equal(typeof dev.readBookmarks(storage)[0].id, 'string');
  dev.resetStack(storage, dev.readStack(storage));
  deepEqual(dev.readStack(storage), []);
  for (const [key, value] of personal) equal(data.get(key), value);
  equal(readStack(storage)[0].title, 'Personal');
});
