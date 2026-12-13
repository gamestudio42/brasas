/**
 * Where the pass is marked: the cells the coverage raster doses sit under the
 * aircraft's line, on both sides of the world's middle and on every heading,
 * and with a crosswind they move downwind by the drift, no more and no less.
 * The same landing point is where the smoke settles and the mist is born.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOSE_DOUBLE, DOSE_TREATED, DRAG_TIME, SWATH_HALF, doseAcross, landingOf, swathAt, swathCells, GRID_CELL, GRID_HALF, GRID_SIZE, type Landing } from '../src/game/drift.ts';

const flat = (): number => 0;
const SPEED = 56;
const HEIGHT = 5;

/**
 * Flies a straight 120 m pass at `heading` (radians, the game's: 0 north +Z,
 * π/2 toward +X) from (x, z), lays the swath from landing to landing, and
 * returns the dose-weighted mean distance of the marked cells to the right of
 * the flight line, and the landing's own offset.
 */
function pass(x: number, z: number, heading: number, wind: { x: number; z: number }) {
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  // The aircraft's right, as createState builds it.
  const rx = -Math.cos(heading);
  const rz = Math.sin(heading);
  const velocity = { x: fx * SPEED, y: 0, z: fz * SPEED };
  const landing: Landing = { x: 0, z: 0, y: 0, t: 0 };
  let last: { x: number; z: number } | null = null;
  let weight = 0;
  let sum = 0;
  let landingRight = 0;
  for (let step = 0; step <= 120; step += 1) {
    const px = x + fx * step;
    const pz = z + fz * step;
    landingOf({ x: px, y: HEIGHT, z: pz }, velocity, wind, flat, landing);
    landingRight = (landing.x - px) * rx + (landing.z - pz) * rz;
    if (last) {
      swathCells(last.x, last.z, landing.x, landing.z, (index, dose) => {
        const ix = index % GRID_SIZE;
        const iz = Math.floor(index / GRID_SIZE);
        const wx = -GRID_HALF + (ix + 0.5) * GRID_CELL;
        const wz = -GRID_HALF + (iz + 0.5) * GRID_CELL;
        sum += ((wx - x) * rx + (wz - z) * rz) * dose;
        weight += dose;
      });
    }
    last = { x: landing.x, z: landing.z };
  }
  return { cellsRight: sum / weight, landingRight, t: landing.t };
}

const HEADINGS = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, -Math.PI / 2, -Math.PI / 4];
const PLACES: [number, number][] = [
  [-300, -720],
  [1200, -300],
  [850, 400],
  [-1500, 1450],
];

test('with no wind the marked swath lies under the flight line, on every heading and both sides of x', () => {
  for (const [x, z] of PLACES) {
    for (const heading of HEADINGS) {
      const { cellsRight, landingRight } = pass(x, z, heading, { x: 0, z: 0 });
      assert.ok(Math.abs(landingRight) < 3, `landing ${landingRight.toFixed(2)} m off the line at (${x}, ${z}) heading ${heading.toFixed(2)}`);
      assert.ok(Math.abs(cellsRight) < 3, `cells ${cellsRight.toFixed(2)} m off the line at (${x}, ${z}) heading ${heading.toFixed(2)}`);
    }
  }
});

test('a crosswind moves the touchdown and the marked cells downwind by the drift', () => {
  const strength = 3.5; // m/s, about 12.6 km/h
  for (const [x, z] of PLACES) {
    for (const heading of HEADINGS) {
      // Blowing toward the aircraft's right.
      const wind = { x: -Math.cos(heading) * strength, z: Math.sin(heading) * strength };
      const { cellsRight, landingRight, t } = pass(x, z, heading, wind);
      // Across the line the droplet starts still and eases to the wind's speed.
      const expected = strength * (t - DRAG_TIME * (1 - Math.exp(-t / DRAG_TIME)));
      assert.ok(expected > 1, `a crosswind should drift the product (${expected.toFixed(2)} m)`);
      assert.ok(Math.abs(landingRight - expected) < 0.2, `landing ${landingRight.toFixed(2)} m, expected ${expected.toFixed(2)} m downwind`);
      assert.ok(Math.abs(cellsRight - expected) < 3, `cells ${cellsRight.toFixed(2)} m, expected ${expected.toFixed(2)} m downwind`);
    }
  }
});

