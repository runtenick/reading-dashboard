import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import { layoutStack, appendBook, readStack, resetStack, saveStack, stackHeightMm } from '../web/stack.mjs';

test('five 300-page books stack to the height of the 90 mm mug', () => {
  let books = [];
  for (let i = 1; i <= 5; i++) books = appendBook(books, { title: 'Book ' + i, pages: '300' });
  equal(stackHeightMm(books), 90);
});

test('a blank page count is marked as an estimate and a long book adds more height', () => {
  const first = appendBook([], { title: '  Paper Moons  ', pages: '' });
  deepEqual(first, [{ title: 'Paper Moons', pages: null }]);
  equal(stackHeightMm(first), 18);
  const stack = appendBook(first, { title: 'Quiet Orbit', pages: '700' });
  equal(stackHeightMm(stack), 60);
  equal(first.length, 1);
});

test('empty titles and invalid page counts cannot add a book', () => {
  throws(() => appendBook([], { title: '  ', pages: '' }), RangeError);
  for (const pages of ['0', '1.2', '-20', '10001', 'many']) {
    throws(() => appendBook([], { title: 'Test', pages }), RangeError);
  }
});

test('a fresh browser stack is empty and reads saved books in order', () => {
  const map = new Map();
  const storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  deepEqual(readStack(storage), []);
  const stack = appendBook(appendBook([], { title: 'First', pages: '' }), { title: 'Second', pages: '80' });
  saveStack(storage, stack);
  deepEqual(readStack(storage), stack);
});

test('unreadable saved data is reported rather than silently replaced', () => {
  throws(() => readStack({ getItem: () => 'not JSON' }));
  throws(() => readStack({ getItem: () => '[{"title":"Test","pages":-1}]' }));
});

test('adding a book leaves unreadable data untouched even if it changed after load', () => {
  let saved = '[]';
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const next = appendBook(readStack(storage), { title: 'River Glass' });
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
  deepEqual(JSON.parse(map.get(key)), [{ title: 'First', pages: null }, { title: 'Second', pages: 200 }]);
});

test('the pile and mug zoom out together when the next book reaches the top', () => {
  const books = Array(5).fill({ title: 'Wind', pages: null });
  const atMug = layoutStack(books, 360, 420);
  equal(atMug.scale, 1);
  equal(atMug.books.at(-1).top, -90);
  const tall = layoutStack(Array(50).fill(books[0]), 360, 420);
  equal(tall.books.at(-1).top, -900);
  equal(tall.scale < 1, true);
  equal((900 + 36) * tall.scale <= 420, true);
});

test('the camera levels out as the pile crosses successive mug heights', () => {
  const view = pages => layoutStack([{ title: 'Light', pages }], 390, 400);
  equal(view(1499).levels, 0);
  equal(view(1500).levels, 1);
  equal(view(3000).levels, 2);
  equal(view(3000).pitch < view(1500).pitch, true);
  equal(view(1500).pitch < view(1499).pitch, true);
});

test('reset clears only the saved stack and the next book starts a fresh pile', () => {
  const data = new Map([['theme', 'dark']]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const books = appendBook([], { title: 'Moon', pages: '1500' });
  saveStack(storage, books);
  resetStack(storage, books);
  deepEqual(readStack(storage), []);
  equal(data.get('theme'), 'dark');
  saveStack(storage, appendBook(readStack(storage), { title: 'Sun' }));
  deepEqual(readStack(storage), [{ title: 'Sun', pages: null }]);
});

test('reset protects unreadable books and changes made in another tab', () => {
  for (const value of ['broken', '[{"title":"Another book","pages":null}]']) {
    let saved = value;
    const storage = { getItem: () => saved, removeItem: () => { saved = null; } };
    throws(() => resetStack(storage, [{ title: 'Moon', pages: null }]));
    equal(saved, value);
  }
});
