/**
 * The saved game: the coverage goes out and comes back cell for cell, the
 * slots keep their places, and a broken store reads as empty slots.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AUTO_KEY, SAVE_KEY, SAVE_VERSION, contractBox, cutCoverage, isSave, latestSave, pasteCoverage, polaroidDate, readAuto, readSlots, writeAuto, writeSlot, type SaveState } from '../src/game/save-game.ts';

class MemoryStorage {
  readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function state(contract: number, savedAt = '2026-12-11T21:40:00'): SaveState {
  return {
    version: SAVE_VERSION,
    savedAt,
    conservation: 0,
    contract,
    mission: null,
    coverage: { ix0: 0, iz0: 0, w: 0, h: 0, runs: '' },
    counts: { inside: 0, outside: 0, sensitive: 0 },
    aircraft: { x: 1, y: 2, z: 3, heading: 0.5, onGround: false, speed: 58 },
    tanks: { fuel: 1, calda: 0.5 },
    money: null,
    debt: null,
    food: null,
    thumbnail: '',
  };
}

test('the coverage cut comes back cell for cell, long runs included', () => {
  const size = 64;
  const data = new Uint8Array(size * size);
  for (let iz = 10; iz < 40; iz += 1) for (let ix = 5; ix < 60; ix += 1) data[iz * size + ix] = (ix * 7 + iz) % 3 === 0 ? 128 : ix > 30 ? 255 : 0;
  const cut = cutCoverage(data, size, 4, 9, 58, 33);
  const back = new Uint8Array(size * size);
  pasteCoverage(cut, size, (index, value) => {
    back[index] = value;
  });
  for (let iz = 9; iz < 42; iz += 1) for (let ix = 4; ix < 62; ix += 1) assert.equal(back[iz * size + ix], data[iz * size + ix], `cell ${ix},${iz}`);
  // Long runs: an empty raster is a handful of bytes.
  const empty = cutCoverage(new Uint8Array(size * size), size, 0, 0, size, size);
  assert.ok(empty.runs.length < 64, `an empty cut is ${empty.runs.length} characters`);
});

test('the contract box holds the talhões and a margin, inside the grid', () => {
  const box = contractBox([[{ x: -100, z: -820 }, { x: -500, z: -630 }]], 2048, 4096, 4, 60);
  assert.equal(box.ix0, Math.floor((-560 + 4096) / 4));
  assert.equal(box.iz0, Math.floor((-880 + 4096) / 4));
  assert.ok(box.w * 4 >= 400 + 120 && box.h * 4 >= 190 + 120);
  const edge = contractBox([[{ x: -4096, z: 4090 }]], 2048, 4096, 4, 60);
  assert.ok(edge.ix0 >= 0 && edge.iz0 + edge.h <= 2048);
});

test('three slots, each in its place; a broken store is three empty slots', () => {
  const storage = new MemoryStorage();
  assert.deepEqual(readSlots(storage), [null, null, null]);
  assert.ok(writeSlot(storage, 2, state(4)));
  assert.ok(writeSlot(storage, 0, state(1)));
  const slots = readSlots(storage);
  assert.equal(slots[0]?.contract, 1);
  assert.equal(slots[1], null);
  assert.equal(slots[2]?.contract, 4);
  assert.equal(writeSlot(storage, 3, state(0)), false);
  storage.setItem(SAVE_KEY, '{not json');
  assert.deepEqual(readSlots(storage), [null, null, null]);
  storage.setItem(SAVE_KEY, JSON.stringify([{ version: 99 }]));
  assert.deepEqual(readSlots(storage), [null, null, null]);
  assert.deepEqual(readSlots(null), [null, null, null]);
});

test('the polaroid shows the day and the time', () => {
  assert.deepEqual(polaroidDate('2026-12-11T21:40:00'), { day: '11/12/26', time: '21:40' });
  assert.deepEqual(polaroidDate('nonsense'), { day: '--/--/--', time: '--:--' });
});

test('the game saved by itself comes back, and CONTINUAR takes the newest save', () => {
  const storage = new MemoryStorage();
  assert.equal(latestSave(storage), null);
  assert.ok(writeSlot(storage, 1, state(2, '2026-12-11T10:00:00')));
  assert.equal(latestSave(storage)?.contract, 2);
  assert.ok(writeAuto(storage, state(3, '2026-12-12T08:00:00')));
  assert.equal(readAuto(storage)?.contract, 3);
  assert.equal(latestSave(storage)?.contract, 3, 'the morning is newer than the slot');
  assert.ok(writeSlot(storage, 0, state(4, '2026-12-12T09:00:00')));
  assert.equal(latestSave(storage)?.contract, 4);
  storage.setItem(AUTO_KEY, '{broken');
  assert.equal(readAuto(storage), null);
  assert.equal(readAuto(null), null);
});

test('a half-written save (NaN stored as null, a field missing) reads as empty, not as a world of NaN', () => {
  const storage = new MemoryStorage();
  const good = state(1, '2026-12-13T20:00:00Z');
  const broken = { ...state(2, '2026-12-13T21:00:00Z'), aircraft: { x: null, y: 2, z: 3, heading: 0, onGround: true, speed: 0 } };
  const noTanks: Partial<SaveState> = { ...state(0, '2026-12-13T22:00:00Z') };
  delete noTanks.tanks;
  storage.setItem(SAVE_KEY, JSON.stringify([good, broken, noTanks]));
  storage.setItem(AUTO_KEY, JSON.stringify({ ...state(3, '2026-12-14T00:00:00Z'), day: { number: 'x', minutes: 360 } }));
  assert.deepEqual(readSlots(storage).map((slot) => slot?.contract ?? null), [1, null, null]);
  assert.equal(readAuto(storage), null);
  assert.equal(latestSave(storage)?.contract, 1);
  assert.equal(isSave(good), true);
});
