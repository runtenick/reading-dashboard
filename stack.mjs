export const DEFAULT_PAGES = 300;
export const STORAGE_KEY = globalThis.location?.hostname === 'runtenick.github.io'
  ? 'reading-dashboard.preview.pr5.v1'
  : 'reading-dashboard.stack.v1';
// Use integer micrometers so tests and comparisons do not depend on rounding.
const MICROMETERS_PER_PAGE = 60;

export function bookHeightMm(book) {
  return ((book.pages ?? DEFAULT_PAGES) * MICROMETERS_PER_PAGE) / 1000;
}

export function stackHeightMm(books) {
  return stackStats(books).pages * MICROMETERS_PER_PAGE / 1000;
}

// Artwork width as a percentage of the object's height.
export const milestones = [
  { name: 'Coffee mug', cm: 10, width: 95.8, src: './model-mug.webp?v=c8598d9d7161009a' },
  { name: 'Rubber duck', cm: 15, width: 98.9, src: './model-duck.webp?v=c8598d9d7161009a' },
  { name: 'Garden gnome', cm: 25, width: 44.3, src: './model-gnome.webp?v=c8598d9d7161009a' },
  { name: 'Sitting cat', cm: 40, width: 59.4, src: './model-cat.webp?v=c8598d9d7161009a' },
  { name: 'Penguin', cm: 60, width: 52, src: './model-penguin.webp?v=c8598d9d7161009a' },
  { name: 'Baseball bat', cm: 85, width: 8.7, src: './model-bat.webp?v=c8598d9d7161009a' },
  { name: 'Flamingo', cm: 120, width: 49.4, src: './model-flamingo.webp?v=c8598d9d7161009a' },
  { name: 'Standing reader', cm: 170, width: 37.5, src: './model-reader.webp?v=c8598d9d7161009a' },
  { name: 'Library ladder', cm: 200, width: 23.1, src: './model-ladder.webp?v=c8598d9d7161009a' },
  { name: 'Ostrich', cm: 250, width: 33.7, src: './model-ostrich.webp?v=c8598d9d7161009a' },
  { name: 'Longboard surfboard', cm: 305, width: 17.7, src: './model-surfboard.webp?v=c8598d9d7161009a' },
  { name: 'Street lamp', cm: 400, width: 13.6, src: './model-lamp.webp?v=c8598d9d7161009a' },
  { name: 'Giraffe', cm: 550, width: 36.3, src: './model-giraffe.webp?v=c8598d9d7161009a' },
  { name: 'Italian cypress', cm: 1000, width: 22, src: './model-cypress.webp?v=c8598d9d7161009a' }
];

// Each reward includes all shorter objects. Keep just the tallest earned height.
export const REWARD_KEY = STORAGE_KEY + '.milestone';
export function milestoneIndex(cm) {
  return Math.max(0, milestones.findLastIndex(object => object.cm <= cm));
}

export function recordMilestone(storage, current) {
  const best = Number(storage.getItem(REWARD_KEY));
  const earned = milestones.findIndex(object => object.cm === best);
  if (current > Math.max(0, earned)) storage.setItem(REWARD_KEY, String(milestones[current].cm));
  return Math.max(current, earned);
}

export function stackStats(books) {
  let pages = 0, estimates = 0, min = Infinity, max = 0;
  for (const book of books) {
    const length = book.pages ?? DEFAULT_PAGES;
    if (book.pages === null) estimates++;
    pages += length;
    max = Math.max(max, length);
    min = Math.min(min, length);
  }
  return { pages, estimates, min, max, average: books.length ? pages / books.length : 0 };
}

export function bookStats(book, stats) {
  const pages = book.pages ?? DEFAULT_PAGES;
  const difference = Math.round(pages - stats.average);
  let label = 'Average length';
  if (stats.min !== stats.max) {
    if (pages === stats.min) label = 'Shortest book';
    else if (pages === stats.max) label = 'Longest book';
    else if (difference < 0) label = 'Below average';
    else if (difference > 0) label = 'Above average';
  }
  return { pages, share: pages / stats.pages * 100, difference, label };
}

function seriesName(value = '') {
  if (typeof value !== 'string' || value.trim().length > 80) {
    throw new RangeError('Enter a series up to 80 characters.');
  }
  return value.trim();
}

export function seriesKey(name = '') {
  return name.normalize().trim().replace(/\s+/g, ' ').toLowerCase();
}

