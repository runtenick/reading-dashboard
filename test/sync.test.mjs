import { test } from 'node:test';
import { deepEqual, equal, ok, throws } from 'node:assert/strict';
import { libraryStorage } from '../web/accounts.mjs';
import { reviewConflict } from '../web/conflicts.mjs';
import { syncLibrary } from '../web/sync.mjs';
import { readStack, saveStack, readBookmarks, saveBookmarks, finishBook, recordMilestone, resetStack,
  STORAGE_KEY, READING_KEY, REWARD_KEY } from '../web/stack.mjs';

const first = { id: 'a', title: 'One', pages: 123 };
const second = { id: 'b', title: 'Two', pages: 234 };
const reading = { id: 'c', title: 'One', pages: null, percent: 12.75 };

function device(finished = [first, second], bookmarks = [reading], revision = 1) {
  const data = new Map();
  const storage = {
    active: 'alice',
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  };
  const local = libraryStorage(storage, 'alice', () => storage.active);
  local.saveConnection({ revision, sendEdits: true, values: {
    [STORAGE_KEY]: JSON.stringify(finished), [READING_KEY]: JSON.stringify(bookmarks), [REWARD_KEY]: '0'
  } });
  return { storage, local };
}

function copy({ id, ...book }, position, state = 'finished', revision = 2) {
  return { id, book, state, position, revision };
}

function server(revision, rows = [], milestone = 0) {
  const receipts = new Map();
  const remote = { revision, rows, reads: [], writes: [] };
  remote.request = async (path, batch) => {
    if (path === 'rpc/can_sync') return true;
    if (path === 'rpc/apply_reading_change') {
      remote.writes.push(batch);
      if (receipts.has(batch.p_operation)) return receipts.get(batch.p_operation);
      if (batch.p_base_revision !== remote.revision) throw Object.assign(new Error(), { status: 409 });
      for (const change of batch.p_changes) {
        const { id, action, position, state, book } = change;
        const old = remote.rows.find(row => row.id === id);
        remote.rows = remote.rows.filter(row => row.id !== id);
        const revision = remote.revision + 1;
        if (action === 'delete') remote.rows.push({ id, state: 'deleted', revision });
        else if (action === 'finish') {
          const { percent, currentPage, active, mark, ...details } = old.book;
          remote.rows.push({ id, state: 'finished', position, book: { ...details, endDate: change.endDate }, revision });
        } else {
          if (action === 'restore') equal(old.state, 'deleted');
          if (action === 'resolve') equal(old.state, state === 'reading' ? 'finished' : 'reading');
          if (action === 'save' && old) equal(old.state, state);
          remote.rows.push({ id, position, state, book, revision });
        }
      }
      milestone = batch.p_milestone_cm === 0 ? 0 : Math.max(milestone, batch.p_milestone_cm ?? 0);
      receipts.set(batch.p_operation, remote.revision + 1);
      return ++remote.revision;
    }
    const query = new URL(path, 'https://example.test').searchParams;
    equal(query.get('reader_id'), 'eq.alice');
    if (path.startsWith('reading_libraries?')) {
      return remote.revision ? [{ revision: remote.revision, milestone_cm: milestone }] : [];
    }
    ok(path.startsWith('reading_copies?'));
    const [lower, upper] = query.getAll('revision');
    const offset = Number(query.get('offset'));
    remote.reads.push([lower, upper, offset]);
    const matches = remote.rows.filter(r => r.revision > Number(lower.slice(3)) && r.revision <= Number(upper.slice(4)));
    return matches.slice(offset, offset + Number(query.get('limit')));
  };
  return remote;
}

