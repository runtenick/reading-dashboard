// Serve the isolated build in Chromium without sending any requests to live services.
import { chromium } from 'playwright-core';
import { equal, deepEqual, ok } from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { files } from './assets.mjs';

const site = 'https://reading-stack-test.runtenick2.workers.dev';
const auth = 'https://qtmlzoytzzxbrkoyayih.supabase.co';
const browser = await chromium.launch({
  // Never resolve a live host if a request escapes the local routes.
  args: ['--host-resolver-rules=MAP * ~NOTFOUND'],
  executablePath: process.env.CHROME_PATH ?? ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync)
});
const errors = [];
let transfer, revision = 0;
const copies = new Map(), receipts = new Map();
const edits = [];
let user = 'alice', challenge, outcome = 'success', logout = 0;
const code = '00000000-0000-4000-8000-000000000001';

async function openDevice(standalone = false, desktop = false) {
  const context = await browser.newContext({
    viewport: desktop ? { width: 1280, height: 840 } : { width: 390, height: 844 },
    isMobile: !desktop, hasTouch: !desktop, serviceWorkers: 'block'
  });
  if (standalone) await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await context.route('**/*', async route => {
    const request = route.request();
    const { origin, pathname, searchParams } = new URL(request.url());
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (origin === site && files.includes(file)) return route.fulfill({ path: 'dist-accounts/' + file });
    if (origin === auth) {
      if (pathname.startsWith('/rest/v1/')) {
        equal(request.headers().authorization, 'Bearer sample');
        equal(request.headers().apikey, 'sb_publishable_fixture');
        if (pathname === '/rest/v1/rpc/can_sync') {
          if (outcome === 'paused') return route.fulfill({ status: 503 });
          return route.fulfill({ json: true });
        }
        if (pathname === '/rest/v1/rpc/apply_reading_change') {
          const batch = request.postDataJSON();
          equal(batch.p_reader, 'tester');
          if (batch.p_base_revision > 0) {
            edits.push(batch);
            if (edits.length === 1) return route.fulfill({ status: 503 });
          } else transfer ??= batch;
          const receipt = receipts.get(batch.p_operation);
          if (receipt) {
            deepEqual(batch, receipt.batch);
            return route.fulfill({ json: receipt.revision });
          }
          if (batch.p_base_revision !== revision) return route.fulfill({ status: 409, json: { code: 'PT409' } });
          revision++;
          for (const { id, state, position, book, action, endDate } of batch.p_changes) {
            if (action === 'finish') {
              const { percent, currentPage, active, mark, ...details } = copies.get(id).book;
              copies.set(id, { id, state: 'finished', position, revision, book: { ...details, endDate } });
            } else {
              equal(action, 'save');
              copies.set(id, { id, state, position, revision, book });
            }
          }
          receipts.set(batch.p_operation, { revision, batch });
          if (revision === 1 || edits.length === 3 || edits.length === 7) return route.abort();
          return route.fulfill({ json: revision });
        }
        equal(searchParams.get('reader_id'), 'eq.tester');
        if (pathname === '/rest/v1/reading_libraries') {
          return route.fulfill({ json: transfer ? [{ revision, milestone_cm: transfer.p_milestone_cm ?? 0 }] : [] });
        }
        if (pathname === '/rest/v1/reading_copies') {
          const [lower, upper] = searchParams.getAll('revision');
          return route.fulfill({ json: [...copies.values()].filter(row =>
            row.revision > Number(lower.slice(3)) && row.revision <= Number(upper.slice(4))) });
        }
      }
      if (pathname === '/auth/v1/settings') {
        if (outcome === 'paused') return route.fulfill({ status: 503 });
        return route.fulfill({ json: { disable_signup: outcome !== 'public', external: { google: true } } });
      }
      if (pathname === '/auth/v1/authorize') {
        equal(searchParams.get('provider'), 'google');
        equal(searchParams.get('redirect_to'), site + '/');
        equal(searchParams.get('code_challenge_method'), 's256');
        challenge = searchParams.get('code_challenge');
        const destination = outcome === 'cancel' ? '?error=access_denied' : '?code=' + code;
        // Start a new navigation. Redirect chains can bypass Playwright's route handler.
        const callback = site + '/' + (outcome === 'split' ? '' : destination);
        return route.fulfill({
          contentType: 'text/html',
          body: '<script>location.replace(' + JSON.stringify(callback) + ')</script>'
        });
      }
      if (pathname === '/auth/v1/token') {
        if (searchParams.get('grant_type') === 'refresh_token') {
          return route.fulfill({ status: 400, json: { error: 'invalid_grant', message: 'Expired session' } });
        }
        const body = request.postDataJSON();
        equal(body.auth_code, code);
        equal(createHash('sha256').update(body.code_verifier).digest('base64url'), challenge);
        return route.fulfill({ json: {
          user: { id: user, email: user + '@example.test' }, access_token: 'sample',
          refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600
        } });
      }
      if (pathname === '/auth/v1/logout' && searchParams.get('scope') === 'local') {
        logout++;
        return route.fulfill({ status: 204 });
      }
    }
    errors.push('Unexpected network request to ' + pathname);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site);
  await page.waitForSelector('#count');
  return page;
}

async function settings(page) {
  await page.click('#open-menu');
  await page.click('#menu');
}

async function addBook(page, title) {
  await page.click('#open-menu');
  await page.click('#open-add');
  await page.fill('#title', title);
  await page.fill('#pages', '123');
  if (await page.isVisible('#keep')) await page.uncheck('#keep');
  await page.click('#save');
  await page.waitForSelector('#add-dialog', { state: 'hidden' });
}

try {
  const page = await openDevice();
  equal(await page.textContent('#count'), '22');
  await settings(page);
  outcome = 'public';
  await page.click('#sign-in');
  await page.getByText(/Test sign-in is unavailable/).waitFor();
  outcome = 'paused';
  await page.click('#sign-in');
  await page.getByText(/Could not connect/).waitFor();
  await page.click('#settings .close');
  await page.context().setOffline(true);
  await addBook(page, 'Guest book');
  await page.context().setOffline(false);
  await settings(page);
  outcome = 'cancel';
  await page.click('#sign-in');
  await page.getByText(/Sign-in cancelled/).waitFor();
  equal(page.url(), site + '/');
  equal(await page.textContent('#count'), '1');
  outcome = 'success';
  await page.click('#sign-in');
  await page.waitForSelector('#sign-out');
  equal(await page.textContent('#account-title'), 'alice@example.test');
  equal(await page.textContent('#count'), '0');
  await page.click('#settings .close');
  await addBook(page, 'Alice book');
  await page.reload();
  await page.getByText('Alice book', { exact: true }).first().waitFor();
  const secondTab = await page.context().newPage();
  secondTab.setDefaultTimeout(20000);
  await secondTab.goto(site);
  await secondTab.getByText('Alice book', { exact: true }).first().waitFor();
  await settings(page);
  await page.click('#sign-out');
  await secondTab.getByText('Guest book', { exact: true }).first().waitFor();
  equal(await secondTab.getByText('Alice book').count(), 0);
  await secondTab.close();
  await page.getByText('Guest book', { exact: true }).first().waitFor();
  equal(logout, 1);

  user = 'bob';
  await settings(page);
  await page.click('#sign-in');
  await page.waitForSelector('#sign-out');
  equal(await page.textContent('#account-title'), 'bob@example.test');
  equal(await page.textContent('#count'), '0');
  equal(await page.getByText('Alice book').count(), 0);
  await page.addInitScript(() => {
    const key = 'reading-stack.test.session';
    const session = JSON.parse(localStorage.getItem(key));
    if (session) localStorage.setItem(key, JSON.stringify({ ...session, expires_at: 1 }));
  });
  await page.reload();
  await page.getByText('Guest book', { exact: true }).first().waitFor();
  await settings(page);
  await page.getByText(/session expired/).waitFor();

  // The Home Screen app holds the verifier. A separate browser gets only a code.
  const installed = await openDevice(true);
  outcome = 'split';
  await settings(installed);
  await installed.click('#sign-in');
  await installed.waitForSelector('#settings', { state: 'hidden' });
  await installed.waitForURL(site + '/');
  await page.goto(site + '/?code=' + code);
  await page.waitForSelector('#copy-code');
  equal(await page.isVisible('#finish-login'), false);
  await settings(installed);
  await installed.fill('#login-code', code);
  await installed.click('#finish-login button');
  await installed.waitForSelector('#sign-out');
  equal(await installed.textContent('#account-title'), 'bob@example.test');
  await installed.click('#sign-out');
  await installed.waitForSelector('#count');
  equal(await installed.textContent('#count'), '22');

  // Sign in from a phone with a saved guest stack. Cancel once, then lose
  // the acknowledgement and finish the same transfer after a reload.
  user = 'tester';
  outcome = 'success';
  const phone = await openDevice();
  await phone.evaluate(() => {
    const key = 'reading-dashboard.stack.v1';
    const copy = () => ({ id: crypto.randomUUID(), title: 'Phone copy', pages: 100 });
    localStorage.setItem(key, JSON.stringify([copy(), copy()]));
    localStorage.setItem(key + '.reading', JSON.stringify([{ ...copy(), title: 'Next', pages: null, percent: 32.75 }]));
    localStorage.setItem(key + '.milestone', '15');
  });
  await phone.reload();
  await settings(phone);
  await phone.click('#sign-in');
  await phone.click('#connect-library');
  await phone.getByText(/Guest stack · 2 finished, 1 bookmark/).waitFor();
  await phone.click('#cancel-transfer');
  equal(transfer, undefined);
  await phone.click('#connect-library');
  await phone.click('#confirm-transfer');
  await phone.getByText(/Could not confirm the transfer/).waitFor();
  await phone.reload();
  await settings(phone);
  await phone.click('#connect-library');
  await phone.getByRole('button', { name: 'Retry transfer' }).click();
  await phone.getByText(/Library connected/).waitFor();
  equal(await phone.textContent('#count'), '2');
  await phone.click('#sign-out');
  await phone.getByText('Phone copy', { exact: true }).first().waitFor();

  // An unsaved sample on another device doesn't count as a local library.
  const desktop = await openDevice(false, true);
  equal(await desktop.textContent('#count'), '22');
  equal(await desktop.textContent('#total-pages'), '11,346');
  await desktop.click('#menu');
  await desktop.click('#sign-in');
  await desktop.click('#connect-library');
  await desktop.getByText(/Account · 2 finished, 1 bookmark/).waitFor();
  await desktop.getByRole('button', { name: 'Open library' }).click();
  await desktop.getByText(/Library connected/).waitFor();
  await desktop.click('#settings .close');
  await desktop.getByText('Phone copy', { exact: true }).first().waitFor();

  equal(await desktop.textContent('#count'), '2');
  equal(await desktop.getAttribute('#floating-book', 'aria-label'), 'Update Next, 32.75% read');
  await desktop.click('#full');
  await desktop.click('#next-object');
  equal(await desktop.textContent('#object-name'), 'Rubber duck');

  const other = await openDevice();
  await addBook(other, 'Other copy');
  await settings(other);
  await other.click('#sign-in');
  await other.click('#connect-library');
  await other.getByText(/Both libraries have saved data/).waitFor();
  equal(await other.isVisible('#confirm-transfer'), false);
  await other.click('#cancel-transfer');
  await other.click('#sign-out');
  await other.getByText('Other copy', { exact: true }).first().waitFor();
  equal(transfer.p_changes.length, 3);
  equal(transfer.p_changes[0].book.title, 'Phone copy');

  // The earlier transfer-only build needs opt-in before exchanging changes.
  await phone.evaluate(() => {
    const key = 'reader.tester.connection';
    const { revision, values } = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({ revision, values }));
  });
  await settings(phone);
  await phone.click('#sign-in');
  await phone.click('#enable-sending');
  await phone.getByText('Up to date').waitFor();
  await phone.click('#settings .close');

  // Save offline, close immediately and reopen the same browser storage.
  await phone.context().setOffline(true);
  await phone.click('#floating-book');
  await phone.fill('#current-page', '44.25');
  await phone.click('#save-page');
  await phone.reload();
  await phone.waitForSelector('#floating-book');
  equal(await phone.getAttribute('#floating-book', 'aria-label'), 'Update Next, 44.25% read');
  await settings(phone);
  await phone.getByText(/Offline. Changes are on this device only/).waitFor();
  equal(edits.length, 0);
  await phone.context().setOffline(false);
  await phone.getByText('Up to date').waitFor();
  equal(edits.length, 2);
  equal(edits[0].p_changes[0].book.percent, 44.25);
  deepEqual(edits[1], edits[0]);
  await phone.click('#settings .close');

  // Return with a draft open. A remote update must not replace the draft.
  await desktop.click('#open-add');
  await desktop.fill('#title', 'Unfinished draft');
  await desktop.evaluate(() => window.dispatchEvent(new Event('focus')));
  await desktop.waitForSelector('#edit-status[data-state="waiting"]', { state: 'attached' });
  equal(await desktop.inputValue('#title'), 'Unfinished draft');
  await desktop.click('#add-dialog .close');
  await desktop.waitForSelector('#floating-book[aria-label="Update Next, 44.25% read"]');

  outcome = 'paused';
  await desktop.click('#menu');
  await desktop.evaluate(() => window.dispatchEvent(new Event('focus')));
  await desktop.getByText(/Sync failed/).waitFor();
  outcome = 'success';
  await desktop.click('#retry-edits');
  await desktop.getByText('Up to date').waitFor();
  // Sign out with a finish still on the device. A different reader must
  // neither see it nor send it. Signing back in resumes the original queue.
  await desktop.click('#settings .close');
  await desktop.context().setOffline(true);
  await desktop.click('#open-reading');
  await desktop.fill('#current-page', '100');
  await desktop.click('#save-page');
  await desktop.click('#menu');
  await desktop.getByText('Sign out and keep edits here').click();
  await desktop.waitForSelector('#count');
  await desktop.context().setOffline(false);
  user = 'bob';
  await desktop.click('#menu');
  await desktop.click('#sign-in');
  await desktop.getByText('bob@example.test').waitFor();
  equal(await desktop.textContent('#count'), '0');
  equal(edits.length, 2);
  await desktop.click('#sign-out');
  await desktop.waitForSelector('#count');
  user = 'tester';
  await desktop.click('#menu');
  await desktop.click('#sign-in');
  await desktop.getByText(/Library connected/).waitFor();
  await desktop.getByText('Up to date').waitFor();
  equal(await desktop.textContent('#count'), '3');
  equal(edits.length, 4);
  deepEqual(edits[3], edits[2]);
  equal(edits[2].p_changes[0].action, 'finish');
  equal(edits[2].p_changes[0].id, edits[0].p_changes[0].id);

  // The phone receives one finished copy, without a reload or a second finish.
  await phone.evaluate(() => window.dispatchEvent(new Event('focus')));
  await phone.waitForFunction(() => document.getElementById('count').textContent === '3');
  equal(await phone.isVisible('#floating-book'), false);
  await settings(phone);
  await phone.getByText('Up to date').waitFor();
  await phone.click('#settings .close');
  await desktop.click('#settings .close');

  // Edit the same copy on both devices and keep both versions after relaunch.
  await phone.context().setOffline(true);
  for (const device of [phone, desktop]) {
    await device.click('#edit');
    await device.fill('#title', device === phone ? 'Keep locally' : 'Keep remotely');
    await device.click('#save');
    await device.waitForSelector('#add-dialog', { state: 'hidden' });
  }
  await desktop.click('#menu');
  await desktop.getByText('Up to date').waitFor();
  await phone.context().setOffline(false);
  await settings(phone);
  await phone.getByText(/Both versions are saved/).waitFor();
  await phone.click('#review-edits');
  ok((await phone.textContent('#device-version')).includes('Keep locally'));
  ok((await phone.textContent('#account-version')).includes('Keep remotely'));
  equal(await phone.isDisabled('#apply-version'), true);
  await phone.click('#review-later');
  await phone.reload();
  await phone.getByText('Keep locally', { exact: true }).first().waitFor();
  await settings(phone);
  await phone.getByText(/Both versions are saved/).waitFor();
  equal(edits.length, 6);
  equal(copies.get(edits[5].p_changes[0].id).book.title, 'Keep remotely');
  // The server commits the choice, but the reply is lost. Retry exactly
  // that request and check the other device without reloading it.
  await phone.click('#review-edits');
  await phone.check('#choose-version [value="device"]');
  await phone.click('#apply-version');
  await phone.getByText(/Sync failed/).waitFor();
  await phone.click('#retry-edits');
  await phone.getByText('Up to date').waitFor();
  deepEqual(edits[7], edits[6]);
  await desktop.evaluate(() => window.dispatchEvent(new Event('focus')));
  await desktop.waitForFunction(() => document.getElementById('book-title').textContent === 'Keep locally');
  equal(await desktop.textContent('#count'), '3');
  equal(copies.size, 3);
  deepEqual(errors, []);
  console.log('Guest edits, cancellation, session recovery, isolation, logout, Home Screen handoff, transfer, offline edits and two-device conflict resolution passed.');
} catch (error) {
  for (const context of browser.contexts()) {
    for (const tab of context.pages()) {
      console.error(tab.url(), await tab.locator('body').innerText({ timeout: 1500 }).catch(() => 'No page body'));
    }
  }
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
