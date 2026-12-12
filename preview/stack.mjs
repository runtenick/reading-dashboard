export const DEFAULT_PAGES = 300;
const STORAGE_KEY = 'reading-dashboard.preview.pr5.v1';
// Use integer micrometers so tests and comparisons do not depend on rounding.
const MICROMETERS_PER_PAGE = 60;

export function bookHeightMm(book) {
  return ((book.pages ?? DEFAULT_PAGES) * MICROMETERS_PER_PAGE) / 1000;
}

export function stackHeightMm(books) {
  return stackStats(books).pages * MICROMETERS_PER_PAGE / 1000;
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

export function appendBook(books, input) {
  const title = input.title.trim();
  if (!title || title.length > 120) throw new RangeError('Enter a title up to 120 characters.');
  const rawPages = String(input.pages ?? '').trim();
  const pages = rawPages ? Number(rawPages) : null;
  if (rawPages && (!/^\d+$/.test(rawPages) || pages < 1 || pages > 10000)) {
    throw new RangeError('Enter a whole number between 1 and 10,000 pages.');
  }
  const book = { title, pages };
  const series = seriesName(input.series);
  if (series) book.series = series;
  if (input.design) book.design = validateDesign(input.design);
  return [...books, book];
}

export function readStack(storage, fallback = []) {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) return fallback;
  const books = JSON.parse(saved);
  if (!Array.isArray(books)) throw new TypeError('Invalid saved stack.');
  for (const book of books) {
    seriesName(book?.series);
    if (book?.design !== undefined) validateDesign(book.design);
    if (typeof book?.title !== 'string' || !book.title.trim() || book.title.length > 120 ||
        (book.pages !== null && (!Number.isInteger(book.pages) || book.pages < 1 || book.pages > 10000))) {
      throw new TypeError('Invalid saved book.');
    }
  }
  return books;
}

export function saveStack(storage, books, expected) {
  // Site data can change in another tab while the form is open.
  const saved = readStack(storage);
  if (expected) checkUnchanged(saved, expected);
  storage.setItem(STORAGE_KEY, JSON.stringify(books));
}

export function resetStack(storage, expected) {
  const saved = readStack(storage);
  checkUnchanged(saved, expected);
  // An explicitly empty stack stays empty on the next visit.
  storage.setItem(STORAGE_KEY, '[]');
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

export function editBook(books, index, changes) {
  const [book] = appendBook([], { ...books[index], ...changes });
  return books.with(index, book);
}

export function sampleStack(preset = 'reveal') {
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

export function appendMockBook(books, pages = DEFAULT_PAGES) {
  if (!String(pages).trim()) throw new RangeError('Enter a whole number between 1 and 10,000 pages.');
  return appendBook(books, { title: 'Mock book ' + (books.length + 1), pages });
}