test('empty and unchanged libraries skip copies, then pull only the new bookmark and finish once', async () => {
  const empty = device([], [], 0);
  const cloud = server(0);
  equal(await syncLibrary(empty.local, cloud.request), 'current');
  const { local } = device();
  cloud.revision = 1;
  equal(await syncLibrary(local, cloud.request), 'current');
  deepEqual(cloud.reads, []);
  cloud.revision = 2;
  cloud.rows = [copy({ ...reading, percent: 42.25 }, 0, 'reading')];
  equal(await syncLibrary(local, cloud.request), 'current');
  equal(readBookmarks(local)[0].percent, 42.25);
  cloud.revision = 3;
  const done = { ...first, id: reading.id, endDate: '2026-01-12' };
  cloud.rows = [copy(done, 2, 'finished', 3)];
  equal(await syncLibrary(local, cloud.request), 'current');
  equal(await syncLibrary(local, cloud.request), 'current');
  deepEqual(readStack(local), [first, second, done]);
  deepEqual(readBookmarks(local), []);
  deepEqual(cloud.reads, [['gt.1', 'lte.2', 0], ['gt.2', 'lte.3', 0]]);
});

test('a newer order, deletes, edits and earned comparisons arrive together across pages', async () => {
  const { local } = device();
  const edited = { ...second, title: 'Updated' };
  const rows = [copy(edited, 0), { id: first.id, state: 'deleted', revision: 2 }];
  for (let n = 1; n <= 499; n++) rows.push(copy({ ...first, id: 'added' + n }, n));
  const cloud = server(2, rows, 40);
  equal(await syncLibrary(local, cloud.request), 'current');
  deepEqual(cloud.reads.map(r => r[2]), [0, 500]);
  equal(readStack(local).length, 500);
  deepEqual(readStack(local)[0], edited);
  equal(readStack(local).at(-1).id, 'added499');
  equal(recordMilestone(local, 0), 3);
  deepEqual(readBookmarks(local), [reading]);
});

test('unrelated queued progress survives an incoming title change and reaches the account', async () => {
  const { local } = device();
  const corrected = { ...first, title: 'Corrected' };
  const cloud = server(2, [copy(corrected, 0)]);
  saveBookmarks(local, [{ ...reading, percent: 21 }]);
  equal(await syncLibrary(local, cloud.request), 'current');
  equal(readBookmarks(local)[0].percent, 21);
  deepEqual(readStack(local)[0], corrected);
  equal(cloud.rows.find(row => row.id === reading.id).book.percent, 21);
  equal(local.connection().outbox.length, 0);
  equal(local.connection().revision, 3);
});

test('overlapping edits stay on both sides, other updates arrive and a reload does not retry the conflict', async () => {
  const { local } = device();
  const other = copy({ ...reading, percent: 87 }, 0, 'reading');
  const cloud = server(2, [other, copy({ ...second, pages: 999 }, 1)]);
  saveBookmarks(local, [{ ...reading, percent: 28 }]);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(reviewConflict(local).device[0].book.percent, 28);
  equal(reviewConflict(local).account[0].book.percent, 87);
  equal(readBookmarks(local)[0].percent, 28);
  equal(readStack(local)[1].pages, 999);
  deepEqual(local.connection().review.rows, [other]);
  equal(cloud.rows[0].book.percent, 87);
  equal(cloud.writes.length, 1);
});

test('a local reset cannot erase a newer remote book or its reward', async () => {
  const { local } = device();
  resetStack(local, readStack(local));
  const newer = copy({ ...first, id: 'new' }, 2);
  const cloud = server(2, [newer], 25);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  deepEqual(readStack(local), []);
  deepEqual(reviewConflict(local).account.map(row => row.id), [first.id, second.id, newer.id]);
  equal(local.connection().review.milestone, 25);
  deepEqual(readBookmarks(local), [reading]);
});

