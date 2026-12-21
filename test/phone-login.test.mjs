import { test } from 'node:test';
import { equal, match, doesNotMatch } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { phoneLogin } from '../scripts/phone-login.mjs';

const project = 'https://qtmlzoytzzxbrkoyayih.supabase.co';
const endpoint = project + '/functions/v1/check-google';
const invite = 'test-link';
const config = {
  key: 'sb_publishable_fixture',
  inviteHash: createHash('sha256').update(invite).digest('hex'),
  expires: Date.parse('2026-12-24T00:00:00Z'),
};
const now = Date.parse('2026-12-21T00:00:00Z');
const start = new Request(endpoint + '?invite=' + invite);

test('the phone check refuses expired, missing and incorrect invites before contacting Auth', async () => {
  const request = () => { throw new Error('Unexpected request'); };
  for (const [req, time] of [[start, config.expires], [new Request(endpoint), now],
    [new Request(endpoint + '?invite=other'), now], [new Request(endpoint + '/callback?code=x'), now]]) {
    equal((await phoneLogin(req, config, request, time)).status, 403);
  }
});

test('the phone check uses a secure short-lived cookie and signs out before reporting success', async () => {
  let challenge;
  let logout = false;
  const request = (url, options) => {
    const target = new URL(url);
    equal(target.origin, project);
    if (target.pathname === '/auth/v1/settings') {
      return Response.json({ disable_signup: true, external: { google: true } });
    }
    if (target.pathname === '/auth/v1/authorize') {
      equal(target.searchParams.get('redirect_to'), endpoint + '/callback');
      challenge = target.searchParams.get('code_challenge');
      return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' +
        new URLSearchParams({ scope: 'email profile openid', redirect_uri: project + '/auth/v1/callback' }));
    }
    if (target.pathname === '/auth/v1/token') {
      const body = JSON.parse(options.body);
      equal(body.auth_code, 'sample');
      equal(createHash('sha256').update(body.code_verifier).digest('base64url'), challenge);
      return Response.json({ access_token: 'fixture-secret', provider_token: 'fixture-google' });
    }
    equal(target.pathname + target.search, '/auth/v1/logout?scope=local');
    equal(options.headers.Authorization, 'Bearer fixture-secret');
    logout = true;
    return new Response(null, { status: 204 });
  };

  const redirect = await phoneLogin(start, config, request, now);
  equal(redirect.status, 302);
  equal(new URL(redirect.headers.get('location')).origin, 'https://accounts.google.com');
  equal(redirect.headers.get('referrer-policy'), 'no-referrer');
  const cookie = redirect.headers.get('set-cookie');
  for (const flag of ['Secure', 'HttpOnly', 'SameSite=Lax', 'Max-Age=600']) match(cookie, new RegExp(flag));
  const result = await phoneLogin(new Request(endpoint + '/callback?code=sample', {
    headers: { cookie: cookie.split(';')[0] },
  }), config, request, now);
  equal(logout, true);
  match(result.headers.get('set-cookie'), /Max-Age=0/);
  equal(result.headers.get('cache-control'), 'no-store');
  const body = await result.text();
  match(body, /Google sign-in passed/);
  doesNotMatch(body, /fixture|sample|test-link/);
});
