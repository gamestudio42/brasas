/** The end of the day: landed in time, nothing; still out at 16:20, a forced landing and its bill. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY_AUTOLAND, DAY_END, DAY_START, FORCED_LANDING_COST, dayEnd, workDoneAfterContract } from '../src/game/day.ts';

test('before 16:20 the day runs', () => {
  assert.equal(dayEnd({ minutes: DAY_END - 1, inHangar: false, parkedAtBase: false }).kind, 'running');
});

test('landed and stopped by 16:20: nothing happens', () => {
  assert.equal(dayEnd({ minutes: DAY_END, inHangar: true, parkedAtBase: false }).kind, 'parked');
  assert.equal(dayEnd({ minutes: DAY_END + 5, inHangar: false, parkedAtBase: true }).kind, 'parked');
});

test('still flying at 16:20: the cabin smokes; at 16:30 it lands itself, with its bill', () => {
  assert.deepEqual(dayEnd({ minutes: DAY_END, inHangar: false, parkedAtBase: false }), { kind: 'smoke' });
  assert.deepEqual(dayEnd({ minutes: DAY_AUTOLAND - 1, inHangar: false, parkedAtBase: false }), { kind: 'smoke' });
  assert.deepEqual(dayEnd({ minutes: DAY_AUTOLAND, inHangar: false, parkedAtBase: false }), { kind: 'forced', cost: FORCED_LANDING_COST });
  assert.deepEqual(dayEnd({ minutes: DAY_AUTOLAND - 1, inHangar: false, parkedAtBase: true }), { kind: 'parked' });
});

test('a contract done in the morning leaves time for another; from noon the day\'s work is over', () => {
  assert.equal(workDoneAfterContract(DAY_START + 90), false);
  assert.equal(workDoneAfterContract(11 * 60 + 59), false);
  assert.equal(workDoneAfterContract(12 * 60), true);
  assert.equal(workDoneAfterContract(15 * 60), true);
});
