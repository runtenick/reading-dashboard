// Serve the isolated build in Chromium without sending any requests to live services.
import { chromium } from 'playwright-core';
import { equal, deepEqual } from 'node:assert/strict';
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
let user = 'alice', challenge, outcome = 'success', logout = 0;
const code = '00000000-0000-4000-8000-000000000001';

async function openPhone(standalone = false) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block'
  });
  if (standalone) await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await context.route('**/*', async route => {
    const request = route.request();
    const { origin, pathname, searchParams } = new URL(request.url());
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (origin === site && files.includes(file)) return route.fulfill({ path: 'dist-accounts/' + file });
    if (origin === auth) {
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
  const page = await openPhone();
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
  const installed = await openPhone(true);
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
  deepEqual(errors, []);
  console.log('Guest edits, cancellation, session recovery, isolation, logout and Home Screen handoff passed.');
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
