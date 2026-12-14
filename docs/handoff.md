# Reading Stack implementation handoff

Use the row that matches your change. For layout work, compare the [approved dashboard](visual-direction.md) on phone and desktop. For motion changes, use the [motion recording](references/motion.mp4) and repeat the affected interaction.

## Where to work

| Change | Start here |
| --- | --- |
| Layout, typography and controls | [Page](../web/index.html) and [styles](../web/style.css) |
| Drawing the cover, spine and page edges | [Book renderer](../web/book.mjs) |
| Stack geometry, gestures, leader line and landing | [Scene](../web/scene.mjs) |
| Selection, search, forms and live statistics | [Dashboard](../web/main.mjs) |
| Currently reading and bookmarks | [Reading view](../web/reading.mjs) and [stack model](../web/stack.mjs) |
| Page calculations, samples and browser storage | [Stack model](../web/stack.mjs) and [glossary](../GLOSSARY.md) |
| Goodreads CSV parsing, matching and import preview | [Importer](../web/goodreads.mjs) and [import tests](../test/goodreads.test.mjs) |
| Book search, ISBNs and edition lookup | [Catalog](../web/catalog.mjs) and [catalog tests](../test/catalog.test.mjs) |

Run `npm start` and use a fresh browser profile for the [interaction checks](mvp-0.md). The first visit shows the 22-book sample. For other sizes, use the [local sample instructions](mvp-0.md#check-the-22-book-sample). Run `npm run check` and follow the [GitHub workflow](../AGENTS.md#github-workflow) for the phone preview.

## Prompt for a new session

> Work on Reading Stack in runtenick/reading-dashboard. Start from main for a new issue or resume its existing branch. Build on the approved UI and motion in docs/visual-direction.md. Use the relevant row in docs/handoff.md and verify the affected behavior in docs/mvp-0.md. For UI changes, check phone and desktop.
