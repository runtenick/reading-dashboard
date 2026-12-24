import {
  milestones, milestoneIndex, recordMilestone, readingDays, readingYear, finishBook, appendBook, readStack, resetStack, saveStack, stackHeightMm, bookHeightMm,
  canMove, moveBook, seriesIndex, seriesKey, seriesParts, pageCount, progressValue, deleteBook, editBook, withBookIds, sampleStack, stackStats, bookStats, DEFAULT_PAGES
} from './stack.mjs?v=c8598d9d7161009a';
import { previewGoodreads } from './goodreads.mjs?v=c8598d9d7161009a';
import { findEditions, normalizeIsbn } from './catalog.mjs?v=c8598d9d7161009a';
import { setupReading, progressInput } from './reading.mjs?v=c8598d9d7161009a';
import { createScene } from './scene.mjs?v=c8598d9d7161009a';
import { account } from './account.mjs?v=c8598d9d7161009a';

const library = () => account?.storage ?? window.localStorage;
const $ = id => document.getElementById(id);
const art = $('art');
const dialog = $('add-dialog');
const format = new Intl.NumberFormat('en').format;
const showStack = createScene(art, $('number'), select, $('grip'), commitMove, $('moving'), $('floating-book'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let books = [], savedBooks = [], stats, index, full;
let canSave = true, sample = false;

try {
  const saved = readStack(library(), null);
  sample = !account?.reader && saved === null;
  savedBooks = saved;
  books = saved ?? (sample ? withBookIds(sampleStack('reading-list')) : []);
} catch {
  canSave = false;
  warn('Could not read your stack. New books will stay on this page only.');
}

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function update(next, action, selected = -1) {
  if (canSave) {
    try {
      next = saveStack(library(), next, savedBooks, action);
      savedBooks = next;
      $('storage-warning').hidden = true;
    } catch {
      if (action === 'import') {
        $('import-status').textContent = 'Could not save. Check browser storage or reload to see changes from another tab.';
        return false;
      }
      warn('Could not save your changes. Check for changes in another tab or blocked storage.');
      return false;
    }
  }
  return applyStack(next, action, selected);
}

function applyStack(next, action, selected = -1) {
  if (action === 'add' || action === 'edit') {
    // All unchanged books keep their object identity when a finish date moves a spine.
    const previous = new Set(books);
    selected = next.findIndex(book => !previous.has(book));
  }
  if (sample) unlocked = 0;
  sample = false;
  books = next;
  render(action, selected);
  return true;
}

let unlocked = 0, selectedObject = 0, comparing = true;
let rewardTimer;
function updateObjects(cm, action) {
  const current = milestoneIndex(cm);
  const previous = unlocked;
  if (!sample && canSave && books === savedBooks) {
    try {
      unlocked = recordMilestone(library(), current);
    } catch {
      warn('Could not save your unlocked comparisons in this browser.');
    }
  }
  unlocked = Math.max(current, unlocked);
  if (action !== 'move') selectedObject = current;
  const next = milestones[unlocked + 1];
  $('next-unlock').hidden = !next;
  if (next) {
    const gap = next.cm - cm;
    $('next-unlock').textContent = '? · ' + (gap < .1 ? '<0.1' : format(Number(gap.toFixed(1)))) + ' cm to next unlock';
  }
  $('previous-object').disabled = $('next-object').disabled = !unlocked;
  clearTimeout(rewardTimer);
  const reward = $('reward');
  reward.hidden = true;
  if (action && unlocked > previous) {
    const count = unlocked - previous;
    reward.textContent = count === 1 ? milestones[unlocked].name + ' unlocked' : count + ' comparisons unlocked';
    reward.hidden = false;
    if (!reduced.matches) reward.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], 350);
    rewardTimer = setTimeout(() => { reward.hidden = true; }, 2800);
  }
}

function showComparison(adding = false) {
  const object = milestones[selectedObject];
  $('objects').hidden = !full || !books.length;
  $('object-picker').hidden = !comparing;
  $('toggle-object').textContent = comparing ? 'Hide' : 'Compare heights';
  if ($('object-name').textContent !== object.name) {
    $('object-name').textContent = object.name;
    $('object-height').textContent = format(object.cm) + ' cm';
  }
  showStack(books, index, full, adding, full && comparing ? object : null);
}

