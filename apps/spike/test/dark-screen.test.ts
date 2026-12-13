import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DARK_SKIP_AFTER, darkSkippable, stillDark } from '../src/game/dark-screen.ts';

test('the dark screen lifts by itself on the wall clock', () => {
  assert.equal(stillDark(100, 100, 5), true);
  assert.equal(stillDark(104.9, 100, 5), true);
  assert.equal(stillDark(105, 100, 5), false);
});

test('a press lifts it, but not the instant it falls', () => {
  assert.equal(darkSkippable(0.1, 0, 5), false);
  assert.equal(darkSkippable(DARK_SKIP_AFTER, 0, 5), true);
  assert.equal(darkSkippable(6, 0, 5), false);
});
