import * as THREE from 'three';
import { cloudShadow } from './clouds';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeightAt } from './height';
import type { BuildingBox } from './buildings';
import {
  FIELDS,
  HIGH_LINE,
  HIGH_SAG,
  HIGH_TOWER_HEIGHT,
  HIGH_TOWER_SPACING,
  POLE_HEIGHT,
  POLE_SPACING,
  POWER_LINES,
  RADIO_MAST,
  RADIO_MAST_HEIGHT,
  WIRE_SAG,
  insidePoints,
  km,
  type Point,
} from './map-mvp';

/**
 * What the map stands up around Santa Brasa do Chapadão in code: the posto, the
 * AM radio's mast, the power line and the São Bento cattle. The town's buildings
 * (houses, church, co-op and silos, bar, scrapyard, hangar) are models from
 * Blender, models/cidade.glb, laid out by world/town-layout.ts.
 *
 * Simple low poly, vertex coloured: everything that is not instanced is one
 * merged mesh. The tall things are obstacles: the boxes and the wires go to
 * the crash test in main.
 */

export interface Town {
  readonly group: THREE.Group;
  /** Footprints for the crash test. */
  readonly boxes: BuildingBox[];
  /** Whether a point is on a power-line wire (inside its clearance). */
  wireHit(x: number, y: number, z: number): boolean;
  /** The highest wire within `reach` metres of (x, z) across, or -Infinity: the test pilot's clearance. */
  wireTop(x: number, z: number, reach: number): number;
}

