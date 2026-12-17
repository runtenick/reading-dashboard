# Reading Stack implementation handoff

Use the row that matches your change. For layout work, compare the [approved dashboard](visual-direction.md) on phone and desktop. For motion changes, compare the interaction with the [original recording](references/motion.mp4). Use the [phone menu screenshots](visual-direction.md#phone-navigation) for current controls.

## Where to work

| Change | Start here |
| --- | --- |
| Layout, typography and controls | [Page](../web/index.html) and [styles](../web/style.css) |
| Drawing the cover, spine and page edges | [Book renderer](../web/book.mjs) |
| Stack geometry, gestures, leader line and landing | [Scene](../web/scene.mjs) |
| Phone menu, stack search, forms and selection | [Dashboard](../web/main.mjs) and [interaction tests](../test/sandbox.test.mjs) |
| Height comparisons and milestones | [Object renderer](../web/objects.mjs), [scene](../web/scene.mjs) and [milestones](../web/stack.mjs) |
| Reading dates and history | [Dashboard](../web/main.mjs), [stack model](../web/stack.mjs) and [date tests](../test/dates.test.mjs) |
| Currently reading and bookmarks | [Reading view](../web/reading.mjs) and [stack model](../web/stack.mjs) |
| Statistics, samples and browser storage | [Stack model](../web/stack.mjs) and [glossary](../GLOSSARY.md) |
| Goodreads CSV parsing, matching and import preview | [Importer](../web/goodreads.mjs) and [import tests](../test/goodreads.test.mjs) |
| Open Library search, ISBNs and edition lookup | [Catalog](../web/catalog.mjs) and [catalog tests](../test/catalog.test.mjs) |
| Local server, static build and asset versions | [Server](../scripts/serve.mjs), [build](../scripts/build.mjs), [asset list](../scripts/assets.mjs) and [build tests](../test/build.test.mjs) |

## Verify a change

1. [Run the app locally](../README.md#run-it) in a fresh browser profile. The first visit shows the unsaved [22-book sample](mvp-0.md#check-the-22-book-sample). Use the [console snippet](mvp-0.md#load-a-local-test-stack) for other sizes or a dated stack.
2. Run the relevant [interaction checks](mvp-0.md). For phone changes, check both sides of the 820 CSS pixel breakpoint. For changes near the status bar or Home indicator, include the [Home Screen checks](mvp-0.md#check-home-screen-mode).
3. Run `npm run check` and follow the [GitHub workflow](../AGENTS.md#github-workflow). The phone preview uses separate storage. The prototype switcher is only on the [archived branch](https://github.com/runtenick/reading-dashboard/tree/eee6e2e0ef9c8d7f3820cd49780db31f51861cbf).

## Prompt for a new session

> Work on Reading Stack in runtenick/reading-dashboard. Start from main for a new issue or resume its existing branch. Build on the approved UI and motion in docs/visual-direction.md. Use the relevant row in docs/handoff.md and verify the affected behavior in docs/mvp-0.md. For UI changes, check phone and desktop.
