/**
 * The acceptance criteria of docs/DECISAO-voo.md, in code: the instructor
 * alone, over flat and rolling ground, no Three.js and no browser.
 *
 *   node --experimental-strip-types --test 'apps/spike/test/*.test.ts'
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bankOf,
  createState,
  headingOf,
  step,
  wrapAngle,
  pitchOf,
  SPRAYER_INSTRUCTOR,
  type Aim,
  type Override,
  type FlightState,
} from '../src/game/instructor.ts';

const DT = 1 / 60;
const flat = (): number => 0;
const hills = (x: number, z: number): number => 30 + Math.sin(x / 400) * 25 + Math.cos(z / 350) * 20;
const deg = (radians: number): number => (radians * 180) / Math.PI;
const rad = (degrees: number): number => (degrees * Math.PI) / 180;

function fly(state: FlightState, aim: Aim, seconds: number, ground = flat, each?: (s: FlightState, t: number) => void): void {
  for (let index = 0; index < seconds / DT; index += 1) {
    const result = step(state, aim, DT, ground);
    assert.equal(result.crashed, false, `crashed at t=${(index * DT).toFixed(2)}`);
    each?.(state, index * DT);
  }
}

test('level flight holds altitude, speed and wings level', () => {
  const state = createState(0, 150, 0, 0, 64);
  fly(state, { yaw: 0, pitch: 0, speed: 64 }, 30);
  assert.ok(Math.abs(state.position.y - 150) < 3, `altitude ${state.position.y}`);
  assert.ok(Math.abs(state.speed - 64) < 1, `speed ${state.speed}`);
  assert.ok(Math.abs(bankOf(state)) < 0.01);
});

test('a 90 degree turn to the right banks right, arrives without overshoot and levels', () => {
  const state = createState(0, 150, 0, 0, 64);
  // Right is toward -X: the heading goes down.
  const aim: Aim = { yaw: -Math.PI / 2, pitch: 0, speed: 64 };
  let maxBank = 0;
  let overshoot = 0;
  let sawRightBank = false;
  fly(state, aim, 20, flat, (s) => {
    const bank = bankOf(s);
    maxBank = Math.max(maxBank, Math.abs(bank));
    if (bank > 0.2) sawRightBank = true;
    overshoot = Math.max(overshoot, wrapAngle(aim.yaw - headingOf(s)));
  });
  assert.ok(sawRightBank, 'a right turn banks the right wing down');
  assert.ok(deg(maxBank) <= deg(SPRAYER_INSTRUCTOR.maxBank) + 5, `bank ${deg(maxBank)}`);
  assert.ok(deg(overshoot) < 3, `overshoot ${deg(overshoot)} degrees`);
  assert.ok(Math.abs(deg(wrapAngle(aim.yaw - headingOf(state)))) < 1, 'on the new heading');
  assert.ok(Math.abs(bankOf(state)) < 0.02, 'wings level at the end');
  assert.ok(Math.abs(state.position.y - 150) < 6, `altitude kept in the turn: ${state.position.y}`);
});

test('a 180 degree turn takes the time of a steep coordinated turn, not a pivot', () => {
  const state = createState(0, 150, 0, 0, 64);
  const aim: Aim = { yaw: rad(179), pitch: 0, speed: 64 };
  let arrived = -1;
  fly(state, aim, 30, flat, (s, t) => {
    if (arrived < 0 && Math.abs(wrapAngle(aim.yaw - headingOf(s))) < rad(2)) arrived = t;
  });
  // At 60 degrees of bank and 64 m/s the turn runs near 15 deg/s.
  assert.ok(arrived > 9 && arrived < 18, `arrived after ${arrived.toFixed(1)} s`);
});

test('a small correction stays gentle', () => {
  const state = createState(0, 150, 0, 0, 64);
  let maxBank = 0;
  fly(state, { yaw: rad(-5), pitch: 0, speed: 64 }, 8, flat, (s) => {
    maxBank = Math.max(maxBank, Math.abs(bankOf(s)));
  });
  assert.ok(deg(maxBank) < 30, `bank ${deg(maxBank)}`);
  assert.ok(Math.abs(deg(wrapAngle(rad(-5) - headingOf(state)))) < 1);
});

test('wings level in under 3 seconds once the aim is put on the nose', () => {
  const state = createState(0, 150, 0, 0, 64);
  const aim: Aim = { yaw: Math.PI * 0.9, pitch: 0, speed: 64 };
  fly(state, aim, 4);
  assert.ok(Math.abs(bankOf(state)) > 0.8);
  aim.yaw = headingOf(state);
  let levelAt = -1;
  fly(state, aim, 5, flat, (s, t) => {
    if (levelAt < 0 && Math.abs(bankOf(s)) < 0.05) levelAt = t;
  });
  assert.ok(levelAt >= 0 && levelAt < 3, `level after ${levelAt} s`);
});

test('pointed at the ground, it flies into it: no floor saves the pilot', () => {
  const state = createState(0, 120, 0, 0.3, 64);
  const aim: Aim = { yaw: 0.3, pitch: -1, speed: 82 };
  let crashed = false;
  for (let index = 0; index < 60 * 60 && !crashed; index += 1) {
    crashed = step(state, aim, DT, hills).crashed;
  }
  assert.ok(crashed, 'it reached the ground');
});

test('level flight low over the ground does not crash', () => {
  const state = createState(0, 8, 0, 0, 64);
  fly(state, { yaw: 0, pitch: 0, speed: 64 }, 20);
  assert.ok(state.position.y > 4, `altitude ${state.position.y}`);
});

test('a long climb lowers the nose before the wing gets slow, and never stalls', () => {
  const state = createState(0, 150, 0, 0, 50);
  let slowest = Infinity;
  fly(state, { yaw: 0, pitch: 1, speed: 48 }, 60, flat, (s) => {
    slowest = Math.min(slowest, s.speed);
  });
  assert.ok(slowest >= SPRAYER_INSTRUCTOR.minSpeed - 1, `slowest ${slowest.toFixed(1)} m/s`);
  assert.ok(state.position.y > 150, 'still climbed');
});

test('climbing makes the engine work, diving lets it rest', () => {
  const climbing = createState(0, 300, 0, 0, 64);
  fly(climbing, { yaw: 0, pitch: 0.2, speed: 64 }, 6);
  const diving = createState(0, 600, 0, 0, 64);
  fly(diving, { yaw: 0, pitch: -0.18, speed: 64 }, 6);
  assert.ok(climbing.throttle > diving.throttle);
});

// The keys on the stick (Override): a hand over the instructor, War Thunder style.
// The keys never move the aim: it stays where the mouse left it.

function hold(state: FlightState, aim: Aim, hand: Override, seconds: number, each?: (s: FlightState) => void, ground = flat): void {
  for (let index = 0; index < seconds / DT; index += 1) {
    const result = step(state, aim, DT, ground, SPRAYER_INSTRUCTOR, hand);
    assert.equal(result.crashed, false, `crashed holding ${JSON.stringify(hand)}`);
    each?.(state);
  }
}

test('holding D rolls right, past what the instructor would bank', () => {
  const state = createState(0, 300, 0, 0, 64);
  const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
  let rate = 0;
  hold(state, aim, { roll: 1 }, 1.1, (s) => {
    rate = Math.max(rate, s.rollRate);
  });
  assert.ok(bankOf(state) > SPRAYER_INSTRUCTOR.maxBank, `bank ${deg(bankOf(state)).toFixed(0)} degrees`);
  assert.ok(rate > SPRAYER_INSTRUCTOR.maxRollRate * 0.9, `roll rate ${rate.toFixed(2)}`);
});

test('holding D long enough is a barrel roll: more than 360 degrees, and the aim does not move', () => {
  const state = createState(0, 300, 0, 0, 64);
  const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
  let rolled = 0;
  let last = bankOf(state);
  hold(state, aim, { roll: 1 }, 4.5, (s) => {
    const bank = bankOf(s);
    rolled += wrapAngle(bank - last);
    last = bank;
  });
  assert.ok(deg(rolled) > 360, `rolled ${deg(rolled).toFixed(0)} degrees`);
  assert.deepEqual(aim, { yaw: 0, pitch: 0, speed: 64 });
});

test('let go inverted at 150 m: rolls back the short way and returns to the aim without hitting the ground', () => {
  for (const seconds of [1.5, 1.85, 2.2]) {
    const state = createState(0, 150, 0, 0, 64);
    const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
    hold(state, aim, { roll: 1 }, seconds);
    const start = bankOf(state);
    assert.ok(Math.abs(start) > rad(100), `let go at ${deg(start).toFixed(0)} degrees`);
    // The way back: the short way, never more than half a turn, and no dithering while inverted.
    let rolled = 0;
    let last = start;
    let reversals = 0;
    let lastSign = 0;
    let lowest = Infinity;
    fly(state, aim, 8, flat, (s) => {
      const bank = bankOf(s);
      const delta = wrapAngle(bank - last);
      rolled += delta;
      last = bank;
      const sign = Math.abs(s.rollRate) > 0.3 ? Math.sign(s.rollRate) : 0;
      // Inverted, it picks a way and keeps to it: no dithering upside down.
      if (sign !== 0 && lastSign !== 0 && sign !== lastSign && Math.abs(bank) > rad(90) && Math.abs(wrapAngle(bank - start)) > rad(15)) reversals += 1;
      if (sign !== 0) lastSign = sign;
      lowest = Math.min(lowest, s.position.y);
    });
    assert.ok(Math.abs(rolled) < Math.PI + rad(10), `rolled ${deg(rolled).toFixed(0)} degrees to get back from ${deg(start).toFixed(0)}`);
    assert.equal(reversals, 0, `the roll reversed letting go at ${deg(start).toFixed(0)}`);
    assert.ok(Math.abs(bankOf(state)) < rad(2), `wings level: ${deg(bankOf(state)).toFixed(1)}`);
    assert.ok(Math.abs(deg(wrapAngle(headingOf(state)))) < 6, `back on the aim: heading ${deg(headingOf(state)).toFixed(1)}`);
    assert.ok(lowest > 60, `got down to ${lowest.toFixed(0)} m`);
  }
});

test('the keys never move the aim; let go, the aircraft flies back to it without a wild overshoot', () => {
  const state = createState(0, 300, 0, 0, 64);
  const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
  // Bank right on the keys and hold the bank: the nose swings off the aim.
  hold(state, aim, { roll: 1 }, 0.4);
  hold(state, aim, { roll: 0 }, 2);
  assert.deepEqual(aim, { yaw: 0, pitch: 0, speed: 64 });
  const away = headingOf(state);
  assert.ok(Math.abs(deg(away)) > 10, `the keys turned it ${deg(away).toFixed(0)} degrees`);
  let overshoot = 0;
  fly(state, aim, 12, flat, (s) => {
    // The aim is at 0; past it is the other side of the start.
    if (Math.sign(headingOf(s)) !== Math.sign(away)) overshoot = Math.max(overshoot, Math.abs(headingOf(s)));
  });
  assert.ok(Math.abs(deg(wrapAngle(headingOf(state)))) < 1, `back on the aim: ${deg(headingOf(state)).toFixed(1)}`);
  assert.ok(deg(overshoot) < 5, `overshot by ${deg(overshoot).toFixed(1)} degrees`);
  assert.ok(Math.abs(bankOf(state)) < 0.02, 'wings level');
});

test('holding S raises the nose, W lowers it, inside the g limit', () => {
  for (const [pitch, sign] of [[1, 1], [-1, -1]] as const) {
    const state = createState(0, 300, 0, 0, 64);
    const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
    let load = 0;
    hold(state, aim, { pitch }, 1, (s) => {
      load = Math.max(load, (s.pitchRate * s.speed) / 9.81);
    });
    assert.ok(pitchOf(state) * sign > rad(10), `pitch ${deg(pitchOf(state)).toFixed(0)} for ${pitch}`);
    assert.ok(load <= SPRAYER_INSTRUCTOR.maxG + 0.05, `pulled ${load.toFixed(2)} g`);
  }
});

test('Q and E yaw the nose on the rudder and turn a little, without rolling over', () => {
  const state = createState(0, 300, 0, 0, 64);
  const aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
  hold(state, aim, { yaw: 1 }, 2);
  // Nose right takes the heading down.
  assert.ok(deg(headingOf(state)) < -15, `heading ${deg(headingOf(state)).toFixed(0)}`);
  assert.ok(Math.abs(bankOf(state)) < SPRAYER_INSTRUCTOR.maxBank, `bank ${deg(bankOf(state)).toFixed(0)}`);
});

test('without an override, the step is the same as before', () => {
  const a = createState(0, 150, 0, 0, 64);
  const b = createState(0, 150, 0, 0, 64);
  const aim: Aim = { yaw: -1.2, pitch: 0.2, speed: 70 };
  for (let index = 0; index < 600; index += 1) {
    step(a, aim, DT, hills);
    step(b, aim, DT, hills, SPRAYER_INSTRUCTOR, {});
  }
  assert.deepEqual(a, b);
});

test('wrapAngle brings any angle into [-π, π], and a broken one to 0 without hanging', () => {
  const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
  near(wrapAngle(0.5), 0.5);
  near(wrapAngle(Math.PI), Math.PI);
  near(wrapAngle(3 * Math.PI + 0.25), -Math.PI + 0.25);
  near(wrapAngle(-5 * Math.PI - 0.25), Math.PI - 0.25);
  near(wrapAngle(1000), Math.atan2(Math.sin(1000), Math.cos(1000)));
  assert.equal(wrapAngle(Infinity), 0);
  assert.equal(wrapAngle(-Infinity), 0);
  assert.equal(wrapAngle(Number.NaN), 0);
});

test('with the engine dead there is no throttle, and the glide comes down', () => {
  const state = createState(0, 150, 0, 0, 64);
  const aim: Aim = { yaw: 0, pitch: -0.1, speed: 64 };
  for (let index = 0; index < 20 / DT; index += 1) step(state, aim, DT, flat, SPRAYER_INSTRUCTOR, undefined, undefined, true);
  assert.equal(state.throttle, 0);
  assert.ok(state.position.y < 120, `${state.position.y}`);
});
