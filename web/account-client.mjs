import { AuthClient } from '@supabase/auth-js';
import { currentReader, sessionStorageFor, libraryStorage } from './accounts.mjs';
import { setupReview } from './review.mjs';
import { syncLibrary } from './sync.mjs';
import { reviewTransfer, same } from './transfer.mjs';

const origin = 'https://reading-stack-test.runtenick2.workers.dev';
const project = 'https://qtmlzoytzzxbrkoyayih.supabase.co';
const url = project + '/auth/v1';
const sessionKey = 'reading-stack.test.session';
const pendingKey = 'reading-stack.test.pending';
const $ = id => document.getElementById(id);

function message(text) {
  $('account-status').textContent = text;
  $('account-status').hidden = !text;
}

function setupTransfer(readerId, device, library, request) {
  const connect = $('connect-library');
  const review = $('library-review');
  const confirm = $('confirm-transfer');
  const cancel = $('cancel-transfer');
  let attempt = 0;
  function reset() {
    attempt++;
    review.hidden = true;
    confirm.onclick = null;
    connect.hidden = false;
    connect.disabled = false;
    message('');
  }
  function counts({ finished, reading }) {
    return finished.length + ' finished, ' + reading.length + (reading.length === 1 ? ' bookmark' : ' bookmarks');
  }
  connect.hidden = false;
  cancel.onclick = reset;
  $('settings').addEventListener('close', reset);
  connect.onclick = async () => {
    const current = ++attempt;
    connect.disabled = true;
    message('Checking both libraries…');
    try {
      const plan = await reviewTransfer(readerId, device, library, request);
      if (attempt !== current) return;
      message('');
      const source = plan.fromGuest ? 'Guest stack' : 'Signed in on this device';
      $('transfer-counts').textContent = source + ' · ' + counts(plan.device) + '\nAccount · ' + counts(plan.cloud);
      const notes = {
        empty: 'Neither library has saved books. The sample stays here.',
        conflict: 'Both libraries have saved data. Nothing will be combined or replaced.',
        download: 'Open a copy of the account library on this device.',
        upload: 'Save a copy to this account. Your original stays on this device.',
        retry: 'Retry the previous transfer and check the saved copy.'
      };
      $('transfer-note').textContent = notes[plan.action] + (plan.confirm
        ? ' The copy includes book details, dates, order, designs, bookmarks and unlocked comparisons.' : '');
      connect.hidden = true;
      review.hidden = false;
      confirm.hidden = !plan.confirm;
      if (!plan.confirm) return;
      confirm.textContent = { upload: 'Save to account', retry: 'Retry transfer', download: 'Open library' }[plan.action];
      confirm.onclick = async () => {
        review.hidden = true;
        message('Checking the saved copy…');
        try {
          await plan.confirm();
          sessionStorage.setItem('reading-stack.show-account', 'signed-in');
          location.reload();
        } catch {
          reset();
          message('Could not confirm the transfer. Your local books are safe. Choose Connect library to check again.');
        }
      };
    } catch {
      if (attempt !== current) return;
      reset();
      message('Could not check both libraries. Check your connection and browser storage, then try again.');
    }
  };
}

