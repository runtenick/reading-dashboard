import { currentPage, deleteBook, bookInProgress, readBookmarks, saveBookmarks } from './stack.mjs?v=0d1870a9a758e316';

export function setupReading(editor) {
  const $ = id => document.getElementById(id);
  const format = new Intl.NumberFormat('en').format;
  const list = $('reading-list');
  const field = $('current-page');
  const slider = $('page-slider');
  const error = $('progress-error');
  let books = [], index = 0;

  $('open-reading').onclick = () => {
    $('reading').showModal();
    try {
      books = readBookmarks(window.localStorage);
    } catch {
      $('reading-desk').hidden = true;
      $('reading-warning').hidden = false;
      $('reading-warning').textContent = 'Could not read your bookmarks. Check browser storage and try again.';
      return;
    }
    $('reading-warning').hidden = true;
    $('reading-desk').hidden = false;
    render(Math.min(index, books.length - 1));
  };

  function save(next) {
    try {
      saveBookmarks(window.localStorage, next, books);
    } catch {
      throw new Error('Could not save. Check browser storage or reopen Currently reading to see changes from another tab.');
    }
    books = next;
  }

  function edit(book) {
    function saveBook(input) {
      const updated = bookInProgress(books, { ...book, ...input });
      save(book ? books.with(index, updated) : [...books, updated]);
      render(book ? index : books.length - 1);
    }
    editor({ book, reading: { books, save: saveBook } });
  }

  $('add-reading').onclick = $('first-reading').onclick = () => edit();
  $('edit-reading').onclick = () => edit(books[index]);
  $('remove-reading').onclick = () => {
    $('delete-note').textContent = 'Remove "' + books[index].title + '" and its saved page from Currently reading?';
    $('confirm-delete').onclick = () => {
      $('delete-dialog').close();
      try {
        save(deleteBook(books, index));
        render(Math.min(index, books.length - 1));
      } catch (e) {
        showError(e.message);
      }
    };
    $('delete-dialog').showModal();
  };

  function pageLabel(book) {
    return format(book.currentPage) + ' / ' + format(book.pages);
  }

  function render(selected) {
    const empty = !books.length;
    $('shelf').hidden = $('progress-form').hidden = $('reading-info').hidden = empty;
    $('reading-empty').hidden = !empty;
    list.replaceChildren(...books.map((book, i) => {
      const button = document.createElement('button');
      const title = document.createElement('span');
      title.textContent = book.title;
      const pages = document.createElement('small');
      pages.textContent = pageLabel(book);
      button.append(title, pages);
      button.onclick = () => select(i);
      return button;
    }));
    if (empty) return illustrate(.64);
    select(selected);
  }

  function select(i) {
    index = i;
    const book = books[i];
    for (const button of list.children) button.setAttribute('aria-pressed', String(button === list.children[i]));
    list.children[i].scrollIntoView?.({ block: 'nearest' });
    $('reading-title').textContent = book.title;
    const series = book.series && book.series + (book.volume ? ' #' + book.volume : '');
    $('reading-author').textContent = [book.author, series].filter(Boolean).join(' · ');
    $('page-of').textContent = 'of ' + format(book.pages);
    slider.max = book.pages;
    field.value = String(book.currentPage);
    preview();
  }

  function illustrate(fraction) {
    const x = 70 + 260 * fraction;
    const y = 75 - 5 * Math.sin(Math.PI * fraction);
    $('boat').setAttribute('transform', 'translate(' + (fraction * 108 - 78) + ' 0)');
    $('sun').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }

  function showError(text) {
    error.hidden = false;
    error.textContent = text;
  }

  function preview() {
    const { pages } = books[index];
    const page = currentPage(field.value, pages);
    $('saved-page').textContent = '';
    $('save-page').textContent = 'Save page';
    if (page === null) {
      field.setAttribute('aria-invalid', 'true');
      showError('Enter a whole page number from 0 to ' + format(pages) + '.');
      return null;
    }
    field.removeAttribute('aria-invalid');
    error.hidden = true;
    slider.value = page;
    const fraction = page / pages;
    $('ruler').style.setProperty('--progress', fraction * 100 + '%');
    $('percent').textContent = Math.floor(page * 100 / pages) + '%';
    const left = pages - page;
    $('remaining').textContent = format(left) + (left === 1 ? ' page left' : ' pages left');
    illustrate(fraction);
    return page;
  }

  slider.oninput = () => {
    field.value = slider.value;
    preview();
  };
  field.oninput = preview;
  field.onfocus = () => field.select();
  $('progress-form').onsubmit = event => {
    event.preventDefault();
    const page = preview();
    if (page === null) return field.focus();
    try {
      save(books.with(index, { ...books[index], currentPage: page }));
    } catch (e) {
      return showError(e.message);
    }
    field.value = String(page);
    list.children[index].lastElementChild.textContent = pageLabel(books[index]);
    $('save-page').textContent = 'Saved';
    $('saved-page').textContent = 'Page ' + format(page) + ' saved';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('glimmer').animate([
        { opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0, translate: '0 -14px' }
      ], 650);
      $('ribbon').animate([{ translate: '0 -14px' }, { translate: '0 4px', offset: .6 }, { translate: '0 0' }], 420);
    }
  };
}
