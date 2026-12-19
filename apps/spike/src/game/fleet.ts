/**
 * The aircraft models (docs/jogo/campanha-longa.md, "Plano da 0.4 e da 0.5"):
 * each flies with its own envelope, carries its own hopper and boom and burns
 * its own fuel. The Seriema 260 is the game as it always was (its envelope is
 * SPRAYER_INSTRUCTOR itself, every factor 1); the Anu 150 is small, quick to
 * roll, short on the strip and on the hopper; the Tuiuiú 400 is big, strong,
 * slow in the turn and long on the strip.
 *
 * The numbers are a start, to be set by flying (owner, 19/12).
 *
 * The 3D (public/models/aircraft-*.glb, by art-src/blender/aircraft_*.py): its
 * file, whether the wear shader paints the Seriema's scheme on it (the other two
 * come painted), and its wheels, for sitting on the tail (game/aircraft-model.ts).
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
import { SPRAYER_INSTRUCTOR, type InstructorConfig } from './instructor.ts';
import { L } from './lang.ts';

export type ModelId = 'seriema' | 'anu' | 'tuiuiu';
export const MODEL_IDS: readonly ModelId[] = ['seriema', 'anu', 'tuiuiu'];

export interface ModelSpec {
  id: ModelId;
  name: string;
  /** What it costs new, R$ (the Seriema is Dona Dulce's: not for sale). */
  price: number;
  envelope: InstructorConfig;
  /** The hopper, as the Seriema's times this: the seconds of open boom. */
  tank: number;
  /** The boom's half span, as the Seriema's times this: the swath's width. */
  swath: number;
  /** The fuel burned, as the Seriema's times this. */
  fuel: number;
  /** The 3D: its file in public/models/, and whether it takes the Seriema's paint. */
  file: string;
  scheme: boolean;
  /** The main wheels' contact in the model's frame (y down, z forward, m) and the tail-down angle on the ground, rad. */
  wheels: { y: number; z: number; tailDown: number };
}

/** The tail-down angle from the wheels: the main wheels' bottom and the tail wheel's, y and z each (m). */
const tailDown = (main: { y: number; z: number }, tail: { y: number; z: number }): number => Math.atan2(tail.y - main.y, main.z - tail.z);

export const MODELS: Record<ModelId, ModelSpec> = {
  seriema: {
    id: 'seriema',
    name: L('CARCARÁ SERIEMA 260', 'CARCARÁ SERIEMA 260'),
    price: 0,
    envelope: SPRAYER_INSTRUCTOR,
    tank: 1,
    swath: 1,
    fuel: 1,
    file: 'aircraft-ag.glb',
    scheme: true,
    wheels: { y: -1.446, z: 0.97, tailDown: Math.atan2(1.016, 5.74) },
  },
  anu: {
    id: 'anu',
    name: L('CARCARÁ ANU 150', 'CARCARÁ ANU 150'),
    price: 15000,
    envelope: {
      ...SPRAYER_INSTRUCTOR,
      thrust: SPRAYER_INSTRUCTOR.thrust * 0.8,
      maxRollRate: 2.1,
      maxPitchRate: 0.7,
      response: SPRAYER_INSTRUCTOR.response * 1.2,
      minSpeed: 36,
      maxSpeed: 72,
      gearHeight: 1.1,
    },
    tank: 0.65,
    swath: 7.5 / 9.5,
    fuel: 0.7,
    file: 'aircraft-anu.glb',
    scheme: false,
    // art-src/blender/aircraft_anu.py: main wheels r 0.27 at z -0.90, 1.05 forward; the tail wheel r 0.10 at z -0.06, 3.72 aft.
    wheels: { y: -1.15, z: 1.05, tailDown: tailDown({ y: -1.17, z: 1.05 }, { y: -0.16, z: -3.72 }) },
  },
  tuiuiu: {
    id: 'tuiuiu',
    name: L('CARCARÁ TUIUIÚ 400', 'CARCARÁ TUIUIÚ 400'),
    price: 45000,
    envelope: {
      ...SPRAYER_INSTRUCTOR,
      thrust: SPRAYER_INSTRUCTOR.thrust * 1.35,
      maxRollRate: 1.2,
      maxPitchRate: 0.5,
      maxBank: 0.95,
      response: SPRAYER_INSTRUCTOR.response * 0.8,
      minSpeed: 50,
      maxSpeed: 92,
      gearHeight: 1.76,
    },
    tank: 1.8,
    swath: 12 / 9.5,
    fuel: 1.6,
    file: 'aircraft-tuiuiu.glb',
    scheme: false,
    // art-src/blender/aircraft_tuiuiu.py: main wheels r 0.38 at z -1.45, 1.00 forward; the tail wheel r 0.14 at z -0.27, 4.88 aft.
    wheels: { y: -1.81, z: 1.0, tailDown: tailDown({ y: -1.83, z: 1.0 }, { y: -0.41, z: -4.88 }) },
  },
};

export const modelOf = (id: ModelId): ModelSpec => MODELS[id];
export const readModel = (value: unknown): ModelId => (MODEL_IDS.includes(value as ModelId) ? (value as ModelId) : 'seriema');

/** The stall horn sounds this far over the wing's minimum (the Seriema's: 132 km/h over 42 m/s). */
export const stallHornKmh = (spec: ModelSpec): number => spec.envelope.minSpeed * 3.6 * (132 / (42 * 3.6));

/**
 * The strip beside the hangar (campanha-longa, 5): the aircraft that are not
 * his yet stand there under a tarp until they go on sale. The Anu 150 is on
 * sale from the second season (Bilé says so on its first morning); the
 * Tuiuiú 400 and Dona Dulce's new Seriema wait for act 3. Nearest spot first.
 */
export type ParkedId = 'anu' | 'seriema-novo' | 'tuiuiu';
export interface Parked {
  id: ParkedId;
  model: ModelId;
  name: string;
  covered: boolean;
  /** For sale (the price), or not. */
  price: number | null;
}

export function parkedOf(season: number): Parked[] {
  return [
    { id: 'anu', model: 'anu', name: MODELS.anu.name, covered: season < 2, price: season < 2 ? null : MODELS.anu.price },
    { id: 'seriema-novo', model: 'seriema', name: L('O SERIEMA NOVO DA DULCE', "DULCE'S NEW SERIEMA"), covered: true, price: null },
    { id: 'tuiuiu', model: 'tuiuiu', name: MODELS.tuiuiu.name, covered: true, price: null },
  ];
}
