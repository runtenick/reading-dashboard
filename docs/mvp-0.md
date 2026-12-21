# Reading Stack interaction checks

Start each independent check in a fresh browser profile. Compare the same book on phone and desktop against the [approved dashboard](visual-direction.md). The [glossary](../GLOSSARY.md) explains how the app calculates the measurements.

## One complete interaction

1. Open a saved stack of books in Focus near the newest books. If the browser has no stack, show the 22-book sample without writing it to storage. A confirmed reset leaves an empty stack on reload.
2. Select a spine by tapping it, dragging, scrolling or using the desktop arrows. Keep the totals visible. Connect the selected book to its measurements and compare it with the average book length.
3. Switch to Full stack without changing the selection. Tap a spine to return to Focus. Search by title or series to reach even a one-page book.
4. On a phone, open Add book and Edit book. Check that the keyboard stays closed until you tap a field. In Add book, enter a title and choose "Add to stack" with Pages blank. Check that Pages receives focus and shows a red error. Enter a whole number between 1 and 10,000 and save. Add a series if you wish. Check that the stack selects the new book. A new book without either date starts on top. With reduced motion, show the final state immediately.
5. Change the selected book's finish date. Check that the book moves into chronological order and stays selected. Recalculate totals when the page count changes. Keep any existing design data.

## Check the phone menu

1. Tap "Menu" beside the totals. Switch to Full stack and check that the sheet closes and the selection stays put. Open the sheet again and return to Focus.
2. Open Currently reading, Find a book and Stack settings in turn. Save a date and check that History appears in the sheet.
3. With the sheet open, widen the viewport past 820 pixels. Check that the sheet closes and the controls return to the desktop header and footer. Narrow the viewport to 820 pixels. Check that Menu returns and the selection stays put.
4. In a disposable profile, confirm a reset. The empty stack should still offer Menu, Add book and Currently reading. Add a book and reload to check that it stays saved.

## Check Home Screen mode