function setupSync(library, request, active, dashboard) {
  const enable = $('enable-sending');
  const retry = $('retry-edits');
  const status = $('edit-status');
  let busy = false, rerun = false, waiting = false, timer, delay = 2000;
  let displayed = library.connection().values;

  function show(saved, state) {
    const pending = Boolean(saved.outbox?.length || saved.review);
    $('review-edits').hidden = !saved.review || Boolean(saved.outbox?.length);
    const messages = {
      offline: pending ? 'Offline. Changes are on this device only. They will sync when you reconnect.' : 'Offline. You can keep reading.',
      syncing: 'Syncing…',
      current: 'Up to date',
      waiting: 'New changes are waiting. Finish or close the open form to see them.',
      retry: 'Sync failed. Your books are safe on this device. We will try again automatically.',
      access: 'Sync needs attention. Sign back in to this account to resume.',
      conflict: 'Sync needs attention. This device and the account have overlapping changes. Both versions are saved for review.',
      rejected: 'Sync needs attention. The account could not accept an edit. Your edits are on this device only.',
      local: 'Changes are on this device only.'
    };
    waiting = state === 'waiting';
    enable.hidden = Boolean(saved.sendEdits);
    retry.hidden = !['retry', 'access'].includes(state);
    $('account-note').textContent = saved.sendEdits
      ? 'Library connected. This device checks for changes when you return or reconnect.'
      : 'Library connected. Turn on sync to send pending edits and receive changes from your account.';
    status.textContent = messages[state];
    status.dataset.state = state;
    status.hidden = false;
    document.body.classList.toggle('pending-edits', pending);
    $('menu').setAttribute('aria-label', 'Stack settings. ' + messages[state]);
    $('sign-out').textContent = pending ? 'Sign out and keep edits here' : 'Sign out';
  }

  function refresh() {
    const { values } = library.connection();
    if (same(displayed, values)) return true;
    if (!dashboard.canApply()) return false;
    displayed = values;
    dashboard.refresh();
    return true;
  }

  async function sync() {
    if (!active()) return;
    clearTimeout(timer);
    const saved = library.connection();
    if (!saved?.sendEdits) return show(saved, 'local');
    if (!navigator.onLine) return show(saved, saved.review && !saved.outbox?.length ? 'conflict' : 'offline');
    if (busy) {
      rerun = true;
      return;
    }
    busy = true;
    show(saved, 'syncing');
    const result = await syncLibrary(library, request, dashboard.canApply, refresh);
    busy = false;
    if (!active()) return;
    if (rerun || result === 'again') {
      rerun = false;
      return sync();
    }
    const current = library.connection();
    let state = navigator.onLine ? result : 'offline';
    if (state === 'current' && !refresh()) state = 'waiting';
    if (state === 'current' && current.outbox?.length) return sync();
    show(current, state);
    if (state === 'retry') {
      timer = setTimeout(sync, delay);
      delay = Math.min(delay * 2, 60000);
    } else delay = 2000;
  }
  enable.onclick = () => {
    try {
      library.saveConnection({ ...library.connection(), sendEdits: true });
      sync();
    } catch {
      message('Could not enable sync. Check browser storage and try again.');
    }
  };
  setupReview(library, () => {
    refresh();
    sync();
  });
  retry.onclick = sync;
  for (const event of ['online', 'offline', 'focus']) window.addEventListener(event, sync);
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  document.addEventListener('close', () => { if (waiting && dashboard.canApply()) sync(); }, true);
  window.addEventListener('storage', event => {
    if (active() && event.key === 'reader.' + library.readerId + '.connection') {
      refresh();
      sync();
    }
  });
  sync();
  return {
    sync,
    edited() {
      if (!active()) return;
      displayed = library.connection().values;
      sync();
    }
  };
}