export function seriesIndex(books) {
  const tags = new Map();
  for (const { series, volume } of books) {
    if (!series) continue;
    const key = seriesKey(series);
    if (!tags.has(key)) tags.set(key, { name: series, next: 1 });
    const tag = tags.get(key);
    if (volume) tag.next = Math.max(tag.next, Math.floor(Number(volume)) + 1);
  }
  return tags;
}

// Older manual entries can include the Goodreads number in the tag itself.
export function seriesParts(name = '') {
  const match = name.trim().match(/^(.+?)\s+#\s*(\d+(?:\.\d+)?)$/);
  return match ? { series: match[1], volume: match[2] } : { series: name.trim() };
}

function checkDates({ startDate, endDate }) {
  for (const date of [startDate, endDate]) {
    if (date === undefined) continue;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        date.startsWith('0000') || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date) {
      throw new RangeError('Enter a valid calendar date.');
    }
  }
  if (startDate && endDate && startDate > endDate) {
    throw new RangeError('The finish date cannot be before the start date.');
  }
}

// ISO date-only strings parse at UTC midnight, even across daylight saving changes.
function daysBetween(first, last) {
  return (Date.parse(last) - Date.parse(first)) / 86400000;
}

export function readingDays({ startDate, endDate }) {
  return startDate && endDate ? daysBetween(startDate, endDate) + 1 : null;
}

export function readingYear(books, year) {
  const first = year + '-01-01', last = year + '-12-31';
  const starts = Array(12).fill(0), finishes = Array(12).fill(0);
  const entries = [];
  books.forEach(({ startDate, endDate }, index) => {
    const start = startDate || endDate, end = endDate || startDate;
    if (!start || end < first || start > last) return;
    if (startDate?.startsWith(year + '-')) starts[Number(startDate.slice(5, 7)) - 1]++;
    if (endDate?.startsWith(year + '-')) finishes[Number(endDate.slice(5, 7)) - 1]++;
    const left = start < first ? first : start;
    const right = end > last ? last : end;
    entries.push({ index, offset: daysBetween(first, left), days: daysBetween(left, right) + 1 });
  });
  entries.sort((a, b) => a.offset - b.offset);
  return { entries, starts, finishes, days: daysBetween(first, last) + 1 };
}

function checkIsbn(isbn) {
  if (isbn !== undefined && (typeof isbn !== 'string' || !/^(?:\d{9}[\dX]|\d{13})$/.test(isbn))) {
    throw new RangeError('Invalid ISBN.');
  }
}

function orderDate(book) {
  return book.endDate ?? book.startDate ?? '';
}

export function canMove(book) {
  return !book.startDate && !book.endDate;
}

export function moveBook(books, from, to) {
  if (![from, to].every(i => Number.isInteger(i) && i >= 0 && i < books.length) || !canMove(books[from])) {
    throw new RangeError('Choose an undated book and a position in the stack.');
  }
  if (from === to) return books;
  return books.toSpliced(from, 1).toSpliced(to, 0, { ...books[from], manual: true });
}

// Index zero is the bottom. For sorting only, a manually placed book shares
// the key of the last stationary book below it. Never write a guessed date.
export function orderStack(books, previous = books) {
  let below = '';
  const keyed = books.map((book, i) => {
    const date = orderDate(book);
    if (book.manual && !date) return { book, key: below };
    if (previous[i] && date === orderDate(previous[i])) below = date;
    return { book, key: date };
  });
  keyed.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  return keyed.map(entry => entry.book);
}

function checkMetadata(book) {
  checkIsbn(book.isbn);
  for (const key of ['author', 'goodreadsTitle', 'goodreadsId', 'volume']) {
    if (book[key] !== undefined && (typeof book[key] !== 'string' || !book[key].trim())) {
      throw new RangeError('Invalid book metadata.');
    }
  }
  if (book.goodreadsId && !/^[1-9]\d*$/.test(book.goodreadsId)) throw new RangeError('Invalid Goodreads ID.');
  if (book.volume && (!book.series || !/^\d+(?:\.\d+)?$/.test(book.volume))) {
    throw new RangeError('Invalid series volume.');
  }
  if (book.rating !== undefined && (!Number.isFinite(book.rating) || book.rating <= 0 || book.rating > 5)) {
    throw new RangeError('Invalid rating.');
  }
}

export function pageCount(value) {
  const raw = String(value ?? '').trim();
  const pages = Number(raw);
  return /^\d+$/.test(raw) && pages >= 1 && pages <= 10000 ? pages : null;
}

