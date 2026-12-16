/**
 * Life around the farm seats and the town: what is placed from the Prestes
 * kits (workers' houses, a water tank, a truck or a car, haystacks; the town's
 * venda, armazém, school and houses round the square; outcrops in the
 * cerrado) and what is built here in code (corrals with cattle, orchards,
 * herds in the pasture, scarecrows, termite mounds, buriti palms by the
 * river, a burn far off on the horizon).
 *
 * The places are found once from the map: in each seat's yard, a free spot
 * on a grid, clear of what is already there.
 */
import * as THREE from 'three';
import { mound, tree } from './airport';
import type { BuildingBox, BuildingPlace } from './buildings';
import { FARM_YARD, YARD_PROPS } from './buildings';
import { terrainHeightAt } from './height';
import {
  FIELDS,
  FIELD_CANE,
  FIELD_CORN,
  FIELD_MATA,
  FIELD_RICE,
  FIELD_SOY,
  FIELD_SOY_CONTOUR,
  FIELD_STRIP,
  FIELD_TOWN,
  RIVER_POINTS,
  ROADS,
  STRIPS,
  insidePoints,
  km,
  polylineDistance,
  segmentDistance,
} from './map-mvp';
import { box, cylinder, painted } from './town';

/** The seats' yards, as their painted rects (east from, east to, north from, north to), km. */
const YARDS: readonly { name: string; rect: [number, number, number, number] }[] = [
  { name: 'Kaminski', rect: [0.94, 1.08, -1.13, -1.02] },
  { name: 'Beira-Rio', rect: [-0.8, -0.7, 0.5, 0.6] },
  { name: 'São Bento', rect: [1.15, 1.26, -1.36, -1.25] },
  { name: 'Chapadão', rect: [1.8, 1.92, 1.4, 1.5] },
];

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const CROPS = new Set([FIELD_SOY, FIELD_SOY_CONTOUR, FIELD_CORN, FIELD_CANE, FIELD_RICE, FIELD_MATA, FIELD_TOWN, FIELD_STRIP]);
/** Whether a point is open land: no crop, wood, town or strip, off the roads and the water. */
function openLand(x: number, z: number): boolean {
  if (FIELDS.some((field) => CROPS.has(field.kind) && insidePoints(field.points, x, z))) return false;
  if (ROADS.some((road) => polylineDistance(x, z, road.points) < road.half + 8)) return false;
  if (STRIPS.some((strip) => segmentDistance(x, z, strip.from, strip.to).distance < strip.half + 40)) return false;
  return polylineDistance(x, z, RIVER_POINTS) > 70;
}

interface Spot {
  x: number;
  z: number;
  r: number;
}

/** The kit places and the code-built pieces, per yard. */
interface Yard {
  name: string;
  centre: { x: number; z: number };
  corral: Spot | null;
  orchard: Spot | null;
  herd: Spot | null;
  scarecrow: Spot | null;
}

const RURAL: BuildingPlace[] = [];
const PROPS: BuildingPlace[] = [];
const TOWN_KIT_PLACES: BuildingPlace[] = [];
const yards: Yard[] = [];