async function openAccount() {
  const showAccount = sessionStorage.getItem('reading-stack.show-account');
  sessionStorage.removeItem('reading-stack.show-account');
  const params = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const code = params.get('code');
  const cancelled = params.has('error') || params.has('error_code') || fragment.has('error');
  if (code || cancelled || location.hash) history.replaceState(null, '', '/');
  const device = window.localStorage;
  const storage = sessionStorageFor(device, sessionKey);
  const storedSession = () => JSON.parse(storage.getItem(sessionKey));
  const wasSignedIn = Boolean(storage.getItem(sessionKey));
  const headers = { apikey: TEST_SUPABASE_KEY };
  const auth = new AuthClient({
    url, headers, storage, storageKey: sessionKey,
    flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true,
    fetch: (input, options) => fetch(input, { ...options, signal: AbortSignal.timeout(8000), cache: 'no-store' })
  });

  const pending = () => Number(device.getItem(pendingKey)) > Date.now();
  const validCode = value => /^[a-zA-Z0-9_-]{20,256}$/.test(value);
  async function exchange(value) {
    if (!pending() || !validCode(value)) {
      message('Start sign-in again to get a new code.');
      return;
    }
    device.removeItem(pendingKey);
    $('finish-login').hidden = true;
    const { error } = await auth.exchangeCodeForSession(value);
    if (error) message('Could not finish sign-in. Start again when connected.');
    else message('Signed in. Your guest books stayed separate.');
  }

  await auth.initialize();
  if (cancelled) {
    device.removeItem(pendingKey);
    message((params.get('error_code') ?? fragment.get('error_code')) === 'signup_disabled'
      ? 'This test is invitation only. Choose an approved Google account.'
      : 'Sign-in cancelled or declined. Your books are unchanged.');
  } else if (code && pending()) {
    await exchange(code);
  } else if (code && validCode(code)) {
    // A Home Screen app can have different storage from the browser Google opens.
    // Only the original app has the verifier needed to use this short-lived code.
    message('Started from your Home Screen? Copy the code and paste it in Stack settings in that app. Never share it.');
    $('copy-code').hidden = false;
    $('copy-code').onclick = async () => {
      try {
        await navigator.clipboard.writeText(code);
        message('Code copied. Return to the app and open Stack settings.');
      } catch {
        message('Could not copy. Allow clipboard access or sign in from this browser.');
      }
    };
  }

  const session = storedSession();
  const reader = currentReader(session);
  const activeId = () => currentReader(storedSession())?.id ?? null;
  const readerId = reader?.id ?? null;
  let syncing;
  const library = libraryStorage(device, readerId, activeId, () => syncing?.edited());
  if (reader) {
    $('account-title').textContent = reader.email;
    $('account-note').textContent = 'Books stay here until you connect. Connected devices share changes through your account.';
    $('empty-heading').textContent = 'No finished books in this stack';
  } else if (wasSignedIn && !code && !cancelled) {
    message('Your session expired. Sign in again when connected. Your books are still on this device.');
  }
  $('account').hidden = false;
  $('sign-in').hidden = Boolean(reader);
  $('sign-out').hidden = !reader;
  if (showAccount === 'ended' && !reader) message('Your session ended. Sign back in to the same account to send any pending edits.');
  if (showAccount === 'pending' && !reader) message('Signed out. Pending edits stay here until you sign back in to the same account.');
  if (code || cancelled || showAccount === 'signed-in') $('settings').showModal();

  // Never reuse a rendered stack, an open editor or Undo across identities.
  let expiryTimer;
  let leaving = false;
  let connecting = false;
  function checkSession() {
    if (leaving) return;
    clearTimeout(expiryTimer);
    const current = storedSession();
    if ((currentReader(current)?.id ?? null) !== readerId) {
      leaving = true;
      document.body.hidden = true;
      try {
        sessionStorage.setItem('reading-stack.show-account', reader ? 'ended' : 'signed-in');
      } finally {
        location.replace('/');
      }
      return;
    }
    if (reader) expiryTimer = setTimeout(checkSession, current.expires_at * 1000 - Date.now() + 50);
    $('finish-login').hidden = !installed || Boolean(reader) || !pending();
  }
  checkSession();
  auth.onAuthStateChange(event => {
    checkSession();
    if (event === 'TOKEN_REFRESHED') syncing?.sync();
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === sessionKey) checkSession();
  });
  window.addEventListener('pagehide', event => {
    if (event.persisted) document.body.hidden = true;
  });
  window.addEventListener('pageshow', event => {
    checkSession();
    if (!leaving) document.body.hidden = false;
    if (event.persisted && connecting) message('Sign-in cancelled. Your books are unchanged.');
  });
  document.addEventListener('visibilitychange', checkSession);

  $('sign-in').onclick = async () => {
    $('sign-in').disabled = true;
    message('Connecting to Google…');
    try {
      const response = await fetch(url + '/settings', { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const { disable_signup, external } = await response.json();
      if (disable_signup !== true || external?.google !== true ||
          Object.entries(external).some(([name, enabled]) => name !== 'google' && enabled)) {
        message('Test sign-in is unavailable. You can keep reading as a guest.');
        return;
      }
      device.setItem(pendingKey, String(Date.now() + 5 * 60 * 1000));
      connecting = true;
      const { error } = await auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: origin + '/', scopes: 'openid', queryParams: { prompt: 'select_account' } }
      });
      if (error) throw error;
      checkSession();
    } catch {
      connecting = false;
      device.removeItem(pendingKey);
      message('Could not connect. Keep reading as a guest and try again when online.');
    } finally {
      $('sign-in').disabled = false;
    }
  };
  $('finish-login').onsubmit = async event => {
    event.preventDefault();
    const value = $('login-code').value.trim();
    $('login-code').value = '';
    await exchange(value);
    checkSession();
  };
  $('sign-out').onclick = async () => {
    const saved = library.connection();
    if (saved?.outbox?.length || saved?.review) sessionStorage.setItem('reading-stack.show-account', 'pending');
    $('sign-out').disabled = true;
    leaving = true;
    device.removeItem(pendingKey);
    message('Signing out…');
    $('settings').replaceChildren($('account-status'));
    $('settings').oncancel = event => event.preventDefault();
    try {
      await auth.signOut({ scope: 'local' });
    } finally {
      if (activeId() === readerId) storage.removeItem(sessionKey);
      location.replace('/');
    }
  };
  async function request(path, body) {
    const session = storedSession();
    if (leaving || currentReader(session)?.id !== readerId) throw new Error('Account changed.');
    const response = await fetch(project + '/rest/v1/' + path, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { ...headers, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      cache: 'no-store', signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw Object.assign(new Error('Library unavailable.'), { status: response.status });
    const data = await response.json();
    if (leaving || activeId() !== readerId) throw new Error('Account changed.');
    return data;
  }
  if (reader && library.connection()?.values) {
    return { reader, storage: library, startSync(dashboard) {
      syncing = setupSync(library, request, () => !leaving && activeId() === readerId, dashboard);
    } };
  }
  if (reader) setupTransfer(readerId, device, library, request);
  return { reader, storage: library };
}

export const account = location.origin === origin ? await openAccount().catch(() => {
  $('account').hidden = false;
  $('sign-in').hidden = true;
  message('Sign-in is unavailable. Check browser storage and reload.');
  return null;
}) : null;
