/**
 * The saved game: three slots in localStorage, each a polaroid on the
 * clipboard's SALVAR tab. A slot keeps what the world needs to be put back
 * as it was: the aircraft's conservation, the contract and its talhões'
 * coverage, where the aircraft is and where it points, on the ground or in
 * the air, and when it was saved. Money, debt and food have their fields,
 * empty until the game has them.
 *
 * The coverage is the dose raster cut to the contract's talhões (and a margin
 * for the drift), run-length coded: a few kilobytes, not the 4 MB raster.
 *
 * Pure: no Three, no DOM. The storage is passed in, so it runs in the tests.
 */

export const SAVE_SLOTS = 3;
export const SAVE_KEY = 'brasas.save';
export const SAVE_VERSION = 1;
/** The game saved by itself each morning (and at a new game): CONTINUAR reads it with the slots. */
export const AUTO_KEY = 'brasas.auto';

/** A cut of the coverage raster: cells [ix0, ix0 + w) × [iz0, iz0 + h), run-length coded. */
export interface CoverageCut {
  ix0: number;
  iz0: number;
  w: number;
  h: number;
  /** Pairs of (count, value), base64. */
  runs: string;
}

export interface SaveState {
  version: number;
  /** When it was saved, ISO 8601. */
  savedAt: string;
  conservation: number;
  contract: number;
  /** The campaign's mission, once there is one. */
  mission: string | null;
  coverage: CoverageCut;
  /** The score's counts the raster does not hold: the product lost to drift is in them. */
  counts: { inside: number; outside: number; sensitive: number };
  aircraft: { x: number; y: number; z: number; heading: number; onGround: boolean; speed: number };
  tanks: { fuel: number; calda: number };
  money: number | null;
  debt: number | null;
  /** The whole ledger (game/economy.ts); money and debt above repeat its cash and debt. */
  ledger?: import('./economy').Ledger;
  /** The campaign (game/campaign.ts): the mission, the licence, the hours in the air. */
  campaign?: import('./campaign').Campaign;
  food: number | null;
  /** The polaroid's picture, a small JPEG data URL. */
  thumbnail: string;
  /** What a landing off the strip broke, for the workshop (game/ground.ts, Damage). */
  damage?: string[];
  /** The day and its clock, minutes since midnight. */
  day?: { number: number; minutes: number };
}

/** The little the slots need of a Storage: localStorage, or a map in the tests. */
export interface SlotStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (let index = 0; index < bytes.length; index += 1) text += String.fromCharCode(bytes[index]!);
  return btoa(text);
}

function fromBase64(text: string): Uint8Array {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

/** Cuts and codes a rectangle of a `size` × `size` raster. */
export function cutCoverage(data: Uint8Array, size: number, ix0: number, iz0: number, w: number, h: number): CoverageCut {
  const pairs: number[] = [];
  let value = -1;
  let count = 0;
  for (let iz = iz0; iz < iz0 + h; iz += 1) {
    for (let ix = ix0; ix < ix0 + w; ix += 1) {
      const next = data[iz * size + ix] ?? 0;
      if (next === value && count < 255) count += 1;
      else {
        if (count > 0) pairs.push(count, value);
        value = next;
        count = 1;
      }
    }
  }
  if (count > 0) pairs.push(count, value);
  return { ix0, iz0, w, h, runs: toBase64(Uint8Array.from(pairs)) };
}

/** Writes a cut back into a raster; calls `visit(index, value)` for each cell, in order. */
export function pasteCoverage(cut: CoverageCut, size: number, visit: (index: number, value: number) => void): void {
  const pairs = fromBase64(cut.runs);
  let cell = 0;
  for (let at = 0; at + 1 < pairs.length; at += 2) {
    const count = pairs[at]!;
    const value = pairs[at + 1]!;
    for (let index = 0; index < count && cell < cut.w * cut.h; index += 1, cell += 1) {
      const ix = cut.ix0 + (cell % cut.w);
      const iz = cut.iz0 + Math.floor(cell / cut.w);
      visit(iz * size + ix, value);
    }
  }
}

/** The cells to keep for some talhões: their outline's box, `margin` m wider, in a grid of `cell` m from −`half`. */
export function contractBox(
  outlines: readonly (readonly { x: number; z: number }[])[],
  size: number,
  half: number,
  cell: number,
  margin = 60,
): { ix0: number; iz0: number; w: number; h: number } {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const points of outlines) {
    for (const p of points) {
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      z0 = Math.min(z0, p.z);
      z1 = Math.max(z1, p.z);
    }
  }
  if (!Number.isFinite(x0)) return { ix0: 0, iz0: 0, w: 0, h: 0 };
  const to = (v: number): number => Math.max(0, Math.min(size - 1, Math.floor((v + half) / cell)));
  const ix0 = to(x0 - margin);
  const iz0 = to(z0 - margin);
  return { ix0, iz0, w: to(x1 + margin) - ix0 + 1, h: to(z1 + margin) - iz0 + 1 };
}

