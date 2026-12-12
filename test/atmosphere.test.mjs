import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { atmosphere } from '../web/atmosphere.mjs';
import { stackHeightMm, sampleStack } from '../web/stack.mjs';

test('daylight grows continuously between 6 and 12 cm, including the fifth book', () => {
  equal(atmosphere(60).daylight, 0);
  equal(atmosphere(120).daylight, 1);
  const four = stackHeightMm(sampleStack());
  ok(atmosphere(four).daylight > 0);
  ok(atmosphere(four).daylight < atmosphere(four + 18).daylight);
  equal(atmosphere(90).daylight, .5);
  for (const height of [60, 90, 120]) {
    const difference = atmosphere(height + .01).daylight - atmosphere(height - .01).daylight;
    ok(difference > 0 && difference < .001);
  }
});

test('equal heights give equal scenery and the ground view holds beyond 30 cm', () => {
  const view = books => atmosphere(stackHeightMm(books));
  deepEqual(view(sampleStack('thick')), view(Array(10).fill({ pages: 200 })));
  deepEqual(view(sampleStack('hundred')), atmosphere(300));
  ok(atmosphere(180).grass > atmosphere(300).grass);
});

test('a thick book settles before the world changes, reduced motion skips to a still frame', () => {
  deepEqual(atmosphere(180, 0, 835), atmosphere(0));
  const midway = atmosphere(180, 0, 1165);
  ok(midway.daylight > 0 && midway.grass < atmosphere(180).grass);
  deepEqual(atmosphere(180, 0, 1510), atmosphere(180));
  deepEqual(atmosphere(180, 0, 0, true), atmosphere(180));
});
