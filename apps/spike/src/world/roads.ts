/**
 * The dirt roads as their own ribbons, draped on the terrain over the painted
 * ground: red earth with two darker ruts and a paler crown, soft edges into a
 * band of dry grass on the shoulders, so the road no longer shows the 4 m
 * texels of the field map. Shoulders draw first and road surfaces over them,
 * so a road joining another never paints grass across it.
 *
 * The paved ones (the highway and the town's main street, `paved` in
 * map-mvp.ts) are grey asphalt over a narrow dusty shoulder, drawn over the
 * earth so a dirt road ends under them; out of town the highway has white edge
 * lines and a dashed yellow centre line.
 *
 * Along the main road, a barbed-wire fence each side (gaps where a road
 * joins, with a cattle guard and gate posts), and a few road signs: at each
 * junction, at each way into town (the town's name and a speed limit), and a
 * white kilometre post every kilometre.
 */
import * as THREE from 'three';
import { cloudShadow } from './clouds';
import { puddles } from './puddles';
import { BRIDGE_REACH, roadCrossings } from './bridges';
import type { BuildingBox } from './buildings';
import { terrainHeightAt } from './height';
import { FIELDS, FIELD_TOWN, ROADS, insidePoints, polylineDistance, type Point } from './map-mvp';
import { box, painted } from './town';

const LIFT = 0.14;
const STEP = 4;
const EARTH = new THREE.Color(0xa45a3a);
const RUT = new THREE.Color(0x7a3e26);
const CROWN = new THREE.Color(0xb46e4c);
const SHOULDER = new THREE.Color(0x9a9450);
const ASPHALT = new THREE.Color(0x4d4a47);
const WORN = new THREE.Color(0x5a5652);
const DUST = new THREE.Color(0xa0785a);
const EDGE_LINE = new THREE.Color(0xe8e4d8);
const CENTRE_LINE = new THREE.Color(0xd8a630);

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A polyline resampled every `step` m: points, tangents, distance along. */
export function resample(points: readonly Point[], step: number): { x: number; z: number; tx: number; tz: number; s: number }[] {
  const out: { x: number; z: number; tx: number; tz: number; s: number }[] = [];
  let carried = 0;
  let along = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index]!;
    const b = points[index + 1]!;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 1e-6) continue;
    const tx = (b.x - a.x) / length;
    const tz = (b.z - a.z) / length;
    for (let d = carried; d < length; d += step) {
      out.push({ x: a.x + tx * d, z: a.z + tz * d, tx, tz, s: along + d });
    }
    carried = (carried - length) % step;
    if (carried < 0) carried += step;
    along += length;
  }
  const last = points[points.length - 1]!;
  const prev = out[out.length - 1];
  if (prev) out.push({ x: last.x, z: last.z, tx: prev.tx, tz: prev.tz, s: along });
  // Smooth the tangents: the average of the neighbours'.
  for (let index = 1; index < out.length - 1; index += 1) {
    const p = out[index - 1]!;
    const n = out[index + 1]!;
    const tx = n.x - p.x;
    const tz = n.z - p.z;
    const l = Math.hypot(tx, tz) || 1;
    out[index]!.tx = tx / l;
    out[index]!.tz = tz / l;
  }
  return out;
}

interface Strip {
  position: number[];
  color: number[];
  index: number[];
}

const strip = (): Strip => ({ position: [], color: [], index: [] });

/**
 * Lays one ribbon: `offsets` across (right positive), one colour and alpha per offset,
 * rows along the samples; rows where `skip` is true are left out.
 */
