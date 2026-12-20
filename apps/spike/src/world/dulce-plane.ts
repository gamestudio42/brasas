/**
 * Dona Dulce in the air (story screen 18, act 2): once she has flown again, her
 * new Seriema goes round Aero Brasa every morning (fleet.ts, dulcePlane), a wide
 * oval north of the strip that passes low along it, wings banked to the turn.
 * Only a picture: nothing hits it and it hits nothing.
 */
import * as THREE from 'three';
import { aircraftModel, animateAircraft, loadAircraft } from '../game/aircraft-model';
import { ownWear, ownWearFrame } from '../game/aircraft-wear';
import type { AircraftReading } from '../game/aircraft';
import { modelOf } from '../game/fleet';
import { terrainHeightAt } from './height';

/** The oval: its centre, its half-widths east-west and north-south (m); the south side runs along the strip (z −1400). */
export const DULCE_CIRCUIT = { x: 100, z: -1000, a: 820, b: 400 } as const;
const SPEED = 46;
const HEIGHT = 110;
const G = 9.81;

const pointAt = (t: number, out: THREE.Vector3): THREE.Vector3 =>
  out.set(DULCE_CIRCUIT.x + DULCE_CIRCUIT.a * Math.cos(t), 0, DULCE_CIRCUIT.z + DULCE_CIRCUIT.b * Math.sin(t));

export class DulcePlane {
  readonly group = new THREE.Group();
  private readonly plane = aircraftModel();
  /** Hers is new: no wear, and the scheme in her own frame. */
  private readonly paint = ownWear(0);
  private t = 0;
  private y = NaN;
  private readonly at = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly reading: AircraftReading;

  constructor() {
    this.group.name = 'dulce-no-ar';
    this.plane.name = 'seriema-da-dulce';
    void loadAircraft(this.plane, modelOf('seriema'), undefined, this.paint);
    this.group.add(this.plane);
    this.group.visible = false;
    this.reading = { speed: SPEED, bank: 0, pitch: 0, climb: 0, heading: 0, throttle: 0.75, onGround: false, rollRate: 0, pitchRate: 0, yawRate: 0, vertical: 0, height: HEIGHT, stopped: false, offField: false };
  }

  /** Up when `aloft`; a frame of the oval. */
  update(dt: number, aloft: boolean): void {
    this.group.visible = aloft;
    if (!aloft) {
      this.y = NaN;
      return;
    }
    const { a, b } = DULCE_CIRCUIT;
    const s = Math.sin(this.t);
    const c = Math.cos(this.t);
    // Arc length per radian of t, so the speed holds round the oval; t rises, which turns her right (the nose +Z turns toward −X, the pilot's right).
    const rate = Math.hypot(a * s, b * c);
    this.t = (this.t + (SPEED * dt) / rate) % (Math.PI * 2);
    pointAt(this.t, this.at);
    pointAt(this.t + 0.02, this.ahead);
    const ground = Math.max(terrainHeightAt(this.at.x, this.at.z), terrainHeightAt(this.ahead.x, this.ahead.z));
    // The height eases after the ground, so a gully does not jerk her down.
    const want = ground + HEIGHT;
    this.y = Number.isNaN(this.y) ? want : this.y + (want - this.y) * Math.min(1, dt * 0.4);
    this.at.y = this.y;
    this.ahead.y = this.y;
    this.plane.position.copy(this.at);
    this.plane.lookAt(this.ahead);
    // The bank of a level turn: tan(bank) = v² κ / g. A right turn: right wing down, a positive turn about the nose.
    const curvature = (a * b) / Math.pow(rate, 3);
    const bank = Math.atan((SPEED * SPEED * curvature) / G);
    this.plane.rotateZ(bank);
    this.reading.bank = bank;
    this.plane.updateMatrixWorld();
    ownWearFrame(this.paint, this.plane);
    animateAircraft(this.plane, this.reading, dt);
  }
}
