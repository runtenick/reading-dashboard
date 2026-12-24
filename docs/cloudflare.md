# Deploy Reading Stack

## Development on GitHub Pages

Use [GitHub Pages](https://runtenick.github.io/reading-dashboard/) for every review. In [Pages settings](https://github.com/runtenick/reading-dashboard/settings/pages), choose "Deploy from a branch", `gh-pages` and `/ (root)`.

[GitHub Actions](../.github/workflows/check.yml) runs `npm run check` on pull requests into `main` and pushes to `main`. When a check passes, it publishes the tested files at the same address.

- Opening, reopening or updating a pull request from this repository publishes its head commit. Forks run checks only.
- Merging publishes the new `main` commit. Closing a pull request without merging restores `main`.

One build occupies the site at a time. Before testing, compare [revision.txt](https://runtenick.github.io/reading-dashboard/revision.txt) with the commit you want to review. If they differ, check the [Actions runs](https://github.com/runtenick/reading-dashboard/actions) for both Check and Pages deployment.

GitHub Pages and the live site use the guest build in `dist/`. For [Google sign-in checks](google-login.md), use the separate `reading-stack-test` Worker and `dist-accounts/`.

## Refresh the cached files

`revision.txt` reports what the server has published. An open tab can still use an earlier build. [Close and reopen the app](../README.md#if-the-app-looks-out-of-date) before you compare versions.

If that fails, use Chrome DevTools while online. Close other tabs and windows for this site first.

1. Under **Application**, open **Service workers**. Find the registration for the exact app address and choose **Unregister**.
2. Under **Cache storage**, delete only the entries that begin with `reading-stack:` followed by that address and a colon. Leave **Local storage** alone. "Clear site data" would erase the stack.
3. Reload the app and open "Stack settings". Check for "Ready to use offline". Reopen the app offline to check your books.

## Production on Cloudflare

[Cloudflare](https://reading-stack.runtenick2.workers.dev/) publishes pushes to `main` through Workers Builds. Keep real reading data here. The development site has its own browser storage.

The `reading-stack` Worker builds from `runtenick/reading-dashboard`. To check the connection, open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), select `reading-stack` and open **Settings**, then **Build**.

Use these [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

| Setting | Value |
| --- | --- |
| Worker name | `reading-stack` |
| Root directory | Repository root |
| Production branch | `main` |
| Enable Preview Builds | Off |
| Build variable | `NODE_VERSION` set to `24` |
| Build command | Leave blank |
| Deploy command | `npm run deploy` |

The deploy command runs `npm run check`, which builds `dist/` and runs the tests. If the checks pass, the script verifies the Workers Builds branch and writes the Git commit ID to `dist/revision.txt`. Only then does Wrangler publish the files in `dist/` as static assets.

### Verify production

1. Open **Deployments** for `reading-stack`. Find the active deployment and the [main commit](https://github.com/runtenick/reading-dashboard/commits/main/) that triggered its build.
2. Compare all 40 characters in [revision.txt](https://reading-stack.runtenick2.workers.dev/revision.txt) with that commit ID. Push a test branch and confirm that the active deployment and revision stay the same.
3. On a phone, open the address in a fresh private tab. Check the 22-book sample, the Inter titles and the IBM Plex Mono numbers. Choose "Full stack" in the menu and check the penguin. Tap a spine, edit the title with the pencil and save. Reload and check that the edit remains. Close the private tabs to discard the test.

### Roll back production

In **Workers & Pages**, open `reading-stack` and choose **Deployments**. Open the three-dot menu beside the last working version, select [Rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) and confirm. Reload the app and check `/revision.txt` again. A rollback leaves GitHub and browser storage unchanged. Revert or fix the faulty change on `main` before the next release.
