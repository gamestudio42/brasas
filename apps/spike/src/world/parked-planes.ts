/**
 * The planes that sleep at Aero Brasa, on the apron beside the hangar: the same
 * ones the strip scene shows (game/fleet.ts, parkedOf). A plane not yet for sale
 * is under its tarp, roped down to stakes; one that is free to fly (the old
 * Seriema on a day of another plane, the Anu on sale) stands as itself, its tail
 * on the ground (the owner, 19/12: he did not see the covered planes in the 3D).
 */
import * as THREE from 'three';
import { aircraftModel, loadAircraft, sitOnTail } from '../game/aircraft-model';
import { ownWear, ownWearFrame } from '../game/aircraft-wear';
import { defectsOf, type Conservation } from '../game/conservation';
import { modelOf, type ModelId } from '../game/fleet';
import { terrainHeightAt } from './height';
import { HANGAR } from './map-mvp';

export interface ParkedPlace {
  model: ModelId;
  covered: boolean;
  /** Its stage of conservation (the old Seriema's wear); none is new. */
  stage?: number;
}

/** Where they stand: in a row south of the parking square, noses north toward the strip. */
export const PARKED_SLOTS: readonly { x: number; z: number }[] = [
  { x: HANGAR.x - 50, z: HANGAR.z - 30 },
  { x: HANGAR.x - 33, z: HANGAR.z - 30 },
  { x: HANGAR.x - 16, z: HANGAR.z - 30 },
];

/** Each model's size under the tarp, m: span, length, the fuselage's height at the cockpit. */
const SIZE: Record<ModelId, { span: number; length: number; height: number }> = {
  seriema: { span: 13.4, length: 9.2, height: 2.6 },
  anu: { span: 11.0, length: 7.6, height: 2.3 },
  tuiuiu: { span: 16.2, length: 10.8, height: 3.0 },
};

const TARP = 0x6f7552;
const TARP_DARK = 0x565c3e;
const ROPE = 0xd8c89a;
const TYRE = 0x1e1b19;

function painted(geometry: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const c = new THREE.Color(colour);
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) c.toArray(colours, index * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return flat;
}

/** A plane under its tarp, nose toward +Z, its main wheels at the origin on the ground. */
function coveredGeometry(model: ModelId): THREE.BufferGeometry {
  const { span, length, height } = SIZE[model];
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number): void => void parts.push(painted(g, colour));
  // The nose high, the tail on the ground: the whole shape pitched back about the main wheels.
  const pitch = Math.atan2(height * 0.45, length * 0.7);
  const shape: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, colour: number): void => void shape.push(painted(g, colour));
  // The fuselage: a tapering eight-sided sock, round the engine in front, thin at the tail.
  const body = new THREE.CylinderGeometry(0.75, 0.25, length * 0.95, 8, 3);
  body.rotateX(Math.PI / 2);
  // CylinderGeometry's top (radius 0.75) went to -Z: turn it so the fat end leads.
  body.rotateY(Math.PI);
  body.scale(1, 1.25, 1);
  body.translate(0, 1.35, -length * 0.3);
  put(body, TARP);
  // The cowling's bag over the engine, the cockpit's hump.
  const cowl = new THREE.SphereGeometry(0.85, 8, 5);
  cowl.scale(1, 1.05, 1.3);
  cowl.translate(0, 1.4, length * 0.16);
  put(cowl, TARP);
  const hump = new THREE.SphereGeometry(0.7, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  hump.scale(1, 1.2, 1.6);
  hump.translate(0, 1.9, -length * 0.08);
  put(hump, TARP_DARK);
  // The wings under their covers, sagging at the tips, a rope round each.
  for (const side of [-1, 1]) {
    const wing = new THREE.BoxGeometry(span / 2, 0.32, 2.0);
    wing.translate((side * span) / 4, 1.0, -0.3);
    wing.rotateZ(-side * 0.04);
    put(wing, TARP);
    const fold = new THREE.BoxGeometry(span / 2 - 0.4, 0.06, 0.25);
    fold.translate((side * span) / 4, 1.18, 0.1);
    fold.rotateZ(-side * 0.04);
    put(fold, TARP_DARK);
    for (const along of [0.45, 0.85]) {
      const band = new THREE.BoxGeometry(0.08, 0.36, 2.06);
      band.translate((side * span * along) / 2, 1.0, -0.3);
      band.rotateZ(-side * 0.04);
      put(band, ROPE);
    }
  }
  // The tail: the stabiliser and the fin, each in its own sleeve.
  const stab = new THREE.BoxGeometry(span * 0.32, 0.18, 1.1);
  stab.translate(0, 1.15, -length * 0.74);
  put(stab, TARP);
  const fin = new THREE.BoxGeometry(0.22, 1.5, 1.2);
  fin.translate(0, 1.85, -length * 0.76);
  put(fin, TARP_DARK);
  // Ropes round the fuselage.
  for (const z of [length * 0.05, -length * 0.35]) {
    const ring = new THREE.TorusGeometry(0.95, 0.04, 4, 10);
    ring.translate(0, 1.4, z);
    put(ring, ROPE);
  }
  for (const g of shape) {
    g.rotateX(-pitch);
    parts.push(g);
  }
  // The wheels showing under the tarp's hem.
  for (const side of [-1, 1]) {
    const wheel = new THREE.CylinderGeometry(0.38, 0.38, 0.22, 10);
    wheel.rotateZ(Math.PI / 2);
    wheel.translate(side * 1.2, 0.38, 0);
    add(wheel, TYRE);
  }
  // The ropes from the wing tips and the tail down to their stakes.
  const rope = (from: THREE.Vector3, to: THREE.Vector3): void => {
    const run = from.distanceTo(to);
    const g = new THREE.BoxGeometry(0.04, 0.04, run);
    g.lookAt(to.clone().sub(from));
    g.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    add(g, ROPE);
    const stake = new THREE.BoxGeometry(0.08, 0.35, 0.08);
    stake.translate(to.x, 0.17, to.z);
    add(stake, 0x6a5038);
  };
  const tip = (side: number): THREE.Vector3 => new THREE.Vector3((side * span) / 2 - side * 0.3, 1.0, -0.3).applyAxisAngle(new THREE.Vector3(1, 0, 0), -pitch);
  for (const side of [-1, 1]) {
    const at = tip(side);
    rope(at, new THREE.Vector3(at.x + side * 0.8, 0, at.z));
  }
  const tail = new THREE.Vector3(0, 1.1, -length * 0.74).applyAxisAngle(new THREE.Vector3(1, 0, 0), -pitch);
  rope(tail, new THREE.Vector3(0, 0, tail.z - 1.2));
  // A dark patch of shade on the ground under the wings.
  const shade = new THREE.CircleGeometry(1, 12);
  shade.rotateX(-Math.PI / 2);
  shade.scale(span * 0.45, 1, length * 0.45);
  shade.translate(0, 0.06, -length * 0.25);
  add(shade, 0x4e3a2c);
  return merge(parts);
}

