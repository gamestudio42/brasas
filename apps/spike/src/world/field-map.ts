import * as THREE from 'three';
import {
  CLEARING,
  FIELD_COLOURS,
  FIELDS,
  THICKET,
  cerradoAt,
  fieldBounds,
  shapeDistance,
  shapeOf,
  vigourAt,
  wildWarp,
} from './fields-data';
import { riverDistance } from './height';
import {
  CONTRACT_FIELDS,
  FIELD_CARREADOR,
  FIELD_NONE,
  FIELD_PASTURE,
  FIELD_SCRUB,
  FIELD_STRIP,
  FIELD_TOWN,
  FIELD_VEREDA,
  FIELD_MATA,
  FIELD_RICE,
  FIELD_ROAD,
  FIELD_SOIL,
  FIELD_TAIPA,
  MATA_CILIAR,
  RICE_QUADRAS,
  ROADS,
  SENSITIVE_REACH,
  SENSITIVE_PATCHES,
  SENSITIVE_STRIP,
  TAIPA_EVERY,
  insidePoints,
  segmentDistance,
} from './map-mvp';

/**
 * The painted ground: a raster of the region, one texel every 4 m over the
 * 8 km, carrying the field's colour and its kind. The terrain shader samples
 * it, so a field's edge is organic and per-pixel instead of stepping with the
 * mesh; the crop texture on top of it is chosen by the kind.
 *
 * Beside it, the talhão raster: which contract field each cell belongs to
 * (1.. in CONTRACT_FIELDS order), and SENSITIVE for the river, its mata and
 * the protected strips. The score reads it.
 *
 * This is the Prestes map editor's model — paint a raster, sample it — with a
 * 4 m brush instead of 1 m, because the world is forty times larger.
 */

export const FIELD_MAP_SIZE = 2048;
export const FIELD_MAP_HALF = 4096;
/** The talhão raster's mark for a protected cell. */
export const SENSITIVE = 255;

export interface FieldMap {
  readonly texture: THREE.DataTexture;
  /** The kind of every cell, row by row: what the scorer needs to know. */
  readonly kinds: Uint8Array;
  /** The talhão of every cell: 0 none, 1.. a contract field, SENSITIVE a protected cell. */
  readonly talhoes: Uint8Array;
  readonly size: number;
  readonly half: number;
}

const bytes = (hex: number): [number, number, number] => [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];

