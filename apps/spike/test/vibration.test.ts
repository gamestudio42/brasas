/**
 * The worn airframe's shaking in the flight: at stage 0 the instructor flies
 * it out and a level pass at 5 m stays off the crop; at stage 3 the flight is
 * the same, to the bit, as with no shaking at all.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, step, bankOf, type FlightState } from '../src/game/instructor.ts';
import { defectsOf } from '../src/game/conservation.ts';
import { disturbance, joltAt } from '../src/game/vibration.ts';

const DT = 1 / 60;
const flat = (): number => 0;
const GEAR = 1.4;

/** A level pass, wings level, at `height` over flat ground, for `seconds`, shaken at `intensity`. */
function pass(height: number, seconds: number, intensity: number | null) {
  const state: FlightState = createState(0, GEAR + height, 0, 0, 64);
  const aim = { yaw: 0, pitch: 0, speed: 64 };
  let low = Infinity;
  let high = -Infinity;
  let maxBank = 0;
  for (let index = 0; index < seconds / DT; index += 1) {
    const shaken = intensity === null ? undefined : disturbance(index * DT, intensity);
    const result = step(state, aim, DT, flat, undefined, undefined, shaken);
    assert.equal(result.crashed, false, `touched the crop at t=${(index * DT).toFixed(2)}`);
    low = Math.min(low, state.position.y - GEAR);
    high = Math.max(high, state.position.y - GEAR);
    maxBank = Math.max(maxBank, Math.abs(bankOf(state)));
  }
  return { state, low, high, maxBank };
}

test('at stage 0 a level pass at 5 m is shaken but never taken to the ground in 60 s', () => {
  const { low, high, maxBank } = pass(5, 60, defectsOf(0).vibration);
  assert.ok(low > 3, `lowest ${low.toFixed(2)} m`);
  assert.ok(high < 7, `highest ${high.toFixed(2)} m`);
  // It is felt: the wings rock, a few degrees in a jolt, never a turn.
  assert.ok(maxBank > (1 * Math.PI) / 180, `bank ${((maxBank * 180) / Math.PI).toFixed(2)}°`);
  assert.ok(maxBank < (8 * Math.PI) / 180, `bank ${((maxBank * 180) / Math.PI).toFixed(2)}°`);
});

test('at stage 3 the flight is exactly the flight with no shaking', () => {
  const still = pass(5, 60, null).state;
  const stage3 = pass(5, 60, defectsOf(3).vibration).state;
  assert.deepEqual(stage3, still);
});

test('the shaking leaves no bias: over a minute it averages out', () => {
  let roll = 0;
  let pitch = 0;
  const steps = 60 / DT;
  for (let index = 0; index < steps; index += 1) {
    const d = disturbance(index * DT, 1);
    roll += d.roll * DT;
    pitch += d.pitch * DT;
  }
  // Integrated, the rates are angles: what is left after a minute is a fraction of a degree.
  assert.ok(Math.abs(roll) < 0.05, `roll ${roll}`);
  assert.ok(Math.abs(pitch) < 0.02, `pitch ${pitch}`);
});

test('a jolt comes every 3 to 8 seconds', () => {
  const starts: number[] = [];
  let was = false;
  for (let t = 0; t < 300; t += DT) {
    const on = joltAt(t).amount > 0;
    if (on && !was) starts.push(t);
    was = on;
  }
  const gaps = starts.slice(1).map((t, index) => t - starts[index]!);
  assert.ok(gaps.length > 30);
  assert.ok(Math.min(...gaps) >= 3 - 0.05 && Math.max(...gaps) <= 8 + 0.05, `gaps ${Math.min(...gaps).toFixed(2)}..${Math.max(...gaps).toFixed(2)}`);
});
