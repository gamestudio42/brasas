/**
 * The parts (docs/jogo/campanha-longa.md, 2): what changes the way the
 * aircraft flies, always with a trade. The overhauls bring the Seriema back;
 * these make it another aircraft.
 *
 * - The catalogue, Bilé's shelves: six new parts, dear, one of each kind on
 *   the aircraft. The one taken off goes to the hangar's shelf and can go back on.
 * - The scrapyard, out the back: the same parts used, at 40%, each with a
 *   hidden defect (it burns more, it fails some days, it lasts one season).
 *   It opens only after screen 10 (Dona Dulce's secret): before it Seu Ozias
 *   will not have Bilé's junk on the aircraft. After it, for R$ 100 he opens
 *   the part and tells the defect before fitting it.
 * - The orders, the notebook on the wall: what Bilé sends for from São Paulo
 *   on the bus, paid at once, here in 2 or 3 days. The rare parts come only so.
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
import { L } from './lang.ts';

export type Slot = 'tanque' | 'bicos' | 'motor' | 'helice' | 'farol' | 'radioalt' | 'radio';
export type PartId = 'tanque-grande' | 'bicos-leque' | 'bicos-gota' | 'motor-envenenado' | 'helice-nova' | 'farol' | 'radioaltimetro' | 'radio-vhf';
/** A used part's hidden defect: it burns more fuel, it fails some days, it lasts one season. */
export type Defect = 'gasta' | 'falha' | 'dura';

export interface Part {
  id: PartId;
  slot: Slot;
  name: string;
  gain: string;
  loss: string;
  price: number;
  /** Only by order, from São Paulo: the days the bus takes. */
  lead?: number;
}

export const PARTS: readonly Part[] = [
  { id: 'tanque-grande', slot: 'tanque', name: L('TANQUE GRANDE', 'BIG HOPPER'), gain: L('30% MAIS CALDA', '30% MORE MIX'), loss: L('MAIS PESADO CHEIO', 'HEAVIER WHEN FULL'), price: 4000 },
  { id: 'bicos-leque', slot: 'bicos', name: L('BICOS JATO LEQUE', 'FAN-JET NOZZLES'), gain: L('FAIXA 15% MAIS LARGA', 'SWATH 15% WIDER'), loss: L('DERIVA MAIS', 'MORE DRIFT'), price: 2500 },
  { id: 'bicos-gota', slot: 'bicos', name: L('BICOS GOTA GROSSA', 'COARSE-DROP NOZZLES'), gain: L('QUASE SEM DERIVA', 'ALMOST NO DRIFT'), loss: L('FAIXA MAIS ESTREITA', 'NARROWER SWATH'), price: 2500 },
  { id: 'motor-envenenado', slot: 'motor', name: L('MOTOR ENVENENADO', 'SOUPED-UP ENGINE'), gain: L('SOBE E ACELERA MELHOR', 'CLIMBS AND PULLS BETTER'), loss: L('25% MAIS COMBUSTÍVEL', '25% MORE FUEL'), price: 6000 },
  { id: 'helice-nova', slot: 'helice', name: L('HÉLICE BALANCEADA', 'BALANCED PROPELLER'), gain: L('DECOLA CURTO, MAIS QUIETA', 'SHORT TAKEOFF, QUIETER'), loss: L('NADA', 'NOTHING'), price: 3000 },
  { id: 'farol', slot: 'farol', name: L('FAROL DE POUSO', 'LANDING LIGHT'), gain: L('VOA ATÉ AS 18:00', 'FLY UNTIL 18:00'), loss: L('NADA', 'NOTHING'), price: 1800 },
  { id: 'radioaltimetro', slot: 'radioalt', name: L('RADIOALTÍMETRO', 'RADAR ALTIMETER'), gain: L('A ALTURA EXATA NA RÉGUA', 'THE EXACT HEIGHT ON THE RULE'), loss: L('NADA', 'NOTHING'), price: 5000, lead: 3 },
  { id: 'radio-vhf', slot: 'radio', name: L('RÁDIO VHF', 'VHF RADIO'), gain: L('A COOPERATIVA PAGA NA HORA', 'THE CO-OP PAYS AT ONCE'), loss: L('NADA', 'NOTHING'), price: 3500, lead: 2 },
];

/** Bilé's shelves: the six new parts. */
export const CATALOG: readonly Part[] = PARTS.filter((part) => !part.lead);
/** The orders' notebook: the parts that come only from São Paulo. */
export const RARE: readonly Part[] = PARTS.filter((part) => part.lead);

/** A used part costs this share of a new one. */
export const USED_SHARE = 0.4;
/** Seu Ozias opens a used part and says its defect. */
export const CHECK_PRICE = 100;
/** A part that lasts one season breaks after this many days on the aircraft. */
export const SEASON_LIFE = 35;
/** The scrapyard's heap changes every week; three parts on the table. */
const SCRAP_WEEK = 7;
const SCRAP_OFFERS = 3;

