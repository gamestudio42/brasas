/**
 * Where the product lands: one model of the drift for everything that shows
 * or scores the pass. The smoke particles follow it in their shader, the
 * coverage raster (the score) is painted where it lands, and the mist is born
 * there, when it lands.
 *
 * A droplet leaves the nozzle at the aircraft's velocity, plus a small push
 * down, and the air brakes it linearly toward the air's own motion: the wind,
 * and settling under gravity at a terminal speed. So
 *
 *   v(t) = s + (v0 − s)·e^(−t/τ)
 *   p(t) = p0 + (v0 − s)·τ·(1 − e^(−t/τ)) + s·t,   s = (wind.x, −SETTLE, wind.z)
 *
 * and it lands when p.y reaches the crop, CROP_ABOVE over the ground there.
 *
 * Pure: no Three, no DOM, no clock. It runs in the tests.
 */

/** The droplet keeps 1/e of its excess speed after this long, s. */
export const DRAG_TIME = 0.8;
/** Its settling speed once braked, m/s. */
export const SETTLE = 4.2;
/** The nozzle pushes it down at this, on top of the aircraft's own velocity, m/s. */
export const EJECT_DOWN = 3;
/** Where it counts as landed: this far over the ground, m (the crop's top). */
export const CROP_ABOVE = 1;

/** The boom's half span, m: the nozzles run from tip to tip under the wing. */
export const BOOM_HALF_SPAN = 6.2;
/** The nozzles push the product outward with this share of their distance from the middle, 1/s. */
export const EJECT_OUT = 0.25;
/**
 * The effective swath at the ideal height: what a pass treats at a useful
 * dose, half of it, m. The product opens out as it falls and spreads on
 * landing: from 3 to 7 m over the crop the swath is 19 m, wider than the boom.
 */
export const SWATH_HALF = 9.5;
/** The dose fades over this much at each edge, m, centred on the swath's edge. */
export const SWATH_RAMP = 6;
/**
 * The difficulty (owner, 16/12: "fazemos duas dificuldades, piá que tem os quadrados e uma faixa verde maior de 5 a
 * 10 metros e uma versão piloto que é do jeito que está"): PIÁ, for beginners on the mouse alone, flies higher with a
 * wider green; PILOTO is the band as it was.
 */
export type Difficulty = 'pia' | 'piloto';
export const BANDS: Record<Difficulty, readonly [number, number]> = { pia: [5, 10], piloto: [3, 7] };
/**
 * The boom's working band over the crop, m: from here to there the swath is even and whole. Live: the difficulty
 * sets it (setDifficultyBand), and every gauge reads it as it draws.
 */
export let IDEAL_LOW = 3;
export let IDEAL_HIGH = 7;
/** Under this the product has no room to open (the same at both difficulties: PIÁ only moves the green up). */
const OPEN_HEIGHT = 3.5;

export function setDifficultyBand(difficulty: Difficulty): void {
  [IDEAL_LOW, IDEAL_HIGH] = BANDS[difficulty];
}

/** The band as the texts say it: "3-7" or "5-10". */
export function bandText(): string {
  return `${IDEAL_LOW}-${IDEAL_HIGH}`;
}

/** A pass's swath for the boom's height over the crop: see swathAt. */
export interface Swath {
  /** Half the width the dose is laid over, m (to the middle of the edge ramp). */
  half: number;
  /** The fade at each edge, m. */
  ramp: number;
  /** The dose in the middle, in full doses: over 1 is an overdose. */
  peak: number;
  /** The share of the product that lands on the swath; the rest is drift, lost. */
  kept: number;
}

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The swath for a boom `height` m over the crop and a wind of `wind` m/s. No
 * steps, all smooth:
 *
 * - 1-2 m: the product has no room to open, a 7-9 m stripe at two doses and
 *   more (an overdose, scored as overlap);
 * - 3-7 m: the working height, a 19 m swath at one even dose;
 * - 8-14 m: it opens wider and thinner, and the fine droplets blow away;
 * - from 15-20 m: nearly all of it is drift, nothing lands as a dose.
 *
 * The product is the same at every height: what lands (`kept`) spread over
 * the width it lands on, so the dose is kept × 19 m / width. The wind takes
 * the fine droplets sooner the higher they fall: it lowers the band where
 * the drift starts.
 */
export function swathAt(height: number, wind = 0, out: Swath = { half: 0, ramp: 0, peak: 0, kept: 0 }): Swath {
  const h = Math.max(0, height);
  const width = 7 + 12 * smoothstep(1.5, OPEN_HEIGHT, h) + 6 * smoothstep(IDEAL_HIGH, IDEAL_HIGH + 7, h);
  const breeze = Math.max(0, wind) * 0.6;
  out.kept = 1 - smoothstep(10 - breeze, 22 - breeze, h);
  out.half = width / 2;
  out.ramp = Math.min(SWATH_RAMP, width * 0.32);
  out.peak = (out.kept * 2 * SWATH_HALF) / width;
  return out;
}

/**
 * The swath through other nozzles (game/parts.ts): `width` times as wide and
 * `drift` times what the wind took. The same product over the new width.
 */
export function nozzled(swath: Swath, nozzle: { width: number; drift: number }): Swath {
  if (nozzle.width === 1 && nozzle.drift === 1) return swath;
  swath.kept = Math.max(0, Math.min(1, 1 - (1 - swath.kept) * nozzle.drift));
  swath.half *= nozzle.width;
  swath.ramp *= nozzle.width;
  swath.peak = (swath.kept * 2 * SWATH_HALF) / (2 * swath.half);
  return swath;
}

