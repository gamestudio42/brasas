import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AircraftReading } from './aircraft';
import { SPRAYER_INSTRUCTOR } from './instructor';
import { wearObject, type OwnWear } from './aircraft-wear';
import { BASE_URL } from '../env';

/**
 * The player's aircraft as the scene sees it. The group shows the box
 * placeholder at once and swaps to `aircraft-ag.glb` when it has loaded; if
 * the load fails, the placeholder stays.
 *
 * The GLB is in metres, nose +Z, up +Y, and the model's +X is the pilot's
 * left. The moving parts are separate nodes with the origin on the hinge:
 * `propeller` (spins about Z), `elevator` and the two ailerons (hinge along
 * the span; the ailerons follow the 7 degree dihedral) and `rudder` (hinge
 * along Y). Every surface extends toward -Z from its hinge.
 *
 * Both the model and the placeholder take the airframe's wear (aircraft-wear.ts).
 */
export function aircraftModel(base = `${BASE_URL}models/`, look: AircraftLook = SERIEMA_LOOK): THREE.Group {
  const group = new THREE.Group();
  const placeholder = placeholderAircraft();
  wearObject(placeholder);
  group.add(placeholder);
  void loadAircraft(group, look, base);
  return group;
}

/** What the scene needs of a model (game/fleet.ts, ModelSpec): its file, its paint, its wheels. */
export interface AircraftLook {
  file: string;
  scheme: boolean;
  wheels: { y: number; z: number; tailDown: number };
}

/** The Seriema 260's: aircraft-ag.glb, painted by the wear shader. */
export const SERIEMA_LOOK: AircraftLook = { file: 'aircraft-ag.glb', scheme: true, wheels: { y: -1.446, z: 0.97, tailDown: Math.atan2(1.016, 5.74) } };

const WHEELS = new WeakMap<THREE.Object3D, AircraftLook['wheels']>();

/**
 * Loads a model's GLB into `group`, in place of what is there (the placeholder,
 * or another model): the fleet's aircraft of the day (game/fleet.ts). The old
 * one stays until the new one has loaded; if it fails, it stays.
 */
export function loadAircraft(group: THREE.Group, look: AircraftLook, base = `${BASE_URL}models/`, own?: OwnWear): Promise<void> {
  return new GLTFLoader()
    .loadAsync(`${base}${look.file}`)
    .then((gltf) => {
      const model = gltf.scene;
      const part = (name: string): THREE.Object3D | undefined => model.getObjectByName(name);
      const propeller = part('propeller');
      const elevator = part('elevator');
      const rudder = part('rudder');
      const ailerons = [part('aileron-left'), part('aileron-right')].filter((node): node is THREE.Object3D => node !== undefined);
      if (!propeller || !elevator || !rudder || ailerons.length !== 2) {
        console.warn('aircraft-ag.glb: a moving part is missing; the surfaces will not move');
      }
      // Sort the ailerons by side, not by name: the one on -X is the pilot's right.
      const right = ailerons.find((node) => node.position.x < 0);
      const left = ailerons.find((node) => node.position.x > 0);
      const surface = (node: THREE.Object3D | undefined, axis: THREE.Vector3): Surface | undefined =>
        node ? { node, axis: axis.normalize(), rest: node.quaternion.clone(), angle: 0, edge: trailingEdge(node) } : undefined;
      // Hinge axes read from the geometry, each turned to a positive X (or Y)
      // component, so a positive angle lifts the trailing edge (or swings it to
      // the pilot's right, for the rudder). A remodel that changes the
      // dihedral or the sweep needs no new numbers here.
      const parts: Parts = {
        propeller: propeller ? { node: propeller, rest: propeller.quaternion.clone(), angle: 0 } : undefined,
        aileronRight: right ? surface(right, hingeAxis(right, 'x')) : undefined,
        aileronLeft: left ? surface(left, hingeAxis(left, 'x')) : undefined,
        elevator: elevator ? surface(elevator, hingeAxis(elevator, 'x')) : undefined,
        rudder: rudder ? surface(rudder, hingeAxis(rudder, 'y')) : undefined,
      };
      PARTS.set(group, parts);
      WHEELS.set(group, look.wheels);
      wearObject(model, look.scheme, own);
      group.clear();
      group.add(model);
    })
    .catch((error: unknown) => {
      console.warn(`${look.file} did not load; flying what was there`, error);
    });
}