for (const [index, yard] of YARDS.entries()) {
  const a = km(yard.rect[0], yard.rect[2]);
  const b = km(yard.rect[1], yard.rect[3]);
  const x0 = Math.min(a.x, b.x) + 6;
  const x1 = Math.max(a.x, b.x) - 6;
  const z0 = Math.min(a.z, b.z) + 6;
  const z1 = Math.max(a.z, b.z) - 6;
  const centre = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  const taken: Spot[] = [...FARM_YARD, ...YARD_PROPS]
    .filter((place) => place.x >= x0 - 20 && place.x <= x1 + 20 && place.z >= z0 - 20 && place.z <= z1 + 20)
    .map((place) => ({ x: place.x, z: place.z, r: YARD_PROPS.includes(place) ? 3 : 10 }));
  const candidates: { x: number; z: number; key: number }[] = [];
  for (let x = x0; x <= x1; x += 4) {
    for (let z = z0; z <= z1; z += 4) {
      candidates.push({ x, z, key: Math.hypot(x - centre.x, z - centre.z) + hash(x, z) * 6 });
    }
  }
  candidates.sort((p, q) => p.key - q.key);
  const take = (r: number, far = false): Spot | null => {
    const list = far ? [...candidates].reverse() : candidates;
    for (const c of list) {
      if (c.x - r < x0 - 6 || c.x + r > x1 + 6 || c.z - r < z0 - 6 || c.z + r > z1 + 6) continue;
      if (taken.some((t) => Math.hypot(t.x - c.x, t.z - c.z) < t.r + r + 2)) continue;
      const spot = { x: c.x, z: c.z, r };
      taken.push(spot);
      return spot;
    }
    return null;
  };
  // The bigger pieces first, toward the yard's edges.
  const corral = take(13, true);
  const orchard = take(11, true);
  for (const name of ['colonist-house', index % 2 ? 'wattle-house' : 'colonist-house']) {
    const spot = take(7);
    if (spot) RURAL.push({ name, x: spot.x, z: spot.z, rotation: hash(spot.x, 3) * 0.6 - 0.3 });
  }
  const tank = take(4);
  if (tank) TOWN_KIT_PLACES.push({ name: 'water-tank', x: tank.x, z: tank.z });
  const vehicle = take(4);
  if (vehicle) PROPS.push({ name: index % 2 ? 'motor-car' : 'lorry', x: vehicle.x, z: vehicle.z, rotation: hash(vehicle.z, 5) * 3 });
  const hay = take(3);
  if (hay) PROPS.push({ name: 'haystack', x: hay.x, z: hay.z });
  // A herd out in the open land near the seat, and a scarecrow by the nearest crop.
  let herd: Spot | null = null;
  let scarecrow: Spot | null = null;
  for (let step = 0; step < 60 && (!herd || !scarecrow); step += 1) {
    const angle = hash(index, step) * Math.PI * 2;
    const reach = 80 + hash(step, index) * 120;
    const x = centre.x + Math.cos(angle) * reach;
    const z = centre.z + Math.sin(angle) * reach;
    if (!herd && openLand(x, z)) herd = { x, z, r: 25 };
    const field = FIELDS.find((f) => (f.kind === FIELD_SOY || f.kind === FIELD_CORN) && insidePoints(f.points, x, z));
    if (!scarecrow && field) scarecrow = { x, z, r: 1 };
  }
  yards.push({ name: yard.name, centre, corral, orchard, herd, scarecrow });
}

// Outcrops and boulders out in the cerrado.
const STONES: BuildingPlace[] = [];
for (let index = 0; STONES.length < 34 && index < 600; index += 1) {
  const x = (hash(index, 41) - 0.5) * 3800;
  const z = (hash(index, 43) - 0.5) * 3800;
  if (!openLand(x, z)) continue;
  if (FIELDS.some((field) => insidePoints(field.points, x, z))) continue;
  const kind = ['outcrop', 'boulder', 'stone-pile', 'boulder', 'rock-small'][index % 5]!;
  STONES.push({ name: kind, x, z, rotation: hash(index, 47) * 6.28, scale: 0.9 + hash(index, 53) * 0.6 });
  // Boulders come in twos and threes.
  if (kind === 'boulder') STONES.push({ name: 'rock-small', x: x + 2.5, z: z - 1.5, rotation: index });
}

export const FARM_RURAL: readonly BuildingPlace[] = RURAL;
export const FARM_PROPS: readonly BuildingPlace[] = PROPS;
export const TOWN_KIT: readonly BuildingPlace[] = TOWN_KIT_PLACES;
export const STONE_PLACES: readonly BuildingPlace[] = STONES;

// ---------------------------------------------------------------------------
// Built in code

const WOOD = 0x6a5038;

/** A Nelore cow: white body with a hump, head, legs. */
function cow(parts: THREE.BufferGeometry[], x: number, z: number, turn: number, seed: number): void {
  const y = terrainHeightAt(x, z);
  const coat = [0xe8e2d4, 0xd8d0c0, 0xb89a78, 0xe8e2d4][seed % 4]!;
  const piece = (w: number, h: number, d: number, colour: number, px: number, py: number, pz: number): void => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(px, py + h / 2, pz);
    g.rotateY(turn);
    g.translate(x, y, z);
    parts.push(painted(g, colour));
  };
  piece(0.9, 0.85, 1.9, coat, 0, 0.7, 0);
  piece(0.55, 0.35, 0.5, coat, 0, 1.45, 0.55);
  piece(0.45, 0.45, 0.6, seed % 3 ? coat : 0x3a3430, 0, 1.15, 1.2);
  for (const [lx, lz] of [[-0.3, 0.7], [0.3, 0.7], [-0.3, -0.7], [0.3, -0.7]] as const) piece(0.16, 0.7, 0.16, 0x4a4038, lx, 0, lz);
  piece(0.08, 0.6, 0.08, 0x4a4038, 0, 0.9, -1.0);
}

