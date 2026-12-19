import { fbm, valueNoise } from '@brasas/kernel';
import { PALETTE } from './palette';
import type { PlantKind } from './kinds';
import {
  FIELD_CANE,
  FIELD_CARREADOR,
  FIELD_CORN,
  FIELD_MATA,
  FIELD_NONE,
  FIELD_PASTURE,
  FIELD_PRACA,
  FIELD_RICE,
  FIELD_ROAD,
  FIELD_SCRUB,
  FIELD_SOIL,
  FIELD_SOY,
  FIELD_SOY_CONTOUR,
  FIELD_STRIP,
  FIELD_TAIPA,
  FIELD_TOWN,
  FIELD_VEREDA,
  FIELD_HORTA,
  FIELDS,
  type FieldPolygon,
  type Point,
} from './map-mvp';

/**
 * The fields as polygons, the way the Prestes map editor paints them: each
 * talhão is a polygon with an irregular edge, and the query point is warped by
 * noise before the test, so no boundary is a ruled line. The same function
 * answers the worker (where a plant may stand) and the field-map raster (what
 * colour the ground is). The polygons themselves are the MVP map's (map-mvp.ts).
 *
 * Pure: no Three, no DOM. It runs in the worker.
 */

export {
  FIELD_NONE,
  FIELD_CORN,
  FIELD_CANE,
  FIELD_PASTURE,
  FIELD_MATA,
  FIELD_SCRUB,
  FIELD_SOIL,
  FIELD_STRIP,
  FIELD_SOY,
  FIELD_RICE,
  FIELD_ROAD,
  FIELD_TOWN,
  FIELD_SOY_CONTOUR,
  FIELD_TAIPA,
  FIELD_PRACA,
  FIELD_CARREADOR,
  FIELD_VEREDA,
  FIELD_HORTA,
  FIELDS,
  type FieldPolygon,
  type Point,
};

export const FIELD_COLOURS: Readonly<Record<number, number>> = {
  [FIELD_NONE]: PALETTE.ground,
  [FIELD_CORN]: PALETTE.corn,
  [FIELD_CANE]: PALETTE.cane,
  [FIELD_PASTURE]: PALETTE.pasture,
  [FIELD_MATA]: PALETTE.mataFloor,
  [FIELD_SCRUB]: PALETTE.scrub,
  [FIELD_SOIL]: PALETTE.soil,
  [FIELD_STRIP]: PALETTE.strip,
  [FIELD_SOY]: PALETTE.soy,
  [FIELD_SOY_CONTOUR]: PALETTE.soy,
  [FIELD_RICE]: PALETTE.rice,
  [FIELD_TAIPA]: PALETTE.taipa,
  [FIELD_ROAD]: PALETTE.road,
  [FIELD_TOWN]: PALETTE.town,
  [FIELD_PRACA]: PALETTE.praca,
  [FIELD_CARREADOR]: PALETTE.carreador,
  [FIELD_VEREDA]: PALETTE.vereda,
  [FIELD_HORTA]: PALETTE.vereda,
};

/**
 * How thick each plant grows on each ground, 0..1 of its density; a ground
 * not listed grows nothing. The open land is native cerrado, thin: a little
 * capim, the odd bush and the termite mounds.
 */
export const COVER_BY_KIND: Readonly<Record<number, Partial<Record<PlantKind, number>>>> = {
  [FIELD_NONE]: { capim: 0.1, scrub: 0.35, mound: 1 },
  [FIELD_CORN]: { corn: 1 },
  [FIELD_CANE]: { cane: 1 },
  [FIELD_SOY]: { soy: 1 },
  [FIELD_SOY_CONTOUR]: { soy: 1 },
  [FIELD_RICE]: { rice: 1 },
  [FIELD_PASTURE]: { capim: 0.35, mound: 0.6 },
  // The thickets of cerrado denso: bushes in clumps, capim between.
  [FIELD_SCRUB]: { scrub: 1, capim: 0.25 },
  [FIELD_VEREDA]: { capim: 0.5 },
  // The greens in their beds: low, thick, no bush to fly into.
  [FIELD_HORTA]: { capim: 0.7 },
};

/** How many trees, against the land's own density. */
export const TREE_SCALE_BY_KIND: Readonly<Record<number, number>> = {
  [FIELD_NONE]: 0.012,
  [FIELD_MATA]: 1,
  [FIELD_PASTURE]: 0.02,
  [FIELD_SCRUB]: 0.12,
  [FIELD_VEREDA]: 0.03,
};