interface Surface {
  readonly node: THREE.Object3D;
  readonly axis: THREE.Vector3;
  readonly rest: THREE.Quaternion;
  angle: number;
  /** The trailing-edge point farthest from the hinge, in the node's own frame: what the probe watches. */
  readonly edge: THREE.Vector3;
}

/**
 * The hinge line of a surface: its foremost vertices (the surface extends aft
 * of the hinge), from the end nearest the origin along `along` to the far end.
 * Turned so that component is positive.
 */
function hingeAxis(node: THREE.Object3D, along: 'x' | 'y'): THREE.Vector3 {
  const points: THREE.Vector3[] = [];
  node.traverse((child) => {
    const position = (child as THREE.Mesh).geometry?.getAttribute('position');
    if (!position) return;
    for (let index = 0; index < position.count; index += 1) points.push(new THREE.Vector3().fromBufferAttribute(position, index));
  });
  const fallback = along === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  if (points.length === 0) return fallback;
  const front = Math.max(...points.map((point) => point.z));
  const hinge = points.filter((point) => point.z > front - 0.05);
  const low = Math.min(...hinge.map((point) => point[along]));
  const high = Math.max(...hinge.map((point) => point[along]));
  const mean = (end: number): THREE.Vector3 => {
    const near = hinge.filter((point) => Math.abs(point[along] - end) < 1e-3);
    return near.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(near.length);
  };
  const axis = mean(high).sub(mean(low));
  return axis.lengthSq() > 1e-6 ? axis.normalize() : fallback;
}

/** The vertex farthest aft of the hinge (most negative Z), outboard first. */
function trailingEdge(node: THREE.Object3D): THREE.Vector3 {
  const best = new THREE.Vector3(0, 0, 0);
  const point = new THREE.Vector3();
  node.traverse((child) => {
    const position = (child as THREE.Mesh).geometry?.getAttribute('position');
    if (!position) return;
    for (let index = 0; index < position.count; index += 1) {
      point.fromBufferAttribute(position, index);
      if (point.z < best.z - 1e-4 || (Math.abs(point.z - best.z) <= 1e-4 && point.lengthSq() > best.lengthSq())) best.copy(point);
    }
  });
  return best;
}

interface Parts {
  readonly propeller: { readonly node: THREE.Object3D; readonly rest: THREE.Quaternion; angle: number } | undefined;
  readonly aileronRight: Surface | undefined;
  readonly aileronLeft: Surface | undefined;
  readonly elevator: Surface | undefined;
  readonly rudder: Surface | undefined;
}

const PARTS = new WeakMap<THREE.Object3D, Parts>();
/** The largest deflection of a control surface, radians (20 degrees). */
const MAX_DEFLECTION = 0.35;
/** How quickly a surface reaches its deflection, 1/s. */
const SURFACE_RESPONSE = 14;
const turn = new THREE.Quaternion();
const Z_AXIS = new THREE.Vector3(0, 0, 1);
/** The propeller's visual rate, rad/s: idle, and what full throttle adds. */
const PROPELLER_IDLE = 25;
const PROPELLER_RANGE = 15;

function deflect(surface: Surface | undefined, wanted: number, dt: number): void {
  if (!surface) return;
  const target = Math.max(-MAX_DEFLECTION, Math.min(MAX_DEFLECTION, wanted));
  surface.angle += (target - surface.angle) * (1 - Math.exp(-SURFACE_RESPONSE * dt));
  // Settled at neutral means exactly the model's own pose.
  if (target === 0 && Math.abs(surface.angle) < 1e-4) surface.angle = 0;
  surface.node.quaternion.copy(surface.rest).multiply(turn.setFromAxisAngle(surface.axis, surface.angle));
}