$('previous-object').onclick = () => {
  selectedObject = selectedObject ? selectedObject - 1 : unlocked;
  showComparison();
};
$('next-object').onclick = () => {
  selectedObject = (selectedObject + 1) % (unlocked + 1);
  showComparison();
};
$('toggle-object').onclick = () => {
  comparing = !comparing;
  showComparison();
};

function render(action, selected = -1) {
  dismissUndo();
  const adding = action === 'add';
  const keepView = ['edit', 'delete', 'undo', 'move', 'sync'].includes(action) || (action === 'import' && selected >= 0);
  const empty = !books.length;
  for (const id of ['details', 'totals', 'art', 'stack-view']) $(id).hidden = empty;
  $('empty').hidden = !empty;
  $('open-history').hidden = !books.some(book => book.startDate || book.endDate);
  $('find').disabled = $('open-reset').disabled = empty;
  $('stack-name').textContent = sample ? 'Sample stack' : 'My stack';
  $('privacy').textContent = account?.reader
    ? 'Signing out brings back your guest stack. This browser keeps a separate copy of your signed-in books.'
    : sample
      ? 'You are viewing a sample. Editing the sample saves it in your browser. Reset to start empty.'
      : 'Your stack stays in this browser. Each page adds an estimated 0.06 mm.';
  stats = stackStats(books);
  $('count').textContent = format(books.length);
  $('total-pages').textContent = format(stats.pages);
  const cm = stackHeightMm(books) / 10;
  $('height').textContent = format(cm);
  updateObjects(cm, action);
  $('reward').classList.toggle('above', adding && selected < (books.length - 1) / 2);
  $('height').parentElement.classList.toggle('compact', $('height').textContent.length > 6);
  $('estimate').hidden = !stats.estimates;
  $('estimate').textContent = 'Includes ' + stats.estimates + (stats.estimates === 1 ? ' estimate' : ' estimates') + ' at 300 pages';
  if (adding && !reduced.matches) {
    for (const id of ['count', 'total-pages', 'height']) {
      $(id).animate([{ opacity: .3, color: '#1d58f6' }, { opacity: 1, color: '#122240' }], 620);
    }
  }
  $('chart').replaceChildren(...books.map((book, i) => {
    const bar = document.createElement('button');
    const pages = book.pages ?? DEFAULT_PAGES;
    bar.title = book.title + ' · ' + format(pages) + ' pages';
    bar.setAttribute('aria-label', bar.title);
    bar.tabIndex = -1;
    bar.style.setProperty('--length', pages / stats.max * 100 + '%');
    bar.onclick = () => select(i);
    return bar;
  }));
  // Leave several recent spines above the focus on first load.
  const initial = Math.max(Math.floor(books.length / 2), books.length - 5);
  select(selected >= 0 ? selected : initial, keepView && full, adding);
}