// A CSV draft can still need a page count before it joins the stack.
export function bookDraft(input) {
  const title = input.title.trim();
  if (!title || title.length > 120) throw new RangeError('Enter a title up to 120 characters.');
  const pages = pageCount(input.pages);
  const book = { title, pages };
  for (const key of ['id', 'isbn', 'author', 'rating', 'goodreadsId', 'goodreadsTitle', 'volume']) {
    if (input[key] !== undefined) book[key] = input[key];
  }
  if (input.startDate !== undefined && input.startDate !== '') book.startDate = input.startDate;
  if (input.endDate !== undefined && input.endDate !== '') book.endDate = input.endDate;
  checkDates(book);
  if (input.manual && canMove(book)) book.manual = true;
  const { series, volume } = seriesParts(seriesName(input.series));
  if (series) book.series = series;
  if (input.volume === '') delete book.volume;
  else if (!book.volume && volume) book.volume = volume;
  if (input.design) book.design = validateDesign(input.design);
  checkMetadata(book);
  return book;
}

function manualBook(books, input, needsPages = true) {
  const book = bookDraft(input);
  if (needsPages && !book.pages) throw new RangeError('Enter a whole number between 1 and 10,000 pages.');
  if (book.series) book.series = seriesIndex(books).get(seriesKey(book.series))?.name ?? book.series;
  return book;
}

export function appendBook(books, input) {
  const book = manualBook(books, input);
  // Treat the top as the initial placement so a reload keeps it above dated books.
  if (canMove(book) && books.some(orderDate)) book.manual = true;
  return orderStack([...books, book], books);
}

// A copy keeps its own ID even when its title, edition or position changes.
export function withBookIds(books) {
  return books.map(book => book.id === undefined ? { ...book, id: crypto.randomUUID() } : book);
}

function checkBooks(books, key) {
  const ids = new Set();
  if (!Array.isArray(books)) throw new TypeError('Invalid saved stack.');
  for (const book of books) {
    if (book.id !== undefined) {
      if (typeof book.id !== 'string' || !book.id.trim() || ids.has(book.id)) {
        throw new TypeError('Invalid or duplicate book ID.');
      }
      ids.add(book.id);
    }
    seriesName(book.series);
    checkMetadata(book);
    checkDates(book);
    if (book?.design !== undefined) validateDesign(book.design);
    if (typeof book?.title !== 'string' || !book.title.trim() || book.title.length > 120 ||
        (book.pages !== null && (!Number.isInteger(book.pages) || book.pages < 1 || book.pages > 10000))) {
      throw new TypeError('Invalid saved book.');
    }
  }
  if (key === READING_KEY) checkBookmarks(books);
}

// An interrupted finish can leave a copy in both lists. Keep both for recovery.
function checkBookmarkIds(storage, books) {
  if (!books.length) return;
  const raw = storage.getItem(STORAGE_KEY);
  let stack;
  try {
    stack = JSON.parse(raw);
  } catch {
    // An unreadable stack does not prevent saving progress.
    return;
  }
  if (!Array.isArray(stack)) return;
  const ids = new Set(books.map(book => book.id));
  if (stack.some(book => book?.id && ids.has(book.id))) throw new TypeError('Duplicate book ID.');
}

function writeBooks(storage, key, books, previous) {
  const value = JSON.stringify(books);
  if (storage.getItem(key) !== previous) throw new Error('The saved stack changed.');
  storage.setItem(key, value);
}

function parseBooks(saved, key) {
  if (saved === null) return null;
  const books = JSON.parse(saved);
  checkBooks(books, key);
  return books;
}

// Keep the older numbered tags intact on disk when adding IDs.
function normalizeSeries(books) {
  for (const book of books) {
    if (!book.series) continue;
    const parts = seriesParts(book.series);
    book.series = parts.series;
    if (parts.volume && !book.volume) book.volume = parts.volume;
  }
  return books;
}

function readBooks(storage, key) {
  const saved = storage.getItem(key);
  const books = parseBooks(saved, key);
  if (!books) return null;
  const needsIds = books.some(book => book.id === undefined);
  const next = needsIds ? withBookIds(books) : books;
  if (key === READING_KEY) checkBookmarkIds(storage, next);
  if (needsIds) writeBooks(storage, key, next, saved);
  return normalizeSeries(next);
}

export function readStack(storage, fallback = []) {
  const books = readBooks(storage, STORAGE_KEY);
  return books ? orderStack(books) : fallback;
}

