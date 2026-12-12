import {
  appendBook, readStack, resetStack, saveStack, stackHeightMm, bookHeightMm,
  editBook, sampleStack, appendMockBook, designFor, comparison, colors, accents, choices
} from './stack.mjs?v=83fa859fa0d24577';
import { showStack, view, pick } from './scene.mjs?v=83fa859fa0d24577';
import { portrait, spine, symbol } from './book.mjs?v=83fa859fa0d24577';

const $ = id => document.getElementById(id);
const art = $('art');
const dialog = $('add-dialog');
const inspect = $('inspect');
const cm = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });

let books = [], savedBooks, personal, design, editing, position;
let index, angle, preferred, canSave = true;
try {
  books = readStack(window.localStorage);
} catch {
  canSave = false;
  warn('Could not read your stack. New books will stay on this page only.');
}
savedBooks = books;

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function update(next, adding = false) {
  if (!personal && canSave) {
    try {
      saveStack(window.localStorage, next, savedBooks);
      savedBooks = next;
      $('storage-warning').hidden = true;
    } catch {
      warn('Could not save your changes. Check for changes in another tab or blocked storage.');
    }
  }
  books = next;
  render(adding);
}

function stats() {
  $('count').textContent = books.length + (books.length === 1 ? ' book' : ' books');
  $('height').textContent = cm.format(stackHeightMm(books) / 10);
  $('stats').classList.toggle('long', $('height').textContent.length > 5);
}

function render(adding = false) {
  const item = comparison(books, preferred);
  function ready() {
    $('actions').inert = $('overview').inert = false;
    $('explore').hidden = !books.length;
    $('open-reset').disabled = !books.length;
    $('compare').hidden = stackHeightMm(books) < 90;
    $('compare').textContent = item + ' · ' + (item === 'Mug' ? '9' : '18') + ' cm ⇄';
    $('compare').setAttribute('aria-label', 'Compare with ' + (item === 'Mug' ? 'pencil' : 'mug'));
    art.style.cursor = position ? 'grab' : books.length ? 'pointer' : 'default';
  }
  if (adding) {
    $('actions').inert = $('overview').inert = true;
    $('explore').hidden = true;
    $('compare').hidden = true;
  } else {
    stats();
    ready();
  }
  showStack(books, item, adding ? { contact: stats, done: ready } : null);
}

$('sample').onclick = () => {
  if (personal) {
    ({ books, preferred } = personal);
    personal = null;
  } else {
    personal = { books, preferred };
    books = sampleStack();
    preferred = undefined;
  }
  $('sample-tools').hidden = $('mock-settings').hidden = !personal;
  $('sample-preset').value = 'reveal';
  $('mock-error').hidden = true;
  $('sample-name').textContent = personal ? 'Exit sample' : 'Try sample';
  $('sample').classList.toggle('active', !!personal);
  $('privacy').textContent = personal ? 'This sample disappears when you leave it.' : 'Your books stay in this browser.';
  render();
};
$('sample-preset').onchange = () => {
  if (!personal) return;
  preferred = undefined;
  update(sampleStack($('sample-preset').value));
};
$('add-mock').onclick = () => {
  if (!personal) return;
  try {
    const next = appendMockBook(books, $('mock-pages').value);
    $('mock-error').hidden = true;
    update(next, true);
  } catch (error) {
    $('mock-error').textContent = error.message + ' Change mock pages in Stack settings.';
    $('mock-error').hidden = false;
  }
};
$('compare').onclick = () => {
  preferred = comparison(books, preferred) === 'Mug' ? 'Pencil' : 'Mug';
  render();
};

for (const button of document.querySelectorAll('.close')) {
  button.onclick = () => button.closest('dialog').close();
}
$('menu').onclick = () => $('settings').showModal();
$('open-reset').onclick = () => {
  $('settings').close();
  $('reset-note').textContent = personal ? 'This clears only the sample books.' : canSave
    ? 'This removes all books in this stack from this browser. You cannot undo it.'
    : 'This clears the books added on this page. Your unreadable saved stack will stay untouched.';
  $('reset-dialog').showModal();
};
$('cancel-reset').onclick = () => $('reset-dialog').close();
$('confirm-reset').onclick = () => {
  $('reset-dialog').close();
  if (!personal && canSave) {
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
  preferred = undefined;
  render();
  $('open-add').focus();
};

function preview() {
  const title = $('title').value.trim() || 'Your title';
  portrait($('cover'), title, design, .61);
  $('binding').getContext('2d').drawImage(spine(title, design), 0, 0);
  for (const button of dialog.querySelectorAll('[data-field]')) {
    button.setAttribute('aria-pressed', design[button.dataset.field] === button.title);
  }
}

const labels = { color: 'Base color', symbol: 'Symbol', accent: 'Accent color',
  type: 'Type style', pattern: 'Pattern', trim: 'Spine decoration' };
for (const [field, values] of Object.entries(choices)) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = labels[field];
  const options = document.createElement('div');
  options.className = 'options';
  group.append(legend, options);
  for (const value of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = value;
    button.dataset.field = field;
    button.setAttribute('aria-label', value);
    if (field === 'color' || field === 'accent') {
      button.style.backgroundColor = colors[value] ?? accents[value];
    } else if (field === 'symbol') {
      const icon = document.createElement('canvas');
      icon.width = icon.height = 36;
      symbol(icon.getContext('2d'), value, '#ffdc87', 18, 18, 34);
      button.append(icon);
    } else button.textContent = value;
    button.onclick = () => {
      design[field] = value;
      preview();
    };
    options.append(button);
  }
  $(['color', 'symbol'].includes(field) ? 'basic' : 'extra').append(group);
}