function select(next, overview = false, adding = false) {
  const changed = index !== next;
  $('chart').children[index]?.removeAttribute('aria-current');
  index = next;
  full = Boolean(overview);
  const book = books[index];
  if (!book) {
    $('grip').hidden = true;
    return showComparison();
  }
  const { pages, share, difference, label } = bookStats(book, stats);
  $('chart').children[index].setAttribute('aria-current', 'true');
  $('focus').setAttribute('aria-pressed', String(!full));
  $('full').setAttribute('aria-pressed', String(full));
  $('newer').disabled = index === books.length - 1;
  $('older').disabled = index === 0;
  $('position').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(books.length).padStart(2, '0');
  $('number').textContent = 'Book ' + String(index + 1).padStart(2, '0');
  $('grip').hidden = $('move-book').hidden = books.length < 2 || !canMove(book);
  $('book-title').textContent = book.title;
  $('book-title').classList.toggle('long', book.title.length > 28);
  $('byline').textContent = [book.author, book.rating && 'My rating ' + book.rating + '/5'].filter(Boolean).join(' · ');
  $('series-name').textContent = book.series ? book.series + (book.volume ? ' #' + book.volume : '') : 'Add series';
  $('date-label').textContent = dateLabel(book);
  $('duration').textContent = durationLabel(book);
  $('length').textContent = (book.pages === null ? '≈ ' : '') + format(pages);
  $('thickness').textContent = format(bookHeightMm(book));
  $('share').textContent = share < .1 ? '<0.1%' : format(Number(share.toFixed(1))) + '%';
  $('fill').style.width = pages / stats.max * 100 + '%';
  $('marker').style.left = stats.average / stats.max * 100 + '%';
  $('average').textContent = 'Avg. ' + format(Math.round(stats.average)) + ' pages';
  $('insight').textContent = label;
  $('difference').textContent = difference ? (difference > 0 ? '+' : '') + format(difference)
    + (Math.abs(difference) === 1 ? ' page' : ' pages') : '';
  art.setAttribute('aria-valuemin', '1');
  art.setAttribute('aria-valuemax', books.length);
  art.setAttribute('aria-valuenow', index + 1);
  art.setAttribute('aria-valuetext', book.title + ', ' + pages + ' pages');
  if (changed && !reduced.matches) {
    for (const id of ['identity', 'length', 'share', 'thickness']) {
      $(id).animate([{ opacity: .35, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 230);
    }
  }
  showComparison(adding);
}

$('newer').onclick = () => select(index + 1, full);
$('older').onclick = () => select(index - 1, full);
$('focus').onclick = () => select(index);
$('full').onclick = () => select(index, true);

document.onkeydown = event => {
  if (document.querySelector('dialog[open]') || !books.length || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === '/') {
    event.preventDefault();
    find();
    $('query').focus();
    return;
  }
  const keys = { ArrowUp: index + 1, ArrowDown: index - 1, Home: 0, End: books.length - 1 };
  if (Object.hasOwn(keys, event.key)) {
    event.preventDefault();
    select(Math.min(books.length - 1, Math.max(0, keys[event.key])), full);
  }
};

function pageField(input, note, error) {
  function reset() {
    input.removeAttribute('aria-invalid');
    error.hidden = true;
    note.hidden = false;
  }

  function validate() {
    const pages = pageCount(input.value);
    if (pages) {
      reset();
    } else {
      input.setAttribute('aria-invalid', 'true');
      note.hidden = true;
      error.hidden = false;
      error.textContent = input.value.trim()
        ? 'Enter a whole number from 1 to 10,000.'
        : 'Enter a page count to save this book.';
    }
    return pages;
  }

  function submit() {
    const pages = validate();
    if (!pages) {
      input.focus();
      input.scrollIntoView?.({ block: 'center' });
    }
    return pages;
  }

  input.oninvalid = event => {
    event.preventDefault();
    submit();
  };
  input.oninput = () => {
    if (!error.hidden) validate();
  };
  return { reset, submit };
}

const bookPages = pageField($('pages'), $('page-note'), $('page-error'));
for (const button of document.querySelectorAll('.close')) {
  button.onclick = () => button.closest('dialog').close();
}
// Share the controls and their live selection, history and bookmark state.
const phone = matchMedia('(max-width: 820px)');
const phoneMenu = $('phone-menu');
function placeControls() {
  if (phone.matches) {
    $('menu-items').append($('stack-view'), $('open-add'), $('open-reading'), $('find'), $('open-history'), $('menu'));
  } else {
    phoneMenu.close();
    $('desktop-header').append($('menu'), $('actions'));
    $('actions').append($('open-reading'), $('open-history'), $('find'), $('open-add'));
    $('step').before($('stack-view'));
  }
}
placeControls();
phone.onchange = placeControls;
$('open-menu').onclick = () => phoneMenu.showModal();
// Return focus to the trigger before the chosen action opens another dialog.
$('menu-items').addEventListener('click', event => {
  if (event.target.closest('button')) phoneMenu.close();
}, true);
$('menu').onclick = () => $('settings').showModal();
$('open-reset').onclick = () => {
  $('settings').close();
  $('reset-heading').textContent = 'Reset stack?';
  $('confirm-reset').textContent = 'Reset stack';
  $('reset-note').textContent = canSave
    ? 'This removes finished books and unlocked comparisons. Books in Currently reading stay saved. You cannot undo this.'
    : 'This clears the books added on this page. Your unreadable saved stack will stay untouched.';
  $('reset-dialog').showModal();
};
$('cancel-reset').onclick = () => $('reset-dialog').close();
$('confirm-reset').onclick = () => {
  $('reset-dialog').close();
  if (canSave) {
    try {
      resetStack(library(), savedBooks);
      savedBooks = [];
      $('storage-warning').hidden = true;
    } catch {
      warn('Could not reset the saved stack. Check for changes in another tab or blocked browser storage.');
      return;
    }
  }
  books = [];
  unlocked = 0;
  sample = false;
  render();
  $(phone.matches ? 'open-menu' : 'open-add').focus();
};

$('first').onclick = $('open-add').onclick = () => editor();
$('edit').onclick = () => editor({ book: books[index] });

function commitMove(from, to) {
  return update(moveBook(books, from, to), 'move', to);
}

$('move-book').onclick = $('grip').onclick = () => {
  const rest = books.toSpliced(index, 1);
  const position = $('destination');
  $('move-title').textContent = books[index].title;
  $('destination-label').textContent = 'Position from 1 (bottom) to ' + books.length + ' (top)';
  position.max = books.length;
  position.value = index + 1;
  position.oninput = () => {
    const to = Number(position.value) - 1;
    const valid = Number.isInteger(to) && to >= 0 && to < books.length;
    $('save-move').disabled = !valid || to === index;
    let hint = '';
    if (valid) {
      if (to === 0) hint = 'At the bottom, below ' + rest[0].title;
      else if (to === rest.length) hint = 'At the top, above ' + rest.at(-1).title;
      else hint = 'Above ' + rest[to - 1].title + ' and below ' + rest[to].title;
    }
    $('neighbors').textContent = hint;
  };
  position.oninput();
  $('move-dialog').showModal();
};
$('cancel-move').onclick = () => $('move-dialog').close();
$('move-form').onsubmit = event => {
  event.preventDefault();
  if ($('save-move').disabled) return;
  $('move-dialog').close();
  commitMove(index, Number($('destination').value) - 1);
};

$('delete-book').onclick = () => {
  const book = books[index];
  $('confirm-delete').onclick = deleteSelected;
  $('delete-note').textContent = 'Remove "' + book.title + '" from your stack?'
    + (sample ? ' This saves the remaining sample books in this browser.' : '');
  $('delete-dialog').showModal();
};

let undoTimer;
function dismissUndo() {
  clearTimeout(undoTimer);
  $('deleted').hidden = true;
  $('undo-delete').onclick = null;
}

function deleteSelected() {
  $('delete-dialog').close();
  const original = books;
  const position = index;
  const remaining = deleteBook(books, position);
  if (!update(remaining, 'delete', Math.min(position, remaining.length - 1))) return;
  $('deleted').hidden = false;
  $('undo-delete').onclick = () => {
    if (update(original, 'undo', position)) art.focus();
  };
  undoTimer = setTimeout(dismissUndo, 6000);
  (books.length ? art : $('first')).focus();
}
$('series-tag').onclick = () => {
  if (books[index].series) find(books[index].series);
  else editor({ book: books[index], section: 'series' });
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});

function dateLabel({ startDate, endDate }) {
  if (startDate && endDate) return dateFormat.formatRange(new Date(startDate), new Date(endDate));
  if (startDate) return 'Started ' + dateFormat.format(new Date(startDate));
  if (endDate) return 'Finished ' + dateFormat.format(new Date(endDate));
  return 'Add dates';
}

function durationLabel(book) {
  const days = readingDays(book);
  return days ? format(days) + (days === 1 ? ' day' : ' days') : '';
}

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

$('reading-dates').onclick = () => editor({ book: books[index], section: books[index].startDate ? 'end-date' : 'start-date' });
for (const field of ['start', 'end']) {
  const input = $(field + '-date');
  const clear = $(field + '-clear');
  input.oninput = () => {
    clear.disabled = !input.value;
    $('form-error').hidden = true;
  };
  $(field + '-today').onclick = () => {
    input.value = localToday();
    input.oninput();
  };
  clear.onclick = () => {
    input.value = '';
    input.oninput();
    input.focus();
  };
}

function setupSeries(book, library) {
  const tags = seriesIndex(library);
  const field = $('series'), list = $('suggestions'), number = $('volume');
  field.value = book?.series ?? '';
  number.value = book?.volume ?? '';
  list.hidden = $('suggested').hidden = true;
  number.disabled = !field.value;
  let explicit = Boolean(number.value);

  function suggest(tag) {
    if (explicit) return;
    number.value = tag ? String(tag.next) : '';
    $('suggested').hidden = !tag;
  }

  function show(query) {
    const matches = [...tags].filter(([key]) => key.includes(query)).map(([, tag]) => tag);
    if (!matches.length && query) matches.push({ name: field.value.trim() });
    list.replaceChildren(...matches.map(tag => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'plain';
      button.textContent = tag.next ? tag.name : 'Create "' + tag.name + '"';
      button.onmousedown = event => event.preventDefault();
      button.onclick = () => {
        field.value = tag.name;
        number.disabled = false;
        suggest(tag.next ? tag : null);
        list.hidden = true;
        number.focus();
        number.select?.();
      };
      return button;
    }));
    list.hidden = !matches.length;
  }

  field.onfocus = () => show('');
  field.oninput = () => {
    const key = seriesKey(field.value);
    number.disabled = !key;
    suggest(tags.get(key));
    show(key);
  };
  number.oninput = () => {
    explicit = true;
    $('suggested').hidden = true;
  };
  $('series-picker').onfocusout = event => {
    if (!event.currentTarget.contains(event.relatedTarget)) list.hidden = true;
  };
  $('series-picker').onkeydown = event => {
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      field.focus();
      list.hidden = true;
    }
  };
}

