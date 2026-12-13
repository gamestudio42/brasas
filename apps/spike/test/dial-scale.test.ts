import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIAL_SWEEP, RADIO_COARSE_MAX, RADIO_FINE_MAX, coarseFraction, dialAngle, fineFraction } from '../src/game/dial-scale.ts';

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

test('the long needle: the green 3 to 7 m takes twice the old 36 degrees', () => {
  const green = dialAngle(fineFraction(7)) - dialAngle(fineFraction(3));
  assert.ok(green >= 72 - 1e-9, `green ${green}`);
  assert.equal(dialAngle(fineFraction(0)), -DIAL_SWEEP / 2);
  assert.ok(fineFraction(1) < fineFraction(5) && fineFraction(5) < fineFraction(15));
});

test('over its scale the long needle rests on the stop', () => {
  assert.equal(fineFraction(RADIO_FINE_MAX), 1);
  assert.equal(dialAngle(fineFraction(95)), DIAL_SWEEP / 2);
  assert.ok(DIAL_SWEEP / 2 <= 110);
});

test('the short needle rests until the long one is on its stop, then turns to 300 m', () => {
  assert.equal(coarseFraction(1), 0);
  assert.equal(coarseFraction(RADIO_FINE_MAX), 0);
  assert.ok(near(coarseFraction(95), (95 - RADIO_FINE_MAX) / (RADIO_COARSE_MAX - RADIO_FINE_MAX)));
  assert.ok(coarseFraction(250) > coarseFraction(95));
  assert.equal(coarseFraction(400), 1);
});