/** The species of each ground, as the Prestes biomes mix them. */
export const SPECIES_BY_KIND: Readonly<Record<number, readonly string[]>> = {
  [FIELD_MATA]: ['tree-broad', 'jequitiba', 'mulungu', 'manaca', 'palmito-jucara', 'pau-brasil'],
  [FIELD_SCRUB]: ['cerrado-tree', 'aroeira', 'barbatimao', 'cagaita', 'ipe', 'ipe-flowering'],
  // The pasture's lone trees: palms (the tucumã and the juçara stand in for the macaúba and the
  // jerivá), a pequizeiro left for the shade, an ipê in flower (the owner, 12/12).
  [FIELD_PASTURE]: ['tucuma', 'tucuma', 'palmito-jucara', 'cerrado-tree', 'ipe-flowering', 'ipe-branco'],
};
/** The open cerrado's lone trees: the pequizeiro (cerrado-tree) first; now and then an ipê in flower, yellow or white. */
export const SPECIES_OPEN: readonly string[] = ['cerrado-tree', 'cerrado-tree', 'ipe', 'cagaita', 'barbatimao', 'ipe-flowering', 'ipe-branco', 'tucuma'];
/**
 * Each species' size against its Prestes model, on top of the plants' own spread: the models are
 * built small (an ipê of 6 m, a buriti of 8), and beside the aircraft they read as shrubs.
 */
export const SPECIES_SCALE: Readonly<Record<string, number>> = {
  buriti: 2.1,
  tucuma: 1.5,
  'palmito-jucara': 1.5,
  ipe: 1.5,
  'ipe-flowering': 1.5,
  'ipe-branco': 1.5,
  'cerrado-tree': 1.25,
  aroeira: 1.2,
  barbatimao: 1.15,
  cagaita: 1.15,
  'tree-broad': 1.3,
  jequitiba: 1.4,
  mulungu: 1.3,
  manaca: 1.2,
  'pau-brasil': 1.3,
};
/** By the river, in the veredas: the buriti. */
export const SPECIES_VEREDA: readonly string[] = ['buriti'];
/** How far from the river the veredas reach, metres. */
export const VEREDA_REACH = 220;

/** How far a talhão's boundary wanders, metres: a planted edge, nearly straight. */
const WARP = 14;

/** The point moved by the boundary noise: what makes a field edge organic. */
export function warped(x: number, z: number): [number, number] {
  return warpedBy(x, z, WARP);
}

function warpedBy(x: number, z: number, amount: number): [number, number] {
  return [
    x + (valueNoise(x / 78, z / 78, 71) - 0.5) * amount + (valueNoise(x / 21, z / 21, 83) - 0.5) * amount * 0.25,
    z + (valueNoise(x / 78 + 5.3, z / 78 - 2.1, 97) - 0.5) * amount + (valueNoise(x / 21 + 1.7, z / 21 + 3.9, 89) - 0.5) * amount * 0.25,
  ];
}

/**
 * The domain warp of the wild land, in two scales: a slow one that bends the
 * outline by tens of metres, and a quick one that frays it. A capão, the mata,
 * the pasture and the cerrado's thickets have no straight side anywhere.
 */
export function wildWarp(x: number, z: number, amount = 1): [number, number] {
  const bx = (fbm(x / 260 + 3.1, z / 260 - 7.7, 131, 2) * 46 + (valueNoise(x / 55, z / 55, 137) - 0.5) * 18) * amount;
  const bz = (fbm(x / 260 - 4.6, z / 260 + 2.2, 139, 2) * 46 + (valueNoise(x / 55 + 9.1, z / 55 - 3.3, 149) - 0.5) * 18) * amount;
  return [x + bx, z + bz];
}

