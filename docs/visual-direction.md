# The reading stack

Nico reads ebooks and misses being able to pick up a book and see how much he has read. The first screen should answer two questions at a glance. "Did I really read all that?" and "How tall would that pile be?"

## What we've agreed on

- Start with one tower of finished books. The first comparison object is a 9 cm mug. Introduce larger objects smoothly as the tower grows. Let readers revisit earlier comparisons.
- Make finishing a book a moment worth watching. Readers should see what the new book adds to the tower.
- Give readers a reason to return between finishes. Let them pick out a book, turn it around and zoom in on its spine.
- Design for touch on a phone first and adapt the scene to larger screens.
- Keep the books and comparison objects at the same physical scale. The surroundings can change faster so readers discover something in their first few books.
- Open in Overview with one comparison object. Readers can switch back to objects they passed. In Explore, place those objects along the climb. Reveal part of a future object's silhouette when readers look up.

- Give each book its own title, color and symbol. Readers can customize these without a cover service. Keep the book recognizable as the scenery changes.
- Let readers climb out of a cave through forest and mountains toward clouds and space. Leave room around the books. Use light, depth and small movements to suggest life.
- Put the pleasure of collecting and showing the tower first. Let readers discover the world as they go. Save explicit game mechanics for later.

## Art references in order of preference

1. [C, Afterglow, right panel](references/abc-afterglow.png). Explore pixel art first. Keep the dusk colors and layered distance.
2. [E, Editions, middle panel](references/def-editions-eclipse.png). Borrow the metal mug and the distinct colors and symbols on the spines.
3. [F, Eclipse, right panel](references/def-editions-eclipse.png). Keep the cinematic lighting and materials for a future experiment.

Borrow the light, cave and mushrooms from D. The [ascent and editor study](references/ascent-and-editor.png) tries those ideas in C's style. These images show mood only. The mug is too small. At 9 cm it should match the tower, and at 18 cm it should reach halfway up.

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