const shelf = setupReading(editor, {
  library,
  isSample: () => sample,
  refresh() {
    if (stats) showComparison();
  },
  finish(book, remaining, expectedBookmarks, keepSample) {
    if (!canSave) throw new Error('Stack storage unavailable.');
    const next = finishBook(library(), {
      book, endDate: localToday(), stack: sample && !keepSample ? [] : books,
      expectedStack: savedBooks, remaining, expectedBookmarks
    });
    savedBooks = next;
    applyStack(next, 'add');
  }
});

function editor({ book, section, reading } = {}) {
  const edit = Boolean(book);
  $('add-form').reset();
  $('form-error').hidden = true;
  $('add-heading').textContent = edit ? 'Edit book' : reading ? 'Start a book' : 'Add a book';
  $('save').textContent = edit ? 'Save changes' : reading ? 'Start reading' : 'Add to stack';
  const extras = $('reading-extras');
  extras.hidden = $('initial-field').hidden = !reading;
  function showExtras(show) {
    extras.setAttribute('aria-expanded', String(show));
    for (const id of ['isbn-field', 'series-picker', 'volume-label', 'volume', 'dates']) $(id).hidden = !show;
  }
  showExtras(!reading || edit);
  extras.onclick = () => showExtras($('isbn-field').hidden);
  $('finish-field').hidden = Boolean(reading);
  $('add-import').hidden = edit || Boolean(reading);
  $('open-lookup').hidden = edit;
  $('lookup-form').reset();
  $('author').value = book?.author ?? '';
  $('isbn').value = book?.isbn ?? '';
  $('include').hidden = !sample || edit || Boolean(reading);
  $('title').value = book?.title ?? '';
  $('pages').value = book?.pages ?? '';
  $('pages-label').textContent = reading ? 'Total pages' : 'Pages';
  function showFinish() {
    const pages = pageCount($('pages').value);
    const byPercent = !$('pages').required;
    let done = false;
    try {
      const value = progressValue($('initial-page').value, pages, byPercent);
      done = byPercent ? value.percent === 100 : value.currentPage === pages;
    } catch {
      // Leave validation feedback to the form submission.
    }
    $('save').textContent = done ? 'Finish book' : edit ? 'Save changes' : 'Start reading';
    $('include').hidden = !done || !sample;
  }
  $('add-form').oninput = reading ? showFinish : null;
  function requirePages(byPercent) {
    $('pages').required = !byPercent;
    $('page-note').textContent = byPercent ? 'Optional for percentage tracking.' : '1 to 10,000 whole pages. Your estimate is fine.';
    bookPages.reset();
    $('form-error').hidden = true;
    if (reading) showFinish();
  }
  if (!reading) requirePages(false);
  const initialProgress = reading && progressInput('initial-', $('initial-page'), book, requirePages);
  setupSeries(book, reading ? [...books, ...reading.books] : books);
  $('start-date').value = book?.startDate ?? '';
  $('end-date').value = book?.endDate ?? '';
  $('start-date').oninput();
  $('end-date').oninput();
  $('add-form').onsubmit = event => {
    event.preventDefault();
    if (!dialog.open) return;
    const needsCount = $('pages').required || $('pages').value.trim();
    const pages = needsCount ? bookPages.submit() : null;
    if (needsCount && !pages) return;
    const { series, volume } = seriesParts($('series').value);
    const input = {
      title: $('title').value, pages, series,
      volume: series ? $('volume').value.trim().replace(',', '.') || volume || '' : '',
      author: $('author').value.trim() || undefined, isbn: normalizeIsbn($('isbn').value) || undefined,
      startDate: $('start-date').value, endDate: $('end-date').value
    };
    const base = sample && !$('keep').checked ? [] : books;
    try {
      if (reading) {
        reading.save({ ...input, ...initialProgress() }, $('keep').checked);
        dialog.close();
        return;
      }
      const next = edit ? editBook(books, index, input) : appendBook(base, input);
      if (!update(next, edit ? 'edit' : 'add')) throw new Error($('storage-warning').textContent);
    } catch (error) {
      $('form-error').textContent = error.message;
      $('form-error').hidden = false;
      $('form-error').scrollIntoView?.({ block: 'nearest' });
      return;
    }
    dialog.close();
  };
  dialog.showModal();
  dialog.scrollTop = 0;
  if (section) $(section).scrollIntoView?.({ block: 'center' });
}

