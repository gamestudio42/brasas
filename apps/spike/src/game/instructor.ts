/**
 * The flight instructor (docs/DECISAO-voo.md): the player points, the aircraft flies.
 *
 * The mouse moves an aim, a direction in the world that the camera looks
 * along. The instructor works the three axes the way a pilot would to bring
 * the nose onto it:
 *
 * - far from the aim, it rolls the aim into the lift plane and pulls (bank and
 *   pull: the turn comes from the wing, not from a yaw);
 * - near the aim, it blends back to wings level and finishes with a touch of
 *   rudder, so the last degrees are smooth and the aircraft settles flat;
 * - every rate has inertia: the commands ease in and out, nothing switches.
 *
 * Speed is energy: climbing costs it, diving buys it back, pulling hard
 * bleeds it, and the throttle chases the target. The protections are
 * instructor limits on the aim, not on the hand: a nose that lowers when
 * slow and a bank that never goes past 60°. The ground is the pilot's to
 * watch: touching it is a crash.
 *
 * The keys are a hand on the stick on top of that (an `Override`): while a
 * key holds an axis, that axis is flown directly and the instructor leaves it
 * alone; the others it keeps flying to the aim, and the aim itself is the
 * mouse's. Let go, and the instructor flies back to it. The g limit still
 * holds; the roll has no limit (a barrel roll), and from any bank, inverted
 * included, the instructor rolls back the short way.
 *
 * Pure: no Three.js, no DOM, no clock. The ground comes in as a function, so
 * the tests can run it.
 */

export const GRAVITY = 9.81;

export interface InstructorConfig {
  /** Fastest roll, rad/s. */
  readonly maxRollRate: number;
  /** Fastest pull, rad/s, before the g limit. */
  readonly maxPitchRate: number;
  /** Fastest push, rad/s. */
  readonly maxPushRate: number;
  /** Rudder authority, rad/s: only for the last few degrees. */
  readonly maxYawRate: number;
  /** The g the instructor will pull to, at most. */
  readonly maxG: number;
  /** How quickly a rate reaches its command, 1/s: the inertia. */
  readonly response: number;
  /** Inside this heading error, radians, the rudder helps finish the turn. */
  readonly aggressiveAngle: number;
  /** Turn rate asked per radian of heading error, 1/s: how briskly the nose closes on the aim. */
  readonly headingGain: number;
  /** The steepest bank, radians. */
  readonly maxBank: number;
  /** The steepest climb and dive the nose is taken to, radians. */
  readonly maxClimb: number;
  readonly maxDive: number;
  /** Lowest speed the wing is allowed to reach, m/s: near it the nose goes down. */
  readonly minSpeed: number;
  /** Top speed in level flight at full throttle, m/s. */
  readonly maxSpeed: number;
  /** Thrust at full throttle, as an acceleration, m/s². */
  readonly thrust: number;
  /** Speed lost to a hard pull, m/s² per (g² − 1). */
  readonly turnDrag: number;
  readonly gearHeight: number;
  /** Rudder authority on the keys, rad/s: enough for a flat turn the pilot can see. */
  readonly manualYawRate: number;
  /** How much the rudder rolls the aircraft with it (the dihedral), as a roll command. */
  readonly rudderRoll: number;
}

export const SPRAYER_INSTRUCTOR: InstructorConfig = {
  maxRollRate: 1.7,
  maxPitchRate: 0.6,
  maxPushRate: 0.45,
  maxYawRate: 0.12,
  maxG: 3.5,
  response: 5,
  aggressiveAngle: 0.09, // 5 degrees
  headingGain: 0.6,
  maxBank: 1.05, // 60 degrees: an ag pilot turns steep at the end of a pass
  maxClimb: 0.55, // 31 degrees
  maxDive: 0.5, // 29 degrees
  minSpeed: 42,
  maxSpeed: 82,
  thrust: 4.5, // an arcade engine: the climb lasts, the top speed does not change
  turnDrag: 0.25,
  gearHeight: 1.4,
  manualYawRate: 0.22,
  rudderRoll: 0.18,
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Aim {
  /** World heading the pilot points at, radians: 0 is +Z, and it grows toward +X, the pilot's left. */
  yaw: number;
  /** Above the horizon, radians. */
  pitch: number;
  /** Speed the throttle holds, m/s. */
  speed: number;
}

export interface FlightState {
  position: Vec3;
  /** The body axes in the world, kept orthonormal. With +Y up and +Z forward, right is -X. */
  forward: Vec3;
  up: Vec3;
  right: Vec3;
  speed: number;
  /** Body rates, rad/s: roll positive right wing down, pitch positive nose up, yaw positive nose right. */
  rollRate: number;
  pitchRate: number;
  yawRate: number;
  throttle: number;
  onGround: boolean;
}

export type GroundAt = (x: number, z: number) => number;

/**
 * The angle brought into [-π, π]. A modulo, not a loop: an infinite or NaN
 * angle (a bad wind, a broken save) once spun the loop forever and froze the
 * page. Such an angle comes back as 0.
 */
export function wrapAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  if (angle >= -Math.PI && angle <= Math.PI) return angle;
  const turn = Math.PI * 2;
  return ((((angle + Math.PI) % turn) + turn) % turn) - Math.PI;
}

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));
const approach = (current: number, target: number, rate: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-rate * dt));
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
function normalize(a: Vec3): Vec3 {
  const size = Math.sqrt(dot(a, a)) || 1;
  a.x /= size;
  a.y /= size;
  a.z /= size;
  return a;
}
const cross = (a: Vec3, b: Vec3): Vec3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
function addScaled(a: Vec3, b: Vec3, scale: number): void {
  a.x += b.x * scale;
  a.y += b.y * scale;
  a.z += b.z * scale;
}

