# Reading Stack MVP 0

Nico approved this specification on 12 December 2026. The [approved ascent trial](https://github.com/runtenick/reading-dashboard/issues/7#issuecomment-7652687068) replaces the cavern and forest. Keep the tower slightly irregular and stable across visits.

Can a reader recognize a book they designed, feel its weight when it lands and find it again after the tower grows? Use the [visual direction](visual-direction.md) and [approved ascent](references/ascent.png) for the look. Use the [glossary](../GLOSSARY.md) for scale.

## One complete interaction

1. Open in Overview. Show the tower, estimated height, book count, and an add button. Keep the scene legible on a phone and let the landscape extend on desktop.
2. Enter a title and optional page count. Preview a complete pixel cover and spine immediately. Offer a base color and symbol first. Expand the editor for an accent color, type style, pattern and spine decoration. Start with a few curated choices for each. Let readers skip customization or edit later.
3. On confirmation, follow the new book to the top. Let it land, compress the stack briefly and settle. Update the height on contact. Let the light change after the book settles as the camera frames the whole tower. With reduced motion, show the final state directly and keep the scenery still.
4. Tap the tower to enter Explore near the newest books. Pinch to zoom and drag vertically to browse. Keep thin books selectable without inflating their measured thickness. Provide a way back to Overview.
5. Tap a spine to Inspect. Lift it forward and dim the scene. Drag to turn between spine, cover and page edge. Show the full title and offer Edit. Closing returns to the same position in Explore. Editing appearance preserves height and order.

## First stretch of the climb

Start underground with sparse roots and a wandering ant. Blend light and scenery between underground heights of 0, 3 and 6 cm and ground heights of 12, 18 and 30 cm. Daylight starts at 6 cm. Keep the roots visible as grass appears. A butterfly arrives as the light softens. Thin the grass by 30 cm and keep that view for taller towers.

Use total stack height regardless of book count, zoom or position in Explore. Hide the mug, pencil and comparison controls during this trial.

Use the current Canvas renderer for layered pixel scenery and generated book faces. Draw only the inspected book in greater detail. Project its faces as the reader turns it around one axis. Test the feel before investing in free rotation or a full 3D world.

## Try it on a phone

Use a disposable preview stack. Loading a scenario replaces the current stack.

- Load four 300-page books. Add a fifth to reach 9 cm. Check that the roots remain visible as the light changes after the landing.
- Compare one 2,000-page book with ten 200-page books. Both should show the same daylight at 12 cm.
- Try 100 books with one very thin volume and a long title. Find it, turn it, change its design and return to the same spot. Check that the overview still fits.
- Reopen a saved stack from the first draft. Keep its order, titles and page counts. Give older entries stable default artwork. Verify that custom designs survive a reload.

Keep the existing browser storage. The [later ideas](visual-direction.md#ideas-to-revisit-after-trying-the-prototype) are outside this trial.