const lookup = $('lookup');
const lookupStatus = $('lookup-status');
let searchRequest;

// A phone keyboard can shrink and pan the visual viewport without resizing the page.
const viewport = window.visualViewport;
if (viewport) {
  function fitEditor() {
    const active = lookup.open ? lookup : dialog;
    if (!phone.matches || !active.open) return;
    active.style.setProperty('--viewport-top', viewport.offsetTop + 'px');
    active.style.setProperty('--viewport-height', viewport.height + 'px');
    const field = document.activeElement;
    if (field.matches('input')) field.scrollIntoView({ block: 'nearest' });
  }
  viewport.addEventListener('resize', fitEditor);
  viewport.addEventListener('scroll', fitEditor);
  for (const form of [dialog, lookup]) {
    form.addEventListener('focusin', fitEditor);
  }
}

function clearLookup() {
  searchRequest?.abort();
  $('editions').replaceChildren();
  lookupStatus.textContent = '';
}

$('open-lookup').onclick = () => {
  clearLookup();
  lookup.showModal();
  lookup.scrollTop = 0;
};
$('manual').onclick = () => lookup.close();
lookup.onclose = clearLookup;
$('lookup-form').oninput = clearLookup;
$('lookup-form').onsubmit = async event => {
  event.preventDefault();
  clearLookup();
  const query = $('lookup-query').value.trim();
  if (!query) {
    lookupStatus.textContent = 'Enter a title or ISBN.';
    return;
  }
  searchRequest = new AbortController();
  const { signal } = searchRequest;
  lookupStatus.textContent = 'Searching Open Library…';
  try {
    const editions = await findEditions(query, $('lookup-author').value.trim(),
      AbortSignal.any([signal, AbortSignal.timeout(12000)]));
    if (signal.aborted) return;
    lookupStatus.textContent = editions.length
      ? 'Choose an edition to fill in the details.'
      : 'No matches. Try another title or ISBN.';
    for (const book of editions) {
      const button = document.createElement('button');
      const details = document.createElement('small');
      const pages = book.pages ? format(book.pages) + ' pages' : 'Page count unknown';
      details.textContent = [book.edition, pages].filter(Boolean).join(' · ');
      if (book.isbn) details.textContent += '\nISBN ' + book.isbn;
      button.append([book.title, book.author].filter(Boolean).join(' · '), details);
      button.onclick = () => {
        for (const field of ['title', 'author', 'isbn', 'pages']) $(field).value = book[field] ?? '';
        $('form-error').hidden = true;
        bookPages.reset();
        $('add-form').oninput?.();
        lookup.close();
        $(book.pages ? 'title' : 'pages').scrollIntoView?.({ block: 'nearest' });
      };
      $('editions').append(button);
    }
  } catch {
    if (signal.aborted) return;
    lookupStatus.textContent = 'Open Library is unavailable. Try again or enter the details yourself.';
  }
  if (phone.matches) lookupStatus.scrollIntoView?.({ block: 'start' });
};

