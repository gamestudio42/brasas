import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMALL_CAP, blockTop } from '../src/game/text-layout.ts';

test('a block of text sits in the middle of its box, whatever its lines', () => {
  const step = 24;
  const cap = SMALL_CAP * 2;
  for (const lines of [1, 2, 3]) {
    const top = blockTop(10, 80, lines, step, cap);
    const bottom = top + (lines - 1) * step + cap;
    // Equal room above and below, to a pixel.
    assert.ok(Math.abs(top - 10 - (90 - bottom)) <= 1, `${lines} lines: ${top}..${bottom}`);
  }
  assert.equal(blockTop(0, 14, 1, 24, 14), 0);
});

test('a block taller than its box overflows evenly, and an empty one stays at the top', () => {
  assert.equal(blockTop(0, 20, 2, 24, 14), -9);
  assert.equal(blockTop(5, 40, 0, 24, 14), 5);
});
