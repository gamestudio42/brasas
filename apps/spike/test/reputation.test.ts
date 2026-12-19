import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterAbandoned, afterContract, afterMission, farmsCalling, halfDone, readPoints, starRow, starsOf } from '../src/game/reputation.ts';
import { readCampaign, newCampaign } from '../src/game/campaign.ts';
import { serviceFor } from '../src/game/season-orders.ts';
import { CONTRACTS, SENSITIVE_PATCHES, STRIPS, CONTRACT_FIELDS, fieldKey, km } from '../src/world/map-mvp.ts';

test('the stars: one every 20 points, five at most', () => {
  assert.equal(starsOf(0), 0);
  assert.equal(starsOf(59), 2);
  assert.equal(starsOf(100), 5);
  assert.equal(starsOf(400), 5);
  assert.equal(starRow(65), '★★★☆☆');
});

test('the name rises with clean work and does not fall for a little', () => {
  assert.equal(afterContract(10, 0.96), 18);
  assert.equal(afterContract(10, 0.9), 15);
  assert.equal(afterContract(10, 0.75), 12);
  assert.equal(afterContract(10, 0.4), 10, 'a poor job only holds it');
  assert.equal(afterMission(10, false), 10, 'a lost side job costs nothing');
  assert.equal(afterMission(10, true), 14);
  assert.equal(afterAbandoned(10), 4, 'an order left half done is a real fall');
  assert.equal(afterAbandoned(2), 0);
  assert.equal(afterContract(99, 1), 100);
  assert.ok(halfDone(0.5) && !halfDone(0.05) && !halfDone(0.95));
});

test('Seu Takeda phones at 3 stars from the 2nd season, the Mouras at 4 in act 3, each once', () => {
  assert.deepEqual(farmsCalling(59, 2, []), []);
  assert.deepEqual(farmsCalling(60, 1, []), [], 'not in the 1st season');
  assert.deepEqual(farmsCalling(60, 2, []), ['takeda']);
  assert.deepEqual(farmsCalling(80, 2, ['takeda']), [], 'Santa Clara waits for act 3');
  assert.deepEqual(farmsCalling(80, 3, ['takeda']), ['santaclara']);
  assert.deepEqual(farmsCalling(100, 3, ['takeda', 'santaclara']), []);
});

test('the name is kept in the save; an older save gets about what its screens earned', () => {
  assert.equal(newCampaign().name, 0);
  assert.equal(readCampaign({ ...newCampaign(), name: 42 }).name, 42);
  assert.equal(readCampaign({ ...newCampaign(), name: 500 }).name, 100);
  assert.equal(readPoints(undefined, 14), 50);
  assert.equal(readPoints(undefined, 2), 0);
});

test('act 3\'s farms: Takeda\'s small plots by the horta, Santa Clara far up with its own short strip', () => {
  const takeda = CONTRACTS.findIndex((c) => c.fields.includes('takeda/T1'));
  const santa = CONTRACTS.findIndex((c) => c.fields.includes('santaclara/A'));
  assert.ok(takeda > 0 && santa > 0);
  assert.ok(serviceFor(takeda, 6), 'Takeda asks in the off-season');
  assert.equal(serviceFor(takeda, 12), null);
  assert.ok(serviceFor(santa, 1)!.rate > serviceFor(0, 1)!.rate, 'Santa Clara pays more for the trip');
  assert.equal(serviceFor(santa, 6), null);
  assert.equal(SENSITIVE_PATCHES.length, 2);
  const strip = STRIPS.find((s) => s.name === 'Santa Clara')!;
  const length = Math.hypot(strip.to.x - strip.from.x, strip.to.z - strip.from.z);
  assert.ok(length > 380 && length < 460, 'short, but the Seriema fits');
  const hangar = km(-0.5, -1.42);
  const far = CONTRACT_FIELDS.filter((f) => fieldKey(f).startsWith('santaclara/'));
  for (const field of far) for (const p of field.points) assert.ok(Math.hypot(p.x - hangar.x, p.z - hangar.z) > 2800, 'the farthest from the hangar');
});
