/**
 * Aero Brasa as a field you can read from the air and walk on the ground:
 * the painted ends (threshold bars, the runway numbers 09 and 27, a dashed
 * centreline), a four-lamp approach indicator at each end, white chevrons
 * before the 27, a windsock that turns and fills with the wind, the taxiway's
 * yellow line into the parking square, and the apron's things: a fence, drums,
 * a lamp post, the radio hut and its mast, trees and termite mounds around.
 *
 * Static parts are one merged mesh; the windsock and the lamps move.
 */
import * as THREE from 'three';
import type { BuildingBox } from './buildings';
import { terrainHeightAt } from './height';
import { plantKitTree, shadeTree } from './kit-trees';
import { APRON, PARKING, STRIPS, TAXIWAY, km, onStrip } from './map-mvp';
import { box, cylinder, painted, roof, townMaterial } from './town';

const WHITE = 0xf2ede0;
const YELLOW = 0xf2c230;
const EARTH = 0xa0542e;
const ground = (x: number, z: number): number => terrainHeightAt(x, z);

/** The approach indicator's lamps, outermost first: white above their angle, red below. */
const LAMP_ANGLES = [3.5, 3.17, 2.83, 2.5].map((degrees) => (degrees * Math.PI) / 180);
const LAMP_RANGE = 3500;
const LAMP_WHITE = new THREE.Color(0xfff6e0);
const LAMP_RED = new THREE.Color(0xe0302a);
const LAMP_OFF = new THREE.Color(0x3a3430);

/** The windsock fills at this wind, m/s (about 28 km/h). */
const SOCK_FULL = 7.7;
export const WINDSOCK = { x: 360, z: -1445, mast: 9 } as const;

export interface Airport {
  readonly group: THREE.Group;
  readonly boxes: BuildingBox[];
  /** The windsock to the wind (its velocity, m/s), the lamps to the aircraft. */
  update(wind: { x: number; z: number }, aircraft: THREE.Vector3, time: number): void;
  /** The lamps' colours per end, outermost first ('w', 'r' or '-'), for the tests. */
  readonly lamps: string[][];
}

/** A flat box laid on the ground at its middle: w across `right`, d along `up`. */
function flat(w: number, d: number, colour: number, x: number, z: number, up: { x: number; z: number }): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(w, 0.1, d);
  geometry.rotateY(Math.atan2(up.x, up.z));
  // A little over the ground: the terrain's triangles rise above `ground()` in places
  // and hid a stretch of the taxi line.
  geometry.translate(x, ground(x, z) + 0.15, z);
  return painted(geometry, colour);
}

/** Seven segments: which each digit lights. */
const DIGITS: Record<string, string> = { '0': 'abcdef', '2': 'abged', '7': 'abc', '9': 'abcdfg' };

/** A number painted on the ground, reading toward `up`, centred at (x, z). */
function number(parts: THREE.BufferGeometry[], text: string, x: number, z: number, up: { x: number; z: number }): void {
  const right = { x: -up.z, z: up.x };
  const W = 5;
  const H = 9;
  const t = 1.3;
  const segments: Record<string, [number, number, number, number]> = {
    a: [0, H / 2 - t / 2, W, t],
    d: [0, -H / 2 + t / 2, W, t],
    g: [0, 0, W, t],
    f: [-W / 2 + t / 2, H / 4, t, H / 2],
    b: [W / 2 - t / 2, H / 4, t, H / 2],
    e: [-W / 2 + t / 2, -H / 4, t, H / 2],
    c: [W / 2 - t / 2, -H / 4, t, H / 2],
  };
  [...text].forEach((digit, index) => {
    const offset = (index - (text.length - 1) / 2) * (W + 2);
    for (const name of DIGITS[digit] ?? '') {
      const [u, v, wu, wv] = segments[name]!;
      const px = x + (u + offset) * right.x + v * up.x;
      const pz = z + (u + offset) * right.z + v * up.z;
      parts.push(flat(wu, wv, WHITE, px, pz, up));
    }
  });
}

