import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import {
  sampleStack, designFor, editBook, readStack, saveStack, resetStack, stackHeightMm,
  layoutStack, appendBook, comparison, selectSpine
} from '../web/stack.mjs';

test('the fifth sample book unlocks the pencil and leaves the saved collection alone', () => {
  const sample = sampleStack();
  equal(stackHeightMm(sample), 72);
  equal(comparison(sample), 'Mug');
  const fifth = appendBook(sample, { title: 'Lumen' });
  equal(comparison(fifth), 'Pencil');
  equal(comparison(fifth, 'Mug'), 'Mug');
  equal(comparison(sample, 'Pencil'), 'Mug');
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

test('one page has a selectable edge without changing the measurements in a tall tower', () => {
  const books = Array.from({ length: 100 }, (_, i) => ({ title: 'Volume ' + i, pages: i === 45 ? 1 : 300 }));
  const layout = layoutStack(books, 390, 410);
  const thin = layout.books[45];
  equal(thin.thickness, .06);
  equal(selectSpine(layout.books, thin.top * 2 + 3, 2), 45);
  equal(selectSpine(layout.books, thin.top * 2 + 19, 2), 44);
  equal(stackHeightMm(books) * layout.scale <= 410, true);
});
