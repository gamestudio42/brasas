import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRE_CELL, SPREAD_NORTH, burningCount, cellCentre, missionsOn, newFire, stepFire, wet } from '../src/game/missions.ts';
import { gameDate } from '../src/game/campaign.ts';

test('the parcel every third day; the fire only on dry days of July to September', () => {
  assert.ok(missionsOn(3).some((one) => one.kind === 'remedio'));
  assert.ok(!missionsOn(4).some((one) => one.kind === 'remedio'));
  for (let day = 1; day < 120; day += 1) {
    const fire = missionsOn(day).some((one) => one.kind === 'queimada');
    if (fire) assert.ok([7, 8, 9].includes(gameDate(day).month), `${day}`);
  }
  assert.ok(Array.from({ length: 120 }, (_, n) => n + 1).some((day) => missionsOn(day).some((one) => one.kind === 'queimada')));
});

test('left alone, the fire runs north and reaches the trees', () => {
  const fire = newFire(0, 0, 16, 15);
  assert.ok(burningCount(fire) > 0);
  let seconds = 0;
  while (!fire.lost && seconds < 1000) {
    stepFire(fire, 0.5);
    seconds += 0.5;
  }
  assert.ok(fire.lost);
  assert.ok(seconds > 14 * SPREAD_NORTH * 0.9, `${seconds}`);
});

test('water on it and ahead of it puts it out', () => {
  const fire = newFire(0, 0, 16, 15);
  for (let i = 0; i < fire.cols * 2; i += 1) {
    const p = cellCentre(fire, i);
    wet(fire, p.x, p.z, FIRE_CELL);
  }
  stepFire(fire, 1);
  assert.equal(fire.out, true);
  assert.equal(fire.lost, false);
});

test('the new notes: strayed cattle in the dry months, a photo now and then, the flood in the rains', async () => {
  const { gameDate } = await import('../src/game/campaign.ts');
  const { ENCHENTE_AT, FIELDS, insidePoints } = { ...(await import('../src/game/missions.ts')), ...(await import('../src/world/map-mvp.ts')) };
  const days = Array.from({ length: 400 }, (_, n) => n + 1);
  for (const kind of ['gado', 'foto', 'enchente'] as const) assert.ok(days.some((day) => missionsOn(day).some((one) => one.kind === kind)), kind);
  for (const day of days) {
    const month = gameDate(day).month;
    const kinds = missionsOn(day).map((one) => one.kind);
    assert.ok(kinds.length <= 3, `day ${day}: three notes at most`);
    if (kinds.includes('enchente')) assert.ok([12, 1, 2].includes(month), `day ${day}: a flood in month ${month}`);
    if (kinds.includes('gado')) assert.ok(month >= 5 && month <= 10, `day ${day}: cattle in month ${month}`);
  }
  // The flooded house is in no field.
  for (const field of FIELDS) assert.ok(!insidePoints(field.points, ENCHENTE_AT.x, ENCHENTE_AT.z), `the house in ${field.farm}`);
});

test('the photo, the herd and the drop: where and how high', async () => {
  const { FOTO_FARMS, photoTaken, herdFound, gadoSpotFor, dropHits, ENCHENTE_AT } = await import('../src/game/missions.ts');
  const mark = FOTO_FARMS[0]!.marks[0]!;
  assert.ok(photoTaken(mark, mark.x + 20, mark.z, 200, 0.05));
  assert.ok(!photoTaken(mark, mark.x, mark.z, 60, 0), 'too low');
  assert.ok(!photoTaken(mark, mark.x, mark.z, 200, 0.5), 'banked');
  const herd = gadoSpotFor(9);
  assert.ok(herdFound(9, herd.x + 30, herd.z, 40));
  assert.ok(!herdFound(9, herd.x, herd.z, 200), 'too high to see them');
  assert.ok(dropHits(ENCHENTE_AT.x, ENCHENTE_AT.z + 10, 25));
  assert.ok(!dropHits(ENCHENTE_AT.x + 100, ENCHENTE_AT.z, 25));
});
