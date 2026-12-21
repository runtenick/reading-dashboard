import { test } from 'node:test';
import { equal, deepEqual, throws } from 'node:assert/strict';
import { appendBook, readStack, editBook, readingDays, readingYear } from '../web/stack.mjs';

test('calendar dates survive storage, support partial edits and reject impossible dates', () => {
  const books = appendBook([], { title: 'Moon', pages: 81, startDate: '2024-02-29' });
  let value = JSON.stringify(books);
  const saved = readStack({ getItem: () => value, setItem: (_, next) => value = next });
  equal(saved[0].startDate, '2024-02-29');
  equal(readingDays(saved[0]), null);
  const next = editBook(saved, 0, { endDate: '2024-03-01' });
  equal(readingDays(next[0]), 2);
  equal(readingDays(editBook(next, 0, { endDate: '2024-02-29' })[0]), 1);
  for (const endDate of ['2024-02-28', '2025-02-29', '2024-04-31', '2024-1-2', 42]) {
    throws(() => editBook(saved, 0, { endDate }), RangeError);
    throws(() => readStack({ getItem: () => JSON.stringify([{ ...saved[0], endDate }]) }));
  }
});

test('year view clips overlapping spans and counts only recorded starts and finishes', () => {
  const books = [
    {}, { startDate: '2023-12-30', endDate: '2024-01-02' },
    { endDate: '2024-01-04' }, { startDate: '2024-12-31' },
    { startDate: '2025-01-01' }
  ];
  const year = readingYear(books, '2024');
  deepEqual(year.entries.map(e => e.index), [1, 2, 3]);
  equal(year.entries[0].offset, 0);
  equal(year.entries[0].days, 2);
  equal(year.entries[1].days, 1);
  equal(year.entries[2].offset, 365);
  equal(year.days, 366);
  equal(year.starts[11], 1);
  equal(year.finishes[0], 2);
  equal(year.finishes[11], 0);
});