/** A world direction from a heading and an elevation. */
export function direction(yaw: number, pitch: number): Vec3 {
  const flat = Math.cos(pitch);
  return { x: Math.sin(yaw) * flat, y: Math.sin(pitch), z: Math.cos(yaw) * flat };
}

export function createState(x: number, y: number, z: number, heading: number, speed: number): FlightState {
  return {
    position: { x, y, z },
    forward: direction(heading, 0),
    up: { x: 0, y: 1, z: 0 },
    right: { x: -Math.cos(heading), y: 0, z: Math.sin(heading) },
    speed,
    rollRate: 0,
    pitchRate: 0,
    yawRate: 0,
    throttle: 0.6,
    onGround: false,
  };
}

/** Heading of the nose, radians, in the same sense as Aim.yaw. */
export const headingOf = (state: FlightState): number => Math.atan2(state.forward.x, state.forward.z);
/** Positive is the right wing down. */
export const bankOf = (state: FlightState): number => Math.atan2(-state.right.y, state.up.y);
export const pitchOf = (state: FlightState): number => Math.asin(clamp(state.forward.y, -1, 1));

/**
 * Where the instructor will actually take the nose: the pilot's aim, inside
 * the envelope. The camera may look anywhere; the aircraft flies this.
 */
export function flownAim(state: FlightState, aim: Aim, config: InstructorConfig = SPRAYER_INSTRUCTOR): Vec3 {
  let pitch = clamp(aim.pitch, -config.maxDive, config.maxClimb);
  // Slow: the climb the wing allows shrinks smoothly with the speed, to none at
  // the minimum, so a long climb flattens out instead of hitting a wall. Never a stall.
  const spare = clamp((state.speed - config.minSpeed) / 16, 0, 1);
  pitch = Math.min(pitch, config.maxClimb * spare * spare * (3 - 2 * spare) - (spare === 0 ? 0.05 : 0));
  return direction(aim.yaw, pitch);
}

/**
 * A hand on the stick: each axis given is flown directly, -1..1, and the
 * instructor stays off it. Roll +1 is the right wing down at the fastest roll,
 * pitch +1 is the nose up at the g limit (−1 the fastest push), yaw +1 is the
 * nose right on the rudder. Axes left out stay the instructor's.
 */
export interface Override {
  roll?: number;
  pitch?: number;
  yaw?: number;
}

/** What happened in a step, for the caller to act on. */
export interface StepResult {
  crashed: boolean;
}

/**
 * One step of the instructor. Mutates `state`. Touching the ground is a
 * crash; the caller resets.
 *
 * `disturbance` (rad/s, vibration.ts) turns the body on top of the rates the
 * instructor flies, without becoming part of them: it is the airframe being
 * shaken, and the instructor sees it only as an attitude it must fly back
 * from. Without it the step is exactly what it was.
 */
