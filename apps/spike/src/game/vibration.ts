/**
 * The worn airframe's shaking: a buzz (a few hertz on top of each other, more
 * with the throttle up) and a jolt now and then, every 3 to 8 seconds. All of
 * it scaled by the stage's `vibration` (conservation.ts): 1 at stage 0, 0 at
 * stage 3, where nothing here is called.
 *
 * Two readings of the same shaking:
 *
 * - `disturbance`: what it does to the flight, extra roll and pitch rates the
 *   instructor then has to fly out (instructor.ts, `step`). Small and with no
 *   lasting bias, so a level pass at 5 m stays a level pass (the tests fly it).
 * - `shake`: what it looks like, for the camera, the model and the stick on
 *   the panel. It does not touch the flight.
 *
 * Pure: a function of the time and the intensity, no clock and no random.
 */

export interface Disturbance {
  /** rad/s, right wing down. */
  roll: number;
  /** rad/s, nose up. */
  pitch: number;
}

export interface Shake {
  /** Metres, in the aircraft's frame: across (the model's +X), up, along. */
  x: number;
  y: number;
  z: number;
  /** Radians: a twitch of the model about its long axis, and of the view. */
  roll: number;
  pitch: number;
  /** The stick on the panel, as a share of its throw (−1..1). */
  stickX: number;
  stickY: number;
}

/** The jolts: one in every slot of this many seconds, at a place in it of up to JOLT_SPREAD. */
const JOLT_SLOT = 5.5;
const JOLT_SPREAD = 2.5;
const JOLT_LENGTH = 0.28;

const TAU = Math.PI * 2;

function hash(n: number, salt: number): number {
  const s = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * The jolt under way at `t`, if any: its shape, a single hump 0..1..0 over
 * JOLT_LENGTH for what is seen and a there-and-back (one way, then the other)
 * for what is flown, so a jolt rocks the aircraft and leaves it where it was;
 * and its direction, ±1 for the roll and for the pitch.
 */
export function joltAt(t: number): { amount: number; rock: number; roll: number; pitch: number } {
  const slot = Math.floor(t / JOLT_SLOT);
  // The slot before can run its jolt into this one.
  for (const k of [slot, slot - 1]) {
    const start = k * JOLT_SLOT + 0.5 + hash(k, 1) * JOLT_SPREAD;
    const u = (t - start) / JOLT_LENGTH;
    if (u >= 0 && u < 1) {
      return { amount: Math.sin(Math.PI * u), rock: Math.sin(TAU * u), roll: hash(k, 2) < 0.5 ? -1 : 1, pitch: hash(k, 3) < 0.5 ? -1 : 1 };
    }
  }
  return { amount: 0, rock: 0, roll: 0, pitch: 0 };
}

/** What the shaking does to the flight at `t`, rad/s. */
export function disturbance(t: number, intensity: number): Disturbance {
  if (intensity <= 0) return { roll: 0, pitch: 0 };
  const buzz = (f: number, phase: number): number => Math.sin(TAU * f * t + phase);
  const jolt = joltAt(t);
  // The buzz is fast and averages out: it rocks the wings a fraction of a
  // degree. The jolt is what the pilot feels: about 3° of roll and a
  // pitch kick worth a few tenths of a metre at stage 0, flown out in a second.
  const roll = 0.06 * (0.6 * buzz(2.3, 0) + 0.4 * buzz(3.7, 1)) + 0.5 * jolt.rock * jolt.roll;
  const pitch = 0.025 * (0.6 * buzz(2.9, 2) + 0.4 * buzz(4.1, 3)) + 0.14 * jolt.rock * jolt.pitch;
  return { roll: roll * intensity, pitch: pitch * intensity };
}

/** What the shaking looks like at `t`, for a throttle of 0..1. */
export function shake(t: number, intensity: number, throttle: number): Shake {
  if (intensity <= 0) return { x: 0, y: 0, z: 0, roll: 0, pitch: 0, stickX: 0, stickY: 0 };
  // The engine's buzz, a few centimetres, more with power; under 15 Hz so
  // 60 frames a second still show it as a shake and not as a flicker.
  const power = 0.4 + 0.6 * Math.max(0, Math.min(1, throttle));
  const buzz = (f: number, phase: number): number => Math.sin(TAU * f * t + phase);
  const jolt = joltAt(t);
  const a = 0.045 * power * intensity;
  return {
    x: a * (0.6 * buzz(11.3, 0) + 0.4 * buzz(7.9, 1)),
    y: a * (0.6 * buzz(13.1, 2) + 0.4 * buzz(9.7, 3)) + 0.16 * jolt.amount * jolt.pitch * intensity,
    z: a * 0.4 * buzz(8.3, 4),
    roll: 0.004 * power * intensity * buzz(10.1, 5) + 0.035 * jolt.amount * jolt.roll * intensity,
    pitch: 0.0025 * power * intensity * buzz(12.7, 6) + 0.012 * jolt.amount * jolt.pitch * intensity,
    stickX: 0.12 * power * intensity * buzz(9.1, 7) + 0.5 * jolt.amount * jolt.roll * intensity,
    stickY: 0.08 * power * intensity * buzz(10.9, 8) + 0.3 * jolt.amount * jolt.pitch * intensity,
  };
}