function lay(target: Strip, rows: ReturnType<typeof resample>, offsets: number[], paint: (row: number, column: number) => [THREE.Color, number], skip: (x: number, z: number, s: number) => boolean): void {
  let open = false;
  rows.forEach((row, r) => {
    if (skip(row.x, row.z, row.s)) {
      open = false;
      return;
    }
    const base = target.position.length / 3;
    // Right is (−tz, tx) rotated: facing +Z, right is −X.
    const rx = -row.tz;
    const rz = row.tx;
    offsets.forEach((offset, c) => {
      const x = row.x + rx * offset;
      const z = row.z + rz * offset;
      target.position.push(x, terrainHeightAt(x, z) + LIFT, z);
      const [colour, alpha] = paint(r, c);
      target.color.push(colour.r, colour.g, colour.b, alpha);
    });
    if (open) {
      const columns = offsets.length;
      const prev = base - columns;
      // Wound to face up (the other way round they faced down, and the ribbons never showed).
      for (let c = 0; c < columns - 1; c += 1) {
        target.index.push(prev + c, prev + c + 1, base + c, prev + c + 1, base + c + 1, base + c);
      }
    }
    open = true;
  });
}

function meshOf(s: Strip, order: number): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(s.position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(s.color, 4));
  geometry.setIndex(s.index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2 - order,
    polygonOffsetUnits: -2 - order,
  });
  // The road holds puddles after the rain (world/puddles.ts).
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    puddles(shader, true);
  };
  material.customProgramCacheKey = () => 'brasas-road';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order;
  return mesh;
}

