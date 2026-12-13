import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MusicPlan, wantMood, type MusicFacts } from '../src/game/music.ts';

const calm: MusicFacts = { ground: false, rainy: false, raining: false, minutes: 13 * 60, clear: false, sinceWork: Infinity, coverage: 0, sinceScare: Infinity, workedToday: true };
const all = (): boolean => true;

test('the moment picks the mood', () => {
  assert.equal(wantMood(calm), null);
  assert.equal(wantMood({ ...calm, ground: true }), 'canto');
  assert.equal(wantMood({ ...calm, ground: true, rainy: true }), 'chuva');
  assert.equal(wantMood({ ...calm, minutes: 7 * 60, clear: true, workedToday: false }), 'manha');
  assert.equal(wantMood({ ...calm, coverage: 0.2, sinceWork: 5 }), 'servico');
  assert.equal(wantMood({ ...calm, coverage: 0.03, sinceWork: 5 }), null, 'not on the first pass');
  assert.equal(wantMood({ ...calm, raining: true }), 'chuva');
  assert.equal(wantMood({ ...calm, coverage: 0.2, sinceWork: 5, sinceScare: 3 }), 'susto');
});

test('the versions take turns, and a missing file is skipped', () => {
  const plan = new MusicPlan(() => 0);
  assert.deepEqual(plan.step(0.1, 'canto', all), { play: 'canto-a' });
  plan.ended(true);
  plan.step(60, null, all);
  assert.deepEqual(plan.step(0.1, 'canto', all), { play: 'canto-b' });
  const lonely = new MusicPlan(() => 0);
  assert.deepEqual(lonely.step(0.1, 'chuva', (name) => name === 'chuva-b'), { play: 'chuva-b' });
  assert.equal(new MusicPlan().step(0.1, 'manha', () => false), null, 'no files: silence');
});

test('a silence after a track, but a new mood does not wait', () => {
  const plan = new MusicPlan(() => 0.5);
  plan.step(0.1, 'manha', all);
  plan.ended(false);
  assert.ok(plan.gap >= 60);
  assert.equal(plan.step(1, 'manha', all), null, 'the silence first');
  assert.deepEqual(plan.step(1, 'servico', all)?.constructor, Object);
  assert.equal(plan.playing, 'servico');
});

test('the work music fades when the work stops; the others run to their end', () => {
  const plan = new MusicPlan(() => 0);
  plan.step(0.1, 'servico', all);
  assert.deepEqual(plan.step(0.1, null, all), { fade: true });
  const other = new MusicPlan(() => 0);
  other.step(0.1, 'manha', all);
  assert.equal(other.step(0.1, null, all), null);
  assert.equal(other.playing, 'manha');
  assert.deepEqual(other.step(0.1, 'servico', all), { play: 'servico-a' }, 'crossfades');
});

test('a scare plays its track once', () => {
  const plan = new MusicPlan(() => 0);
  assert.deepEqual(plan.step(0.1, 'susto', all), { play: 'susto-a' });
  plan.ended(false);
  assert.equal(plan.step(0.1, 'susto', all), null);
});
