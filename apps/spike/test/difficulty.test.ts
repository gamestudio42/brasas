/**
 * The difficulty (owner, 16/12): PIÁ moves the green band to 5-10 m and keeps the swath whole there; PILOTO is the
 * band as it was, 3-7 m. A player saved before it keeps the assistance's choice.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOSE_TREATED, IDEAL_HIGH, IDEAL_LOW, bandText, setDifficultyBand, swathAt } from '../src/game/drift.ts';
import { readSettings } from '../src/game/settings.ts';

const store = (value: unknown): Pick<Storage, 'getItem'> => ({ getItem: () => (value === null ? null : JSON.stringify(value)) });

test('PIÁ: green 5-10 m, and the swath whole at 10 m; PILOTO: 3-7 m', () => {
  setDifficultyBand('pia');
  assert.deepEqual([IDEAL_LOW, IDEAL_HIGH, bandText()], [5, 10, '5-10']);
  for (const h of [5, 7.5, 10]) assert.ok(swathAt(h).peak >= 0.95 && swathAt(h).kept > 0.95, `at ${h} m`);
  // Lower than the green still sprays (only the colour says it is off): the product opens the same.
  assert.ok(swathAt(3.5).peak >= DOSE_TREATED);
  setDifficultyBand('piloto');
  assert.deepEqual([IDEAL_LOW, IDEAL_HIGH, bandText()], [3, 7, '3-7']);
  assert.ok(swathAt(10).peak < swathAt(7).peak, 'over the green the swath thins out');
});

test('the difficulty: PIÁ by default; saved before it, the assistance off was PILOTO', () => {
  assert.equal(readSettings(store(null)).difficulty, 'pia');
  assert.equal(readSettings(store({ assist: true })).difficulty, 'pia');
  assert.equal(readSettings(store({ assist: false })).difficulty, 'piloto');
  assert.equal(readSettings(store({ assist: true, difficulty: 'piloto' })).difficulty, 'piloto');
});
