import * as THREE from 'three';
import { terrainHeightAt } from '../world/height';
import { STRIPS, km, onStrip } from '../world/map-mvp';
import { burdened, classifyTouch, createRoll, rollStep, LIFT_PITCH, type Damage, type Roll, type Surface } from './ground';
import { disturbance } from './vibration';
import { bankOf, createState, direction, headingOf, pitchOf, step, wrapAngle, SPRAYER_INSTRUCTOR, type Aim, type FlightState, type InstructorConfig, type Override } from './instructor';

/**
 * The player's aircraft: the instructor (`instructor.ts`) flies it toward the
 * aim, and this class turns its state into a position and an attitude the
 * scene and the HUD can read. See docs/DECISAO-voo.md.
 */

export interface AircraftReading {
  speed: number;
  /** Positive is the right wing down. */
  bank: number;
  pitch: number;
  /** sin of the flight path. */
  climb: number;
  heading: number;
  throttle: number;
  onGround: boolean;
  /** Body rates, rad/s, as the instructor flies them: roll positive right wing down, pitch positive nose up, yaw positive nose right. */
  rollRate: number;
  pitchRate: number;
  yawRate: number;
  /** Up, m/s, over the ground: what the wheels will meet. */
  vertical: number;
  /** Over the ground under it, m (to the wheels). */
  height: number;
  /** On the wheels and not moving. */
  stopped: boolean;
  /** On the wheels off a strip, after a landing or an excursion: it waits for the tow. */
  offField: boolean;
}

/** What happened to the aircraft this frame, for the game to answer (dust, a notice, the tow, the day). */
export type AircraftEvent =
  | { kind: 'touchdown'; sink: number }
  | { kind: 'bounce'; sink: number; reason: string }
  | { kind: 'offField'; sink: number; excursion: boolean }
  | { kind: 'stopped'; offField: boolean }
  | { kind: 'liftoff' }
  | { kind: 'crash'; reason: string };

/** The autopilot's circuit: an oval round the Kaminski farm's three talhões, at a working altitude. */
const KAMINSKI = km(0.62, -0.52);
export const CIRCUIT: readonly { x: number; z: number }[] = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2;
  return { x: KAMINSKI.x + Math.cos(angle) * 850, z: KAMINSKI.z + Math.sin(angle) * 600 };
});

/** The flight starts on Aero Brasa, at the hangar's end, rolling east for the take-off. */
const RUNWAY = STRIPS[0]!;
/** R puts the aircraft rolling at this speed, full power: it takes off on its own. */
const ROLL_SPEED = 38;
/** After this many bounces the aircraft settles on its wheels. */
const BOUNCES = 3;

/** How far up and down the aim goes: just what the instructor will fly, so the reticle never runs off where the nose cannot follow. */
const AIM_UP = SPRAYER_INSTRUCTOR.maxClimb;
const AIM_DOWN = SPRAYER_INSTRUCTOR.maxDive;
/** The nose with the engine stopped: about 6° down, a glide that keeps the speed (owner, 19/12). */
const DEAD_GLIDE = -0.1;

