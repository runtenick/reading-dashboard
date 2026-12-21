import { test } from 'node:test';
import { deepEqual, equal, match, notEqual, throws } from 'node:assert/strict';
import {
  designFor, editBook, moveBook, readBookmarks, readStack, recordMilestone, saveStack
} from '../web/stack.mjs';
import { previewGoodreads } from '../web/goodreads.mjs';

const key = 'reading-dashboard.stack.v1';
const reading = key + '.reading';
const copy = { title: 'Echo', pages: 100, isbn: '9780123456786' };

function library(finished, bookmarks) {
  const data = new Map([[key + '.milestone', '40']]);
  if (finished) data.set(key, JSON.stringify(finished));
  if (bookmarks) data.set(reading, JSON.stringify(bookmarks));
  return {
    data,
    getItem: name => data.get(name) ?? null,
    setItem: (name, value) => data.set(name, value)
  };
}

test('opening an older library gives every copy a permanent ID and preserves the whole library', () => {
  const finished = [
    { ...copy, startDate: '2025-02-01', endDate: '2025-02-10', rating: 4, goodreadsId: '123' },
    { ...copy, manual: true, design: designFor({}, 2) }
  ];
  const bookmarks = [
    { ...copy, currentPage: 12, mark: 2, active: true, design: designFor({}, 1) },
    { ...copy, percent: 35.75, mark: 1, series: 'Sound', volume: '2' }
  ];
  const storage = library(finished, bookmarks);
  const stack = readStack(storage);
  const shelf = readBookmarks(storage);
  const all = [...stack, ...shelf];
  for (const book of all) match(book.id, /\S/);
  equal(new Set(all.map(book => book.id)).size, 4);
  deepEqual(all.map(({ id, ...fields }) => fields), [...finished, ...bookmarks]);
  equal(recordMilestone(storage, 0), 3);
  storage.setItem = () => { throw new Error('Read only'); };
  deepEqual(readStack(storage), stack);
  deepEqual(readBookmarks(storage), shelf);
});

test('edits, manual moves and matched Goodreads rows keep the saved copy ID', () => {
  const storage = library();
  saveStack(storage, [copy, copy]);
  const original = readStack(storage);
  const [first, second] = original.map(book => book.id);
  notEqual(first, second);
  const edited = editBook(original, 1, { title: 'Lake', isbn: undefined });
  const moved = moveBook(edited, 1, 0);
  const file = 'Title,Exclusive Shelf,Number of Pages,My Rating\nEcho,read,100,4\nNew,read,80,3';
  const preview = previewGoodreads(moved, file);
  saveStack(storage, preview.books, original);
  const saved = readStack(storage);
  deepEqual(saved.map(b => b.title), ['Lake', 'Echo', 'New']);
  deepEqual(saved.slice(0, 2).map(b => b.id), [second, first]);
  equal(saved[1].rating, 4);
  equal(new Set(saved.map(b => b.id)).size, 3);
  match(saved[2].id, /\S/);
});

test('invalid data and failed migrations leave the affected list recoverable', () => {
  for (const invalid of [{ id: '' }, { id: 1 }, { id: null }, { pages: -1 }]) {
    const storage = library([copy, { ...copy, ...invalid }]);
    const before = new Map(storage.data);
    throws(() => readStack(storage));
    deepEqual(storage.data, before);
  }
  const storage = library([copy], [{ ...copy, currentPage: 101 }]);
  const before = new Map(storage.data);
  throws(() => readBookmarks(storage));
  storage.setItem = () => { throw new Error('Full'); };
  throws(() => readStack(storage), /Full/);
  deepEqual(storage.data, before);
});

test('a stale migration cannot overwrite a newer stack', () => {
  const storage = library([copy]);
  const newer = JSON.stringify([{ ...copy, pages: 200 }]);
  const get = storage.getItem;
  storage.getItem = name => {
    const value = get(name);
    if (name === key) storage.data.set(key, newer);
    return value;
  };
  throws(() => readStack(storage), /changed/);
  equal(get(key), newer);
});

test('an existing ID survives a partial upgrade and duplicate IDs block writes', () => {
  const known = { ...copy, id: 'known', series: 'Sound #2' };
  const storage = library([known, copy]);
  const books = readStack(storage);
  deepEqual(JSON.parse(storage.getItem(key))[0], known);
  notEqual(books[1].id, known.id);
  const before = storage.getItem(key);
  throws(() => saveStack(storage, [known, known], books), /duplicate/);
  equal(storage.getItem(key), before);
  const corrupt = library([known, known, copy]);
  const original = corrupt.getItem(key);
  throws(() => readStack(corrupt), /duplicate/);
  equal(corrupt.getItem(key), original);
});

test('an interrupted finish with the same ID in both lists preserves both copies for recovery', () => {
  const book = { ...copy, id: 'echo' };
  const storage = library([book], [{ ...book, percent: 100 }]);
  const before = new Map(storage.data);
  throws(() => readBookmarks(storage), /Duplicate/);
  deepEqual(storage.data, before);
});
