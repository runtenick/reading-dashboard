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
- Add book places an undated book on top. A dated book follows its finish date, or its start date if it has no finish date. The new book drops onto the top with a small bounce or slides into a gap lower down. Light sweeps across the selected spine as it settles.
- With reduced motion enabled, show the final selection, measurements and totals immediately.

Use the [interaction checks](mvp-0.md) to review a change on phone and desktop. The [pixel studies](references/archive/) document the earlier design.

## Phone navigation

Keep the header and footer. The header gives Add book a text label and identifies the sample. The footer keeps Focus, Full stack and both book arrows within reach. The footer-only trial gained 67 pixels at both sizes, but it dropped the arrows and sample label. Only a plus sign identified Add book.

The compact layout trims both bars and the space above the totals. At 530 pixels tall or less, it also tightens the selected book's details so a second title line still fits.

### Visible stack height

These measurements use the 22-book sample with "Morning Star" selected in Focus. Each value is the height of the canvas in CSS pixels. The baseline uses commit `30f8a42` after the removal of Quick Add. The captures use Chromium at a device scale factor of one with no safe area insets.

| Viewport | Before | Footer only | Compact bars | Gain over baseline |
| --- | ---: | ---: | ---: | ---: |
| 320 × 568 | 198 | 265 | 226 | 28 |
| 390 × 844 | 434 | 501 | 466 | 32 |
| 1440 × 900 | 738 | | 738 | 0 |

| Before | Footer only | Compact bars |
| --- | --- | --- |
| ![Short phone before](references/navigation/before-320-568.png) | ![Short phone with one bar](references/navigation/footer-320-568.png) | ![Short phone with compact bars](references/navigation/after-320-568.png) |
| ![Tall phone before](references/navigation/before-390-844.png) | ![Tall phone with one bar](references/navigation/footer-390-844.png) | ![Tall phone with compact bars](references/navigation/after-390-844.png) |

### Check the available space

Open a fresh sample and measure `document.querySelector('#art').clientHeight` after the fonts load. Simulate browser controls by reducing the viewport to 320 × 480. The canvas should have 169 pixels and the footer should stay in view. At 390 × 844, set the top safe area to 47 pixels and the bottom to 34. The canvas should have 385 pixels. Reduce the height to 700 with those insets and check for 271 pixels.

Drag through the stack and switch to Full stack. The line should still meet the left edge of the book number. Check both arrows, then open and close Add book. The selection should stay put and the page should stay at the top.
