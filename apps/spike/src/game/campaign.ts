import { boostAfter, readBoost, type Boost } from './meals.ts';
import { newParts, readParts, type PartsState } from './parts.ts';
import { newFleet, readFleet, readModel, type FleetState, type ModelId } from './fleet.ts';
import { readPoints } from './reputation.ts';

/**
 * The campaign: who plays, the mission, and the pilot's licence.
 *
 * Juvenal Brasa is the player. His name is here, in PLAYER, so it changes in
 * one place; the lines of the photo-novel and the licence read it.
 *
 * Mission 1, "Teste de contratação": a new aircraft (stage 3) on Kaminski's
 * T1. When the contract is done (90%), Dona Dulce has her answer; back at
 * Aero Brasa the photo-novel hands him the licence and the old aircraft,
 * lent, at stage 0. From there on the game is free (mission 'livre').
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
export const PLAYER = {
  /** As the licence writes it. */
  name: 'JUVENAL BRASA',
  /** As the others call him. */
  first: 'JUVENAL',
} as const;

/** The licence's number: a registration of Aero Brasa's own, nothing official. */
export const REGISTRATION = 'AB-0427';
/** The model the licence authorises. */
export const AIRCRAFT_MODEL = 'CARCARÁ SERIEMA 260';
/** The stage the hiring test flies, and the one lent after it. */
export const TEST_STAGE = 3;
export const LENT_STAGE = 0;

/** Day 1 of the game: Santa Brasa do Chapadão, September 1986. */
export const GAME_START = { year: 1986, month: 9, day: 1 } as const;
/** Juvenal's age on day 1. */
export const PLAYER_AGE = 50;

/**
 * The compressed calendar (the owner, 12/12): each day played is that week's
 * day of work, so the calendar turns a week a day and a season, September to
 * April, is 35 days played. After it the off-season (docs/jogo/campanha-longa.md):
 * 6 days of 3 weeks each, May to mid-August, and the next season starts on
 * 1 September of the next year. A year of the game is 41 days played.
 */
export const DAYS_PER_TURN = 7;
/** The days played in a season (September to late April) and in the off-season after it. */
export const SEASON_DAYS = 35;
export const OFF_SEASON_DAYS = 6;
/** An off-season day stands for three weeks. */
export const OFF_SEASON_TURN = 21;
export const YEAR_DAYS = SEASON_DAYS + OFF_SEASON_DAYS;

/** Where game day `n` falls: the season (1 = 1986/87), and whether it is the off-season. */
export function seasonOf(n: number): { season: number; offSeason: boolean; dayInSeason: number } {
  const k = Math.max(0, Math.floor(n) - 1);
  const season = Math.floor(k / YEAR_DAYS) + 1;
  const at = k % YEAR_DAYS;
  return at < SEASON_DAYS ? { season, offSeason: false, dayInSeason: at + 1 } : { season, offSeason: true, dayInSeason: at - SEASON_DAYS + 1 };
}

/** The first day of season `season`'s off-season, and of the season itself. */
export function offSeasonStart(season: number): number {
  return (season - 1) * YEAR_DAYS + SEASON_DAYS + 1;
}
export function seasonStart(season: number): number {
  return (season - 1) * YEAR_DAYS + 1;
}

