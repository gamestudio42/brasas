/**
 * The swath light bar, as the GPS light bars of the crop dusters: a row of
 * LEDs over the panel's top edge, green in the middle, amber then red out to
 * the sides. The lit LED is on the side the next swath's line is: steer
 * toward the light, and the green one is on the line. Beside it, "FAIXA N/T".
 *
 * Pure: the reading from the aircraft and the swath (cockpit.ts finds the
 * swath, `findNextSwath`).
 */
import { L } from './lang.ts';

/** A swath's line on the ground: `a` its reference corner, `n` across (unit), `d` its middle's offset, m. */
export interface SwathLine {
  a: { x: number; z: number };
  n: { x: number; z: number };
  d: number;
  /** The swath, 0 first, and how many the talhão has. */
  band: number;
  bands: number;
}

/** LEDs each side of the green one, and the metres each one stands for. */
export const LEDS_SIDE = 7;
export const LED_METRES = 2;
/** Farther than this from the line, m, the bar sits dark (out of the work). */
export const BAR_REACH = 400;

export interface BarReading {
  /** The lit LED, −LEDS_SIDE (far left) to LEDS_SIDE (far right), 0 the green one. */
  led: number;
  /** The line's offset, m, positive to the pilot's right. */
  offset: number;
  /** "FAIXA N/T". */
  label: string;
}

/**
 * Where the line is from the aircraft at (x, z) with `heading` (the game's,
 * atan2(forward.x, forward.z); the pilot's right is (−cos, sin): east is −X).
 */
export function barReading(line: SwathLine | null, x: number, z: number, heading: number): BarReading | null {
  if (!line) return null;
  const across = (x - line.a.x) * line.n.x + (z - line.a.z) * line.n.z - line.d;
  if (!Number.isFinite(across) || Math.abs(across) > BAR_REACH) return null;
  const right = -Math.cos(heading) * line.n.x + Math.sin(heading) * line.n.z;
  const offset = -across * right;
  const step = Math.round(offset / LED_METRES);
  const led = Math.max(-LEDS_SIDE, Math.min(LEDS_SIDE, step));
  return { led, offset, label: L(`FAIXA ${line.band + 1}/${line.bands}`, `SWATH ${line.band + 1}/${line.bands}`) };
}

/** An LED's colour by its place: green the middle, amber the first three each side, red past them. */
export function ledColour(at: number): 'green' | 'amber' | 'red' {
  const k = Math.abs(at);
  if (k === 0) return 'green';
  return k <= 3 ? 'amber' : 'red';
}