/**
 * Whether a stored value is a save this version can put back: the fields the load reads,
 * numbers that are numbers. A broken or half-written save reads as empty instead of
 * loading NaN into the world (14/12).
 */
export function isSave(value: unknown): value is SaveState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<SaveState>;
  const finite = (n: unknown): boolean => typeof n === 'number' && Number.isFinite(n);
  const a = s.aircraft;
  const c = s.coverage;
  return (
    s.version === SAVE_VERSION &&
    typeof s.savedAt === 'string' &&
    finite(s.conservation) &&
    finite(s.contract) &&
    !!a && finite(a.x) && finite(a.y) && finite(a.z) && finite(a.heading) && finite(a.speed) &&
    !!s.tanks && finite(s.tanks.fuel) && finite(s.tanks.calda) &&
    !!c && finite(c.ix0) && finite(c.iz0) && finite(c.w) && finite(c.h) && typeof c.runs === 'string' &&
    !!s.counts && finite(s.counts.inside) && finite(s.counts.outside) && finite(s.counts.sensitive) &&
    (s.day === undefined || (finite(s.day.number) && finite(s.day.minutes)))
  );
}

/** The three slots, as stored: an empty slot is null. A broken store reads as empty. */
export function readSlots(storage: SlotStorage | null): (SaveState | null)[] {
  const empty = Array.from({ length: SAVE_SLOTS }, () => null);
  if (!storage) return empty;
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return empty;
    return empty.map((_, index) => {
      const slot = parsed[index] as SaveState | null | undefined;
      return isSave(slot) ? slot : null;
    });
  } catch {
    return empty;
  }
}

/** Puts `state` in slot `index` (0..2); false if the store refused it (full, or none). */
export function writeSlot(storage: SlotStorage | null, index: number, state: SaveState): boolean {
  if (!storage || index < 0 || index >= SAVE_SLOTS) return false;
  const slots = readSlots(storage);
  slots[index] = state;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(slots));
    return true;
  } catch {
    return false;
  }
}

/** The date on the polaroid's strip, and the line under it: dd/mm/aa, and hh:mm. */
export function polaroidDate(iso: string): { day: string; time: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { day: '--/--/--', time: '--:--' };
  const two = (n: number): string => String(n).padStart(2, '0');
  return {
    day: `${two(date.getDate())}/${two(date.getMonth() + 1)}/${two(date.getFullYear() % 100)}`,
    time: `${two(date.getHours())}:${two(date.getMinutes())}`,
  };
}

/** Empties slot `index`; false if the store refused it. */
export function eraseSlot(storage: SlotStorage | null, index: number): boolean {
  if (!storage || index < 0 || index >= SAVE_SLOTS) return false;
  const slots = readSlots(storage);
  slots[index] = null;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(slots));
    return true;
  } catch {
    return false;
  }
}

/** The game saved by itself, or null (none, broken, or of another version). */
export function readAuto(storage: SlotStorage | null): SaveState | null {
  if (!storage) return null;
  try {
    const parsed = JSON.parse(storage.getItem(AUTO_KEY) ?? 'null') as unknown;
    return isSave(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Saves `state` as the game saved by itself; false if the store refused it. */
export function writeAuto(storage: SlotStorage | null, state: SaveState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(AUTO_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** The newest of the slots and the game saved by itself: what CONTINUAR loads. */
export function latestSave(storage: SlotStorage | null): SaveState | null {
  let best: SaveState | null = null;
  for (const state of [...readSlots(storage), readAuto(storage)]) {
    if (state && (!best || state.savedAt > best.savedAt)) best = state;
  }
  return best;
}