export class Aircraft {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  readonly quaternion = new THREE.Quaternion();
  readonly reading: AircraftReading = {
    speed: 0, bank: 0, pitch: 0, climb: 0, heading: 0, throttle: 0, onGround: false, rollRate: 0, pitchRate: 0, yawRate: 0, vertical: 0, height: 0, stopped: false, offField: false,
  };
  /** Where the pilot looks and points: the camera looks along it, the instructor flies to it. */
  readonly aim: Aim = { yaw: 0, pitch: 0, speed: 64 };
  /** Flies the circuit on its own (the tests' and the bench's flight). Any mouse movement takes the aircraft back. */
  autopilot = false;
  /**
   * The "manche no elástico": Brasa's own autopilot, a bungee on the stick. It
   * flies level only, at the heading and the altitude it was tied at, and
   * wanders off them a little (±2°, ±3 m over half a minute) and back.
   */
  elastic: { heading: number; altitude: number; time: number; phase: number } | null = null;
  altitude = 150;
  /** Seconds left on the "you crashed" notice. */
  notice = 0;
  /**
   * The keys on the stick, set by the caller every frame: an axis given is
   * flown directly (see instructor.ts, Override); none given, the instructor
   * flies it all. They complement the instructor and never move the aim.
   */
  readonly hand: Override = {};
  /**
   * How hard the worn airframe shakes, 0..1 (conservation.ts): a disturbance
   * the instructor flies out (vibration.ts). 0 flies exactly as before.
   */
  vibration = 0;
  /** The shaking's clock, s. */
  shakeTime = 0;
  /** The throttle lever, 0..1: on the wheels it is the power (ground.ts); in the air the instructor holds aim.speed. */
  lever = 1;
  /**
   * The ignition key (owner, 13/12): off, the engine gives nothing; on the wheels she
   * stands, idle braking. Out of the hangar she waits with it off; R and a new place
   * leave it on. The key turns only on the ground (the game's own rule).
   */
  engineOn = true;
  /** The hopper, 0..1, the airframe's age and its damage: the weight the instructor flies (ground.ts, burdened). */
  load = 0;
  heaviness = 0;
  damage: Damage[] = [];
  /** The parts on the aircraft (game/parts.ts): the hopper's size, the pull and the climb. */
  tuning = { capacity: 1, power: 1, climb: 1 };
  /** The model's envelope (game/fleet.ts): the Seriema's is the instructor's own. */
  envelope: InstructorConfig = SPRAYER_INSTRUCTOR;
  /** Where the wind blows to, m/s: it carries the aircraft with the air. */
  wind: { x: number; z: number } = { x: 0, z: 0 };
  /** What the ground is at a point: a strip, open flat ground, or something that breaks the aircraft. */
  surfaceAt: (x: number, z: number) => Surface = (x, z) => (onStrip(x, z) ? 'strip' : 'open');
  /** This frame's events, for the game to read and clear. */
  readonly events: AircraftEvent[] = [];
  /** On the wheels: the ground roll (ground.ts); null in the air. */
  rolling: Roll | null = null;
  /** R's take-off: full power and up on its own, until it flies. */
  private autoLift = false;
  private bounces = 0;
  private config: InstructorConfig = SPRAYER_INSTRUCTOR;

  private state: FlightState;
  private waypoint = 1;
  private readonly forwardVector = new THREE.Vector3();
  private readonly upVector = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly left = new THREE.Vector3();

  constructor() {
    this.state = createState(0, 0, 0, 0, 58);
    this.reset();
  }

  forward(out: THREE.Vector3 = this.forwardVector): THREE.Vector3 {
    return out.set(0, 0, 1).applyQuaternion(this.quaternion);
  }

  up(out: THREE.Vector3 = this.upVector): THREE.Vector3 {
    return out.set(0, 1, 0).applyQuaternion(this.quaternion);
  }

  /** The aim as a world direction, for the camera and the reticle. */
  aimDirection(out: THREE.Vector3): THREE.Vector3 {
    const value = direction(this.aim.yaw, this.aim.pitch);
    return out.set(value.x, value.y, value.z);
  }

  /** A crash: it is put back on the strip (the game then puts the day back, see main.ts). */
  crash(reason = ''): void {
    this.reset();
    this.notice = 1.8;
    this.events.push({ kind: 'crash', reason });
  }

  /** The envelope it flies now: the weight, the age and the damage on the instructor's. */
  get flying(): InstructorConfig {
    return this.config;
  }

  /**
   * Puts the aircraft on Aero Brasa, at the hangar's end, rolling east with the
   * aim a little up: it takes off on its own unless the pilot holds it down.
   */
  reset(): void {
    const from = RUNWAY.from;
    const to = RUNWAY.to;
    const heading = Math.atan2(to.x - from.x, to.z - from.z);
    const x = from.x + Math.sin(heading) * 25;
    const z = from.z + Math.cos(heading) * 25;
    this.rolling = createRoll(x, z, heading, ROLL_SPEED);
    this.autoLift = true;
    this.engineOn = true;
    this.bounces = 0;
    this.aim.yaw = heading;
    this.aim.pitch = 0.12;
    this.waypoint = 0;
    this.elastic = null;
    this.fromRoll();
    this.sync();
  }

