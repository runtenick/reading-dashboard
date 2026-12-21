import { test } from 'node:test';
import { deepEqual, equal, throws } from 'node:assert/strict';
import {
  appendBook, editBook, readStack, sampleStack, stackStats, bookStats, designFor
} from '../web/stack.mjs';

test('the 22-book stack compares a thin book and the longest book with the same average', () => {
  const books = sampleStack('reading-list');
  const stats = stackStats(books);
  equal(stats.pages, 11346);
  equal(stats.average, 11346 / 22);
  equal(stats.max, 1177);
  const thin = bookStats(books[10], stats);
  equal(thin.share.toFixed(1), '0.8');
  equal(thin.difference, -426);
  equal(thin.label, 'Shortest book');
  equal(bookStats(books[5], stats).label, 'Longest book');
});

test('empty stacks and equal lengths give meaningful comparisons, including estimates', () => {
  equal(stackStats([]).average, 0);
  const books = [{ title: 'A', pages: 300 }, { title: 'B', pages: null }];
  const stats = stackStats(books);
  equal(stats.estimates, 1);
  equal(bookStats(books[1], stats).share, 50);
  equal(bookStats(books[0], stats).label, 'Average length');
});

test('series tags survive reload and edits keep legacy artwork and position', () => {
  const design = designFor({}, 3);
  const books = appendBook(sampleStack(), { title: 'E', pages: 30, series: '  Solar  ', design });
  let value = JSON.stringify(books);
  const saved = readStack({ getItem: () => value, setItem: (_, next) => value = next });
  equal(saved[4].series, 'Solar');
  const next = editBook(saved, 4, { title: 'Sun', pages: '19', series: ' ' });
  deepEqual(next[4], { id: saved[4].id, title: 'Sun', pages: 19, design });
  deepEqual(next.slice(0, 4), saved.slice(0, 4));
  throws(() => appendBook([], { title: 'F', pages: 40, series: 'x'.repeat(81) }));
  throws(() => readStack({ getItem: () => '[{"title":"Test","pages":1,"series":false}]' }));
});
