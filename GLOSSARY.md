# Glossary

The **sample stack** contains the 22 finished books you see on your first visit. Browsing the sample leaves it unsaved. A [reset](README.md#reset-your-stack) saves an empty stack, so the sample stays gone after a reload.

A **copy** is one entry in your library. Two copies of the same edition can have different bookmarks and designs. Each keeps its own ID when you edit it, move it, undo a deletion or finish reading it.

A **bookmark** is the page or percentage you save for a book in Currently reading. Zero means you haven't started. Saving the last page or 100% moves the book into the finished stack. Only books in the finished stack count toward totals, charts and milestones.

**Stack height** is the sum of the books' estimated paperback thicknesses. We use 0.06 mm per page. Books added directly to the stack require a page count. A book finished by percentage without a page count uses the same estimate as older books with missing counts. Each counts as 300 pages, or 1.8 cm, until you enter a count. See [the calculation](web/stack.mjs) and [the tests](test/stack.test.mjs).

The **selected book** is the one with the blue spine. The line connects it to its details. Changing views keeps the same book selected.

**Focus** keeps individual spines readable as you move through the stack. The drawing gives thin spines extra room. The measurements always use page counts.

**Full stack** fits every book on screen and keeps the selected book highlighted.

A **milestone** is the stack height that unlocks an object in Full stack. The coffee mug is always available. The browser remembers the tallest object a saved stack has earned until you reset the stack. The books and the object share a baseline and a height scale.

**Share of pages** is the selected book's page count divided by the total for the whole stack, including estimates.

**Average length** is the total page count divided by the number of books, including estimates. The dashboard rounds the difference between the selected book and the average to the nearest page.

A **series** groups books that share a series name. Capitalization and extra spaces do not affect the match. The optional book number belongs to the book. Selecting the tag shows the matching books and their total pages. It keeps each book in its original place in the stack.

An **undated book** has neither a start date nor a finish date. You can move it anywhere in the stack without changing the order of dated books.

A **reading span** counts calendar days, including the start and finish dates. A book you start and finish on the same day spans one day. The count includes any breaks. If you enter only one date, the timeline marks it without estimating a span. The timeline shows only the portion in the selected year. The day count covers the whole book.
