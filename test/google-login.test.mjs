import { test } from 'node:test';
import { equal, rejects } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { startLogin } from '../scripts/check-google-login.mjs';

const key = 'sb_publishable_fixture';
const auth = 'https://qtmlzoytzzxbrkoyayih.supabase.co/auth/v1';
const settings = { disable_signup: true, external: { google: true, email: false } };

test('the login check refuses private keys, open signup and extra providers', async () => {
  await rejects(startLogin('private'), /publishable/);
  for (const unsafe of [
    { ...settings, disable_signup: false },
    { ...settings, external: { google: true, email: true } },
    { ...settings, external: { google: false } },
  ]) {
    await rejects(startLogin(key, () => Response.json(unsafe)), /Google only/);
  }
});

test('the test project returns to loopback and signs out only the new Google session', async () => {
  let challenge;
  let signedOut = false;
  const login = await startLogin(key, (url, options) => {
    const request = new URL(url);
    equal(request.origin, new URL(auth).origin);
    equal(options.headers.apikey, key);
    switch (request.pathname) {
      case '/auth/v1/settings':
        return Response.json(settings);
      case '/auth/v1/authorize':
        equal(request.searchParams.get('provider'), 'google');
        equal(request.searchParams.get('redirect_to'), 'http://127.0.0.1:54329/callback');
        equal(request.searchParams.get('code_challenge_method'), 's256');
        challenge = request.searchParams.get('code_challenge');
        return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' +
          new URLSearchParams({ scope: 'email profile openid', redirect_uri: auth + '/callback' }));
      case '/auth/v1/token': {
        equal(request.search, '?grant_type=pkce');
        const { auth_code, code_verifier } = JSON.parse(options.body);
        equal(auth_code, 'returned-code');
        equal(createHash('sha256').update(code_verifier).digest('base64url'), challenge);
        return Response.json({ access_token: 'temporary', provider_token: 'google' });
      }
      case '/auth/v1/logout':
        equal(options.headers.Authorization, 'Bearer temporary');
        equal(request.search, '?scope=local');
        signedOut = true;
        return new Response(null, { status: 204 });
      default:
        throw new Error('Unexpected request');
    }
  });
  equal(new URL(login.url).origin, 'https://accounts.google.com');
  equal(await login.finish(new URLSearchParams({ code: 'returned-code' })), 'approved');
  equal(signedOut, true);
});

test('the check rejects a different Google callback or unrelated scope before login', async () => {
  for (const [redirect_uri, scope] of [
    ['https://example.org/callback', 'email profile openid'],
    [auth + '/callback', 'email profile openid calendar'],
  ]) {
    await rejects(startLogin(key, url => String(url).endsWith('/settings')
      ? Response.json(settings)
      : Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' +
        new URLSearchParams({ redirect_uri, scope }))), /redirect/);
  }
});

test('only a signup refusal counts as a denied sign-in', async () => {
  const login = await startLogin(key, url => {
    if (url === auth + '/settings') return Response.json(settings);
    equal(new URL(url).pathname, '/auth/v1/authorize');
    return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' +
      new URLSearchParams({ scope: 'email profile openid', redirect_uri: auth + '/callback' }));
  });
  equal(await login.finish(new URLSearchParams('error=access_denied&error_code=signup_disabled')), 'denied');
  for (const query of ['', 'error=access_denied', 'error=server_error', 'error=access_denied&error_code=user_banned']) {
    await rejects(login.finish(new URLSearchParams(query)), /Unexpected callback/);
  }
});
