/**
 * The MVP map: the axes, the contracts and the per-talhão score.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPADA_RIM,
  CONTRACTS,
  CONTRACT_FIELDS,
  FIELDS,
  RIVER_POINTS,
  STRIPS,
  fieldKey,
  insidePoints,
  km,
  onStrip,
  rimAt,
} from '../src/world/map-mvp.ts';
import { CoverageTally } from '../../../packages/kernel/src/coverage.ts';

test('north is +Z and east is −X', () => {
  assert.deepEqual(km(1, 0), { x: -1000, z: 0 });
  assert.deepEqual(km(0, 1), { x: 0, z: 1000 });
  // The town is east of the river: at the town's latitude the river has the larger x.
  const town = FIELDS.find((field) => field.kind === 11)!;
  const townX = Math.max(...town.points.map((p) => p.x));
  const river = RIVER_POINTS.find((p) => Math.abs(p.z - -1050) < 10)!;
  assert.ok(river.x > townX, 'the river runs west of the town');
});

test('the rim passes through the given points', () => {
  for (const [east, north] of CHAPADA_RIM) assert.ok(Math.abs(rimAt(-east * 1000) - north * 1000) < 1e-6);
});

test('every contract names fields that exist, and every contract field is in a contract', () => {
  const keys = new Set(CONTRACT_FIELDS.map(fieldKey));
  assert.equal(keys.size, CONTRACT_FIELDS.length, 'field keys are unique');
  assert.equal(CONTRACTS.length, 11, 'ten on the board (Boa Esperança, Schultz, Vidal, Takeda and Santa Clara come later) and the hiring test');
  const named = new Set<string>();
  for (const contract of CONTRACTS) {
    for (const key of contract.fields) {
      assert.ok(keys.has(key), `${contract.name}: ${key}`);
      named.add(key);
    }
  }
  assert.deepEqual([...named].sort(), [...keys].sort());
});

test('the talhões do not overlap one another', () => {
  for (const a of CONTRACT_FIELDS) {
    for (const b of CONTRACT_FIELDS) {
      if (a === b) continue;
      const cx = a.points.reduce((s, p) => s + p.x, 0) / a.points.length;
      const cz = a.points.reduce((s, p) => s + p.z, 0) / a.points.length;
      assert.ok(!insidePoints(b.points, cx, cz), `${fieldKey(a)} inside ${fieldKey(b)}`);
    }
  }
});

test('the strips: rolling on the centreline counts, beside it does not', () => {
  const strip = STRIPS[0]!;
  const mid = { x: (strip.from.x + strip.to.x) / 2, z: (strip.from.z + strip.to.z) / 2 };
  assert.ok(onStrip(mid.x, mid.z));
  assert.ok(!onStrip(mid.x, mid.z + 40));
  assert.ok(!onStrip(strip.to.x - 50, strip.to.z), 'past the end');
});

test('the tally: coverage and overlap per talhão, weighted by area', () => {
  // Talhão 1 has 4 cells, talhão 2 has 2; cell 0 is no talhão.
  const ids = new Uint8Array([0, 1, 1, 1, 1, 2, 2]);
  const tally = new CoverageTally(ids, 3);
  tally.addTreated(1);
  tally.addTreated(1);
  tally.addTreated(2);
  tally.addDouble(1);
  tally.addTreated(0);
  assert.equal(tally.coverage([1]), 0.5);
  assert.equal(tally.coverage([2]), 0.5);
  assert.equal(tally.coverage([1, 2]), 3 / 6);
  assert.equal(tally.overlap([1]), 0.5);
  assert.equal(tally.hectares([1, 2], 16), (6 * 16) / 10_000);
  tally.reset();
  assert.equal(tally.coverage([1, 2]), 0);
});
