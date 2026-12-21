// One test login, separate from the tracker and its browser storage.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline/promises';

const origin = new URL('http://127.0.0.1:54329');
const callback = new URL('/callback', origin);

export async function startLogin(key, request = fetch) {
  if (!/^sb_publishable_[\w-]+$/.test(key)) {
    throw new Error('Use the test project\'s publishable key.');
  }
  const auth = 'https://qtmlzoytzzxbrkoyayih.supabase.co/auth/v1';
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
    provider: 'google', scopes: 'openid', redirect_to: callback.href,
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

  async function finish(params) {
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
  return { url, finish };
}

if (import.meta.main) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  const key = await input.question('Paste the reading-stack-test publishable key (sb_publishable_...): ');
  input.close();
  const login = await startLogin(key.trim());
  const start = '/' + randomBytes(16).toString('hex');
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Type', 'text/plain');
    if (req.method !== 'GET' || req.headers.host !== origin.host) return res.writeHead(400).end();
    if (req.url === start) return res.writeHead(302, { Location: login.url.href }).end();
    if (req.url.split('?')[0] !== callback.pathname) return res.writeHead(404).end();
    server.close();
    try {
      const result = await login.finish(new URL(req.url, origin).searchParams);
      res.end(result === 'approved'
        ? 'Google sign-in passed. Signed out of the test session.'
        : 'Supabase refused signup (signup_disabled). Verify the test Auth logs.');
    } catch {
      process.exitCode = 1;
      res.writeHead(400).end('Login check failed. Review the test project Auth logs and check for an active session.');
    }
  });
  server.listen(Number(origin.port), origin.hostname, () => console.log('Open ' + origin.origin + start));
}
