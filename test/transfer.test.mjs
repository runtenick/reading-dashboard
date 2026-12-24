import { test } from 'node:test';
import { deepEqual, equal, rejects, ok } from 'node:assert/strict';
import { libraryStorage } from '../web/accounts.mjs';
import { readStack, readBookmarks, saveStack, saveBookmarks, recordMilestone } from '../web/stack.mjs';
import { reviewTransfer } from '../web/transfer.mjs';

const finished = [
  { id: '10000000-0000-4000-8000-000000000002', title: 'Twice', pages: 300,
    startDate: '2026-01-01', endDate: '2026-01-03', author: 'A. Reader', rating: 4,
    design: { color: 'Ocean', symbol: 'Peak', accent: 'Mint', type: 'Pixel', pattern: 'Plain', trim: 'Gilt' } },
  { id: '10000000-0000-4000-8000-000000000001', title: 'Twice', pages: 300, manual: true }
];
const reading = [
  { id: '10000000-0000-4000-8000-000000000003', title: 'Next', pages: null,
    percent: 32.75, startDate: '2026-01-04', mark: 2, active: true }
];

function device() {
  const values = new Map();
  const guest = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const state = { guest, active: 'alice' };
  state.local = libraryStorage(guest, 'alice', () => state.active);
  state.review = request => reviewTransfer('alice', guest, state.local, request);
  return state;
}

// Model a lost reply after the transaction commits. Postgres can return JSONB
// keys and copy rows in a different order than the original request.
function server() {
  const state = { writes: [], head: [], rows: [], allowed: true };
  state.request = async (path, body) => {
    if (path === 'rpc/can_sync') return state.allowed;
    if (path === 'rpc/apply_reading_change') {
      state.writes.push(body);
      equal(body.p_reader, 'alice');
      equal(body.p_base_revision, 0);
      if (state.head.length) deepEqual(body, state.writes[0]);
      else {
        state.head.push({ revision: 1, milestone_cm: body.p_milestone_cm ?? 0 });
        state.rows = body.p_changes.map(({ id, state, position, book, action }) => {
          equal(action, 'save');
          return { id, state, position, revision: 1, book: Object.fromEntries(Object.entries(book).reverse()) };
        }).reverse();
      }
      if (state.interrupt) throw new Error('Lost reply');
      return 1;
    }
    if (path.startsWith('reading_libraries?')) return state.head;
    if (path.startsWith('reading_copies?')) return state.rows;
    throw new Error(path);
  };
  return state;
}

test('confirm, lose the reply, reopen and retry, then open the same library on an empty device', async () => {
  const phone = device(), cloud = server();
  saveStack(phone.guest, finished);
  saveBookmarks(phone.guest, reading);
  recordMilestone(phone.guest, 2);
  const review = await phone.review(cloud.request);
  equal(review.action, 'upload');
  equal(cloud.writes.length, 0);
  cloud.interrupt = true;
  await rejects(review.confirm(), /Lost reply/);
  deepEqual(readStack(phone.guest), finished);
  deepEqual(readBookmarks(phone.guest), reading);
  deepEqual(readStack(phone.local), []);
  cloud.interrupt = false;
  const retry = await phone.review(cloud.request);
  equal(retry.action, 'retry');
  await retry.confirm();
  deepEqual(cloud.writes[1], cloud.writes[0]);
  ok(cloud.writes[0].p_operation);
  equal(cloud.rows.length, 3);
  const computer = device();
  const open = await computer.review(cloud.request);
  equal(open.action, 'download');
  await open.confirm();
  for (const storage of [phone.guest, phone.local, computer.local]) {
    deepEqual(readStack(storage), finished);
    deepEqual(readBookmarks(storage), reading);
    equal(recordMilestone(storage, 0), 2);
  }
  saveStack(computer.local, [], readStack(computer.local));
  equal(readStack(computer.local).length, 0);
  equal(cloud.writes.length, 2);
  deepEqual(readStack(phone.local), finished);
});

test('two populated libraries, denied access and edits after review never authorize a write', async () => {
  const phone = device(), cloud = server();
  saveBookmarks(phone.guest, reading);
  cloud.allowed = false;
  await rejects(phone.review(cloud.request));
  cloud.allowed = true;
  const preview = await phone.review(cloud.request);
  saveStack(phone.local, finished);
  await rejects(preview.confirm());
  cloud.head.push({ revision: 1, milestone_cm: 25 });
  const conflict = await phone.review(cloud.request);
  equal(conflict.action, 'conflict');
  equal(conflict.confirm, undefined);
  deepEqual(readStack(phone.local), finished);
  deepEqual(readBookmarks(phone.guest), reading);
  deepEqual(cloud.writes, []);
});

test('a mismatched readback or account switch cannot install a library', async () => {
  const phone = device(), cloud = server();
  saveStack(phone.guest, finished);
  const review = await phone.review(async (...args) => {
    const data = await cloud.request(...args);
    if (cloud.rows.length) cloud.rows[0].book.title = 'Changed';
    return data;
  });
  await rejects(review.confirm());
  deepEqual(readStack(phone.local), []);
  deepEqual(readStack(phone.guest), finished);
  const computer = device();
  const open = await computer.review(cloud.request);
  computer.active = 'bob';
  await rejects(open.confirm());
  computer.active = 'alice';
  deepEqual(readStack(computer.local), []);
});

test('a failed local save never exposes half of a download and can be retried', async () => {
  const phone = device(), cloud = server(), computer = device();
  saveStack(phone.local, finished);
  saveBookmarks(phone.local, reading);
  const upload = await phone.review(cloud.request);
  equal(upload.fromGuest, false);
  await upload.confirm();
  equal(cloud.head[0].milestone_cm, 0);
  const open = await computer.review(cloud.request);
  const setItem = computer.guest.setItem;
  computer.guest.setItem = () => { throw new Error('Out of space'); };
  await rejects(open.confirm(), /Out of space/);
  deepEqual(readStack(computer.local), []);
  deepEqual(readBookmarks(computer.local), []);
  computer.guest.setItem = setItem;
  await open.confirm();
  deepEqual(readStack(computer.local), finished);
  deepEqual(readBookmarks(computer.local), reading);
});

test('a bookmark alone transfers without the sample and a changed revision stops the download', async () => {
  const phone = device(), cloud = server(), computer = device();
  saveBookmarks(phone.guest, reading);
  await (await phone.review(cloud.request)).confirm();
  equal(cloud.rows.length, 1);
  equal(cloud.rows[0].state, 'reading');
  equal(readStack(phone.guest, null), null);
  const open = await computer.review(cloud.request);
  cloud.head[0].revision++;
  await rejects(open.confirm());
  deepEqual(readBookmarks(computer.local), []);
  equal(readStack(computer.local, null), null);
});

test('a failed lookup never offers an upload and a fresh sample stays unsaved', async () => {
  const phone = device(), cloud = server();
  const empty = await phone.review(cloud.request);
  equal(empty.action, 'empty');
  equal(empty.confirm, undefined);
  saveStack(phone.guest, finished);
  await rejects(phone.review(path => {
    if (path.startsWith('reading_libraries?')) throw new Error('Offline');
    return cloud.request(path);
  }), /Offline/);
  deepEqual(cloud.writes, []);
  deepEqual(readStack(phone.guest), finished);
});
