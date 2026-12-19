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

/** A cylinder along Z (a tank, a reel), or along X (`acrossX`: a wheel, an axle), centred at (x, y, z). */
function drum(geometries: THREE.BufferGeometry[], r: number, length: number, x: number, y: number, z: number, colour: THREE.Color, sides = 12, acrossX = false): void {
  const g = new THREE.CylinderGeometry(r, r, length, sides).toNonIndexed();
  if (acrossX) g.rotateZ(Math.PI / 2);
  else g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  paint(g, colour);
  geometries.push(g);
}

/**
 * The water truck, built round its own middle facing +Z: an old long-nosed
 * truck (the bicudo of the farms), a white tank with bands and a catwalk, a
 * pump and hose reel at the back, dual rear wheels (the owner asked for a
 * better one, 19/12).
 */
function truckGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const paintCab = new THREE.Color(0xc9a23a);
  const paintDark = new THREE.Color(0x9a7a2a);
  const tank = new THREE.Color(0xe4ded0);
  const band = new THREE.Color(0xa8432c);
  const dark = new THREE.Color(0x2b2622);
  const chrome = new THREE.Color(0xb8b4aa);
  const glass = new THREE.Color(0x5a7686);
  const tyre = new THREE.Color(0x1e1b19);
  const hub = new THREE.Color(0x8e8a80);
  const amber = new THREE.Color(0xe8a030);
  const red = new THREE.Color(0xc0302a);
  const lamp = new THREE.Color(0xf4ecd0);
  // The chassis: two rails, the cross members under the tank, the bumper.
  for (const x of [-0.45, 0.45]) box(parts, 0.18, 0.28, 7.0, x, 0.62, 0, dark);
  for (const z of [-2.8, -1.6, -0.4]) box(parts, 1.1, 0.16, 0.16, 0, 0.66, z, dark);
  box(parts, 2.3, 0.3, 0.22, 0, 0.55, 3.55, chrome);
  // The nose: the bonnet, a grille, the headlamps, the mudguards over the front wheels.
  box(parts, 1.6, 0.95, 1.35, 0, 0.9, 2.8, paintCab);
  box(parts, 1.5, 0.12, 1.3, 0, 1.85, 2.78, paintDark);
  box(parts, 1.1, 0.7, 0.06, 0, 0.98, 3.49, dark);
  for (let k = 0; k < 5; k += 1) box(parts, 1.0, 0.04, 0.07, 0, 1.06 + k * 0.12, 3.5, chrome);
  for (const x of [-0.7, 0.7]) {
    drum(parts, 0.16, 0.1, x, 1.45, 3.5, lamp, 10);
    box(parts, 0.5, 0.1, 1.5, x * 1.32, 1.5, 2.55, paintDark);
    box(parts, 0.5, 0.5, 0.1, x * 1.32, 1.05, 3.28, paintDark);
  }
  // The cab: walls, roof, the windscreen in two panes, the side windows, the mirrors.
  box(parts, 2.2, 1.85, 1.6, 0, 0.95, 1.3, paintCab);
  box(parts, 2.26, 0.12, 1.7, 0, 2.8, 1.3, paintDark);
  box(parts, 2.24, 0.32, 1.64, 0, 0.95, 1.3, paintDark);
  for (const x of [-0.5, 0.5]) box(parts, 0.9, 0.6, 0.06, x, 2.02, 2.11, glass);
  for (const x of [-1.11, 1.11]) {
    box(parts, 0.06, 0.55, 0.8, x, 2.05, 1.45, glass);
    box(parts, 0.06, 0.6, 0.06, x * 1.12, 2.0, 2.15, dark);
    box(parts, 0.08, 0.35, 0.18, x * 1.2, 2.25, 2.18, chrome);
    box(parts, 0.4, 0.06, 0.5, x * 0.95, 0.55, 1.6, chrome);
  }
  box(parts, 0.2, 0.06, 0.2, 0.5, 2.92, 1.4, amber);
  box(parts, 0.2, 0.06, 0.2, -0.5, 2.92, 1.4, amber);
  // The exhaust stack behind the cab.
  box(parts, 0.14, 1.7, 0.14, 0.95, 1.5, 0.4, dark);
  // The tank: a cylinder with dished ends, three bands, a catwalk and a manhole on top.
  const tz = -1.35;
  const tl = 3.6;
  const ty = 2.0;
  drum(parts, 1.02, tl, 0, ty, tz, tank, 16);
  for (const end of [-1, 1]) {
    const cap = new THREE.SphereGeometry(1.02, 16, 4, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
    cap.scale(1, 0.22, 1);
    cap.rotateX((end * Math.PI) / 2);
    cap.translate(0, ty, tz + end * (tl / 2));
    paint(cap, tank);
    parts.push(cap);
  }
  for (const z of [tz - 1.3, tz, tz + 1.3]) drum(parts, 1.06, 0.14, 0, ty, z, band, 16);
  box(parts, 0.7, 0.06, tl - 0.4, 0, ty + 1.02, tz, chrome);
  const manhole = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 12).toNonIndexed();
  manhole.translate(0, ty + 1.08, tz + 0.6);
  paint(manhole, chrome);
  parts.push(manhole);
  // The saddles under the tank and the ladder up its back.
  for (const z of [tz - 1.4, tz + 1.4]) box(parts, 1.5, 0.35, 0.2, 0, 0.76, z, dark);
  for (const x of [-0.25, 0.25]) box(parts, 0.05, 1.9, 0.05, x, 1.0, tz - tl / 2 - 0.42, chrome);
  for (let k = 0; k < 5; k += 1) box(parts, 0.5, 0.04, 0.05, 0, 1.15 + k * 0.38, tz - tl / 2 - 0.42, chrome);
  // The back: the pump, the hose reel with its hose, the lamps, the mud flaps.
  box(parts, 0.7, 0.55, 0.55, 0.65, 0.78, -3.25, band);
  drum(parts, 0.45, 0.5, -0.55, 1.25, -3.3, dark, 12, true);
  drum(parts, 0.38, 0.52, -0.55, 1.25, -3.3, new THREE.Color(0x3a5a3a), 12, true);
  for (const x of [-0.95, 0.95]) {
    box(parts, 0.25, 0.14, 0.06, x, 0.75, -3.52, red);
    box(parts, 0.5, 0.55, 0.04, x, 0.18, -3.1, dark);
  }
  box(parts, 2.3, 0.14, 0.16, 0, 0.5, -3.5, dark);
  // The wheels: singles in front, duals behind, each with its hub.
  const wheel = (x: number, z: number, wide: number): void => {
    drum(parts, 0.52, wide, x, 0.52, z, tyre, 12, true);
    drum(parts, 0.26, wide + 0.04, x, 0.52, z, hub, 8, true);
  };
  for (const x of [-0.98, 0.98]) wheel(x, 2.55, 0.32);
  for (const z of [-1.35, -2.55]) {
    for (const x of [-0.98, 0.98]) wheel(x, z, 0.5);
    box(parts, 2.3, 0.08, 1.0, 0, 1.12, z, dark);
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