/**
 * The tail on its wheel (owner, 13/12: on the ground the tail wheel did not touch).
 * The Seriema is a tail-dragger: stopped and rolling slowly she sits on the main
 * wheels and the tail wheel, the nose 10 degrees up (read from aircraft-ag.glb:
 * main wheels at z 0.97, y -1.446; tail wheel at z -4.77, y -0.43; the tail 0.75 m longer, 18/12). The physics
 * keeps her level; this is the look alone. With speed on the roll the tail comes
 * up (15 to 30 m/s, well before the 42 of the lift-off), and in the air it is gone.
 * Turned about the main wheels' contact, so they stay on the ground.
 */
const propellerSpin = new WeakMap<THREE.Object3D, number>();
export const TAIL_DOWN = Math.atan2(1.016, 5.74);
export const MAIN_WHEELS = new THREE.Vector3(0, -1.446, 0.97);
const tailState = new WeakMap<THREE.Object3D, number>();
const pivot = new THREE.Vector3();
const wheelsAt = new THREE.Vector3();
export function sitOnTail(model: THREE.Object3D, reading: { onGround: boolean; speed: number }, dt: number): void {
  const t = Math.min(1, Math.max(0, (reading.speed - 15) / 15));
  const want = reading.onGround ? 1 - t * t * (3 - 2 * t) : 0;
  const before = tailState.get(model) ?? want;
  const now = before + (want - before) * (1 - Math.exp(-dt * 6));
  tailState.set(model, now);
  if (now < 0.001) return;
  const wheels = WHEELS.get(model);
  const main = wheels ? wheelsAt.set(0, wheels.y, wheels.z) : MAIN_WHEELS;
  model.position.add(pivot.copy(main).applyQuaternion(model.quaternion));
  model.rotateX(-(wheels?.tailDown ?? TAIL_DOWN) * now);
  model.position.sub(pivot.copy(main).applyQuaternion(model.quaternion));
}

/**
 * Moves the propeller and the control surfaces with the flight, once a frame.
 * Rolling right lifts the right aileron and drops the left; pulling lifts the
 * elevator's trailing edge; a yaw to the right swings the rudder right. A
 * surface at its full rate of the instructor is at full deflection.
 */
export function animateAircraft(model: THREE.Object3D, reading: AircraftReading, dt: number, engineOn = true): void {
  const parts = PARTS.get(model);
  if (!parts) return;
  const config = SPRAYER_INSTRUCTOR;
  const roll = (reading.rollRate / config.maxRollRate) * MAX_DEFLECTION;
  deflect(parts.aileronRight, roll, dt);
  deflect(parts.aileronLeft, -roll, dt);
  deflect(parts.elevator, (reading.pitchRate / config.maxPitchRate) * MAX_DEFLECTION, dt);
  deflect(parts.rudder, (reading.yawRate / config.maxYawRate) * MAX_DEFLECTION, dt);
  const propeller = parts.propeller;
  if (propeller) {
    // Always turning, faster with the throttle, and clockwise seen from the
    // cockpit (a positive turn about +Z moves the top blade toward -X, the
    // pilot's right). The visual rate stays at 25-40 rad/s, under 40 degrees a
    // frame at 60 Hz: a real 2,000 rpm would strobe the two blades.
    // The key off: the propeller runs down and stops (and spins up again when it is on).
    const want = engineOn ? PROPELLER_IDLE + PROPELLER_RANGE * reading.throttle : 0;
    const spin = propellerSpin.get(model) ?? want;
    const now = spin + (want - spin) * Math.min(1, dt * (engineOn ? 1.5 : 0.8));
    propellerSpin.set(model, now);
    propeller.angle = (propeller.angle + now * dt) % (Math.PI * 2);
    propeller.node.quaternion.copy(propeller.rest).multiply(turn.setFromAxisAngle(Z_AXIS, propeller.angle));
  }
}