function editor(edit) {
  editing = edit;
  $('add-form').reset();
  $('form-error').hidden = true;
  $('more').open = false;
  $('page-field').hidden = edit;
  $('add-heading').textContent = edit ? 'Edit book' : 'Add a finished book';
  $('save').textContent = edit ? 'Save changes' : 'Add to stack';
  if (edit) $('title').value = books[index].title;
  design = edit ? designFor(books[index], index) : designFor({}, books.length);
  preview();
  dialog.showModal();
  dialog.scrollTop = 0;
  if (!edit && matchMedia('(pointer: fine)').matches) $('title').focus();
}

$('open-add').onclick = () => editor(false);
$('edit').onclick = () => editor(true);
$('title').oninput = preview;
$('add-form').onsubmit = event => {
  event.preventDefault();
  const input = { title: $('title').value, pages: $('pages').value, design };
  try {
    const next = editing ? editBook(books, index, input) : appendBook(books, input);
    dialog.close();
    update(next, !editing);
    if (editing) {
      describe();
      listBooks();
    }
  } catch (error) {
    $('form-error').textContent = error.message;
    $('form-error').hidden = false;
  }
};

function listBooks() {
  const list = $('book-list');
  list.replaceChildren(new Option('Find a book', ''));
  for (let i = books.length - 1; i >= 0; i--) {
    list.add(new Option((i + 1) + '. ' + books[i].title, i));
  }
}

function navigate(next) {
  position = next;
  $('stats').hidden = $('overview').hidden = $('actions').hidden = !!next;
  $('back').hidden = $('browse').hidden = !next;
  art.style.cursor = next ? 'grab' : 'pointer';
  view(next);
}

function explore() {
  if (!books.length || $('overview').inert) return;
  const zoom = innerWidth / 306;
  const at = stackHeightMm(books) - innerHeight * .17 / zoom;
  navigate({ at, zoom });
  listBooks();
}

$('explore').onclick = explore;
$('back').onclick = () => navigate(null);
$('book-list').onchange = event => {
  if (!event.target.value) return;
  const i = Number(event.target.value);
  position.at = stackHeightMm(books.slice(0, i)) + bookHeightMm(books[i]) / 2;
  view(position);
  openBook(i);
  event.target.value = '';
};
function zoomBy(factor) {
  if (!position) return;
  position.zoom *= factor;
  view(position);
}
$('minus').onclick = () => zoomBy(.8);
$('plus').onclick = () => zoomBy(1.25);
art.onwheel = event => {
  if (!position) return;
  event.preventDefault();
  if (event.ctrlKey) zoomBy(Math.exp(-event.deltaY * .01));
  else position.at -= event.deltaY / position.zoom;
  view(position);
};

const pointers = new Map();
let origin, dragged;
function gesture() {
  const [a, b] = pointers.values();
  return b ? { y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) } : { y: a.y };
}
art.onpointerdown = event => {
  if (!pointers.size) {
    origin = event;
    dragged = false;
  } else dragged = true;
  pointers.set(event.pointerId, event);
  art.setPointerCapture(event.pointerId);
};
art.onpointermove = event => {
  if (!pointers.has(event.pointerId)) return;
  const last = gesture();
  pointers.set(event.pointerId, event);
  const next = gesture();
  if (Math.hypot(event.x - origin.x, event.y - origin.y) > 5) dragged = true;
  if (!position || !dragged) return;
  const anchor = (last.y - innerHeight / 2) / position.zoom;
  if (last.span && next.span) zoomBy(next.span / last.span);
  position.at += (next.y - innerHeight / 2) / position.zoom - anchor;
  view(position);
};
art.onpointercancel = event => pointers.delete(event.pointerId);
art.onpointerup = event => {
  pointers.delete(event.pointerId);
  if (dragged) return;
  const i = pick(event.x, event.y);
  if (i < 0) return;
  if (position) openBook(i);
  else explore();
};

function turn(to) {
  angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, to));
  portrait($('book'), books[index].title, designFor(books[index], index), angle);
}

function describe() {
  const book = books[index];
  $('full-title').textContent = book.title;
  $('detail').textContent = (book.pages === null ? '300 pages estimated' : book.pages + (book.pages === 1 ? ' page' : ' pages'))
    + ' · ' + cm.format(bookHeightMm(book) / 10) + ' cm';
  turn(angle);
}

function openBook(i) {
  index = i;
  angle = .62;
  describe();
  inspect.showModal();
  inspect.scrollTop = 0;
}
$('book').onpointerdown = event => {
  $('book').setPointerCapture(event.pointerId);
  const start = angle;
  $('book').onpointermove = move => turn(start + (move.x - event.x) / $('book').clientWidth * 4);
};
$('book').onlostpointercapture = () => { $('book').onpointermove = null; };
$('left').onclick = () => turn(angle - .8);
$('right').onclick = () => turn(angle + .8);
window.onkeydown = event => {
  if (dialog.open) return;
  if (inspect.open) {
    if (event.key === 'ArrowLeft') $('left').click();
    if (event.key === 'ArrowRight') $('right').click();
  } else if (position && event.key === 'Escape') navigate(null);
};

render();
document.fonts.ready.then(() => {
  if (!$('overview').inert) render();
  if (dialog.open) preview();
});
