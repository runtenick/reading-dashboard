import { createHash } from 'node:crypto';
import { startLogin, finishLogin, phoneCallback } from './google-login.mjs';

const cookie = 'reading-check';
const flags = 'Path=' + phoneCallback.pathname + '; HttpOnly; Secure; SameSite=Lax';

// Supabase runs each request separately. Keep the PKCE verifier in this browser
// for the round trip, and require a temporary invitation on both requests.
export async function phoneLogin(req, { key, inviteHash, expires }, request = fetch, now = Date.now()) {
  const headers = new Headers({
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
    'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
  });
  const reply = (text, status = 200) => new Response(text, { headers, status });
  const url = new URL(req.url);
  const returning = url.pathname.endsWith('/callback');
  const saved = req.headers.get('cookie')?.split(/;\s*/).find(pair => pair.startsWith(cookie + '='));
  const [ticket, verifier] = saved?.slice(cookie.length + 1).split('.') ?? [];
  const invite = returning ? ticket : url.searchParams.get('invite');
  if (req.method !== 'GET' || !(now < expires) || !invite ||
      createHash('sha256').update(invite).digest('hex') !== inviteHash ||
      (returning && !/^[\w-]{43}$/.test(verifier ?? ''))) {
    return reply('Open the current test link in Safari or Chrome. Use the same browser throughout.', 403);
  }

  try {
    if (!returning) {
      const login = await startLogin(key, phoneCallback, request);
      headers.set('Set-Cookie', cookie + '=' + invite + '.' + login.verifier + '; Max-Age=600; ' + flags);
      headers.set('Location', login.url.href);
      return reply(null, 302);
    }
    headers.set('Set-Cookie', cookie + '=; Max-Age=0; ' + flags);
    const result = await finishLogin(key, verifier, url.searchParams, request);
    return reply(result === 'approved'
      ? 'Google sign-in passed. Signed out of the test session.'
      : 'Supabase refused signup (signup_disabled).');
  } catch {
    return reply(returning
      ? 'Sign-in check incomplete. Check the test Auth logs and session status.'
      : 'Could not start. Check test signup, providers and Google settings.', 400);
  }
}
