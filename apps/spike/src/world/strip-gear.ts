/**
 * What a working strip has beside it: the markers along its edges (balizas,
 * orange and white boards every 50 m, so the strip reads from a long final)
 * and a water truck at the hangar's end, where the hopper and the tanks are
 * filled. Low poly, flat shaded, one mesh for all the markers.
 */
import * as THREE from 'three';
import { terrainHeightAt } from './height';
import { PARKING, STRIPS } from './map-mvp';

export interface Truck {
  /** Its middle. */
  x: number;
  z: number;
  /** Along the strip. */
  heading: number;
  /** Where the aircraft stops to fill: on the centreline, abreast of it. */
  stand: { x: number; z: number };
  /** Its strip, in STRIPS. */
  strip: number;
}

/** The truck stands this far in from the strip's start, and this far out past its edge. */
const TRUCK_IN = 45;
const TRUCK_OUT = 13;
/** Close enough to the stand to fill, m. */
export const FILL_REACH = 45;

export const TRUCKS: readonly Truck[] = STRIPS.map((strip, index) => {
  const dx = strip.to.x - strip.from.x;
  const dz = strip.to.z - strip.from.z;
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  // To the strip's left, looking from its start (the side away from the hangar row).
  const nx = uz;
  const nz = -ux;
  const sx = strip.from.x + ux * TRUCK_IN;
  const sz = strip.from.z + uz * TRUCK_IN;
  const out = strip.half + TRUCK_OUT;
  return { x: sx + nx * out, z: sz + nz * out, heading: Math.atan2(ux, uz), stand: { x: sx, z: sz }, strip: index };
});

/** The truck nearest (x, z), and how far its stand is. */
export function nearestTruck(x: number, z: number): { truck: Truck; distance: number } {
  let best = TRUCKS[0]!;
  let distance = Infinity;
  for (const truck of TRUCKS) {
    const d = Math.hypot(truck.stand.x - x, truck.stand.z - z);
    if (d < distance) {
      distance = d;
      best = truck;
    }
  }
  return { truck: best, distance };
}

/** The boxes the trucks take, for the collisions (buildings.ts, BuildingBox). */
export const TRUCK_BOXES = TRUCKS.map((truck) => ({ x: truck.x, z: truck.z, halfX: 2.5, halfZ: 2.5, top: 3 }));

function box(geometries: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, colour: THREE.Color): void {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y + h / 2, z);
  paint(g, colour);
  geometries.push(g);
}

