import { fbm } from '@brasas/kernel';
import { groundColor } from './palette';
import {
  OUTER_CELL,
  OUTER_HALF,
  OUTER_INNER_CELL,
  OUTER_MARGIN,
  OUTER_SUNK_REACH,
  SKIRT_DEPTH,
  TERRAIN_STEP,
  TERRAIN_TILE,
  WORLD_HALF,
  landVariation,
  terrainHeightAt,
} from './height';

/**
 * The terrain as raw arrays, built off the main thread. The fine tiles carry a
 * brightness per vertex and say "read the painted field map": the colour of the
 * ground, and which crop texture it takes, come from that raster in the shader.
 * The coarse land beyond the fine tiles carries its own colour instead.
 */

export interface TerrainData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  /** 1: take the colour and the crop from the field map. 0: use the colour as it is. */
  readonly maps: Float32Array;
  readonly index: Uint16Array | Uint32Array;
  readonly triangles: number;
}

const linearChannel = (value: number): number =>
  value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);

function linearOf(hex: number): [number, number, number] {
  return [linearChannel(((hex >> 16) & 0xff) / 255), linearChannel(((hex >> 8) & 0xff) / 255), linearChannel((hex & 0xff) / 255)];
}

/**
 * The world baked once, at load: the height every 4 m and the ground's
 * brightness every 8 m over the 8 km. Everything streamed in flight reads
 * these instead of the noise, so a tile costs a copy, not a generation.
 */
export const GRID_STEP = 4;
export const GRID_SIDE = (WORLD_HALF * 2) / GRID_STEP + 1;
export const SHADE_SIDE = (WORLD_HALF * 2) / TERRAIN_STEP + 1;

export interface WorldGrid {
  /** GRID_SIDE² heights, row by row from (-WORLD_HALF, -WORLD_HALF). */
  readonly heights: Float32Array;
  /** SHADE_SIDE² brightness bytes (see `shadeOf`). */
  readonly shade: Uint8Array;
}

/** The ground's brightness: two scales of mottling, so a field is not a flat colour. */
export function brightnessAt(x: number, z: number): number {
  const coarse = landVariation(x, z);
  const fine = fbm(x / 13 + 3.3, z / 13 - 1.7, 61, 2) * 0.5 + 0.5;
  return 0.84 + 0.16 * coarse + 0.12 * fine;
}

const SHADE_LOW = 0.8;
const SHADE_SPAN = 0.36;
const shadeByte = (brightness: number): number => Math.round(((brightness - SHADE_LOW) / SHADE_SPAN) * 255);
const shadeOf = (byte: number): number => SHADE_LOW + (byte / 255) * SHADE_SPAN;

/** Rows [first, last) of the height grid. */
export function bakeHeightRows(first: number, last: number): Float32Array {
  const rows = new Float32Array((last - first) * GRID_SIDE);
  for (let iz = first; iz < last; iz += 1) {
    const z = -WORLD_HALF + iz * GRID_STEP;
    for (let ix = 0; ix < GRID_SIDE; ix += 1) {
      rows[(iz - first) * GRID_SIDE + ix] = terrainHeightAt(-WORLD_HALF + ix * GRID_STEP, z);
    }
  }
  return rows;
}

/** Rows [first, last) of the brightness grid. */
export function bakeShadeRows(first: number, last: number): Uint8Array {
  const rows = new Uint8Array((last - first) * SHADE_SIDE);
  for (let iz = first; iz < last; iz += 1) {
    const z = -WORLD_HALF + iz * TERRAIN_STEP;
    for (let ix = 0; ix < SHADE_SIDE; ix += 1) {
      rows[(iz - first) * SHADE_SIDE + ix] = shadeByte(brightnessAt(-WORLD_HALF + ix * TERRAIN_STEP, z));
    }
  }
  return rows;
}