// A bookmark, even on the last page, never adds a spine or earns a milestone.
export const READING_KEY = STORAGE_KEY + '.reading';

export function currentPage(value, pages) {
  const raw = String(value ?? '').trim();
  return /^\d+$/.test(raw) && Number(raw) <= pages ? Number(raw) : null;
}

// Keep the value the reader entered. The other unit is only a display conversion.
export function progressPercent(book) {
  return book.percent ?? Math.round(book.currentPage * 10000 / book.pages) / 100;
}

export function progressValue(value, pages, byPercent) {
  if (byPercent) {
    const raw = String(value).trim().replace(',', '.');
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) > 100) {
      throw new RangeError('Enter a percentage from 0 to 100 with up to two decimal places.');
    }
    return { percent: Number(raw) };
  }
  const page = currentPage(value, pages);
  if (page === null) throw new RangeError('Enter a whole page number from 0 to ' + pages + '.');
  return { currentPage: page };
}

export function bookInProgress(books, input) {
  const byPercent = input.percent !== undefined;
  const book = manualBook(books, input, !byPercent || Boolean(String(input.pages ?? '').trim()));
  return { ...book, ...progressValue(input.percent ?? input.currentPage, book.pages, byPercent) };
}

function checkBookmarks(books) {
  for (const { pages, currentPage: page, percent, endDate } of books) {
    const valid = percent === undefined
      ? pages && Number.isInteger(page) && page >= 0 && page <= pages
      : page === undefined && Number.isFinite(percent) && percent >= 0 && percent <= 100;
    if (endDate || !valid || pageCount(pages) !== pages) throw new TypeError('Invalid saved bookmark.');
  }
}

export function readBookmarks(storage) {
  return readBooks(storage, READING_KEY) ?? [];
}

function saveBooks(storage, key, books, expected) {
  const previous = storage.getItem(key);
  const saved = parseBooks(previous, key);
  if (expected === null) checkUnchanged(saved, null);
  else if (expected !== undefined) {
    const current = normalizeSeries(saved ?? []);
    checkUnchanged(key === STORAGE_KEY ? orderStack(current) : current, expected);
  }
  const next = withBookIds(books);
  checkBooks(next, key);
  if (key === READING_KEY) checkBookmarkIds(storage, next);
  writeBooks(storage, key, next, previous);
  return next;
}

export function saveBookmarks(storage, books, expected) {
  return saveBooks(storage, READING_KEY, books, expected);
}

// Write the finished copy first so a failed save can never lose the bookmark.
export function finishBook(storage, input) {
  if (storage.transaction) return storage.transaction('finish', draft => finishBook(draft, input));
  const { book, endDate, stack, expectedStack, remaining, expectedBookmarks } = input;
  const finished = bookDraft({ ...book, endDate });
  const next = orderStack([...stack, finished], stack);
  checkUnchanged(readBookmarks(storage), expectedBookmarks);
  const previous = storage.getItem(STORAGE_KEY);
  const saved = saveStack(storage, next, expectedStack);
  try {
    saveBookmarks(storage, remaining, expectedBookmarks);
  } catch (error) {
    // Restore the exact previous stack, including the unsaved first-visit sample.
    if (storage.getItem(STORAGE_KEY) === JSON.stringify(saved)) {
      if (previous === null) storage.removeItem(STORAGE_KEY);
      else storage.setItem(STORAGE_KEY, previous);
    }
    throw error;
  }
  return saved;
}

export function saveStack(storage, books, expected, action) {
  if (storage.transaction) return storage.transaction(action, draft => saveBooks(draft, STORAGE_KEY, books, expected));
  return saveBooks(storage, STORAGE_KEY, books, expected);
}

export function resetStack(storage, expected) {
  if (storage.transaction) return storage.transaction('reset', draft => resetStack(draft, expected));
  // An explicitly empty stack stays empty on the next visit.
  saveStack(storage, [], expected);
  storage.removeItem(REWARD_KEY);
}

function checkUnchanged(saved, expected) {
  if (JSON.stringify(saved) !== JSON.stringify(expected)) throw new Error('The saved stack changed.');
}