const importDialog = $('import-dialog');
const fileInput = $('import-file');
const saveImport = $('save-import');

$('add-import').onclick = $('open-import').onclick = () => {
  $('settings').close();
  dialog.close();
  $('import-sample').hidden = !sample;
  fileInput.disabled = !canSave;
  $('import-status').textContent = canSave ? '' : 'Check browser storage and reload before importing.';
  importDialog.showModal();
};
$('cancel-import').onclick = () => importDialog.close();
importDialog.onclose = () => {
  fileInput.value = '';
  clearPreview();
};

function clearPreview() {
  $('import-preview').replaceChildren();
  saveImport.disabled = true;
  saveImport.onclick = null;
}

fileInput.onchange = async () => {
  clearPreview();
  const file = fileInput.files[0];
  const status = $('import-status');
  status.textContent = file ? 'Reading file…' : '';
  if (!file) return;
  try {
    const text = await file.text();
    if (file !== fileInput.files[0]) return;
    const base = sample ? [] : books;
    const { rows } = previewGoodreads(base, text, index);
    const corrections = new Map();
    const changes = rows.some(row => row.status === 'new' || row.status === 'update');
    const missing = rows.some(row => row.status === 'pages');
    status.textContent = missing ? 'Enter whole page counts from 1 to 10,000. Leave a field blank to skip that book.'
      : changes ? 'Review changes before saving. You can move new undated books after saving.'
      : 'No changes to save.';
    saveImport.disabled = !changes;
    const invalid = new Set();
    showPreview(rows, (rowIndex, input) => {
      const value = input.value.trim();
      const pages = pageCount(value);
      if (pages) corrections.set(rowIndex, pages);
      else corrections.delete(rowIndex);
      if (value && !pages) invalid.add(rowIndex);
      else invalid.delete(rowIndex);
      input.setAttribute('aria-invalid', String(invalid.has(rowIndex)));
      saveImport.disabled = invalid.size > 0 || (!changes && !corrections.size);
    });
    saveImport.onclick = () => {
      if (saveImport.disabled) return;
      const { books: next, selectedIndex } = previewGoodreads(base, text, index, corrections);
      if (update(next, 'import', selectedIndex)) importDialog.close();
    };
  } catch (error) {
    if (file === fileInput.files[0]) status.textContent = error.message;
  }
};