/**
 * What to tell the pilot with the boom open: 'alto' when most of the product
 * blows away before it lands (the tank empties for nothing), 'baixo' under the
 * height where the swath narrows to the boom's own width. Null at the working height.
 */
export function boomAdvice(height: number, swath: Swath): 'alto' | 'baixo' | null {
  if (swath.kept < 0.6) return 'alto';
  if (height < 1.5) return 'baixo';
  return null;
}

/** The swath at the working height, still air: the guide's and the tests' reference. */
export const IDEAL_SWATH: Swath = swathAt(5);

/**
 * The dose a pass lays at a distance across from its line: the swath's peak
 * in the middle, falling linearly over the edges, half of it at the swath's
 * half width. Neighbouring passes one swath apart sum to exactly the peak at
 * their seam, as a real swath overlaps; closer than that, the seam is a
 * double dose.
 */
export function doseAcross(distance: number, swath: Swath = IDEAL_SWATH): number {
  const d = Math.abs(distance);
  const inner = swath.half - swath.ramp / 2;
  if (d <= inner) return swath.peak;
  if (d >= swath.half + swath.ramp / 2) return 0;
  return swath.peak * (1 - (d - inner) / swath.ramp);
}

/** The coverage grid: 4 m cells over the 8 km world, x and z from −4096 m. */
export const GRID_SIZE = 2048;
export const GRID_HALF = 4096;
export const GRID_CELL = (2 * GRID_HALF) / GRID_SIZE;

/**
 * The cells a stretch of swath doses, from one landing point to the next:
 * every cell whose foot falls on the stretch, with the dose for its distance
 * across the line (doseAcross) for the pass's `swath`. `visit(index, dose)`, index = iz·GRID_SIZE + ix.
 * Returns the cell rectangle looked at, or null for a stretch too short.
 */
export function swathCells(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  visit: (index: number, dose: number) => void,
  swath: Swath = IDEAL_SWATH,
): { ix0: number; iz0: number; ix1: number; iz1: number } | null {
  const length = Math.hypot(x1 - x0, z1 - z0);
  if (length < 1e-3) return null;
  const ux = (x1 - x0) / length;
  const uz = (z1 - z0) / length;
  const reach = swath.half + swath.ramp / 2;
  const toCell = (value: number): number => Math.floor((value + GRID_HALF) / GRID_CELL);
  const ix0 = Math.max(0, toCell(Math.min(x0, x1) - reach));
  const ix1 = Math.min(GRID_SIZE - 1, toCell(Math.max(x0, x1) + reach));
  const iz0 = Math.max(0, toCell(Math.min(z0, z1) - reach));
  const iz1 = Math.min(GRID_SIZE - 1, toCell(Math.max(z0, z1) + reach));
  for (let iz = iz0; iz <= iz1; iz += 1) {
    const wz = -GRID_HALF + (iz + 0.5) * GRID_CELL;
    for (let ix = ix0; ix <= ix1; ix += 1) {
      const wx = -GRID_HALF + (ix + 0.5) * GRID_CELL;
      const along = (wx - x0) * ux + (wz - z0) * uz;
      if (along < 0 || along >= length) continue;
      const dose = doseAcross((wx - x0) * uz - (wz - z0) * ux, swath);
      if (dose > 0) visit(iz * GRID_SIZE + ix, dose);
    }
  }
  return { ix0, iz0, ix1, iz1 };
}

/** The dose from which a cell counts as treated, and from which it is a double dose. */
export const DOSE_TREATED = 0.5;
export const DOSE_DOUBLE = 1.5;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Landing {
  x: number;
  z: number;
  /** The crop's height there, m. */
  y: number;
  /** Seconds after leaving the nozzle. */
  t: number;
}

/** Where a droplet is `t` seconds after leaving `origin` at `velocity` (eject included). */
export function driftAt(origin: Vec3, velocity: Vec3, wind: { x: number; z: number }, t: number, out: Vec3): Vec3 {
  const braked = DRAG_TIME * (1 - Math.exp(-t / DRAG_TIME));
  out.x = origin.x + (velocity.x - wind.x) * braked + wind.x * t;
  out.y = origin.y + (velocity.y + SETTLE) * braked - SETTLE * t;
  out.z = origin.z + (velocity.z - wind.z) * braked + wind.z * t;
  return out;
}

const scratch: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * Where and when a droplet from `origin` at `velocity` (the aircraft's; the
 * eject is added here) reaches the crop. The fall is monotonic once braked,
 * so a bracket and a few bisections find it to centimetres; the ground is
 * read under the droplet at each guess, so slopes are handled.
 */
export function landingOf(
  origin: Vec3,
  aircraftVelocity: Vec3,
  wind: { x: number; z: number },
  groundAt: (x: number, z: number) => number,
  out: Landing,
): Landing {
  const velocity = { x: aircraftVelocity.x, y: aircraftVelocity.y - EJECT_DOWN, z: aircraftVelocity.z };
  const above = (t: number): number => {
    driftAt(origin, velocity, wind, t, scratch);
    return scratch.y - (groundAt(scratch.x, scratch.z) + CROP_ABOVE);
  };
  let low = 0;
  let high = 0.25;
  if (above(0) <= 0) high = 0;
  else {
    while (above(high) > 0 && high < 60) {
      low = high;
      high *= 2;
    }
    for (let index = 0; index < 24; index += 1) {
      const middle = (low + high) / 2;
      if (above(middle) > 0) low = middle;
      else high = middle;
    }
  }
  driftAt(origin, velocity, wind, high, scratch);
  out.x = scratch.x;
  out.z = scratch.z;
  out.y = groundAt(scratch.x, scratch.z) + CROP_ABOVE;
  out.t = high;
  return out;
}
