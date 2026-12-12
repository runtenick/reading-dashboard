# Glossary

**Stack height** is the sum of the books' estimated paperback thicknesses. We use 0.06 mm per page. A book without a page count uses 300 pages, or 1.8 cm. See [the calculation](web/stack.mjs) and [the tests](test/stack.test.mjs).

**Focus** keeps individual spines readable as you move through the stack. The drawing gives thin spines extra room. The measurements always use page counts.

**Full stack** fits every book on screen and keeps the selected book highlighted.

**Share of pages** is the selected book's page count divided by the total for the whole stack, including estimates.
