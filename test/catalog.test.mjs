import { test } from 'node:test';
import { deepEqual, equal, rejects } from 'node:assert/strict';
import { findEditions } from '../web/catalog.mjs';

test('title and author return edition-specific pages with counted editions first without sending other data', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push([url.origin, url.pathname, Object.fromEntries(url.searchParams), options.credentials, options.referrerPolicy]);
    if (url.pathname === '/search/editions.json') return Response.json({ docs: [
      { key: '/books/OL2M', number_of_pages_median: 320 }, { key: '/books/OL1M' }, { key: '/works/OL3W' }
    ] });
    return Response.json({
      OL2M: { title: 'Moon', publishers: [{ name: 'South' }], publish_date: '2021', number_of_pages: 0 },
      OL1M: {
        title: 'Moon', authors: [{ name: 'A. Vale' }, { name: 'B. Hill' }], publishers: [{ name: 'North' }],
        publish_date: '2019', identifiers: { isbn_13: ['978-1-234-56789-7'] }, number_of_pages: 228
      }
    });
  });
  const result = await findEditions('Moon & Sun', 'A. Vale', new AbortController().signal);
  deepEqual(requests, [
    ['https://openlibrary.org', '/search/editions.json',
      { q: 'title:"Moon & Sun" AND author_name:"A. Vale"', fields: 'key', limit: '10' }, 'omit', 'no-referrer'],
    ['https://openlibrary.org', '/api/books',
      { bibkeys: 'OL2M,OL1M', format: 'json', jscmd: 'data' }, 'omit', 'no-referrer']
  ]);
  deepEqual(result, [
    { title: 'Moon', author: 'A. Vale, B. Hill', isbn: '9781234567897', pages: 228, edition: 'North, 2019' },
    { title: 'Moon', author: '', isbn: undefined, pages: null, edition: 'South, 2021' }
  ]);
});

test('ISBN searches send only the normalized ISBN and keep missing page counts blank', async t => {
  const queries = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const key = url.searchParams.get('bibkeys');
    queries.push(Object.fromEntries(url.searchParams));
    return Response.json({ [key]: { title: 'Moon', key: '/books/OL3M' } });
  });
  for (const [query, isbn] of [['2-07042 779-x', '207042779X'], ['978-2-07042-779-6', '9782070427796']]) {
    const [book] = await findEditions(query, 'Unrelated author');
    equal(book.isbn, isbn);
    equal(book.pages, null);
    equal(book.edition, 'OL3M');
  }
  deepEqual(queries, [
    { bibkeys: 'ISBN:207042779X', format: 'json', jscmd: 'data' },
    { bibkeys: 'ISBN:9782070427796', format: 'json', jscmd: 'data' }
  ]);
});

test('empty catalogs and service errors are distinct', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ docs: [] }));
  deepEqual(await findEditions('Moon'), []);
  fetch.mock.mockImplementation(async () => Response.json({}));
  deepEqual(await findEditions('9782070427796'), []);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  await rejects(findEditions('Moon'), /unavailable/);
});
