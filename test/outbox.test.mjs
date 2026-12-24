import { test } from 'node:test';
import { deepEqual, equal, throws, ok } from 'node:assert/strict';
import { libraryStorage } from '../web/accounts.mjs';
import { sendPending } from '../web/outbox.mjs';
import { readStack, readBookmarks, saveStack, saveBookmarks, recordMilestone, resetStack,
  finishBook, moveBook, editBook, deleteBook, STORAGE_KEY, READING_KEY, REWARD_KEY } from '../web/stack.mjs';

const first = { id: '10000000-0000-4000-8000-000000000001', title: 'One', pages: 125 };
const second = { id: '10000000-0000-4000-8000-000000000002', title: 'Two', pages: 140 };
const bookmark = { id: '10000000-0000-4000-8000-000000000003', title: 'One', pages: null, percent: 15.5 };

function phone() {
  const memory = new Map();
  const device = {
    active: 'alice', writes: 0,
    getItem: key => memory.get(key) ?? null,
    setItem(key, value) {
      if (device.full) throw new Error('Out of space');
      device.writes++;
      memory.set(key, value);
    },
    open: (id = 'alice') => libraryStorage(device, id, () => device.active)
  };
  device.open().saveConnection({ revision: 3, sendEdits: true, values: {
    [STORAGE_KEY]: JSON.stringify([first, second]),
    [READING_KEY]: JSON.stringify([bookmark]), [REWARD_KEY]: '0'
  } });
  device.writes = 0;
  return device;
}

function finish(local, book = readBookmarks(local)[0]) {
  const stack = readStack(local);
  return finishBook(local, { book, endDate: '2026-01-05', stack, expectedStack: stack,
    remaining: [], expectedBookmarks: readBookmarks(local) });
}

function recorder() {
  const writes = [];
  async function request(path, batch) {
    if (path === 'rpc/can_sync') return true;
    equal(path, 'rpc/apply_reading_change');
    writes.push(batch);
    return batch.p_base_revision + 1;
  }
  return { writes, request };
}

test('offline progress and finish survive closing immediately, a lost reply and a newer edit', async () => {
  const device = phone(), local = device.open();
  saveBookmarks(local, [{ ...bookmark, percent: 32.75 }], [bookmark]);
  finish(local);
  equal(device.writes, 2);
  deepEqual(readBookmarks(device.open()), []);
  const stack = readStack(device.open());
  equal(stack.at(-1).id, bookmark.id);
  const { request, writes } = recorder();
  const result = await sendPending(device.open(), async (path, batch) => {
    const revision = await request(path, batch);
    if (writes.length === 2) {
      saveStack(local, editBook(stack, 0, { title: 'Later' }), stack);
      throw new Error('Reply lost');
    }
    return revision;
  });
  equal(result, 'retry');
  equal(writes[0].p_changes[0].book.percent, 32.75);
  deepEqual(writes[1].p_changes, [{ id: bookmark.id, action: 'finish', endDate: '2026-01-05', position: 2 }]);
  equal(await sendPending(device.open(), request), 'sent');
  deepEqual(writes[2], writes[1]);
  deepEqual(writes.map(w => w.p_base_revision), [3, 4, 4, 5]);
  equal(new Set(writes.map(w => w.p_operation)).size, 3);
  equal(writes[3].p_changes[0].book.title, 'Later');
  equal(readStack(local)[0].title, 'Later');
  await sendPending(device.open(), request);
  equal(writes.length, 4);
});

test('a failed atomic finish leaves the bookmark and sends nothing', async () => {
  const device = phone(), local = device.open();
  device.full = true;
  throws(() => finish(local), /Out of space/);
  deepEqual(readStack(local), [first, second]);
  deepEqual(readBookmarks(local), [bookmark]);
  const { request, writes } = recorder();
  await sendPending(local, request);
  deepEqual(writes, []);
});

