import { DEFAULT_PAGES, deleteBook, bookInProgress, readBookmarks, saveBookmarks, pageCount, progressValue, progressPercent } from './stack.mjs?v=c16f53451df54e49';
import { glyphs } from './book.mjs?v=c16f53451df54e49';

// A conversion must never turn an unfinished bookmark into a finish.
function pageAtPercent(percent, pages) {
  return percent === 100 ? pages : Math.min(pages - 1, Math.round(percent * pages / 100));
}

// Both forms switch units without rounding the original value on a round trip.
export function progressInput(prefix, field, book = {}, onMode) {
  const $ = id => document.getElementById(id);
  const page = $(prefix + 'page-mode'), percent = $(prefix + 'percent-mode');
  let byPercent = book.percent !== undefined;
  let original;
  field.onfocus = () => field.select();
  field.value = String(book.percent ?? book.currentPage ?? 0);

  function display() {
    page.setAttribute('aria-pressed', String(!byPercent));
    percent.setAttribute('aria-pressed', String(byPercent));
    field.inputMode = byPercent ? 'decimal' : 'numeric';
    field.setAttribute('aria-label', byPercent ? 'Percentage read' : 'Current page');
    onMode(byPercent);
  }

  function change(next) {
    if (byPercent === next) return;
    const pages = prefix ? pageCount($('pages').value) : book.pages;
    const raw = field.value;
    if (original && original.converted === raw && original.pages === pages) {
      field.value = original.raw;
      original = null;
    } else {
      try {
        const value = progressValue(raw, pages, byPercent);
        if (!pages) field.value = Number(raw) === 0 ? '0' : '';
        else if (next) field.value = String(progressPercent({ ...value, pages }));
        else field.value = String(pageAtPercent(value.percent, pages));
      } catch {
        field.value = '';
      }
      original = { pages, raw, converted: field.value };
    }
    byPercent = next;
    display();
  }
  page.onclick = () => change(false);
  percent.onclick = () => change(true);
  display();
  return () => byPercent ? { percent: field.value } : { currentPage: field.value };
}

// Keep the same ink and spine ornament on the shelf, meter and stack.
const inks = ['#1d58f6', '#5842cf', '#037f88', '#2462bd', '#8044b8', '#107893'];
function binding(element, { mark }) {
  element.style.setProperty('--ink-blue', inks[mark % inks.length]);
  const path = glyphs[mark % glyphs.length];
  const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -11 22 22"><path d="' + path +
    '" stroke="black" stroke-width="1.5" stroke-linejoin="round" fill="none"/></svg>';
  element.style.setProperty('--ornament', 'url("data:image/svg+xml,' + encodeURIComponent(icon) + '")');
}

function label(book) {
  const percent = progressPercent(book);
  if (book.percent !== undefined) return percent + '%';
  if (percent > 0 && percent < 1) return '<1%';
  if (percent > 99 && percent < 100) return '>99%';
  return Math.round(percent) + '%';
}

