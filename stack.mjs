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
  for (const book of books) {
    if (typeof book?.title !== 'string' || !book.title.trim() || book.title.length > 120 ||
        (book.pages !== null && (!Number.isInteger(book.pages) || book.pages < 1 || book.pages > 10000))) {
      throw new TypeError('Invalid saved book.');
    }
  }
  return books;
}

export function saveStack(storage, books) {
  // Site data can change in another tab while the form is open.
  readStack(storage);
  storage.setItem(STORAGE_KEY, JSON.stringify(books));
}

export function resetStack(storage, expected) {
  const saved = readStack(storage);
  if (saved.length !== expected.length || saved.some((book, i) =>
    book.title !== expected[i].title || book.pages !== expected[i].pages)) {
    throw new Error('The saved stack changed.');
  }
  storage.removeItem(STORAGE_KEY);
}

// Coordinates are millimeters relative to the front edge of the bottom spine.
export function layoutStack(books, width, height) {
  let top = 0;
  const layers = books.map(book => {
    const thickness = bookHeightMm(book);
    top -= thickness;
    return { title: book.title, thickness, top };
  });
  // Reserve space for the incoming cover above the highest spine.
  const scale = Math.min(width / 360, height / Math.max(200, 94 - top), 2.2);
  const levels = Math.floor(stackHeightMm(books) / MUG_HEIGHT_MM);
  const pitch = [0.42, 0.28, 0.16, 0.08][Math.min(3, levels)];
  return { books: layers, scale, levels, pitch };
}