function showPreview(rows, correct) {
  const groups = { pages: 'Needs a page count', new: 'New books', update: 'Updates', ambiguous: 'Ambiguous · skipped', skip: 'Skipped' };
  for (const [status, label] of Object.entries(groups)) {
    const matches = rows.filter(row => row.status === status);
    if (!matches.length) continue;
    const section = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = label + ' · ' + format(matches.length);
    section.open = status === 'pages' || (status !== 'skip' && matches.length <= 8);
    section.append(summary);
    for (const row of matches) {
      const item = document.createElement('div');
      const note = document.createElement('small');
      const fields = status === 'ambiguous' ? row.book : row.fields ?? {};
      const { pages, isbn, endDate, author, rating, series, volume, goodreadsId } = fields;
      note.textContent = [
        row.reason, status === 'update' && fields.title && 'New title “' + fields.title + '”',
        author, rating && 'My rating ' + rating + '/5',
        volume && 'Inferred series ' + (series || row.book.series) + ' #' + volume,
        pages && format(pages) + ' pages',
        endDate && 'Finished ' + endDate, isbn && 'ISBN ' + isbn, goodreadsId && 'Goodreads ID ' + goodreadsId
      ].filter(Boolean).join(' · ');
      const title = status === 'update' ? 'Book ' + (row.index + 1) + ' · ' + books[row.index].title : row.title;
      item.append(status === 'new' ? fields.title : title || 'Untitled', note);
      if (status === 'pages') {
        const input = document.createElement('input');
        input.inputMode = 'numeric';
        input.placeholder = 'Pages or leave blank to skip';
        input.setAttribute('aria-label', 'Pages for ' + row.title);
        input.oninput = () => {
          correct(row.rowIndex, input);
          note.textContent = !input.value.trim() ? 'Skipped unless you enter a count'
            : pageCount(input.value) ? 'Ready to import' : 'Enter a whole number from 1 to 10,000';
        };
        item.append(input);
      }
      section.append(item);
    }
    $('import-preview').append(section);
  }
}