test('batch import, move, delete, undo, reward and reset preserve order and the reading shelf', async () => {
  const local = phone().open();
  const imported = saveStack(local, [first, second, { title: 'Import', pages: 3000, goodreadsId: '123' }]);
  const moved = saveStack(local, moveBook(imported, 1, 0), imported);
  const remaining = saveStack(local, deleteBook(moved, 1), moved);
  saveStack(local, moved, remaining, 'undo');
  recordMilestone(local, 3);
  resetStack(local, moved);
  const { request, writes } = recorder();
  await sendPending(local, request);
  equal(writes.length, 6);
  const [add, move, remove, undo, reward, reset] = writes;
  equal(add.p_changes[0].book.goodreadsId, '123');
  equal(add.p_milestone_cm, 15);
  deepEqual(move.p_changes.map(c => [c.id, c.position]), [[second.id, 0], [first.id, 1]]);
  ok(remove.p_changes.some(c => c.action === 'delete' && c.id === first.id));
  ok(undo.p_changes.some(c => c.action === 'restore' && c.id === first.id));
  equal(reward.p_milestone_cm, 40);
  deepEqual(reward.p_changes, []);
  equal(reset.p_milestone_cm, 0);
  deepEqual(reset.p_changes, moved.map(({ id }) => ({ id, action: 'delete' })));
  deepEqual(readBookmarks(local), [bookmark]);
  deepEqual(readStack(local), []);
});

test('a stale write stays parked across edits and relaunch without retrying', async () => {
  const device = phone(), local = device.open();
  saveBookmarks(local, [{ ...bookmark, percent: 23 }]);
  const { writes, request } = recorder();
  equal(await sendPending(local, async (path, batch) => {
    const value = await request(path, batch);
    if (writes.length) throw Object.assign(new Error(), { status: 409 });
    return value;
  }), 'conflict');
  saveBookmarks(local, [{ ...bookmark, percent: 29 }]);
  equal(await sendPending(device.open(), request), 'conflict');
  equal(writes.length, 1);
  equal(readBookmarks(local)[0].percent, 29);
  deepEqual(local.connection().outbox[0], writes[0]);
});

test('sign-out during a request preserves it and only the original reader can retry', async () => {
  const device = phone(), alice = device.open();
  finish(alice);
  const { request, writes } = recorder();
  await sendPending(alice, async (path, batch) => {
    const value = await request(path, batch);
    if (writes.length) device.active = null;
    return value;
  });
  device.active = 'bob';
  await sendPending(device.open('bob'), request);
  equal(writes.length, 1);
  device.active = 'alice';
  await sendPending(device.open(), request);
  equal(writes.length, 2);
  deepEqual(writes[1], writes[0]);
  equal(writes[1].p_reader, 'alice');
});

test('an earlier one-time transfer holds new edits until sending is enabled', async () => {
  const local = phone().open();
  const { revision, values } = local.connection();
  local.saveConnection({ revision, values });
  saveBookmarks(local, [{ ...bookmark, percent: 42 }]);
  const { request, writes } = recorder();
  equal(await sendPending(local, request), 'local');
  equal(writes.length, 0);
  local.saveConnection({ ...local.connection(), sendEdits: true });
  equal(await sendPending(local, request), 'sent');
  equal(writes.length, 1);
  equal(writes[0].p_changes[0].book.percent, 42);
});

test('expired access, a bad acknowledgement and a failed receipt save all keep the same request', async () => {
  const device = phone(), local = device.open();
  saveBookmarks(local, []);
  const { request, writes } = recorder();
  equal(await sendPending(local, async () => false), 'access');
  for (const status of [401, 503, 200]) {
    const result = await sendPending(local, async (path, batch) => {
      const value = await request(path, batch);
      if (path === 'rpc/can_sync') return value;
      if (status === 200) return value + 1;
      throw Object.assign(new Error(), { status });
    });
    equal(result, status === 401 ? 'access' : 'retry');
  }
  device.full = true;
  equal(await sendPending(local, request), 'retry');
  device.full = false;
  equal(await sendPending(device.open(), request), 'sent');
  equal(writes.length, 5);
  for (const batch of writes) deepEqual(batch, writes[0]);
  deepEqual(writes[0].p_changes, [{ id: bookmark.id, action: 'delete' }]);
});

test('editing details at finish saves the new details before the single finish', async () => {
  const local = phone().open();
  finish(local, { ...bookmark, title: 'Corrected', percent: 100 });
  const { request, writes } = recorder();
  await sendPending(local, request);
  deepEqual(writes.map(w => w.p_changes[0].action), ['save', 'finish']);
  equal(writes[0].p_changes[0].book.title, 'Corrected');
  equal(writes[1].p_changes[0].id, bookmark.id);
  equal(readStack(local).at(-1).title, 'Corrected');
});