export const colors = {
  Ember: '#c23527', Violet: '#7746b8', Honey: '#eba52b', Lagoon: '#087b82',
  Ocean: '#2751b6', Moss: '#527431', Rose: '#b73263', Midnight: '#273262'
};
export const accents = { Gold: '#ffd36b', Ivory: '#fff3ce', Mint: '#82ffd8', Peach: '#ffac92', Sky: '#88dfff' };
export const choices = {
  color: Object.keys(colors), symbol: ['Orbit', 'Peak', 'Flame', 'Waves', 'Star', 'Leaf', 'Moon', 'Crystal'],
  accent: Object.keys(accents), type: ['Pixel', 'Serif', 'Bold'],
  pattern: ['Hills', 'Stars', 'Diamonds', 'Plain'], trim: ['Bands', 'Gilt', 'Simple']
};

function validateDesign(design) {
  for (const [field, values] of Object.entries(choices)) {
    if (!values.includes(design?.[field])) throw new RangeError('Choose a valid book design.');
  }
  return { ...design };
}

export function designFor(book, index) {
  if (book.design) return { ...book.design };
  const pick = field => choices[field][index % choices[field].length];
  return { color: pick('color'), symbol: pick('symbol'), accent: pick('accent'),
    type: 'Pixel', pattern: pick('pattern'), trim: pick('trim') };
}

export function deleteBook(books, index) {
  if (!Number.isInteger(index) || index < 0 || index >= books.length) throw new RangeError('Select a book.');
  return books.toSpliced(index, 1);
}

export function editBook(books, index, changes) {
  const input = { ...books[index], ...changes, id: books[index].id };
  if (seriesKey(input.series) !== seriesKey(books[index].series) && !('volume' in changes)) delete input.volume;
  const book = manualBook(books, input);
  return orderStack(books.with(index, book), books);
}

export function sampleStack(preset = 'reveal') {
  if (preset === 'dated') {
    const ranges = [
      ['2024-12-24', '2025-01-03'], ['2025-01-09', '2025-02-20'],
      ['2025-02-02', '2025-03-16'], [null, '2025-03-20'],
      ['2025-03-21', '2025-03-21'], ['2025-04-04', '2025-06-02'],
      ['2025-05-22', '2025-07-08'], ['2025-08-03', '2025-10-19'],
      ['2025-10-20', '2025-10-30'], ['2025-11-18', null]
    ];
    return orderStack(sampleStack('reading-list').slice(0, ranges.length).map((book, i) => {
      const [start, end] = ranges[i];
      if (start) book.startDate = start;
      if (end) book.endDate = end;
      return book;
    }));
  }
  if (preset === 'reading-list') {
    return [
      { title: 'Project Hail Mary', pages: 476 },
      { title: 'A Game of Thrones', pages: 835, series: 'A Song of Ice and Fire' },
      { title: 'A Clash of Kings', pages: 1009, series: 'A Song of Ice and Fire' },
      { title: 'The Hobbit, or There and Back Again', pages: 366 },
      { title: 'The Travelling Cat Chronicles', pages: 281 },
      { title: 'A Storm of Swords', pages: 1177, series: 'A Song of Ice and Fire' },
      { title: 'A Feast for Crows', pages: 1060, series: 'A Song of Ice and Fire' },
      { title: 'A Dance with Dragons', pages: 1125, series: 'A Song of Ice and Fire' },
      { title: 'The Housemaid', pages: 338 },
      { title: 'The Three-Body Problem', pages: 472 },
      { title: 'Les Forceurs de blocus', pages: 90 },
      { title: 'The Duke and I', pages: 384 },
      { title: 'The Devotion of Suspect X', pages: 298 },
      { title: 'I Am Legend', pages: 101 },
      { title: 'Dark Matter', pages: 342 },
      { title: 'Red Rising', pages: 382, series: 'Red Rising' },
      { title: 'Golden Son', pages: 466, series: 'Red Rising' },
      { title: 'Morning Star', pages: 524, series: 'Red Rising' },
      { title: 'The Alchemist', pages: 182 },
      { title: 'Dungeon Crawler Carl', pages: 450, series: 'Dungeon Crawler Carl' },
      { title: "Carl's Doomsday Scenario", pages: 386, series: 'Dungeon Crawler Carl' },
      { title: 'Iron Gold', pages: 602, series: 'Red Rising' }
    ];
  }

  const sizes = { reveal: [4, 300], ten: [10, 300], hundred: [100, 300], thick: [1, 2000] };
  if (!Object.hasOwn(sizes, preset)) throw new RangeError('Choose a sample preset.');
  const [count, pages] = sizes[preset];
  return Array.from({ length: count }, (_, i) => ({
    title: ['Orbit', 'Vale', 'Ember', 'Tides'][i] ?? 'Sample book ' + (i + 1), pages
  }));
}
