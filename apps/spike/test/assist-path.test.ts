import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AssistPath, STEP, TURN_RADIUS, dubins, dubinsAt, dubinsLength, type Pose } from '../src/game/assist-path.ts';

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

test('a Dubins path ends where and as it was asked, whatever the two poses', () => {
  let seed = 7;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 300; i += 1) {
    const a: Pose = { x: (rand() - 0.5) * 2000, z: (rand() - 0.5) * 2000, heading: rand() * 7 - 3.5 };
    const b: Pose = { x: (rand() - 0.5) * 2000, z: (rand() - 0.5) * 2000, heading: rand() * 7 - 3.5 };
    const path = dubins(a, b);
    const end = dubinsAt(path, dubinsLength(path));
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 0.01, `end off by ${Math.hypot(end.x - b.x, end.z - b.z)}`);
    assert.ok(Math.abs(wrap(end.heading - b.heading)) < 1e-6);
    const start = dubinsAt(path, 0);
    assert.ok(Math.hypot(start.x - a.x, start.z - a.z) < 1e-9);
    // Never shorter than the straight line.
    assert.ok(dubinsLength(path) >= Math.hypot(b.x - a.x, b.z - a.z) - 1e-6);
  }
});

test('the heading goes the way the aircraft flies (forward is sin, cos of the heading)', () => {
  const path = dubins({ x: 0, z: 0, heading: 0 }, { x: 0, z: 1000, heading: 0 });
  const mid = dubinsAt(path, 500);
  assert.ok(Math.abs(mid.x) < 1e-6 && Math.abs(mid.z - 500) < 1e-6);
});

const swath = (offset: number) => ({
  ends: [
    { x: offset, z: 0 },
    { x: offset, z: 600 },
  ] as const,
  normal: { x: 1, z: 0 },
  spacing: 15,
});

test('from afar: round onto the swath, the lead before its edge, then down the line', () => {
  const route = new AssistPath();
  const points = route.update({ me: { x: -800, z: -500, heading: 0.5 }, swath: swath(0), land: false, strips: [] });
  assert.ok(points.length > 10);
  assert.equal(points[0]!.kind, 'ferry');
  assert.ok(points.some((p) => p.kind === 'lead'));
  const line = points.filter((p) => p.kind === 'line');
  assert.ok(line.length > 5);
  for (const p of line) assert.ok(Math.abs(p.x) < 1e-6);
  // No step turns tighter than the radius.
  for (let i = 1; i < points.length; i += 1) assert.ok(Math.abs(wrap(points[i]!.heading - points[i - 1]!.heading)) <= STEP / TURN_RADIUS + 1e-6);
});

test('on a pass: the rest of it, then the teardrop onto the next line, the other way', () => {
  const route = new AssistPath();
  const points = route.update({ me: { x: 0, z: 300, heading: 0 }, swath: swath(0), land: false, strips: [] });
  assert.equal(points[0]!.kind, 'line');
  assert.ok(Math.abs(points[0]!.z - 300) < 1e-6);
  const turn = points.filter((p) => p.kind === 'turn');
  assert.ok(turn.length > 10, 'a turn');
  // It goes past the far edge and comes back on the neighbour (one spacing over), heading back.
  assert.ok(Math.max(...turn.map((p) => p.z)) > 600 + 100);
  const next = points.filter((p, i) => p.kind === 'lead' && i > points.indexOf(turn[0]!));
  assert.ok(next.length > 0);
  assert.ok(Math.abs(next[0]!.x - 15) < 0.5);
  assert.ok(Math.abs(wrap(next[0]!.heading - Math.PI)) < 1e-6);
});

test('the pass holds while the cockpit already shows the next swath', () => {
  const route = new AssistPath();
  route.update({ me: { x: 0, z: 200, heading: 0 }, swath: swath(0), land: false, strips: [] });
  const points = route.update({ me: { x: 1, z: 420, heading: 0 }, swath: swath(15), land: false, strips: [] });
  assert.equal(points[0]!.kind, 'line');
  assert.ok(Math.abs(points[0]!.x) < 1e-6, 'still on this pass');
  const lead = points.find((p) => p.kind === 'lead')!;
  assert.ok(Math.abs(lead.x - 15) < 0.5, 'and the turn onto the next one');
});

