# Reading Stack implementation handoff

## Prompt for a new session

> Work on Reading Stack MVP 0 in runtenick/reading-dashboard. Preserve any work already underway.
>
> Follow docs/mvp-0.md and look at docs/references/ascent-and-editor.png. Make finishing an ebook feel like placing a treasured object on a growing tower. Use your judgment on the art, motion and implementation. Try it on mobile and desktop, refine what you see, then share a preview and a verified GitHub branch.

## Where to start

The [specification](mvp-0.md) defines the experience and includes the phone checks. The [visual direction](visual-direction.md) explains the choices and deferred features. The [concept image](references/ascent-and-editor.png) shows the books and editor. Follow [issue #7](https://github.com/runtenick/reading-dashboard/issues/7) for the surroundings.

Watch the fifth 300-page book land. Does the height reach 9 cm on contact? Do the roots stay visible as the light changes after the book settles?

Keep the calculations, validation, reset behavior and compatibility with saved stacks. You can replace the blueprint interface and renderer. Run `npm start` for the app and `npm run check` for verification.