export function buildRoads(): { group: THREE.Group; boxes: BuildingBox[] } {
  const group = new THREE.Group();
  group.name = 'estradas';
  const boxes: BuildingBox[] = [];
  const crossings = roadCrossings();
  const nearBridge = (x: number, z: number): boolean => crossings.some((c) => Math.hypot(x - c.x, z - c.z) < BRIDGE_REACH - 1);
  const town = FIELDS.find((field) => field.kind === FIELD_TOWN)!;
  const inTown = (x: number, z: number): boolean => insidePoints(town.points, x, z);
  const shoulders = strip();
  const surfaces = strip();
  const asphalt = strip();
  const lines = strip();
  for (const road of ROADS) {
    const h = road.half;
    const rows = resample(road.points, STEP);
    if (road.paved) {
      // A narrow dusty shoulder, the asphalt, and the paint (out of town only).
      lay(shoulders, rows, [-h - 2.4, -h - 1.2, -h + 0.2, h - 0.2, h + 1.2, h + 2.4], (_, c) => [DUST, [0, 0.8, 0.9, 0.9, 0.8, 0][c]!], nearBridge);
      const offsets = [-h - 0.35, -h, -h * 0.55, -h * 0.25, h * 0.25, h * 0.55, h, h + 0.35];
      lay(asphalt, rows, offsets, (r, c) => {
        const jitter = 0.95 + 0.1 * hash(Math.floor(rows[r]!.s / 16), h + 7);
        // Each lane a little paler where the wheels run.
        const colour = (c === 2 || c === 5 ? WORN : ASPHALT).clone().multiplyScalar(jitter);
        return [colour, c === 0 || c === offsets.length - 1 ? 0 : 1];
      }, nearBridge);
      const fine = resample(road.points, 2);
      const offTown = (x: number, z: number): boolean => nearBridge(x, z) || inTown(x, z);
      for (const side of [-1, 1]) {
        const at = side * (h - 0.45);
        lay(lines, fine, [at - 0.11, at + 0.11], () => [EDGE_LINE, 0.95], offTown);
      }
      // Dashes 4 m long, 8 m apart.
      lay(lines, fine, [-0.08, 0.08], () => [CENTRE_LINE, 0.95], (x, z, s) => offTown(x, z) || Math.round(s / 2) % 6 > 2);
      continue;
    }
    // The shoulders: dry grass from under the road's edge out to nothing.
    const side = [h - 0.5, h + 1.8, h + 3.6];
    lay(shoulders, rows, [-side[2]!, -side[1]!, -side[0]!, side[0]!, side[1]!, side[2]!], (_, c) => {
      const alpha = [0, 0.85, 0.9, 0.9, 0.85, 0][c]!;
      return [SHOULDER, alpha];
    }, nearBridge);
    // The surface: soft edge, ruts, crown.
    const rut = h * 0.42;
    const offsets = [-h - 0.9, -h, -rut - 0.6, -rut, -rut + 0.6, 0, rut - 0.6, rut, rut + 0.6, h, h + 0.9];
    lay(surfaces, rows, offsets, (r, c) => {
      const jitter = 0.94 + 0.12 * hash(Math.floor(rows[r]!.s / 12), h);
      const colour = (c === 3 || c === 7 ? RUT : c === 5 ? CROWN : EARTH).clone().multiplyScalar(jitter);
      const alpha = c === 0 || c === offsets.length - 1 ? 0 : 1;
      return [colour, alpha];
    }, nearBridge);
  }
  group.add(meshOf(shoulders, 1));
  group.add(meshOf(surfaces, 2));
  group.add(meshOf(asphalt, 3));
  group.add(meshOf(lines, 4));

  // ---- The main road's fences, gaps, cattle guards and signs.
  const main = ROADS[0]!;
  const others = ROADS.slice(1);
  const parts: THREE.BufferGeometry[] = [];
  const out = main.half + 7;
  const rows = resample(main.points, 4);
  const gap = (x: number, z: number): boolean =>
    insidePoints(town.points, x, z) ||
    nearBridge(x, z) ||
    others.some((road) => polylineDistance(x, z, road.points) < road.half + 4);
  for (const sign of [-1, 1]) {
    let run: { x: number; y: number; z: number }[] = [];
    const flush = (): void => {
      // Three wires along each run of posts, in 16 m pieces that follow the ground.
      for (let index = 0; index + 1 < run.length; index += 4) {
        const a = run[index]!;
        const b = run[Math.min(run.length - 1, index + 4)]!;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length < 0.5) continue;
        for (const h of [0.45, 0.8, 1.15]) {
          const wire = new THREE.BoxGeometry(0.04, 0.04, Math.hypot(length, b.y - a.y));
          wire.rotateX(-Math.atan2(b.y - a.y, length));
          wire.rotateY(Math.atan2(b.x - a.x, b.z - a.z));
          wire.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + h, (a.z + b.z) / 2);
          parts.push(painted(wire, 0x8f8c80));
        }
      }
      run = [];
    };
    rows.forEach((row, index) => {
      const x = row.x - row.tz * out * sign;
      const z = row.z + row.tx * out * sign;
      if (gap(x, z)) {
        flush();
        return;
      }
      const y = terrainHeightAt(x, z);
      // Every fourth a thicker stay post.
      const thick = index % 4 === 0 ? 0.16 : 0.1;
      parts.push(box(thick, 1.3, thick, 0x6a5038, x, y, z));
      run.push({ x, y, z });
    });
    flush();
  }
  // Where a road joins the main road: a cattle guard across it at the fence line, and gate posts.
  for (const road of others) {
    for (const end of [road.points[0]!, road.points[road.points.length - 1]!]) {
      if (polylineDistance(end.x, end.z, main.points) > main.half + 3) continue;
      const along = resample(end === road.points[0] ? road.points : [...road.points].reverse(), 1);
      const at = along.find((p) => polylineDistance(p.x, p.z, main.points) >= out);
      if (!at || insidePoints(town.points, at.x, at.z)) continue;
      const rx = -at.tz;
      const rz = at.tx;
      const y = terrainHeightAt(at.x, at.z);
      for (let bar = -1.2; bar <= 1.2; bar += 0.3) {
        const rail = new THREE.BoxGeometry(road.half * 2 + 0.4, 0.12, 0.1);
        rail.rotateY(Math.atan2(at.tx, at.tz));
        const bx = at.x + at.tx * bar;
        const bz = at.z + at.tz * bar;
        rail.translate(bx, y + LIFT + 0.1, bz);
        parts.push(painted(rail, 0x3a3632));
      }
      for (const s of [-1, 1]) {
        const px = at.x + rx * (road.half + 1) * s;
        const pz = at.z + rz * (road.half + 1) * s;
        parts.push(box(0.3, 1.6, 0.3, 0xf2ede0, px, terrainHeightAt(px, pz), pz));
      }
      // A sign beside the junction: a post and a plate.
      const sx = at.x + rx * (road.half + 3);
      const sz = at.z + rz * (road.half + 3);
      const sy = terrainHeightAt(sx, sz);
      parts.push(box(0.12, 2.2, 0.12, 0x8f8c80, sx, sy, sz));
      const plate = new THREE.BoxGeometry(1.3, 0.7, 0.06);
      plate.rotateY(Math.atan2(at.tx, at.tz));
      plate.translate(sx, sy + 2.2, sz);
      parts.push(painted(plate, 0x3e7a4a));
    }
  }
  // Each way into town: the town's name on a green board on two legs, and a speed limit.
  const mainRows = resample(main.points, 4);
  mainRows.forEach((row, index) => {
    const next = mainRows[index + 1];
    if (!next || inTown(row.x, row.z) === inTown(next.x, next.z)) return;
    // The traffic coming in drives toward the town: its direction, and its right side.
    const way = inTown(next.x, next.z) ? 1 : -1;
    const tx = row.tx * way;
    const tz = row.tz * way;
    const rx = -tz;
    const rz = tx;
    const turn = Math.atan2(tx, tz);
    const put = (back: number, out: number): { x: number; y: number; z: number } => {
      const x = row.x - tx * back + rx * out;
      const z = row.z - tz * back + rz * out;
      return { x, y: terrainHeightAt(x, z), z };
    };
    // The board, facing the traffic coming in.
    const board = put(30, main.half + 3.5);
    for (const leg of [-1.3, 1.3]) {
      parts.push(box(0.12, 2.4, 0.12, 0x8f8c80, board.x + tz * leg, board.y, board.z - tx * leg));
    }
    const plate = new THREE.BoxGeometry(3.4, 1.3, 0.08);
    plate.rotateY(turn);
    plate.translate(board.x, board.y + 2.6, board.z);
    parts.push(painted(plate, 0x2f6e44));
    const rim = new THREE.BoxGeometry(3.0, 0.12, 0.1);
    rim.rotateY(turn);
    rim.translate(board.x - tx * 0.02, board.y + 2.6, board.z - tz * 0.02);
    parts.push(painted(rim, 0xe8e4d8));
    // The speed limit, nearer the town: a red ring round a white disc on a post.
    const limit = put(-20, main.half + 2.5);
    parts.push(box(0.1, 2.1, 0.1, 0x8f8c80, limit.x, limit.y, limit.z));
    for (const [radius, colour, lift] of [[0.42, 0xb8342a, 0], [0.32, 0xf2ede0, 0.03]] as const) {
      const disc = new THREE.CylinderGeometry(radius, radius, 0.04, 14);
      disc.rotateX(Math.PI / 2);
      disc.rotateY(turn);
      disc.translate(limit.x - tx * lift, limit.y + 2.4, limit.z - tz * lift);
      parts.push(painted(disc, colour));
    }
  });
  // A white kilometre post every kilometre, on the right going east, out of town.
  for (const row of mainRows) {
    if (Math.round(row.s) % 1000 > 3 || row.s < 10 || inTown(row.x, row.z) || nearBridge(row.x, row.z)) continue;
    const x = row.x - row.tz * (main.half + 2);
    const z = row.z + row.tx * (main.half + 2);
    const y = terrainHeightAt(x, z);
    parts.push(box(0.35, 0.9, 0.18, 0xf2ede0, x, y, z, Math.atan2(row.tx, row.tz)));
    parts.push(box(0.37, 0.18, 0.2, 0x2a2826, x, y + 0.55, z, Math.atan2(row.tx, row.tz)));
  }
  if (parts.length > 0) {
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
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    mesh.name = 'cercas';
    group.add(mesh);
  }
  return { group, boxes };
}
