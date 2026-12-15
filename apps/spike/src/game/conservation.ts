/**
 * The aircraft's state of conservation: 0, the Carcará Seriema 260 as the
 * pilot gets it, rusted through, up to 3, as it left the factory. The MVP
 * has the one aircraft, which the pilot mends stage by stage.
 *
 * Pure: what each stage means, in numbers the panel and the airframe read.
 * Where it is kept (the browser's storage, for now) is main.ts's business.
 */
import { L } from './lang.ts';

export type Conservation = 0 | 1 | 2 | 3;

export const CONSERVATION_STAGES = 4;
/** The stage a new game starts in: the aircraft as bought, all worn. */
export const CONSERVATION_START: Conservation = 0;

/** What each stage is called, from the art's labels. */
export const CONSERVATION_NAMES = [L('MUITO VELHO', 'VERY OLD'), L('USADO', 'USED'), L('OPERACIONAL', 'SERVICEABLE'), L('NOVO', 'NEW')] as const;

export interface Defects {
  /** How far the dial needles shake, as a fraction of the dial's sweep. */
  needleShake: number;
  /** The share of time a lit lamp drops out, 0..1. */
  lampDropout: number;
  /** The radio's hiss: how many specks of static on the display at a time. */
  radioStatic: number;
  /** The airframe's wear, 0 (fresh paint) to 1 (dirt, red dust, faded paint, patches). */
  wear: number;
  /** Dark smoke out of the exhaust, now and then. */
  smoke: boolean;
  /**
   * The altimeter's glass: cracked and fogged (no number, the needle blurred),
   * scratched (the number half a second late), dirty, or clean.
   */
  altimeter: 'cracked' | 'scratched' | 'dirty' | 'clean';
  /** The artificial horizon: dead (the OFF flag, the disc stuck askew), late and wandering, or good. */
  horizon: 'off' | 'lagging' | 'good';
  /** The fuel gauge: stuck near half (now and then it jumps to the truth), off by up to 10%, or right. */
  fuel: 'stuck' | 'off' | 'right';
  /** How far the tape compass swings either side, degrees. */
  compassSwing: number;
  /** Specks of dirt on the dials' glass. */
  dirtyGlass: boolean;
  /** The landing light: burnt out. */
  landingLightOut: boolean;
  /** How hard the airframe shakes, 0..1: the camera, the model, the stick and a disturbance in the flight. */
  vibration: number;
  /** How heavy and slow to answer the tired airframe is, 0..1 (ground.ts, burdened): less power, a slower hand, more speed to fly. */
  heaviness: number;
  /** The hopper, in seconds of open boom: it grows as the aircraft is mended (26 s old, 40 s new). */
  tankSeconds: number;
}

const DEFECTS: readonly Defects[] = [
  {
    needleShake: 0.012, lampDropout: 0.28, radioStatic: 14, wear: 1, smoke: true,
    altimeter: 'cracked', horizon: 'off', fuel: 'stuck', compassSwing: 4, dirtyGlass: true, landingLightOut: true, vibration: 1, heaviness: 1, tankSeconds: 26,
  },
  {
    needleShake: 0.005, lampDropout: 0.08, radioStatic: 4, wear: 0.62, smoke: false,
    altimeter: 'scratched', horizon: 'lagging', fuel: 'off', compassSwing: 1.5, dirtyGlass: true, landingLightOut: false, vibration: 0.45, heaviness: 0.5, tankSeconds: 31,
  },
  {
    needleShake: 0, lampDropout: 0, radioStatic: 0, wear: 0.28, smoke: false,
    altimeter: 'dirty', horizon: 'good', fuel: 'right', compassSwing: 0, dirtyGlass: true, landingLightOut: false, vibration: 0.1, heaviness: 0.15, tankSeconds: 36,
  },
  {
    needleShake: 0, lampDropout: 0, radioStatic: 0, wear: 0, smoke: false,
    altimeter: 'clean', horizon: 'good', fuel: 'right', compassSwing: 0, dirtyGlass: false, landingLightOut: false, vibration: 0, heaviness: 0, tankSeconds: 40,
  },
];

export function defectsOf(stage: Conservation): Defects {
  return DEFECTS[stage]!;
}

/** Any value to a stage: rounded and held to 0..3; what is not a number is the start. */
export function toConservation(value: unknown): Conservation {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return CONSERVATION_START;
  return Math.max(0, Math.min(CONSERVATION_STAGES - 1, Math.round(n))) as Conservation;
}
