import { DEFAULT_PAGES, appendBook, readStack, saveStack, stackHeightMm } from './stack.mjs';
import { drawScene } from './scene.mjs';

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

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function render(adding = false) {
  const count = books.length;
  const last = books.at(-1);
  $('summary').textContent = count
    ? `${count} ${count === 1 ? 'book' : 'books'}  ·  ≈ ${cm.format(stackHeightMm(books) / 10)} cm`
    : '';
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
    } catch {
      warn('Could not save your stack. New books may disappear when you reload.');
    }
  }
  form.reset();
  dialog.close();
  render(true);
});

render();
new ResizeObserver(() => drawScene(books)).observe($('art'));
