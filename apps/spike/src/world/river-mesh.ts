import * as THREE from 'three';
import { cloudShadow } from './clouds';
import { FINE_REACH, RIVER_HALF_WIDTH, RIVER_POINTS, TERRAIN_TILE, riverWaterAt } from './height';
import { WATERFALL } from './map-mvp';

/**
 * The water: one ribbon along the river's centreline, at the height the water
 * would sit. The terrain has already cut the bed (see `riverCarve`), so the
 * ribbon's edges are buried in the banks and only the surface shows.
 *
 * Off the chapada the water follows the canyon floor down the cliff: there the
 * ribbon is sampled finely, so it falls in steps, and wherever it is steep
 * (and in the pool at the foot) it is white with foam.
 */
export function buildRiver(): THREE.Mesh {
  const step = 16;
  const samples: { x: number; z: number }[] = [];
  for (let index = 0; index < RIVER_POINTS.length - 1; index += 1) {
    const a = RIVER_POINTS[index]!;
    const b = RIVER_POINTS[index + 1]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const nearFall = Math.min(Math.hypot(a.x - WATERFALL.x, a.z - WATERFALL.z), Math.hypot(b.x - WATERFALL.x, b.z - WATERFALL.z));
    const count = Math.max(1, Math.round(length / (nearFall < 700 ? 3 : step)));
    for (let part = 0; part < count; part += 1) {
      const t = part / count;
      samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  const last = RIVER_POINTS[RIVER_POINTS.length - 1]!;
  samples.push({ x: last.x, z: last.z });

  const positions = new Float32Array(samples.length * 2 * 3);
  const normals = new Float32Array(samples.length * 2 * 3);
  const colours = new Float32Array(samples.length * 2 * 3);
  const water = new THREE.Color(0x466f78);
  const foam = new THREE.Color(0xe8eeea);
  const heights = samples.map((point) => riverWaterAt(point.x, point.z));
  const indices: number[] = [];

  samples.forEach((point, index) => {
    const next = samples[Math.min(samples.length - 1, index + 1)]!;
    const previous = samples[Math.max(0, index - 1)]!;
    const dx = next.x - previous.x;
    const dz = next.z - previous.z;
    const length = Math.hypot(dx, dz) || 1;
    // Perpendicular in the ground plane.
    const nx = -dz / length;
    const nz = dx / length;
    // A little width variation, so the banks are not a ruled line.
    const width = RIVER_HALF_WIDTH * (1 + 0.16 * Math.sin(index * 0.19) + 0.08 * Math.sin(index * 0.53));
    const y = heights[index]!;
    // Foam: where the water drops, and a little after, in the pool.
    let drop = 0;
    for (let back = 0; back < 8; back += 1) {
      const a = heights[Math.max(0, index - back - 1)]!;
      const b = heights[Math.max(0, index - back)]!;
      drop = Math.max(drop, (a - b) / 3 / (1 + back * 0.4));
    }
    const white = Math.min(1, Math.max(0, (drop - 0.08) / 0.4)) * (0.8 + 0.2 * Math.sin(index * 1.7));
    const colour = water.clone().lerp(foam, white);
    colours.set([colour.r, colour.g, colour.b, colour.r, colour.g, colour.b], index * 6);
    positions.set([point.x + nx * width, y, point.z + nz * width, point.x - nx * width, y, point.z - nz * width], index * 6);
    normals.set([0, 1, 0, 0, 1, 0], index * 6);
    if (index < samples.length - 1) {
      const a = index * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();

  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // The water ends where the fine tiles do: past them the coarse land has no
  // bed for it (its cells are wider than the valley floor) and is sunk under
  // the true ground, so the ribbon would float. The fog has most of it there.
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    shader.uniforms.uWaterReach = { value: FINE_REACH - TERRAIN_TILE * 0.75 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vWaterWorld;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uWaterReach;
varying vec3 vWaterWorld;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (distance(vWaterWorld.xz, cameraPosition.xz) > uWaterReach) discard;`);
  };
  material.customProgramCacheKey = () => 'brasas-water';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'river';
  return mesh;
}