/** A fence round a rectangle, posts every 2.5 m, three rails, a gap for the gate. */
function corral(parts: THREE.BufferGeometry[], cx: number, cz: number, w: number, d: number): void {
  const corners = [
    { x: cx - w / 2, z: cz - d / 2 },
    { x: cx + w / 2, z: cz - d / 2 },
    { x: cx + w / 2, z: cz + d / 2 },
    { x: cx - w / 2, z: cz + d / 2 },
  ];
  corners.forEach((a, side) => {
    const b = corners[(side + 1) % 4]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.round(length / 2.5);
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      // The gate: a gap in the middle of the first side.
      if (side === 0 && t > 0.4 && t < 0.6) continue;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;
      parts.push(box(0.18, 1.5, 0.18, WOOD, px, terrainHeightAt(px, pz), pz));
    }
    const pieces = side === 0 ? [[0, 0.42], [0.58, 1]] : [[0, 1]];
    for (const [t0, t1] of pieces) {
      const sx = a.x + (b.x - a.x) * t0!;
      const sz = a.z + (b.z - a.z) * t0!;
      const ex = a.x + (b.x - a.x) * t1!;
      const ez = a.z + (b.z - a.z) * t1!;
      const run = Math.hypot(ex - sx, ez - sz);
      for (const h of [0.5, 0.9, 1.3]) {
        const rail = new THREE.BoxGeometry(0.08, 0.12, run);
        rail.rotateY(Math.atan2(ex - sx, ez - sz));
        rail.translate((sx + ex) / 2, terrainHeightAt((sx + ex) / 2, (sz + ez) / 2) + h, (sz + ez) / 2);
        parts.push(painted(rail, 0x8a6a48));
      }
    }
  });
}

/** A buriti: a tall bare trunk and a crown of fan leaves. */
function buriti(parts: THREE.BufferGeometry[], x: number, z: number, height: number, seed: number): void {
  const y = terrainHeightAt(x, z);
  parts.push(cylinder(0.3, height, 0x7a6a58, x, y, z, 0.24, 6));
  const top = y + height;
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2 + seed;
    const leaf = new THREE.BoxGeometry(0.5, 0.08, 3.4);
    leaf.translate(0, 0, 1.6);
    leaf.rotateX(0.35 + (index % 3) * 0.15);
    leaf.rotateY(angle);
    leaf.translate(x, top, z);
    parts.push(painted(leaf, index % 2 ? 0x4e6a2e : 0x5f7a34));
  }
  const ball = new THREE.IcosahedronGeometry(0.8, 0);
  ball.translate(x, top - 0.2, z);
  parts.push(painted(ball, 0x6a5a30));
}

/** A scarecrow: a cross of sticks, a shirt, a straw hat. */
function scarecrow(parts: THREE.BufferGeometry[], x: number, z: number): void {
  const y = terrainHeightAt(x, z) + 2.6;
  parts.push(box(0.12, 2.6, 0.12, WOOD, x, y - 2.6, z));
  parts.push(box(1.8, 0.1, 0.1, WOOD, x, y - 0.8, z));
  parts.push(box(0.7, 0.8, 0.3, 0xb0302a, x, y - 1.3, z));
  parts.push(box(0.35, 0.35, 0.35, 0xd8c898, x, y - 0.4, z));
  parts.push(cylinder(0.5, 0.1, 0xd8b850, x, y, z, 0.5, 8));
  parts.push(cylinder(0.22, 0.25, 0xd8b850, x, y + 0.1, z, 0.18, 8));
}

