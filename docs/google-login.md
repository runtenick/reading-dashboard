# Check Google sign-in

The live tracker and GitHub Pages open as a guest. Only [Reading Stack Test](https://reading-stack-test.runtenick2.workers.dev/) offers Google sign-in. Use disposable books and the approved test account there.

## Try the test app on your phone

In [Supabase URL Configuration](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/url-configuration), find **Redirect URLs** and choose **Add URL**. Enter `https://reading-stack-test.runtenick2.workers.dev/` with the final slash. Save it. Keep public signup off. Leave the Site URL and Google callback alone.

1. Open Reading Stack Test in Safari or Chrome. Add a book called "Guest". In **Menu**, open **Stack settings** and tap **Sign in with Google**. Cancel. Check that "Guest" is still there.
2. Sign in with the approved Google account. Check your email address in Stack settings. Your first sign-in opens a separate empty stack on this device. Add a book called "Test". Reload and check that you see "Test" without "Guest".
3. Choose **Sign out**. Check that "Guest" returns and "Test" disappears. Sign in again to check that "Test" returns.
4. Wait for "Ready to use offline". Turn on airplane mode and sign out. Edit "Guest" and reopen the app. Check that the edit survives. To check expiry, sign in online, go offline until the session expires, then reopen offline. Only the guest stack should appear. Check Stack settings for the expiry notice. Reconnect and sign in to recover "Test".
5. [Install the test site](../README.md#install-on-a-phone) as "Reading Stack Test". Repeat the checks in the Home Screen app. On iPhone, start with fresh test books in the app because Safari can have separate storage.

If Google returns to a different browser window, tap **Copy sign-in code**. Go back to the original app, open Stack settings, paste the code and tap **Finish sign-in** within five minutes of starting. Never share the code. If the browser opens 127.0.0.1, check the exact Supabase redirect above.

Supabase stores the Google identity, email and session. The browser saves the Supabase session and drops Google's provider tokens. Each signed-in reader has separate books, bookmarks and unlocked comparisons under their Supabase user ID. Signing out leaves those books in local storage. Someone with access to browser storage can still read them. Offline sign-out clears the local session even if Supabase cannot revoke it immediately.

## Copy a library to another device

Use disposable books and an approved test account with no saved cloud library. Signing in leaves your guest stack alone. Connecting opens a copy and turns on sync for this device. The app checks for changes when you open it, return to it or reconnect.

1. Start in a fresh phone browser as a guest. Add two copies of the same title with different dates. Clear "Keep the sample books in my stack" on the first book. Give each copy 1,500 pages to unlock the rubber duck. Add a book in Currently reading with a 32.75% bookmark.
2. Sign in. In Stack settings, tap **Connect library**. Check the email, two finished books, one bookmark and an empty account. If this browser already has books saved while signed in, the app offers those instead of your guest books.
3. Tap **Cancel** to leave both libraries alone. Choose **Connect library** again, then **Save to account**. The test account stores the books, their details, dates, order, designs, bookmarks and unlocked comparisons. Wait for "Library connected". Sign out to check your original guest books.
4. On a computer, open the test app in a fresh browser profile. Leave the sample untouched. Sign in to the same account, choose **Connect library**, then **Open library**. Check both copies, dates, order, bookmark and rubber duck in Full stack.
5. In a third browser profile, save a guest book before signing in. Choose **Connect library**. You should see counts for both libraries and only **Cancel** in the review. Sign out and check your guest book.

If you lose the connection, reopen Stack settings and choose **Connect library**. Check the counts before you retry. The app checks the saved copy before reporting success. If both libraries contain different books, it leaves them separate.

The [browser check](../scripts/check-accounts.mjs) simulates a lost reply after the server saves the books. It reloads the app and retries the same request. See [the database contract](reading-sync.md) for the access and retry rules.

## Check offline edits

Use [Reading Stack Test](https://reading-stack-test.runtenick2.workers.dev/) and disposable books. If you connected before the app supported sending, open Stack settings and choose **Turn on sync**. This sends pending edits and checks for changes on your other devices. The first transfer-only build kept later edits on the device without queuing them.

1. On your phone, sign in and connect a library. Wait for "Ready to use offline". Turn on airplane mode. Change a bookmark and close the app immediately.
2. Reopen the app offline. Check the new bookmark. The orange dot on Menu means there are pending edits. Stack settings explains why they are still on this device. On a computer, look for "On device only" in the header.
3. Reconnect. The app retries automatically. Wait for "Up to date" in Stack settings. Return to the connected app on your computer. Check the bookmark without reloading.
4. Take the computer offline, finish the book and sign out. Check your guest stack. Reconnect and sign in to the same account. Wait for "Up to date". Return to the phone. Check that the book appears once in the finished stack and has left Currently reading.
5. Start adding a book on your computer. Leave the form open with a title typed in. Edit another book on your phone. Wait for "Up to date" on the phone. Return to the computer. Check your draft, then close it. The other edit should appear.

If the service is unavailable, choose **Retry sync** in Stack settings or wait for the automatic retry. "Up to date" means the app sent all pending edits and checked the account for changes. To check again, switch away and return to the app.

Keep the original browser profile and its site data while edits are pending. Signing out or letting the session expire keeps those edits on the device. Clearing site data deletes them.

## Review conflicting changes

Use the same disposable library on both devices.

1. Start with a bookmark at 50%. Take the phone offline and correct it to 30%. On the computer, change it to 60% and wait for "Up to date".
2. Reconnect the phone. In Stack settings, choose **Review changes**. Check that "This device" shows 30% and "Account" shows 60%. Choose **Decide later** and reopen the app. Both versions should still be there.
3. Open the review again. Select **This device** and confirm. Wait for "Up to date". Return to the computer and check for one bookmark at 30%.
4. Repeat with a title correction on one device and a bookmark change on the other. Both should appear without a prompt.

If one device deleted the copy or finished the book, check the confirmation button before you tap it. The choice applies to that copy on every connected device. Keeping a bookmark removes the finish. Keeping a deletion removes the copy.

A reset affects the whole finished stack and its unlocked comparisons. The review lists the books on each side, including books added while the phone was offline. Choose the account version to cancel the reset. Books added on the phone after the reset survive either choice.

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
2. In [URL Configuration](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/url-configuration), set **Site URL** to `http://127.0.0.1:54329/`. Save. Add the test app redirect above. The optional local check uses `http://127.0.0.1:54329/callback`. Remove wildcards and defaults. Keep GitHub Pages and the production site out of both fields.
3. Pick two disposable Google accounts you control. In [Users](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/users), choose **Add user**, then **Create new user**. Enter the approved account's exact Google email, generate a random password and select **Auto Confirm User**. Create only this user. Supabase [links the verified Google address](https://supabase.com/docs/guides/auth/auth-identity-linking) to that account.

## Set up Google for the test project

1. Select the existing test project in [Google Auth Platform](https://console.cloud.google.com/auth/overview). If Google shows **Get started**, enter "Reading Stack Test" and a support email, select **External**, enter a contact email, accept the policy and choose **Create** to finish the consent screen.
2. Under [Audience](https://console.cloud.google.com/auth/audience), keep the app in **Testing**. Add the two disposable accounts as Google test users. This lets both reach Supabase. Only the approved account should exist in Supabase. Google can exempt basic identity scopes from its test user restriction, so keep Supabase signup off.
3. Under [Data Access](https://console.cloud.google.com/auth/scopes), choose **Add or remove scopes**. Select only `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. Choose **Update**, then **Save**.
4. Under [Clients](https://console.cloud.google.com/auth/clients), choose **Create client**, then **Web application**. Name it "Reading Stack Test". Leave JavaScript origins empty for the server redirect flow. Under **Authorized redirect URIs**, add only `https://qtmlzoytzzxbrkoyayih.supabase.co/auth/v1/callback`. Choose **Create**.
5. Open the [test Google provider](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/auth/providers?provider=Google). Check that its callback matches the URI in Google. Enable Google and paste the client ID and client secret directly into their fields. Leave **Skip nonce checks** and **Allow users without an email** off. Save. Recheck that public signup remains off.

## Original provider check

The [temporary phone check](../scripts/phone-login.mjs) is disabled. Its results below cover the provider setup only. To repeat that check, deploy the temporary function and allow `https://qtmlzoytzzxbrkoyayih.supabase.co/functions/v1/check-google/callback` in Supabase for the duration of the check.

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

The default build needs no Auth settings. GitHub Actions uses a fake key and simulated Auth responses to check the test build. It publishes only the guest build.

To publish the isolated build, run `npm ci`. Set `TEST_SUPABASE_KEY` in your shell to the [test publishable key](https://supabase.com/dashboard/project/qtmlzoytzzxbrkoyayih/settings/api-keys) that begins with `sb_publishable_`. Then run these commands on the checked commit.

```sh
npm run build:accounts
git rev-parse HEAD > dist-accounts/revision.txt
npx --yes wrangler@4.176.0 deploy --config wrangler.accounts.jsonc
```

Check [the test revision](https://reading-stack-test.runtenick2.workers.dev/revision.txt) before testing. Keep production settings out of this build.

Google issues the client secret. Store it in the corresponding Supabase provider settings. Keep database passwords, Supabase secret keys, service role keys and management tokens out of browser code, Git and build logs. Never paste them into a ticket.

After fetching all branches, run `npm run check`, then scan the built files and Git history with [Gitleaks](https://github.com/gitleaks/gitleaks).

```sh
gitleaks dir --redact dist
gitleaks git --redact --log-opts=--all .
```

If a scan finds a secret, revoke it at the provider before replacing it. Removing it from the latest commit leaves it in history.
