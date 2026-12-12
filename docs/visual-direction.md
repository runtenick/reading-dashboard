# The reading stack

Nico reads ebooks and misses being able to pick up a book and see how much he has read. The first screen should answer two questions at a glance. "Did I really read all that?" and "How tall would that pile be?"

## What we've agreed on

- Start with one tower of finished books. Show its height and book count.
- Make finishing a book a moment worth watching. Readers should see what the new book adds to the tower.
- Give readers a reason to return between finishes. Let them pick out a book, turn it around and zoom in on its spine.
- Design for touch on a phone first and adapt the scene to larger screens.
- Give the books the most detail and color. Leave open space around the tower.
- Hide comparisons during the [ascent trial](mvp-0.md#first-stretch-of-the-climb).
- Give each book its own title, color and symbol. Readers can customize these without a cover service. Keep the book recognizable as the scenery changes.
- Let readers emerge into daylight as their tower grows. Keep the motion slow and the scenery sparse.
- Put the pleasure of collecting and showing the tower first. Let readers discover the world as they go. Save explicit game mechanics for later.

## The approved world

![Five views of the same ledge. Roots fade, grass appears and the view opens into daylight.](references/ascent.png)

These frames show the [ascent](../web/atmosphere.mjs) at 0, 6, 9, 12 and 30 cm, left to right. We hid the books and controls to isolate the part Nico wants to keep. The earlier [concept study](references/ascent-and-editor.png) records the old direction. The books and menus are still open for [redesign](https://github.com/runtenick/reading-dashboard/issues/13).

Change a little at a time. At 9 cm the same roots hang over the first hills. The ledge holds its position. Those familiar shapes make the climb feel continuous.

### Adding another environment

1. Start with the last frame of the current environment. Pick a landmark that will stay in place across the transition. Sketch an early, middle and late view on the same pixel grid.
2. Change the light first. Use a muted gradient and a few low-contrast shapes at the edges. Leave the center open for the tower and the height readout. A distant ridge can suggest an entire landscape.
3. Introduce a hint of the next place before the current one disappears. Blend colors and visibility between the sketches. Fade an old detail as a new one arrives so the scene stays sparse.
4. Give one small creature room to move. The ant walks along the ledge. The butterfly drifts beside the tower. If the motion draws attention away from a landing, slow it down or remove it.

The tower's height sets the atmosphere. The reader sees the book land before the light changes. The scene must also read as a still image with reduced motion.

### Designing the foreground

Give every book a complete pixel design by default. Keep the stack slightly irregular and preserve each book's position across visits. The reader should notice the book they just added, then see what it did to the stack. Reserve the strongest color differences for the books. Let a spine carry the identity of a book at a distance and save fine detail for Inspect.

For a menu, try spacing and type size before adding another border or shadow. Keep the primary action easy to spot. A quieter control still needs a clear label, a visible focus state and room for a thumb.

### Reviewing a change

- On a phone, compare the same book and open menu against the darkest and lightest frames. Can you recognize the book and read the actions in both?
- Watch the fifth 300-page book land. The height should change on contact. Look at the roots while the light shifts. Do they stay in place?
- Compare a single book with 100 books. Check the center on a narrow phone and the edges on a wide screen. Extra space can stay empty.

## Ideas to revisit after trying the prototype

- **Official covers.** Nico wants to see the actual Red Rising covers. If an API supplies the right edition, try a separate, restrained gallery or blueprint view. Keep the custom pixel edition intact even when the official image exists.
- **Series.** Let readers tag books read out of order and design matching spines together. When they select a series, lift the scattered volumes out of the tower and line them up in series order for inspection. Return each to its original place. Try gold foil or holographic finishes for a completed set. Let readers define the set so finishing a trilogy can count even if the series continues.
- **Wear and care.** After time away, older books near the base could collect dust. Try one easy wipe in Inspect to restore the shine. Keep the artwork intact and make the effect optional.
- **Arrangement.** Try aligned and precarious stacks alongside the slightly irregular default.
- **Reading in progress.** Revisit how to show several current books at once. Only finished books contribute to stack height.
- Leave sharing, recaps, alternate skins and a freeform cover editor for later.
