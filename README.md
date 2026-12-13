# Reading Stack

Reading Stack shows your finished books as a stack of paperbacks. Scroll through the stack to see how each book compares with the average length in your stack. The blue spine points to its page count, estimated thickness and share of your total pages.

![Reading Stack with 22 books, 11,346 pages and Morning Star selected.](docs/references/desktop.png)

[See the approved design and phone layouts](docs/visual-direction.md) · [Watch the motion demo](docs/references/motion.mp4)

## Start a stack

On your first visit, you can explore a sample of 22 books without saving it. Choose "Add book" and clear "Keep the sample books in my stack" to start with your own book. Quick Add and edits save the displayed stack in this browser.

## Save your place

Choose "Currently reading" in the header. On a phone, tap the bookmark beside search. Choose "Add book" and enter the title. Select "%" to enter the percentage on your e-reader or audiobook player. You can leave the total pages blank. For "Page", enter the total pages and your current page.

Tap or drag anywhere on the bar or ruler, or type your progress. Choose "Save" to keep your place in this browser. Tap another spine under "Also reading" to switch books. Each book remembers its own unit.

The book you last updated floats above the stack. Its thickness reflects its page count. The color rises as you read, and the dots show how much is left. Tap the book to update your place.

At 100% or the last page, "Save" changes to "Finish". Tap it once to move the book into the stack and count it toward your totals. The app records today as the finish date. You can change the date in the book's details. If you skipped the page count, the stack uses an estimate of 300 pages until you enter one.

## Browse the stack

- Drag the books, scroll over them or use the up and down arrows. Reading Stack orders books by finish date, with newer books above older ones. It uses the start date when that is the only date. Books with the same date keep their relative order.
- Choose "Full stack" to see the whole pile. Tap a spine to return to Focus. On a wide screen you can also pick a bar in the pages chart.
- Choose the magnifying glass or press `/` to search by title or series. Tap a series name to see its books and total pages.

## Compare heights

Choose "Full stack" to see the tallest object your stack reaches. The 10 cm coffee mug is available right away. At 15 cm you unlock a rubber duck. The question mark shows how much taller your stack needs to grow for the next object.

Use the arrows beside the object name to revisit earlier comparisons. Choose "Hide" to see the books alone. Even if you delete a book or correct a page count, you keep the objects you earned in this browser. The first visit's sample earns no rewards until you save it.

## Move an undated book

When you use Add book or Quick Add without dates, the book starts on top. Tap an undated book. Drag the handle to the right of its blue spine up or down. Release to save. To cancel, slide sideways until you see "Release to cancel" or press Escape.

For a long move, tap the handle or choose "Move in stack" in the book details. Enter a position, check the neighboring titles and choose "Move book". Position 1 is the bottom.

Adding either reading date by hand or through an import puts the book back in chronological order. Clear both dates to move it again.

## Delete a book

Choose the trash icon beside the selected book. Check the title before you confirm. You have six seconds to choose "Undo" and restore the book to its original position. Changing the stack again or reloading the page ends that option.

## Add and edit books

Choose "Add book", then "Find a book". Search by title, add an author to narrow the results or enter an ISBN. Editions with page counts appear first. Editions without counts follow in the original search order. Choose one to fill in the form. You can change any detail before you choose "Add to stack".

When you choose "Search", Reading Stack sends your query to [Open Library](https://openlibrary.org/) and requests details for the matching editions. Your saved stack stays in your browser.

You can also type a title directly into "Add book". If the search fails or you cannot find your edition, choose "Enter manually" to return to the form. Enter a title and a whole number between 1 and 10,000 pages. If the edition has no page count, enter your own estimate. Each page adds 0.06 mm to the [stack height](GLOSSARY.md).

In Add a book or Edit book, tap Series to see existing names. Type to filter the list or create a series. Choose a name to suggest the next whole book number. You can replace it with a number like 1.5 or leave it blank. A book with a saved number keeps it until you change it or remove the series.

Use the pencil to correct a title, author, ISBN, page count or series. The book keeps its place. The app preserves any saved pixel designs even though the blueprint draws new spines.

## Import from Goodreads

[Export your Goodreads library](https://www.goodreads.com/review/import). Open "Add book" or stack settings, choose "Import Goodreads CSV" and select the file. The file stays in your browser. If you still see the unsaved sample, the import starts a new stack without those books.

Only books with "read" in "Exclusive Shelf" qualify. "Date Read" supplies the finish date. A blank date stays blank. "Date Added" never sets a start date.

Under "Needs a page count", enter the missing counts or leave a field blank to skip that book.

Review the new books and updates before you choose "Save changes". Reading Stack checks the Goodreads book ID, then the ISBN. When neither identifies the book, it looks for a unique title match and ignores differences in case and spacing. The preview explains why it skips a row if matches conflict.

The import fills gaps in page counts, ISBNs, finish dates, authors and personal ratings. A rating of zero means unrated. Reviews and private notes stay out of the stack.

When a title ends with a series and volume like `(Islands, #1.5)`, the preview shows them separately. Reading Stack keeps the original title for matching. It leaves uncertain labels and volume ranges in the title. If you imported before series support, choose the same file again to preview missing details and shorter titles.

## See your reading history

Choose "Add dates" under a title or enter dates when you add a book. You can record when you started, when you finished or both. Use "Today" to fill either date and "Clear" to remove it. Changing a finish date moves the book to its new position and keeps it selected.

After you save a date, choose "History" in the header. On a phone, tap the chart icon beside search. Pick a year and switch between "Started" and "Finished" to compare monthly counts.

The timeline shows when your books overlapped. A single date marks one day. With both dates, the book shows its [reading span](GLOSSARY.md). Choose a title to focus on its spine.

## Try a scenario

Open the arrow beside the stack name. Choose a scenario with 1, 4, 10, 22 or 100 books. To try the history charts, choose "10 books with reading dates". Confirming "Load scenario" replaces the current stack. "Reset stack" clears your finished books and unlocked comparisons after confirmation. Both actions leave Currently reading alone. You cannot undo either action.

Quick Add adds a mock book. On a phone, tap the lightning bolt. Enter the page count for each mock book and choose "Add to stack".

If the app cannot read your saved stack, it leaves the data alone and shows a warning.

## Run it

With Node.js 24, run `npm start` and open [localhost:3000](http://localhost:3000). You do not need to install packages.

Run `npm run check` to check JavaScript syntax, build the static files in `dist/` and run the tests. GitHub Actions runs the same command.

For changes to the dashboard, start with the [implementation handoff](docs/handoff.md) and [interaction checks](docs/mvp-0.md).

The app includes [Inter](web/inter-license.txt) and [IBM Plex Mono](web/plex-license.txt) under the SIL Open Font License.
