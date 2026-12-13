import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cloudLayout } from '../src/world/cloud-data.ts';
import { SHOWERS, rainAround, showerStrength, showersFor, washedDose } from '../src/world/rain-data.ts';

const clouds = cloudLayout(1986);

test('a day has the same showers every time, and the days differ', () => {
  assert.deepEqual(showersFor(3, clouds), showersFor(3, clouds));
  const days = Array.from({ length: 20 }, (_, i) => JSON.stringify(showersFor(i + 1, clouds)));
  assert.ok(new Set(days).size > 15);
});

test('some days are dry, most have one to three showers in the afternoon, from big clouds', () => {
  let dry = 0;
  for (let day = 1; day <= 200; day++) {
    const showers = showersFor(day, clouds);
    if (showers.length === 0) dry += 1;
    assert.ok(showers.length <= 3);
    for (const shower of showers) {
      assert.ok(shower.start >= SHOWERS.earliest && shower.end <= SHOWERS.latest + 1e-9);
      assert.ok(clouds[shower.cloud]!.radius >= 200);
    }
  }
  assert.ok(dry > 25 && dry < 80, `dry ${dry}`);
});

test('a shower builds, rains, and dies away', () => {
  const shower = { cloud: 0, start: 800, end: 880, radius: 300 };
  assert.equal(showerStrength(shower, 790), 0);
  assert.ok(showerStrength(shower, 805) > 0 && showerStrength(shower, 805) < 1);
  assert.equal(showerStrength(shower, 840), 1);
  assert.equal(showerStrength(shower, 890), 0);
});

test('the rain is hardest under the middle of the curtain and stops at its edge', () => {
  assert.equal(rainAround(0, 300, 1), 1);
  assert.ok(rainAround(270, 300, 1) > 0 && rainAround(270, 300, 1) < 1);
  assert.equal(rainAround(300, 300, 1), 0);
  assert.equal(rainAround(0, 300, 0), 0);
});

test('spraying in the rain lays less, never nothing', () => {
  assert.equal(washedDose(0), 1);
  assert.ok(washedDose(1) > 0.4 && washedDose(1) < 0.5);
});