test('with the work done: round onto a strip\'s final, down to its threshold', () => {
  const route = new AssistPath();
  const strips = [{ from: { x: 450, z: -1400 }, to: { x: -200, z: -1400 } }];
  const points = route.update({ me: { x: 900, z: -1150, heading: Math.PI }, swath: null, land: false, strips });
  const final = points.filter((p) => p.kind === 'final');
  assert.ok(final.length > 10);
  for (const p of final) assert.ok(Math.abs(p.z + 1400) < 1e-6);
});

test('the marks stay put in the world as the aircraft flies along them', () => {
  const route = new AssistPath();
  const first = route.update({ me: { x: -800, z: -500, heading: 0.5 }, swath: swath(0), land: false, strips: [] });
  const ahead = first[20]!;
  const later = route.update({ me: { x: ahead.x + 3, z: ahead.z, heading: ahead.heading }, swath: swath(0), land: false, strips: [] });
  assert.equal(route.plans, 1);
  assert.ok(Math.hypot(later[0]!.x - ahead.x, later[0]!.z - ahead.z) < 1e-9);
  // Far off it: planned again from there.
  route.update({ me: { x: 2000, z: 2000, heading: 0 }, swath: swath(0), land: false, strips: [] });
  assert.equal(route.plans, 2);
});

test('on a strip, lined up: down the strip and straight out, climbing, before the first turn', () => {
  const route = new AssistPath();
  const strips = [{ from: { x: 450, z: -1400 }, to: { x: -200, z: -1400 } }];
  const me = { x: 420, z: -1400, heading: Math.atan2(-1, 0) };
  const points = route.update({ me, onGround: true, height: 0, swath: swath(0), land: false, strips });
  const kinds = points.map((p) => p.kind);
  assert.equal(kinds[0], 'roll');
  const climb = points.filter((p) => p.kind === 'climb');
  assert.ok(climb.length > 30, 'a climb-out');
  for (const p of [...points.filter((q) => q.kind === 'roll'), ...climb]) assert.ok(Math.abs(p.z + 1400) < 1e-6, 'straight along the strip');
  // Then the way to the work starts where the climb ends.
  const first = kinds.indexOf('ferry');
  assert.ok(first > kinds.lastIndexOf('climb'));
  // Landing on the strip with the work done is no take-off.
  const back = new AssistPath();
  assert.notEqual(back.update({ me, onGround: true, height: 0, swath: null, land: true, strips })[0]!.kind, 'roll');
  // Up and away, the take-off lets go.
  const up = route.update({ me: { x: -900, z: -1400, heading: me.heading }, onGround: false, height: 60, swath: swath(0), land: false, strips });
  assert.ok(!up.some((p) => p.kind === 'roll' || p.kind === 'climb'));
});

test('the turns ask for no more than a beginner\'s mouse: the aim about 20° ahead of the nose at 50 m/s', () => {
  // The instructor turns at 0.6 × the aim's lead (game/instructor.ts, headingGain).
  const lead = 50 / TURN_RADIUS / 0.6;
  assert.ok(lead < (23 * Math.PI) / 180, `${((lead * 180) / Math.PI).toFixed(1)}°`);
});

test('the hand on the aim: a point ahead on the arches\' line, only when near it and heading its way', () => {
  const route = new AssistPath();
  const shown = new Set(['lead', 'line', 'final'] as const);
  const me = { x: 60, z: -300, heading: 0.2 };
  route.update({ me, swath: swath(0), land: false, strips: [] });
  const c = route.lineCarrot(me, 160, 600, shown)!;
  assert.ok(c, 'near and heading along: a carrot');
  assert.ok(Math.abs(c.x) < 1e-6, 'on the line');
  assert.ok(c.z > me.z, 'ahead');
  // Turned away: none.
  const away = { x: 60, z: -300, heading: Math.PI };
  const back = new AssistPath();
  back.update({ me: away, swath: swath(0), land: false, strips: [] });
  assert.equal(back.lineCarrot(away, 160, 600, shown), null);
});
