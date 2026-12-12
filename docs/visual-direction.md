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

## Art references

Use [Krillion.io](https://krillion.io/) for the simplicity and continuity of the world. The [ascent and editor study](references/ascent-and-editor.png) shows the earlier art direction. Use it for the books and editor.

## First prototype

Use pixel art and custom covers for the [MVP 0 specification](mvp-0.md). Give every book a complete design by default. Readers choose what each symbol means. Let them refine the design without having to draw it.

Start with a slightly irregular stack. Keep the position of each book stable between visits. Give each environment its own lighting. Small details can vary between collections, but readers should recognize the same landmarks. Real time can influence those details later.

## Ideas to revisit after trying the prototype

- **Official covers.** Nico wants to see the actual Red Rising covers. If an API supplies the right edition, try a separate, restrained gallery or blueprint view. Keep the custom pixel edition intact even when the official image exists.
- **Series.** Let readers tag books read out of order and design matching spines together. When they select a series, lift the scattered volumes out of the tower and line them up in series order for inspection. Return each to its original place. Try gold foil or holographic finishes for a completed set. Let readers define the set so finishing a trilogy can count even if the series continues.
- **Wear and care.** After time away, older books near the base could collect dust. Try one easy wipe in Inspect to restore the shine. Keep the artwork intact and make the effect optional.
- **Arrangement.** Try aligned and precarious stacks alongside the slightly irregular default.
- **Reading in progress.** Revisit how to show several current books at once. Only finished books contribute to stack height.
- Leave sharing, recaps, alternate skins and a freeform cover editor for later.