export const DEFECT_NAMES: Record<Defect, string> = {
  gasta: L('GASTA MAIS COMBUSTÍVEL', 'BURNS MORE FUEL'),
  falha: L('FALHA ALGUNS DIAS', 'FAILS SOME DAYS'),
  dura: L('DURA UMA SAFRA', 'LASTS ONE SEASON'),
};
const DEFECTS: readonly Defect[] = ['gasta', 'falha', 'dura'];

export interface OwnedPart {
  id: PartId;
  used: boolean;
  defect: Defect | null;
  /** Seu Ozias has told the defect. */
  known: boolean;
  /** On the aircraft (else on the hangar's shelf). */
  fitted: boolean;
  /** The day it went on the aircraft (a part that lasts one season counts from it). */
  since: number;
  /** The big hopper is built into one plane of the fleet (game/fleet.ts): its index, once fitted. */
  plane?: number;
}

export interface PartOrder {
  id: PartId;
  /** The day it comes on the bus. */
  arrives: number;
}

export interface PartsState {
  owned: OwnedPart[];
  orders: PartOrder[];
  /** The scrapyard's offers already bought ("week:id"). */
  taken: string[];
}

export interface ScrapOffer {
  key: string;
  id: PartId;
  price: number;
  defect: Defect;
}

/** What the parts on the aircraft do today: multipliers (1 is none) and switches. */
export interface Tuning {
  /** The hopper's size: the mix lasts longer, and the load weighs more. */
  capacity: number;
  /** The engine's pull and the climb. */
  power: number;
  climb: number;
  /** Fuel burned. */
  fuel: number;
  /** The swath's width and what the wind takes of it. */
  width: number;
  drift: number;
  /** Minutes the day's flying goes on past 16:20. */
  later: number;
  /** The engine's loudness. */
  loudness: number;
  radioalt: boolean;
  vhf: boolean;
}

export const NO_TUNING: Tuning = { capacity: 1, power: 1, climb: 1, fuel: 1, width: 1, drift: 1, later: 0, loudness: 1, radioalt: false, vhf: false };

export const partOf = (id: PartId): Part => PARTS.find((part) => part.id === id)!;

export function newParts(): PartsState {
  return { owned: [], orders: [], taken: [] };
}

const isPart = (id: unknown): id is PartId => typeof id === 'string' && PARTS.some((part) => part.id === id);

/** The parts read back from a save (none in a save from before them). */
export function readParts(value: unknown): PartsState {
  if (!value || typeof value !== 'object') return newParts();
  const raw = value as Partial<PartsState>;
  const owned = Array.isArray(raw.owned)
    ? raw.owned
        .filter((one): one is OwnedPart => !!one && typeof one === 'object' && isPart((one as OwnedPart).id))
        .map((one) => ({
          id: one.id,
          used: one.used === true,
          defect: DEFECTS.includes(one.defect as Defect) ? (one.defect as Defect) : null,
          known: one.known === true,
          fitted: one.fitted === true,
          since: Number.isFinite(one.since) ? one.since : 1,
          ...(Number.isInteger(one.plane) ? { plane: one.plane } : {}),
        }))
    : [];
  // One of each kind on the aircraft, whatever the save says.
  const slots = new Set<Slot>();
  for (const one of owned) {
    if (!one.fitted) continue;
    const slot = partOf(one.id).slot;
    if (slots.has(slot)) one.fitted = false;
    slots.add(slot);
  }
  const orders = Array.isArray(raw.orders) ? raw.orders.filter((one): one is PartOrder => !!one && isPart(one.id) && Number.isFinite(one.arrives)) : [];
  const taken = Array.isArray(raw.taken) ? raw.taken.filter((key): key is string => typeof key === 'string') : [];
  return { owned, orders, taken };
}

/** A small, steady hash: the same day and part give the same roll. */
function roll(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const char of parts.join('|')) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** Puts the part at `index` on the aircraft; the one of its kind goes to the shelf. */
export function fit(state: PartsState, index: number, day: number): void {
  const part = state.owned[index];
  if (!part) return;
  const slot = partOf(part.id).slot;
  for (const other of state.owned) if (other.fitted && partOf(other.id).slot === slot) other.fitted = false;
  part.fitted = true;
  // A part that lasts a season counts it from the day it was bought: off and on again, the season goes on (QA 0.3.0).
  if (part.defect !== 'dura') part.since = day;
}

/** Takes the part at `index` off, to the hangar's shelf. */
export function unfit(state: PartsState, index: number): void {
  const part = state.owned[index];
  if (part) part.fitted = false;
}

