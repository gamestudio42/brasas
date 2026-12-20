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
/**
 * The throttle wheel's speeds for a model, m/s: from 6 over its least speed (the Seriema's 42 gives the old
 * 48) to its most. QA 0.5, A1: the Tuiuiú, least 50, fell out of the air at the old fixed 48.
 */
export const speedRange = (spec: ModelSpec): { min: number; max: number } => ({ min: spec.envelope.minSpeed + 6, max: spec.envelope.maxSpeed });

export const stallHornKmh = (spec: ModelSpec): number => spec.envelope.minSpeed * 3.6 * (132 / (42 * 3.6));

/**
 * The fleet (campanha-longa, 5): Dona Dulce's old Seriema (Aero Brasa's) and
 * what he buys. Buying is a trade: his own plane goes in at 60% of its price,
 * but it stays on the strip, as Aero Brasa's. In the morning he picks the plane
 * of the day; each keeps its own stage, damage and fitted parts. Flying one of
 * Aero Brasa's once he has his own, Dona Dulce takes 20% of the contract.
 */
export interface Plane {
  model: ModelId;
  /** His own (else Aero Brasa's, Dona Dulce's). */
  mine: boolean;
  /** Its stage of conservation (game/conservation.ts), its damage (ground.ts), its parts on (indices in the parts' owned). */
  stage: number;
  damage: string[];
  fitted: number[];
}

export interface FleetState {
  planes: Plane[];
  /** The plane of the day, by its index. */
  flying: number;
}

export const TRADE_SHARE = 0.6;
export const RENT_SHARE = 0.2;

export function newFleet(stage = 0): FleetState {
  return { planes: [{ model: 'seriema', mine: false, stage, damage: [], fitted: [] }], flying: 0 };
}

export function readFleet(value: unknown): FleetState {
  if (!value || typeof value !== 'object') return newFleet();
  const raw = value as Partial<FleetState>;
  const planes = Array.isArray(raw.planes)
    ? raw.planes
        .filter((one): one is Plane => !!one && typeof one === 'object')
        .map((one) => ({
          model: readModel(one.model),
          mine: one.mine === true,
          stage: Number.isInteger(one.stage) ? Math.max(0, Math.min(3, one.stage)) : 0,
          damage: Array.isArray(one.damage) ? one.damage.filter((d): d is string => typeof d === 'string') : [],
          fitted: Array.isArray(one.fitted) ? one.fitted.filter((n): n is number => Number.isInteger(n) && n >= 0) : [],
        }))
    : [];
  if (!planes.length) return newFleet();
  const flying = Number.isInteger(raw.flying) && raw.flying! >= 0 && raw.flying! < planes.length ? raw.flying! : 0;
  return { planes, flying };
}

/**
 * Dona Dulce's new Seriema, sold to him from act 3 (she goes south with the
 * Tuiuiú). The old one (MODELS.seriema, price 0) is never sold: a Seriema for
 * sale, or one of his, is always the new one.
 */
export const SERIEMA_NEW_PRICE = 24000;

/** What a model is worth for sale and in a trade. */
export const listPrice = (model: ModelId): number => (model === 'seriema' ? SERIEMA_NEW_PRICE : MODELS[model].price);

/** What a model costs him now: its price less 60% of his own plane, which goes in the trade. */
export function priceWithTrade(fleet: FleetState, model: ModelId): { price: number; traded: number | null } {
  const traded = fleet.planes.findIndex((one) => one.mine);
  const credit = traded >= 0 ? Math.round(listPrice(fleet.planes[traded]!.model) * TRADE_SHARE) : 0;
  return { price: Math.max(0, listPrice(model) - credit), traded: traded >= 0 ? traded : null };
}

/** A model bought, new (stage 3): his; the one traded stays, as Aero Brasa's. Its index. */
export function buyPlane(fleet: FleetState, model: ModelId): number {
  const { traded } = priceWithTrade(fleet, model);
  if (traded !== null) fleet.planes[traded]!.mine = false;
  fleet.planes.push({ model, mine: true, stage: 3, damage: [], fitted: [] });
  return fleet.planes.length - 1;
}