1. Use the [development site](https://runtenick.github.io/reading-dashboard/) with the 22-book sample. Keep any installation that holds reading data. Follow the [installation steps](../README.md#install-on-a-phone) in iPhone Safari and Android Chrome, using the development address on each phone.
2. Check the name "Reading Stack" and the blue stack icon. Launch the app, close it and tap the icon again. Check that it opens in its own window without a browser toolbar. Use the browser's remote inspector to confirm that the address ends in `/reading-dashboard/`. Check that Menu sits beside the totals. Switch to Full stack and back to Focus.
3. Check that the totals and Menu stay sharp beneath the status bar. The grid should reach the bottom edge and the comparison text should clear the Home indicator. Open and dismiss the keyboard, then check both edges again. If the fade persists, capture the screen and record the iOS version.
4. For a layout check, simulate standalone mode at 393 × 852 with top and bottom insets of 59 and 34 pixels. Select "Morning Star" in the sample. Check that the solid strip spans the screen above Menu, the canvas is 524 pixels tall and the comparison row ends 14 pixels above the bottom. Repeat at 393 × 793 with a zero top inset. The same measurements should hold.

### Installation test record for #50

Chromium 156 on Linux accepted the manifest at the production and development paths in a local test. The automated install opened the app in a tab by default. With Chromium set to open the app in its own window, both launches returned to the app in standalone mode. The menu and sample passed at both simulated sizes above and at 412 × 915. The menu switched to desktop controls at 821 pixels.

On iPhone, Safari installed Reading Stack with the blue stack icon. It opened in its own window and kept the phone layout.

Android installation and relaunch still need a device check. Record the phone model, OS and browser version for each run.

## Check offline reading

1. Open the development site online in a fresh profile. In "Stack settings", wait for "Ready to use offline". Close the app, turn on airplane mode with Wi-Fi off and reopen it. Check the sample, both fonts and the penguin in Full stack.
2. In "Add book", choose "Find a book". Check the connection notice and choose "Enter manually". Clear the sample checkbox and add a book with 121 pages.
3. In "Currently reading", start a second book with 200 pages. Save page 71. Close and reopen offline. Check the bookmark, finish the book and reopen offline again. Expect two books and 321 pages.
4. To test an update, serve a second build at the same local address. Interrupt a font download during installation. Close all app windows and reopen offline. Check for the previous version and both books. Reconnect, allow the whole update to download and close all windows again. Reopen offline and check for the new version and the same books.

## Add a book on a short phone

1. At 320 by 568, tap "Menu" and choose "Add book". Check that search, Goodreads import, the sample choice and the title field appear together. The keyboard should stay closed.
2. Inside Add book, choose "Find a book" to open Open Library search. Search by title. With the keyboard open, scroll to the results and select an edition. Check the title and page count. Reopen the search and repeat with an ISBN. Close the form and check that the stack still has 22 books.
3. Reopen Add book. Clear the sample checkbox and enter your own title. With the keyboard open, try saving with Pages blank and then with zero. Check that you can see the field, its error and the save button together. Scroll through the dates and back. Only the dialog should scroll.
4. Enter 399 pages and save. Check for one book with 399 pages.

## Load a local test stack

For the unsaved 22-book sample, open [localhost](http://localhost:3000) in a fresh profile and skip this snippet. To test a saved stack, replace `reveal` with the preset you need and run the snippet in the browser console on localhost. The final `[]` tells the app to refuse the write if it finds any saved finished books.

```js
const { saveStack, sampleStack } = await import('./stack.mjs');
saveStack(localStorage, sampleStack('reveal'), []);
location.reload();
```

Choose `reveal` for four books, `thick` for one, `ten` for ten, `dated` for ten with dates, `reading-list` for 22 or `hundred` for 100.

## Check the 22-book sample

- Check for 11,346 pages and 68.076 cm. Focus opens on book 18, "Morning Star".
- Scroll to book 11, "Les Forceurs de blocus". Its 90 pages put it 426 pages below average. Check for 5.4 mm and 0.8% of the pages.
- Reverse direction during a drag. The line and blue spine should move together. Switch to Full stack and look for the 60 cm penguin. Choose "Hide" and then "Compare heights" to check that the object disappears and returns. Switch back to Focus. The selected book and its stats should stay the same.
- On desktop, select the tallest bar. Focus should show "A Storm of Swords" with 1,177 pages. On a phone, find the same book with search.
- Select "Morning Star". Tap the Red Rising tag. Check that the four books total 1,974 pages. Choose a result to inspect it in the stack.

## Check Currently reading

1. On a phone, open "Add book" and "Currently reading" in turn from Menu. Check that neither dialog opens the keyboard or draws an outline around its heading. Use Tab to check that controls still show keyboard focus.
2. In Currently reading, choose "Add book". Enter a title and 800 total pages. Select "%" and enter 38. Choose "Start reading". Tap near the top of the bar, then drag from the ruler below it. Set progress to 63%, choose "Save" and close the dialog. Check that the floating book matches the thickness of an 800-page spine. On iPhone, check that the fill stays parallel to the bottom of the spine and meets the page edges at the same height. The dots should appear only above the fill. Reload and check again. Try the horizontal fill by adding `?fill=horizontal` to the development URL.
3. Add a second book at 68.5% with no page count. Switch books under "Also reading". Reload and check that the books keep their own colors, symbols, units and progress. Check that the stack totals, charts and unlocked comparisons still match the original stack.
4. Select the 800-page book. Save zero, then try a percentage over 100. Switch to "Page" and try a negative page, a fractional page and a page past the end. Reload and check that zero is still saved.
5. Select the first book, switch to "Page" and enter 800. Close without saving and check that the book still floats above the stack. Set it to page 800 again, leave "Keep the sample books in my stack" checked and tap "Finish" twice. Check that one copy lands in the stack with today's date and adds 48 mm. Reload and check the totals, history and the other bookmark.
6. Finish the second book at 100% with reduced motion enabled. Check that the stack updates immediately, the estimate shows 300 pages and the floating book disappears. Edit the page count and check that it replaces the estimate.

## Check other stack sizes

- Load the `reveal` preset and add a 300-page book. Check that the fifth book brings the height to 9 cm.
- Load the `hundred` preset. Add a one-page book, find it and edit its series. Reload and search for the series. Switch between views and confirm the selection stays on the same book.
- Repeat a view switch and Add book with reduced motion enabled. The selection and totals should update without a zoom or landing animation.

## Check a new book's arrival

- Load the `dated` preset. Add two books without dates. Each book should drop onto the top, bounce once and catch the light. Reload and check that both stay there.
- Add a book with a finish date between two existing dates. Repeat with a start date before the earliest book. Watch the blue spine slide into the gap each time. Check that the line and details point to the new book.

## Check Goodreads import

Save these rows as `books.csv`. Start with the unsaved 22-book sample visible.

```csv
Title,Exclusive Shelf,Number of Pages,Date Read
Orbit,read,200,2025/03/01
Vale,read,,
Ember,currently-reading,400,
```

1. Choose "Add book", then "Import Goodreads CSV". Select the file. Check for Orbit under "New books", Vale under "Needs a page count" and Ember under "Skipped".
2. Cancel and check that all 22 sample books remain. Reopen the import from Stack settings and select the same file.
3. Enter 300 pages for Vale and choose "Save changes". Reload and check for two books, 500 pages and 3 cm. Import the same file again. The preview should show no changes to save.

## Check manual placement

1. Import two undated books and two with different finish dates. Select an undated spine and drag its handle between the dated books. Use "Move in stack" to put the other beside it.
2. Reverse the pair. Reload and add another book. Check that the pair stays in order between the dated books.
3. Drag a book to each end. Slide sideways to cancel another move. Tap the handle to open the position picker. Close it and check that the trash icon opens the delete confirmation.
4. Save only a start date on one book and only a finish date on the other. Check that both follow date order and neither offers a move.

## Check reading dates

1. On a disposable stack, choose "Add dates". Save only a finish date. Open History and check that the book appears in its finish month. Switch to "Started" and check that the book adds nothing to that count.
2. Select the book in the timeline. Set its start date after the finish date and check that the form stays open. Set both dates to the same day and save. Check for "1 day" after reloading and selecting the book again.
3. Clear both dates. If no other book has a date, History disappears.
4. Load the [`dated` preset](#load-a-local-test-stack) in a fresh profile. Open History. Check for nine finishes and eight starts in 2025. Switch to 2024 and select "Project Hail Mary". Its 11 days span both years.
