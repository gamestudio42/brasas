import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cropTints } from '../src/world/crop-season.ts';

test('the soy is straw in September, green in January, yellow in March', () => {
  assert.ok(cropTints(9, 15).soy[3] > 0.5);
  assert.equal(cropTints(1, 15).soy[3], 0);
  const march = cropTints(3, 15).soy;
  assert.ok(march[3] > 0.4 && march[0] > march[2] * 2);
});

test('the pasture and the cerrado are brown in the dry season and green in the rains', () => {
  assert.ok(cropTints(9, 10).pasture[3] > 0.4);
  assert.equal(cropTints(1, 15).pasture[3], 0);
  assert.ok(cropTints(9, 10).cerrado[3] > cropTints(12, 15).cerrado[3]);
});

test('the change is gradual: a week moves a tint only a little', () => {
  for (let month = 1; month <= 12; month++) {
    for (let day = 1; day <= 22; day += 7) {
      const a = cropTints(month, day).soy;
      const b = cropTints(month, day + 7).soy;
      assert.ok(Math.abs(a[3] - b[3]) <= 0.25, `${day}/${month}`);
    }
  }
});
