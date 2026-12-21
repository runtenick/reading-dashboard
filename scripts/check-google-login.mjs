// One test login, separate from the tracker and its browser storage.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const origin = new URL('http://127.0.0.1:54329');
const callback = new URL('/callback', origin);

export async function startLogin(project, key, request = fetch) {
  if (!/^[a-z0-9]{20}$/.test(project) || !/^sb_publishable_[\w-]+$/.test(key)) {
    throw new Error('Set TEST_SUPABASE_REF and TEST_SUPABASE_KEY to the test project ref and publishable key.');
  }
  const auth = 'https://' + project + '.supabase.co/auth/v1';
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

  async function finish(code) {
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
  }
  return { url, finish };
}

if (import.meta.main) {
  const login = await startLogin(process.env.TEST_SUPABASE_REF, process.env.TEST_SUPABASE_KEY);
  const start = '/' + randomBytes(16).toString('hex');
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Type', 'text/plain');
    if (req.method !== 'GET' || req.headers.host !== origin.host) return res.writeHead(400).end();
    if (req.url === start) return res.writeHead(302, { Location: login.url.href }).end();
    if (req.url.split('?')[0] !== callback.pathname) return res.writeHead(404).end();
    server.close();
    const code = new URL(req.url, origin).searchParams.get('code');
    try {
      if (!code) throw new Error('No code.');
      await login.finish(code);
      res.end('Google sign-in passed. Signed out of the test session.');
    } catch {
      process.exitCode = 1;
      res.writeHead(400).end('Login check failed. Review the test project Auth logs and check for an active session.');
    }
  });
  server.listen(Number(origin.port), origin.hostname, () => console.log('Open ' + origin.origin + start));
}
