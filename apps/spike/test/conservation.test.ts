/**
 * The aircraft's state of conservation: any stored value comes back a stage,
 * and the faults only ease as the aircraft is mended.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSERVATION_START, defectsOf, toConservation, type Conservation } from '../src/game/conservation.ts';

test('a stored value is read as a stage, 0..3', () => {
  assert.equal(toConservation('2'), 2);
  assert.equal(toConservation(3.4), 3);
  assert.equal(toConservation(9), 3);
  assert.equal(toConservation(-1), 0);
  assert.equal(toConservation(null), CONSERVATION_START);
  assert.equal(toConservation('lixo'), CONSERVATION_START);
});

test('a new game starts with the aircraft at its worst', () => {
  assert.equal(CONSERVATION_START, 0);
});

test('every fault eases stage by stage, and the new aircraft has none', () => {
  const stages: Conservation[] = [0, 1, 2, 3];
  for (const key of ['needleShake', 'lampDropout', 'radioStatic', 'wear'] as const) {
    for (let stage = 1; stage < 4; stage += 1) {
      assert.ok(defectsOf(stages[stage]!)[key] <= defectsOf(stages[stage - 1]!)[key], `${key} at ${stage}`);
    }
    assert.equal(defectsOf(3)[key], 0, key);
  }
  assert.equal(defectsOf(0).smoke, true);
  assert.equal(defectsOf(3).smoke, false);
});

test('the hopper grows as the aircraft is mended: 26 s old, 40 s new', () => {
  assert.deepEqual([0, 1, 2, 3].map((stage) => defectsOf(stage as 0 | 1 | 2 | 3).tankSeconds), [26, 31, 36, 40]);
});
