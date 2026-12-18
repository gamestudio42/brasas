/**
 * The aircraft on its wheels, and the moment it gets there.
 *
 * - `burdened`: the instructor's envelope with the hopper's weight, the
 *   airframe's age and the damage in it: less power, a slower hand, a higher
 *   speed to fly. Full, the aircraft climbs worse and stalls sooner; empty it
 *   is itself again.
 * - `classifyTouch`: a touchdown is good (it rolls), hard (it bounces, and
 *   no harm done), or a crash. Where it is decides the rest: on a strip it
 *   rolls; on open flat ground (pasture, crop, road, sparse cerrado) it is a
 *   landing off the strip, with damage and the tow; on water, in the woods or
 *   on a steep slope it is a crash.
 * - `rollStep`: the wheels. The lever is the power (idle brakes, a few notches
 *   taxi, the rest is the take-off run), the aim steers the tailwheel, Q/E
 *   are the rudder, and the crosswind pushes it sideways and turns the nose
 *   into the wind. It leaves the ground past the rotation speed with the aim
 *   a little up.
 *
 * Pure: no Three.js, no DOM, no clock.
 */
import type { InstructorConfig } from './instructor';
import { L } from './lang.ts';

export type Surface = 'strip' | 'open' | 'hazard';
export type Touch = 'good' | 'hard' | 'crash';

const DEG = Math.PI / 180;
export const TOUCH = {
  /** Sink rate, m/s: under this a touch is good; past `hardSink` it breaks the aircraft. */
  goodSink: 2.5,
  hardSink: 5,
  /** Bank, radians: under `goodBank` the wheels touch together; past `wingBank` a wingtip hits. */
  goodBank: 8 * DEG,
  wingBank: 15 * DEG,
  /** Over the minimum speed, m/s: faster than this the aircraft floats and bounces. */
  fastMargin: 15,
  /** The nose this far off the track (a crab not taken out): a hard touch. */
  crabHard: 10 * DEG,
} as const;

/** What goes wrong with an off-strip landing: kept in the save until the workshop sees to it. */
/** 'arranhado' is the forced landing's (game/day.ts), never a landing off the strip's. */
export type Damage = 'trem-torto' | 'helice-lascada' | 'tela-rasgada' | 'arranhado';
export const DAMAGES: readonly Damage[] = ['trem-torto', 'helice-lascada', 'tela-rasgada'];
export const DAMAGE_NAMES: Record<Damage, string> = {
  'trem-torto': L('TREM TORTO', 'BENT GEAR'),
  'helice-lascada': L('HÉLICE LASCADA', 'CHIPPED PROP'),
  'tela-rasgada': L('TELA RASGADA', 'TORN FABRIC'),
  arranhado: L('ARRANHADO', 'SCRATCHED'),
};