function merge(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let total = 0;
  for (const g of geometries) total += g.getAttribute('position').count;
  const position = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  let at = 0;
  for (const g of geometries) {
    const n = g.getAttribute('position').count;
    position.set(g.getAttribute('position').array as Float32Array, at * 3);
    color.set(g.getAttribute('color').array as Float32Array, at * 3);
    at += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('color', new THREE.BufferAttribute(color, 3));
  out.computeVertexNormals();
  return out;
}

export interface ParkedPlanes {
  readonly group: THREE.Group;
  /** Lays out the planes of the day (fleet.ts, parkedOf); a list like the last one changes nothing. */
  set(list: readonly ParkedPlace[]): void;
}

export function buildParkedPlanes(): ParkedPlanes {
  const group = new THREE.Group();
  group.name = 'avioes-na-pista';
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const covers = new Map<ModelId, THREE.BufferGeometry>();
  let shown = '';
  return {
    group,
    set(list) {
      const key = list.map((one) => `${one.model}${one.covered ? '*' : ''}${one.stage ?? ''}`).join(',');
      if (key === shown) return;
      shown = key;
      group.clear();
      list.slice(0, PARKED_SLOTS.length).forEach((one, index) => {
        const slot = PARKED_SLOTS[index]!;
        const y = terrainHeightAt(slot.x, slot.z);
        if (one.covered) {
          let geometry = covers.get(one.model);
          if (!geometry) {
            geometry = coveredGeometry(one.model);
            covers.set(one.model, geometry);
          }
          const mesh = new THREE.Mesh(geometry, material);
          mesh.name = `lona-${one.model}`;
          mesh.position.set(slot.x, y, slot.z);
          group.add(mesh);
          return;
        }
        // Free to fly: the model itself, on its wheels, the tail down.
        const spec = modelOf(one.model);
        const plane = aircraftModel();
        plane.name = `parado-${one.model}`;
        // Its own paint frame and wear: the shared ones are the player's aircraft's.
        const paint = ownWear(one.stage === undefined ? 0 : defectsOf(one.stage as Conservation).wear);
        const settle = (): void => {
          plane.position.set(slot.x, y - spec.wheels.y, slot.z);
          plane.quaternion.identity();
          sitOnTail(plane, { onGround: true, speed: 0 }, 10);
          plane.updateMatrixWorld();
          ownWearFrame(paint, plane);
        };
        settle();
        void loadAircraft(plane, spec, undefined, paint).then(settle);
        group.add(plane);
      });
    },
  };
}
