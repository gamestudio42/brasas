import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENGINE_WORKLET, RPM_AIR_MIN, RPM_IDLE, RPM_MAX, doppler, engineRpm, firingRate, groundEcho, missChance } from '../src/game/engine-voice.ts';

test('the boxer six fires three times a turn: 135 pulses a second at 2,700 rpm', () => {
  assert.equal(firingRate(2700), 135);
  assert.equal(firingRate(RPM_IDLE), 37.5);
});

test('the rpm: idle on the ground, full with the lever, never below the windmill in the air', () => {
  assert.equal(engineRpm(0, 0, true), RPM_IDLE);
  assert.equal(engineRpm(1, 0, true), RPM_MAX);
  assert.equal(engineRpm(0, 40, false), RPM_AIR_MIN);
  assert.equal(engineRpm(1, 40, false), RPM_MAX);
});

test('Doppler: higher closing, lower going away, none still', () => {
  assert.equal(doppler(0), 1);
  assert.ok(doppler(50) > 1.1);
  assert.ok(doppler(-50) < 0.9);
});

test('the echo is strong low and gone at 45 m; the worn engine misses, the new one hardly', () => {
  assert.ok(groundEcho(3).level > 0.25);
  assert.equal(groundEcho(50).level, 0);
  assert.ok(groundEcho(30).delay > groundEcho(3).delay);
  assert.equal(missChance(0, false), 0);
  assert.ok(missChance(1, false) > 0);
  assert.ok(missChance(0, true) > 0.1 && missChance(0, true) < 0.25);
  assert.ok(missChance(1, false) < 0.005);
});

test('the boxer does not pin its soft clip at full rpm (the "falha" in high rotation)', () => {
  let Proc: any;
  const g = globalThis as any;
  g.sampleRate = 48000;
  g.AudioWorkletProcessor = class { port = { onmessage: null } };
  g.registerProcessor = (_: string, made: any) => { Proc = made; };
  new Function(ENGINE_WORKLET)();
  for (const rpm of [RPM_IDLE, 2000, RPM_MAX, 3200]) {
    const processor = new Proc();
    const out = new Float32Array(128);
    let pinned = 0;
    let total = 0;
    for (let block = 0; block < 200; block += 1) {
      processor.process([], [[out]], { rpm: [rpm], load: [1], rough: [1], miss: [0.002], pitch: [1] });
      for (const value of out) { if (Math.abs(value) > 0.95) pinned += 1; total += 1; }
    }
    assert.ok(pinned / total < 0.02, `${rpm} rpm: ${((100 * pinned) / total).toFixed(1)}% pinned`);
  }
});