$('find').onclick = () => find();
$('query').oninput = () => results();
function find(query = '') {
  $('query').value = query;
  results(Boolean(query));
  $('library').showModal();
}

function results(seriesOnly = false) {
  const term = seriesKey($('query').value);
  const matches = [];
  let pages = 0;
  for (let i = books.length - 1; i >= 0; i--) {
    const book = books[i];
    const series = seriesKey(book.series);
    if (seriesOnly ? series !== term : !series.includes(term) && !book.title.toLowerCase().includes(term)) continue;
    const button = document.createElement('button');
    button.className = 'row plain';
    button.setAttribute('aria-current', String(index === i));
    button.onclick = () => {
      $('library').close();
      select(i);
    };
    const length = document.createElement('small');
    length.textContent = format(book.pages ?? DEFAULT_PAGES) + ' pp';
    button.append(book.title, length);
    matches.push(button);
    pages += book.pages ?? DEFAULT_PAGES;
  }
  $('matches').textContent = matches.length + (matches.length === 1 ? ' book' : ' books') + ' · ' + format(pages) + ' pages';
  $('results').replaceChildren(...matches);
}

$('open-history').onclick = () => {
  const years = new Set();
  for (const { startDate, endDate } of books) {
    if (!startDate && !endDate) continue;
    const first = Number((startDate || endDate).slice(0, 4));
    const last = Number((endDate || startDate).slice(0, 4));
    for (let y = first; y <= last; y++) years.add(String(y).padStart(4, '0'));
  }
  const options = [...years].sort().reverse();
  $('year').replaceChildren(...options.map(year => new Option(year, year)));
  const selected = books[index];
  $('year').value = (selected.endDate || selected.startDate)?.slice(0, 4) ?? options[0];
  showYear();
  $('history').showModal();
};

$('year').onchange = showYear;
function showYear() {
  const year = readingYear(books, $('year').value);
  $('starts').onclick = () => showMonths(year, 'starts');
  $('finishes').onclick = () => showMonths(year, 'finishes');
  showMonths(year, year.finishes.some(Boolean) ? 'finishes' : 'starts');

  $('timeline').replaceChildren(...year.entries.map(entry => {
    const book = books[entry.index];
    const row = document.createElement('button');
    row.className = 'plain';
    row.setAttribute('aria-current', String(entry.index === index));
    row.onclick = () => {
      $('history').close();
      select(entry.index);
    };
    const dates = document.createElement('small');
    dates.textContent = [dateLabel(book), durationLabel(book)].filter(Boolean).join(' · ');
    const span = document.createElement('i');
    span.style.setProperty('--start', entry.offset / year.days * 100 + '%');
    span.style.width = entry.days / year.days * 100 + '%';
    row.append(book.title, dates, span);
    return row;
  }));
  $('timeline').scrollTop = 0;
}

function showMonths(year, mode) {
  for (const id of ['starts', 'finishes']) $(id).setAttribute('aria-pressed', String(mode === id));
  const counts = year[mode];
  const total = counts.reduce((sum, n) => sum + n, 0);
  $('month-total').textContent = format(total) + (total === 1 ? ' book ' : ' books ')
    + (mode === 'starts' ? 'started' : 'finished') + ' in ' + $('year').value;
  const max = Math.max(1, ...counts);
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  $('months').replaceChildren(...counts.map((count, i) => {
    const column = document.createElement('div');
    const bar = document.createElement('i');
    bar.style.height = 65 * count / max + 'px';
    const label = document.createElement('small');
    label.textContent = months[i];
    column.setAttribute('role', 'img');
    column.setAttribute('aria-label', months[i] + ': ' + count);
    column.append(count || '', bar, label);
    return column;
  }));
}

render();

account?.startSync?.({
  canApply() {
    return !shelf.editing() && !document.querySelector('dialog[open]:not(#reading, #settings, #phone-menu)');
  },
  refresh() {
    const selected = books[index]?.id;
    savedBooks = books = readStack(library());
    render('sync', books.findIndex(book => book.id === selected));
    shelf.refresh();
  }
});