export function step(
  state: FlightState,
  aim: Aim,
  dt: number,
  groundAt: GroundAt,
  config: InstructorConfig = SPRAYER_INSTRUCTOR,
  override?: Override,
  disturbance?: { roll: number; pitch: number },
  /** The engine stopped (the fuel ran out): no thrust at all. */
  dead = false,
): StepResult {
  const target = flownAim(state, aim, config);
  const { forward, up, right } = state;
  const speed = Math.max(state.speed, 1);
  const bank = bankOf(state);
  const pathPitch = pitchOf(state);

  // Heading: the error asks for a turn rate, and the turn rate for a bank (a
  // coordinated turn, g·tan(bank)/v). Far off, that saturates at the bank
  // limit; close in, it fades to wings level, so the last degrees are smooth.
  const headingError = wrapAngle(Math.atan2(target.x, target.z) - headingOf(state));
  const turnWanted = -headingError * config.headingGain;
  const bankWanted = clamp(Math.atan((turnWanted * speed) / GRAVITY), -config.maxBank, config.maxBank);
  // bankOf is the full -π..π, so past 90° (inverted) the error still points the
  // short way back; at exactly 180° it keeps rolling the way it already was.
  let bankError = wrapAngle(bankWanted - bank);
  if (Math.abs(bankError) > Math.PI - 0.15 && Math.abs(state.rollRate) > 0.05) bankError = Math.sign(state.rollRate) * Math.abs(bankError);
  let rollCommand = clamp(bankError * 2.2, -1, 1);
  if (bank > config.maxBank) rollCommand = Math.min(rollCommand, -0.3);
  if (bank < -config.maxBank) rollCommand = Math.max(rollCommand, 0.3);

  // Pitch: gravity takes the nose down at g·cos(path)/v, so holding a line
  // takes a pull, and more of one in a bank (1/cos(bank)). On top of that, the
  // pull toward the aim's elevation, inside the g limit.
  const gravityRate = (GRAVITY * Math.cos(pathPitch)) / speed;
  const hold = gravityRate / Math.max(Math.cos(bank), 0.35);
  const pitchError = Math.asin(clamp(target.y, -1, 1)) - pathPitch;
  const pullLimit = Math.min(config.maxPitchRate, (GRAVITY * config.maxG) / speed);
  // Steeply banked or inverted, a pull would drag the nose down toward the
  // ground: the instructor eases it off past 60° and lets go of it past 90°,
  // and pulls again as the wings come back.
  const upright = clamp((Math.cos(bank) - 0.0) / 0.5, 0, 1);
  const pitchWanted = clamp(hold + (pitchError * 2.2) / Math.max(Math.cos(bank), 0.5), -config.maxPushRate, pullLimit) * upright;
  // Rudder: a touch toward the aim for the last degrees, gone in a real turn.
  let yawWanted = clamp(-headingError * 2, -1, 1) * config.maxYawRate * clamp(1 - Math.abs(headingError) / config.aggressiveAngle, 0, 1);

  // The hand on the keys takes the axes it holds. The g limit stays; the bank
  // limit opens to the hand's.
  let pitchCommand = pitchWanted;
  if (override) {
    if (override.roll !== undefined) {
      // No limit: held, it rolls right round.
      rollCommand = clamp(override.roll, -1, 1);
    }
    if (override.pitch !== undefined) {
      const hand = clamp(override.pitch, -1, 1);
      pitchCommand = clamp(hold + hand * pullLimit, -config.maxPushRate, pullLimit);
    }
    if (override.yaw !== undefined) {
      const hand = clamp(override.yaw, -1, 1);
      yawWanted = hand * config.manualYawRate;
      // The dihedral: the rudder rolls the aircraft a little the same way, unless the hand holds the roll.
      if (override.roll === undefined) rollCommand = clamp(rollCommand + hand * config.rudderRoll, -1, 1);
    }
  }

  // Inertia: every rate eases toward its command.
  state.rollRate = approach(state.rollRate, rollCommand * config.maxRollRate, config.response, dt);
  state.pitchRate = approach(state.pitchRate, pitchCommand, config.response, dt);
  state.yawRate = approach(state.yawRate, yawWanted, config.response, dt);

  // Rotate the body axes by the rates...
  const p = (disturbance ? state.rollRate + disturbance.roll : state.rollRate) * dt;
  const q = (disturbance ? state.pitchRate + disturbance.pitch : state.pitchRate) * dt;
  const r = state.yawRate * dt;
  const newForward = { ...forward };
  addScaled(newForward, up, q);
  addScaled(newForward, right, r);
  const newUp = { ...up };
  addScaled(newUp, forward, -q);
  addScaled(newUp, right, p);
  // ...and let gravity bend the path down, about the axis across it.
  const across = cross(forward, { x: 0, y: -1, z: 0 });
  const acrossSize = Math.sqrt(dot(across, across));
  if (acrossSize > 1e-3) {
    const angle = gravityRate * dt;
    const k = { x: across.x / acrossSize, y: across.y / acrossSize, z: across.z / acrossSize };
    addScaled(newForward, cross(k, forward), angle);
    addScaled(newUp, cross(k, up), angle);
  }
  normalize(newForward);
  const newRight = normalize(cross(newForward, newUp));
  const fixedUp = normalize(cross(newRight, newForward));
  Object.assign(forward, newForward);
  Object.assign(right, newRight);
  Object.assign(up, fixedUp);

  // Energy: thrust against drag, gravity along the path, and the pull's cost.
  // The load: one g holds the line; the pull past that is what the turn costs.
  const load = Math.max(1, (state.pitchRate * speed) / GRAVITY);
  const drag = config.thrust * (state.speed / config.maxSpeed) ** 2 + config.turnDrag * (load * load - 1);
  const climb = forward.y;
  const thrustHold = (drag + GRAVITY * climb) / config.thrust;
  state.throttle = dead ? 0 : clamp(thrustHold + (aim.speed - state.speed) * 0.12, 0, 1);
  state.speed = Math.max(config.minSpeed - (dead ? 16 : 8), state.speed + (state.throttle * config.thrust - drag - GRAVITY * climb) * dt);

  // Move along the nose: the arcade simplification, no slip and no angle of attack.
  addScaled(state.position, forward, state.speed * dt);
  // The ground: any touch is a crash. There is no floor and no pull-up for the pilot.
  const groundY = groundAt(state.position.x, state.position.z) + config.gearHeight;
  state.onGround = state.position.y <= groundY;
  return { crashed: state.onGround };
}
