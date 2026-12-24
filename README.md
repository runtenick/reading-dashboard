# Reading Stack

[Reading Stack](https://reading-stack.runtenick2.workers.dev/) shows your finished books as a stack of paperbacks. Scroll through the stack to see how each book compares with the average length in your stack. The blue spine points to its page count, estimated thickness and share of your total pages.

![Reading Stack with 22 books, 11,346 pages and Morning Star selected.](docs/references/desktop.png)

[Test on GitHub Pages](https://runtenick.github.io/reading-dashboard/) · [See the phone layouts](docs/visual-direction.md#phone-navigation) · [Watch the original motion demo](docs/references/motion.mp4)

## Start a stack

Your first visit opens a 22-book sample. You can browse it without saving anything. Editing, moving or deleting a sample book saves the resulting stack.

To start with your own finished book, choose "Add book" in the desktop header or the phone menu beside the totals. Clear "Keep the sample books in my stack", enter a title and page count, then choose "Add to stack". You can also [import your Goodreads library](#import-from-goodreads).

Use [Cloudflare](https://reading-stack.runtenick2.workers.dev/) for your own books. Use [GitHub Pages](https://runtenick.github.io/reading-dashboard/) for testing. The development site shows the latest published pull request or `main` build. The live site publishes only from `main`. [Google sign-in and library transfer tests](docs/google-login.md#copy-a-library-to-another-device) use a separate Cloudflare site.

Each site keeps its own stack and bookmarks on your device. Nothing syncs between them. Clearing site data removes the books saved there.

### How this browser saves your books

The browser stores finished books as a JSON array under `reading-dashboard.stack.v1` in `localStorage`. The `.reading` key holds the bookmarks. The `.milestone` key holds the tallest comparison you have earned. GitHub Pages uses `reading-dashboard.preview.pr5.v1` with the same suffixes.

When you open an older library, the app adds a random UUID in the `id` field of each [copy](GLOSSARY.md) that lacks one. It checks each list before saving it in place. A Goodreads update keeps the matched copy's ID. The ISBN and Goodreads ID still identify the edition.

If a list fails validation, the browser blocks a write or another tab changes the list, the app warns you and leaves the stored list in place. Close the other tab and reload to see the last saved version. Keep your site data if the warning persists.

## Install on a phone

Open [Reading Stack](https://reading-stack.runtenick2.workers.dev/) on your phone.

- On iPhone, open Safari's Share menu and choose "Add to Home Screen". Turn on "Open as Web App" if Safari offers it, then tap "Add".
- On Android, open Chrome's menu and choose "Add to Home screen", then "Install". Some versions show "Install app" in the menu.

Tap the blue stack icon to open Reading Stack in its own window. Each icon opens the site you installed. If you install both, name the GitHub Pages copy "Reading Stack Dev" so you can tell them apart.

On iPhone, the Home Screen app keeps its own books and bookmarks separate from Safari. On Android, an app installed through Chrome normally shares them with Chrome for the same site and profile. If the icon opens the sample instead of your books, return to the original browser and address. Keep that browser's site data and any installation that holds your stack.

## Read offline

Open Reading Stack while connected. If you use the Home Screen icon, open it from there. In "Stack settings", wait for "Ready to use offline". The browser saves the app, fonts and artwork for that site.

You can now reopen the app offline, search your stack, add books by hand, update bookmarks and finish books. Only an edition search in Open Library needs a connection. Choose "Enter manually" to skip it.

### If the app looks out of date

Open the app online and give it time to download the update. Close every Reading Stack tab and window for that site, then reopen it. If a download stops halfway, the previous version still works. Try again on a steady connection.

If the old version persists, [refresh the cached files](docs/cloudflare.md#refresh-the-cached-files). Keep your site data and Home Screen app. Clearing site data or removing the app can erase your books.

## Save your place

Choose "Currently reading" in the header or in the phone menu. Choose "Add book" and enter the title. Select "%" to enter the percentage on your e-reader or audiobook player. You can leave the total pages blank. For "Page", enter the total pages and your current page. Choose "Start reading" to save your first bookmark.

Tap or drag anywhere on the bar or ruler, or type your progress. Choose "Save" to keep your place in this browser. Tap another spine under "Also reading" to switch books. Each book remembers its own unit.

The book you last updated floats above the stack. Its thickness reflects its page count. The color rises as you read, and the dots show how much is left. Tap the book to update your place.

At 100% or the last page, "Save" changes to "Finish". If you still see the sample, clear "Keep the sample books in my stack" to start with this book alone. Tap "Finish" to move the book into the stack and count it toward your totals. The app records today as the finish date. You can change the date in the book's details. If you skipped the page count, the stack uses an estimate of 300 pages until you enter one.

## Browse the stack

- Drag the books or scroll over them. On desktop, use the arrow buttons or press the up and down arrow keys. Press `Home` for the bottom book or `End` for the top.
- Reading Stack orders dated books by finish date, with newer books above older ones. It uses the start date when that is the only date. Books with the same date keep their relative order.
- Choose "Full stack" in the phone menu or desktop footer to see the whole pile. Tap a spine to return to Focus. On a wide screen you can also pick a bar in the pages chart.
- To search your finished books by title or series, choose "Find a book" in the phone menu. On desktop, choose the magnifying glass or press `/`. Tap a series name to see its books and total pages.

## Compare heights

Choose "Full stack" to compare the pile with the tallest object you have unlocked. The 22-book sample stands just above a 60 cm penguin. The 10 cm coffee mug is available right away. At 15 cm you unlock a rubber duck. The question mark shows how much taller your stack needs to grow for the next object.

Use the arrows beside the object name to revisit earlier comparisons. Choose "Hide" to see the books alone. Even if you delete a book or correct a page count, you keep the objects you earned in this browser. The first visit's sample earns no rewards until you save it.

## Move an undated book

When you use Add book without dates, the book starts on top. Tap an undated book. Drag the handle to the right of its blue spine up or down. Release to save. To cancel, slide sideways until you see "Release to cancel" or press Escape.

For a long move, tap the handle or choose "Move in stack" in the book details. Enter a position, check the neighboring titles and choose "Move book". Position 1 is the bottom.

Adding either reading date by hand or through an import puts the book back in chronological order. Clear both dates to move it again.

## Delete a book

Choose the trash icon beside the selected book. Check the title before you confirm. You have six seconds to choose "Undo" and restore the book to its original position. Changing the stack again or reloading the page ends that option.

## Add and edit books

To look up an edition in Open Library, choose "Add book", then "Find a book". Search by title, add an author to narrow the results or enter an ISBN. Editions with page counts appear first. Editions without counts follow in the original search order. Choose one to fill in the form. You can change any detail before you choose "Add to stack".

When you choose "Search", Reading Stack sends your query to [Open Library](https://openlibrary.org/) and requests details for the matching editions. Your saved stack stays in your browser.

You can also type a title directly into "Add book". If the search fails or you cannot find your edition, choose "Enter manually" to return to the form. Enter a title and a whole number between 1 and 10,000 pages. If the edition has no page count, enter your own estimate. Each page adds 0.06 mm to the [stack height](GLOSSARY.md).

When adding or editing a book, tap "Series" to see existing names. Type to filter the list or create a series. Choose a name to suggest the next whole book number. You can replace it with a number like 1.5 or leave it blank. A book with a saved number keeps it until you change it or remove the series.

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

After you save a date, choose "History" in the header or the phone menu. Pick a year and switch between "Started" and "Finished" to compare monthly counts.

The timeline shows when your books overlapped. A single date marks one day. With both dates, the book shows its [reading span](GLOSSARY.md). Choose a title to focus on its spine.

## Reset your stack

On a phone, open "Menu" and choose "Stack settings". On desktop, open the arrow beside the stack name. Choose "Reset stack". Once you confirm, the app clears your finished books and unlocked comparisons. Books in Currently reading stay saved. You cannot undo a reset.

If the app cannot read your saved stack, it leaves the data alone and shows a warning.

## Run it

With Node.js 24, run `npm start` and open [localhost:3000](http://localhost:3000). You do not need to install packages.

Run `npm run check` to check JavaScript syntax, build the static files in `dist/` and run the tests. GitHub Actions also runs `npm run check:db`. This second check requires Docker. It builds an empty PostgreSQL 17 database, applies the migrations and tests [private reading sync](docs/reading-sync.md) with disposable users. To build the static site alone, run `npm run build`. To test offline startup, serve `dist/` on localhost or over HTTPS. The source server at `npm start` skips offline setup.

GitHub Actions also runs `npm ci` and `npm run check:accounts`. This check opens the isolated build in Chrome or Chromium with simulated Google and Supabase responses. Set `CHROME_PATH` if the browser is outside the standard Linux paths. It checks sign-in, an interrupted transfer, opening the library on a second device, [syncing offline edits](docs/google-login.md#check-offline-edits) and [resolving conflicts](docs/google-login.md#review-conflicting-changes). The check uses disposable books and needs no credentials.

See [Deployment](docs/cloudflare.md) for site settings, revision checks and rollback. See [Google sign-in](docs/google-login.md) for the isolated test and provider settings.

For changes to the dashboard, start with the [implementation handoff](docs/handoff.md) and [interaction checks](docs/mvp-0.md).

The app includes [Inter](web/inter-license.txt) and [IBM Plex Mono](web/plex-license.txt) under the SIL Open Font License.
