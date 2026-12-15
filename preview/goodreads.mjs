import { bookDraft, orderStack, pageCount, seriesIndex, seriesKey } from './stack.mjs?v=bda1971d58bb15b0';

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

function splitSeries(title) {
  // Only a single trailing, numbered series is safe to remove from the title.
  const suffix = title.match(/^(.+?)\s+(?:\(([^()]*)\)|\[([^\[\]]*)\])$/);
  if (!suffix || /(?:#|book|vol(?:ume)?\.?)\s*\d+[)\]]$/i.test(suffix[1])) return { title };
  const parts = (suffix[2] ?? suffix[3]).trim().match(
    /^([^#;]+?)(?:,\s*|\s+)(?:#\s*|(?:book|vol(?:ume)?\.?)\s+#?\s*)(\d+(?:\.\d+)?)$/i
  );
  if (!parts || !parts[1].trim() || parts[1].length > 80) return { title };
  return { title: suffix[1], series: parts[1].trim(), volume: parts[2], goodreadsTitle: title };
}

function metadata(get) {
  const author = get('Author');
  const id = get('Book Id');
  const rawRating = get('My Rating');
  const rating = Number(rawRating);
  return {
    author: author || undefined,
    goodreadsId: /^[1-9]\d*$/.test(id) ? id : undefined,
    rating: /^\d+(?:\.\d+)?$/.test(rawRating) && rating > 0 && rating <= 5 ? rating : undefined
  };
}

function parseRows(text) {
  const csv = records(text.replace(/^\uFEFF/, ''));
  const header = csv.next().value?.map(name => name.trim().toLowerCase()) ?? [];
  if (!header.includes('title') || !header.includes('exclusive shelf') || new Set(header).size !== header.length) {
    throw new Error('Choose a Goodreads CSV with unique columns including Title and Exclusive Shelf.');
  }
  const rows = [];
  for (const cells of csv) {
    const get = name => cells[header.indexOf(name.toLowerCase())]?.trim() ?? '';
    const title = get('Title');
    const skip = reason => rows.push({ title, status: 'skip', reason });
    if (cells.length !== header.length) {
      skip('Wrong number of columns.');
    } else if (get('Exclusive Shelf').toLowerCase() !== 'read') {
      skip('Outside the read shelf.');
    } else {
      try {
        const isbn = isbnField(get('ISBN13')) || isbnField(get('ISBN'));
        const book = bookDraft({
          ...splitSeries(title), ...metadata(get),
          pages: get('Number of Pages'), isbn: isbn || undefined,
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

function matchBook(book, books, { titles, editions, ids }) {
  const byId = ids.get(book.goodreadsId) ?? [];
  const byIsbn = editions.get(edition(book.isbn)) ?? [];
  const byTitle = titles.get(titleKey(book)) ?? [];
  const matches = byId.length ? byId : byIsbn.length ? byIsbn : byTitle;
  const [index] = matches;
  if (matches.length > 1 || [byIsbn, byTitle].some(group => group.length && !group.includes(index))) {
    return { status: 'ambiguous', reason: 'Multiple books match in your stack.' };
  }
  if (!matches.length) return { status: 'new', fields: book };
  const saved = books[index];
  if (book.goodreadsId && saved.goodreadsId && book.goodreadsId !== saved.goodreadsId) {
    return { status: 'ambiguous', reason: 'Different Goodreads IDs.' };
  }
  if (book.isbn && saved.isbn && edition(book.isbn) !== edition(saved.isbn)) {
    return { status: 'ambiguous', reason: 'Different ISBNs.' };
  }
  if (!byId.length && !byIsbn.length && book.author && saved.author &&
      book.author.toLowerCase() !== saved.author.toLowerCase()) {
    return { status: 'ambiguous', reason: 'Same title by different authors.' };
  }
  const previous = saved.series ? saved : splitSeries(saved.title);
  if (book.series && previous.series && (seriesKey(previous.series) !== seriesKey(book.series) ||
      (previous.volume && previous.volume !== book.volume))) {
    return { status: 'ambiguous', reason: 'Different series or volume.' };
  }
  const fields = {};
  for (const key of ['pages', 'isbn', 'endDate', 'goodreadsId', 'author', 'rating']) {
    if (saved[key] == null && book[key] != null) fields[key] = book[key];
  }
  if (book.series) {
    if (!saved.series) fields.series = book.series;
    if (!saved.volume) fields.volume = book.volume;
    if (!saved.goodreadsTitle && (!saved.volume || saved.title === book.goodreadsTitle)) {
      fields.goodreadsTitle = book.goodreadsTitle;
    }
    // A previous import may have kept this exact suffix as part of the title.
    if (saved.title === book.goodreadsTitle) fields.title = book.title;
  }
  if (fields.endDate && saved.startDate && fields.endDate < saved.startDate) {
    return { status: 'skip', reason: 'Finish date precedes the saved start date.' };
  }
  if (!Object.keys(fields).length) return { status: 'skip', reason: 'Already in your stack.' };
  return { status: 'update', index, fields };
}

export function previewGoodreads(stack, text, selected, corrections = new Map()) {
  const rows = parseRows(text);
  const lookup = {
    titles: indexBooks(stack, book => titleKey(splitSeries(book.goodreadsTitle ?? book.title))),
    editions: indexBooks(stack, book => edition(book.isbn)),
    ids: indexBooks(stack, book => book.goodreadsId)
  };
  // Check the whole file before applying changes so conflicting rows cannot win by order.
  const seen = new Map();
  const tags = seriesIndex(stack);
  for (const row of rows) {
    if (!row.book) continue;
    if (row.book.series) {
      const key = seriesKey(row.book.series);
      if (!tags.has(key)) tags.set(key, { name: row.book.series });
      row.book.series = tags.get(key).name;
    }
    Object.assign(row, matchBook(row.book, stack, lookup));
    const keys = ['title:' + titleKey(row.book)];
    if (row.status === 'update') keys.push('stack:' + row.index);
    if (row.book.goodreadsId) keys.push('id:' + row.book.goodreadsId);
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
  for (const [i, row] of rows.entries()) {
    if (row.status === 'new' && !row.book.pages) {
      const pages = pageCount(corrections.get(i));
      if (!pages) {
        row.status = 'pages';
        row.rowIndex = i;
        row.reason = 'Missing or invalid pages';
        continue;
      }
      row.book.pages = pages;
    }
    if (row.status === 'new') books.push(row.book);
    if (row.status === 'update') {
      books[row.index] = { ...stack[row.index], ...row.fields };
      if (row.fields.endDate) delete books[row.index].manual;
    }
  }
  const current = books[selected];
  const ordered = orderStack(books, stack);
  return { books: ordered, rows, selectedIndex: ordered.indexOf(current) };
}