/**
 * A shade tree of the Prestes kit, about 6 × `size` m tall (the height the old
 * low poly tree had), planted for main.ts to draw (kit-trees.ts). Its species
 * by `seed`, or `species`.
 */
export function tree(x: number, z: number, size: number, seed: number, species?: string): void {
  plantKitTree(shadeTree(x, z, 6 * size, seed, species));
}

/** A termite mound: a lumpy cone of red earth. */
export function mound(parts: THREE.BufferGeometry[], x: number, z: number, height: number, seed: number): void {
  const geometry = new THREE.ConeGeometry(height * 0.45, height, 6, 2);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index += 1) {
    const wobble = 1 + 0.18 * Math.sin(index * 2.7 + seed);
    position.setX(index, position.getX(index) * wobble);
    position.setZ(index, position.getZ(index) * wobble);
  }
  geometry.translate(x, ground(x, z) + height / 2 - 0.1, z);
  parts.push(painted(geometry, seed % 2 ? EARTH : 0x8e4a2a));
}

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function buildAirport(): Airport {
  const group = new THREE.Group();
  group.name = 'aeroporto';
  const parts: THREE.BufferGeometry[] = [];
  const boxes: BuildingBox[] = [];
  // The town's paint, with its glow: a mound or a drum in shade stays its colour.
  const material = townMaterial(true);

  // ---- The strip's paint: the ends, the numbers, the centreline.
  const strip = STRIPS[0]!;
  const length = Math.hypot(strip.to.x - strip.from.x, strip.to.z - strip.from.z);
  const u = { x: (strip.to.x - strip.from.x) / length, z: (strip.to.z - strip.from.z) / length };
  const across = { x: u.z, z: -u.x };
  // Runway numbers are the landing heading in tens of degrees: the 'from' end lands toward 'to'.
  const headingDegrees = (Math.round((((Math.atan2(-u.x, u.z) * 180) / Math.PI + 360) % 360) / 10) || 36);
  const ends = [
    { at: strip.from, up: u, name: String(headingDegrees).padStart(2, '0') },
    { at: strip.to, up: { x: -u.x, z: -u.z }, name: String(((headingDegrees + 18 - 1) % 36) + 1).padStart(2, '0') },
  ];
  const lampSets: { x: number; z: number; up: { x: number; z: number }; meshes: THREE.Mesh[] }[] = [];
  for (const end of ends) {
    const along = (d: number): { x: number; z: number } => ({ x: end.at.x + end.up.x * d, z: end.at.z + end.up.z * d });
    // The threshold: a line across, then four bars each side of the middle.
    const line = along(3);
    parts.push(flat(strip.half * 2 - 2, 1, WHITE, line.x, line.z, end.up));
    for (const side of [-1, 1]) {
      for (const offset of [3, 6, 9, 12]) {
        const centre = along(10);
        parts.push(flat(1.8, 11, WHITE, centre.x + across.x * side * offset, centre.z + across.z * side * offset, end.up));
      }
    }
    const label = along(25);
    number(parts, end.name, label.x, label.z, end.up);
    // The approach indicator: four lamps on the landing pilot's left, at the aiming point.
    const left = { x: end.up.z, z: -end.up.x };
    const aim = along(60);
    const meshes: THREE.Mesh[] = [];
    LAMP_ANGLES.forEach((_, index) => {
      // Outermost first: the farthest from the strip.
      const out = strip.half + 6 + (LAMP_ANGLES.length - 1 - index) * 3;
      const x = aim.x + left.x * out;
      const z = aim.z + left.z * out;
      const y = ground(x, z);
      parts.push(box(1.2, 0.5, 1.2, 0x2a2622, x, y, z));
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: LAMP_OFF.clone() }));
      lamp.position.set(x, y + 0.95, z);
      lamp.rotation.y = Math.atan2(end.up.x, end.up.z);
      lamp.name = `papi-${end.name}-${index}`;
      group.add(lamp);
      meshes.push(lamp);
    });
    lampSets.push({ x: aim.x, z: aim.z, up: end.up, meshes });
  }
  // The centreline: 10 m dashes every 30 m between the numbers.
  for (let d = 45; d < length - 45; d += 30) {
    parts.push(flat(0.9, 10, WHITE, strip.from.x + u.x * d, strip.from.z + u.z * d, u));
  }
  // Chevrons before the 27, in the grass on the extended centreline, pointing at the strip.
  const back = { x: -u.x, z: -u.z };
  for (const d of [40, 75, 110]) {
    const tip = { x: strip.to.x + u.x * d, z: strip.to.z + u.z * d };
    for (const side of [-1, 1]) {
      const arm = new THREE.BoxGeometry(1.4, 0.1, 9);
      arm.rotateY(Math.atan2(back.x, back.z) + side * 0.75);
      const cx = tip.x + u.x * 3.2 + across.x * side * 3.0;
      const cz = tip.z + u.z * 3.2 + across.z * side * 3.0;
      arm.translate(cx, ground(cx, cz) + 0.12, cz);
      parts.push(painted(arm, WHITE));
    }
  }

  // ---- The taxi line: from the strip's south edge, along the taxiway, to the parking T.
  {
    const a = km(TAXIWAY.east[0], TAXIWAY.north[0]);
    const b = km(TAXIWAY.east[1], TAXIWAY.north[1]);
    const z = (a.z + b.z) / 2;
    const start = Math.min(a.x, b.x);
    const stop = PARKING.x - PARKING.half;
    const east = { x: 1, z: 0 };
    // A lead-off from the strip's middle onto the taxiway. It turns off past the
    // taxiway's start (x = start), so every dash lies on the strip or on the
    // taxiway's earth, never on the grass beside it (the owner, 12/12).
    const turn = start + 8;
    const run = 24;
    for (let s = 0; s < 5; s += 1) {
      const t = s / 5;
      const lx = turn + t * run;
      const lz = strip.from.z + (z - strip.from.z) * t;
      parts.push(flat(0.5, 3.5, YELLOW, lx, lz, { x: run, z: z - strip.from.z }));
    }
    for (let x = turn + run; x < stop - 2; x += 6) parts.push(flat(0.5, 4, YELLOW, x + 2, z, east));
  }

  // ---- The windsock: a mast, a white ring on the ground, the sock on a pivot.
  const { x: sx, z: sz, mast } = WINDSOCK;
  const sy = ground(sx, sz);
  parts.push(box(0.35, mast, 0.35, 0x8f8c80, sx, sy, sz));
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const rx = sx + Math.cos(angle) * 7;
    const rz = sz + Math.sin(angle) * 7;
    parts.push(flat(1.2, 3, WHITE, rx, rz, { x: -Math.sin(angle), z: Math.cos(angle) }));
  }
  boxes.push({ x: sx, z: sz, halfX: 1, halfZ: 1, top: mast + 1 });
  const sock = new THREE.Group();
  sock.name = 'biruta';
  sock.position.set(sx, sy + mast - 0.2, sz);
  sock.rotation.order = 'YXZ';
  {
    const rings: THREE.BufferGeometry[] = [];
    const count = 5;
    const long = 4.8;
    for (let index = 0; index < count; index += 1) {
      const r0 = 0.9 - (0.45 * index) / count;
      const r1 = 0.9 - (0.45 * (index + 1)) / count;
      const piece = new THREE.CylinderGeometry(r1, r0, long / count, 8, 1, true);
      piece.rotateX(Math.PI / 2);
      piece.translate(0, 0, (index + 0.5) * (long / count));
      rings.push(painted(piece, index % 2 ? WHITE : 0xe0602a));
    }
    const hoop = new THREE.TorusGeometry(0.9, 0.08, 4, 10);
    rings.push(painted(hoop, 0x8f8c80));
    const sockMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    sock.add(new THREE.Mesh(merge(rings), sockMaterial));
  }
  group.add(sock);

  // ---- The apron: a fence on three sides, drums, a lamp post, the radio hut.
  {
    const a = km(APRON.east[0], APRON.north[0]);
    const b = km(APRON.east[1], APRON.north[1]);
    const x0 = Math.min(a.x, b.x);
    const x1 = Math.max(a.x, b.x);
    const z0 = Math.min(a.z, b.z);
    const z1 = Math.max(a.z, b.z);
    const fence = (from: { x: number; z: number }, to: { x: number; z: number }): void => {
      const run = Math.hypot(to.x - from.x, to.z - from.z);
      const steps = Math.max(1, Math.round(run / 3));
      const dir = { x: (to.x - from.x) / run, z: (to.z - from.z) / run };
      for (let index = 0; index <= steps; index += 1) {
        const px = from.x + (to.x - from.x) * (index / steps);
        const pz = from.z + (to.z - from.z) * (index / steps);
        parts.push(box(0.14, 1.3, 0.14, 0x6a5038, px, ground(px, pz), pz));
      }
      for (const h of [0.55, 1.1]) {
        const rail = new THREE.BoxGeometry(0.06, 0.06, run);
        rail.rotateY(Math.atan2(dir.x, dir.z));
        const mx = (from.x + to.x) / 2;
        const mz = (from.z + to.z) / 2;
        rail.translate(mx, ground(mx, mz) + h, mz);
        parts.push(painted(rail, 0x8f8c80));
      }
    };
    // The strip's end and the taxiway stay open (the low-x side), and the strip's edge past it.
    fence({ x: x0, z: z0 }, { x: x1, z: z0 });
    fence({ x: x1, z: z0 }, { x: x1, z: z1 });
    fence({ x: x1, z: z1 }, { x: strip.from.x + 25, z: z1 });

    // Drums, two rows by the hangar's back corner.
    const drumColours = [0xb0302a, 0x2a5a8e, 0xd8a028, 0xb0302a, 0x4e6a3a, 0x2a5a8e];
    for (let row = 0; row < 2; row += 1) {
      for (let index = 0; index < 5; index += 1) {
        const dx = 515 + index * 0.75;
        const dz = -1440 - row * 0.75;
        parts.push(cylinder(0.3, 0.9, drumColours[(index + row * 2) % drumColours.length]!, dx, ground(dx, dz), dz, 0.3, 8));
      }
    }
    // Two lying on their side, by the truck's strip end.
    for (const [dx, dz] of [[418, -1368], [419.2, -1367]] as const) {
      const drum = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8);
      drum.rotateZ(Math.PI / 2);
      drum.translate(dx, ground(dx, dz) + 0.3, dz);
      parts.push(painted(drum, 0x2a5a8e));
    }

    // The lamp post by the parking square.
    const lx = PARKING.x - 4;
    const lz = PARKING.z - PARKING.half - 6;
    parts.push(box(0.3, 8, 0.3, 0x6a5038, lx, ground(lx, lz), lz));
    parts.push(box(1.6, 0.18, 0.18, 0x6a5038, lx + 0.7, ground(lx, lz) + 7.6, lz));
    parts.push(box(0.6, 0.3, 0.5, 0xe8e0c0, lx + 1.4, ground(lx, lz) + 7.3, lz));
    boxes.push({ x: lx, z: lz, halfX: 1, halfZ: 1, top: 8 });

    // The radio hut, its mast and its door to the apron.
    const hx = x1 - 10;
    const hz = z1 - 10;
    const hy = ground(hx, hz);
    // A whitewashed hut with a red dado, a tiled roof over its eaves, the door and a
    // shuttered window to the apron, steps, the radio's box and the cable to the mast
    // (made over 19/12: the owner found the first one a plain box).
    parts.push(box(5.6, 0.04, 5.0, 0x4e3a2c, hx, hy, hz));
    parts.push(box(4.6, 0.25, 4.0, 0xc8c2b4, hx, hy, hz));
    parts.push(box(4, 2.6, 3.4, 0xf0eada, hx, hy + 0.25, hz));
    parts.push(box(4.04, 0.65, 3.44, 0xb5734a, hx, hy + 0.25, hz));
    parts.push(roof(4.6, 1.3, 4.2, 0xa4553a, hx, hy + 2.85, hz - 2.1));
    parts.push(box(4.7, 0.12, 0.2, 0x8a4530, hx, hy + 2.8, hz - 2.2));
    parts.push(box(4.7, 0.12, 0.2, 0x8a4530, hx, hy + 2.8, hz + 2.2));
    // The door, its frame and step.
    parts.push(box(0.12, 2.25, 1.15, 0xf2f2ee, hx - 2.03, hy + 0.25, hz + 0.6));
    parts.push(box(0.1, 2.05, 0.9, 0x3f5f7a, hx - 2.06, hy + 0.25, hz + 0.6));
    parts.push(box(0.6, 0.25, 1.3, 0xa9a49a, hx - 2.4, hy, hz + 0.6));
    parts.push(box(0.12, 0.08, 0.08, 0xd9a441, hx - 2.12, hy + 1.25, hz + 0.95));
    // The window with its green shutters open, a flower box under it.
    parts.push(box(0.1, 1.05, 1.15, 0xf2f2ee, hx - 2.03, hy + 1.15, hz - 0.9));
    parts.push(box(0.1, 0.85, 0.95, 0x3a4a52, hx - 2.06, hy + 1.25, hz - 0.9));
    parts.push(box(0.06, 0.9, 0.5, 0x4e6b4a, hx - 2.08, hy + 1.22, hz - 1.65));
    parts.push(box(0.06, 0.9, 0.5, 0x4e6b4a, hx - 2.08, hy + 1.22, hz - 0.15));
    parts.push(box(0.3, 0.25, 1.1, 0x8a6440, hx - 2.15, hy + 0.9, hz - 0.9));
    parts.push(box(0.26, 0.18, 1.0, 0x6fa444, hx - 2.15, hy + 1.1, hz - 0.9));
    // A small window on the side, and the lamp over the door.
    parts.push(box(0.9, 0.8, 0.1, 0xf2f2ee, hx, hy + 1.3, hz - 1.73));
    parts.push(box(0.7, 0.6, 0.1, 0x3a4a52, hx, hy + 1.4, hz - 1.76));
    parts.push(box(0.25, 0.2, 0.25, 0xebddb5, hx - 2.15, hy + 2.45, hz + 0.6));
    // The radio's box on the wall toward the mast, the cable up to it.
    parts.push(box(0.5, 0.7, 0.35, 0x8e9496, hx + 2.15, hy + 1.2, hz + 1));
    parts.push(box(0.06, 1.0, 0.06, 0x2a2522, hx + 2.3, hy + 1.9, hz + 1));
    parts.push(box(0.4, 0.06, 0.06, 0x2a2522, hx + 2.45, hy + 2.9, hz + 1));
    // A water drum at the back corner.
    parts.push(cylinder(0.35, 0.95, 0x4a7fa8, hx + 1.6, hy + 0.25, hz + 2.2, 0.35, 10));
    parts.push(box(0.2, 12, 0.2, 0x8f8c80, hx + 2.6, hy, hz + 1));
    parts.push(box(2.2, 0.1, 0.1, 0x8f8c80, hx + 2.6, hy + 11.2, hz + 1));
    parts.push(box(1.4, 0.1, 0.1, 0x8f8c80, hx + 2.6, hy + 10.2, hz + 1));
    boxes.push({ x: hx, z: hz, halfX: 2.5, halfZ: 2, top: 4 });
    boxes.push({ x: hx + 2.6, z: hz + 1, halfX: 1, halfZ: 1, top: 12 });

    // Trees round the fence, none in the strip's approach: two of them stood
    // 100 m before the threshold, on the centre line (moved out, 16/12).
    const trees: [number, number, number][] = [
      [x1 + 9, z0 + 8, 1.1],
      [x1 + 7, z0 - 12, 0.9],
      [x1 + 10, z1 + 40, 1.2],
      [(x0 + x1) / 2, z0 - 9, 1],
      [x0 + 18, z0 - 8, 0.8],
      [x1 - 12, z0 - 10, 1.15],
      [strip.from.x - 120, z1 + 30, 1.1],
      [strip.from.x - 200, z0 - 6, 1],
    ];
    trees.forEach(([tx, tz, size], index) => {
      tree(tx, tz, size, index);
      boxes.push({ x: tx, z: tz, halfX: 2.5 * size, halfZ: 2.5 * size, top: 6 * size });
    });
  }

  // ---- Termite mounds in the grass round the field, never on a rolling surface.
  {
    let placed = 0;
    for (let index = 0; placed < 22 && index < 200; index += 1) {
      const mx = 560 - hash(index, 1) * 520;
      const mz = -1480 + hash(index, 2) * 140;
      if (onStrip(mx, mz)) continue;
      // Clear of the strip's sides, where a wingtip passes, and of the windsock's ring.
      if (Math.abs(mz - strip.from.z) < strip.half + 12 && mx < strip.from.x + 10 && mx > strip.to.x - 10) continue;
      if (Math.hypot(mx - sx, mz - sz) < 10) continue;
      mound(parts, mx, mz, 0.8 + hash(index, 3) * 1.0, index);
      placed += 1;
    }
  }

  const mesh = new THREE.Mesh(merge(parts), material);
  mesh.name = 'aeroporto-estatico';
  group.add(mesh);

  const lamps: string[][] = lampSets.map(() => LAMP_ANGLES.map(() => '-'));
  const swing = new THREE.Vector2();
  return {
    group,
    boxes,
    lamps,
    update(wind, aircraft, time) {
      const speed = Math.hypot(wind.x, wind.z);
      if (speed > 0.2) {
        swing.set(wind.x, wind.z);
        sock.rotation.y = Math.atan2(swing.x, swing.y) + Math.sin(time * 2.3) * 0.06 * (speed / SOCK_FULL);
      }
      const full = Math.min(1, speed / SOCK_FULL);
      sock.rotation.x = (1 - full) * 1.25 + Math.sin(time * 3.1) * 0.04;
      lampSets.forEach((set, which) => {
        const dx = aircraft.x - set.x;
        const dz = aircraft.z - set.z;
        // In front of the end, on the approach: behind the lamps along the landing direction.
        const before = -(dx * set.up.x + dz * set.up.z);
        const side = Math.abs(dx * set.up.z - dz * set.up.x);
        const on = before > 30 && before < LAMP_RANGE && side < before * 0.6;
        const angle = Math.atan2(aircraft.y - ground(set.x, set.z), Math.hypot(dx, dz));
        set.meshes.forEach((lamp, index) => {
          const white = angle > LAMP_ANGLES[index]!;
          const colour = !on ? LAMP_OFF : white ? LAMP_WHITE : LAMP_RED;
          (lamp.material as THREE.MeshBasicMaterial).color.copy(colour);
          lamps[which]![index] = !on ? '-' : white ? 'w' : 'r';
        });
      });
    },
  };
}

function merge(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = new THREE.BufferGeometry();
  let count = 0;
  for (const geometry of geometries) count += geometry.getAttribute('position').count;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  let offset = 0;
  for (const geometry of geometries) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const p = g.getAttribute('position');
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    position.set(p.array as Float32Array, offset * 3);
    normal.set(g.getAttribute('normal').array as Float32Array, offset * 3);
    const c = g.getAttribute('color');
    if (c) color.set(c.array as Float32Array, offset * 3);
    offset += p.count;
  }
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return merged;
}
