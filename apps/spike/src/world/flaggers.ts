import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeightAt } from './height';
import { painted, townMaterial } from './town';

/**
 * The flaggers (bandeirinhas): Tião and Neném, the two boys of the story, one at
 * each end of the next swath with a big flag on a pole, as the crop dusters of the
 * 80s were guided before GPS. When a pass is done they run one swath over. They
 * wave as the aircraft comes, and duck when it goes over them.
 *
 * Until chapter 4 they are the guide; then the GPS light bar takes over
 * (owner, 12/12; main.ts switches). Low poly, vertex coloured, a little bigger
 * than life (the maquette's scale), so they read from the cockpit.
 *
 * The line comes from the cockpit's next swath (Cockpit.swathEnds).
 */

/** How far outside the crop's edge they stand, m. */
export const STAND_OUT = 12;
/** How fast they run to the next swath, m/s. */
export const RUN = 3.2;
/** Farther than this from where they should be, they are just there (a new order, a reload), m. */
const JUMP = 90;
/** The figures' scale over life size. */
const SCALE = 1.6;

const SKIN = 0x8a5a3a;
const HAT = 0xd8c27a;
const TROUSERS = 0x3e4a6a;
const POLE = 0x5e4026;
const FLAG = [0xf4f1e6, 0xe0662a];

interface Person {
  root: THREE.Group;
  body: THREE.Group;
  flag: THREE.Group;
  at: THREE.Vector2;
  ready: boolean;
}

function figure(shirt: number, flagColour: number): Person {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const parts = [
    // Legs, shirt, head, straw hat with a wide brim.
    painted(new THREE.BoxGeometry(0.34, 0.8, 0.22).translate(0, 0.4, 0), TROUSERS),
    painted(new THREE.BoxGeometry(0.44, 0.6, 0.26).translate(0, 1.1, 0), shirt),
    painted(new THREE.BoxGeometry(0.24, 0.26, 0.24).translate(0, 1.54, 0), SKIN),
    painted(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 8).translate(0, 1.68, 0), HAT),
    painted(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 8).translate(0, 1.76, 0), HAT),
    // The other arm, down.
    painted(new THREE.BoxGeometry(0.1, 0.55, 0.1).translate(-0.27, 1.05, 0), shirt),
  ];
  const bodyMesh = new THREE.Mesh(mergeGeometries(parts)!, townMaterial(true));
  body.add(bodyMesh);
  // The raised arm, the pole and the flag turn together at the shoulder.
  const flag = new THREE.Group();
  flag.position.set(0.27, 1.35, 0);
  const flagParts = [
    painted(new THREE.BoxGeometry(0.1, 0.5, 0.1).translate(0, 0.2, 0), shirt),
    // Pole and flag half as big again as the boy (owner via the coordinator, 13/12: small at 57 m).
    painted(new THREE.BoxGeometry(0.13, 3.9, 0.13).translate(0, 1.75, 0), POLE),
    painted(new THREE.BoxGeometry(0.05, 1.12, 1.58).translate(0, 3.1, 0.82), flagColour),
  ];
  flag.add(new THREE.Mesh(mergeGeometries(flagParts)!, townMaterial(true)));
  body.add(flag);
  root.add(body);
  root.scale.setScalar(SCALE);
  root.visible = false;
  return { root, body, flag, at: new THREE.Vector2(), ready: false };
}

export class Flaggers {
  readonly group = new THREE.Group();
  /** Tião at one end, Neném at the other. */
  private readonly people: Person[] = [figure(0xb0302a, FLAG[0]!), figure(0xe0b030, FLAG[1]!)];
  private time = 0;

  constructor() {
    this.group.name = 'bandeirinhas';
    for (const person of this.people) this.group.add(person.root);
  }

  /** Where they stand now (for the tests and the console). */
  get spots(): { x: number; z: number; visible: boolean }[] {
    return this.people.map((p) => ({ x: Math.round(p.at.x), z: Math.round(p.at.y), visible: p.root.visible }));
  }

  /**
   * A frame: `ends` the next swath's two ends (null: no work, they go away),
   * `on` whether they are out at all, `plane` where the aircraft is.
   */
  update(dt: number, ends: readonly [{ x: number; z: number }, { x: number; z: number }] | null, on: boolean, plane: THREE.Vector3): void {
    this.time += dt;
    this.people.forEach((person, index) => {
      if (!on || !ends) {
        person.root.visible = false;
        person.ready = false;
        return;
      }
      const end = ends[index]!;
      const other = ends[1 - index]!;
      const dx = end.x - other.x;
      const dz = end.z - other.z;
      const length = Math.hypot(dx, dz) || 1;
      const ox = dx / length;
      const oz = dz / length;
      const goalX = end.x + ox * STAND_OUT;
      const goalZ = end.z + oz * STAND_OUT;
      const away = Math.hypot(goalX - person.at.x, goalZ - person.at.y);
      let running = false;
      if (!person.ready || away > JUMP) {
        person.at.set(goalX, goalZ);
        person.ready = true;
      } else if (away > 0.3) {
        const step = Math.min(away, RUN * dt);
        person.at.x += ((goalX - person.at.x) / away) * step;
        person.at.y += ((goalZ - person.at.y) / away) * step;
        running = true;
      }
      const ground = terrainHeightAt(person.at.x, person.at.y);
      person.root.visible = true;
      person.root.position.set(person.at.x, ground, person.at.y);
      // Facing the crop; running, facing the way they go.
      person.root.rotation.y = running ? Math.atan2(goalX - person.at.x, goalZ - person.at.y) : Math.atan2(-ox, -oz);
      // The aircraft: coming, they wave; right over them, they duck.
      const near = Math.hypot(plane.x - person.at.x, plane.z - person.at.y);
      const low = plane.y - ground < 18;
      const duck = near < 28 && low;
      const wave = !running && !duck && near < 700;
      const phase = this.time * 5 + index * 1.7;
      person.flag.rotation.x = 0;
      person.flag.rotation.z = duck ? 1.2 : wave ? 0.45 * Math.sin(phase) : running ? 0.9 : 0.15;
      person.body.scale.y = duck ? 0.62 : 1;
      person.body.position.y = running ? Math.abs(Math.sin(this.time * 11 + index)) * 0.12 : 0;
    });
  }
}
