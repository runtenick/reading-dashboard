import { phoneLogin } from './phone-login.mjs';

// Set the hash and deadline for each deployment. An unconfigured copy stays closed.
const inviteHash = Deno.env.get('CHECK_INVITE_HASH');
const expires = Date.parse(Deno.env.get('CHECK_EXPIRES') ?? '');
const key = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}').default;

Deno.serve(req => phoneLogin(req, { inviteHash, expires, key }));
