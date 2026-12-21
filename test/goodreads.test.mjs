import { test } from 'node:test';
import { deepEqual, equal, match, throws } from 'node:assert/strict';
import { previewGoodreads } from '../web/goodreads.mjs';
import { appendBook, canMove, moveBook, editBook, readStack, readingYear, saveStack } from '../web/stack.mjs';

const header = 'Title,Exclusive Shelf,Number of Pages,ISBN,ISBN13,Date Read,Date Added,My Review';
const csv = (...rows) => [header, ...rows].join('\r\n');

test('preview fills gaps and sorts by finish date and a second import after saving adds nothing', () => {
  const original = [
    { title: 'Moon Road', pages: 112, series: 'Night', startDate: '2024-02-01' },
    { title: 'Dawn', pages: null, endDate: '2023-12-01' }
  ];
  const file = csv(
    'Dawn,read,91,,,2024/01/01,,',
    ' moon   road ,read,230,="0123456789",="9780123456786",2024/02/29,2022/12/14,',
    'Rain,read,14,,,,2024/03/15,'
  );
  const { books, rows } = previewGoodreads(original, file);
  deepEqual(rows.map(row => row.status), ['update', 'update', 'new']);
  deepEqual(rows[1].fields, { isbn: '9780123456786', endDate: '2024-02-29' });
  equal(original[0].endDate, undefined);
  equal(original[1].pages, null);
  deepEqual(books, [
    { title: 'Rain', pages: 14 },
    { ...original[1], pages: 91 },
    { ...original[0], isbn: '9780123456786', endDate: '2024-02-29' }
  ]);
  equal(readingYear(books, '2024').finishes[1], 1);
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const imported = saveStack(storage, books);
  const again = previewGoodreads(readStack(storage), file);
  deepEqual(again.books, imported);
  deepEqual(again.rows.map(row => row.status), ['skip', 'skip', 'skip']);
  equal(editBook(books, 2, { title: 'Moonlit Road' })[2].isbn, '9780123456786');
});

test('Goodreads quoting, multiline reviews, missing dates and duplicate rows', () => {
  const row = '"Snow, ""Falling""",read,215,"=""0123456789""","=""""",,2025/03/20,"first\nsecond"';
  const { books, rows } = previewGoodreads([], '\uFEFF' + csv(row, row) + '\r\n');
  deepEqual(books, [{ title: 'Snow, "Falling"', isbn: '0123456789', pages: 215 }]);
  equal(rows[1].status, 'skip');
  match(rows[1].reason, /duplicate/i);
  const renamed = editBook(books, 0, { title: 'Snow' });
  deepEqual(previewGoodreads(renamed, csv('Other,read,,,9780123456786,2022/03/18,,')).books,
    [{ ...renamed[0], endDate: '2022-03-18' }]);
});

test('ambiguous matches and incompatible dates leave the stack untouched', () => {
  const stack = [
    { title: 'Lake', pages: 31 }, { title: 'Lake', pages: 72 },
    { title: 'Hill', pages: 46, isbn: '9780123456786' },
    { title: 'Cloud', pages: null, startDate: '2025-01-02' }
  ];
  const { books, rows } = previewGoodreads(stack, csv(
    'Lake,read,,,,2023/11/11,,',
    'Hill,read,,,9780123456793,2023/11/11,,',
    'Cloud,read,,,,2025/01/01,,',
    'Mist,read,180,,,2020/01/01,,',
    'Mist,read,200,,,2021/01/01,,'
  ));
  deepEqual(books, stack);
  deepEqual(rows.map(row => row.status), ['ambiguous', 'ambiguous', 'skip', 'ambiguous', 'ambiguous']);
  match(rows[2].reason, /start date/i);
});

test('unsupported rows explain why and do not block later books', () => {
  const { books, rows } = previewGoodreads([], csv(
    'Next,to-read,,,,,,', ',read,,,,,,', 'Long,read,10001,,,,,',
    'Late,read,,,,2025/02/29,,', 'Short,read', 'Valid,read,23,="",="",,,'
  ));
  deepEqual(books, [{ title: 'Valid', pages: 23 }]);
  [/shelf/i, /title/i, /pages/i, /date/i, /columns/i].forEach((reason, i) => {
    equal(rows[i].status, i === 2 ? 'pages' : 'skip');
    match(rows[i].reason, reason);
  });
  throws(() => previewGoodreads([], 'Title,Date Added\nA,B'), /Exclusive Shelf/);
  throws(() => previewGoodreads([], csv('"unclosed')), /quot/i);
});