export function insidePolygon(points: readonly Point[], x: number, z: number): boolean {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
    const a = points[index]!;
    const b = points[previous]!;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/** Signed distance to a polygon's outline, metres: negative inside. */
export function polygonDistance(points: readonly Point[], x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
    const a = points[previous]!;
    const b = points[index]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return insidePolygon(points, x, z) ? -best : best;
}

/** The polygon with every side moved in by `by` metres (convex corners; the talhões are). */
export function insetPolygon(points: readonly Point[], by: number): Point[] {
  const count = points.length;
  // Orientation, so "in" is the right side of every edge.
  let area = 0;
  for (let index = 0; index < count; index += 1) {
    const a = points[index]!;
    const b = points[(index + 1) % count]!;
    area += a.x * b.z - b.x * a.z;
  }
  const sign = area > 0 ? 1 : -1;
  const lines = points.map((a, index) => {
    const b = points[(index + 1) % count]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // The inward normal.
    const nx = (-(b.z - a.z) / length) * sign;
    const nz = ((b.x - a.x) / length) * sign;
    return { x: a.x + nx * by, z: a.z + nz * by, dx: b.x - a.x, dz: b.z - a.z };
  });
  return lines.map((line, index) => {
    const previous = lines[(index - 1 + count) % count]!;
    const cross = previous.dx * line.dz - previous.dz * line.dx;
    if (Math.abs(cross) < 1e-9) return { x: line.x, z: line.z };
    const t = ((line.x - previous.x) * line.dz - (line.z - previous.z) * line.dx) / cross;
    return { x: previous.x + previous.dx * t, z: previous.z + previous.dz * t };
  });
}

/** How a patch's outline is drawn: the corner's radius, and how much it wanders. */
export interface Outline {
  /** Rounded corners: the polygon inset by this and grown back, metres. */
  readonly round: number;
  readonly wild: boolean;
  /** For a planted edge, the warp in metres. */
  readonly warp: number;
  /** Across this band (metres) the edge is dithered: a gradual transition, not a line. */
  readonly soft: number;
}

const PLANTED: Outline = { round: 24, wild: false, warp: 6, soft: 0 };
const WILD: Outline = { round: 70, wild: true, warp: 0, soft: 22 };
const BUILT: Outline = { round: 14, wild: false, warp: 9, soft: 0 };
const RULED: Outline = { round: 0, wild: false, warp: 0, soft: 0 };

export function outlineOf(field: FieldPolygon): Outline {
  switch (field.kind) {
    case FIELD_MATA:
    case FIELD_SCRUB:
      return WILD;
    case FIELD_PASTURE:
      return { ...WILD, round: 90, soft: 30 };
    case FIELD_STRIP:
      return RULED;
    case FIELD_SOIL:
    case FIELD_TOWN:
    case FIELD_PRACA:
      return BUILT;
    default:
      return PLANTED;
  }
}

/**
 * A patch ready for the raster: the rounded shape (inset polygon, grown back
 * by the radius in the test) and its outline. The signed distance is to the
 * rounded, warped edge; `jitter` (0..1, per cell) dithers a soft edge.
 */
export interface Shape {
  readonly field: FieldPolygon;
  readonly outline: Outline;
  readonly core: readonly Point[];
}

export function shapeOf(field: FieldPolygon): Shape {
  const outline = outlineOf(field);
  return { field, outline, core: outline.round > 0 ? insetPolygon(field.points, outline.round) : field.points };
}

/** Signed distance from a point to the shape's edge (warped, rounded), metres; negative inside. */
export function shapeDistance(shape: Shape, x: number, z: number): number {
  const { outline } = shape;
  const [wx, wz] = outline.wild ? wildWarp(x, z) : outline.warp > 0 ? warpedBy(x, z, outline.warp) : [x, z];
  return polygonDistance(shape.core, wx, wz) - outline.round;
}

/** The box a polygon's raster pass has to visit, with room for the warp. */
export function fieldBounds(field: FieldPolygon): { minX: number; maxX: number; minZ: number; maxZ: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const point of field.points) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  const room = 90;
  return { minX: minX - room, maxX: maxX + room, minZ: minZ - room, maxZ: maxZ + room };
}

/**
 * The open cerrado's mood, 0..1, slow over the land: low is a clearing (bare
 * capim), high is a thicket (cerrado denso). The bake thins and thickens the
 * plants with it, and the raster paints the thickets.
 */
export function cerradoAt(x: number, z: number): number {
  const [wx, wz] = wildWarp(x, z, 0.6);
  return fbm(wx / 340 + 1.9, wz / 340 - 6.2, 151, 3) * 0.5 + 0.5;
}
/** Above this, the open land is a thicket. */
export const THICKET = 0.68;
/** Below this, a clearing. */
export const CLEARING = 0.36;

/** The crop's vigour, a slow ±: the colour varies across a talhão (and the mata's), never a flat paint. */
export function vigourAt(x: number, z: number): number {
  return fbm(x / 210 - 2.7, z / 210 + 8.3, 157, 3);
}
