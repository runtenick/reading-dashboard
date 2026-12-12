import { test } from 'node:test';
import { deepEqual, equal } from 'node:assert/strict';
import { coverLines } from '../web/book.mjs';

test('cover titles keep whole words and mark omitted text on the last line', () => {
  deepEqual(coverLines('The Sea Between'), ['The Sea', 'Between']);
  deepEqual(coverLines('The Long Voyage Beyond the Last Outpost of the North'),
    ['The Long', 'Voyage Beyond', 'the Last…']);
  const symbol = '🌊';
  const lines = coverLines(symbol.repeat(60));
  equal(lines.length, 3);
  equal(lines.join(''), symbol.repeat(42) + '…');
});
