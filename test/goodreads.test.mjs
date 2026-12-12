import { test } from 'node:test';
import { deepEqual, equal, match, throws } from 'node:assert/strict';
import { previewGoodreads } from '../web/goodreads.mjs';
import { editBook, readStack, readingYear, saveStack } from '../web/stack.mjs';

const header = 'Title,Exclusive Shelf,Number of Pages,ISBN,ISBN13,Date Read,Date Added,My Review';
const csv = (...rows) => [header, ...rows].join('\r\n');

test('preview fills gaps in place and a second import after saving adds nothing', () => {
  const original = [
    { title: 'Moon Road', pages: 112, series: 'Night', startDate: '2024-02-01' },
    { title: 'Dawn', pages: null, endDate: '2023-12-01' }
  ];
  const file = csv(
    'Dawn,read,91,,,2024/01/01,,',
    ' moon   road ,read,230,="0123456789",="9780123456786",2024/02/29,2022/12/14,',
    'Rain,read,,,,,2024/03/15,'
  );
  const { books, rows } = previewGoodreads(original, file);
  deepEqual(rows.map(row => row.status), ['update', 'update', 'new']);
  deepEqual(rows[1].fields, { isbn: '9780123456786', endDate: '2024-02-29' });
  equal(original[0].endDate, undefined);
  equal(original[1].pages, null);
  deepEqual(books, [
    { ...original[0], isbn: '9780123456786', endDate: '2024-02-29' },
    { ...original[1], pages: 91 },
    { title: 'Rain', pages: null }
  ]);
  equal(readingYear(books, '2024').finishes[1], 1);
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  saveStack(storage, books);
  const again = previewGoodreads(readStack(storage), file);
  deepEqual(again.books, books);
  deepEqual(again.rows.map(row => row.status), ['skip', 'skip', 'skip']);
  equal(editBook(books, 0, { title: 'Moonlit Road' })[0].isbn, books[0].isbn);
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
    'Late,read,,,,2025/02/29,,', 'Short,read', 'Valid,read,,="",="",,,'
  ));
  deepEqual(books, [{ title: 'Valid', pages: null }]);
  [/shelf/i, /title/i, /pages/i, /date/i, /columns/i].forEach((reason, i) => {
    equal(rows[i].status, 'skip');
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
