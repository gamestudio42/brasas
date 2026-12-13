/**
 * The round dials' sweep (cockpit.ts) and the radio altimeter's two scales. Pure, so the tests hold it.
 *
 * The sweep is 220 degrees, not 270: past 110 the needle ran under the reading's window in the
 * dial's foot and showed only a stub and its tip (owner, 13/12).
 *
 * The radio altimeter (owner, 13/12: "o atual fica colado no max, e outro ponteiro gira quando
 * passa"): the long needle on a fine scale, 0 to RADIO_FINE_MAX m, its first 10 m over most of the
 * arc so the green 3 to 7 m is wide (72 degrees, twice the old 36); over its max it rests on the
 * stop. A short cream needle on an outer scale rests at zero until then, and only then turns, up to
 * RADIO_COARSE_MAX m. The reading in the window is always the height.
 */
export const DIAL_SWEEP = 220;

/** The needle's angle for `fraction` of the scale, clamped to the stops. */
export function dialAngle(fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return -DIAL_SWEEP / 2 + DIAL_SWEEP * f;
}

/** The fine scale's end, m. */
export const RADIO_FINE_MAX = 20;
/** The share of the arc the fine scale's first 10 m take. */
const FINE_KNEE = 0.82;
/** The outer scale's end, m. */
export const RADIO_COARSE_MAX = 300;

/** The long needle: `metres` over the crop to a fraction of the arc (10 m at FINE_KNEE, then the rest to RADIO_FINE_MAX). */
export function fineFraction(metres: number): number {
  const m = Math.max(0, metres);
  if (m <= 10) return (FINE_KNEE * m) / 10;
  return Math.min(1, FINE_KNEE + ((1 - FINE_KNEE) * (m - 10)) / (RADIO_FINE_MAX - 10));
}

/** The short needle: at rest (0) up to RADIO_FINE_MAX, then linear to RADIO_COARSE_MAX. */
export function coarseFraction(metres: number): number {
  return Math.min(1, Math.max(0, (metres - RADIO_FINE_MAX) / (RADIO_COARSE_MAX - RADIO_FINE_MAX)));
}
