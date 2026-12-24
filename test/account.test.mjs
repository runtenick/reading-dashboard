import { test } from 'node:test';
import { equal, deepEqual, throws } from 'node:assert/strict';
import { readStack, readBookmarks, saveStack, saveBookmarks, recordMilestone, resetStack } from '../web/stack.mjs';
import { libraryStorage, sessionStorageFor, currentReader } from '../web/accounts.mjs';

function memory() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

test('signing in never attaches the guest stack, bookmarks or rewards to a reader', () => {
  const device = memory();
  const guest = [{ id: 'guest', title: 'Guest book', pages: 10 }];
  saveStack(device, guest);
  saveBookmarks(device, [{ id: 'bookmark', title: 'Guest reading', pages: 25, currentPage: 5 }]);
  recordMilestone(device, 4);
  let active = 'alice';
  const alice = libraryStorage(device, active, () => active);
  deepEqual(readStack(alice), []);
  deepEqual(readBookmarks(alice), []);
  equal(recordMilestone(alice, 0), 0);
  saveStack(alice, [{ id: 'a', title: 'Alice book', pages: 12 }]);
  saveBookmarks(alice, [{ id: 'b', title: 'Alice bookmark', pages: null, percent: 10 }]);
  recordMilestone(alice, 3);

  active = 'bob';
  const bob = libraryStorage(device, active, () => active);
  deepEqual(readStack(bob), []);
  deepEqual(readBookmarks(bob), []);
  equal(recordMilestone(bob, 0), 0);
  throws(() => resetStack(alice));
  saveStack(bob, [{ id: 'c', title: 'Bob book', pages: 14 }]);
  active = 'alice';
  equal(readStack(alice)[0].title, 'Alice book');
  equal(readBookmarks(alice)[0].percent, 10);
  equal(recordMilestone(alice, 0), 3);
  active = null;
  deepEqual(readStack(device), guest);
  equal(readBookmarks(device)[0].currentPage, 5);
  equal(recordMilestone(device, 0), 4);
});

test('expired, malformed and anonymous sessions cannot open a saved account library', () => {
  const now = 1800000000;
  const user = { id: 'one', email: 'reader@example.test' };
  const session = { user, expires_at: now + 10, access_token: 'fixture' };
  equal(currentReader(session, now).id, user.id);
  for (const invalid of [null, {}, { ...session, expires_at: now },
    { ...session, user: { ...user, is_anonymous: true } }, { ...session, user: {} }]) {
    equal(currentReader(invalid, now), null);
  }
});

test('the persisted session omits Google provider tokens and keeps the PKCE verifier separate', () => {
  const device = memory();
  const storage = sessionStorageFor(device, 'auth');
  storage.setItem('auth-code-verifier', 'fixture');
  storage.setItem('auth', JSON.stringify({ access_token: 'session', provider_token: 'google', provider_refresh_token: 'refresh' }));
  equal(device.getItem('auth-code-verifier'), 'fixture');
  deepEqual(JSON.parse(device.getItem('auth')), { access_token: 'session' });
});
