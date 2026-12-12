# Reading Stack interaction checks

Use the [approved blueprint dashboard](visual-direction.md) to review layout and motion. Compare the same book on phone and desktop. The [glossary](../GLOSSARY.md) explains how the app calculates the measurements.

## One complete interaction

1. Open a saved stack of books in Focus near the newest books. If the browser has no stack, show the 22-book sample without writing it to storage. A confirmed reset leaves an empty stack on reload.
2. Select a spine by tapping it, dragging, scrolling or using the arrows. Keep the totals visible. Connect the selected book to its measurements and compare it with the average book length.
3. Switch to Full stack without changing the selection. Tap a spine to return to Focus. Search by title or series to reach even a one-page book.
4. Add a title with an optional page count and series. Follow the new book to the top. With reduced motion, show the final state immediately.
5. Edit the selected book in place. Recalculate totals when the page count changes. Keep any existing design data.

## Check the 22-book sample

Use a disposable stack. Loading a scenario replaces it after confirmation.

- Load the 22-book scenario. Check for 11,346 pages and 68.076 cm. Focus opens on book 18, "Morning Star".
- Scroll to book 11, "Les Forceurs de blocus". Its 90 pages put it 426 pages below average. Check for 5.4 mm and 0.8% of the pages.
- Reverse direction during a drag. The line and blue spine should move together. Switch to Full stack and back. The selected book and its stats should stay the same.
- On desktop, select the tallest bar. Focus should show "A Storm of Swords" with 1,177 pages. On a phone, find the same book with search.
- Select "Morning Star". Tap the Red Rising tag. Check that the four books total 1,974 pages. Choose a result to inspect it in the stack.

## Check other stack sizes

- Load four books and use Quick Add with 300 pages. Check that the fifth book brings the height to 9 cm.
- Load 100 books. Add a one-page book, find it and edit its series. Reload and search for the series. Switch between views and confirm the selection stays on the same book.
- Repeat a view switch and Quick Add with reduced motion enabled. The selection and totals should update without a zoom or landing animation.