  /** Parked: on its wheels at (x, z), stopped, pointing `heading`. */
  park(x: number, z: number, heading: number): void {
    this.placeAt(x, 0, z, heading, true, 0);
  }

  /**
   * Ties the stick: wings level, the heading and the altitude it has now. A
   * turn or a climb is flown out over a couple of seconds. Not on the ground
   * nor under `floor` metres over it: false then.
   */
  engageElastic(floor: number): boolean {
    const { x, y, z } = this.state.position;
    if (this.state.onGround || y - terrainHeightAt(x, z) < floor) return false;
    this.autopilot = false;
    this.elastic = { heading: headingOf(this.state), altitude: y, time: 0, phase: (Math.abs(x * 0.013 + z * 0.007) % 1) * Math.PI * 2 };
    return true;
  }

  /** The pilot takes the stick back: the aim starts again on the nose, so nothing jerks. */
  releaseElastic(): void {
    if (!this.elastic) return;
    this.elastic = null;
    this.level();
  }

  /** Puts the aircraft on the circuit at cruise, wings level, aim on the nose (the tests' and the bench's start). */
  resetAloft(): void {
    const start = CIRCUIT[0]!;
    const next = CIRCUIT[1]!;
    const heading = Math.atan2(next.x - start.x, next.z - start.z);
    this.state = createState(start.x, this.altitude, start.z, heading, 58);
    this.rolling = null;
    this.autoLift = false;
    this.aim.yaw = heading;
    this.aim.pitch = 0;
    this.waypoint = 1;
    this.sync();
  }

  /**
   * A saved game put back: the aircraft at (x, y, z) pointing `heading`,
   * wings level, at `speed` m/s; on the ground, on its wheels.
   */
  placeAt(x: number, y: number, z: number, heading: number, onGround: boolean, speed: number): void {
    this.engineOn = true;
    const ground = terrainHeightAt(x, z) + this.envelope.gearHeight;
    this.autoLift = false;
    this.bounces = 0;
    if (onGround) {
      this.rolling = createRoll(x, z, heading, Math.max(0, speed));
      this.fromRoll();
    } else {
      this.rolling = null;
      this.state = createState(x, Math.max(y, ground + 2), z, heading, Math.max(speed, 50));
    }
    this.aim.yaw = heading;
    this.aim.pitch = 0;
    this.autopilot = false;
    this.elastic = null;
    this.notice = 0;
    this.sync();
  }

  /** Z: the aim back on the nose, level: wings level, altitude held. */
  level(): void {
    this.aim.yaw = headingOf(this.state);
    this.aim.pitch = 0;
  }

  /** Turns the aim by a heading and an elevation, as the mouse does. */
  steer(yawDelta: number, pitchDelta: number): void {
    this.aim.yaw = wrapAngle(this.aim.yaw + yawDelta);
    this.aim.pitch = Math.max(-AIM_DOWN, Math.min(AIM_UP, this.aim.pitch + pitchDelta));
  }