/** The width a single pass treats (dose at or over DOSE_TREATED), m, sampled across. */
function treatedWidth(height: number, wind: number): number {
  const swath = swathAt(height, wind);
  let width = 0;
  for (let d = -20; d <= 20; d += 0.05) if (doseAcross(d, swath) >= DOSE_TREATED) width += 0.05;
  return width;
}

test('the boom height curve: thin overdose low, an even 19 m swath at 3-7 m, drift high up', () => {
  // 1-2 m: a 7-10 m stripe, an overdose in the middle.
  for (const h of [1, 1.5, 2]) {
    const s = swathAt(h, 0);
    assert.ok(2 * s.half >= 6 && 2 * s.half <= 9.5, `at ${h} m the swath is ${(2 * s.half).toFixed(1)} m`);
    assert.ok(s.peak >= DOSE_DOUBLE, `at ${h} m the middle gets ${s.peak.toFixed(2)} doses`);
  }
  // 3-7 m: the working height, 18-20 m at one even dose, nothing lost.
  for (const h of [3.5, 4, 5, 6, 7]) {
    const s = swathAt(h, 0);
    assert.ok(2 * s.half >= 18 && 2 * s.half <= 20, `at ${h} m the swath is ${(2 * s.half).toFixed(1)} m`);
    assert.ok(Math.abs(s.peak - 1) < 0.08 && s.kept === 1, `at ${h} m the dose is ${s.peak.toFixed(2)}, kept ${s.kept.toFixed(2)}`);
  }
  // 8-14 m: wider, thinner, some lost.
  const twelve = swathAt(12, 3.4);
  assert.ok(2 * twelve.half > 20 && twelve.peak < 0.8 && twelve.kept < 0.9, `12 m: ${JSON.stringify(twelve)}`);
  // From 18 m on: nearly all drift, no treated ground.
  for (const h of [18, 20, 30]) {
    assert.ok(swathAt(h, 3.4).kept < 0.1, `at ${h} m ${swathAt(h, 3.4).kept.toFixed(2)} is kept`);
    assert.equal(treatedWidth(h, 3.4), 0);
  }
});

test('the curve is smooth: no step in width, dose or loss from 0 to 30 m', () => {
  let last = swathAt(0, 3.4);
  for (let h = 0.05; h <= 30; h += 0.05) {
    const s = swathAt(h, 3.4);
    assert.ok(Math.abs(s.half - last.half) < 0.3, `width jumps at ${h.toFixed(2)} m`);
    assert.ok(Math.abs(s.peak - last.peak) < 0.15, `dose jumps at ${h.toFixed(2)} m`);
    assert.ok(Math.abs(s.kept - last.kept) < 0.02, `loss jumps at ${h.toFixed(2)} m`);
    assert.ok(s.kept <= last.kept + 1e-12, `more lands at ${h.toFixed(2)} m than lower`);
    last = s;
  }
});

test('the product is the same at every height: what lands is spread over the width it lands on', () => {
  for (const h of [1, 2, 5, 10, 14]) {
    const s = swathAt(h, 2);
    let laid = 0;
    for (let d = -30; d <= 30; d += 0.01) laid += doseAcross(d, s) * 0.01;
    assert.ok(Math.abs(laid - s.kept * 2 * SWATH_HALF) < 0.05, `at ${h} m ${laid.toFixed(2)} laid, ${(s.kept * 2 * SWATH_HALF).toFixed(2)} kept`);
  }
});

test('the wind takes more of it the higher it is sprayed', () => {
  for (const h of [12, 14, 16]) assert.ok(swathAt(h, 5).kept < swathAt(h, 0).kept, `at ${h} m the wind takes nothing`);
  assert.equal(swathAt(5, 5).kept, 1);
});

test('from any height the product lands somewhere; the swath says how much of it counts', () => {
  const velocity = { x: 0, y: 0, z: SPEED };
  const landing: Landing = { x: 0, z: 0, y: 0, t: 0 };
  landingOf({ x: 0, y: 40, z: 0 }, velocity, { x: 3, z: 0 }, flat, landing);
  assert.ok(landing.t > 5 && landing.t < 60, `from 40 m it falls in ${landing.t.toFixed(1)} s`);
  assert.ok(swathAt(39, 3).kept < 0.01);
});