export function setupReading(editor, dashboard) {
  const $ = id => document.getElementById(id);
  const format = new Intl.NumberFormat('en').format;
  const list = $('reading-list');
  const field = $('current-page');
  const slider = $('page-slider');
  const ruler = $('ruler');
  const floating = $('floating-book');
  const fill = document.createElement('span');
  fill.className = 'read-pages';
  fill.setAttribute('aria-hidden', 'true');
  // Keep the side-to-side treatment available for phone comparison.
  floating.classList.toggle('horizontal', new URLSearchParams(location.search).get('fill') === 'horizontal');
  const error = $('progress-error');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let books = [], savedBooks, index = 0, byPercent, changed = false, previous;

  function activeIndex() {
    const active = books.findIndex(book => book.active);
    return active < 0 ? books.length - 1 : active;
  }

  function updateStack() {
    const book = books[activeIndex()];
    floating.hidden = !book;
    $('open-reading').classList.toggle('has-book', Boolean(book));
    if (book) {
      floating.value = String(book.pages ?? DEFAULT_PAGES);
      spine(floating, book);
      floating.append(fill);
      floating.setAttribute('aria-label', 'Update ' + book.title + ', ' + label(book) + ' read');
    }
    dashboard.refresh();
  }

  function load() {
    try {
      savedBooks = readBookmarks(dashboard.library());
      // Earlier bookmarks only stored the page. Assign their marks in shelf order.
      books = savedBooks.map((book, i) => ({ mark: i, ...book }));
    } catch {
      books = [];
      $('reading-desk').hidden = $('add-reading').hidden = true;
      $('reading-warning').hidden = false;
      $('reading-warning').textContent = 'Could not read your bookmarks. Check browser storage and try again.';
      updateStack();
      return false;
    }
    $('reading-warning').hidden = true;
    $('reading-desk').hidden = false;
    updateStack();
    return true;
  }
  load();
  floating.onclick = $('open-reading').onclick = () => {
    $('reading').showModal();
    if (load()) {
      previous = books[activeIndex()];
      render(activeIndex());
    }
  };

  $('reading').onclose = () => {
    if (changed && !floating.hidden && !reduced.matches) {
      const book = books[activeIndex()];
      const from = previous?.id === book.id ? progressPercent(previous) : 0;
      floating.animate([{ '--progress': from + '%' }, { '--progress': progressPercent(book) + '%' }],
        { duration: 580, easing: 'ease-out' });
      floating.animate([{ translate: '0 -16px', opacity: .2 }, { translate: '0 3px', offset: .62 },
        { translate: '0 0', opacity: 1 }], 420);
    }
    changed = false;
  };

  function save(next, active, finished, keepSample) {
    let marked = next.map((book, i) => {
      const entry = { ...book };
      delete entry.active;
      if (i === active && next.length > 1) entry.active = true;
      return entry;
    });
    try {
      if (finished) dashboard.finish(finished, marked, savedBooks, keepSample);
      else marked = saveBookmarks(dashboard.library(), marked, savedBooks);
    } catch (error) {
      if (error instanceof RangeError) throw error;
      throw new Error('Could not save. Check browser storage or reload to see changes from another tab.');
    }
    savedBooks = books = marked;
    changed = !finished;
    if (finished) $('reading').close();
    updateStack();
  }

  function finish(book, position, keepSample) {
    const next = position === books.length ? books : deleteBook(books, position);
    save(next, next.indexOf(books[activeIndex()]), book, keepSample);
  }

  function edit(book, section) {
    function saveBook(input, keepSample) {
      const { percent, currentPage, ...details } = book ?? {};
      const updated = bookInProgress(books, { ...details, ...input });
      const selected = book ? index : books.length;
      if (progressPercent(updated) === 100) return finish(updated, selected, keepSample);
      let mark = book?.mark ?? 0;
      while (!book && books.some(item => item.mark === mark)) mark++;
      updated.mark = mark;
      save(book ? books.with(index, updated) : [...books, updated], selected);
      render(selected);
      if (!book) celebrate(0, true);
    }
    editor({ book, section, reading: { books, save: saveBook } });
  }

  $('add-reading').onclick = $('first-reading').onclick = () => edit();
  $('edit-reading').onclick = () => edit(books[index]);
  $('add-count').onclick = () => edit(books[index], 'pages');
  $('remove-reading').onclick = () => {
    $('delete-note').textContent = 'Remove "' + books[index].title + '" and its progress from Currently reading?';
    $('confirm-delete').onclick = () => {
      $('delete-dialog').close();
      try {
        const next = deleteBook(books, index);
        const active = next.indexOf(books[activeIndex()]);
        const selected = active < 0 ? Math.min(index, next.length - 1) : active;
        save(next, selected);
        render(selected);
      } catch (e) {
        showError(e.message);
      }
    };
    $('delete-dialog').showModal();
  };

  function spine(button, book) {
    binding(button, book);
    const title = document.createElement('span');
    title.textContent = book.title;
    const percent = document.createElement('small');
    percent.textContent = label(book);
    button.style.setProperty('--progress', progressPercent(book) + '%');
    button.replaceChildren(title, percent);
  }

  function render(selected) {
    const empty = !books.length;
    $('shelf').hidden = books.length < 2;
    $('add-reading').hidden = $('progress-form').hidden = $('reading-info').hidden = empty;
    $('reading-empty').hidden = !empty;
    list.replaceChildren(...books.map((book, i) => {
      const button = document.createElement('button');
      button.className = 'binding';
      spine(button, book);
      button.onclick = () => {
        select(i);
        $('reading-heading').focus();
      };
      return button;
    }));
    if (!empty) select(selected);
  }

  function select(i) {
    index = i;
    const book = books[i];
    for (const button of list.children) button.hidden = button === list.children[i];
    $('reading-title').textContent = book.title;
    const series = book.series && book.series + (book.volume ? ' #' + book.volume : '');
    $('reading-author').textContent = [book.author, series].filter(Boolean).join(' · ');
    binding($('spread'), book);
    $('page-mode').disabled = !book.pages;
    $('add-count').hidden = Boolean(book.pages);
    $('keep-finished').checked = true;
    setupInput(book);
    if (!reduced.matches) {
      $('ruler').animate([{ translate: '16px 0', opacity: .35 }, { translate: '0 0', opacity: 1 }], 230);
    }
  }

  function setupInput(book) {
    progressInput('', field, book, percent => {
      byPercent = percent;
      $('page-of').textContent = percent ? '%' : '/ ' + format(book.pages);
      slider.max = percent ? 100 : book.pages;
      slider.step = percent ? 'any' : '1';
      preview();
    });
  }

  function showError(text) {
    error.hidden = false;
    error.textContent = text;
  }

  function preview() {
    const book = books[index];
    if (!reduced.matches) {
      for (const motion of $('ruler').getAnimations({ subtree: true })) motion.cancel();
    }
    $('saved-page').textContent = '';
    $('save-page').textContent = 'Save';
    $('finish-include').hidden = true;
    let value;
    try {
      value = progressValue(field.value, book.pages, byPercent);
    } catch (e) {
      field.setAttribute('aria-invalid', 'true');
      showError(e.message);
      return;
    }
    field.removeAttribute('aria-invalid');
    error.hidden = true;
    slider.value = value.percent ?? value.currentPage;
    const draft = { pages: book.pages, ...value };
    const percent = progressPercent(draft);
    if (percent === 100) {
      $('save-page').textContent = 'Finish';
      $('saved-page').textContent = 'Finish today';
      $('finish-include').hidden = !dashboard.isSample();
    }
    slider.setAttribute('aria-valuetext', byPercent ? label(draft) : 'Page ' + value.currentPage + ' of ' + book.pages);
    const saved = progressPercent(book);
    ruler.style.setProperty('--progress', percent + '%');
    ruler.style.setProperty('--saved', (percent === 100 ? 100 : Math.min(percent, saved)) + '%');
    for (const id of ['bar-track', 'bar-fill']) $(id).textContent = label(draft);
    const left = byPercent ? Number((100 - percent).toFixed(2)) : book.pages - value.currentPage;
    $('remaining').textContent = byPercent ? left + '% left' : format(left) + (left === 1 ? ' page left' : ' pages left');
    if (!book.pages && percent === 100) $('remaining').textContent = '≈ ' + DEFAULT_PAGES + ' pages';
    return value;
  }

  function celebrate(from, adding) {
    if (reduced.matches) return;
    const delay = adding ? 230 : 0;
    if (adding) $('ruler').animate([
      { transform: 'translateY(-42px) rotate(-3deg)', opacity: 0 },
      { transform: 'translateY(3px)', opacity: 1, offset: .6 },
      { transform: 'translateY(-4px)', offset: .77 },
      { transform: 'none' }
    ], 480);
    const to = progressPercent(books[index]);
    const fill = { duration: 580, delay, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' };
    $('bar-fill').animate([from, to].map(p => ({ clipPath: 'inset(0 ' + (100 - p) + '% 0 0)' })), fill);
    $('pin').animate([from, to].map(p => ({ left: p + '%' })), fill);
    $('pin').animate([{ scale: 1 }, { scale: 1.4 }, { scale: 1 }], { duration: 290, delay: delay + 340 });
    if (adding || to > from) $('glints').animate([
      { opacity: 0, transform: 'translateY(16px) scale(.3)' },
      { opacity: 1, transform: 'scale(1)', offset: .36 },
      { opacity: 0, transform: 'translateY(-8px) scale(.7)' }
    ], { duration: 460, delay: delay + 340 });
    $('bar-gleam').animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(100%)' }],
      { duration: 680, delay: delay + 120 });
  }

  // Use the entire bar and ruler as one touch target. Native range inputs
  // on phones can otherwise require starting a drag on the thumb itself.
  function scrub(event) {
    const { left, width } = $('progress-book').getBoundingClientRect();
    const x = Math.max(0, Math.min(width, event.clientX - left));
    field.value = String(Math.round(slider.max * x / width));
    preview();
  }
  ruler.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    ruler.setPointerCapture(event.pointerId);
    slider.focus({ preventScroll: true });
    scrub(event);
  };
  ruler.onpointermove = ruler.onpointerup = event => {
    if (ruler.hasPointerCapture(event.pointerId)) scrub(event);
  };
  slider.oninput = () => {
    field.value = byPercent ? String(Math.round(slider.value)) : slider.value;
    preview();
  };
  field.oninput = preview;
  $('progress-form').onsubmit = event => {
    event.preventDefault();
    if (!$('reading').open) return;
    const value = preview();
    if (!value) return field.focus();
    const book = books[index];
    const { percent, currentPage, ...details } = book;
    try {
      const next = { ...details, ...value };
      if (progressPercent(next) === 100) return finish(next, index, $('keep-finished').checked);
      save(books.with(index, next), index);
    } catch (e) {
      return showError(e.message);
    }
    spine(list.children[index], books[index]);
    setupInput(books[index]);
    $('save-page').textContent = 'Saved';
    const before = byPercent ? progressPercent(book) : book.currentPage ?? pageAtPercent(book.percent, book.pages);
    const change = Number((Number(field.value) - before).toFixed(2));
    $('saved-page').textContent = change > 0 ? '+' + format(change) + (byPercent ? '%' : change === 1 ? ' page' : ' pages') : 'Progress saved';
    celebrate(progressPercent(book), false);
  };

  return {
    editing() {
      const book = books[index];
      return $('reading').open && book && (byPercent !== (book.percent !== undefined) ||
        field.value !== String(book.percent ?? book.currentPage));
    },
    refresh() {
      const id = books[index]?.id;
      if (load() && $('reading').open) {
        const selected = books.findIndex(book => book.id === id);
        render(selected < 0 ? activeIndex() : selected);
      }
    }
  };
}
