/**
 * The crops through the season (the owner's compressed calendar, 12/12): a
 * day played is a week, so the fields change colour as the campaign goes.
 * Soy: the dry straw of the desiccation in September, red soil and rows of
 * sprouts in October, light green in November, closed dark green from
 * December to February, yellowing in March, golden stubble in April. Corn a
 * little behind it; rice in its paddy water until November, golden at the end;
 * pasture and the cerrado brown in the dry season, green in the rains; cane
 * all year, a little dusty in September.
 *
 * Each crop gets a tint and how much of it (0 the painted map's colour). Pure:
 * no Three, no DOM. The tests read it; world/terrain.ts mixes it in the shader.
 */

export type Tint = readonly [r: number, g: number, b: number, amount: number];

/** The order of the shader's `uSeason` array. */
export const SEASON_SLOTS = ['soy', 'corn', 'rice', 'pasture', 'cane', 'cerrado'] as const;
export type SeasonSlot = (typeof SEASON_SLOTS)[number];

const NONE: Tint = [0, 0, 0, 0];
const STRAW: Tint = [0.58, 0.47, 0.29, 0.62];
const SPROUTS: Tint = [0.5, 0.29, 0.17, 0.55];
const YOUNG: Tint = [0.5, 0.64, 0.3, 0.32];
const YELLOW: Tint = [0.74, 0.64, 0.26, 0.55];
const STUBBLE: Tint = [0.66, 0.53, 0.3, 0.68];
const DRY: Tint = [0.64, 0.53, 0.33, 0.5];

/** Mid-month tints, by month 1..12; between the middles they blend. */
const BY_MONTH: Record<SeasonSlot, Record<number, Tint>> = {
  soy: { 1: NONE, 2: NONE, 3: YELLOW, 4: STUBBLE, 5: STUBBLE, 6: STRAW, 7: STRAW, 8: STRAW, 9: STRAW, 10: SPROUTS, 11: YOUNG, 12: NONE },
  corn: { 1: NONE, 2: NONE, 3: [0.62, 0.6, 0.3, 0.35], 4: YELLOW, 5: STUBBLE, 6: STRAW, 7: STRAW, 8: STRAW, 9: STRAW, 10: STRAW, 11: SPROUTS, 12: YOUNG },
  rice: { 1: NONE, 2: NONE, 3: [0.7, 0.62, 0.3, 0.4], 4: [0.72, 0.6, 0.3, 0.6], 5: STUBBLE, 6: STRAW, 7: STRAW, 8: STRAW, 9: [0.36, 0.3, 0.22, 0.45], 10: [0.3, 0.34, 0.3, 0.4], 11: YOUNG, 12: NONE },
  pasture: { 1: NONE, 2: NONE, 3: NONE, 4: [0.6, 0.55, 0.33, 0.15], 5: [0.62, 0.53, 0.33, 0.3], 6: DRY, 7: DRY, 8: [0.66, 0.53, 0.33, 0.6], 9: [0.66, 0.53, 0.33, 0.6], 10: [0.62, 0.53, 0.33, 0.3], 11: [0.5, 0.6, 0.3, 0.1], 12: NONE },
  cane: { 1: NONE, 2: NONE, 3: NONE, 4: NONE, 5: NONE, 6: NONE, 7: [0.62, 0.56, 0.38, 0.15], 8: [0.62, 0.56, 0.38, 0.2], 9: [0.62, 0.56, 0.38, 0.2], 10: [0.62, 0.56, 0.38, 0.1], 11: NONE, 12: NONE },
  cerrado: { 1: NONE, 2: NONE, 3: NONE, 4: NONE, 5: [0.58, 0.5, 0.33, 0.15], 6: [0.58, 0.5, 0.33, 0.25], 7: [0.58, 0.5, 0.33, 0.35], 8: [0.58, 0.48, 0.32, 0.4], 9: [0.58, 0.48, 0.32, 0.4], 10: [0.56, 0.5, 0.33, 0.2], 11: NONE, 12: NONE },
};

function blend(a: Tint, b: Tint, t: number): Tint {
  // A tint fading out keeps its colour: only the amount goes.
  const ca = a[3] > 0 ? a : b;
  const cb = b[3] > 0 ? b : a;
  return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t, a[3] + (b[3] - a[3]) * t];
}

/** Each crop's tint on a date (month 1..12, day 1..31). */
export function cropTints(month: number, day: number): Record<SeasonSlot, Tint> {
  // From the middle of this month toward the middle of the next (or from the last).
  const t = (day - 15) / 30;
  const other = t >= 0 ? (month % 12) + 1 : ((month + 10) % 12) + 1;
  const share = Math.min(1, Math.abs(t));
  const out = {} as Record<SeasonSlot, Tint>;
  for (const slot of SEASON_SLOTS) out[slot] = blend(BY_MONTH[slot][month]!, BY_MONTH[slot][other]!, share);
  return out;
}
