# Reading Stack

Reading Stack shows your finished books as a stack of paperbacks. Scroll through the stack to see how each book compares with the average length in your stack. The blue spine points to its page count, estimated thickness and share of your total pages.

![Reading Stack with 22 books, 11,346 pages and Morning Star selected.](docs/references/desktop.png)

[See the approved design and phone layouts](docs/visual-direction.md) · [Watch the motion demo](docs/references/motion.mp4)

## Start a stack

On your first visit, you can explore a sample of 22 books without saving it. Choose "Add book" and clear "Keep the sample books in my stack" to start with your own book. Quick Add and edits save the displayed stack in this browser.

## Browse the stack

- Drag the books, scroll over them or use the up and down arrows. The newest book sits on top.
- Choose "Full stack" to see the whole pile. Tap a spine to return to Focus. On a wide screen you can also pick a bar in the pages chart.
- Choose the magnifying glass or press `/` to search by title or series. Tap a series name to see its books and total pages.

## Add and edit books

Choose "Add book" and enter the title of a finished book. The page count and series are optional. A blank page count adds an estimated 300 pages. Each page adds 0.06 mm to the [stack height](GLOSSARY.md).

Use the pencil to correct a title, page count or series. The book keeps its place. The app preserves any saved pixel designs even though the blueprint draws new spines.

## Try a scenario

Open the arrow beside the stack name. Choose a scenario with 1, 4, 10, 22 or 100 books and confirm "Load scenario". This replaces the current stack. "Reset stack" clears it after confirmation. Neither action can be undone.

Quick Add adds a mock book. On a phone, tap the lightning bolt. Change "Pages per new mock book" in stack settings to use any whole number between 1 and 10,000 for the rest of the visit. It starts at 300 and leaves scenario page counts alone.

If the app cannot read your saved stack, it leaves the data alone and shows a warning.

## Run it

With Node.js 24, run `npm start` and open [localhost:3000](http://localhost:3000). You do not need to install packages.

Run `npm run check` to check JavaScript syntax, build the static files in `dist/` and run the tests. GitHub Actions runs the same command.

For changes to the dashboard, start with the [implementation handoff](docs/handoff.md) and [interaction checks](docs/mvp-0.md).

The app includes [Inter](web/inter-license.txt) and [IBM Plex Mono](web/plex-license.txt) under the SIL Open Font License.
