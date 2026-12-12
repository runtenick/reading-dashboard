# Reading Stack implementation handoff

## Prompt for a new session

> Build Reading Stack MVP 0 in runtenick/reading-dashboard. Fetch codex/mvp-0-design for the approved handoff if your checkout lacks it. Preserve any work already underway.
>
> Follow docs/mvp-0.md and look at docs/references/ascent-and-editor.png. Make finishing an ebook feel like placing a treasured object on a growing tower. Use your judgment on the art, motion and implementation. Try it on mobile and desktop, refine what you see, then share a preview and a verified GitHub branch.

## Where to start

The [specification](mvp-0.md) defines the experience and includes the phone checks. The [visual direction](visual-direction.md) explains the choices and deferred features. The [concept image](references/ascent-and-editor.png) shows the mood. Its mug is too small, so use the [glossary](../GLOSSARY.md) for scale.

A useful first visual test is the fifth 300-page book landing. Does it feel heavy? Does the tower meet the mug exactly before the forest appears?

Keep the calculations, validation, reset behavior and compatibility with saved stacks. You can replace the blueprint interface and renderer. Run `npm start` for the app and `npm run check` for verification.
