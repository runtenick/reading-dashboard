export const MUG_HEIGHT_MM = 90;
export const DEFAULT_PAGES = 300;
const STORAGE_KEY = 'reading-dashboard.preview.pr5.v1';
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
  const book = { title, pages };
  if (input.design) book.design = validateDesign(input.design);
  return [...books, book];
}

export function readStack(storage) {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved === null) return [];
  const books = JSON.parse(saved);
  if (!Array.isArray(books)) throw new TypeError('Invalid saved stack.');
  for (const book of books) {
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
  const levels = Math.floor(stackHeightMm(books) / MUG_HEIGHT_MM);
  return { books: layers, levels, scale: overviewScale(width, height, -top, comparison(books)),
    pitch: [0.42, 0.28, 0.16, 0.08][Math.min(3, levels)] };
}

// Reserve the lower ledge and clear the height readout above the tower.
export function overviewScale(width, height, total, object) {
  const tallest = Math.max(total, object === 'Mug' ? MUG_HEIGHT_MM : 180);
  return Math.min(width / (total ? 388 : 255), height / 438, height * .39 / tallest);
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

export function editBook(books, index, { title, design }) {
  const [book] = appendBook([], { title, pages: books[index].pages, design });
  return books.with(index, book);
}

export function sampleStack(preset = 'reveal') {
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

export function comparison(books, preferred) {
  return stackHeightMm(books) < MUG_HEIGHT_MM || preferred === 'Mug' ? 'Mug' : 'Pencil';
}

// Allow a finger to land a few pixels off a thin edge. Adjacent slivers
// remain reachable by choosing the nearest center or using the title list.
export function selectSpine(layers, y, scale) {
  let nearest = -1;
  let distance = Infinity;
  for (const [i, layer] of layers.entries()) {
    const half = layer.thickness * scale / 2;
    const delta = Math.abs(y - layer.top * scale - half);
    if (delta <= Math.max(8, half) && delta < distance) {
      nearest = i;
      distance = delta;
    }
  }
  return nearest;
}
