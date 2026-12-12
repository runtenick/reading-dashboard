# Reading Stack MVP 0

Nico approved this specification on 12 December 2026. Prioritize two polished pixel art environments, the cavern and the dusk forest. Keep the tower slightly irregular and stable across visits.

Can a reader recognize a book they designed, feel its weight when it lands and find it again after the tower grows? Use the [ascent and editor study](references/ascent-and-editor.png) for the mood. Use the [glossary](../GLOSSARY.md) for scale.

## One complete interaction

1. Open in Overview. Show the tower, estimated height, book count, one comparison object and an add button. An empty tower starts with a silver mug on a cave ledge. Keep the scene legible on a phone and let the landscape extend on desktop.
2. Enter a title and optional page count. Preview a complete pixel cover and spine immediately. Offer a base color and symbol first. Expand the editor for an accent color, type style, pattern and spine decoration. Start with a few curated choices for each. Let readers skip customization or edit later.
3. On confirmation, follow the new book to the top. Let it land, compress the stack briefly and settle. Update the height on contact. Reveal any new landmark after the landing, then frame the whole tower. With reduced motion, show the final state directly.
4. Tap the tower to enter Explore near the newest books. Pinch to zoom and drag vertically to browse. Keep thin books selectable without inflating their measured thickness. Provide a way back to Overview.
5. Tap a spine to Inspect. Lift it forward and dim the scene. Drag to turn between spine, cover and page edge. Show the full title and offer Edit. Closing returns to the same position in Explore. Editing appearance preserves height and order.

## First stretch of the climb

Start in a dark cave with glowing mushrooms and drifting dust. Let daylight grow as the stack approaches the 9 cm mug. At 9 cm, reveal a dusk forest through the cave mouth and introduce an 18 cm pencil. Hint at its silhouette before the reveal. Let readers bring the mug back. Keep the forest beyond 18 cm for this trial.

Use the current Canvas renderer for layered pixel scenery and generated book faces. Draw only the inspected book in greater detail. Project its faces as the reader turns it around one axis. Test the feel before investing in free rotation or a full 3D world.

## Try it on a phone

- Offer a separate sample session with four fictional 300-page books. Add a fifth to reach the mug at 9 cm. Check that the reveal follows the landing. Exit without changing the saved collection.
- At ten 300-page books, compare the tower with the pencil and switch back to the mug. The mug should reach halfway up.
- Try 100 books with one very thin volume and a long title. Find it, turn it, change its design and return to the same spot. Check that the overview still fits.
- Reopen a saved stack from the first draft. Keep its order, titles and page counts. Give older entries stable default artwork. Verify that custom designs survive a reload.

Keep the existing browser storage. The [later ideas](visual-direction.md#ideas-to-revisit-after-trying-the-prototype) are outside this trial.