test('a paused backend, a slow reply after account switch and an unstable read never install data', async () => {
  const { local, storage } = device();
  const original = local.connection();
  const cloud = server(2, [copy({ ...first, title: 'Elsewhere' }, 0)]);
  equal(await syncLibrary(local, async () => { throw new Error('Paused'); }), 'retry');
  for (const change of [() => { storage.active = 'bob'; }, () => { cloud.revision++; }]) {
    const result = await syncLibrary(local, async (...args) => {
      const reply = await cloud.request(...args);
      if (args[0].startsWith('reading_copies?')) change();
      return reply;
    });
    storage.active = 'alice';
    equal(result, 'retry');
    deepEqual(local.connection(), original);
  }
});

test('an open draft delays a remote update and a local edit during the fetch is never overwritten', async () => {
  const { local } = device();
  const cloud = server(2, [copy({ ...reading, percent: 58 }, 0, 'reading')]);
  equal(await syncLibrary(local, cloud.request, () => false), 'waiting');
  deepEqual(readBookmarks(local), [reading]);
  const result = await syncLibrary(local, async (...args) => {
    const reply = await cloud.request(...args);
    if (args[0].startsWith('reading_copies?')) saveBookmarks(local, [{ ...reading, percent: 64 }]);
    return reply;
  });
  ok(result !== 'current');
  equal(readBookmarks(local)[0].percent, 64);
  equal(local.connection().outbox.length, 1);
});

test('a write acknowledgement alone cannot report success or cause a second write', async () => {
  const { local } = device();
  const cloud = server(1);
  saveBookmarks(local, [{ ...reading, percent: 35 }]);
  equal(await syncLibrary(local, (...args) => {
    if (args[0].startsWith('reading_libraries?')) throw new Error('Paused');
    return cloud.request(...args);
  }), 'retry');
  equal(local.connection().revision, 1);
  equal(readBookmarks(local)[0].percent, 35);
  cloud.rows.push(copy({ ...second, title: 'Changed elsewhere' }, 1, 'finished', ++cloud.revision));
  equal(await syncLibrary(local, cloud.request), 'current');
  equal(readStack(local)[1].title, 'Changed elsewhere');
  equal(cloud.writes.length, 1);
});

test('a remote deletion stays available for review alongside an offline bookmark', async () => {
  const { local } = device();
  saveBookmarks(local, [{ ...reading, percent: 53 }]);
  const deletion = { id: reading.id, state: 'deleted', revision: 2 };
  const cloud = server(2, [deletion]);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(readBookmarks(local)[0].percent, 53);
  deepEqual(local.connection().review.rows, [deletion]);
});

test('independent additions at the same position keep both books in finish date order', async () => {
  const { local } = device([], []);
  const later = { ...first, endDate: '2026-03-04' };
  const earlier = { ...second, endDate: '2026-02-01' };
  saveStack(local, [later]);
  const cloud = server(2, [copy(earlier, 0)]);
  equal(await syncLibrary(local, cloud.request), 'current');
  deepEqual(readStack(local), [earlier, later]);
  const other = device([], []);
  equal(await syncLibrary(other.local, cloud.request), 'current');
  deepEqual(readStack(other.local), [earlier, later]);
});

test('independent changes to the same copy combine without a prompt', async () => {
  const { local } = device();
  saveBookmarks(local, [{ ...reading, percent: 6 }]);
  const cloud = server(2, [copy({ ...reading, title: 'Corrected' }, 0, 'reading')]);
  equal(await syncLibrary(local, cloud.request), 'current');
  deepEqual(readBookmarks(local), [{ ...reading, title: 'Corrected', percent: 6 }]);
  equal(cloud.rows[0].book.percent, 6);
});

