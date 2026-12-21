# Check Google sign-in

The tracker runs without an account. The [login check](../scripts/check-google-login.mjs) runs on a separate loopback port. It never opens a stack. Use a private browser window on the computer that runs the check.

## Projects

Nico needs Owner access to both the Supabase organization and the Google Cloud projects. These are proposed names. Confirm the owner, project references and actual regions in the dashboards before recording them here.

| Supabase project | Region | Site URL | Additional redirect URL |
| --- | --- | --- | --- |
| `reading-stack-test` | Pending | `http://127.0.0.1:54329/` | `http://127.0.0.1:54329/callback` |
| `reading-stack-production` | Pending | `https://reading-stack.runtenick2.workers.dev/` | None |

1. Open [Supabase](https://supabase.com/dashboard) with Nico. Check the organization's Free plan and the active free projects across organizations where he has an Owner or Administrator role. Confirm two free slots before creating either project. If Supabase quotes a charge, stop. Leave existing projects alone.
2. Confirm the region with Nico. Create two independent projects with separate generated database passwords. Keep the passwords in Nico's password manager. Use sample data for tests.
3. In each project's **Authentication** settings, turn off "Allow new users to sign up" and anonymous sign-ins. Disable email, phone and every other provider except Google. Leave manual linking off. Set **URL Configuration** from the table. Remove defaults and wildcards. Never add GitHub Pages, PR builds or the other environment.
4. If a free project pauses, open it in the dashboard and choose **Restore project**. Wait until the database and Auth report healthy. Check the project reference and URLs again. If the restore window has expired, keep the available backups and review [Supabase's restore options](https://supabase.com/docs/guides/platform/backups) with Nico.

## Google and Supabase

Repeat these steps for each environment. Use a separate Google Cloud project for each so the consent settings, test users and clients stay separate.

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), set the app name and support email. Choose External and Testing under Audience. Add only the named testers for this environment. Request only `openid`, `email` and `profile` under Data Access.
2. In Supabase, open **Authentication**, then the Google provider. Copy the project's callback URL. It should be `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Create a Web application client in Google. Add that exact callback as its only authorized redirect URI. Leave JavaScript origins empty for this server redirect flow. Google sends its response to Supabase. Supabase sends the browser back to the site in the table.
4. Enter that client's ID and secret in the matching [Supabase Google provider](https://supabase.com/docs/guides/auth/social-login/auth-google). Enable Google. Keep nonce checks on. Leave production without users until Nico approves a production test.
5. In the test project's **Authentication** panel, open **Users** and create a confirmed user for each approved Google address. Use a generated random password and leave email login disabled. Check the addresses with Nico first. Supabase [links the verified Google identity](https://supabase.com/docs/guides/auth/auth-identity-linking) to the matching user.

Keep public signup disabled. Google can exempt basic identity scopes from its test user restriction. Supabase must refuse anyone without a matching account. To remove access, ban the user and revoke their sessions in that project. Existing access tokens can remain valid until they expire.

## Check the redirects

Use Node.js 24. Replace both placeholders with values from the **test** project. Check the reference against the dashboard first.

```sh
TEST_SUPABASE_REF='<project-ref>' TEST_SUPABASE_KEY='<publishable-key>' node scripts/check-google-login.mjs
```

1. Open the printed loopback link in a fresh private window. The script checks for closed signup, Google as the only provider, the project's callback and the three scopes. Check the consent screen and choose the approved Google account.
2. Expect "Google sign-in passed" at the test callback. The script exchanges the single-use code with PKCE and signs out that session. Check the test user's linked Google identity and Auth logs. Check that production has no new user. Close the private window. If the browser never returns, stop the script with Ctrl+C and check both redirect settings.
3. Run the command again with a consenting Google account outside the tester list. Expect a refusal. Check that Supabase created no user or session. A generic failure alone does not prove that signup was blocked.
4. Check both projects' URL lists against the table. Supabase also accepts paths on its Site URL host. Keep untrusted builds off both hosts. GitHub Pages shares one origin across PRs, so a separate path there cannot isolate account sessions.

Record the date, environment and results without emails, codes, login links or tokens. The hosted checks are pending.

## Build settings and secrets

The current tracker and GitHub Pages builds need no Auth settings. The login script reads its two public values from the shell. Keep them out of Pages and CI. When the account interface ships, only the matching Supabase project URL and `sb_publishable_` key belong in an account build. Never put production settings in a test build.

Google issues the client secret. Store it in the corresponding Supabase provider settings. Keep database passwords, Supabase secret keys, service role keys and management tokens out of browser code, Git and build logs. Never paste them into a ticket.

After fetching all branches, run `npm run check`, then scan the built files and Git history with [Gitleaks](https://github.com/gitleaks/gitleaks).

```sh
gitleaks dir --redact dist
gitleaks git --redact --log-opts=--all .
```

If a scan finds a secret, revoke it at the provider before replacing it. Removing it from the latest commit leaves it in history.
