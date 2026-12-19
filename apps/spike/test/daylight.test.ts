import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daylightAt, mistLife, solarMinute, sunAt } from '../src/world/daylight.ts';

const deg = (r: number): number => (r * 180) / Math.PI;

test('the sun rises in the east, stands high to the north at noon, sets in the west', () => {
  const morning = sunAt(7 * 60);
  const noon = sunAt(12 * 60);
  const evening = sunAt(17 * 60);
  // East is −X.
  assert.ok(morning.x < -0.5, `morning ${JSON.stringify(morning)}`);
  assert.ok(evening.x > 0.5);
  assert.ok(Math.abs(noon.x) < 1e-6);
  assert.ok(noon.z > 0);
  assert.ok(Math.abs(deg(Math.asin(noon.y)) - 67) < 1);
  for (const s of [morning, noon, evening]) assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - 1) < 1e-9);
});

test('the sun never goes under 12°, and the pixel look holds it low', () => {
  assert.ok(sunAt(5 * 60).y >= Math.sin((12 * Math.PI) / 180) - 1e-9);
  assert.ok(Math.abs(sunAt(12 * 60, 8, 45).y - Math.sin(Math.PI / 4)) < 1e-9);
});

test('the morning is wet and hazy, the noon dry and clear, the afternoon warmer again', () => {
  const morning = daylightAt(6 * 60 + 30);
  const noon = daylightAt(12 * 60);
  const late = daylightAt(16 * 60);
  assert.ok(morning.humidity > noon.humidity && late.humidity > noon.humidity);
  assert.ok(morning.hazeDensity > noon.hazeDensity);
  assert.ok(noon.sunIntensity > morning.sunIntensity && noon.sunIntensity > late.sunIntensity);
  // Before the first key and after the last, the ends hold.
  assert.deepEqual(daylightAt(0).haze, daylightAt(6 * 60).haze);
  assert.deepEqual(daylightAt(23 * 60).haze, daylightAt(18 * 60).haze);
});

test('the mist lasts its whole life in a wet morning and about 30 s in a dry noon', () => {
  assert.ok(mistLife(daylightAt(6 * 60).humidity) > 0.95);
  const noon = mistLife(daylightAt(12 * 60 + 30).humidity);
  assert.ok(noon > 0.35 && noon < 0.45, `noon ${noon}`);
});

test('the game day: the sun just up at 6:00, low at 16:00, set by 16:45 and night at 18:00 (owner, 19/12)', () => {
  const up = (minute: number): number => deg(Math.asin(sunAt(solarMinute(minute), 8, 90, -15, -90).y));
  assert.ok(up(6 * 60) > 0 && up(6 * 60) < 5, `${up(6 * 60)}`);
  assert.ok(up(16 * 60) > 5 && up(16 * 60) < 15, `${up(16 * 60)}`);
  assert.ok(up(16 * 60 + 45) < 0);
  assert.ok(up(18 * 60) < -15);
  assert.ok(daylightAt(18 * 60).sunIntensity < 0.2 && daylightAt(12 * 60).sunIntensity > 2.5);
});
