/**
 * A bridge wherever a road crosses the river: found from the road and the
 * river's polylines (so it sits on the road and across the water, whatever the
 * map does), a concrete deck a little over the banks, ramps down to the road
 * at each end, piers in the water, white guard rails with posts. One merged
 * mesh; the deck is an obstacle.
 */
import * as THREE from 'three';
import type { BuildingBox } from './buildings';
import { RIVER_HALF_WIDTH, terrainHeightAt } from './height';
import { RIVER_POINTS, ROADS, type Point } from './map-mvp';
import { box, painted } from './town';

const CONCRETE = 0xb8b2a4;
const CONCRETE_DARK = 0x8e897c;
const RAIL = 0xf2ede0;

export interface Crossing {
  x: number;
  z: number;
  /** Along the road, unit. */
  u: { x: number; z: number };
  /** The road's half width. */
  half: number;
}

function intersect(a: Point, b: Point, c: Point, d: Point): { x: number; z: number } | null {
  const rx = b.x - a.x;
  const rz = b.z - a.z;
  const sx = d.x - c.x;
  const sz = d.z - c.z;
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sz - (c.z - a.z) * sx) / den;
  const v = ((c.x - a.x) * rz - (c.z - a.z) * rx) / den;
  if (t < 0 || t > 1 || v < 0 || v > 1) return null;
  return { x: a.x + rx * t, z: a.z + rz * t };
}

/** Where each road crosses the river. */
export function roadCrossings(): Crossing[] {
  const found: Crossing[] = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.points.length - 1; i += 1) {
      const a = road.points[i]!;
      const b = road.points[i + 1]!;
      for (let j = 0; j < RIVER_POINTS.length - 1; j += 1) {
        const p = intersect(a, b, RIVER_POINTS[j]!, RIVER_POINTS[j + 1]!);
        if (!p) continue;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        found.push({ ...p, u: { x: (b.x - a.x) / length, z: (b.z - a.z) / length }, half: road.half });
      }
    }
  }
  return found;
}

/** A box from `s0` to `s1` along the road, its top running from y0 to y1, `width` across. */
function slab(c: Crossing, s0: number, s1: number, y0: number, y1: number, thick: number, width: number, offset: number, colour: number): THREE.BufferGeometry {
  const run = s1 - s0;
  const rise = y1 - y0;
  const geometry = new THREE.BoxGeometry(width, thick, Math.hypot(run, rise));
  geometry.translate(0, -thick / 2, 0);
  geometry.rotateX(-Math.atan2(rise, run));
  geometry.rotateY(Math.atan2(c.u.x, c.u.z));
  const mid = (s0 + s1) / 2;
  const across = { x: c.u.z, z: -c.u.x };
  geometry.translate(c.x + c.u.x * mid + across.x * offset, (y0 + y1) / 2, c.z + c.u.z * mid + across.z * offset);
  return painted(geometry, colour);
}

/** A bridge's span and each ramp, m: the road's paint stops this far from the crossing on each side. */
export const BRIDGE_SPAN = Math.round(RIVER_HALF_WIDTH * 2.6 + 10);
export const BRIDGE_RAMP = 16;
export const BRIDGE_REACH = BRIDGE_SPAN / 2 + BRIDGE_RAMP;

/** A crossing's deck height and its profile along the road: [s, top] at the ramp feet and the span's ends. */
function deckProfile(c: Crossing): { deck: number; profile: [number, number][] } {
  const groundAt = (s: number): number => terrainHeightAt(c.x + c.u.x * s, c.z + c.u.z * s);
  const span = BRIDGE_SPAN;
  const ramp = BRIDGE_RAMP;
  let bank = -Infinity;
  for (let s = -span / 2; s <= span / 2; s += 2) bank = Math.max(bank, Math.abs(s) > span / 2 - 12 ? groundAt(s) : -Infinity);
  const deck = bank + 1.6;
  const ends = [-span / 2 - ramp, span / 2 + ramp].map((s) => groundAt(s) + 0.05);
  return {
    deck,
    profile: [
      [-span / 2 - ramp, ends[0]!],
      [-span / 2, deck],
      [span / 2, deck],
      [span / 2 + ramp, ends[1]!],
    ],
  };
}

let decks: { c: Crossing; profile: [number, number][] }[] | null = null;

/** The top of a bridge's deck or ramp under (x, z), or null off every bridge (for the traffic). */
export function bridgeDeckAt(x: number, z: number): number | null {
  decks ??= roadCrossings().map((c) => ({ c, profile: deckProfile(c).profile }));
  for (const { c, profile } of decks) {
    const s = (x - c.x) * c.u.x + (z - c.z) * c.u.z;
    const side = (x - c.x) * c.u.z - (z - c.z) * c.u.x;
    if (Math.abs(side) > c.half + 1 || s < profile[0]![0] || s > profile[3]![0]) continue;
    for (let index = 0; index < profile.length - 1; index += 1) {
      const [s0, y0] = profile[index]!;
      const [s1, y1] = profile[index + 1]!;
      if (s >= s0 && s <= s1) return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
    }
  }
  return null;
}

