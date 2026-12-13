import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeightAt } from './height';
import { WINDBREAKS, type Point } from './map-mvp';
import { painted, townMaterial } from './town';

/**
 * The windbreaks (B7, the obstacles of the job): rows of tall eucalyptus at the
 * edge of the crops, as the farms of the Chapadão planted them in the 80s. A
 * pass that ends toward one has to climb over it in time.
 *
 * One merged, vertex-coloured mesh, low poly like the town: a pale straight
 * trunk and a narrow crown of three blue-green lumps in its top half. A tree
 * every SPACING m, its height and lean varied by a hash.
 */

/** Metres between two trees of a row. */
export const SPACING = 5;
/** How far from a row's line its crowns reach, m: the aircraft closer than this, under the top, hits. */
export const CROWN_REACH = 3.5;

const TRUNK = 0xb4a890;
const CROWNS = [0x5b7356, 0x4e6650, 0x66805c];

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface Windbreaks {
  readonly group: THREE.Group;
  /** Whether a point is inside a row's crowns. */
  hit(x: number, y: number, z: number): boolean;
}

/** The trees of a row: where, and how tall. */
export function rowTrees(points: readonly Point[], height: number): { x: number; z: number; h: number }[] {
  const trees: { x: number; z: number; h: number }[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index]!;
    const b = points[index + 1]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(1, Math.round(length / SPACING));
    for (let part = 0; part <= count; part += 1) {
      if (part === count && index < points.length - 2) continue;
      const t = part / count;
      const x = a.x + (b.x - a.x) * t + (hash(a.x + part, a.z) - 0.5) * 1.6;
      const z = a.z + (b.z - a.z) * t + (hash(a.z, b.x + part) - 0.5) * 1.6;
      trees.push({ x, z, h: height * (0.86 + 0.24 * hash(x, z)) });
    }
  }
  return trees;
}

export function buildWindbreaks(): Windbreaks {
  const parts: THREE.BufferGeometry[] = [];
  for (const row of WINDBREAKS) {
    for (const tree of rowTrees(row.points, row.height)) {
      const y = terrainHeightAt(tree.x, tree.z) - 0.3;
      const lean = (hash(tree.z, tree.x) - 0.5) * 0.08;
      const trunk = new THREE.CylinderGeometry(0.16, 0.3, tree.h * 0.8, 5);
      trunk.translate(0, tree.h * 0.4, 0);
      trunk.rotateZ(lean);
      trunk.translate(tree.x, y, tree.z);
      parts.push(painted(trunk, TRUNK));
      for (let lump = 0; lump < 3; lump += 1) {
        const k = hash(tree.x + lump, tree.z - lump);
        const crown = new THREE.IcosahedronGeometry(1, 0);
        const r = (2.4 - lump * 0.45) * (0.85 + 0.3 * k);
        crown.scale(r, tree.h * (0.16 - lump * 0.02), r);
        const up = tree.h * (0.6 + lump * 0.14);
        crown.translate((k - 0.5) * 1.2 - Math.sin(lean) * up, up, (hash(k, lump) - 0.5) * 1.2);
        crown.rotateY(k * Math.PI);
        crown.translate(tree.x, y, tree.z);
        parts.push(painted(crown, CROWNS[(lump + Math.floor(k * 3)) % 3]!));
      }
    }
  }
  const group = new THREE.Group();
  group.name = 'eucaliptos';
  if (parts.length > 0) {
    const merged = mergeGeometries(parts)!;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, townMaterial(true));
    mesh.name = 'eucaliptos';
    group.add(mesh);
  }
  const hit = (x: number, y: number, z: number): boolean => {
    for (const row of WINDBREAKS) {
      for (let index = 0; index < row.points.length - 1; index += 1) {
        const a = row.points[index]!;
        const b = row.points[index + 1]!;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
        if (Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)) > CROWN_REACH) continue;
        if (y - terrainHeightAt(x, z) < row.height) return true;
      }
    }
    return false;
  };
  return { group, hit };
}