export function buildFarmLife(): { group: THREE.Group; boxes: BuildingBox[]; smoke: THREE.Object3D } {
  const group = new THREE.Group();
  group.name = 'fazendas';
  const parts: THREE.BufferGeometry[] = [];
  const boxes: BuildingBox[] = [];
  yards.forEach((yard, index) => {
    if (yard.corral) {
      const { x, z } = yard.corral;
      corral(parts, x, z, 22, 16);
      for (let n = 0; n < 5; n += 1) cow(parts, x - 7 + (n % 3) * 6 + hash(n, index) * 2, z - 4 + Math.floor(n / 3) * 7, hash(index, n) * 6.28, n + index);
      boxes.push({ x, z, halfX: 11, halfZ: 8, top: 1.6 });
    }
    if (yard.orchard) {
      const { x, z } = yard.orchard;
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 4; column += 1) {
          // An orchard: one fruit tree, the kit's round one, in rows.
          tree(x - 7.5 + column * 5, z - 5 + row * 5, 0.55 + hash(row, column + index) * 0.15, row + column, 'tree-broad');
        }
      }
      boxes.push({ x, z, halfX: 10, halfZ: 7, top: 4 });
    }
    if (yard.herd) {
      const { x, z } = yard.herd;
      for (let n = 0; n < 9; n += 1) {
        const cx = x + (hash(n, index + 7) - 0.5) * 40;
        const cz = z + (hash(n, index + 9) - 0.5) * 40;
        cow(parts, cx, cz, hash(n, index + 11) * 6.28, n * 3 + index);
      }
      // Termite mounds round the pasture.
      for (let n = 0; n < 10; n += 1) {
        const mx = x + (hash(n, index + 21) - 0.5) * 90;
        const mz = z + (hash(n, index + 23) - 0.5) * 90;
        if (openLand(mx, mz)) mound(parts, mx, mz, 0.7 + hash(n, index) * 0.9, n);
      }
    }
    if (yard.scarecrow) scarecrow(parts, yard.scarecrow.x, yard.scarecrow.z);
  });
  // Buritis by the river, in groves out past the mata ciliar.
  for (let index = 4; index < RIVER_POINTS.length - 1; index += 7) {
    const a = RIVER_POINTS[index]!;
    const b = RIVER_POINTS[index + 1]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const side = index % 2 ? 1 : -1;
    const ox = (-(b.z - a.z) / length) * side;
    const oz = ((b.x - a.x) / length) * side;
    for (let n = 0; n < 5; n += 1) {
      const reach = 55 + hash(index, n) * 30;
      const x = a.x + ox * reach + (hash(n, index) - 0.5) * 24;
      const z = a.z + oz * reach + (hash(index, n + 3) - 0.5) * 24;
      if (Math.abs(x) > 2200 || Math.abs(z) > 2200) continue;
      if (ROADS.some((road) => polylineDistance(x, z, road.points) < road.half + 6)) continue;
      buriti(parts, x, z, 11 + hash(n, index + 1) * 5, n);
      boxes.push({ x, z, halfX: 2.5, halfZ: 2.5, top: 16 });
    }
  }
  // A burn far off: a dark scar, a line of flame, a leaning column of smoke.
  const smoke = new THREE.Group();
  smoke.name = 'queimada';
  {
    const { x, z } = km(2.7, 1.2);
    const y = terrainHeightAt(x, z);
    const scar = new THREE.CircleGeometry(60, 10);
    scar.rotateX(-Math.PI / 2);
    scar.translate(x, y + 0.3, z);
    parts.push(painted(scar, 0x2a2420));
    for (let n = 0; n < 9; n += 1) parts.push(box(5, 1.2, 1.5, 0xe0702a, x - 40 + n * 10, terrainHeightAt(x - 40 + n * 10, z + 55), z + 55 + Math.sin(n) * 4));
    const material = new THREE.MeshBasicMaterial({ color: 0x8a847a, transparent: true, opacity: 0.55, depthWrite: false });
    for (let n = 0; n < 8; n += 1) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(18 + n * 9, 0), material.clone());
      (puff.material as THREE.MeshBasicMaterial).opacity = 0.55 - n * 0.055;
      puff.position.set(x - n * 14, y + 20 + n * 36, z - n * 10);
      smoke.add(puff);
    }
  }
  group.add(smoke);
  if (parts.length > 0) {
    const count = parts.reduce((sum, part) => sum + part.getAttribute('position').count, 0);
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    let offset = 0;
    for (const part of parts) {
      const g = part.index ? part.toNonIndexed() : part;
      position.set(g.getAttribute('position').array as Float32Array, offset * 3);
      normal.set(g.getAttribute('normal').array as Float32Array, offset * 3);
      color.set(g.getAttribute('color').array as Float32Array, offset * 3);
      offset += g.getAttribute('position').count;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    mesh.name = 'fazendas-vida';
    group.add(mesh);
  }
  return { group, boxes, smoke };
}
