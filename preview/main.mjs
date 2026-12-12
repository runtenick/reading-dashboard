import {
  appendBook, readStack, resetStack, saveStack, stackHeightMm, bookHeightMm,
  editBook, sampleStack, appendMockBook, stackStats, bookStats, DEFAULT_PAGES
} from './stack.mjs?v=2c0eb6ce7abbdc52';
import { createScene } from './scene.mjs?v=2c0eb6ce7abbdc52';

const $ = id => document.getElementById(id);
const art = $('art');
const dialog = $('add-dialog');
const format = new Intl.NumberFormat('en').format;
const showStack = createScene(art, $('number'), select);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let books = [], savedBooks = [], scenario, stats, index, full;
let canSave = true, sample = false;

try {
  const saved = readStack(window.localStorage, null);
  sample = saved === null;
  savedBooks = saved ?? [];
  books = saved ?? sampleStack('reading-list');
} catch {
  canSave = false;
  warn('Could not read your stack. New books will stay on this page only.');
}

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function update(next, action) {
  if (canSave) {
    try {
      saveStack(window.localStorage, next, savedBooks);
      savedBooks = next;
      $('storage-warning').hidden = true;
    } catch {
      warn('Could not save your changes. Check for changes in another tab or blocked storage.');
    }
  }
  sample = false;
  books = next;
  render(action);
}

function render(action) {
  const adding = action === 'add';
  const editing = action === 'edit';
  const empty = !books.length;
  for (const id of ['details', 'totals', 'art']) $(id).hidden = empty;
  $('empty').hidden = !empty;
  $('find').disabled = $('open-reset').disabled = empty;
  $('menu').classList.toggle('sample', sample);
  $('stack-name').textContent = sample ? 'Sample stack' : 'My stack';
  $('privacy').textContent = sample
    ? 'You are viewing a sample. Quick Add and edits save this stack in your browser. Reset to start empty.'
    : 'Your stack stays in this browser. Each page adds an estimated 0.06 mm.';
  stats = stackStats(books);
  $('count').textContent = format(books.length);
  $('total-pages').textContent = format(stats.pages);
  $('height').textContent = format(stackHeightMm(books) / 10);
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
  select(adding ? books.length - 1 : editing ? index : initial, editing && full, adding);
}

function select(next, overview = false, adding = false) {
  const changed = index !== next;
  $('chart').children[index]?.removeAttribute('aria-current');
  index = next;
  full = Boolean(overview);
  const book = books[index];
  if (!book) return showStack(books, -1, false);
  const { pages, share, difference, label } = bookStats(book, stats);
  $('chart').children[index].setAttribute('aria-current', 'true');
  $('focus').setAttribute('aria-pressed', String(!full));
  $('full').setAttribute('aria-pressed', String(full));
  $('newer').disabled = index === books.length - 1;
  $('older').disabled = index === 0;
  $('position').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(books.length).padStart(2, '0');
  $('number').textContent = 'Book ' + String(index + 1).padStart(2, '0');
  $('book-title').textContent = book.title;
  $('book-title').classList.toggle('long', book.title.length > 28);
  $('series-name').textContent = book.series || 'Add series';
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
  showStack(books, index, full, adding);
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
    return;
  }
  const keys = { ArrowUp: index + 1, ArrowDown: index - 1, Home: 0, End: books.length - 1 };
  if (Object.hasOwn(keys, event.key)) {
    event.preventDefault();
    select(Math.min(books.length - 1, Math.max(0, keys[event.key])), full);
  }
};

$('load-scenario').onclick = () => {
  scenario = $('sample-preset').value;
  $('settings').close();
  $('reset-heading').textContent = 'Load scenario?';
  $('reset-note').textContent = 'This replaces the current stack with the selected scenario. You cannot undo it.';
  $('confirm-reset').textContent = 'Load scenario';
  $('reset-dialog').showModal();
};
$('quick-add').onclick = () => {
  try {
    const next = appendMockBook(books, $('mock-pages').value);
    $('mock-error').hidden = true;
    update(next, 'add');
  } catch (error) {
    $('mock-error').textContent = error.message;
    $('mock-error').hidden = false;
    $('settings').showModal();
    $('mock-pages').focus();
  }
};
for (const button of document.querySelectorAll('.close')) {
  button.onclick = () => button.closest('dialog').close();
}
$('menu').onclick = () => $('settings').showModal();
$('open-reset').onclick = () => {
  $('settings').close();
  scenario = null;
  $('reset-heading').textContent = 'Reset stack?';
  $('confirm-reset').textContent = 'Reset stack';
  $('reset-note').textContent = canSave
    ? 'This removes all books in this stack from this browser. You cannot undo it.'
    : 'This clears the books added on this page. Your unreadable saved stack will stay untouched.';
  $('reset-dialog').showModal();
};
$('cancel-reset').onclick = () => $('reset-dialog').close();
$('confirm-reset').onclick = () => {
  $('reset-dialog').close();
  if (scenario) {
    update(sampleStack(scenario));
    $('quick-add').focus();
    return;
  }
  if (canSave) {
    try {
      resetStack(window.localStorage, savedBooks);
      savedBooks = [];
      $('storage-warning').hidden = true;
    } catch {
      warn('Could not reset the saved stack. Check for changes in another tab or blocked browser storage.');
      return;
    }
  }
  books = [];
  sample = false;
  render();
  $('open-add').focus();
};

$('first').onclick = $('open-add').onclick = () => editor(false);
$('samples').onclick = $('menu').onclick;
$('edit').onclick = () => editor(true);
$('series-tag').onclick = () => {
  if (books[index].series) find(books[index].series);
  else {
    editor(true);
    $('series').focus();
  }
};

function editor(edit) {
  const book = edit ? books[index] : null;
  $('add-form').reset();
  $('form-error').hidden = true;
  $('add-heading').textContent = edit ? 'Edit book' : 'Add a book';
  $('save').textContent = edit ? 'Save changes' : 'Add to stack';
  $('include').hidden = !sample || edit;
  $('title').value = book?.title ?? '';
  $('pages').value = book?.pages ?? '';
  $('series').value = book?.series ?? '';
  const tags = new Set(books.map(b => b.series).filter(Boolean));
  $('suggestions').replaceChildren(...Array.from(tags, tag => new Option(tag, tag)));
  $('add-form').onsubmit = event => {
    event.preventDefault();
    const input = { title: $('title').value, pages: $('pages').value, series: $('series').value };
    const base = sample && !$('keep').checked ? [] : books;
    let next;
    try {
      next = edit ? editBook(books, index, input) : appendBook(base, input);
    } catch (error) {
      $('form-error').textContent = error.message;
      $('form-error').hidden = false;
      return;
    }
    dialog.close();
    update(next, edit ? 'edit' : 'add');
  };
  dialog.showModal();
  $('title').focus();
}

$('find').onclick = () => find();
$('query').oninput = () => results();
function find(query = '') {
  $('query').value = query;
  results(Boolean(query));
  $('library').showModal();
  $('query').focus();
}

function results(seriesOnly = false) {
  const term = $('query').value.trim().toLowerCase();
  const matches = [];
  let pages = 0;
  for (let i = books.length - 1; i >= 0; i--) {
    const book = books[i];
    const series = book.series?.toLowerCase() ?? '';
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

render();
