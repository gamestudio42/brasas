import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barReading, ledColour, LEDS_SIDE } from '../src/game/light-bar.ts';

// A line along north (+Z) at x = 10: across is +X, the swath's middle 10 m from x = 0.
const line = { a: { x: 0, z: 0 }, n: { x: 1, z: 0 }, d: 10, band: 2, bands: 9 };

test('on the line the green LED is lit, and the label counts from 1', () => {
  const r = barReading(line, 10, 50, 0)!;
  assert.equal(r.led, 0);
  assert.equal(r.label, 'FAIXA 3/9');
});

test('the light is on the side the line is (steer toward it)', () => {
  // Flying north the pilot's right is −X (east): the line at x = 10 from x = 16 is to the right.
  assert.ok(barReading(line, 16, 0, 0)!.led > 0);
  assert.ok(barReading(line, 4, 0, 0)!.led < 0);
  // Flying south it flips.
  assert.ok(barReading(line, 16, 0, Math.PI)!.led < 0);
});

test('far off it pegs at the last LED, and out of reach it goes dark', () => {
  assert.equal(barReading(line, 60, 0, 0)!.led, LEDS_SIDE);
  assert.equal(barReading(line, 1000, 0, 0), null);
  assert.equal(barReading(null, 0, 0, 0), null);
});

test('green in the middle, amber near, red out', () => {
  assert.equal(ledColour(0), 'green');
  assert.equal(ledColour(-2), 'amber');
  assert.equal(ledColour(5), 'red');
});
