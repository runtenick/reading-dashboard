import { test } from 'node:test';
import { ok, equal } from 'node:assert/strict';
import { layout, pick, dropPosition } from '../web/scene.mjs';
import { sampleStack, bookHeightMm } from '../web/stack.mjs';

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
