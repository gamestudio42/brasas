/**
 * Now and then a vehicle along the highway (owner, 12/12): an old beetle-shaped
 * car, a long-nosed truck with a wooden bed, a country bus. Very low poly, a
 * few boxes each, in the colours of the late eighties; no makes, no names.
 * They keep to the right-hand lane, slow down through town, take the bridges'
 * ramps, and wait behind a slower one rather than overtake. At most three at
 * a time, one every 20 to 60 s; they come in at one end of the map and leave at
 * the other. Not an obstacle: the aircraft flies through them.
 */
import * as THREE from 'three';
import { bridgeDeckAt } from './bridges';
import { terrainHeightAt } from './height';
import { FIELDS, FIELD_TOWN, ROADS, insidePoints } from './map-mvp';
import { resample } from './roads';
import { box, townMaterial } from './town';

export type VehicleKind = 'carro' | 'caminhao' | 'onibus';

const CAR_COLOURS = [0x8fb3c8, 0xd9cfa8, 0xb83a2e, 0xe8e2d0, 0x5f7a4a, 0xd8a630];
const CAB_COLOURS = [0x3a5f8a, 0xb84030, 0x4f6a3a, 0xc89a40];
const BUS_STRIPES = [0xb83a2e, 0x2f5f8a, 0x3e7a4a];
const GLASS = 0x34404a;
const TYRE = 0x222020;
const CHROME = 0xc8c4bc;
const WOOD = 0x8a6440;

/** Metres per second, and how long the vehicle is. */
const SPEC: Record<VehicleKind, { speed: number; length: number; weight: number; colours: number[] }> = {
  carro: { speed: 19, length: 4.1, weight: 0.5, colours: CAR_COLOURS },
  caminhao: { speed: 14, length: 8, weight: 0.3, colours: CAB_COLOURS },
  onibus: { speed: 16, length: 11, weight: 0.2, colours: BUS_STRIPES },
};

const LANE = 2.4;
const LIFT = 0.14;
const MAX = 3;

function wheels(parts: THREE.BufferGeometry[], halfWidth: number, axles: number[], size: number): void {
  for (const z of axles) for (const side of [-1, 1]) parts.push(box(0.26, size, size, TYRE, side * halfWidth, 0, z));
}

/** A vehicle's geometry, +Z forward, standing on y = 0. */
function shape(kind: VehicleKind, colour: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  if (kind === 'carro') {
    // The round little car: a low body, a domed cabin set back, chrome bumpers.
    parts.push(box(1.55, 0.55, 3.8, colour, 0, 0.3, 0));
    parts.push(box(1.4, 0.18, 1.0, colour, 0, 0.85, 1.35));
    parts.push(box(1.3, 0.5, 1.9, colour, 0, 0.85, -0.25));
    parts.push(box(1.34, 0.32, 1.6, GLASS, 0, 0.95, -0.2));
    parts.push(box(1.15, 0.1, 1.5, colour, 0, 1.35, -0.25));
    for (const z of [1.95, -1.95]) parts.push(box(1.62, 0.12, 0.1, CHROME, 0, 0.38, z));
    for (const side of [-1, 1]) parts.push(box(0.22, 0.16, 0.06, 0xf2ead0, side * 0.5, 0.62, 1.91));
    wheels(parts, 0.7, [1.2, -1.2], 0.58);
  } else if (kind === 'caminhao') {
    // The long-nosed truck: a bonnet, the cab, a wooden bed with a load of sacks.
    parts.push(box(2.1, 0.35, 7.6, 0x2a2826, 0, 0.55, 0));
    parts.push(box(1.9, 0.9, 1.5, colour, 0, 0.9, 2.95));
    parts.push(box(2.3, 1.55, 1.7, colour, 0, 0.9, 1.4));
    parts.push(box(2.32, 0.5, 1.2, GLASS, 0, 1.75, 1.6));
    parts.push(box(1.7, 0.6, 0.06, 0x3a3836, 0, 0.95, 3.72));
    parts.push(box(2.4, 0.2, 4.8, WOOD, 0, 0.9, -1.4));
    for (const side of [-1, 1]) parts.push(box(0.1, 0.8, 4.8, WOOD, side * 1.15, 1.1, -1.4));
    parts.push(box(2.4, 0.8, 0.1, WOOD, 0, 1.1, -3.75));
    parts.push(box(2.4, 1.0, 0.1, WOOD, 0, 1.1, 0.95));
    parts.push(box(2.0, 0.55, 3.8, 0xd8cca8, 0, 1.1, -1.5));
    wheels(parts, 1.05, [2.9, -0.9, -2.6], 0.95);
  } else {
    // The country bus: cream, a stripe in the company colour, a band of windows.
    parts.push(box(2.5, 2.4, 11, 0xe8dcc0, 0, 0.45, 0));
    parts.push(box(2.52, 0.35, 11.02, colour, 0, 1.0, 0));
    parts.push(box(2.54, 0.75, 9.4, GLASS, 0, 1.65, -0.5));
    parts.push(box(2.2, 1.0, 0.06, GLASS, 0, 1.55, 5.5));
    parts.push(box(2.3, 0.12, 10.6, 0xd4cab0, 0, 2.85, 0));
    for (const z of [5.52, -5.52]) parts.push(box(2.5, 0.2, 0.08, CHROME, 0, 0.45, z));
    wheels(parts, 1.12, [3.6, -3.0, -4.2], 1.0);
  }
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
  return geometry;
}

interface Car {
  kind: VehicleKind;
  mesh: THREE.Mesh;
  /** Distance along the road, m, and +1 east along its points or −1 back. */
  d: number;
  way: 1 | -1;
  /** Its own cruising speed, and the speed now. */
  cruise: number;
  speed: number;
}