  update(dt: number): void {
    const hand = this.hand;
    const holding = hand.roll !== undefined || hand.pitch !== undefined || hand.yaw !== undefined;
    if (holding) {
      this.autopilot = false;
      this.releaseElastic();
    }
    this.config = burdened(this.envelope, { load: this.load, heaviness: this.heaviness, damage: this.damage, tuning: this.tuning });
    this.shakeTime += dt;
    if (this.rolling) {
      this.updateRoll(dt);
      if (this.notice > 0) this.notice = Math.max(0, this.notice - dt);
      this.sync();
      return;
    }
    if (this.autopilot) this.flyCircuit();
    if (this.elastic) this.flyElastic(dt);
    // The keys never touch the aim or the camera: they take their axis off the
    // instructor while held, and when they let go it flies back to the aim.
    const shaken = this.vibration > 0 ? disturbance(this.shakeTime, this.vibration) : undefined;
    const before = this.state.position.y;
    // The engine stopped in the air (the fuel ran out, owner 19/12): no power. A pull still flares it, paid for in
    // speed; slow, the nose goes down to the glide and no pull holds it up.
    const dead = !this.engineOn;
    const sinking = dead && this.state.speed < this.config.minSpeed;
    const aim = sinking ? { ...this.aim, pitch: Math.min(this.aim.pitch, DEAD_GLIDE) } : this.aim;
    const override = holding ? (sinking ? { ...hand, pitch: undefined } : hand) : undefined;
    const result = step(this.state, aim, dt, terrainHeightAt, this.config, override, shaken, dead);
    const position = this.state.position;
    // The aircraft goes with the air: the wind carries it over the ground.
    position.x += this.wind.x * dt;
    position.z += this.wind.z * dt;
    // A cushion of air under the wing a few metres up takes some of the sink.
    const ground = terrainHeightAt(position.x, position.z) + this.config.gearHeight;
    const height = position.y - ground;
    if (height < 4 && position.y < before) position.y += (before - position.y) * 0.3 * (1 - Math.max(0, height) / 4);
    this.reading.vertical = (position.y - before) / dt;
    if (result.crashed || position.y <= ground) this.touch(ground);
    if (this.notice > 0) this.notice = Math.max(0, this.notice - dt);
    this.sync();
  }

  /** The wheels meet the ground: a good touch rolls, a hard one bounces, off the strip it waits for the tow. */
  private touch(ground: number): void {
    const state = this.state;
    const { x, z } = state.position;
    const sink = Math.max(0, -this.reading.vertical);
    const heading = headingOf(state);
    const trackX = state.forward.x * state.speed + this.wind.x;
    const trackZ = state.forward.z * state.speed + this.wind.z;
    const track = Math.atan2(trackX, trackZ);
    const surface = this.surfaceAt(x, z);
    const verdict = classifyTouch({ sink, bank: bankOf(state), speed: state.speed, minSpeed: this.config.minSpeed, crab: wrapAngle(heading - track), surface });
    if (verdict.touch === 'crash') {
      this.crash(verdict.reason);
      return;
    }
    // The slip at the touch: the ground track against the nose, sideways.
    const rx = -Math.cos(heading);
    const rz = Math.sin(heading);
    const side = trackX * rx + trackZ * rz;
    const along = Math.max(0, trackX * Math.sin(heading) + trackZ * Math.cos(heading));
    if (surface !== 'strip') {
      this.rolling = createRoll(x, z, heading, along, side, true);
      this.events.push({ kind: 'offField', sink, excursion: false });
    } else if (verdict.touch === 'hard' && this.bounces < BOUNCES && sink > 0.6) {
      // Back up in the air, a fraction of the sink turned round; the pilot goes round or it settles.
      this.bounces += 1;
      state.position.y = ground + 0.05;
      const pitch = Math.max(pitchOf(state), Math.min(0.12, (sink * 0.35) / Math.max(state.speed, 1)));
      setAttitude(state, heading, pitch);
      state.pitchRate = 0;
      state.rollRate *= 0.3;
      state.speed *= 0.96;
      state.onGround = false;
      this.events.push({ kind: 'bounce', sink, reason: verdict.reason });
      return;
    } else {
      this.rolling = createRoll(x, z, heading, along, side, false);
      this.events.push({ kind: 'touchdown', sink });
    }
    this.bounces = 0;
    this.autopilot = false;
    this.elastic = null;
    this.fromRoll();
  }