test('two rows cannot update the same book by different identifiers', () => {
  const stack = [{ title: 'The Clearing', pages: null, isbn: '9780123456786' }];
  const { books, rows } = previewGoodreads(stack, csv(
    'The Clearing,read,91,,,2024/03/15,,',
    'Clearing,read,210,,9780123456786,2024/04/12,,'
  ));
  deepEqual(books, stack);
  deepEqual(rows.map(row => row.status), ['ambiguous', 'ambiguous']);
});

test('only the exclusive read shelf qualifies, even with other shelves, counts or dates', () => {
  const file = [
    'Read Count,Exclusive Shelf,Bookshelves,Title,Date Read,Number of Pages',
    '1,to-read,read,Tomorrow,2024/01/02,50',
    '1,currently-reading,,Today,,50',
    '1,did-not-finish,,Stopped,,50',
    '1,favorites,,Next,,50',
    '0, READ ,favorites,Yesterday,,50'
  ].join('\n');
  deepEqual(previewGoodreads([], file).books, [{ title: 'Yesterday', pages: 50 }]);
});

test('only book metadata survives import, edits and a reimport with a different title', () => {
  const file = [
    'Exclusive Shelf,Book ID,Title,Author,My Rating,Private Notes,My Review,Original Publication Year,Number of Pages',
    'read,100,"Beacon (Islands, #1.5)",A. Vale,3.75,private,review,1989,60'
  ].join('\n');
  const { books } = previewGoodreads([], file);
  deepEqual(books, [{
    title: 'Beacon', pages: 60, author: 'A. Vale', rating: 3.75,
    series: 'Islands', volume: '1.5', goodreadsId: '100', goodreadsTitle: 'Beacon (Islands, #1.5)'
  }]);
  const edited = editBook([{ ...books[0], id: 'beacon' }], 0, { title: 'Lantern', pages: 81 });
  const saved = readStack({ getItem: () => JSON.stringify(edited) });
  deepEqual(saved, [{ ...books[0], id: 'beacon', title: 'Lantern', pages: 81 }]);
  deepEqual(previewGoodreads(saved, file.replace('Beacon', 'Light').replace('3.75', '4')).books, saved);
  equal(editBook(saved, 0, { series: '' })[0].volume, undefined);
});

test('extracts clear series suffixes, leaves collections and subtitles alone', () => {
  for (const suffix of ['(Orbit, #2)', '(Orbit # 2)', '[Orbit, Book 2]', '(Orbit, Vol. 2)', '(Orbit, volume #2)']) {
    const file = 'Title,Exclusive Shelf\n"Light ' + suffix + '",read';
    const old = [{ title: 'Light ' + suffix, pages: 70 }];
    const { books } = previewGoodreads(old, file);
    deepEqual(books, [{ title: 'Light', pages: 70, series: 'Orbit', volume: '2', goodreadsTitle: old[0].title }]);
    deepEqual(previewGoodreads(books, file).books, books);
  }
  for (const suffix of ['(Revised)', '(Orbit, #1-3)', '(Orbit, #1; Sea, #2)', '(Orbit, #1) (Sea, #3)']) {
    const title = 'Light ' + suffix;
    deepEqual(previewGoodreads([], 'Title,Exclusive Shelf,Number of Pages\n"' + title + '",read,60').books, [{ title, pages: 60 }]);
  }
});

test('invalid optional metadata stays unset and IDs, authors and ISBNs cannot silently conflict', () => {
  const header = 'Title,Exclusive Shelf,Book Id,Author,My Rating,ISBN13\n';
  const empty = previewGoodreads([], header + 'A,read,bad,,0,\nB,read,,,6,\nC,read,,,oops,');
  deepEqual(empty.rows.map(row => row.book), ['A', 'B', 'C'].map(title => ({ title, pages: null })));
  const stack = [{ title: 'Moon', pages: null, author: 'A', goodreadsId: '10', isbn: '9780123456786' }];
  for (const row of ['Moon,read,11,A,5,', 'Moon,read,,B,4,', 'Sun,read,10,A,4,9780123456793']) {
    const preview = previewGoodreads(stack, header + row);
    deepEqual(preview.books, stack);
    equal(preview.rows[0].status, 'ambiguous');
  }
  const conflict = previewGoodreads([], header + 'A,read,31,,3,\nB,read,31,,4,');
  deepEqual(conflict.books, []);
});

