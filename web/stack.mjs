export const MUG_HEIGHT_MM = 90;
export const DEFAULT_PAGES = 300;
const STORAGE_KEY = 'reading-dashboard.stack.v1';
// Use integer micrometers so tests and comparisons do not depend on rounding.
const MICROMETERS_PER_PAGE = 60;

export function bookHeightMm(book) {
  return ((book.pages ?? DEFAULT_PAGES) * MICROMETERS_PER_PAGE) / 1000;
}

export function stackHeightMm(books) {
  return books.reduce((total, book) => total + (book.pages ?? DEFAULT_PAGES), 0)
    * MICROMETERS_PER_PAGE / 1000;
}

export function appendBook(books, input) {
  const title = input.title.trim();
  if (!title || title.length > 120) throw new RangeError('Enter a title up to 120 characters.');
  const rawPages = String(input.pages ?? '').trim();
  const pages = rawPages ? Number(rawPages) : null;
  if (rawPages && (!/^\d+$/.test(rawPages) || pages < 1 || pages > 10000)) {
    throw new RangeError('Enter a whole number between 1 and 10,000 pages.');
  }
  return [...books, { title, pages }];
}

export function readStack(storage) {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) return [];
  const books = JSON.parse(saved);
  if (!Array.isArray(books)) throw new TypeError('Invalid saved stack.');
  return books.map(book => appendBook([], book)[0]);
}

export function saveStack(storage, books) {
  storage.setItem(STORAGE_KEY, JSON.stringify(books));
}