test('choose lower progress after reload, retry a lost reply and converge with the other device', async () => {
  const { local, storage } = device();
  const other = device();
  const cloud = server(1);
  saveBookmarks(local, [{ ...reading, percent: 5 }]);
  saveBookmarks(other.local, [{ ...reading, percent: 70, author: 'Lee' }]);
  equal(await syncLibrary(other.local, cloud.request), 'current');
  equal(await syncLibrary(local, cloud.request), 'conflict');
  const reopened = libraryStorage(storage, 'alice', () => storage.active);
  const review = reviewConflict(reopened);
  equal(review.device[0].book.percent, 5);
  equal(review.account[0].book.percent, 70);
  review.choose('device');
  const lost = await syncLibrary(reopened, async (...args) => {
    const result = await cloud.request(...args);
    if (args[0] === 'rpc/apply_reading_change') throw new Error('Lost reply');
    return result;
  });
  equal(lost, 'retry');
  equal(await syncLibrary(reopened, cloud.request), 'current');
  deepEqual(cloud.writes.at(-1), cloud.writes.at(-2));
  equal(await syncLibrary(other.local, cloud.request), 'current');
  deepEqual(readBookmarks(other.local), [{ ...reading, percent: 5, author: 'Lee' }]);
  deepEqual(readBookmarks(reopened), readBookmarks(other.local));
  equal(cloud.revision, 3);
});

test('editing and deleting the same copy needs an explicit choice, including an explicit restore', async () => {
  for (const side of ['account', 'device']) {
    const a = device().local, b = device().local;
    const cloud = server(1, [copy(reading, 0, 'reading', 1)]);
    saveBookmarks(a, []);
    saveBookmarks(b, [{ ...reading, percent: 8 }]);
    equal(await syncLibrary(a, cloud.request), 'current');
    equal(await syncLibrary(b, cloud.request), 'conflict');
    const plan = reviewConflict(b);
    equal(plan.account[0].state, 'deleted');
    plan.choose(side);
    equal(await syncLibrary(b, cloud.request), 'current');
    equal(await syncLibrary(a, cloud.request), 'current');
    deepEqual(readBookmarks(a), readBookmarks(b));
    equal(readBookmarks(a).length, side === 'device' ? 1 : 0);
    equal(cloud.writes.at(-1).p_changes[0].action, side === 'device' ? 'restore' : 'save');
    equal(cloud.rows.length, 1);
  }
});

test('progress against a finish can put the same copy on either shelf, exactly once', async () => {
  for (const side of ['account', 'device']) {
    const a = device().local, b = device().local;
    const cloud = server(1, [copy(reading, 0, 'reading', 1)]);
    finishBook(a, { book: reading, endDate: '2026-04-02', stack: readStack(a),
      expectedStack: readStack(a), remaining: [], expectedBookmarks: [reading] });
    saveBookmarks(b, [{ ...reading, percent: 48 }]);
    equal(await syncLibrary(a, cloud.request), 'current');
    equal(await syncLibrary(b, cloud.request), 'conflict');
    const plan = reviewConflict(b);
    equal(plan.account[0].state, 'finished');
    plan.choose(side);
    equal(await syncLibrary(b, cloud.request), 'current');
    equal(await syncLibrary(a, cloud.request), 'current');
    deepEqual(readBookmarks(a), readBookmarks(b));
    deepEqual(readStack(a), readStack(b));
    equal(readBookmarks(a).length, side === 'device' ? 1 : 0);
    equal(readStack(a).length + readBookmarks(a).length, 3);
    equal(cloud.rows.length, 1);
  }
});

test('reset names every affected book, preserves bookmarks and can be cancelled or confirmed', async () => {
  for (const side of ['account', 'device']) {
    const a = device().local, b = device().local;
    const cloud = server(1, [copy(first, 0, 'finished', 1), copy(second, 1, 'finished', 1)]);
    const added = { ...first, id: 'new', title: 'New book', pages: 3000 };
    saveStack(a, [first, second, added]);
    resetStack(b, readStack(b));
    equal(await syncLibrary(a, cloud.request), 'current');
    equal(await syncLibrary(b, cloud.request), 'conflict');
    const plan = reviewConflict(b);
    ok(plan.reset);
    equal(plan.account.length, 3);
    equal(plan.milestone, 15);
    plan.choose(side);
    equal(await syncLibrary(b, cloud.request), 'current');
    equal(await syncLibrary(a, cloud.request), 'current');
    deepEqual(readStack(a), side === 'device' ? [] : [first, second, added]);
    deepEqual(readStack(a), readStack(b));
    deepEqual(readBookmarks(a), [reading]);
    deepEqual(readBookmarks(b), [reading]);
    equal(a.getItem(REWARD_KEY), side === 'device' ? '0' : '15');
    equal(a.getItem(REWARD_KEY), b.getItem(REWARD_KEY));
  }
});