export interface Burden {
  /** The hopper, 0 (empty) to 1 (full). */
  load: number;
  /** The airframe's age (conservation.ts, heaviness), 0..1. */
  heaviness: number;
  damage: readonly Damage[];
  /** The parts on the aircraft (game/parts.ts, tuningOf): the hopper's size, the pull and the climb. */
  tuning?: { capacity: number; power: number; climb: number };
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The envelope the instructor flies with this weight, this age and this damage. */
export function burdened(base: InstructorConfig, burden: Burden): InstructorConfig {
  const tune = burden.tuning ?? { capacity: 1, power: 1, climb: 1 };
  // The big hopper full weighs more than the old one full.
  const load = clamp(burden.load, 0, 1) * tune.capacity;
  const old = clamp(burden.heaviness, 0, 1);
  let thrust = base.thrust * (1 - 0.28 * load) * (1 - 0.1 * old) * tune.power;
  let maxSpeed = base.maxSpeed;
  let maxRollRate = base.maxRollRate * (1 - 0.2 * load) * (1 - 0.15 * old);
  if (burden.damage.includes('helice-lascada')) thrust *= 0.9;
  if (burden.damage.includes('tela-rasgada')) {
    maxSpeed *= 0.94;
    maxRollRate *= 0.9;
  }
  if (burden.damage.includes('trem-torto')) maxSpeed *= 0.98;
  if (burden.damage.includes('arranhado')) maxSpeed *= 0.995;
  return {
    ...base,
    thrust,
    maxSpeed,
    maxRollRate,
    minSpeed: base.minSpeed + 5 * load + 2 * old,
    maxClimb: base.maxClimb * (1 - 0.35 * load) * (1 - 0.1 * old) * tune.climb,
    response: base.response * (1 - 0.2 * load) * (1 - 0.3 * old),
    maxPitchRate: base.maxPitchRate * (1 - 0.15 * load),
  };
}

/** The speed the wheels leave the ground at, m/s: a little over the wing's minimum. */
export const rotationSpeed = (config: InstructorConfig): number => config.minSpeed + 4;

export interface TouchInput {
  /** Down, m/s (positive descending). */
  sink: number;
  bank: number;
  speed: number;
  minSpeed: number;
  /** The nose against the track over the ground, radians. */
  crab: number;
  surface: Surface;
}

export function classifyTouch(input: TouchInput): { touch: Touch; reason: string } {
  if (input.surface === 'hazard') return { touch: 'crash', reason: L('TERRENO RUIM', 'ROUGH GROUND') };
  if (input.sink > TOUCH.hardSink) return { touch: 'crash', reason: L('TOQUE FORTE DEMAIS', 'TOUCHED DOWN TOO HARD') };
  if (Math.abs(input.bank) > TOUCH.wingBank) return { touch: 'crash', reason: L('A ASA BATEU NO CHÃO', 'THE WING HIT THE GROUND') };
  if (input.sink > TOUCH.goodSink) return { touch: 'hard', reason: L('DESCIDA RÁPIDA', 'SINKING TOO FAST') };
  if (Math.abs(input.bank) > TOUCH.goodBank) return { touch: 'hard', reason: L('ASA BAIXA', 'WING LOW') };
  if (input.speed > input.minSpeed + TOUCH.fastMargin) return { touch: 'hard', reason: L('RÁPIDO DEMAIS', 'TOO FAST') };
  if (Math.abs(input.crab) > TOUCH.crabHard) return { touch: 'hard', reason: L('DE LADO', 'SIDEWAYS') };
  return { touch: 'good', reason: '' };
}

/** On the wheels. */
export interface Roll {
  x: number;
  z: number;
  /** The game's heading: 0 is +Z, growing toward +X. */
  heading: number;
  /** Along the nose, m/s, never backwards. */
  speed: number;
  /** Sideways, m/s, positive to the pilot's right: the tyres scrubbing a slip off. */
  side: number;
  /** Landed off the strip: no power, a hard stop, then the tow. */
  offField: boolean;
  /** Stopped, once. */
  stopped: boolean;
}

export interface RollInput {
  /** The throttle lever, 0..1. */
  lever: number;
  /** Where the pilot points: the tailwheel follows it. */
  aimYaw: number;
  /** The aim's elevation: a little up and fast enough, it flies. */
  aimPitch: number;
  /** The rudder keys, −1..1 (+1 nose right), or none. */
  rudder?: number;
  /** Where the wind blows to, m/s. */
  wind: { x: number; z: number };
  config: InstructorConfig;
  damage: readonly Damage[];
  surfaceAt(x: number, z: number): Surface;
}

export type RollEvent =
  | { kind: 'liftoff' }
  | { kind: 'excursion' }
  | { kind: 'stopped'; offField: boolean }
  | { kind: 'crash'; reason: string }
  | null;

/** The lever: idle under this brakes; under `LEVER_TAXI` it taxis, 3 to 15 m/s; over it, the take-off run. */
export const LEVER_IDLE = 0.06;
export const LEVER_TAXI = 0.3;
/** The engine pulls more at a standstill than at speed: the ground run's share of the flying thrust. */
const GROUND_THRUST = 1.35;
const BRAKES = 3.8;
const ROLLING = 0.35;
/** Off the strip, faster than this is an excursion: the gear takes it. */
const EXCURSION_SPEED = 10;
/** The aim's elevation that asks for the take-off. */
export const LIFT_PITCH = 0.04;

export function createRoll(x: number, z: number, heading: number, speed = 0, side = 0, offField = false): Roll {
  return { x, z, heading, speed, side, offField, stopped: speed < 0.3 };
}

/** One step on the wheels. Mutates `roll`; returns what happened, if anything. */
export function rollStep(roll: Roll, input: RollInput, dt: number): RollEvent {
  const { config } = input;
  const fx = Math.sin(roll.heading);
  const fz = Math.cos(roll.heading);
  // Right is −X when facing +Z.
  const rx = -fz;
  const rz = fx;
  const v = roll.speed;
  const drag = config.thrust * (v / config.maxSpeed) ** 2;
  let accel: number;
  if (roll.offField) {
    accel = -6;
  } else if (input.lever < LEVER_IDLE) {
    accel = -BRAKES - drag;
  } else if (input.lever < LEVER_TAXI) {
    const taxi = 3 + (12 * (input.lever - LEVER_IDLE)) / (LEVER_TAXI - LEVER_IDLE);
    accel = clamp((taxi - v) * 1.2, -BRAKES, 2);
  } else {
    const power = 0.45 + (0.55 * (input.lever - LEVER_TAXI)) / (1 - LEVER_TAXI);
    accel = config.thrust * GROUND_THRUST * power - drag - ROLLING;
  }
  // Grass is slower than the strip.
  const here = input.surfaceAt(roll.x, roll.z);
  if (here !== 'strip' && !roll.offField) accel -= 0.8;
  roll.speed = Math.max(0, v + accel * dt);

  // The crosswind: it pushes the aircraft sideways and turns the nose into it (the weathervane).
  const cross = input.wind.x * rx + input.wind.z * rz;
  const moving = clamp(roll.speed / 15, 0, 1);
  // The tailwheel follows the aim, less of it at speed; the rudder takes over there.
  // Stopped, it does not turn at all: an aeroplane is not a tank (owner, 13/12). It
  // steers as it rolls, fully from a walking pace (4 m/s) up.
  const error = wrap(input.aimYaw - roll.heading);
  const steer = clamp(error * 3, -0.45, 0.45) * clamp(roll.speed / 4, 0, 1) * (1 - 0.6 * clamp((roll.speed - 20) / 30, 0, 1));
  const rudder = input.rudder !== undefined ? -clamp(input.rudder, -1, 1) * 0.35 * clamp(roll.speed / 6, 0, 1) : 0;
  const bent = input.damage.includes('trem-torto') ? 0.03 * clamp(roll.speed / 10, 0, 1) : 0;
  const vane = cross * 0.008 * moving;
  // A slip left at the touchdown swings the nose toward it as the tyres bite.
  const swing = -Math.atan2(roll.side, Math.max(roll.speed, 5)) * 2;
  roll.heading = wrap(roll.heading + (roll.offField ? 0 : steer + rudder + bent + vane + swing) * dt);
  roll.side += cross * 0.3 * moving * dt;
  roll.side *= Math.exp(-3 * dt);
  roll.x += (fx * roll.speed + rx * roll.side) * dt;
  roll.z += (fz * roll.speed + rz * roll.side) * dt;

  const surface = input.surfaceAt(roll.x, roll.z);
  if (surface === 'hazard' && roll.speed > 3) return { kind: 'crash', reason: L('BATEU FORA DA PISTA', 'CRASHED OFF THE STRIP') };
  if (surface !== 'strip' && !roll.offField && roll.speed > EXCURSION_SPEED) {
    roll.offField = true;
    return { kind: 'excursion' };
  }
  if (!roll.offField && input.aimPitch > LIFT_PITCH && roll.speed >= rotationSpeed(config)) return { kind: 'liftoff' };
  if (roll.speed < 0.3 && !roll.stopped) {
    roll.stopped = true;
    roll.speed = 0;
    roll.side = 0;
    return { kind: 'stopped', offField: roll.offField };
  }
  if (roll.speed >= 0.3) roll.stopped = false;
  return null;
}

/** A deterministic pick for the damage of a landing off the strip, from where it happened. */
export function damageAt(x: number, z: number, already: readonly Damage[]): Damage {
  const free = DAMAGES.filter((damage) => !already.includes(damage));
  const pool = free.length > 0 ? free : DAMAGES;
  const index = Math.abs(Math.floor(x * 0.37 + z * 0.61)) % pool.length;
  return pool[index]!;
}
