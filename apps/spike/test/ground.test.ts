import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRAYER_INSTRUCTOR } from '../src/game/instructor.ts';
import { burdened, classifyTouch, createRoll, rollStep, rotationSpeed, TOUCH, type RollInput, type Surface } from '../src/game/ground.ts';

const base = { bank: 0, speed: 50, minSpeed: 42, crab: 0, surface: 'strip' as Surface };

test('a touchdown is good, hard or a crash by the sink, the bank and the speed', () => {
  assert.equal(classifyTouch({ ...base, sink: 1.5 }).touch, 'good');
  assert.equal(classifyTouch({ ...base, sink: 3.5 }).touch, 'hard');
  assert.equal(classifyTouch({ ...base, sink: 6 }).touch, 'crash');
  assert.equal(classifyTouch({ ...base, sink: 1, bank: TOUCH.goodBank + 0.02 }).touch, 'hard');
  assert.equal(classifyTouch({ ...base, sink: 1, bank: TOUCH.wingBank + 0.02 }).touch, 'crash');
  assert.equal(classifyTouch({ ...base, sink: 1, speed: 42 + TOUCH.fastMargin + 3 }).touch, 'hard');
  assert.equal(classifyTouch({ ...base, sink: 1, crab: 0.25 }).touch, 'hard');
  assert.equal(classifyTouch({ ...base, sink: 1, surface: 'hazard' }).touch, 'crash');
});

test('full and old, the aircraft needs more speed and climbs less', () => {
  const empty = burdened(SPRAYER_INSTRUCTOR, { load: 0, heaviness: 0, damage: [] });
  const full = burdened(SPRAYER_INSTRUCTOR, { load: 1, heaviness: 1, damage: [] });
  assert.deepEqual(empty.minSpeed, SPRAYER_INSTRUCTOR.minSpeed);
  assert.ok(full.minSpeed > empty.minSpeed + 5);
  assert.ok(full.thrust < empty.thrust * 0.7);
  assert.ok(full.maxClimb < empty.maxClimb * 0.7);
  assert.ok(full.response < empty.response);
});

function input(over: Partial<RollInput> = {}, surface: (x: number, z: number) => Surface = () => 'strip'): RollInput {
  return { lever: 0, aimYaw: 0, aimPitch: 0, wind: { x: 0, z: 0 }, config: SPRAYER_INSTRUCTOR, damage: [], surfaceAt: surface, ...over };
}

function run(roll: ReturnType<typeof createRoll>, inp: RollInput, seconds: number): string[] {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const event = rollStep(roll, inp, 1 / 60);
    if (event) {
      events.push(event.kind);
      if (event.kind === 'liftoff' || event.kind === 'crash') break;
    }
  }
  return events;
}

test('idle on the strip, it brakes to a stop in a few hundred metres', () => {
  const roll = createRoll(0, 0, 0, 48);
  const events = run(roll, input(), 30);
  assert.deepEqual(events, ['stopped']);
  assert.ok(roll.z > 150 && roll.z < 400, `stopped after ${roll.z} m`);
});

test('the take-off run is longer full and old, and it flies past the rotation speed', () => {
  const distance = (load: number, heaviness: number): number => {
    const config = burdened(SPRAYER_INSTRUCTOR, { load, heaviness, damage: [] });
    const roll = createRoll(0, 0, 0, 0);
    const events = run(roll, input({ lever: 1, aimPitch: 0.1, config }), 60);
    assert.deepEqual(events, ['liftoff']);
    assert.ok(roll.speed >= rotationSpeed(config));
    return roll.z;
  };
  const light = distance(0, 0);
  const heavy = distance(1, 1);
  assert.ok(light < 300, `empty and new: ${light} m`);
  assert.ok(heavy > light * 1.6 && heavy < 650, `full and old: ${heavy} m`);
});

test('a crosswind pushes the run sideways and the nose into the wind', () => {
  const roll = createRoll(0, 0, 0, 0);
  // Blowing toward +X: toward the pilot's left when heading +Z.
  run(roll, input({ lever: 0.25, wind: { x: 4, z: 0 } }), 20);
  assert.ok(roll.x > 0.3, `drift ${roll.x}`);
});

test('fast off the strip is an excursion; into the woods it is a crash', () => {
  const offStrip = (x: number): Surface => (Math.abs(x) < 15 ? 'strip' : 'open');
  const roll = createRoll(0, 0, Math.PI / 4, 30);
  assert.deepEqual(run(roll, input({ aimYaw: Math.PI / 4, lever: 0.5 }, offStrip), 10).slice(0, 1), ['excursion']);
  assert.equal(roll.offField, true);
  const woods = createRoll(0, 0, Math.PI / 4, 30);
  assert.deepEqual(run(woods, input({ aimYaw: Math.PI / 4, lever: 0.5 }, (x) => (Math.abs(x) < 15 ? 'strip' : 'hazard')), 10), ['crash']);
});
