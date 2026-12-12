import { appendBook, bookHeightMm, readStack, saveStack, stackHeightMm } from './stack.mjs';

const $ = id => document.getElementById(id);
const dialog = $('add-dialog');
const form = $('add-form');
const ground = 238;
const maxDisplayHeight = 178;
const palette = [
  ['#36624d', '#244835'], ['#ad583f', '#803c2e'], ['#415872', '#304156'],
  ['#94703f', '#6a4c26'], ['#6b526d', '#503651'], ['#903f46', '#642d33'],
];
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const plural = new Intl.PluralRules('en');

let books;
let canSave = true;
try {
  books = readStack(window.localStorage);
} catch {
  books = [];
  canSave = false;
  warn('Could not read the saved stack. New books will not be saved in this session.');
}

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function drawBook(book, index, bottom, animated) {
  const thickness = bookHeightMm(book);
  const x = [43, 48, 37, 45, 54][index % 5];
  const width = [148, 143, 156, 140, 136][index % 5];
  const [cover, edge] = palette[index % palette.length];
  const group = svg('g', { transform: 'translate(' + x + ' ' + (bottom - thickness) + ')' });
  const art = svg('g', animated ? { class: 'book-arrives' } : {});
  const hoverTitle = svg('title');
  hoverTitle.textContent = book.title;
  art.append(hoverTitle);
  art.append(svg('rect', {
    width, height: thickness, rx: Math.min(3, thickness / 3), fill: cover,
  }));
  if (thickness >= 5) {
    art.append(svg('rect', {
      x: width - 18, y: 1.7, width: 16, height: thickness - 3.4, rx: 1, fill: '#f5dfb6',
    }));
    art.append(svg('path', {
      d: 'M6 2v' + (thickness - 4), stroke: edge, 'stroke-width': 2,
    }));
  }
  if (thickness >= 12) {
    const title = svg('text', { x: 13, y: thickness / 2, 'dominant-baseline': 'central',
      'font-size': 8.5, 'font-family': 'Georgia, serif', fill: '#fff3d4' });
    title.textContent = book.title.length > 23 ? book.title.slice(0, 22) + '…' : book.title;
    art.append(title);
  }
  group.append(art);
  return group;
}

function render(animate = false) {
  const mm = stackHeightMm(books);
  const scale = mm > maxDisplayHeight ? maxDisplayHeight / mm : 1;
  for (const [id, x] of [['book-stack', 116], ['book-shadow', 116], ['mug-scene', 272]]) {
    $(id).setAttribute('transform', 'translate(' + x + ' ' + ground + ') scale(' + scale
      + ') translate(' + (-x) + ' ' + (-ground) + ')');
  }

  let bottom = ground;
  const stack = document.createDocumentFragment();
  books.forEach((book, index) => {
    stack.append(drawBook(book, index, bottom, animate && index === books.length - 1));
    bottom -= bookHeightMm(book);
  });
  $('book-stack').replaceChildren(stack);
  $('empty-guide').style.display = books.length ? 'none' : '';
  $('count').textContent = books.length + (plural.select(books.length) === 'one' ? ' book' : ' books');
  $('height').textContent = number.format(mm / 10) + ' cm';
  const latest = books.at(-1);
  $('latest').textContent = latest
    ? 'On top: ' + latest.title + (latest.pages === null ? ' (estimated pages)' : '')
    : 'Your first finished book goes here.';
}

$('open-add').addEventListener('click', () => {
  $('form-error').hidden = true;
  dialog.showModal();
  $('title').focus();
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
      warn('Could not save your stack. New books may disappear when you close this page.');
    }
  }
  form.reset();
  dialog.close();
  render(true);
});

render();