  private updateRoll(dt: number): void {
    const roll = this.rolling!;
    const event = rollStep(
      roll,
      {
        lever: !this.engineOn ? 0 : this.autoLift ? 1 : this.lever,
        aimYaw: this.aim.yaw,
        aimPitch: this.autoLift ? Math.max(this.aim.pitch, LIFT_PITCH + 0.01) : this.aim.pitch,
        rudder: this.hand.yaw,
        wind: this.wind,
        config: this.config,
        damage: this.damage,
        surfaceAt: this.surfaceAt,
      },
      dt,
    );
    if (event?.kind === 'crash') {
      this.crash(event.reason);
      return;
    }
    if (event?.kind === 'excursion') this.events.push({ kind: 'offField', sink: 0, excursion: true });
    if (event?.kind === 'stopped') this.events.push({ kind: 'stopped', offField: event.offField });
    if (event?.kind === 'liftoff') {
      // Off the wheels a little nose up: the instructor flies from here.
      const pitch = 0.06;
      const ground = terrainHeightAt(roll.x, roll.z) + this.config.gearHeight;
      this.state = createState(roll.x, ground + 0.4, roll.z, roll.heading, roll.speed);
      setAttitude(this.state, roll.heading, pitch);
      this.state.throttle = 1;
      this.rolling = null;
      this.autoLift = false;
      this.reading.vertical = roll.speed * Math.sin(pitch);
      this.events.push({ kind: 'liftoff' });
      return;
    }
    this.fromRoll();
  }

  /** The flight state put on the roll: level on its wheels. */
  private fromRoll(): void {
    const roll = this.rolling!;
    const ground = terrainHeightAt(roll.x, roll.z) + this.envelope.gearHeight;
    const state = createState(roll.x, ground, roll.z, roll.heading, roll.speed);
    state.onGround = true;
    state.throttle = roll.offField || !this.engineOn ? 0 : Math.max(0.12, this.autoLift ? 1 : this.lever);
    this.state = state;
    this.reading.vertical = 0;
  }

  private flyElastic(dt: number): void {
    const elastic = this.elastic!;
    elastic.time += dt;
    const t = elastic.time;
    const turn = Math.PI * 2;
    // Slow wander, bounded: it never goes more than about 2° and 3 m off.
    const heading = elastic.heading + ((2 * Math.PI) / 180) * (0.7 * Math.sin((t * turn) / 31 + elastic.phase) + 0.3 * Math.sin((t * turn) / 53 + 1.7));
    const altitude = elastic.altitude + 3 * (0.7 * Math.sin((t * turn) / 37 + elastic.phase * 1.3) + 0.3 * Math.sin((t * turn) / 23));
    this.aim.yaw = wrapAngle(heading);
    this.aim.pitch = Math.max(-0.05, Math.min(0.05, (altitude - this.state.position.y) * 0.012));
  }

  private flyCircuit(): void {
    const target = CIRCUIT[this.waypoint]!;
    const position = this.state.position;
    if (Math.hypot(target.x - position.x, target.z - position.z) < 420) {
      this.waypoint = (this.waypoint + 1) % CIRCUIT.length;
    }
    this.aim.yaw = Math.atan2(target.x - position.x, target.z - position.z);
    this.aim.pitch = Math.max(-0.1, Math.min(0.1, (this.altitude - position.y) * 0.004));
  }

  private sync(): void {
    const state = this.state;
    this.position.set(state.position.x, state.position.y, state.position.z);
    this.velocity.set(state.forward.x, state.forward.y, state.forward.z).multiplyScalar(state.speed);
    // The model's +X is the pilot's left.
    this.left.set(-state.right.x, -state.right.y, -state.right.z);
    this.basis.makeBasis(
      this.left,
      this.upVector.set(state.up.x, state.up.y, state.up.z),
      this.forwardVector.set(state.forward.x, state.forward.y, state.forward.z),
    );
    this.quaternion.setFromRotationMatrix(this.basis);

    this.reading.speed = state.speed;
    this.reading.bank = bankOf(state);
    this.reading.pitch = pitchOf(state);
    this.reading.climb = state.forward.y;
    this.reading.heading = headingOf(state);
    this.reading.throttle = state.throttle;
    this.reading.onGround = state.onGround;
    this.reading.rollRate = state.rollRate;
    this.reading.pitchRate = state.pitchRate;
    this.reading.yawRate = state.yawRate;
    this.reading.height = state.position.y - terrainHeightAt(state.position.x, state.position.z) - this.envelope.gearHeight;
    this.reading.stopped = this.rolling?.stopped ?? false;
    this.reading.offField = this.rolling?.offField ?? false;
    if (this.rolling) {
      // On the wheels the ground track carries the sideways scrub too.
      const r = this.rolling;
      this.velocity.set(Math.sin(r.heading) * r.speed - Math.cos(r.heading) * r.side, 0, Math.cos(r.heading) * r.speed + Math.sin(r.heading) * r.side);
    } else {
      this.velocity.x += this.wind.x;
      this.velocity.z += this.wind.z;
    }
  }
}