/** The date of game day `n`, from 01/09/1986. */
export function gameDate(n: number): { year: number; month: number; day: number } {
  const { season, offSeason, dayInSeason } = seasonOf(n);
  const year = GAME_START.year + season - 1;
  const date = offSeason
    ? new Date(Date.UTC(year + 1, 4, 1 + (dayInSeason - 1) * OFF_SEASON_TURN))
    : new Date(Date.UTC(year, GAME_START.month - 1, GAME_START.day + (dayInSeason - 1) * DAYS_PER_TURN));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** The game's day `n` (1 = the first) on the calendar: "01/09/1986". */
export function calendarDate(n: number): string {
  const date = gameDate(n);
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${two(date.day)}/${two(date.month)}/${date.year}`;
}

export type Mission = 'teste' | 'livre';

export interface Campaign {
  mission: Mission;
  /** The hiring test's contract done: the licence waits at the base. */
  passed: boolean;
  /** The licence handed over (the clipboard's PILOTO tab shows it). */
  licence: boolean;
  /** Time in the air, seconds. */
  flightSeconds: number;
  /** The photo-novel's screens already played (game/story.ts). */
  seen: number[];
  /** Dona Dulce's letters already read. */
  letters: number[];
  /** The contracts done in this round of orders, by their index in CONTRACTS (map-mvp.ts). */
  done: number[];
  /** The days without flying already told (game/off-days.ts keys: "oficina-1986-14"). */
  offDays: string[];
  /** Tonight's dinner so far (game/meals.ts). */
  ate: 'nada' | 'simples' | 'do-dia';
  /** He chose to sleep without dinner. */
  hungry: boolean;
  /** Today's boost, from last night's dinner, or the hungry night's penalty. */
  boost: Boost | null;
  /** What happened that act 2's screens wait on (game/story.ts): 'arlindo-pagou'. */
  milestones: string[];
  /** The parts bought, on the aircraft or on the shelf, and those on order (game/parts.ts). */
  parts: PartsState;
  /** The model he flies (game/fleet.ts): the Seriema until the fleet grows. */
  model: ModelId;
  /** The planes (game/fleet.ts): Dona Dulce's old Seriema and what he buys, and the plane of the day. */
  fleet: FleetState;
  /** The name in town, 0 to 100 points: a star every 20 (game/reputation.ts). */
  name: number;
}

/** A new game: the hiring test. */
export function newCampaign(): Campaign {
  return { mission: 'teste', passed: false, licence: false, flightSeconds: 0, seen: [], letters: [], done: [], offDays: [], ate: 'nada', hungry: false, boost: null, milestones: [], parts: newParts(), model: 'seriema', fleet: newFleet(), name: 0 };
}

/**
 * A campaign read back from a save. A save from before the campaign (no
 * field) is a game already past the test: licence in hand, free play.
 */
export function readCampaign(value: unknown): Campaign {
  if (!value || typeof value !== 'object') return { mission: 'livre', passed: true, licence: true, flightSeconds: 0, seen: [1, 2, 3, 4], letters: [], done: [0], offDays: [], ate: 'nada', hungry: false, boost: null, milestones: [], parts: newParts(), model: 'seriema', fleet: newFleet(), name: 0 };
  const raw = value as Partial<Campaign>;
  const mission: Mission = raw.mission === 'teste' ? 'teste' : 'livre';
  const licence = raw.licence === true || mission === 'livre';
  return {
    // A save from before the story's screens: those of the chapter it is past count as seen.
    seen: Array.isArray(raw.seen) ? raw.seen.filter((n): n is number => Number.isInteger(n)) : licence ? [1, 2, 3, 4] : [1, 2, 3],
    mission,
    passed: raw.passed === true || mission === 'livre',
    licence,
    letters: Array.isArray(raw.letters) ? raw.letters.filter((n): n is number => Number.isInteger(n)) : [],
    // A save from before the list: past the test, the test's contract (the first) is done.
    done: Array.isArray(raw.done) ? raw.done.filter((n): n is number => Number.isInteger(n) && n >= 0) : raw.passed === true || mission === 'livre' ? [0] : [],
    offDays: Array.isArray(raw.offDays) ? raw.offDays.filter((key): key is string => typeof key === 'string') : [],
    flightSeconds: typeof raw.flightSeconds === 'number' && Number.isFinite(raw.flightSeconds) ? Math.max(0, raw.flightSeconds) : 0,
    ate: raw.ate === 'simples' || raw.ate === 'do-dia' ? raw.ate : 'nada',
    hungry: raw.hungry === true,
    boost: readBoost(raw.boost),
    milestones: Array.isArray(raw.milestones) ? raw.milestones.filter((key): key is string => typeof key === 'string') : [],
    parts: readParts(raw.parts),
    model: readModel(raw.model),
    fleet: readFleet(raw.fleet),
    name: readPoints(raw.name, Array.isArray(raw.seen) ? raw.seen.length : 0),
  };
}

/** A contract done: in the test, it is passed. True when that is news. */
export function contractDone(campaign: Campaign): boolean {
  if (campaign.mission !== 'teste' || campaign.passed) return false;
  campaign.passed = true;
  return true;
}

/** The contract at `index` done: it leaves the round of orders. True when that is news. */
export function finishContract(campaign: Campaign, index: number): boolean {
  if (campaign.done.includes(index)) return false;
  campaign.done.push(index);
  return true;
}

/**
 * The work order to fly after `from`: the next one not done, going round the
 * list, among those `open` this month. With every open one done, a new round
 * of them starts at the one after `from`.
 */
export function nextContract(campaign: Campaign, count: number, from: number, open: (index: number) => boolean = () => true): number {
  // Only the orders the season has on the board (game/season-orders.ts).
  for (let step = 1; step <= count; step += 1) {
    const index = (from + step) % count;
    if (open(index) && !campaign.done.includes(index)) return index;
  }
  // All of this month's done: a new round of them.
  campaign.done = campaign.done.filter((index) => !open(index));
  for (let step = 1; step <= count; step += 1) {
    const index = (from + step) % count;
    if (open(index)) return index;
  }
  return (from + 1) % count;
}

/** The night over: tomorrow's boost from tonight's dinner (game/meals.ts), and a new evening. */
export function turnNight(campaign: Campaign, day: number): Boost | null {
  campaign.boost = campaign.ate === 'nada' ? (campaign.hungry ? 'fome' : null) : boostAfter({ ate: campaign.ate, day });
  campaign.ate = 'nada';
  campaign.hungry = false;
  return campaign.boost;
}

/** At the base after passing: the licence handed over, the test over. True when it happened now. */
export function deliverLicence(campaign: Campaign): boolean {
  if (!campaign.passed || campaign.licence) return false;
  campaign.licence = true;
  campaign.mission = 'livre';
  return true;
}

/** A screen of the story played: it does not play again. */
export function markSeen(campaign: Campaign, screens: readonly number[]): void {
  for (const n of screens) if (!campaign.seen.includes(n)) campaign.seen.push(n);
}

/** The hours in the air, as the licence writes them: "12,4". */
export function flightHours(campaign: Campaign): string {
  return (campaign.flightSeconds / 3600).toFixed(1).replace('.', ',');
}
