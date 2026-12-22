import { createHash, randomBytes } from 'node:crypto';

const auth = 'https://qtmlzoytzzxbrkoyayih.supabase.co/auth/v1';
export const phoneCallback = new URL('/functions/v1/check-google/callback', auth);

export async function startLogin(key, redirect, request = fetch) {
  if (!/^sb_publishable_[\w-]+$/.test(key)) {
    throw new Error('Use the test project\'s publishable key.');
  }
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  const settings = await request(auth + '/settings', { headers, redirect: 'error' });
  if (!settings.ok) throw new Error('Could not read test project settings.');
  const { disable_signup, external } = await settings.json();
  if (disable_signup !== true || external?.google !== true ||
      Object.entries(external).some(([name, enabled]) => name !== 'google' && enabled)) {
    throw new Error('Disable public signup and enable Google only.');
  }

  const verifier = randomBytes(32).toString('base64url');
  const params = new URLSearchParams({
    provider: 'google', scopes: 'openid', redirect_to: redirect.href, prompt: 'select_account',
    code_challenge_method: 's256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  });
  const response = await request(auth + '/authorize?' + params, { headers, redirect: 'manual' });
  if (response.status !== 302 || !response.headers.has('location')) throw new Error('Missing Google redirect.');
  const url = new URL(response.headers.get('location'));
  const scopes = new Set(url.searchParams.get('scope')?.split(' '));
  if (url.origin !== 'https://accounts.google.com' ||
      url.searchParams.get('redirect_uri') !== auth + '/callback' ||
      scopes.size !== 3 || !['openid', 'email', 'profile'].every(scope => scopes.has(scope))) {
    throw new Error('Unexpected Google redirect or scopes.');
  }

  return { url, verifier };
}

export async function finishLogin(key, verifier, params, request = fetch) {
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (!params.has('code') && params.get('error') === 'access_denied' &&
      params.get('error_code') === 'signup_disabled') return 'denied';
  const code = params.get('code');
  if (!code || params.has('error') || params.has('error_code')) throw new Error('Unexpected callback.');
  const token = await request(auth + '/token?grant_type=pkce', {
    method: 'POST', headers, redirect: 'error',
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
  });
  if (!token.ok) throw new Error('Code exchange failed.');
  const { access_token, provider_token } = await token.json();
  if (!access_token) throw new Error('Missing session.');
  const logout = await request(auth + '/logout?scope=local', {
    method: 'POST', redirect: 'error', headers: { ...headers, Authorization: 'Bearer ' + access_token },
  });
  if (!logout.ok) throw new Error('Sign-out failed.');
  if (!provider_token) throw new Error('Missing Google token.');
  return 'approved';
}