export function buildBridges(): { group: THREE.Group; boxes: BuildingBox[]; crossings: Crossing[] } {
  const group = new THREE.Group();
  group.name = 'pontes';
  const parts: THREE.BufferGeometry[] = [];
  const boxes: BuildingBox[] = [];
  const crossings = roadCrossings();
  for (const c of crossings) {
    const at = (s: number, side = 0): { x: number; z: number } => ({
      x: c.x + c.u.x * s + c.u.z * side,
      z: c.z + c.u.z * s - c.u.x * side,
    });
    // The span covers the water and its banks; the ramps take the road back down.
    const span = BRIDGE_SPAN;
    const ramp = BRIDGE_RAMP;
    const { deck, profile } = deckProfile(c);
    const width = c.half * 2 + 1.4;
    // The deck, the ramps, a kerb each side.
    for (let index = 0; index < profile.length - 1; index += 1) {
      const [s0, y0] = profile[index]!;
      const [s1, y1] = profile[index + 1]!;
      parts.push(slab(c, s0, s1, y0, y1, 0.7, width, 0, CONCRETE));
      for (const side of [-1, 1]) parts.push(slab(c, s0, s1, y0 + 0.25, y1 + 0.25, 0.25, 0.4, side * (width / 2 - 0.2), CONCRETE_DARK));
    }
    // The guard rails: posts every 2.5 m, two rails, along the span and the ramps.
    const heightAt = (s: number): number => {
      for (let index = 0; index < profile.length - 1; index += 1) {
        const [s0, y0] = profile[index]!;
        const [s1, y1] = profile[index + 1]!;
        if (s >= s0 && s <= s1) return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
      }
      return deck;
    };
    for (const side of [-1, 1]) {
      const offset = side * (width / 2 - 0.2);
      for (let s = -span / 2 - ramp + 1; s <= span / 2 + ramp - 1; s += 2.5) {
        const p = at(s, offset);
        parts.push(box(0.16, 1.0, 0.16, RAIL, p.x, heightAt(s) + 0.25, p.z));
      }
      for (let index = 0; index < profile.length - 1; index += 1) {
        const [s0, y0] = profile[index]!;
        const [s1, y1] = profile[index + 1]!;
        for (const h of [0.75, 1.3]) parts.push(slab(c, s0 + (index === 0 ? 1 : 0), s1 - (index === 2 ? 1 : 0), y0 + h, y1 + h, 0.12, 0.1, offset, RAIL));
      }
    }
    // Piers in the water and the abutments on the banks.
    for (const s of [-span / 4, 0, span / 4]) {
      const p = at(s);
      const base = terrainHeightAt(p.x, p.z) - 2;
      const pier = new THREE.BoxGeometry(width - 2, deck - 0.7 - base, 1.4);
      pier.translate(0, (deck - 0.7 + base) / 2, 0);
      pier.rotateY(Math.atan2(c.u.x, c.u.z));
      pier.translate(p.x, 0, p.z);
      parts.push(painted(pier, CONCRETE_DARK));
    }
    for (const s of [-span / 2, span / 2]) {
      const p = at(s);
      const base = terrainHeightAt(p.x, p.z) - 1;
      const wall = new THREE.BoxGeometry(width + 0.6, deck - base, 2);
      wall.translate(0, (deck + base) / 2, 0);
      wall.rotateY(Math.atan2(c.u.x, c.u.z));
      wall.translate(p.x, 0, p.z);
      parts.push(painted(wall, CONCRETE_DARK));
    }
    // The obstacle: the span's box (roads cross close to square, so the box is near the deck).
    // A box's top is a height over the ground at its centre (main.ts), and the deck is a world height.
    const a = at(-span / 2);
    const b = at(span / 2);
    const x = (a.x + b.x) / 2;
    const z = (a.z + b.z) / 2;
    boxes.push({
      x,
      z,
      halfX: Math.abs(a.x - b.x) / 2 + width / 2,
      halfZ: Math.abs(a.z - b.z) / 2 + width / 2,
      top: deck + 1.4 - terrainHeightAt(x, z),
    });
  }
  if (parts.length > 0) {
    const geometry = new THREE.BufferGeometry();
    const count = parts.reduce((sum, part) => sum + part.getAttribute('position').count, 0);
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    let offset = 0;
    for (const part of parts) {
      position.set(part.getAttribute('position').array as Float32Array, offset * 3);
      normal.set(part.getAttribute('normal').array as Float32Array, offset * 3);
      color.set(part.getAttribute('color').array as Float32Array, offset * 3);
      offset += part.getAttribute('position').count;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    mesh.name = 'pontes';
    group.add(mesh);
  }
  return { group, boxes, crossings };
}
