import { fbm, mix2 } from '@brasas/kernel';
import { PALETTE } from './palette';
import {
  CLEARING,
  COVER_BY_KIND,
  THICKET,
  cerradoAt,
  FIELD_MATA,
  FIELD_NONE,
  FIELD_SCRUB,
  SPECIES_BY_KIND,
  SPECIES_SCALE,
  SPECIES_OPEN,
  SPECIES_VEREDA,
  TREE_SCALE_BY_KIND,
  VEREDA_REACH,
} from './fields-data';
import { PLANT_KINDS, type PlantKind } from './kinds';
import { WORLD_HALF, riverDistance } from './height';
import { gridHeight } from './terrain-data';

/**
 * Where the plants stand, baked once for the whole world at load and decoded
 * in flight. Pure: no Three, no DOM, no clock — it runs in the bake workers.
 *
 * The bake keeps only where each plant stands and what it is: three 16-bit
 * numbers, its position in its 256 m tile and a code. Everything else (its
 * turn, size, tint, height on the ground) comes back from the position when
 * the tile is decoded, so a record is six bytes and the whole world fits in a
 * few megabytes.
 *
 * Cozy, not dense: the open land is clean, crops stand in their fields, scrub
 * is rare, and trees stand in the matas — the mata ciliar along the river and
 * the capão — in groves with clearings between, plus the odd lone tree.
 */

/** A vegetation tile: 256 m, 32 a side over the world. */
export const VEG_BAKE_TILE = 256;
export const VEG_BAKE_SIDE = (WORLD_HALF * 2) / VEG_BAKE_TILE;
/** A record's position unit: 1/256 m. */
const UNIT = 256;
/** Codes below this are crops (their index in PLANT_KINDS); from it up, a tree species. */
export const TREE_CODE = 16;

/** Instances per square metre, where the ground grows that kind. */
const DENSITY: Readonly<Record<PlantKind, number>> = {
  corn: 0.05,
  cane: 0.03,
  capim: 0.02,
  scrub: 0.004,
  tree: 0.012,
  soy: 0.045,
  rice: 0.035,
  // The termite mounds of the open cerrado: a few to the hectare.
  mound: 0.0012,
};

/**
 * Trees grow in groves: a slow noise over the land, and a tree stands only
 * where it is above this. About four tenths of the land is grove.
 */
const TREE_CLUMP = 0.55;
const groveAt = (x: number, z: number): number => fbm(x / 170 + 4.3, z / 170 - 1.7, 61, 2) * 0.5 + 0.5;

/** Nothing grows on a face steeper than this (rise over run): the escarpment is bare laterite. */
const STEEP_CROP = 0.32;
const STEEP_TREE = 0.5;

/** Every species any ground can grow; a tree's code is TREE_CODE + its index here. */
export const ALL_SPECIES: readonly string[] = [
  ...new Set([...Object.values(SPECIES_BY_KIND).flat(), ...SPECIES_OPEN, ...SPECIES_VEREDA]),
];

const SIZE: Readonly<Record<PlantKind, readonly [number, number]>> = {
  corn: [0.9, 1.15],
  cane: [0.9, 1.2],
  capim: [0.85, 1.2],
  scrub: [0.7, 1.3],
  tree: [0.75, 1.45],
  soy: [0.85, 1.15],
  rice: [0.85, 1.15],
  mound: [0.7, 1.5],
};

/** A bunch of each crop: width and height in metres, applied by the matrix. */
const SPECK: Readonly<Record<PlantKind, readonly [number, number]>> = {
  corn: [0.95, 2.05],
  cane: [1.1, 2.55],
  capim: [1.15, 0.95],
  scrub: [1.9, 0.95],
  tree: [1, 1],
  soy: [0.9, 0.75],
  rice: [0.65, 0.85],
  mound: [1.4, 1.6],
};

const TINTS: Readonly<Record<PlantKind, readonly number[]>> = {
  corn: [PALETTE.corn, PALETTE.corn, PALETTE.cornLight, PALETTE.cornDry],
  cane: [PALETTE.cane, PALETTE.cane, PALETTE.caneLight],
  capim: [PALETTE.capim, PALETTE.capimLight, PALETTE.groundAlt],
  scrub: [PALETTE.scrub, PALETTE.scrub, PALETTE.leafDark],
  tree: [0xffffff],
  soy: [PALETTE.soy, PALETTE.soy, PALETTE.soyLight, PALETTE.soyDark],
  rice: [PALETTE.rice, PALETTE.riceLight],
  mound: [PALETTE.mound, PALETTE.moundDark],
};

