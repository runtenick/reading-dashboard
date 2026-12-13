import { test } from 'node:test';
import { ok, equal } from 'node:assert/strict';
import { layout, pick, dropPosition } from '../web/scene.mjs';
import { sampleStack, bookHeightMm, milestones, stackHeightMm } from '../web/stack.mjs';

test('full stack fits the cover and bottom edge in both phone and desktop views', () => {
  for (const [width, height] of [[360, 270], [720, 640]]) {
    for (const preset of ['thick', 'reading-list', 'hundred']) {
      const books = sampleStack(preset);
      const view = layout(books, 0, true, width, height);
      for (const { x, y, w, h, d } of view.layers) {
        ok((y - d * .6) * view.scale >= -height / 2);
        ok((y + h + w * .12) * view.scale <= height / 2);
        ok(x * view.scale >= -width / 2 && (x + w + d) * view.scale <= width / 2);
      }
    }
  }
});

test('one page stays selectable in focus while the measurement remains accurate', () => {
  const books = sampleStack('hundred');
  books[42].pages = 1;
  const { layers } = layout(books, 43, false, 390, 400);
  const thin = layers[42];
  equal(pick(layers, thin.x + 100, thin.y + 12 + thin.h / 2), 42);
  equal(bookHeightMm(books[42]), .06);
  equal(pick(layers, -400, 0), -1);
});

test('dragging crosses neighboring spines in either direction and stops at the ends', () => {
  const layers = [{ h: 40 }, { h: 10 }, { h: 80 }, { h: 20 }];
  equal(dropPosition(layers, 1, 39), 1);
  equal(dropPosition(layers, 1, 41), 2);
  equal(dropPosition(layers, 1, 1000), 3);
  equal(dropPosition(layers, 1, -1000), 0);
  equal(dropPosition(layers, 1, 0), 1);
});

test('Full stack fits earned objects on the same baseline and scale, even after shrinking', () => {
  for (const [width, height, mobile] of [[360, 210, true], [720, 580, false]]) {
    for (const pages of [1, 18333, 21233, 166667]) {
      const books = Array.from({ length: Math.ceil(pages / 300) }, (_, i) =>
        ({ title: 'Book', pages: Math.min(300, pages - i * 300) }));
      for (const object of milestones) {
        const { layers, scale, shift, figure } = layout(books, 0, true, width, height, 0, object, mobile);
        const pile = layers.reduce((sum, book) => sum + book.h, 0);
        ok(Math.abs(figure.h / pile - object.cm * 10 / stackHeightMm(books)) < 1e-6);
        const base = layers[0];
        ok(Math.abs(figure.floor - (base.y + base.h + base.w * .12)) < 1e-6);
        ok((figure.floor - figure.h) * scale >= -height / 2);
        ok(figure.floor * scale <= height / 2);
        ok(Math.abs(figure.x) + figure.h * object.width / 200 <= width / scale / 2);
        for (const b of layers) {
          ok((b.y - b.d * .6) * scale >= -height / 2);
          ok(Math.abs(b.x + shift) * scale <= width / 2);
          ok((b.x + shift + b.w + b.d) * scale <= width / 2);
        }
      }
    }
  }
});

test('comparisons leave space for the ruler and the move handle on either side of the books', () => {
  const books = sampleStack('reading-list');
  for (const [width, height, mobile] of [[320, 208, true], [390, 380, true], [760, 650, false]]) {
    for (const object of milestones) {
      const { figure, scale, shift } = layout(books, 17, true, width, height, 17, object, mobile);
      const halfWidth = figure.h * object.width / 200;
      const ruler = (shift - 285) * scale;
      const handle = (shift + 235) * scale + 24 + 22;
      if (mobile) {
        ok((figure.x - halfWidth) * scale >= handle + 12, object.name);
        ok(ruler >= -width / 2 + 24, object.name);
      } else {
        ok((figure.x + halfWidth) * scale <= ruler - 32, object.name);
        ok(handle <= width / 2 - 12, object.name);
      }
    }
  }
});

test('the 22-book sample leaves room for a floating bookmark above the finished stack', () => {
  const books = sampleStack('reading-list');
  for (const [width, height] of [[320, 196], [390, 434], [680, 690]]) {
    for (const [full, object] of [[false, null], [true, null], [true, milestones[0]]]) {
      const { layers, scale, figure } = layout(books, 17, full, width, height, 17, object, width < 490, 800);
      equal(layers.length, 22);
      equal(layers[17].title, 'Morning Star');
      ok((layers.at(-1).y - 170) * scale > -height / 2);
      if (figure) {
        const pile = layers.reduce((sum, layer) => sum + layer.h, 0);
        ok(Math.abs(figure.h / pile - object.cm * 10 / stackHeightMm(books)) < 1e-6);
      }
    }
  }
});

test('floating spines use the same height as finished peers at either zoom level', () => {
  const books = [{ title: 'A', pages: 800 }, { title: 'B', pages: 400 }, { title: 'C', pages: 120 }];
  for (const [full, object] of [[false, null], [true, null], [true, milestones[0]]]) {
    for (const [i, book] of books.slice(0, 2).entries()) {
      const view = layout(books, 2, full, 390, 350, 2, object, true, book.pages);
      equal(view.layers.length, 3);
      equal(view.floatingHeight, view.layers[i].h);
    }
  }
});
