# Which controls should stay visible?

All three layouts use the same 22 books. These captures simulate the iPhone 15 Pro viewport at 393 × 852 CSS pixels with 59 pixels above the app and 34 pixels reserved by iOS below. Chromium shows the layout without the iOS status bar or its blur. The prototype switcher is hidden.

| [A · Footer](https://runtenick.github.io/reading-dashboard/preview/?variant=A) | [B · Menu sheet](https://runtenick.github.io/reading-dashboard/preview/?variant=B) | [C · Hideable bar](https://runtenick.github.io/reading-dashboard/preview/?variant=C) |
| --- | --- | --- |
| ![Footer](footer.png) | ![Menu sheet closed](menu.png) | ![Hideable toolbar](hideable.png) |
| 443 pixels of stack | 500 pixels of stack | 443 pixels open, 500 hidden |

A keeps search, Currently reading, both views and Add within reach. B gives the stack the most room and puts the controls in a [menu sheet](open.png). C has an upward chevron to hide the toolbar. Open the menu and tap "Show toolbar" to restore it.

Run `npm start` and open [the prototype](http://localhost:3000/?variant=A). Use the dark arrows to compare layouts with the same book selected. Close the dark bar to see the full height. Choose "Show layouts" in the menu to bring the bar back. Reload to discard edits.