/** A number in 0..1 from a world point and a salt. The same point gives the same number. */
function rnd(x: number, z: number, salt: number): number {
  const seed = (0x9e3779b1 ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  return (mix2(Math.round(x * 8), Math.round(z * 8), seed) >>> 8) / 0x01000000;
}

const LINEAR = new Map<number, readonly [number, number, number]>();
function linearOf(hex: number): readonly [number, number, number] {
  let found = LINEAR.get(hex);
  if (!found) {
    const channel = (value: number): number =>
      value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    found = [channel(((hex >> 16) & 0xff) / 255), channel(((hex >> 8) & 0xff) / 255), channel((hex & 0xff) / 255)];
    LINEAR.set(hex, found);
  }
  return found;
}

/** The painted field map's kinds: one byte per 4 m cell, the same raster the ground shows. */
export interface KindRaster {
  readonly kinds: Uint8Array;
  readonly size: number;
  readonly half: number;
}

function kindAt(raster: KindRaster, x: number, z: number): number {
  const cell = (raster.half * 2) / raster.size;
  const ix = Math.floor((x + raster.half) / cell);
  const iz = Math.floor((z + raster.half) / cell);
  if (ix < 0 || iz < 0 || ix >= raster.size || iz >= raster.size) return FIELD_NONE;
  return raster.kinds[iz * raster.size + ix] ?? FIELD_NONE;
}

function slopeAt(heights: Float32Array, x: number, z: number): number {
  const dx = (gridHeight(heights, x + 4, z) - gridHeight(heights, x - 4, z)) / 8;
  const dz = (gridHeight(heights, x, z + 4) - gridHeight(heights, x, z - 4)) / 8;
  return Math.hypot(dx, dz);
}

/**
 * One tile's plants as records: [x, z, code] per plant, x and z in 1/256 m
 * from the tile's corner. Every kind stands on a world-aligned jittered grid,
 * so a field does not step at a tile edge; the painted kind says whether it
 * grows there, and the slope whether it can.
 */
export function bakeVegetationTile(tx: number, tz: number, heights: Float32Array, raster: KindRaster, density = 1): Uint16Array {
  const size = VEG_BAKE_TILE;
  const x0 = -WORLD_HALF + tx * size;
  const z0 = -WORLD_HALF + tz * size;
  const x1 = x0 + size;
  const z1 = z0 + size;
  const out: number[] = [];
  const push = (x: number, z: number, code: number): void => {
    out.push(
      Math.min(65535, Math.max(0, Math.round((x - x0) * UNIT))),
      Math.min(65535, Math.max(0, Math.round((z - z0) * UNIT))),
      code,
    );
  };

  PLANT_KINDS.forEach((kind, code) => {
    if (kind === 'tree') return;
    const step = 1 / Math.sqrt(DENSITY[kind] * density);
    const jitter = step * 0.45;
    for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) {
      for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) {
        const field = kindAt(raster, x, z);
        let coverScale = COVER_BY_KIND[field]?.[kind] ?? 0;
        if (coverScale <= 0 || rnd(x, z, 13) > coverScale) continue;
        // The open cerrado: bushes in clumps, never one by one; bare in the clearings.
        if (field === FIELD_NONE) {
          if (kind === 'scrub' && groveAt(x, z) < TREE_CLUMP) continue;
          const mood = cerradoAt(x, z);
          coverScale = mood < CLEARING ? 0.15 : Math.min(1.6, 0.5 + mood / THICKET);
          if (rnd(x, z, 14) > coverScale) continue;
        }
        const px = Math.min(x1 - 0.01, Math.max(x0, x + (rnd(x, z, 11) - 0.5) * jitter));
        const pz = Math.min(z1 - 0.01, Math.max(z0, z + (rnd(x, z, 12) - 0.5) * jitter));
        if (slopeAt(heights, px, pz) > STEEP_CROP) continue;
        push(px, pz, code);
      }
    }
  });

  {
    const step = 1 / Math.sqrt(DENSITY.tree * density);
    for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) {
      for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) {
        const field = kindAt(raster, x, z);
        // The veredas: by the river the open land grows buritis, several times as many.
        const vereda = field !== FIELD_MATA && riverDistance(x, z) < VEREDA_REACH;
        let cover = (TREE_SCALE_BY_KIND[field] ?? 0) * (vereda ? 5 : 1);
        if (cover <= 0 || rnd(x, z, 21) > cover) continue;
        // Lone trees thin out in the clearings and gather toward the thickets.
        if (field === FIELD_NONE && !vereda) {
          const mood = cerradoAt(x, z);
          cover = mood < CLEARING ? 0.1 : mood / THICKET;
          if (rnd(x, z, 25) > cover) continue;
        }
        // The cerrado's scrub grows in clumps; a capão or the mata ciliar is wood all through.
        if (field === FIELD_SCRUB && groveAt(x, z) < TREE_CLUMP) continue;
        const px = Math.min(x1 - 0.01, Math.max(x0, x + (rnd(x, z, 22) - 0.5) * step * 0.5));
        const pz = Math.min(z1 - 0.01, Math.max(z0, z + (rnd(x, z, 23) - 0.5) * step * 0.5));
        // The point may have wandered onto the bank or a path: ask the ground again.
        const there = kindAt(raster, px, pz);
        if (there !== field) continue;
        if (slopeAt(heights, px, pz) > STEEP_TREE) continue;
        const options = vereda ? SPECIES_VEREDA : field === FIELD_NONE ? SPECIES_OPEN : (SPECIES_BY_KIND[field] ?? SPECIES_OPEN);
        const species = options[Math.floor(rnd(x, z, 24) * options.length) % options.length] ?? SPECIES_OPEN[0]!;
        push(px, pz, TREE_CODE + Math.max(0, ALL_SPECIES.indexOf(species)));
      }
    }
  }
  return new Uint16Array(out);
}