/** A small deterministic hash, 0..1. */
const hash = (a: number, b: number, salt: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7 + salt * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

type Part = THREE.BufferGeometry;

/** A geometry, non-indexed, without uvs, painted one colour. */
export function painted(geometry: THREE.BufferGeometry, colour: number): Part {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const c = new THREE.Color(colour);
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) colours.set([c.r, c.g, c.b], index * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return flat;
}

/** A box standing on y = 0, placed and turned. */
export function box(w: number, h: number, d: number, colour: number, x: number, y: number, z: number, turn = 0): Part {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.translate(0, h / 2, 0);
  geometry.rotateY(turn);
  geometry.translate(x, y, z);
  return painted(geometry, colour);
}

/** A gable roof (a prism) on a w × d footprint, ridge along d. */
function gable(w: number, rise: number, d: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geometry.translate(0, 0, -d / 2);
  return geometry;
}

export function roof(w: number, rise: number, d: number, colour: number, x: number, y: number, z: number, turn = 0): Part {
  const geometry = gable(w * 1.12, rise, d * 1.08);
  geometry.rotateY(turn);
  geometry.translate(x, y, z);
  return painted(geometry, colour);
}

export function cylinder(radius: number, h: number, colour: number, x: number, y: number, z: number, top = radius, sides = 10): Part {
  const geometry = new THREE.CylinderGeometry(top, radius, h, sides);
  geometry.translate(x, y + h / 2, z);
  return painted(geometry, colour);
}

const ground = (x: number, z: number): number => terrainHeightAt(x, z);

/**
 * The town's paint: flat Lambert, plus a share of its own colour as a glow.
 * Small walls facing away from the low sun got only the weak sky fill and,
 * through the pixel look's short palette, read as dark blocks; with the glow a
 * whitewashed wall in shade stays a pale wall.
 */
export function townMaterial(vertexColors: boolean): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors, flatShading: true });
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.42;`,
    );
  };
  material.customProgramCacheKey = () => (vertexColors ? 'brasas-town-vc' : 'brasas-town');
  return material;
}

const COLOURS = {
  wall: [0xe9e1cc, 0xd9c79a, 0xc9d6c4, 0xe3c4a8, 0xbfd0d8, 0xf0ead8, 0xd8b8a0],
  roof: 0xa4553a,
  roofDark: 0x8a4530,
  church: 0xf1ece0,
  wood: 0x8a6440,
  woodDark: 0x5e432c,
  metal: 0xb7bcbd,
  silo: 0xc9ccc8,
  red: 0xc23a2e,
  white: 0xf2f2ee,
  concrete: 0xa9a49a,
  pole: 0x8c8678,
  /** The transformer on a branch's first pole, and the wires' warning balls. */
  transformer: 0x7c8084,
  marker: 0xe0662a,
  posto: 0xd9a441,
};

export function buildTown(): Town {
  const group = new THREE.Group();
  group.name = 'town';
  const parts: Part[] = [];
  const boxes: BuildingBox[] = [];
  const obstacle = (x: number, z: number, halfX: number, halfZ: number, top: number): void => {
    boxes.push({ x, z, halfX, halfZ, top });
  };

  // The houses, the church, the co-op, the hangar and the rest of the town's
  // buildings are models (models/cidade.glb, world/town-layout.ts), placed in main.

  // The posto on the main road.
  {
    const posto = km(-0.6, -1.03);
    const py = ground(posto.x, posto.z);
    parts.push(box(18, 0.8, 12, COLOURS.white, posto.x, py + 5, posto.z));
    for (const [dx, dz] of [[-7, -4], [7, -4], [-7, 4], [7, 4]] as const) parts.push(box(0.5, 5, 0.5, COLOURS.metal, posto.x + dx, py, posto.z + dz));
    parts.push(box(2, 1.6, 1, COLOURS.red, posto.x - 3, py, posto.z));
    parts.push(box(2, 1.6, 1, COLOURS.red, posto.x + 3, py, posto.z));
    parts.push(box(9, 4, 7, COLOURS.posto, posto.x + 14, py, posto.z - 6));
    obstacle(posto.x, posto.z, 9, 6, 6.5);
  }

  // ---- The AM radio's mast: red and white, 62 m, an obstacle.
  {
    const { x, z } = RADIO_MAST;
    const y = ground(x, z);
    const bands = 9;
    for (let band = 0; band < bands; band += 1) {
      const h = RADIO_MAST_HEIGHT / bands;
      const width = 2.4 - (band / bands) * 1.6;
      parts.push(box(width, h, width, band % 2 === 0 ? COLOURS.red : COLOURS.white, x, y + band * h, z));
    }
    parts.push(box(6, 3, 5, COLOURS.wall[0]!, x + 9, y, z + 6));
    obstacle(x, z, 2, 2, RADIO_MAST_HEIGHT);
  }

  // The bridges are in bridges.ts, found where the roads cross the river.

  // ---- The power lines: poles every POLE_SPACING m, three wires between. The rural
  // branches (POWER_BRANCHES) start at a transformer pole and carry orange warning
  // balls on the top wire of each span, as the real ones over farmland do.
  const wires: { a: THREE.Vector3; b: THREE.Vector3; sag?: number }[] = [];
  const points: number[] = [];
  POWER_LINES.forEach((line, lineIndex) => {
    const branch = lineIndex > 0;
    const poles: Point[] = [];
    for (let index = 0; index < line.length - 1; index += 1) {
      const a = line[index]!;
      const b = line[index + 1]!;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const count = Math.max(1, Math.round(length / POLE_SPACING));
      for (let part = 0; part < count; part += 1) {
        const t = part / count;
        poles.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
    }
    poles.push(line[line.length - 1]!);
    const arm = 1.3;
    const tops: THREE.Vector3[][] = [];
    poles.forEach((pole, index) => {
      const next = poles[Math.min(poles.length - 1, index + 1)]!;
      const previous = poles[Math.max(0, index - 1)]!;
      const dx = next.x - previous.x;
      const dz = next.z - previous.z;
      const length = Math.hypot(dx, dz) || 1;
      const nx = -dz / length;
      const nz = dx / length;
      const y = ground(pole.x, pole.z);
      parts.push(box(0.35, POLE_HEIGHT, 0.35, COLOURS.pole, pole.x, y, pole.z));
      const crossArm = new THREE.BoxGeometry(arm * 2 + 0.4, 0.2, 0.2);
      crossArm.rotateY(Math.atan2(-nz, nx));
      crossArm.translate(pole.x, y + POLE_HEIGHT - 0.5, pole.z);
      parts.push(painted(crossArm, COLOURS.pole));
      // A branch's first pole carries the transformer: a grey drum under the arm.
      if (branch && index === 0) parts.push(box(1.1, 1.6, 1.1, COLOURS.transformer, pole.x + nx * 0.8, y + POLE_HEIGHT - 3.2, pole.z + nz * 0.8));
      obstacle(pole.x, pole.z, 1.6, 1.6, POLE_HEIGHT);
      tops.push([-arm, 0, arm].map((offset) => new THREE.Vector3(pole.x + nx * offset, y + POLE_HEIGHT - 0.4, pole.z + nz * offset)));
    });
    for (let index = 0; index < tops.length - 1; index += 1) {
      for (let wire = 0; wire < 3; wire += 1) {
        const a = tops[index]![wire]!;
        const b = tops[index + 1]![wire]!;
        wires.push({ a, b });
        const segments = 8;
        for (let s = 0; s < segments; s += 1) {
          for (const t of [s / segments, (s + 1) / segments]) {
            const sag = WIRE_SAG * 4 * t * (1 - t);
            points.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag, a.z + (b.z - a.z) * t);
          }
        }
      }
      // The warning balls: two on the middle wire, at a third and two thirds of the span.
      if (branch) {
        const a = tops[index]![1]!;
        const b = tops[index + 1]![1]!;
        for (const t of [1 / 3, 2 / 3]) {
          const ball = new THREE.IcosahedronGeometry(0.75, 0);
          ball.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - WIRE_SAG * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
          parts.push(painted(ball, COLOURS.marker));
        }
      }
    }
  });
  // ---- The high-voltage line (HIGH_LINE): lattice towers, three conductors on
  // insulators and the shield wire over them, a long sag between.
  {
    const steel = 0x9a9e9c;
    const insulator = 0x6a7a86;
    const towers: Point[] = [];
    for (let index = 0; index < HIGH_LINE.length - 1; index += 1) {
      const a = HIGH_LINE[index]!;
      const b = HIGH_LINE[index + 1]!;
      const count = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / HIGH_TOWER_SPACING));
      for (let part = 0; part < count; part += 1) towers.push({ x: a.x + ((b.x - a.x) * part) / count, z: a.z + ((b.z - a.z) * part) / count });
    }
    towers.push(HIGH_LINE[HIGH_LINE.length - 1]!);
    const H = HIGH_TOWER_HEIGHT;
    // A steel member from p to q, in the tower's frame (x across the line, z along it), placed and turned.
    const member = (p: THREE.Vector3, q: THREE.Vector3, thick: number, base: THREE.Vector3, turn: number, colour = steel): void => {
      const run = p.distanceTo(q);
      const g = new THREE.BoxGeometry(thick, thick, run);
      g.lookAt(new THREE.Vector3().subVectors(q, p));
      g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      g.rotateY(turn);
      g.translate(base.x, base.y, base.z);
      parts.push(painted(g, colour));
    };
    const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
    // The body's half width at a height: wide feet, a waist under the arms, a slim top.
    const waist = H - 12;
    const half = (y: number): number => (y <= waist ? 3.6 - (2.7 * y) / waist : 0.9 - (0.3 * (y - waist)) / (H - waist));
    const levels = [0, 5, 10, 15, waist, H - 6, H];
    const attach: THREE.Vector3[][] = [];
    towers.forEach((tower, index) => {
      const next = towers[Math.min(towers.length - 1, index + 1)]!;
      const previous = towers[Math.max(0, index - 1)]!;
      // The arms stand across the line: the tower's local z runs along it.
      const turn = Math.atan2(next.x - previous.x, next.z - previous.z);
      const base = v(tower.x, ground(tower.x, tower.z), tower.z);
      // Concrete footings under the four legs.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) member(v(sx * 3.6, -0.5, sz * 3.6), v(sx * 3.6, 0.6, sz * 3.6), 1.0, base, turn, COLOURS.concrete);
      for (let k = 0; k < levels.length - 1; k += 1) {
        const y0 = levels[k]!;
        const y1 = levels[k + 1]!;
        const h0 = half(y0);
        const h1 = half(y1);
        const corners = (h: number, y: number): THREE.Vector3[] => [v(-h, y, -h), v(h, y, -h), v(h, y, h), v(-h, y, h)];
        const lo = corners(h0, y0);
        const hi = corners(h1, y1);
        for (let c = 0; c < 4; c += 1) {
          member(lo[c]!, hi[c]!, 0.32, base, turn);
          // The bracing: an X on every face, a ring at every level.
          const n = (c + 1) % 4;
          member(lo[c]!, hi[n]!, 0.14, base, turn);
          member(lo[n]!, hi[c]!, 0.14, base, turn);
          member(hi[c]!, hi[n]!, 0.16, base, turn);
        }
      }
      // The arms: the lower one wide with a conductor at each end, the upper one to one side,
      // the shield wire's peak on top. Each arm a pair of booms and a tie back to the body.
      const arm = (y: number, from: number, to: number): void => {
        for (const z of [-0.6, 0.6]) {
          member(v(from, y, z), v(to, y, z * 0.3), 0.22, base, turn);
          member(v(from, y + 2.2, z), v(to, y, z * 0.3), 0.14, base, turn);
        }
      };
      const low = H - 10;
      const high = H - 4;
      arm(low, -0.8, -7.2);
      arm(low, 0.8, 7.2);
      arm(high, 0.7, 5.6);
      arm(high, -0.7, -2.4);
      member(v(0, H, 0), v(0, H + 2.5, 0), 0.2, base, turn);
      // Insulator strings hanging from the arms' ends.
      const hang = (x: number, y: number): THREE.Vector3 => {
        member(v(x, y, 0), v(x, y - 2.4, 0), 0.35, base, turn, insulator);
        return v(x, y - 2.4, 0).applyAxisAngle(v(0, 1, 0), turn).add(base);
      };
      attach.push([hang(-7.0, low), hang(7.0, low), hang(5.4, high), v(0, H + 2.5, 0).applyAxisAngle(v(0, 1, 0), turn).add(base)]);
      // A red and white band near the top, for the pilots.
      for (const [y, colour] of [[H - 1.4, COLOURS.red], [H - 0.6, COLOURS.white]] as const) {
        for (let c = 0; c < 4; c += 1) {
          const h = half(y) + 0.05;
          const lo = [v(-h, y, -h), v(h, y, -h), v(h, y, h), v(-h, y, h)];
          member(lo[c]!, lo[(c + 1) % 4]!, 0.5, base, turn, colour);
        }
      }
      obstacle(tower.x, tower.z, 4.5, 4.5, H + 2.5);
    });
    for (let index = 0; index < attach.length - 1; index += 1) {
      for (let wire = 0; wire < 4; wire += 1) {
        const a = attach[index]![wire]!;
        const b = attach[index + 1]![wire]!;
        const sag = wire === 3 ? HIGH_SAG * 0.8 : HIGH_SAG;
        wires.push({ a, b, sag });
        const segments = 16;
        for (let s = 0; s < segments; s += 1) {
          for (const t of [s / segments, (s + 1) / segments]) {
            points.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
          }
        }
      }
      // Orange balls on the shield wire, every span: they are seen from far.
      const a = attach[index]![3]!;
      const b = attach[index + 1]![3]!;
      for (const t of [0.25, 0.5, 0.75]) {
        const ball = new THREE.IcosahedronGeometry(0.9, 0);
        ball.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - HIGH_SAG * 0.8 * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
        parts.push(painted(ball, COLOURS.marker));
      }
    }
  }
  {
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const lines = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({ color: 0x6d6c66, transparent: true, opacity: 0.7 }));
    lines.name = 'wires';
    group.add(lines);
  }

  // ---- São Bento's cattle: a few small herds on the pasture.
  {
    const pasture = FIELDS.find((field) => field.farm === 'saobento')!;
    const herds = [km(1.2, -1.5), km(1.65, -1.3), km(1.05, -1.75), km(1.75, -1.75)];
    const head: { x: number; z: number; turn: number; colour: number }[] = [];
    herds.forEach((centre, herd) => {
      for (let index = 0; index < 14; index += 1) {
        const angle = hash(herd, index, 11) * Math.PI * 2;
        const r = Math.sqrt(hash(herd, index, 12)) * 45;
        const x = centre.x + Math.cos(angle) * r;
        const z = centre.z + Math.sin(angle) * r;
        if (!insidePoints(pasture.points, x, z)) continue;
        head.push({ x, z, turn: hash(herd, index, 13) * Math.PI * 2, colour: hash(herd, index, 14) > 0.3 ? 0xece6da : 0x7a5638 });
      }
    });
    const body = mergeGeometries([box(0.9, 1.0, 2.1, 0xffffff, 0, 0.55, 0), box(0.55, 0.6, 0.7, 0xffffff, 0, 1.1, 1.25)])!;
    const cattle = new THREE.InstancedMesh(body, townMaterial(true), head.length);
    const matrix = new THREE.Matrix4();
    const colour = new THREE.Color();
    head.forEach((cow, index) => {
      matrix.makeRotationY(cow.turn).setPosition(cow.x, ground(cow.x, cow.z), cow.z);
      cattle.setMatrixAt(index, matrix);
      cattle.setColorAt(index, colour.setHex(cow.colour));
    });
    cattle.name = 'cattle';
    group.add(cattle);
  }

  const merged = mergeGeometries(parts)!;
  merged.computeBoundingSphere();
  const statics = new THREE.Mesh(merged, townMaterial(true));
  statics.name = 'town-static';
  group.add(statics);

  const wireHit = (x: number, y: number, z: number): boolean => {
    for (const wire of wires) {
      const { a, b } = wire;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
      const across = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
      if (across > 6) continue;
      const wireY = a.y + (b.y - a.y) * t - (wire.sag ?? WIRE_SAG) * 4 * t * (1 - t);
      if (Math.abs(y - wireY) < 2.5) return true;
    }
    return false;
  };

  const wireTop = (x: number, z: number, reach: number): number => {
    let top = -Infinity;
    for (const { a, b } of wires) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
      if (Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)) > reach) continue;
      top = Math.max(top, Math.max(a.y, b.y));
    }
    return top;
  };

  return { group, boxes, wireHit, wireTop };
}

/**
 * The town's glow on another material (the Blender town's): the side in shade
 * keeps some of its own colour instead of going to the sky's blue.
 */
export function withGlow<M extends THREE.Material>(material: M, amount = 0.32): M {
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${amount.toFixed(2)};`,
    );
  };
  material.customProgramCacheKey = () => `brasas-glow-${amount}`;
  return material;
}
