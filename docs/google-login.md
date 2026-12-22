# Check Google sign-in

The tracker runs without an account. Use a private tab in Safari or Chrome on your phone. The [phone check](../scripts/phone-login.mjs) runs in the test Supabase project. It never opens a stack.

## Projects

Both projects belong to `runtenick's Org` on the Free plan. Check Nico's Owner role in the organization's Team settings.

| Environment | Supabase project | Region |
| --- | --- | --- |
| Test | `reading-stack-test` | `eu-west-1` |
| Production | `runtenick's Project` | `eu-west-1` |

Use only the test project below. Leave the production project and live tracker alone. Keep the production OAuth client separate when production setup begins.

If a free project pauses, open it in [Supabase](https://supabase.com/dashboard) and choose **Restore project**. Wait for the database and Auth to report healthy. Check the project reference and URLs again. If the restore window has expired, keep the available backups and review [Supabase's restore options](https://supabase.com/docs/guides/platform/backups) with Nico.

## Lock down the test project

1. Open [Sign In / Providers](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/providers) in `reading-stack-test`. Turn off "Allow new users to sign up", anonymous sign-ins and manual linking. Save. Disable email, phone and any other providers except Google.
2. In [URL Configuration](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/url-configuration), set **Site URL** to `http://127.0.0.1:54329/`. Save. Under **Redirect URLs**, add `https://qtmlzoytzzxbrkoyayih.supabase.co/functions/v1/check-google/callback` for the phone check. The optional local check uses `http://127.0.0.1:54329/callback`. Remove wildcards and defaults. Keep GitHub Pages and the production site out of both fields.
3. Pick two disposable Google accounts you control. In [Users](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/users), choose **Add user**, then **Create new user**. Enter the approved account's exact Google email, generate a random password and select **Auto Confirm User**. Create only this user. Supabase [links the verified Google address](https://supabase.com/docs/guides/auth/auth-identity-linking) to that account.

## Set up Google for the test project

1. Select the existing test project in [Google Auth Platform](https://console.cloud.google.com/auth/overview). If Google shows **Get started**, enter "Reading Stack Test" and a support email, select **External**, enter a contact email, accept the policy and choose **Create** to finish the consent screen.
2. Under [Audience](https://console.cloud.google.com/auth/audience), keep the app in **Testing**. Add the two disposable accounts as Google test users. This lets both reach Supabase. Only the approved account should exist in Supabase. Google can exempt basic identity scopes from its test user restriction, so keep Supabase signup off.
3. Under [Data Access](https://console.cloud.google.com/auth/scopes), choose **Add or remove scopes**. Select only `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. Choose **Update**, then **Save**.
4. Under [Clients](https://console.cloud.google.com/auth/clients), choose **Create client**, then **Web application**. Name it "Reading Stack Test". Leave JavaScript origins empty for the server redirect flow. Under **Authorized redirect URIs**, add only `https://qtmlzoytzzxbrkoyayih.supabase.co/auth/v1/callback`. Choose **Create**.
5. Open the [test Google provider](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/providers?provider=Google). Check that its callback matches the URI in Google. Enable Google and paste the client ID and client secret directly into their fields. Leave **Skip nonce checks** and **Allow users without an email** off. Save. Recheck that public signup remains off.

## Check the redirects

Open the temporary test link in Safari or Chrome. In-app browsers can block Google sign-in. Keep the link private. The check verifies that signup is closed, only Google is enabled, and Google received the expected callback and scopes. A secure, HTTP-only cookie keeps the PKCE verifier for up to ten minutes. The check clears it on return.

1. Open the link in a private window. Sign in with the approved account. Expect "Google sign-in passed". The script exchanges the code with PKCE and signs out that session. Check the linked Google identity in Users and the login and logout events in the [test Auth logs](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/logs/auth-logs). Close all private windows.
2. Open the same test link in a fresh private window. Sign in with the second account and accept the consent prompt. Expect "Supabase refused signup" with `signup_disabled`. Verify the denial in the logs. Check that Users still shows only the first account and the second account has no session. Remove the second account from Google's test users.
3. If the browser opens 127.0.0.1, check the phone redirect URL in Supabase. Leave the Google callback unchanged. A cancellation, a Google refusal or any other error leaves the denial check incomplete. If the second login succeeds, disable the test provider and investigate the account list before retrying.

### Phone results on December 22, 2026

Both checks passed in `reading-stack-test` with public signup disabled.

- The approved Google account linked to the existing confirmed user. Supabase exchanged the code and signed out the session.
- Supabase refused the second account because signup was disabled. The project still had one user, one Google identity, zero sessions and no unrevoked refresh tokens.

The temporary link is now disabled. These checks used no production accounts or reading data.

### Test link setup

Deploy [the Edge Function](../scripts/phone-login-edge.ts) as `check-google` in the test project only. Include `phone-login.mjs` and `google-login.mjs` beside the entry point. Set `CHECK_INVITE_HASH` to the lowercase SHA-256 hex digest of a random 24-byte invitation encoded as hex. Set `CHECK_EXPIRES` to a UTC timestamp within 72 hours. Supply these two public values through the environment or substitute them at deployment. The function checks the invitation on both requests because the browser has no Supabase session when it starts. Disable gateway JWT verification only for this function.

Send the tester the function URL with `?invite=` followed by the invitation. Keep the invitation out of Git. The function rejects expired links. Remove the function and its redirect URL after testing.

### Optional computer check

Run `node scripts/check-google-login.mjs` with Node.js 24. Paste the [test publishable key](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/settings/api-keys) at the prompt. Open the printed link on the same computer. Run the command again for the second account.

## Build settings and secrets

The current tracker and GitHub Pages builds need no Auth settings. Both checks use a fixed test URL. The phone check reads the default publishable key from Supabase. Keep both out of Pages and CI settings. When the account interface ships, only the matching Supabase project URL and `sb_publishable_` key belong in an account build. Never put production settings in a test build.

Google issues the client secret. Store it in the corresponding Supabase provider settings. Keep database passwords, Supabase secret keys, service role keys and management tokens out of browser code, Git and build logs. Never paste them into a ticket.

After fetching all branches, run `npm run check`, then scan the built files and Git history with [Gitleaks](https://github.com/gitleaks/gitleaks).

```sh
gitleaks dir --redact dist
gitleaks git --redact --log-opts=--all .
```

If a scan finds a secret, revoke it at the provider before replacing it. Removing it from the latest commit leaves it in history.
