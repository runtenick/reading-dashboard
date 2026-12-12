import { DEFAULT_PAGES, appendBook, readStack, resetStack, saveStack, stackHeightMm } from './stack.mjs?v=48d391b9a989610a';
import { drawScene } from './scene.mjs?v=48d391b9a989610a';

const $ = id => document.getElementById(id);
const dialog = $('add-dialog');
const form = $('add-form');
const cm = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });

let books = [];
let canSave = true;
try {
  books = readStack(window.localStorage);
} catch {
  canSave = false;
  warn('Could not read your stack. New books will stay on this page only.');
}

let savedBooks = books;
const resetDialog = $('reset-dialog');

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function render(adding = false) {
  const count = books.length;
  $('open-reset').disabled = count === 0;
  const last = books.at(-1);
  $('count').textContent = count + (count === 1 ? ' book' : ' books');
  $('height').textContent = cm.format(stackHeightMm(books) / 10);
  $('last-title').textContent = last?.title ?? '';
  $('estimate').textContent = last?.pages === null ? ` · ${DEFAULT_PAGES} pages estimated` : '';
  drawScene(books, adding);
}

$('open-add').addEventListener('click', () => {
  $('form-error').hidden = true;
  dialog.showModal();
});
$('cancel').addEventListener('click', () => dialog.close());

form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    books = appendBook(books, { title: $('title').value, pages: $('pages').value });
  } catch (error) {
    $('form-error').textContent = error.message;
    $('form-error').hidden = false;
    return;
  }
  if (canSave) {
    try {
      saveStack(window.localStorage, books);
      savedBooks = books;
      $('storage-warning').hidden = true;
    } catch {
      warn('Could not save your stack. New books may disappear when you reload.');
    }
  }
  form.reset();
  dialog.close();
  render(true);
});

$('open-reset').addEventListener('click', () => {
  $('reset-note').textContent = canSave
    ? 'This removes all books in this stack from this browser. You cannot undo it.'
    : 'This clears the books added on this page. Your unreadable saved stack will stay untouched.';
  resetDialog.showModal();
});
$('cancel-reset').addEventListener('click', () => resetDialog.close());
$('confirm-reset').addEventListener('click', () => {
  resetDialog.close();
  if (canSave) {
    try {
      resetStack(window.localStorage, savedBooks);
    } catch {
      warn('Could not reset the saved stack. Check for changes in another tab or blocked browser storage.');
      return;
    }
    $('storage-warning').hidden = true;
  }
  books = [];
  savedBooks = books;
  render();
  $('open-add').focus();
});

render();
new ResizeObserver(() => drawScene(books)).observe($('art'));