export class Traffic {
  readonly group = new THREE.Group();
  private readonly rows = resample(ROADS[0]!.points, 2);
  private readonly length = this.rows[this.rows.length - 1]!.s;
  private readonly town = FIELDS.find((field) => field.kind === FIELD_TOWN)!;
  private readonly material = townMaterial(true);
  private readonly shapes = new Map<string, THREE.BufferGeometry>();
  private readonly cars: Car[] = [];
  private wait: number;
  /** Everything stands still (for a look from the console). */
  hold = false;

  constructor(private readonly random: () => number = Math.random) {
    this.group.name = 'transito';
    this.wait = 20 + random() * 40;
    // One already on its way, so the road is not empty at first.
    this.spawn(undefined, undefined, this.length * (0.2 + 0.6 * random()));
  }

  /** A new vehicle at the start of its way (or at `at` m along the road). */
  spawn(kind?: VehicleKind, way?: 1 | -1, at?: number): void {
    if (!kind) {
      let roll = this.random();
      kind = 'onibus';
      for (const k of ['carro', 'caminhao', 'onibus'] as const) {
        roll -= SPEC[k].weight;
        if (roll < 0) {
          kind = k;
          break;
        }
      }
    }
    way ??= this.random() < 0.5 ? 1 : -1;
    const d = at ?? (way === 1 ? 0 : this.length);
    // Not on top of one already there.
    if (this.cars.some((car) => car.way === way && Math.abs(car.d - d) < 40)) return;
    const spec = SPEC[kind];
    const colour = spec.colours[Math.floor(this.random() * spec.colours.length)]!;
    const key = `${kind}:${colour}`;
    let geometry = this.shapes.get(key);
    if (!geometry) {
      geometry = shape(kind, colour);
      this.shapes.set(key, geometry);
    }
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.rotation.order = 'YXZ';
    this.group.add(mesh);
    const cruise = spec.speed * (0.9 + 0.2 * this.random());
    const car: Car = { kind, mesh, d, way, cruise, speed: cruise };
    this.cars.push(car);
    this.place(car);
  }

  /** The point `d` m along the road: position and unit direction (east along the points). */
  private at(d: number): { x: number; z: number; tx: number; tz: number } {
    const rows = this.rows;
    const clamped = Math.max(0, Math.min(this.length, d));
    let index = Math.min(rows.length - 2, Math.max(0, Math.floor(clamped / 2)));
    while (index > 0 && rows[index]!.s > clamped) index -= 1;
    while (index < rows.length - 2 && rows[index + 1]!.s < clamped) index += 1;
    const a = rows[index]!;
    const b = rows[index + 1]!;
    const t = b.s > a.s ? (clamped - a.s) / (b.s - a.s) : 0;
    const tx = a.tx + (b.tx - a.tx) * t;
    const tz = a.tz + (b.tz - a.tz) * t;
    const l = Math.hypot(tx, tz) || 1;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: tx / l, tz: tz / l };
  }

  /** The ground (or a bridge's deck) under the right-hand lane `d` m along, for a car going `way`. */
  private lane(d: number, way: 1 | -1): { x: number; y: number; z: number; tx: number; tz: number } {
    const p = this.at(d);
    const tx = p.tx * way;
    const tz = p.tz * way;
    // Right of the way it goes: (−tz, tx).
    const x = p.x - tz * LANE;
    const z = p.z + tx * LANE;
    const y = bridgeDeckAt(x, z) ?? terrainHeightAt(x, z) + LIFT;
    return { x, y, z, tx, tz };
  }

  private place(car: Car): void {
    const half = SPEC[car.kind].length / 2;
    const p = this.lane(car.d, car.way);
    const front = this.lane(car.d + half * car.way, car.way);
    const back = this.lane(car.d - half * car.way, car.way);
    car.mesh.position.set(p.x, (front.y + back.y) / 2, p.z);
    car.mesh.rotation.y = Math.atan2(p.tx, p.tz);
    car.mesh.rotation.x = -Math.atan2(front.y - back.y, half * 2);
  }

  update(dt: number): void {
    if (this.hold) return;
    this.wait -= dt;
    if (this.wait <= 0) {
      if (this.cars.length < MAX) this.spawn();
      this.wait = this.cars.length < MAX ? 20 + this.random() * 40 : 5;
    }
    for (const car of this.cars) {
      const p = this.at(car.d);
      let target = car.cruise * (insidePoints(this.town.points, p.x, p.z) ? 0.55 : 1);
      // Behind a slower one going the same way: keep back and follow it.
      for (const other of this.cars) {
        if (other === car || other.way !== car.way) continue;
        const gap = (other.d - car.d) * car.way - (SPEC[other.kind].length + SPEC[car.kind].length) / 2;
        if (gap > 0 && gap < 30) target = Math.min(target, gap < 8 ? 0 : other.speed);
      }
      const rate = target < car.speed ? 4 : 1.5;
      car.speed += Math.max(-rate * dt, Math.min(rate * dt, target - car.speed));
      car.d += car.speed * car.way * dt;
      this.place(car);
    }
    for (let index = this.cars.length - 1; index >= 0; index -= 1) {
      const car = this.cars[index]!;
      if (car.d >= 0 && car.d <= this.length) continue;
      this.group.remove(car.mesh);
      this.cars.splice(index, 1);
    }
  }

  /** What is on the road: kind, where, which way, km/h (for the console). */
  list(): { kind: VehicleKind; x: number; z: number; way: number; kmh: number }[] {
    return this.cars.map((car) => ({
      kind: car.kind,
      x: Math.round(car.mesh.position.x),
      z: Math.round(car.mesh.position.z),
      way: car.way,
      kmh: Math.round(car.speed * 3.6),
    }));
  }
}
