# Reading Stack implementation handoff

The design interview is complete. The [approved specification](mvp-0.md) defines MVP 0. The current app still draws the original blueprint. See the [visual direction](visual-direction.md) for the reasoning and deferred features.

Open the [ascent and editor study](references/ascent-and-editor.png) before drawing the scene. Match its layered light, quiet space and distinct spines. Follow the [glossary](../GLOSSARY.md) for proportions. The reference mug is too small.

## Suggested build order

1. Run `npm run check` and `npm start` from the repo root. Preserve the calculations, input validation, saved stacks and storage error handling in `web/stack.mjs` and `web/main.mjs`. Replace the existing layout, renderer and controls as needed.
2. Start with the fifth book landing. Show four 300-page sample books in the cavern. Add a fifth and watch the tower reach the mug before the forest appears. Compare the result on a phone-sized screen with the reference. Check reduced motion too.
3. Finish the editor and saved designs, then Explore and Inspect. Follow the phone checks in the spec with thin books, long titles and a large sample stack. Keep sample sessions isolated from saved books.
4. Run `npm run check` again. Report which interactions and viewport sizes you verified. Offer a preview for Nico to try.
