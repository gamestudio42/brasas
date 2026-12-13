import { fbm } from '@brasas/kernel';
import {
  CANYON_DEPTH,
  CHAPADA_HEIGHT,
  ESCARPMENT_WIDTH,
  MORROS,
  RAMP,
  RAMP_HALF,
  RIVER_POINTS,
  rimAt,
  segmentDistance,
} from './map-mvp';

/** The generated world is 8 km square; the aircraft flies in its middle third. */
export const WORLD_HALF = 4096;
/** The fine tiles cover this much around the camera; beyond it the coarse land takes over. */
export const FINE_REACH = 2560;

/** The finer terrain tiles the aircraft sees up close. */
export const TERRAIN_TILE = 512;
/** Terrain vertex spacing, metres. Coarse on purpose: the crop texture carries the detail. */
export const TERRAIN_STEP = 8;

/** The vegetation tiles: small, so a tile's level of detail is decided finely. */
export const VEG_TILE = 128;

/** The coarse land, out to the fog. */
export const OUTER_HALF = 20000;
/** Fine enough that the serra and the chapada keep their shape in the distance. */
export const OUTER_CELL = 128;
/**
 * Inside the generated world the coarse land is finer: the escarpment is
 * 150 m across and the morros a few hundred, and seen from past the fine
 * tiles' reach a 128 m cell turns them into blocks.
 */
export const OUTER_INNER_CELL = 64;
/**
 * Where fine tiles can ever stand: the world, plus the fine reach past its
 * edge. Inside it the coarse land is sunk under the true ground (see
 * `buildOuterData`); outside it nothing covers the coarse land, so it keeps
 * its true height.
 */
export const OUTER_SUNK_REACH = WORLD_HALF + FINE_REACH + TERRAIN_TILE;
/** The least the coarse land sits under the fine tiles, metres. */
export const OUTER_MARGIN = 2;
/** How far a fine tile's skirt hangs, metres: down past the sunk coarse land. */
export const SKIRT_DEPTH = 80;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** The relief before the water: three octaves. Gentle on purpose, so the coarse far land meets the fine tiles without a seam. */
export function baseHeightAt(x: number, z: number): number {
  const big = fbm(x / 5200, z / 5200, 11, 3);
  const mid = fbm(x / 1500 + 3.7, z / 1500 - 8.1, 23, 3);
  const detail = fbm(x / 260 + 1.3, z / 260 + 4.9, 37, 2);
  return big * 13 + mid * 4.5 + detail * 0.8;
}

/**
 * The river: one polyline from the chapada down through the valley, the way a
 * córrego cuts its mata ciliar. The points are the MVP map's (map-mvp.ts).
 */
export { RIVER_POINTS } from './map-mvp';
/** Half the water's width, metres. */
export const RIVER_HALF_WIDTH = 18;
/** How far the bed is cut below the bank, metres. */
export const RIVER_DEPTH = 3;
/** How far the water sits below the original ground, metres. */
export const RIVER_WATER_DROP = 1;

/** Distance to the river's centreline; Infinity outside the river's box (the valley's reach). */
export function riverDistance(x: number, z: number): number {
  if (x < 650 || x > 1850) return Number.POSITIVE_INFINITY;
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < RIVER_POINTS.length - 1; index += 1) {
    const a = RIVER_POINTS[index]!;
    const b = RIVER_POINTS[index + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/** The height the river cuts away: a bed with soft banks. */
export function riverCarve(x: number, z: number): number {
  const distance = riverDistance(x, z);
  if (!Number.isFinite(distance) || distance > RIVER_HALF_WIDTH * 2.6) return 0;
  const t = distance / RIVER_HALF_WIDTH;
  return -RIVER_DEPTH * Math.exp(-1.9 * t * t);
}

/**
 * The land of the MVP map (map-mvp.ts): the valley is gentle; to the north the
 * chapada stands 105 m up behind a 150 m escarpment, with a ramp where the
 * road climbs it; round morros stand in the south-east, the south-west and the
 * west; and past the flown square the land is wild, with the serra on the
 * horizon to the south and the east.
 *
 * The river cuts a shallow canyon into the chapada and drops off its edge: by
 * the water the escarpment is a cliff, the waterfall. Off the chapada, inside
 * 70 m of the water there is no relief at all, so the water never climbs.
 */
export function reliefAt(x: number, z: number): number {
  const river = riverDistance(x, z);
  // The escarpment: 150 m across, narrowing to a cliff where the river falls.
  const near = smoothstep(30, 240, river);
  const face = 14 + (ESCARPMENT_WIDTH - 14) * near;
  const rim = rimAt(x);
  let north = smoothstep(rim - face / 2, rim + face / 2, z);
  // The ramp: along the road the face is a long slope instead.
  const ramp = segmentDistance(x, z, RAMP[0], RAMP[1]);
  const onRamp = 1 - smoothstep(RAMP_HALF, RAMP_HALF * 2.4, ramp.distance);
  if (onRamp > 0) north = north * (1 - onRamp) + smoothstep(0, 1, ramp.t) * onRamp;
  // The top is flat and gentle; the river's canyon is cut into it.
  const top = CHAPADA_HEIGHT + fbm(x / 1800, z / 1800, 103, 2) * 3;
  const canyon = CANYON_DEPTH * (1 - smoothstep(22, 110, river));
  const chapada = north * (top - canyon);

  const valley = smoothstep(70, 420, river);
  if (valley <= 0) return chapada;
  // The morros: round, a little lumpy.
  let morros = 0;
  for (const morro of MORROS) {
    const distance = Math.hypot(x - morro.at.x, z - morro.at.z);
    if (distance >= morro.radius) continue;
    const s = 1 - distance / morro.radius;
    const lump = 0.88 + 0.24 * (fbm(x / 160 + 2.1, z / 160 + 5.5, 109, 2) * 0.5 + 0.5);
    morros = Math.max(morros, morro.height * s * s * (3 - 2 * s) * lump);
  }
  // Past the flown square: hills, and the serra to the south (−Z) and the east (−X).
  const out = Math.max(Math.abs(x), Math.abs(z));
  const wild = smoothstep(2100, 3000, out);
  const hills = Math.max(0, fbm(x / 650 + 2.1, z / 650 + 5.5, 109, 3)) * 90 * wild;
  const ridge = 1 - Math.abs(fbm(x / 1400 + 9.2, z / 1400 - 4.4, 107, 4));
  const serraMask = Math.max(smoothstep(2300, 3500, -z), smoothstep(2300, 3500, -x));
  const serra = ridge * ridge * ridge * 340 * serraMask;
  return chapada + valley * (1 - north * 0.8) * (morros + hills + serra);
}

/** The ground: the relief with the river cut into it. */
export function terrainHeightAt(x: number, z: number): number {
  return baseHeightAt(x, z) + reliefAt(x, z) + riverCarve(x, z);
}

/** The water surface's height at a point on the centreline. */
export function riverWaterAt(x: number, z: number): number {
  // On the centreline the relief is the chapada's canyon floor alone: the water
  // runs along it and drops with it at the waterfall.
  return baseHeightAt(x, z) + reliefAt(x, z) - RIVER_WATER_DROP;
}

/** A cheap 0..1 variation, for ground colour and plant tint. */
export function landVariation(x: number, z: number): number {
  return fbm(x / 90 + 7.1, z / 90 - 2.3, 53, 2) * 0.5 + 0.5;
}
