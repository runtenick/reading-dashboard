import { appendBook } from './stack.mjs?v=edd31e06f1801a09';

// Consume one complete field and its delimiter. A quoted review can span lines.
function* records(text) {
  const field = /(?:"((?:[^"]|"")*)"|(="[^"]*"|[^,\r\n"]*))(,|\r\n?|\n|$)/y;
  let row = [];
  while (field.lastIndex < text.length) {
    const match = field.exec(text);
    if (!match) throw new Error('Invalid CSV quoting. Choose the original Goodreads export.');
    const [, quoted, plain, separator] = match;
    row.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
    if (separator === ',' && field.lastIndex < text.length) continue;
    if (separator === ',') row.push('');
    if (row.some(value => value.trim())) yield row;
    row = [];
  }
}

function isbnField(value) {
  return value.replace(/^="(.*)"$/, '$1').replace(/[\s-]/g, '').toUpperCase();
}

// Compare ISBN-10 with the equivalent ISBN-13, which has a different check digit.
function edition(isbn) {
  if (isbn?.length !== 10) return isbn;
  const prefix = '978' + isbn.slice(0, 9);
  let sum = 0;
  for (let i = 0; i < prefix.length; i++) sum += Number(prefix[i]) * (i % 2 ? 3 : 1);
  return prefix + (10 - sum % 10) % 10;
}

function titleKey(book) {
  return book.title.normalize().trim().replace(/\s+/g, ' ').toLowerCase();
}

function parseRows(text) {
  const csv = records(text.replace(/^\uFEFF/, ''));
  const header = csv.next().value?.map(name => name.trim()) ?? [];
  if (!header.includes('Title') || !header.includes('Exclusive Shelf') || new Set(header).size !== header.length) {
    throw new Error('Choose a Goodreads CSV with unique columns including Title and Exclusive Shelf.');
  }
  const rows = [];
  for (const cells of csv) {
    const get = name => cells[header.indexOf(name)]?.trim() ?? '';
    const title = get('Title');
    const skip = reason => rows.push({ title, status: 'skip', reason });
    if (cells.length !== header.length) {
      skip('Wrong number of columns.');
    } else if (get('Exclusive Shelf').toLowerCase() !== 'read') {
      skip('Outside the read shelf.');
    } else {
      try {
        const isbn = isbnField(get('ISBN13')) || isbnField(get('ISBN'));
        const [book] = appendBook([], {
          title, pages: get('Number of Pages'), isbn: isbn || undefined,
          endDate: get('Date Read').replaceAll('/', '-')
        });
        rows.push({ title, book });
      } catch (error) {
        skip(error.message);
      }
    }
  }
  return rows;
}

function indexBooks(books, keyFor) {
  const index = new Map();
  books.forEach((book, i) => {
    const key = keyFor(book);
    if (!key) return;
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(i);
  });
  return index;
}

function matchBook(book, books, titles, editions) {
  const byIsbn = editions.get(edition(book.isbn)) ?? [];
  const byTitle = titles.get(titleKey(book)) ?? [];
  const matches = byIsbn.length ? byIsbn : byTitle;
  if (matches.length > 1 || (byIsbn.length && byTitle.length && !byTitle.includes(matches[0]))) {
    return { status: 'ambiguous', reason: 'Multiple books match in your stack.' };
  }
  if (!matches.length) return { status: 'new', fields: book };
  const index = matches[0];
  const saved = books[index];
  if (!byIsbn.length && book.isbn && saved.isbn) {
    return { status: 'ambiguous', reason: 'Same title with a different ISBN.' };
  }
  const fields = {};
  for (const key of ['pages', 'isbn', 'endDate']) {
    if (saved[key] == null && book[key] != null) fields[key] = book[key];
  }
  if (fields.endDate && saved.startDate && fields.endDate < saved.startDate) {
    return { status: 'skip', reason: 'Finish date precedes the saved start date.' };
  }
  if (!Object.keys(fields).length) return { status: 'skip', reason: 'Already in your stack.' };
  return { status: 'update', index, fields };
}

export function previewGoodreads(stack, text) {
  const rows = parseRows(text);
  const titles = indexBooks(stack, titleKey);
  const editions = indexBooks(stack, book => edition(book.isbn));
  // Check the whole file before applying changes so conflicting rows cannot win by order.
  const seen = new Map();
  for (const row of rows) {
    if (!row.book) continue;
    Object.assign(row, matchBook(row.book, stack, titles, editions));
    const keys = ['title:' + titleKey(row.book)];
    if (row.status === 'update') keys.push('stack:' + row.index);
    if (row.book.isbn) keys.push('isbn:' + edition(row.book.isbn));
    for (const key of keys) {
      const first = seen.get(key);
      if (!first) {
        seen.set(key, row);
      } else if (JSON.stringify(first.book) === JSON.stringify(row.book)) {
        row.status = 'skip';
        row.reason = 'Duplicate row in this file.';
      } else {
        first.status = row.status = 'ambiguous';
        first.reason = row.reason = 'Conflicting entries in this file.';
      }
    }
  }
  const books = stack.slice();
  for (const row of rows) {
    if (row.status === 'new') books.push(row.book);
    if (row.status === 'update') books[row.index] = { ...stack[row.index], ...row.fields };
  }
  return { books, rows };
}
