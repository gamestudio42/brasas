/**
 * The drift model: the point the coverage is painted at, and the mist born
 * at, is where a droplet integrated step by step actually reaches the crop.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOM_HALF_SPAN, CROP_ABOVE, DOSE_TREATED, DRAG_TIME, EJECT_DOWN, EJECT_OUT, SETTLE, SWATH_HALF, SWATH_RAMP, boomAdvice, doseAcross, landingOf, swathAt, type Landing } from '../src/game/drift.ts';

/** A droplet under linear drag toward the wind and its settling speed, in small Euler steps. */
function simulate(origin: { x: number; y: number; z: number }, v0: { x: number; y: number; z: number }, wind: { x: number; z: number }, groundAt: (x: number, z: number) => number) {
  const p = { ...origin };
  const v = { x: v0.x, y: v0.y - EJECT_DOWN, z: v0.z };
  const dt = 1e-4;
  for (let t = 0; t < 60; t += dt) {
    if (p.y <= groundAt(p.x, p.z) + CROP_ABOVE) return { x: p.x, z: p.z, t };
    v.x += ((wind.x - v.x) / DRAG_TIME) * dt;
    v.y += ((-SETTLE - v.y) / DRAG_TIME) * dt;
    v.z += ((wind.z - v.z) / DRAG_TIME) * dt;
    p.x += v.x * dt;
    p.y += v.y * dt;
    p.z += v.z * dt;
  }
  throw new Error('never landed');
}

const cases = [
  { name: 'flat, working height', origin: { x: 0, y: 6, z: 0 }, v: { x: 0, y: 0, z: 58 }, ground: () => 0 },
  { name: 'flat, high pass', origin: { x: 100, y: 40, z: -50 }, v: { x: 41, y: -2, z: 41 }, ground: () => 0 },
  { name: 'climbing out', origin: { x: 0, y: 25, z: 0 }, v: { x: 5, y: 8, z: 60 }, ground: () => 0 },
  {
    name: 'on a slope',
    origin: { x: 0, y: 30, z: 0 },
    v: { x: 0, y: 0, z: 62 },
    ground: (x: number, z: number) => 0.12 * z + 3 * Math.sin(x / 40),
  },
];

for (const item of cases) {
  test(`the painted point is where the droplet lands: ${item.name}`, () => {
    const wind = { x: 4.5, z: -2.5 };
    const landing: Landing = { x: 0, z: 0, y: 0, t: 0 };
    landingOf(item.origin, item.v, wind, item.ground, landing);
    const truth = simulate(item.origin, item.v, wind, item.ground);
    const miss = Math.hypot(landing.x - truth.x, landing.z - truth.z);
    assert.ok(miss < 1, `missed by ${miss.toFixed(2)} m`);
    assert.ok(Math.abs(landing.t - truth.t) < 0.05, `time off by ${(landing.t - truth.t).toFixed(3)} s`);
  });
}

test('the swath the score counts is as wide as where the boom tips land', () => {
  // Flying +Z at working height, the right wing toward -X: a droplet from the tip, pushed outward.
  const wind = { x: 0, z: 0 };
  const ground = () => 0;
  for (const height of [5, 8, 15]) {
    const centre = simulate({ x: 0, y: height, z: 0 }, { x: 0, y: 0, z: 58 }, wind, ground);
    const tip = simulate({ x: -BOOM_HALF_SPAN, y: height, z: 0 }, { x: -BOOM_HALF_SPAN * EJECT_OUT, y: 0, z: 58 }, wind, ground);
    const half = Math.abs(tip.x - centre.x);
    assert.ok(half >= BOOM_HALF_SPAN, `at ${height} m the tip lands only ${half.toFixed(2)} m out`);
    // The droplets open out and spread on landing past where the tip's centre lands, to the swath's edge.
    assert.ok(half < SWATH_HALF, `at ${height} m the tip lands ${half.toFixed(2)} m out, past the swath's ${SWATH_HALF.toFixed(2)}`);
  }
  // A useful dose out to the swath's half width, 19 m at the working height: half again the boom.
  assert.equal(doseAcross(0), 1);
  assert.ok(doseAcross(SWATH_HALF - 0.01) >= DOSE_TREATED);
  assert.ok(doseAcross(SWATH_HALF + 0.01) < DOSE_TREATED);
  assert.ok(SWATH_HALF / BOOM_HALF_SPAN >= 1.4 && SWATH_HALF / BOOM_HALF_SPAN <= 1.6);
  assert.equal(doseAcross(SWATH_HALF + SWATH_RAMP / 2), 0);
});

test('neighbouring passes one swath apart sum to one full dose, closer is a double dose at the seam', () => {
  const spacing = 2 * SWATH_HALF;
  for (let x = 0; x <= spacing; x += 0.25) {
    const sum = doseAcross(x) + doseAcross(x - spacing);
    assert.ok(Math.abs(sum - 1) < 1e-9, `at ${x} m the two passes sum to ${sum.toFixed(3)}`);
  }
  const tight = doseAcross(SWATH_HALF * 0.5) * 2;
  assert.ok(tight > 1.5, `passes half a swath apart lay ${tight.toFixed(2)} at the seam`);
});

test('the boom too high is said: at the working height nothing, at 20 m "alto", skimming "baixo"', () => {
  for (const h of [3, 5, 7, 10]) assert.equal(boomAdvice(h, swathAt(h)), null, `${h} m`);
  assert.equal(boomAdvice(20, swathAt(20)), 'alto');
  assert.equal(boomAdvice(25, swathAt(25)), 'alto');
  assert.equal(boomAdvice(1, swathAt(1)), 'baixo');
});
