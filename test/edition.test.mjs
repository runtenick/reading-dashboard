import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import {
  sampleStack, designFor, editBook, readStack, saveStack, resetStack, stackHeightMm,
  appendBook, bookHeightMm
} from '../web/stack.mjs';

test('the fifth sample book reaches 9 cm and leaves the saved collection alone', () => {
  const sample = sampleStack();
  equal(stackHeightMm(sample), 72);
  const fifth = appendBook(sample, { title: 'Lumen', pages: 300 });
  equal(stackHeightMm(fifth), 90);
  deepEqual(sampleStack(), sample);
});

test('legacy artwork is stable and editing a spine survives reload without changing the order or height', () => {
  let saved = '[{"title":"Orbit","pages":null},{"title":"Vale","pages":1}]';
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const old = readStack(storage);
  const design = { ...designFor(old[1], 1), symbol: 'Moon', pattern: 'Stars', color: 'Ocean' };
  const next = editBook(old, 1, { title: 'Moonrise', design });
  saveStack(storage, next, old);
  const books = readStack(storage);
  equal(stackHeightMm(books), 18.06);
  deepEqual(books[0], old[0]);
  deepEqual(designFor(books[0], 0), designFor(old[0], 0));
  deepEqual(designFor(books[1], 1), design);
  equal(books[1].title, 'Moonrise');
  throws(() => editBook(books, 1, { title: ' ', design }), RangeError);
  throws(() => editBook(books, 1, { title: 'Vale', design: { ...design, symbol: 'unknown' } }));
  throws(() => resetStack(storage, old));
  throws(() => saveStack(storage, old, old));
});

test('sample presets have fixed sizes and mock books use the requested pages', async () => {
  const { appendMockBook } = await import('../web/stack.mjs');
  for (const [preset, count, pages] of [
    ['reveal', 4, 300], ['ten', 10, 300], ['hundred', 100, 300], ['thick', 1, 2000]
  ]) {
    const books = sampleStack(preset);
    equal(books.length, count);
    equal(books.every(book => book.pages === pages), true);
    const next = appendMockBook(books, 1000);
    equal(next.length, count + 1);
    equal(next.at(-1).pages, 1000);
    equal(books.length, count);
    equal(appendBook(next, { title: 'My book', pages: 42 }).at(-1).pages, 42);
  }
  throws(() => appendMockBook([]), RangeError);
  for (const pages of ['', 0, -1, 1.5, 'abc', 10001]) {
    throws(() => appendMockBook([], pages), RangeError);
  }
  throws(() => sampleStack('unknown'), RangeError);
});

test('the 22-book scenario preserves reading order and individual thicknesses', () => {
  const books = sampleStack('reading-list');
  equal(books.length, 22);
  equal(books[0].title, 'Project Hail Mary');
  equal(books.at(-1).title, 'Iron Gold');
  equal(stackHeightMm(books), 680.76);
  equal(bookHeightMm(books[5]), 70.62);
  equal(bookHeightMm(books[10]), 5.4);
});