/** A new part bought: on the aircraft at once. */
export function buyNew(state: PartsState, id: PartId, day: number): OwnedPart {
  state.owned.push({ id, used: false, defect: null, known: true, fitted: false, since: day });
  fit(state, state.owned.length - 1, day);
  return state.owned[state.owned.length - 1]!;
}

/** The scrapyard's table this week: three of the catalogue's parts, used, each with its defect. */
export function scrapOffers(state: PartsState, day: number): ScrapOffer[] {
  const week = Math.floor((day - 1) / SCRAP_WEEK);
  const pool = CATALOG.map((part) => ({ part, r: roll('sucata', week, part.id) })).sort((a, b) => a.r - b.r);
  return pool
    .slice(0, SCRAP_OFFERS)
    .map(({ part }) => ({
      key: `${week}:${part.id}`,
      id: part.id,
      price: Math.round((part.price * USED_SHARE) / 10) * 10,
      defect: DEFECTS[Math.floor(roll('defeito', week, part.id) * DEFECTS.length)]!,
    }))
    .filter((offer) => !state.taken.includes(offer.key));
}

/** A used part bought (its defect told if Seu Ozias looked): on the aircraft at once. */
export function buyUsed(state: PartsState, offer: ScrapOffer, day: number, checked: boolean): OwnedPart {
  state.taken.push(offer.key);
  state.owned.push({ id: offer.id, used: true, defect: offer.defect, known: checked, fitted: false, since: day });
  fit(state, state.owned.length - 1, day);
  return state.owned[state.owned.length - 1]!;
}

/** A rare part ordered today: the day it comes. */
export function order(state: PartsState, id: PartId, day: number): PartOrder {
  const placed = { id, arrives: day + (partOf(id).lead ?? 2) };
  state.orders.push(placed);
  return placed;
}

/** Whether a part is on its way. */
export const onOrder = (state: PartsState, id: PartId): PartOrder | undefined => state.orders.find((one) => one.id === id);

/**
 * The morning's news: the orders the bus brought (on the aircraft, if
 * nothing of their kind is) and the parts that lasted their season (gone).
 */
export function morning(state: PartsState, day: number): { came: PartId[]; broke: PartId[] } {
  const came: PartId[] = [];
  state.orders = state.orders.filter((one) => {
    if (one.arrives > day) return true;
    state.owned.push({ id: one.id, used: false, defect: null, known: true, fitted: false, since: day });
    const slot = partOf(one.id).slot;
    if (!state.owned.some((other) => other.fitted && partOf(other.id).slot === slot)) fit(state, state.owned.length - 1, day);
    came.push(one.id);
    return false;
  });
  const broke: PartId[] = [];
  state.owned = state.owned.filter((one) => {
    if (one.defect !== 'dura' || !one.fitted || day - one.since < SEASON_LIFE) return true;
    broke.push(one.id);
    return false;
  });
  return { came, broke };
}

/** A part that fails some days: today is one of them (one in four). */
export const failsToday = (part: OwnedPart, day: number): boolean => part.defect === 'falha' && roll('falha', day, part.id, part.since) < 0.25;

/** What the parts on the aircraft do today. */
export function tuningOf(state: PartsState, day: number): Tuning {
  const t: Tuning = { ...NO_TUNING };
  for (const part of state.owned) {
    if (!part.fitted) continue;
    if (part.defect === 'gasta') t.fuel *= 1.15;
    if (failsToday(part, day)) continue;
    switch (part.id) {
      case 'tanque-grande':
        t.capacity = 1.3;
        break;
      case 'bicos-leque':
        t.width = 1.15;
        t.drift = 1.6;
        break;
      case 'bicos-gota':
        t.width = 0.9;
        t.drift = 0.25;
        break;
      case 'motor-envenenado':
        t.power *= 1.15;
        t.climb *= 1.2;
        t.fuel *= 1.25;
        break;
      case 'helice-nova':
        t.power *= 1.06;
        t.loudness = 0.7;
        break;
      case 'farol':
        t.later = 100;
        break;
      case 'radioaltimetro':
        t.radioalt = true;
        break;
      case 'radio-vhf':
        t.vhf = true;
        break;
    }
  }
  return t;
}

/** The parts failing today, by name (the morning's toast). */
export function failingToday(state: PartsState, day: number): string[] {
  return state.owned.filter((part) => part.fitted && failsToday(part, day)).map((part) => partOf(part.id).name);
}

/** The catalogue, the scrapyard and the orders open with the end of act 1 (screen 10), or the second season. */
export function shopOpen(seen: readonly number[], season: number): boolean {
  return seen.includes(10) || season >= 2;
}

/** The scrapyard only after Dona Dulce's secret: before it, Seu Ozias says no. */
export const scrapOpen = (seen: readonly number[]): boolean => seen.includes(10);
