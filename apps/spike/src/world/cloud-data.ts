/**
 * The clouds as data: where they float in one repeating tile of sky, the puffs
 * each is made of, and the shadow map they cast. The tile repeats in x and z,
 * so the clouds and their shadows drift with the wind forever without running out.
 *
 * Pure: no Three, no DOM. The tests read it.
 */

/** A "maquete" sky (the owner's choice, 12/12): low fair-weather cumulus to fly between on a ferry. */
export const CLOUD = {
  /** The bottom of the clouds, above the airstrip, in metres. */
  base: 340,
  /** The side of the repeating tile of sky, in metres. */
  period: 8000,
  /** The shadow map's side, in pixels (31 m each). */
  map: 256,
  /** Families in a tile (a medium or big cloud and its trail of small ones), and loose small clouds. */
  families: 40,
  loose: 40,
  /** The clouds ride a little faster than the wind at the ground. */
  windFactor: 1.4,
  /** How much of the sun a cloud takes from the ground under its shadow. */
  shade: 0.62,
} as const;

export interface Puff {
  /** Offset from the cloud's centre, in metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Horizontal radius and vertical half height. */
  readonly r: number;
  readonly h: number;
}

export interface Cloud {
  /** The centre, inside the tile [0, period). */
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly puffs: readonly Puff[];
}

function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One cumulus: a flat-bottomed heap of puffs, the biggest in the middle and highest, the small ones low around it. */
function heap(x: number, z: number, radius: number, period: number, rand: () => number): Cloud {
  const puffs: Puff[] = [];
  const n = radius > 280 ? 10 + Math.floor(rand() * 5) : radius > 130 ? 6 + Math.floor(rand() * 4) : 3 + Math.floor(rand() * 3);
  const stretch = rand() * Math.PI;
  for (let k = 0; k < n; k++) {
    const middle = k === 0;
    const angle = middle ? 0 : rand() * Math.PI * 2;
    const out = middle ? 0 : (0.25 + rand() * 0.55) * radius;
    const along = Math.cos(angle) * out * 1.35;
    const across = Math.sin(angle) * out * 0.8;
    const r = (middle ? 0.62 : 0.3 + rand() * 0.25) * radius * (1 - (out / radius) * 0.35);
    const h = r * (0.55 + rand() * 0.3);
    puffs.push({
      x: along * Math.cos(stretch) - across * Math.sin(stretch),
      z: along * Math.sin(stretch) + across * Math.cos(stretch),
      // The puff's centre sits so a fifth of it hangs below the base, under the flat floor of the others.
      y: h * 0.8,
      r,
      h,
    });
  }
  const wrap = (v: number): number => ((v % period) + period) % period;
  return { x: wrap(x), z: wrap(z), radius, puffs };
}

/**
 * A tile of cumulus in families (the owner, 12/12: "as if they were drifting
 * apart"): a medium or big cloud with a trail of small ones ahead of it
 * downwind, each smaller and farther than the last, and loose small ones
 * between the families. `windFrom`: where the wind comes from, degrees
 * clockwise from the north (+Z) toward the east (−X), as `WIND_FROM` in main.ts.
 */
export function cloudLayout(seed: number, windFrom = 45, families: number = CLOUD.families, period: number = CLOUD.period, loose: number = CLOUD.loose): Cloud[] {
  const rand = random(seed);
  const clouds: Cloud[] = [];
  const from = (windFrom * Math.PI) / 180;
  for (let f = 0; f < families; f++) {
    const lead = rand() < 0.7 ? 150 + rand() * 90 : 300 + rand() * 130;
    let x = rand() * period;
    let z = rand() * period;
    clouds.push(heap(x, z, lead, period, rand));
    // Downwind, give or take: each family leans its own way.
    const heading = from + (rand() - 0.5) * 0.6;
    let dx = Math.sin(heading);
    let dz = -Math.cos(heading);
    let previous = lead;
    let radius = lead * (0.38 + rand() * 0.12);
    const trail = 2 + Math.floor(rand() * 5);
    for (let k = 0; k < trail && radius > 28; k++) {
      const gap = 30 + k * 45 + rand() * 90;
      const step = previous * 0.9 + radius + gap;
      x += dx * step;
      z += dz * step;
      // A little sideways wander, so the trail is a loose line and not a ruler.
      const side = (rand() - 0.5) * radius * 1.6;
      clouds.push(heap(x - dz * side, z + dx * side, radius, period, rand));
      const bend = (rand() - 0.5) * 0.35;
      [dx, dz] = [dx * Math.cos(bend) - dz * Math.sin(bend), dx * Math.sin(bend) + dz * Math.cos(bend)];
      previous = radius;
      radius *= 0.62 + rand() * 0.2;
    }
  }
  for (let i = 0; i < loose; i++) clouds.push(heap(rand() * period, rand() * period, 40 + rand() * 60, period, rand));
  return clouds;
}

/**
 * The shadow the tile casts straight down, as 0..255 per pixel (row by z,
 * column by x; pixel i covers x from i·period/size). Soft at the edges, as a
 * real cloud shadow is, and wrapped across the tile's sides.
 */
export function cloudShadowMap(clouds: readonly Cloud[], size: number = CLOUD.map, period: number = CLOUD.period): Uint8Array {
  const map = new Uint8Array(size * size);
  const cell = period / size;
  for (const cloud of clouds) {
    for (const puff of cloud.puffs) {
      const cx = cloud.x + puff.x;
      const cz = cloud.z + puff.z;
      // A shadow a little wider than the puff's middle and softer at the rim.
      const reach = puff.r * 1.05;
      const i0 = Math.floor((cx - reach) / cell);
      const i1 = Math.ceil((cx + reach) / cell);
      const j0 = Math.floor((cz - reach) / cell);
      const j1 = Math.ceil((cz + reach) / cell);
      for (let j = j0; j <= j1; j++) {
        const dz = (j + 0.5) * cell - cz;
        const row = ((j % size) + size) % size;
        for (let i = i0; i <= i1; i++) {
          const dx = (i + 0.5) * cell - cx;
          const d = Math.hypot(dx, dz) / reach;
          if (d >= 1) continue;
          const t = Math.min(1, Math.max(0, (1 - d) / 0.45));
          const v = Math.round(255 * t * t * (3 - 2 * t));
          const at = row * size + (((i % size) + size) % size);
          if (v > map[at]!) map[at] = v;
        }
      }
    }
  }
  return map;
}

/** The map read at a point of the tile, 0..1, blended between the four nearest pixels. */
export function sampleShadow(map: Uint8Array, size: number, period: number, x: number, z: number): number {
  const u = (x / period) * size - 0.5;
  const v = (z / period) * size - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fx = u - i;
  const fz = v - j;
  const at = (a: number, b: number): number => map[(((b % size) + size) % size) * size + (((a % size) + size) % size)]! / 255;
  const top = at(i, j) * (1 - fx) + at(i + 1, j) * fx;
  const bottom = at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx;
  return top * (1 - fz) + bottom * fz;
}

/** Wraps a coordinate into [-period/2, period/2) around a centre: the copy of a cloud nearest the camera. */
export function nearestCopy(value: number, centre: number, period: number): number {
  const d = value - centre;
  return centre + d - Math.round(d / period) * period;
}
