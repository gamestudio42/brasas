import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLOUD, cloudLayout, cloudShadowMap, nearestCopy, sampleShadow } from '../src/world/cloud-data.ts';

test('the same seed gives the same sky', () => {
  assert.deepEqual(cloudLayout(7), cloudLayout(7));
  assert.notDeepEqual(cloudLayout(7), cloudLayout(8));
});

test('the clouds sit in the tile, with a flat floor near the base', () => {
  for (const cloud of cloudLayout(1986)) {
    assert.ok(cloud.x >= 0 && cloud.x < CLOUD.period && cloud.z >= 0 && cloud.z < CLOUD.period);
    assert.ok(cloud.puffs.length >= 3);
    for (const puff of cloud.puffs) {
      // The bottom of every puff hangs at most a fifth of its height under the base.
      assert.ok(puff.y - puff.h >= -0.21 * puff.h);
      assert.ok(puff.r > 4 && puff.r < 400);
    }
  }
});

test('a family: a medium or big cloud, then smaller ones ahead of it downwind', () => {
  const clouds = cloudLayout(1986, 45, 1);
  const lead = clouds[0]!;
  assert.ok(lead.radius >= 150);
  const trail = clouds.slice(1, clouds.length - CLOUD.loose);
  assert.ok(trail.length >= 1);
  // From 45° the wind blows the way main.ts sets WIND: (sin 45°, −cos 45°).
  const down = { x: Math.sin(Math.PI / 4), z: -Math.cos(Math.PI / 4) };
  let last = lead.radius;
  for (const cloud of trail) {
    assert.ok(cloud.radius < last);
    last = cloud.radius;
  }
  const far = trail[trail.length - 1]!;
  const dx = nearestCopy(far.x, lead.x, CLOUD.period) - lead.x;
  const dz = nearestCopy(far.z, lead.z, CLOUD.period) - lead.z;
  assert.ok(dx * down.x + dz * down.z > 0);
});

test('about a twelfth of the ground is under a cloud shadow', () => {
  const map = cloudShadowMap(cloudLayout(1986));
  const shaded = map.filter((v) => v > 128).length / map.length;
  assert.ok(shaded > 0.05 && shaded < 0.25, `shaded ${shaded}`);
});

test('the shadow is dark under a cloud, clear far from all, and wraps across the tile', () => {
  const clouds = cloudLayout(1986);
  const map = cloudShadowMap(clouds);
  const first = clouds[0]!;
  const under = sampleShadow(map, CLOUD.map, CLOUD.period, first.x + first.puffs[0]!.x, first.z + first.puffs[0]!.z);
  assert.ok(under > 0.8, `under ${under}`);
  const x = 1234;
  const z = 4321;
  assert.equal(sampleShadow(map, CLOUD.map, CLOUD.period, x, z), sampleShadow(map, CLOUD.map, CLOUD.period, x + CLOUD.period, z - CLOUD.period));
  const clear = Array.from({ length: 200 }, (_, i) => sampleShadow(map, CLOUD.map, CLOUD.period, i * 97, i * 53)).filter((v) => v < 0.01).length;
  assert.ok(clear > 100, `clear ${clear}`);
});

test('the copy nearest the camera is within half a tile', () => {
  assert.equal(nearestCopy(7900, 100, 8000), -100);
  assert.equal(nearestCopy(100, 7900, 8000), 8100);
  assert.equal(nearestCopy(500, 400, 8000), 500);
});