test('a postponed conflict lets unrelated edits sync, and stale review buttons cannot overwrite newer work', async () => {
  const { local } = device();
  const cloud = server(2, [copy({ ...reading, percent: 77 }, 0, 'reading')]);
  saveBookmarks(local, [{ ...reading, percent: 2 }]);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  const stale = reviewConflict(local);
  saveStack(local, [{ ...first, title: 'Independent' }, second]);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(cloud.rows.find(r => r.id === 'a').book.title, 'Independent');
  throws(() => stale.choose('account'));
  const plan = reviewConflict(local);
  cloud.rows = [copy({ ...reading, percent: 90 }, 0, 'reading', ++cloud.revision)];
  plan.choose('device');
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(reviewConflict(local).account[0].book.percent, 90);
  equal(readBookmarks(local)[0].percent, 2);
});

test('a conflict parked by the previous build can be reviewed without losing a queued addition', async () => {
  const { local } = device();
  const other = copy({ ...reading, percent: 88 }, 0, 'reading');
  const cloud = server(2, [copy(first, 0, 'finished', 1), copy(second, 1, 'finished', 1), other]);
  saveBookmarks(local, [{ ...reading, percent: 17 }]);
  const added = { ...first, id: 'new' };
  saveStack(local, [first, second, added]);
  const saved = local.connection();
  delete saved.originals;
  local.saveConnection({ ...saved, revision: 2, blocked: 'conflict',
    review: { rows: [other], milestone: 0, revision: 2 } });
  equal(await syncLibrary(local, cloud.request), 'conflict');
  equal(cloud.rows.filter(row => row.id === 'new').length, 1);
  const plan = reviewConflict(local);
  equal(plan.device[0].book.percent, 17);
  plan.choose('account');
  equal(await syncLibrary(local, cloud.request), 'current');
  equal(readBookmarks(local)[0].percent, 88);
  deepEqual(readStack(local), [first, second, added]);
});

test('both reset choices keep a new local book added after the reset', async () => {
  for (const side of ['device', 'account']) {
    const { local } = device();
    const original = [copy(first, 0, 'finished', 1), copy(second, 1, 'finished', 1)];
    const remote = { ...first, id: 'remote' }, added = { ...first, id: 'new' };
    const cloud = server(2, [...original, copy(remote, 2)]);
    resetStack(local, readStack(local));
    saveStack(local, [added]);
    equal(await syncLibrary(local, cloud.request), 'conflict');
    reviewConflict(local).choose(side);
    equal(await syncLibrary(local, cloud.request), 'current');
    const other = device([], [], 0);
    equal(await syncLibrary(other.local, cloud.request), 'current');
    deepEqual(readStack(local), readStack(other.local));
    equal(readStack(local).filter(row => row.id === 'new').length, 1);
    equal(readStack(local).length, side === 'device' ? 1 : 4);
  }
});

test('a failed choice or account switch keeps the original review intact', async () => {
  const { local, storage } = device();
  saveBookmarks(local, []);
  const cloud = server(2, [copy({ ...reading, percent: 63 }, 0, 'reading')]);
  equal(await syncLibrary(local, cloud.request), 'conflict');
  const plan = reviewConflict(local);
  const before = local.connection();
  storage.active = 'bob';
  throws(() => plan.choose('device'));
  storage.active = 'alice';
  storage.setItem = () => { throw new Error('Out of space'); };
  throws(() => plan.choose('account'));
  deepEqual(local.connection(), before);
});