/** A decoded tile: crops in one list, trees in one list per species. */
export interface DecodedTile {
  readonly crops: InstanceList;
  readonly trees: ReadonlyMap<number, InstanceList>;
}

export interface InstanceList {
  /** 16 floats a plant, column-major. */
  readonly matrices: Float32Array;
  /** 3 floats a plant, linear. */
  readonly colors: Float32Array;
  readonly count: number;
}

/** Writes one instance's matrix (column-major, rotation about Y) and its tint. */
function writeInstance(
  matrices: Float32Array,
  colors: Float32Array,
  at: number,
  x: number,
  y: number,
  z: number,
  turn: number,
  sx: number,
  sy: number,
  sz: number,
  r: number,
  g: number,
  b: number,
): void {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const m = at * 16;
  matrices[m] = c * sx;
  matrices[m + 1] = 0;
  matrices[m + 2] = -s * sx;
  matrices[m + 3] = 0;
  matrices[m + 4] = 0;
  matrices[m + 5] = sy;
  matrices[m + 6] = 0;
  matrices[m + 7] = 0;
  matrices[m + 8] = s * sz;
  matrices[m + 9] = 0;
  matrices[m + 10] = c * sz;
  matrices[m + 11] = 0;
  matrices[m + 12] = x;
  matrices[m + 13] = y;
  matrices[m + 14] = z;
  matrices[m + 15] = 1;
  colors[at * 3] = r;
  colors[at * 3 + 1] = g;
  colors[at * 3 + 2] = b;
}

/**
 * Turns a tile's records into instance lists: a hash of the position gives
 * each plant its turn, size and tint, the baked grid its height. No noise:
 * a tile decodes in a fraction of a millisecond.
 */
export function decodeVegetationTile(tx: number, tz: number, records: Uint16Array, heights: Float32Array): DecodedTile {
  const x0 = -WORLD_HALF + tx * VEG_BAKE_TILE;
  const z0 = -WORLD_HALF + tz * VEG_BAKE_TILE;
  const total = records.length / 3;
  let cropCount = 0;
  const treeCounts = new Map<number, number>();
  for (let index = 0; index < total; index += 1) {
    const code = records[index * 3 + 2]!;
    if (code < TREE_CODE) cropCount += 1;
    else treeCounts.set(code, (treeCounts.get(code) ?? 0) + 1);
  }
  const crops = { matrices: new Float32Array(cropCount * 16), colors: new Float32Array(cropCount * 3), count: cropCount };
  const trees = new Map<number, InstanceList>();
  const filled = new Map<number, number>();
  for (const [code, count] of treeCounts) {
    trees.set(code, { matrices: new Float32Array(count * 16), colors: new Float32Array(count * 3), count });
    filled.set(code, 0);
  }

  let cropAt = 0;
  for (let index = 0; index < total; index += 1) {
    const x = x0 + records[index * 3]! / UNIT;
    const z = z0 + records[index * 3 + 1]! / UNIT;
    const code = records[index * 3 + 2]!;
    const y = gridHeight(heights, x, z);
    if (code < TREE_CODE) {
      const kind = PLANT_KINDS[code] ?? 'capim';
      const turn = rnd(x, z, 1) * Math.PI * 2;
      const [low, high] = SIZE[kind];
      const scale = low + rnd(x, z, 2) * (high - low);
      const stretch = 0.9 + rnd(x, z, 3) * 0.25;
      const [width, height] = SPECK[kind];
      const options = TINTS[kind];
      const base = linearOf(options[Math.floor(rnd(x, z, 4) * options.length) % options.length] ?? 0xffffff);
      const shade = 0.88 + rnd(x, z, 5) * 0.22;
      writeInstance(
        crops.matrices,
        crops.colors,
        cropAt,
        x,
        y,
        z,
        turn,
        width * scale,
        height * scale * stretch,
        width * scale,
        base[0] * shade,
        base[1] * shade,
        base[2] * shade,
      );
      cropAt += 1;
    } else {
      const list = trees.get(code)!;
      const at = filled.get(code)!;
      filled.set(code, at + 1);
      const turn = rnd(x, z, 25) * Math.PI * 2;
      const [low, high] = SIZE.tree;
      const size = (low + rnd(x, z, 26) * (high - low)) * (SPECIES_SCALE[ALL_SPECIES[code - TREE_CODE] ?? ''] ?? 1);
      const shade = 0.86 + rnd(x, z, 27) * 0.26;
      writeInstance(list.matrices, list.colors, at, x, y, z, turn, size, size, size, shade, shade, shade);
    }
  }
  return { crops, trees };
}