/** Dona Dulce's share of today's contracts: flying hers once he has his own. */
export function rentOf(fleet: FleetState): number {
  const flying = fleet.planes[fleet.flying]!;
  return !flying.mine && fleet.planes.some((one) => one.mine) ? RENT_SHARE : 0;
}

/**
 * The strip beside the hangar: the planes of the fleet not flying today
 * (uncovered, with their index), then the ones not his yet. The Anu 150 is
 * on sale from the second season (Bilé says so on its first morning); the
 * Tuiuiú 400 waits under the tarp for act 3. Dona Dulce's new Seriema stays
 * under the tarp until she flies again (screen 18): then, in act 2, it is out
 * on the strip, or up with her by day (dulceFlying); in act 3 she sells it.
 * Nearest spot first, three spots.
 */
export type DulcePlane = 'lona' | 'pista' | 'voando';

/** Where Dona Dulce's new Seriema is: in act 2, once she has flown again (screen 18), she flies it by day. */
export function dulcePlane(season: number, seen: readonly number[], minutes: number): DulcePlane {
  if (season !== 2 || !seen.includes(18)) return 'lona';
  return minutes >= DULCE_UP && minutes < DULCE_DOWN ? 'voando' : 'pista';
}
/** Her hours aloft, minutes of the clock: 8:00 to 11:30. */
export const DULCE_UP = 8 * 60;
export const DULCE_DOWN = 11 * 60 + 30;

export type ParkedId = 'anu' | 'seriema-novo' | 'tuiuiu' | 'seriema-velho';
export interface Parked {
  id: ParkedId;
  model: ModelId;
  name: string;
  covered: boolean;
  /** For sale (what it costs him, the trade counted), or not. */
  price: number | null;
  /** In the fleet: its index (he can fly it today). */
  plane?: number;
  /** Its stage of conservation (the sprite of the old Seriema). */
  stage?: number;
}

export function parkedOf(season: number, fleet: FleetState = newFleet(), dulce: DulcePlane = 'lona'): Parked[] {
  const out: Parked[] = [];
  fleet.planes.forEach((one, n) => {
    if (n === fleet.flying) return;
    const old = n === 0;
    const id: ParkedId = old ? 'seriema-velho' : one.model === 'seriema' ? 'seriema-novo' : (one.model as ParkedId);
    const name = old ? L('O SERIEMA VELHO, DA AERO BRASA', "AERO BRASA'S OLD SERIEMA") : one.model === 'seriema' ? L('O SERIEMA NOVO', 'THE NEW SERIEMA') : MODELS[one.model].name;
    out.push({ id, model: one.model, name, covered: false, price: null, plane: n, stage: one.stage });
  });
  const has = (model: ModelId): boolean => fleet.planes.some((one, n) => n > 0 && one.model === model);
  if (!has('anu')) out.push({ id: 'anu', model: 'anu', name: MODELS.anu.name, covered: season < 2, price: season < 2 ? null : priceWithTrade(fleet, 'anu').price });
  const dulceName = L('O SERIEMA NOVO DA DULCE', "DULCE'S NEW SERIEMA");
  if (season < 3 && dulce !== 'voando') out.push({ id: 'seriema-novo', model: 'seriema', name: dulceName, covered: dulce === 'lona', price: null });
  if (season >= 3 && !has('seriema')) out.push({ id: 'seriema-novo', model: 'seriema', name: dulceName, covered: false, price: priceWithTrade(fleet, 'seriema').price });
  // The Tuiuiú from act 3 (the third season), financed by the co-op.
  if (!has('tuiuiu')) out.push({ id: 'tuiuiu', model: 'tuiuiu', name: MODELS.tuiuiu.name, covered: season < 3, price: season < 3 ? null : priceWithTrade(fleet, 'tuiuiu').price });
  return out.slice(0, 3);
}
