# Deploy Reading Stack to Cloudflare Workers

The daily app runs at [reading-stack.runtenick2.workers.dev](https://reading-stack.runtenick2.workers.dev/). The [original site](https://runtenick.github.io/reading-dashboard/) and [phone preview](https://runtenick.github.io/reading-dashboard/preview/) remain on GitHub Pages.

## GitHub connection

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

Under **Branch control**, keep preview builds off. GitHub Actions still checks branches and pull requests.

The deploy command runs `npm run check`, which builds `dist/` and runs the tests. If the checks pass, the script verifies the Workers Builds branch and writes the Git commit ID to `dist/revision.txt`. Only then does Wrangler publish the files in `dist/` as static assets.

## Verify the daily app

1. Open **Deployments** for `reading-stack`. Find the active deployment and the [main commit](https://github.com/runtenick/reading-dashboard/commits/main/) that triggered its build.
2. Compare all 40 characters in [revision.txt](https://reading-stack.runtenick2.workers.dev/revision.txt) with that commit ID. Push a test branch and confirm that the active deployment and revision stay the same.
3. On a phone, open the address in a fresh private tab. Check the 22-book sample, the Inter titles and the IBM Plex Mono numbers. Choose "Full stack" in the menu and check the penguin. Tap a spine, edit the title with the pencil and save. Reload and check that the edit remains. Close the private tabs to discard the test.

## Roll back

In **Workers & Pages**, open `reading-stack` and choose **Deployments**. Open the three-dot menu beside the last working version, select [Rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) and confirm. Reload the app and check `/revision.txt` again. A rollback leaves GitHub and browser storage unchanged. Revert or fix the faulty change on `main` before the next release.