export type CameraMode = 'chase' | 'cockpit';

/**
 * The chase camera looks where the pilot points, not where the aircraft
 * points: the mouse turns the view at once, and the aircraft is seen banking
 * and pulling to catch up. The horizon stays level. The cockpit camera rides
 * the aircraft.
 */
export class CameraRig {
  /**
   * Free look (C held): an offset of the view around the aircraft, radians.
   * Yaw grows toward +X like the aim; pitch is up. Zero is the normal view.
   */
  readonly freeLook = { yaw: 0, pitch: 0 };
  private initialised = false;
  private readonly look = new THREE.Vector3();
  private readonly wanted = new THREE.Vector3();
  private readonly view = new THREE.Vector3();
  private readonly behind = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly orbit = new THREE.Vector3();
  private readonly head = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly headTurn = new THREE.Quaternion();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    /** The ground under a point, so an orbiting camera never goes under it. */
    private readonly groundAt?: (x: number, z: number) => number,
  ) {}

  update(aircraft: Aircraft, mode: CameraMode, dt: number): void {
    if (mode === 'cockpit') {
      const forward = aircraft.forward(this.forward);
      const up = aircraft.up(this.up);
      this.camera.position.copy(aircraft.position).addScaledVector(forward, 2.4).addScaledVector(up, 1.1);
      // Free look turns the head, relative to the aircraft's body.
      this.head.set(-this.freeLook.pitch, this.freeLook.yaw, 0);
      this.headTurn.setFromEuler(this.head).premultiply(aircraft.quaternion);
      this.orbit.set(0, 0, 1).applyQuaternion(this.headTurn);
      this.camera.up.copy(up);
      this.look.copy(this.camera.position).addScaledVector(this.orbit, 300);
      this.camera.lookAt(this.look);
      this.initialised = false;
      return;
    }

    aircraft.aimDirection(this.wanted);
    if (!this.initialised) {
      this.view.copy(this.wanted);
      this.initialised = true;
    }
    // A short ease on the view: it follows the hand closely, but a jerk of the
    // mouse does not jerk the picture.
    this.view.lerp(this.wanted, 1 - Math.exp(-14 * dt)).normalize();
    // Free look orbits that direction around the aircraft: same distance, same
    // height, the horizon still level.
    const yaw = Math.atan2(this.view.x, this.view.z) + this.freeLook.yaw;
    const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(this.view.y, -1, 1)) + this.freeLook.pitch, -1.45, 1.45);
    this.orbit.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    this.behind.copy(aircraft.position).addScaledVector(this.orbit, -34);
    this.behind.y += 7;
    if (this.groundAt) this.behind.y = Math.max(this.behind.y, this.groundAt(this.behind.x, this.behind.z) + 2);
    this.camera.position.copy(this.behind);
    this.camera.up.set(0, 1, 0);
    this.look.copy(aircraft.position).addScaledVector(this.orbit, 400);
    this.look.y += 7;
    this.camera.lookAt(this.look);
  }
}

/** Wings level, the nose `pitch` up along `heading`. */
function setAttitude(state: FlightState, heading: number, pitch: number): void {
  const forward = { x: Math.sin(heading) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(heading) * Math.cos(pitch) };
  const right = { x: -Math.cos(heading), y: 0, z: Math.sin(heading) };
  state.forward = forward;
  state.right = right;
  state.up = { x: right.y * forward.z - right.z * forward.y, y: right.z * forward.x - right.x * forward.z, z: right.x * forward.y - right.y * forward.x };
}
