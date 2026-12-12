# Reading Stack implementation handoff

For feature, layout or motion work, start with the [approved blueprint dashboard](visual-direction.md). Compare the change with the desktop and phone captures. For interaction changes, watch the [motion recording](references/motion.mp4) and try the same sequence in the app.

## Where to work

| Change | Start here |
| --- | --- |
| Layout, typography and controls | [Page](../web/index.html) and [styles](../web/style.css) |
| Drawing the cover, spine and page edges | [Book renderer](../web/book.mjs) |
| Stack geometry, gestures, leader line and landing | [Scene](../web/scene.mjs) |
| Selection, search, forms and live statistics | [Dashboard](../web/main.mjs) |
| Page calculations, samples and browser storage | [Stack model](../web/stack.mjs) and [glossary](../GLOSSARY.md) |

Run `npm start` and use a fresh browser profile for the [interaction checks](mvp-0.md). The first visit shows the 22-book sample. Loading a scenario into an existing stack replaces it after confirmation. Run `npm run check` and follow the [GitHub workflow](../AGENTS.md#github-workflow) for the phone preview.

## Prompt for a new session

> Work on Reading Stack in runtenick/reading-dashboard. Start from main for a new issue or resume its existing branch. Build on the approved UI and motion in docs/visual-direction.md. Check the change against docs/mvp-0.md on phone and desktop. Switching views should keep the selected book and its measurements together.
