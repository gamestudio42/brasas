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