export interface SurfaceProbe {
  /** Deflection, radians: positive lifts a trailing edge, or swings the rudder to the pilot's right. */
  angle: number;
  /** The trailing-edge point, in the aircraft's frame (nose +Z, up +Y, the pilot's right -X). */
  edge: { x: number; y: number; z: number };
  node: string;
}

/**
 * Test hook: where each surface's trailing edge is now, in the aircraft's
 * frame, and the propeller's angle. Null until the GLB has loaded.
 */
export function probeAircraft(model: THREE.Object3D):
  | { aileronRight: SurfaceProbe; aileronLeft: SurfaceProbe; elevator: SurfaceProbe; rudder: SurfaceProbe; propeller: number }
  | null {
  const parts = PARTS.get(model);
  if (!parts?.aileronRight || !parts.aileronLeft || !parts.elevator || !parts.rudder || !parts.propeller) return null;
  model.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const read = (surface: Surface): SurfaceProbe => {
    const point = surface.edge.clone().applyMatrix4(surface.node.matrixWorld).applyMatrix4(inverse);
    return { angle: surface.angle, edge: { x: point.x, y: point.y, z: point.z }, node: surface.node.name };
  };
  return {
    aileronRight: read(parts.aileronRight),
    aileronLeft: read(parts.aileronLeft),
    elevator: read(parts.elevator),
    rudder: read(parts.rudder),
    propeller: parts.propeller.angle,
  };
}


/**
 * A placeholder agricultural aircraft, in the category of the Carcará
 * Seriema 260: single engine, high wing, hopper in front of the cockpit, spray boom under
 * the belly. Built from boxes on purpose — it is a reference object to judge
 * scale and the chase camera, not an aircraft model. It stays as the fallback
 * when the GLB does not load.
 */
export function placeholderAircraft(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: 0xe9e4d6 });
  const accent = new THREE.MeshLambertMaterial({ color: 0x2f6b4f });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2b3033 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x8fb6c9 });
  const prop = new THREE.MeshLambertMaterial({ color: 0x1d2124, transparent: true, opacity: 0.45 });

  const box = (
    material: THREE.Material,
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    rotate: [number, number, number] = [0, 0, 0],
  ): void => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotate[0], rotate[1], rotate[2]);
    group.add(mesh);
  };

  // Fuselage and nose (forward is +Z).
  box(body, 1.15, 1.15, 7.2, 0, 0, 0);
  box(body, 0.92, 0.92, 1.5, 0, 0.02, 3.9);
  box(dark, 0.7, 0.7, 0.35, 0, 0.02, 4.75);

  // The high wing, with its struts and its accent stripes.
  box(body, 12.6, 0.17, 1.7, 0, 1.36, 0.35);
  box(accent, 12.7, 0.05, 0.34, 0, 1.47, 0.9);
  box(accent, 12.7, 0.05, 0.34, 0, 1.47, -0.2);
  for (const side of [-1, 1]) {
    box(dark, 0.09, 1.28, 0.09, side * 2.5, 0.72, 0.35, [0, 0, side * 0.16]);
  }

  // Tailplane and fin.
  box(body, 4.3, 0.13, 0.95, 0, 0.16, -3.25);
  box(body, 0.14, 1.5, 1.1, 0, 0.9, -3.25);
  box(accent, 0.16, 0.5, 1.05, 0, 1.3, -3.35);

  // Canopy, hopper and the spray boom.
  box(glass, 0.9, 0.72, 1.8, 0, 0.86, 0.5);
  box(accent, 0.98, 0.8, 1.9, 0, -0.58, -0.4);
  box(dark, 10.2, 0.09, 0.09, 0, -1.02, -1.5);
  for (let index = -6; index <= 6; index += 1) {
    box(dark, 0.07, 0.2, 0.07, index * 0.78, -1.12, -1.5);
  }

  // The propeller disc.
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.04, 16), prop);
  disc.position.set(0, 0.02, 4.95);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  return group;
}