/** The baked height at a point, bilinear between grid samples; the true height outside the grid. */
export function gridHeight(heights: Float32Array, x: number, z: number): number {
  const gx = (x + WORLD_HALF) / GRID_STEP;
  const gz = (z + WORLD_HALF) / GRID_STEP;
  if (gx < 0 || gz < 0 || gx >= GRID_SIDE - 1 || gz >= GRID_SIDE - 1) return terrainHeightAt(x, z);
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  const at = iz * GRID_SIDE + ix;
  const a = heights[at]!;
  const b = heights[at + 1]!;
  const c = heights[at + GRID_SIDE]!;
  const d = heights[at + GRID_SIDE + 1]!;
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** Whether a fine tile lies wholly on the baked grid. */
export function tileOnGrid(tx: number, ty: number): boolean {
  const x0 = tx * TERRAIN_TILE;
  const z0 = ty * TERRAIN_TILE;
  return x0 >= -WORLD_HALF && z0 >= -WORLD_HALF && x0 + TERRAIN_TILE <= WORLD_HALF && z0 + TERRAIN_TILE <= WORLD_HALF;
}

const TILE_CELLS = Math.round(TERRAIN_TILE / TERRAIN_STEP);
const TILE_SIDE = TILE_CELLS + 1;
/** The grid, then a skirt: the edge's vertices again, hung SKIRT_DEPTH lower. */
export const TILE_VERTICES = TILE_SIDE * TILE_SIDE + TILE_SIDE * 4;

/** The edge, walked once around. */
const TILE_EDGE: readonly number[] = (() => {
  const edge: number[] = [];
  for (let ix = 0; ix < TILE_SIDE; ix += 1) edge.push(ix);
  for (let iz = 0; iz < TILE_SIDE; iz += 1) edge.push(iz * TILE_SIDE + TILE_CELLS);
  for (let ix = TILE_CELLS; ix >= 0; ix -= 1) edge.push(TILE_CELLS * TILE_SIDE + ix);
  for (let iz = TILE_CELLS; iz >= 0; iz -= 1) edge.push(iz * TILE_SIDE);
  return edge;
})();

/** Every fine tile has the same triangles: one index, shared. */
export function tileIndex(): Uint16Array {
  const cells = TILE_CELLS;
  const side = TILE_SIDE;
  const skirtQuads = TILE_EDGE.length - 1;
  const index = new Uint16Array(cells * cells * 6 + skirtQuads * 12);
  let at = 0;
  for (let iz = 0; iz < cells; iz += 1) {
    for (let ix = 0; ix < cells; ix += 1) {
      const a = iz * side + ix;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;
      // Seen from above these wind counter-clockwise, so the normals face up.
      index.set([a, d, b, a, c, d], at);
      at += 6;
    }
  }
  // The skirt's faces, both windings: it is seen from outside the tile and
  // there is no inside to choose by. Under a neighbour it is buried.
  for (let k = 0; k < skirtQuads; k += 1) {
    const a = TILE_EDGE[k]!;
    const b = TILE_EDGE[k + 1]!;
    const c = side * side + k;
    const d = c + 1;
    index.set([a, b, c, b, d, c, a, c, b, b, c, d], at);
    at += 12;
  }
  return index;
}

export interface TileArrays {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
}

export function tileArrays(): TileArrays {
  return {
    positions: new Float32Array(TILE_VERTICES * 3),
    normals: new Float32Array(TILE_VERTICES * 3),
    colors: new Float32Array(TILE_VERTICES * 3),
  };
}

/**
 * Fills a fine tile's arrays. From the baked grid when there is one (a copy
 * and a difference per vertex: what the frame can afford), from the noise
 * otherwise (the worker, past the grid's edge).
 */
export function fillTile(tx: number, ty: number, out: TileArrays, grid: WorldGrid | null): void {
  const step = TERRAIN_STEP;
  const side = TILE_SIDE;
  const x0 = tx * TERRAIN_TILE;
  const z0 = ty * TERRAIN_TILE;
  const { positions, normals, colors } = out;
  const baked = grid !== null && tileOnGrid(tx, ty);
  const stride = step / GRID_STEP;
  const gx0 = (x0 + WORLD_HALF) / GRID_STEP;
  const gz0 = (z0 + WORLD_HALF) / GRID_STEP;
  const sx0 = (x0 + WORLD_HALF) / step;
  const sz0 = (z0 + WORLD_HALF) / step;
  const heights = grid?.heights;
  const sample = (gx: number, gz: number): number => {
    const cx = Math.min(GRID_SIDE - 1, Math.max(0, gx));
    const cz = Math.min(GRID_SIDE - 1, Math.max(0, gz));
    return heights![cz * GRID_SIDE + cx]!;
  };

  for (let iz = 0; iz < side; iz += 1) {
    for (let ix = 0; ix < side; ix += 1) {
      const index = iz * side + ix;
      const x = x0 + ix * step;
      const z = z0 + iz * step;
      positions[index * 3] = x;
      positions[index * 3 + 2] = z;
      let brightness: number;
      if (baked) {
        const gx = gx0 + ix * stride;
        const gz = gz0 + iz * stride;
        const at = gz * GRID_SIDE + gx;
        const h = heights![at]!;
        positions[index * 3 + 1] = h;
        // The slope across a whole step each way: the same as the analytic tiles, and continuous across tiles.
        // Only the world's own edge needs the clamped read.
        const inside = gx >= stride && gz >= stride && gx + stride < GRID_SIDE && gz + stride < GRID_SIDE;
        const dx = inside
          ? (heights![at + stride]! - heights![at - stride]!) / (2 * step)
          : (sample(gx + stride, gz) - sample(gx - stride, gz)) / (2 * step);
        const dz = inside
          ? (heights![at + stride * GRID_SIDE]! - heights![at - stride * GRID_SIDE]!) / (2 * step)
          : (sample(gx, gz + stride) - sample(gx, gz - stride)) / (2 * step);
        const inverse = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
        normals[index * 3] = -dx * inverse;
        normals[index * 3 + 1] = inverse;
        normals[index * 3 + 2] = -dz * inverse;
        brightness = shadeOf(grid.shade[(sz0 + iz) * SHADE_SIDE + sx0 + ix]!);
      } else {
        positions[index * 3 + 1] = terrainHeightAt(x, z);
        brightness = brightnessAt(x, z);
      }
      colors[index * 3] = brightness;
      colors[index * 3 + 1] = brightness;
      colors[index * 3 + 2] = brightness;
    }
  }
  if (!baked) normals.set(normalsOf(positions.subarray(0, side * side * 3), side, step));

  TILE_EDGE.forEach((source, k) => {
    const twin = side * side + k;
    positions[twin * 3] = positions[source * 3]!;
    positions[twin * 3 + 1] = positions[source * 3 + 1]! - SKIRT_DEPTH;
    positions[twin * 3 + 2] = positions[source * 3 + 2]!;
    for (let c = 0; c < 3; c += 1) {
      colors[twin * 3 + c] = colors[source * 3 + c]!;
      normals[twin * 3 + c] = normals[source * 3 + c]!;
    }
  });
}

/** A fine tile from the noise, for the worker. */
export function buildTileData(tx: number, ty: number): TerrainData {
  const arrays = tileArrays();
  fillTile(tx, ty, arrays, null);
  const index = tileIndex();
  return { ...arrays, maps: new Float32Array(TILE_VERTICES).fill(1), index, triangles: index.length / 3 };
}

/** Smooth normals from the heightfield, so the main thread only uploads them. */
function normalsOf(positions: Float32Array, side: number, step: number): Float32Array {
  const normals = new Float32Array(side * side * 3);
  const height = (ix: number, iz: number): number => {
    const x = Math.min(side - 1, Math.max(0, ix));
    const z = Math.min(side - 1, Math.max(0, iz));
    return positions[(z * side + x) * 3 + 1] ?? 0;
  };
  for (let iz = 0; iz < side; iz += 1) {
    for (let ix = 0; ix < side; ix += 1) {
      const index = iz * side + ix;
      const dx = (height(ix + 1, iz) - height(ix - 1, iz)) / (2 * step);
      const dz = (height(ix, iz + 1) - height(ix, iz - 1)) / (2 * step);
      const length = Math.hypot(dx, 1, dz);
      normals[index * 3] = -dx / length;
      normals[index * 3 + 1] = 1 / length;
      normals[index * 3 + 2] = -dz / length;
    }
  }
  return normals;
}

/**
 * The land beyond the fine tiles, one coarse sheet out to the fog.
 *
 * The sheet has no hole: it runs under the fine tiles too, so wherever no fine
 * tile stands (they follow the camera and skip the far ones off screen) the
 * ground is still there. Under the fine tiles it must stay below them: its
 * 128 m triangles cut straight across a valley the fine tiles follow. So each
 * cell is sampled at the fine tiles' own scale, and its corners are sunk by
 * as much as its flat triangles stand above the true ground there, plus a
 * margin. A sunk corner only lowers the sheet, so it never shows through; the
 * fine tiles' skirts close the step at their edge.
 */
/**
 * The coarse sheet's grid lines along one axis: 64 m inside the generated
 * world, 128 m past it, out to the fog. The same on both axes.
 */
export function outerAxis(): Float64Array {
  const lines: number[] = [];
  for (let at = -WORLD_HALF; at <= WORLD_HALF + 1e-6; at += OUTER_INNER_CELL) lines.push(at);
  for (let at = WORLD_HALF + OUTER_CELL; at < OUTER_HALF + OUTER_CELL; at += OUTER_CELL) {
    lines.push(at);
    lines.unshift(-at);
  }
  return new Float64Array(lines);
}

/** The coarse sheet's own arrays, the part worth baking: heights (sunk) and colours. */
export interface OuterBake {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
}

export function buildOuterData(heights: Float32Array | null = null): TerrainData {
  return outerFromBake(bakeOuter(heights));
}

/** The coarse sheet's heights and colours; with a baked grid, its heights come from it where it reaches. */
export function bakeOuter(heights: Float32Array | null = null): OuterBake {
  const heightAt = heights ? (x: number, z: number): number => gridHeight(heights, x, z) : terrainHeightAt;
  const axis = outerAxis();
  const side = axis.length;
  const positions = new Float32Array(side * side * 3);
  const colors = new Float32Array(side * side * 3);
  const forest = linearOf(0x4e6639);
  const open = linearOf(groundColor('pasture'));

  for (let iz = 0; iz < side; iz += 1) {
    for (let ix = 0; ix < side; ix += 1) {
      const index = iz * side + ix;
      const x = axis[ix]!;
      const z = axis[iz]!;
      positions[index * 3] = x;
      positions[index * 3 + 1] = heightAt(x, z);
      positions[index * 3 + 2] = z;
      // Inside the world the painted field map colours it, as it does the fine
      // tiles: the far land shows the same talhões and woods, not a guess.
      if (Math.abs(x) < WORLD_HALF && Math.abs(z) < WORLD_HALF) {
        const shade = 0.9 + 0.1 * (fbm(x / 34, z / 34, 91, 2) * 0.5 + 0.5);
        colors[index * 3] = shade;
        colors[index * 3 + 1] = shade;
        colors[index * 3 + 2] = shade;
        continue;
      }
      // Past it, a coarse land cover: woods in patches, open land between them.
      const mask = fbm(x / 3400, z / 3400, 71, 3) * 0.5 + 0.5;
      const wood = Math.min(1, Math.max(0, (mask - 0.52) * 3));
      const variation =
        0.84 +
        0.16 * (fbm(x / 700, z / 700, 83, 2) * 0.5 + 0.5) +
        0.12 * (fbm(x / 34, z / 34, 91, 2) * 0.5 + 0.5);
      colors[index * 3] = (open[0] + (forest[0] - open[0]) * wood) * variation;
      colors[index * 3 + 1] = (open[1] + (forest[1] - open[1]) * wood) * variation;
      colors[index * 3 + 2] = (open[2] + (forest[2] - open[2]) * wood) * variation;
    }
  }

  sinkUnderFine(positions, axis, heightAt);
  return { positions, colors };
}

/** The coarse sheet's mesh arrays from its bake: normals and triangles, no noise. */
export function outerFromBake(bake: OuterBake): TerrainData {
  const axis = outerAxis();
  const side = axis.length;
  const cells = side - 1;
  const { positions, colors } = bake;
  // Inside the world the coarse land reads the field map too (see bakeOuter).
  const maps = new Float32Array(side * side);
  for (let iz = 0; iz < side; iz += 1) {
    for (let ix = 0; ix < side; ix += 1) {
      if (Math.abs(axis[ix]!) < WORLD_HALF && Math.abs(axis[iz]!) < WORLD_HALF) maps[iz * side + ix] = 1;
    }
  }
  const indices = new Uint32Array(cells * cells * 6);
  let at = 0;
  for (let iz = 0; iz < cells; iz += 1) {
    for (let ix = 0; ix < cells; ix += 1) {
      const a = iz * side + ix;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;
      indices.set([a, d, b, a, c, d], at);
      at += 6;
    }
  }

  return {
    positions,
    normals: outerNormals(positions, axis),
    colors,
    maps,
    index: indices,
    triangles: indices.length / 3,
  };
}

/**
 * Lowers the coarse sheet's corners, inside the reach of the fine tiles, so
 * that none of its triangles stands above the true ground: every cell is
 * sampled every 16 m, and each of its corners sinks by the most its triangle
 * stands above a sample, plus `OUTER_MARGIN`.
 */
function sinkUnderFine(positions: Float32Array, axis: Float64Array, heightAt: (x: number, z: number) => number): void {
  const side = axis.length;
  const sink = new Float32Array(side * side);
  let first = 0;
  while (axis[first + 1]! < -OUTER_SUNK_REACH) first += 1;
  let last = side - 1;
  while (axis[last - 1]! > OUTER_SUNK_REACH) last -= 1;
  const height = (ix: number, iz: number): number => positions[(iz * side + ix) * 3 + 1]!;
  for (let iz = first; iz < last; iz += 1) {
    for (let ix = first; ix < last; ix += 1) {
      const cellX = axis[ix + 1]! - axis[ix]!;
      const cellZ = axis[iz + 1]! - axis[iz]!;
      const samples = Math.round(Math.max(cellX, cellZ) / 16);
      const ha = height(ix, iz);
      const hb = height(ix + 1, iz);
      const hc = height(ix, iz + 1);
      const hd = height(ix + 1, iz + 1);
      const x0 = axis[ix]!;
      const z0 = axis[iz]!;
      let excess = 0;
      for (let sv = 0; sv <= samples; sv += 1) {
        for (let su = 0; su <= samples; su += 1) {
          const u = su / samples;
          const v = sv / samples;
          // The cell is split a–d: (a, d, b) where u ≥ v, (a, c, d) where v ≥ u.
          const plane = u >= v ? ha + (hb - ha) * u + (hd - hb) * v : ha + (hd - hc) * u + (hc - ha) * v;
          excess = Math.max(excess, plane - heightAt(x0 + u * cellX, z0 + v * cellZ));
        }
      }
      const drop = excess + OUTER_MARGIN;
      for (const corner of [iz * side + ix, iz * side + ix + 1, (iz + 1) * side + ix, (iz + 1) * side + ix + 1]) {
        sink[corner] = Math.max(sink[corner]!, drop);
      }
    }
  }
  let deepest = 0;
  for (let index = 0; index < sink.length; index += 1) {
    positions[index * 3 + 1] = positions[index * 3 + 1]! - sink[index]!;
    deepest = Math.max(deepest, sink[index]!);
  }
  outerReport.deepestSink = deepest;
}

/** The coarse sheet's smooth normals, on its uneven grid. */
function outerNormals(positions: Float32Array, axis: Float64Array): Float32Array {
  const side = axis.length;
  const normals = new Float32Array(side * side * 3);
  const height = (ix: number, iz: number): number => positions[(iz * side + ix) * 3 + 1]!;
  for (let iz = 0; iz < side; iz += 1) {
    const z0 = Math.max(0, iz - 1);
    const z1 = Math.min(side - 1, iz + 1);
    for (let ix = 0; ix < side; ix += 1) {
      const x0 = Math.max(0, ix - 1);
      const x1 = Math.min(side - 1, ix + 1);
      const dx = (height(x1, iz) - height(x0, iz)) / (axis[x1]! - axis[x0]!);
      const dz = (height(ix, z1) - height(ix, z0)) / (axis[z1]! - axis[z0]!);
      const length = Math.hypot(dx, 1, dz);
      const index = (iz * side + ix) * 3;
      normals[index] = -dx / length;
      normals[index + 1] = 1 / length;
      normals[index + 2] = -dz / length;
    }
  }
  return normals;
}

/** What the last coarse build found: how deep the sheet had to sink. */
export const outerReport = { deepestSink: 0 };
