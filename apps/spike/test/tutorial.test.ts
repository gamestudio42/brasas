import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL, Tutorial, type TutorialState } from '../src/game/tutorial.ts';
import { plainText } from '../src/game/key-marks.ts';

const parked: TutorialState = { onGround: true, speed: 0, height: 0, lever: 0, coverage: 0, toPlot: 900, passed: false, looked: true, engineOn: true };

test('every line fits the radio', () => {
  for (const step of TUTORIAL) for (const line of step.lines) assert.ok(plainText(line).length <= 26, `${step.id}: ${line}`);
});

test('the flight goes step by step, from the strip to the hangar', () => {
  const tutorial = new Tutorial();
  const seen: string[] = [];
  const run = (state: TutorialState, seconds = 1): void => {
    for (let t = 0; t < seconds; t += 0.5) {
      const step = tutorial.update(0.5, state);
      if (step) seen.push(step.id);
    }
  };
  run({ ...parked, looked: false, engineOn: false }, 10);
  run({ ...parked, engineOn: false });
  run(parked);
  run({ ...parked, lever: 1 });
  run({ ...parked, onGround: false, speed: 30, height: 20, lever: 1 });
  run({ ...parked, onGround: false, speed: 40, height: 50, lever: 1 });
  run({ ...parked, onGround: false, speed: 40, height: 40, toPlot: 300 });
  run({ ...parked, onGround: false, speed: 40, height: 5, toPlot: 100 });
  run({ ...parked, onGround: false, speed: 40, height: 5, toPlot: 50, coverage: 0.1 });
  run({ ...parked, onGround: false, speed: 40, height: 5, toPlot: 50, coverage: 0.6 });
  run({ ...parked, onGround: false, speed: 40, height: 30, toPlot: 400, coverage: 0.9, passed: true });
  run({ ...parked, speed: 3, coverage: 0.9, passed: true });
  assert.deepEqual(seen, TUTORIAL.filter((step) => !step.assist).map((step) => step.id));
  assert.equal(tutorial.spot, null);
});

test('with the ASSISTÊNCIA on, the radio teaches the arches, and goes on once through one', () => {
  const tutorial = new Tutorial();
  const at = TUTORIAL.findIndex((step) => step.id === 'rumo');
  // Up to the heading to the plot.
  let guard = 0;
  while (tutorial.step?.id !== 'rumo' && guard++ < 50) tutorial.update(30, { ...parked, onGround: false, speed: 40, height: 50, lever: 1, assist: true });
  assert.equal(tutorial.step?.id, TUTORIAL[at]!.id);
  assert.equal(tutorial.update(0.5, { ...parked, onGround: false, speed: 40, height: 30, toPlot: 300, assist: true })?.id, 'arcos');
  assert.equal(tutorial.update(0.5, { ...parked, onGround: false, speed: 40, height: 30, toPlot: 300, assist: true }), null);
  assert.equal(tutorial.update(0.5, { ...parked, onGround: false, speed: 40, height: 30, toPlot: 300, assist: true, onArches: true })?.id, 'descer');
});

test('passing the plot early goes straight to the landing', () => {
  const tutorial = new Tutorial();
  tutorial.update(0.1, parked);
  const step = tutorial.update(0.1, { ...parked, onGround: false, height: 5, coverage: 0.9, passed: true });
  assert.equal(step?.id, 'pousar');
});

test('each step points at a panel item, or none at the end', () => {
  const tutorial = new Tutorial();
  tutorial.update(0.1, parked);
  assert.equal(tutorial.spot, 'RÁDIO');
  tutorial.reset();
  assert.equal(tutorial.step, null);
});
