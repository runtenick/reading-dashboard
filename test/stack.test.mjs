import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import { appendBook, readStack, saveStack, stackHeightMm } from '../web/stack.mjs';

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
