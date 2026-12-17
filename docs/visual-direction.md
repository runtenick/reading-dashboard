# The blueprint dashboard

Use the desktop and phone captures below as the reference for the 22-book sample. [PR #16](https://github.com/runtenick/reading-dashboard/pull/16) established the [original design](https://github.com/runtenick/reading-dashboard/tree/97a6159b5d32f5b24177ae01d36ceb3a8f44d1f6). [PR #47](https://github.com/runtenick/reading-dashboard/pull/47) introduced the current phone menu and removed Quick Add.

## Start with the stack

The stack answers two questions at once. How much have I read? How does this book compare with the rest?

![Desktop Focus view. Morning Star is blue, its bar is highlighted and its 524 pages put it eight pages above average.](references/desktop.png)

Keep the books in reading order with the newest on top. Draw the spines and page edges in fine ink on a pale grid. Use the strongest blue for the selected spine, its leader line and its bar in the chart. The reader can follow that color across the screen.

On a wide screen, put totals and the page chart on the left. Keep the stack in the center and the selected book's details on the right. Use Inter for titles and large totals, and IBM Plex Mono for labels and measurements. Give new statistics a place according to what they describe. A total belongs with the stack. A comparison that changes as the reader scrolls belongs with the selected book.

## Keep the reader's place

On a phone, keep totals above the stack and details below it. The line runs from the selected spine down to its book number. The captures show "Les Forceurs de blocus" selected in both views. In Full stack the 68.076 cm pile stands beside the 60 cm penguin. See [phone navigation](#phone-navigation) for the current controls.

| Focus | Full stack |
| --- | --- |
| <img src="references/phone-focus.png" width="300" alt="The blue spine of book 11 in close-up, connected to its title and measurements."> | <img src="references/phone-full.png" width="300" alt="The same book highlighted in the full stack beside a penguin. Its title and measurements stay in place."> |

Focus opens near the newest books. Leave thin books enough room to select. Full stack shows the entire pile. Use the [page measurements](../GLOSSARY.md) for precise comparisons at either zoom level.

## Motion

[Watch the original 11-second recording](references/motion.mp4) to compare scrolling, zooming and adding a book. Use the screenshots for current controls.

- During a drag, the stack follows the finger between spines. Let the reader reverse direction mid-transition. On release the view settles on one book.
- As the selected spine moves forward, the previous spine recedes. The line travels with the highlight. The title, comparison bar and measurements update together.
- Switching views keeps the selection. Picking a spine in Full stack brings it into Focus. A chart selection brings the corresponding book into Focus too.
- Add book places an undated book on top. A dated book follows its finish date, or its start date if it has no finish date. The new book drops onto the top with a small bounce or slides into a gap lower down. Light sweeps across the selected spine as it settles.
- With reduced motion enabled, show the final selection, measurements and totals immediately.

Use the [interaction checks](mvp-0.md) to review a change on phone and desktop. The [pixel studies](references/archive/) document the earlier design.

## Phone navigation

At widths up to 820 CSS pixels, keep the blue Menu button beside the totals. It opens a sheet with both views and the book actions. Readers swipe through the stack. Wider screens keep the desktop header, footer and arrow controls.

The [archived prototype](https://github.com/runtenick/reading-dashboard/tree/eee6e2e0ef9c8d7f3820cd49780db31f51861cbf/docs/references/phone-prototype) shows the three options. Layout B became the phone menu. The shared preview now shows the chosen layout without the prototype switcher.

| Short phone | Tall phone | Open menu |
| --- | --- | --- |
| ![Menu on the short phone](references/navigation/menu-320-568.png) | ![Menu on the tall phone](references/navigation/menu-390-844.png) | ![Phone menu sheet](references/navigation/menu-open.png) |

### Visible stack height

These measurements use the 22-book sample with "Morning Star" selected in Focus. Each value is the height of the canvas in CSS pixels. The baseline uses commit `30f8a42` after the removal of Quick Add. The captures use Chromium at a device scale factor of one with no safe area insets.

| Viewport | Before | Footer only | Compact bars | Menu sheet | Gain over baseline |
| --- | ---: | ---: | ---: | ---: | ---: |
| 320 × 568 | 198 | 265 | 226 | 333 | 135 |
| 390 × 844 | 434 | 501 | 466 | 571 | 137 |
| 1440 × 900 | 738 | | 738 | 738 | 0 |

| Before | Footer only | Compact bars |
| --- | --- | --- |
| ![Short phone before](references/navigation/before-320-568.png) | ![Short phone with one bar](references/navigation/footer-320-568.png) | ![Short phone with compact bars](references/navigation/after-320-568.png) |
| ![Tall phone before](references/navigation/before-390-844.png) | ![Tall phone with one bar](references/navigation/footer-390-844.png) | ![Tall phone with compact bars](references/navigation/after-390-844.png) |

### Home Screen layout

The [simulated 393 × 852 viewport](references/navigation/standalone-393-852.png) uses top and bottom insets of 59 and 34 pixels. The comparison text has 14 pixels of space below it, down from 20. The canvas grew from 518 to 524 pixels. A 393 × 793 viewport with the status bar above the page gives the same result.

The default status bar and a sticky totals row alone left a blur on the iPhone 15 Pro. The page now pins a separate, solid strip across the top. It covers the top inset and the first 12 pixels above Menu. The document handles scrolling. WebKit [samples fixed and sticky elements](https://github.com/WebKit/WebKit/blob/ac1cb949762e4676c8d78cc6001ade3918d9d677/Source/WebCore/page/LocalFrameView.cpp#L2336-L2490) and can use their background to [hide the top edge effect](https://github.com/WebKit/WebKit/blob/ac1cb949762e4676c8d78cc6001ade3918d9d677/Source/WebKit/UIProcess/API/ios/WKWebViewIOS.mm#L2557-L2569). The simulated measurements confirm the layout. The effect on the iPhone blur remains unverified. Use the [Home Screen checks](mvp-0.md#check-home-screen-mode) to assess the native effect on an iPhone.