export function buildFieldMap(): FieldMap {
  const size = FIELD_MAP_SIZE;
  const half = FIELD_MAP_HALF;
  const texel = (half * 2) / size;
  const data = new Uint8Array(size * size * 4);
  const talhoes = new Uint8Array(size * size);

  const [br, bg, bb] = bytes(FIELD_COLOURS[0] ?? 0x7d9355);
  for (let index = 0; index < size * size; index += 1) {
    data[index * 4] = br;
    data[index * 4 + 1] = bg;
    data[index * 4 + 2] = bb;
    data[index * 4 + 3] = 0;
  }
  const put = (at: number, kind: number): void => {
    const [r, g, b] = bytes(FIELD_COLOURS[kind] ?? 0x7d9355);
    data[at * 4] = r;
    data[at * 4 + 1] = g;
    data[at * 4 + 2] = b;
    data[at * 4 + 3] = kind;
  };
  const cellRange = (min: number, max: number): [number, number] => [
    Math.max(0, Math.floor((min + half) / texel)),
    Math.min(size - 1, Math.ceil((max + half) / texel)),
  ];
  const centre = (i: number): number => -half + (i + 0.5) * texel;

  /** A cell's own dice, 0..1: what dithers a soft edge. */
  const dice = (ix: number, iz: number, salt: number): number => {
    let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(salt, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /** How far inside a mata cell sits from its edge: the bordadura is lighter. */
  const edge = new Float32Array(size * size).fill(1e9);
  /** The first patch to claim a cell keeps it: FIELDS lists the strips and the town first. */
  const claimed = new Uint8Array(size * size);

  for (const field of FIELDS) {
    const bounds = fieldBounds(field);
    const shape = shapeOf(field);
    const soft = shape.outline.soft;
    const id = CONTRACT_FIELDS.indexOf(field) + 1;
    // The planted talhões get a carreador round them: 7 m of earth across the edge.
    const tracked = id > 0 && field.kind !== FIELD_PASTURE;
    const [ix0, ix1] = cellRange(bounds.minX, bounds.maxX);
    const [iz0, iz1] = cellRange(bounds.minZ, bounds.maxZ);
    for (let iz = iz0; iz <= iz1; iz += 1) {
      const z = centre(iz);
      for (let ix = ix0; ix <= ix1; ix += 1) {
        const x = centre(ix);
        const at = iz * size + ix;
        if (claimed[at]) continue;
        const distance = shapeDistance(shape, x, z);
        if (tracked && Math.abs(distance) <= 3.5) {
          claimed[at] = 1;
          put(at, FIELD_CARREADOR);
          talhoes[at] = 0;
          continue;
        }
        // A soft edge: across the band the cell falls in or out by its own dice.
        const threshold = soft > 0 ? (dice(ix, iz, 7) - 0.5) * soft : 0;
        if (distance > threshold) continue;
        claimed[at] = 1;
        edge[at] = -distance;
        let kind = field.kind;
        // The rice: quadras side by side, a taipa across every TAIPA_EVERY m.
        if (kind === FIELD_RICE) {
          const minX = Math.min(...field.points.map((p) => p.x));
          const maxX = Math.max(...field.points.map((p) => p.x));
          const minZ = Math.min(...field.points.map((p) => p.z));
          const across = (maxX - minX) / RICE_QUADRAS;
          const u = (x - minX) / across;
          const v = (z - minZ) / TAIPA_EVERY;
          const nearLine = (value: number, step: number): boolean => Math.abs(value - Math.round(value)) * step < 2.2;
          if (nearLine(u, across) || nearLine(v, TAIPA_EVERY)) kind = FIELD_TAIPA;
        }
        put(at, kind);
        talhoes[at] = id > 0 ? id : 0;
      }
    }
  }

  // The protected strip between the rice and the river, and Seu Takeda's horta.
  for (const patch of [SENSITIVE_STRIP, ...SENSITIVE_PATCHES]) {
    const xs = patch.map((p) => p.x);
    const zs = patch.map((p) => p.z);
    const [ix0, ix1] = cellRange(Math.min(...xs), Math.max(...xs));
    const [iz0, iz1] = cellRange(Math.min(...zs), Math.max(...zs));
    for (let iz = iz0; iz <= iz1; iz += 1) {
      for (let ix = ix0; ix <= ix1; ix += 1) {
        const at = iz * size + ix;
        if (talhoes[at] === 0 && insidePoints(patch, centre(ix), centre(iz))) talhoes[at] = SENSITIVE;
      }
    }
  }

  // The river: its wet banks and the mata ciliar, over whatever they cross.
  // Only the row's cells near the water are tested (the river runs north to south).
  for (let iz = 0; iz < size; iz += 1) {
    const z = centre(iz);
    for (let ix = 0; ix < size; ix += 1) {
      const x = centre(ix);
      const distance = riverDistance(x, z);
      if (distance > SENSITIVE_REACH + 30) {
        // Far from the water: skip ahead by how far it is, at least one cell.
        if (Number.isFinite(distance)) ix += Math.max(0, Math.floor((distance - SENSITIVE_REACH - 30) / texel) - 1);
        // Past the river's box (east of it, +X) nothing is near the water.
        else if (x > 0 && Math.abs(x) > 1900) break;
        continue;
      }
      const at = iz * size + ix;
      const [wx, wz] = wildWarp(x, z, 0.45);
      const fromWater = riverDistance(wx, wz);
      // The mata's width wanders: narrow here, a deep tongue of wood there.
      const width = MATA_CILIAR * (0.7 + 0.6 * (vigourAt(z * 0.7, x * 0.7) * 0.5 + 0.5)) + (dice(ix, iz, 9) - 0.5) * 14;
      if (riverDistance(x, z) <= 26) put(at, FIELD_SOIL);
      else if (fromWater <= width && (talhoes[at] === 0 || talhoes[at] === SENSITIVE)) {
        put(at, FIELD_MATA);
        edge[at] = width - fromWater;
      }
      if (talhoes[at] === 0) talhoes[at] = SENSITIVE;
    }
  }

  // The roads, red earth over everything but the river.
  for (const road of ROADS) {
    const reach = road.half + 1;
    for (let index = 0; index < road.points.length - 1; index += 1) {
      const a = road.points[index]!;
      const b = road.points[index + 1]!;
      const [ix0, ix1] = cellRange(Math.min(a.x, b.x) - reach, Math.max(a.x, b.x) + reach);
      const [iz0, iz1] = cellRange(Math.min(a.z, b.z) - reach, Math.max(a.z, b.z) + reach);
      for (let iz = iz0; iz <= iz1; iz += 1) {
        for (let ix = ix0; ix <= ix1; ix += 1) {
          const x = centre(ix);
          const z = centre(iz);
          if (segmentDistance(x, z, a, b).distance > road.half) continue;
          if (riverDistance(x, z) < 24) continue;
          const at = iz * size + ix;
          put(at, FIELD_ROAD);
          if (talhoes[at] !== SENSITIVE) talhoes[at] = 0;
        }
      }
    }
  }

  // The open land and the colour: sampled on a 16 m grid and blended per cell.
  {
    const step = 4;
    const coarse = size / step + 1;
    const mood = new Float32Array(coarse * coarse);
    const vigour = new Float32Array(coarse * coarse);
    for (let gz = 0; gz < coarse; gz += 1) {
      for (let gx = 0; gx < coarse; gx += 1) {
        const x = -half + gx * step * texel;
        const z = -half + gz * step * texel;
        mood[gz * coarse + gx] = cerradoAt(x, z);
        vigour[gz * coarse + gx] = vigourAt(x, z);
      }
    }
    const sample = (grid: Float32Array, ix: number, iz: number): number => {
      const fx = ix / step;
      const fz = iz / step;
      const gx = Math.min(coarse - 2, Math.floor(fx));
      const gz = Math.min(coarse - 2, Math.floor(fz));
      const tx = fx - gx;
      const tz = fz - gz;
      const a = grid[gz * coarse + gx]!;
      const b = grid[gz * coarse + gx + 1]!;
      const c = grid[(gz + 1) * coarse + gx]!;
      const d = grid[(gz + 1) * coarse + gx + 1]!;
      return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
    };
    for (let iz = 0; iz < size; iz += 1) {
      for (let ix = 0; ix < size; ix += 1) {
        const at = iz * size + ix;
        let kind = data[at * 4 + 3]!;
        if (kind === FIELD_NONE) {
          // Thickets of cerrado denso, with a ragged edge; wet veredas by the water.
          const m = sample(mood, ix, iz) + (dice(ix, iz, 11) - 0.5) * 0.05;
          if (m > THICKET) {
            put(at, FIELD_SCRUB);
            kind = FIELD_SCRUB;
          } else {
            const x = centre(ix);
            const z = centre(iz);
            const water = riverDistance(x, z);
            if (water < 200 && water > 40) {
              const wet = 1 - water / 200 + (sample(vigour, ix, iz) - 0.1) * 0.9 + (dice(ix, iz, 13) - 0.5) * 0.12;
              if (wet > 0.62) {
                put(at, FIELD_VEREDA);
                kind = FIELD_VEREDA;
              }
            }
          }
        }
        if (kind === FIELD_STRIP || kind === FIELD_ROAD || kind === FIELD_TOWN || kind === FIELD_CARREADOR) continue;
        // Vigour: a slow ± over the land and the talhões; the clearings read drier.
        let shade = 1 + sample(vigour, ix, iz) * 0.16;
        if (kind === FIELD_NONE && sample(mood, ix, iz) < CLEARING) shade *= 1.06;
        // The mata's edge, the bordadura, is lighter than its heart.
        const inside = edge[at]!;
        if (kind === FIELD_MATA && inside < 30) shade *= 1 + 0.14 * (1 - inside / 30);
        for (let channel = 0; channel < 3; channel += 1) {
          data[at * 4 + channel] = Math.max(0, Math.min(255, Math.round(data[at * 4 + channel]! * shade)));
        }
      }
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return { texture, kinds: kindsOf(data, size), talhoes, size, half };
}

/** The kind channel alone, for the scorer. */
function kindsOf(data: Uint8Array, size: number): Uint8Array {
  const kinds = new Uint8Array(size * size);
  for (let index = 0; index < kinds.length; index += 1) kinds[index] = data[index * 4 + 3] ?? 0;
  return kinds;
}