test('later imports interleave older finishes and keep the selected book through a date update', () => {
  const stack = [
    { title: 'Undated', pages: null },
    { title: 'Selected', pages: 82, series: 'Islands' },
    { title: 'Recent', pages: 140, endDate: '2025-03-19' }
  ];
  const file = [
    'Date Read,Title,Exclusive Shelf,Number of Pages',
    '2025/03/20,Newest,read,20',
    '2025/03/01,"Selected (Islands, #2)",read,82',
    ',Unknown,read,38',
    '2025/01/10,Older,read,88'
  ].join('\n');
  const { books, selectedIndex } = previewGoodreads(stack, file, 1);
  deepEqual(books.map(b => b.title), ['Undated', 'Unknown', 'Older', 'Selected', 'Recent', 'Newest']);
  equal(books[selectedIndex].title, 'Selected');
  equal(books[selectedIndex].volume, '2');
  deepEqual(previewGoodreads(books, file).books, books);
});

test('a shared title cannot merge different numbered volumes or series', () => {
  const stack = [{ title: 'Stories', pages: 120, series: 'Orbit', volume: '1' }];
  for (const suffix of ['(Orbit, #2)', '(Moon, #1)']) {
    const file = 'Title,Exclusive Shelf,Date Read\n"Stories ' + suffix + '",read,2025/01/01';
    const { books, rows } = previewGoodreads(stack, file);
    deepEqual(books, stack);
    equal(rows[0].status, 'ambiguous');
  }
});

test('correct or skip missing and invalid counts without duplicating corrected books', () => {
  const file = csv('First,read,123,,,,,', 'Second,read,,,,,,', 'Third,read,0,,,,,');
  const preview = previewGoodreads([], file);
  deepEqual(preview.rows.map(row => row.status), ['new', 'pages', 'pages']);
  deepEqual(preview.books, [{ title: 'First', pages: 123 }]);
  const { books } = previewGoodreads([], file, -1, new Map([[1, '75'], [2, '-4']]));
  deepEqual(books, [...preview.books, { title: 'Second', pages: 75 }]);
  deepEqual(previewGoodreads(books, file).books, books);
});

test('legacy numbered tags match new imports without repeating the suffix', () => {
  const saved = readStack({ getItem: () => JSON.stringify([
    { id: 'moon', title: 'Moon', pages: 70, series: 'Night Sky #1.5' }
  ]) });
  const { books } = previewGoodreads(saved, csv('"Sun (night  SKY, #2)",read,50,,,,,'));
  deepEqual(books.map(b => [b.series, b.volume]), [['Night Sky', '1.5'], ['Night Sky', '2']]);
});

test('undated imports can trade places between dated books until a date locks them', () => {
  const { books } = previewGoodreads([], csv('A,read,100,,,,,', 'B,read,200,,,,,',
    'Early,read,120,,,2025/01/01,,', 'Late,read,140,,,2025/03/01,,'));
  const titles = stack => stack.map(b => b.title);
  const pair = moveBook(moveBook(books, 0, 2), 0, 2);
  deepEqual(titles(pair), ['Early', 'A', 'B', 'Late']);
  const reversed = moveBook(pair, 2, 1);
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_, value) => saved = value };
  const savedOrder = saveStack(storage, reversed);
  const more = appendBook(readStack(storage), { title: 'Extra', pages: 70 });
  saveStack(storage, more, savedOrder);
  deepEqual(titles(readStack(storage)), ['Early', 'B', 'A', 'Late', 'Extra']);
  const start = editBook(more, 1, { startDate: '2025-04-01' });
  deepEqual(titles(start), ['Early', 'A', 'Late', 'Extra', 'B']);
  const imported = previewGoodreads(start, csv('A,read,100,,,2024/11/01,,'), 2);
  deepEqual(titles(imported.books), ['A', 'Early', 'Late', 'Extra', 'B']);
  equal(imported.selectedIndex, 2);
  for (const i of [1, 4]) throws(() => moveBook(imported.books, i, 0), RangeError);
  const cleared = editBook(imported.books, 4, { startDate: '' });
  equal(canMove(cleared[0]), true);
  equal(moveBook(cleared, 0, 4).at(-1).title, 'B');
  equal(moveBook(reversed, 2, 0)[0].title, 'A');
});
