// One test login, separate from the tracker and its browser storage.
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline/promises';

import { startLogin, finishLogin } from './google-login.mjs';

const origin = new URL('http://127.0.0.1:54329');
const callback = new URL('/callback', origin);

if (import.meta.main) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  const key = await input.question('Paste the reading-stack-test publishable key (sb_publishable_...): ');
  input.close();
  const login = await startLogin(key.trim(), callback);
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
      const result = await finishLogin(key.trim(), login.verifier, new URL(req.url, origin).searchParams);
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