function paint(g: THREE.BufferGeometry, colour: THREE.Color): void {
  const count = g.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colour.toArray(colours, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
}

function merge(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let total = 0;
  for (const g of geometries) total += g.getAttribute('position').count;
  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  let at = 0;
  for (const g of geometries) {
    const n = g.getAttribute('position').count;
    position.set(g.getAttribute('position').array as Float32Array, at * 3);
    normal.set(g.getAttribute('normal').array as Float32Array, at * 3);
    color.set(g.getAttribute('color').array as Float32Array, at * 3);
    at += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return out;
}

/** The truck, built round its own middle facing +Z: a cab, a tank, a hose reel and six wheels. */
function truckGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const cab = new THREE.Color(0xc9a23a);
  const tank = new THREE.Color(0xd8d2c2);
  const dark = new THREE.Color(0x2b2622);
  const red = new THREE.Color(0xa8432c);
  box(parts, 2.3, 0.5, 7, 0, 0.7, 0, dark);
  box(parts, 2.3, 1.7, 1.9, 0, 1.2, 2.5, cab);
  box(parts, 2.0, 0.6, 0.1, 0, 2.1, 3.46, new THREE.Color(0x6b8796));
  const cylinder = new THREE.CylinderGeometry(1.05, 1.05, 4.4, 8).toNonIndexed();
  cylinder.rotateX(Math.PI / 2);
  cylinder.translate(0, 2.25, -1.0);
  paint(cylinder, tank);
  parts.push(cylinder);
  box(parts, 2.2, 0.25, 0.25, 0, 3.3, -1.0, red);
  box(parts, 0.7, 0.7, 0.7, 0.9, 1.25, -3.2, red);
  for (const z of [2.4, -1.4, -2.8]) {
    for (const x of [-1.1, 1.1]) {
      const wheel = new THREE.CylinderGeometry(0.5, 0.5, 0.35, 8).toNonIndexed();
      wheel.rotateZ(Math.PI / 2);
      wheel.translate(x, 0.5, z);
      paint(wheel, dark);
      parts.push(wheel);
    }
  }
  return merge(parts);
}

/** The markers and the trucks, on the ground. */
export function buildStripGear(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'strip-gear';
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const orange = new THREE.Color(0xe0702a);
  const white = new THREE.Color(0xf2ede0);
  const markers: THREE.BufferGeometry[] = [];
  for (const strip of STRIPS) {
    const dx = strip.to.x - strip.from.x;
    const dz = strip.to.z - strip.from.z;
    const length = Math.hypot(dx, dz);
    const ux = dx / length;
    const uz = dz / length;
    const heading = Math.atan2(ux, uz);
    for (let along = 0; along <= length + 0.1; along += 50) {
      for (const side of [-1, 1]) {
        const x = strip.from.x + ux * along + uz * side * (strip.half + 1.5);
        const z = strip.from.z + uz * along - ux * side * (strip.half + 1.5);
        const y = terrainHeightAt(x, z);
        const end = along === 0 || along + 50 > length + 0.1;
        // A board across the line of sight, half orange half white; the ends are wider.
        const w = end ? 2.4 : 1.4;
        const board = new THREE.BoxGeometry(w, 0.45, 0.12).toNonIndexed();
        board.translate(0, 0.75, 0);
        paint(board, orange);
        const top = new THREE.BoxGeometry(w, 0.45, 0.12).toNonIndexed();
        top.translate(0, 1.2, 0);
        paint(top, white);
        const post = new THREE.BoxGeometry(0.12, 0.6, 0.12).toNonIndexed();
        post.translate(0, 0.3, 0);
        paint(post, new THREE.Color(0x5a4636));
        for (const g of [board, top, post]) {
          g.rotateY(heading + Math.PI / 2);
          g.translate(x, y, z);
          markers.push(g);
        }
      }
    }
  }
  const markerMesh = new THREE.Mesh(merge(markers), material);
  markerMesh.name = 'balizas';
  group.add(markerMesh);
  const truck = truckGeometry();
  for (const place of TRUCKS) {
    const mesh = new THREE.Mesh(truck, material);
    mesh.name = 'caminhao-pipa';
    mesh.position.set(place.x, terrainHeightAt(place.x, place.z), place.z);
    mesh.rotation.y = place.heading;
    mesh.userData.truck = place.strip;
    group.add(mesh);
  }
  return group;
}

/**
 * The parking square before the hangar: a yellow frame painted on the apron,
 * and an arrow over it that shows (main.ts) after a landing at Aero Brasa,
 * to say where to taxi. Stopped inside the frame, the hangar opens.
 */
export function buildParking(): { group: THREE.Group; arrow: THREE.Object3D } {
  const group = new THREE.Group();
  group.name = 'estacionamento';
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const yellow = new THREE.Color(0xf2c230);
  const { x, z, half } = PARKING;
  const parts: THREE.BufferGeometry[] = [];
  const y = (px: number, pz: number): number => terrainHeightAt(px, pz) + 0.06;
  // The frame: four bands 0.6 m wide, each laid on the ground at its middle.
  for (const [cx, cz, w, d] of [
    [x, z - half, half * 2, 0.6],
    [x, z + half, half * 2, 0.6],
    [x - half, z, 0.6, half * 2],
    [x + half, z, 0.6, half * 2],
  ] as const) {
    const band = new THREE.BoxGeometry(w, 0.08, d).toNonIndexed();
    band.translate(cx, y(cx, cz), cz);
    paint(band, yellow);
    parts.push(band);
  }
  // A T in the middle: where the nose goes.
  const t = new THREE.BoxGeometry(4, 0.08, 0.6).toNonIndexed();
  t.translate(x - half + 2.5, y(x, z), z);
  paint(t, yellow);
  parts.push(t);
  group.add(new THREE.Mesh(merge(parts), material));
  // The arrow: a cone pointing down, over the frame.
  const cone = new THREE.ConeGeometry(1.6, 3.2, 4).toNonIndexed();
  cone.rotateX(Math.PI);
  paint(cone, new THREE.Color(0xff8a1e));
  const arrow = new THREE.Mesh(cone, material);
  arrow.name = 'seta-estacionamento';
  arrow.position.set(x, terrainHeightAt(x, z) + 8, z);
  arrow.visible = false;
  group.add(arrow);
  return { group, arrow };
}
