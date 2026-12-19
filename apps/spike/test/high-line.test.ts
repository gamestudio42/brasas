import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIELDS, HIGH_LINE, HIGH_TOWER_HEIGHT, SEDES, STRIPS, insidePoints } from '../src/world/map-mvp.ts';

/** The high-voltage line's points every 20 m. */
function along(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let index = 0; index < HIGH_LINE.length - 1; index += 1) {
    const a = HIGH_LINE[index]!;
    const b = HIGH_LINE[index + 1]!;
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 20);
    for (let step = 0; step <= steps; step += 1) out.push({ x: a.x + ((b.x - a.x) * step) / steps, z: a.z + ((b.z - a.z) * step) / steps });
  }
  return out;
}

test('the high-voltage line crosses no field, no strip and no farmhouse', () => {
  assert.ok(HIGH_TOWER_HEIGHT > 25, 'taller than the farm poles');
  const points = along();
  for (const field of FIELDS) for (const p of points) assert.ok(!insidePoints(field.points, p.x, p.z), `over ${field.farm} ${field.id ?? ''}`);
  for (const sede of SEDES) for (const p of points) assert.ok(Math.hypot(p.x - sede.at.x, p.z - sede.at.z) > 150, `beside ${sede.name}`);
  for (const strip of STRIPS) {
    for (const end of [strip.from, strip.to]) for (const p of points) assert.ok(Math.hypot(p.x - end.x, p.z - end.z) > 800, `on ${strip.name}'s approach`);
  }
});
