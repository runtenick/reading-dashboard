# Reading Stack MVP 0

[Issue 15](https://github.com/runtenick/reading-dashboard/issues/15) replaces the pixel landscape and cover editor with a [blueprint](visual-direction.md) of finished books. The app uses the existing browser storage and [page measurements](../GLOSSARY.md).

## One complete interaction

1. Open a saved stack in Focus near the newest books. If the browser has no stack, show the 22-book sample without writing it to storage. A confirmed reset leaves an empty stack on reload.
2. Select a spine by tapping it, dragging, scrolling or using the arrows. Keep the totals visible. Connect the selected book to its measurements and compare it with the average book length.
3. Switch to Full stack without changing the selection. Tap a spine to return to Focus. Search by title or series to reach even a one-page book.
4. Add a title with an optional page count and series. Follow the new book to the top. With reduced motion, show the final state immediately.
5. Edit the selected book in place. Recalculate totals when the page count changes. Keep any existing design data.

## Try it on a phone

Use the preview stack. Loading a scenario replaces it.

- Load the 22-book scenario. Check for 11,346 pages and 68.076 cm. Select the 90-page book. It should measure 5.4 mm and account for 0.8% of the pages.
- Tap the Red Rising tag. Check that the four books total 1,974 pages. Choose a result to inspect it in the stack.
- Load four books and use Quick Add with 300 pages. Check that the fifth book brings the height to 9 cm.
- Load 100 books. Add a one-page book, find it and edit its series. Reload and search for the series. Switch between views and confirm the selection stays on the same book.
