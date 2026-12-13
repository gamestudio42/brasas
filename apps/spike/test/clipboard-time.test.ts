import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipboardHoldsTime, mapKey } from '../src/game/clipboard-time.ts';

test('the clipboard open stops time; the map glance does not', () => {
  assert.equal(clipboardHoldsTime({ open: false, peeking: false }), false);
  assert.equal(clipboardHoldsTime({ open: true, peeking: false }), true);
  assert.equal(clipboardHoldsTime({ open: true, peeking: true }), false);
});

test('M held is a glance at the map, let go it closes', () => {
  const closed = { open: false, peeking: false };
  const glance = { open: true, peeking: true };
  const open = { open: true, peeking: false };
  assert.equal(mapKey(closed, true, false), 'peek');
  assert.equal(mapKey(glance, true, true), 'none');
  assert.equal(mapKey(glance, false, false), 'end');
  assert.equal(mapKey(open, true, false), 'mapa');
  assert.equal(mapKey(open, false, false), 'none');
  assert.equal(mapKey(closed, false, false), 'none');
});
