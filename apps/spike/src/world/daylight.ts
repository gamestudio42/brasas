/**
 * The day passing (the owner's weather plan, 12/12): where the sun is, the
 * colour of its light, the sky and the haze, from the game clock. A fresh,
 * humid morning with a warm low sun and a thicker haze; a white, dry noon with
 * the sun high to the north; a golden afternoon. The humidity also says how
 * long the spray's mist hangs: long in the morning, short at noon.
 *
 * Pure: no Three, no DOM. The tests read it.
 */

export interface Daylight {
  /** Toward the sun, unit length, in the world's axes (north +Z, east −X, up +Y). */
  readonly sun: { readonly x: number; readonly y: number; readonly z: number };
  readonly sunColour: number;
  readonly sunIntensity: number;
  /** The sky's fill (the hemisphere light). */
  readonly fill: number;
  /** The haze: the fog's colour (also the sky's horizon) and its density. */
  readonly haze: number;
  readonly hazeDensity: number;
  readonly zenith: number;
  readonly glow: number;
  /** 0 dry .. 1 wet air. */
  readonly humidity: number;
}

interface Key {
  readonly minute: number;
  readonly sunColour: number;
  readonly sunIntensity: number;
  readonly fill: number;
  readonly haze: number;
  readonly hazeDensity: number;
  readonly zenith: number;
  readonly glow: number;
  readonly humidity: number;
}

/** The look of the hours, blended between. The noon row is the game's old fixed light. */
const KEYS: readonly Key[] = [
  { minute: 6 * 60, sunColour: 0xffc58e, sunIntensity: 2.4, fill: 0.62, haze: 0xe8dccb, hazeDensity: 0.00048, zenith: 0x7396c2, glow: 0xffae6a, humidity: 0.92 },
  { minute: 8 * 60, sunColour: 0xffdcb2, sunIntensity: 2.7, fill: 0.6, haze: 0xdadfd8, hazeDensity: 0.00042, zenith: 0x588ac4, glow: 0xffd3a0, humidity: 0.75 },
  { minute: 11 * 60, sunColour: 0xffeccf, sunIntensity: 2.9, fill: 0.62, haze: 0xd8ddd8, hazeDensity: 0.00033, zenith: 0x4a84c2, glow: 0xffe6bc, humidity: 0.42 },
  { minute: 13 * 60, sunColour: 0xfff1dc, sunIntensity: 3.0, fill: 0.64, haze: 0xdfe0da, hazeDensity: 0.0003, zenith: 0x4b86c4, glow: 0xfff0d2, humidity: 0.32 },
  { minute: 15 * 60, sunColour: 0xffdcae, sunIntensity: 2.7, fill: 0.58, haze: 0xe0d8c6, hazeDensity: 0.00033, zenith: 0x4f83bd, glow: 0xffca8c, humidity: 0.45 },
  // The evening (owner, 19/12): at 16:00 the sun is already low, it sets about 16:40 and by 18:00 it is night.
  { minute: 16 * 60, sunColour: 0xffb874, sunIntensity: 2.4, fill: 0.54, haze: 0xe8cfae, hazeDensity: 0.0004, zenith: 0x5a7cb0, glow: 0xff9c52, humidity: 0.6 },
  { minute: 16 * 60 + 40, sunColour: 0xff8a4a, sunIntensity: 1.5, fill: 0.44, haze: 0xd9a07c, hazeDensity: 0.00042, zenith: 0x4a5f8f, glow: 0xff7038, humidity: 0.66 },
  { minute: 17 * 60 + 15, sunColour: 0xc87a8a, sunIntensity: 0.55, fill: 0.3, haze: 0x6e5a6c, hazeDensity: 0.00044, zenith: 0x2a3560, glow: 0xa8506a, humidity: 0.74 },
  { minute: 18 * 60, sunColour: 0x8fa6d8, sunIntensity: 0.14, fill: 0.16, haze: 0x1d2338, hazeDensity: 0.00046, zenith: 0x0b1126, glow: 0x1d2338, humidity: 0.82 },
];

/**
 * The game's day is shorter than the sun's (owner, 19/12): the sun comes up behind the hills east of the
 * strip at 6:00 (about 2° up), is low and golden at 16:00 and sets about 16:40; by 18:00 it is night.
 * The game's minute to the sun's (solar) minute, a straight line through those two.
 */
export function solarMinute(minute: number): number {
  return 377 + (minute - 6 * 60) * 1.0872;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function lerpColour(a: number, b: number, t: number): number {
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return (r << 16) | (g << 8) | bl;
}

/**
 * Toward the sun at a minute of the day: Santa Brasa is at about 15° S, and
 * in September the sun is a little north of the equator (declination ~8°),
 * so at noon it stands about 67° up, to the north. `maxElevation` (degrees)
 * holds it lower for the pixel look, whose relief reads only in a raking light.
 */
export function sunAt(minute: number, declination = 8, maxElevation = 90, latitude = -15, lowestDegrees = 12): { x: number; y: number; z: number } {
  const rad = Math.PI / 180;
  const h = ((minute / 60 - 12) * 15) * rad;
  const phi = latitude * rad;
  const delta = declination * rad;
  const east = -Math.cos(delta) * Math.sin(h);
  const north = Math.cos(phi) * Math.sin(delta) - Math.sin(phi) * Math.cos(delta) * Math.cos(h);
  // Never under 12° by default: lower, the flat land goes dark in the pixel look. The day's light (daylightAt)
  // goes down to 2° and darkens with the evening's colours instead.
  const lowest = Math.sin(lowestDegrees * rad);
  const highest = Math.sin(maxElevation * rad);
  const up = Math.min(Math.max(Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(h), lowest), highest);
  // Keep the bearing, put the height where it was held.
  const flat = Math.hypot(east, north) || 1;
  const across = Math.sqrt(1 - up * up);
  return { x: (-east / flat) * across, y: up, z: (north / flat) * across };
}

export function daylightAt(minute: number, options: { declination?: number; maxElevation?: number } = {}): Daylight {
  const first = KEYS[0]!;
  const last = KEYS[KEYS.length - 1]!;
  let a = first;
  let b = first;
  let t = 0;
  if (minute >= last.minute) {
    a = b = last;
  } else if (minute > first.minute) {
    for (let i = 1; i < KEYS.length; i++) {
      if (minute <= KEYS[i]!.minute) {
        a = KEYS[i - 1]!;
        b = KEYS[i]!;
        t = (minute - a.minute) / (b.minute - a.minute);
        break;
      }
    }
  }
  const s = t * t * (3 - 2 * t);
  return {
    sun: sunAt(solarMinute(minute), options.declination, options.maxElevation, -15, 2),
    sunColour: lerpColour(a.sunColour, b.sunColour, s),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, s),
    fill: lerp(a.fill, b.fill, s),
    haze: lerpColour(a.haze, b.haze, s),
    hazeDensity: lerp(a.hazeDensity, b.hazeDensity, s),
    zenith: lerpColour(a.zenith, b.zenith, s),
    glow: lerpColour(a.glow, b.glow, s),
    humidity: lerp(a.humidity, b.humidity, s),
  };
}

/**
 * How long the spray's mist lasts, as a share of its longest (75 s on
 * average): all of it in a wet morning, about 40 % (30 s) in a dry noon.
 */
export function mistLife(humidity: number): number {
  const wet = Math.min(1, Math.max(0, (humidity - 0.3) / 0.6));
  return 0.38 + 0.62 * wet;
}
