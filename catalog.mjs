export function normalizeIsbn(value) {
  return value.replace(/[\s-]/g, '').toUpperCase();
}

async function request(path, params, signal) {
  const url = new URL(path, 'https://openlibrary.org');
  url.search = new URLSearchParams(params);
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Open Library unavailable');
  return response.json();
}

function phrase(value) {
  return '"' + value.replace(/["\\]/g, '\\$&') + '"';
}

function names(items = []) {
  return items.map(item => item.name).filter(Boolean).join(', ');
}

function edition(book, isbn) {
  const identifiers = book.identifiers ?? {};
  const numbers = [...(identifiers.isbn_13 ?? []), ...(identifiers.isbn_10 ?? [])];
  const pages = /^\d+$/.test(book.number_of_pages) ? Number(book.number_of_pages) : null;
  return {
    title: book.title.trim(),
    author: names(book.authors),
    isbn: isbn || numbers.map(normalizeIsbn).find(isIsbn),
    pages: pages > 0 && pages <= 10000 ? pages : null,
    edition: [names(book.publishers), book.publish_date].filter(Boolean).join(', ') || book.key?.split('/').pop()
  };
}

function isIsbn(value) {
  return /^(?:\d{9}[\dX]|\d{13})$/.test(value);
}

export async function findEditions(query, author, signal) {
  const number = normalizeIsbn(query);
  const isbn = isIsbn(number) ? number : undefined;
  let keys;
  if (isbn) {
    keys = ['ISBN:' + isbn];
  } else {
    let q = 'title:' + phrase(query);
    if (author) q += ' AND author_name:' + phrase(author);
    // Space anonymous requests a second apart. Fetch page counts for the
    // matching editions together, never the median for a whole work.
    const start = Date.now();
    const { docs } = await request('/search/editions.json', { q, fields: 'key', limit: 10 }, signal);
    keys = docs.map(doc => doc.key?.match(/^\/books\/(OL\d+M)$/)?.[1]).filter(Boolean);
    if (!keys.length) return [];
    await new Promise(resolve => setTimeout(resolve, 1000 - (Date.now() - start)));
    signal?.throwIfAborted();
  }
  const data = await request('/api/books', { bibkeys: keys.join(','), format: 'json', jscmd: 'data' }, signal);
  return keys.map(key => data[key])
    .filter(book => typeof book?.title === 'string' && book.title.trim())
    .map(book => edition(book, isbn))
    .sort((a, b) => Number(!a.pages) - Number(!b.pages));
}
