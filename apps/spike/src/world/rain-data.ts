/**
 * The afternoon showers (the owner's weather plan, 12/12): on most days, after
 * lunch, two or three of the big clouds darken and rain, a grey curtain under
 * each that drifts with the wind; the player flies round it or waits for it
 * to pass. Which clouds and when come from the day's number, so a day is the
 * same if it is played again, and no two days alike.
 *
 * Pure: no Three, no DOM. The tests read it.
 */
import type { Cloud } from './cloud-data';

export interface Shower {
  /** The cloud that rains, by its index in the layout. */
  readonly cloud: number;
  /** Minutes of the day: it builds from `start`, rains hardest from `start + 20`, and is gone at `end`. */
  readonly start: number;
  readonly end: number;
  /** The curtain's radius, m: most of the cloud's. */
  readonly radius: number;
}

/** No shower before this, nor ending after the day. */
export const SHOWERS = {
  earliest: 12 * 60 + 30,
  latest: 16 * 60 + 30,
  /** Minutes to build up, and to die away. */
  build: 20,
  fade: 25,
  /** One day in this many has no shower at all (a dry spell). */
  dryOneIn: 4,
} as const;

function random(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The odds of a day's showers: the chance of any, and how many (world/weather.ts sets them by the season). */
export interface ShowerOdds {
  readonly chance: number;
  readonly least: number;
  readonly most: number;
}
/** Without a season: three days in four, one to three showers. */
export const USUAL_SHOWERS: ShowerOdds = { chance: 1 - 1 / SHOWERS.dryOneIn, least: 1, most: 3 };

/** The day's showers, from its number: 0 on a dry day, else `least` to `most`, from the biggest clouds. */
export function showersFor(day: number, clouds: readonly Cloud[], odds: ShowerOdds = USUAL_SHOWERS): Shower[] {
  const rand = random(day + 77);
  if (rand() >= odds.chance) return [];
  const big = clouds.map((cloud, index) => ({ cloud, index })).filter(({ cloud }) => cloud.radius >= 200);
  const count = Math.min(big.length, odds.least + Math.floor(rand() * (odds.most - odds.least + 1)));
  const showers: Shower[] = [];
  for (let k = 0; k < count; k++) {
    const pick = big.splice(Math.floor(rand() * big.length), 1)[0]!;
    const length = 50 + rand() * 50;
    const start = SHOWERS.earliest + rand() * (SHOWERS.latest - SHOWERS.earliest - length);
    showers.push({ cloud: pick.index, start, end: start + length, radius: pick.cloud.radius * 0.8 });
  }
  return showers;
}

/** How hard a shower rains at a minute, 0..1. */
export function showerStrength(shower: Shower, minute: number): number {
  if (minute <= shower.start || minute >= shower.end) return 0;
  const up = Math.min(1, (minute - shower.start) / SHOWERS.build);
  const down = Math.min(1, (shower.end - minute) / SHOWERS.fade);
  const t = Math.min(up, down);
  return t * t * (3 - 2 * t);
}

/** How much rain falls at a point `distance` m from the curtain's centre, for a shower raining `strength`. */
export function rainAround(distance: number, radius: number, strength: number): number {
  if (strength <= 0 || distance >= radius) return 0;
  const edge = Math.min(1, (radius - distance) / (radius * 0.3));
  return strength * edge * edge * (3 - 2 * edge);
}

/**
 * What a spray pass lays in the rain, as a share of its dose: part of the
 * product is washed off before it dries (the owner: it pays less, nothing
 * already applied is lost).
 */
export function washedDose(rain: number): number {
  return 1 - 0.55 * Math.min(1, Math.max(0, rain));
}
