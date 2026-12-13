import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gpuInfo } from '../src/game/gpu-info.ts';

test('the chip inside the ANGLE wrapping, short', () => {
  const info = gpuInfo('ANGLE (Acme, Acme Fast 3060 Laptop GPU (0x00002520) Direct3D11 vs_5_0 ps_5_0, D3D11)');
  assert.equal(info.name, 'ACME FAST 3060 LAPTOP GPU');
  assert.equal(info.integrated, false);
  assert.equal(info.software, false);
});

test('the one built into the processor is told apart', () => {
  assert.equal(gpuInfo('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)').integrated, true);
  assert.equal(gpuInfo('ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)').integrated, true);
});

test('no chip at all: drawn in software', () => {
  const info = gpuInfo('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)');
  assert.equal(info.software, true);
  assert.equal(info.integrated, false);
});

test('an empty name reads as unknown, a long one is cut', () => {
  assert.equal(gpuInfo('').name, 'DESCONHECIDA');
  assert.ok(gpuInfo('X'.repeat(60)).name.length <= 44);
});
