# The blueprint dashboard

Nico approved the interface, interactions and motion in [PR #16](https://github.com/runtenick/reading-dashboard/pull/16) on 12 December 2026. Start future features from this design. The [approved build](https://github.com/runtenick/reading-dashboard/tree/97a6159b5d32f5b24177ae01d36ceb3a8f44d1f6) and the captures below show how it works with the 22-book sample.

## Start with the stack

The stack answers two questions at once. How much have I read? How does this book compare with the rest?

![Desktop Focus view. Morning Star is blue, its bar is highlighted and its 524 pages put it eight pages above average.](references/desktop.png)

Keep the books in reading order with the newest on top. Draw the spines and page edges in fine ink on a pale grid. Use the strongest blue for the selected spine, its leader line and its bar in the chart. The reader can follow that color across the screen.

On a wide screen, put totals and the page chart on the left. Keep the stack in the center and the selected book's details on the right. Use Inter for titles and large totals, and IBM Plex Mono for labels and measurements. Give new statistics a place according to what they describe. A total belongs with the stack. A comparison that changes as the reader scrolls belongs with the selected book.

## Keep the reader's place

On a phone, keep totals above the stack and details below it. The line runs from the selected spine down to its book number. The same 90-page book stays selected in both views below.

| Focus | Full stack |
| --- | --- |
| <img src="references/phone-focus.png" width="300" alt="The blue spine of book 11 in close-up, connected to its title and measurements."> | <img src="references/phone-full.png" width="300" alt="The same book highlighted among all 22 books. Its title and measurements stay in place."> |

Focus opens near the newest books. Leave thin books enough room to select. Full stack shows the entire pile. Use the [page measurements](../GLOSSARY.md) for precise comparisons at either zoom level.

## Motion

[Watch the 11-second recording](references/motion.mp4) to compare scrolling, zooming and adding a book.

- During a drag, the stack follows the finger between spines. Let the reader reverse direction mid-transition. On release the view settles on one book.
- As the selected spine moves forward, the previous spine recedes. The line travels with the highlight. The title, comparison bar and measurements update together.
- Switching views keeps the selection. Picking a spine in Full stack brings it into Focus. A chart selection brings the corresponding book into Focus too.
- Quick Add and Add book place an undated book on top. A dated book follows its finish date, or its start date if it has no finish date. The new book drops onto the top with a small bounce or slides into a gap lower down. Light sweeps across the selected spine as it settles.
- With reduced motion enabled, show the final selection, measurements and totals immediately.

Use the [interaction checks](mvp-0.md) to review a change on phone and desktop. The [pixel studies](references/archive/) document the earlier design.
