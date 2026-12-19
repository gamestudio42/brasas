/**
 * The end of the day's flying, 16:20. Landed and stopped by the time (in the
 * hangar, or stopped by the truck on Aero Brasa), nothing happens. Still
 * flying, or anywhere else: the day ends with a forced landing, a bad one:
 * the aircraft back in the hangar scratched, and a small bill for it.
 *
 * Pure: no Three, no DOM, no clock.
 */
import { L } from './lang.ts';
export const DAY_START = 6 * 60;
export const DAY_LATE = 15 * 60 + 30;
export const DAY_END = 16 * 60 + 20;
/**
 * Still in the air at 16:20, a wisp out of the cabin (the shift is over, if
 * you know what I mean); at 16:30 the Seriema lands itself, a little bent.
 */
export const DAY_AUTOLAND = DAY_END + 10;
/**
 * A contract finished from noon on leaves no time for a second one: the day's
 * work is over, and the day ends once the aircraft is back in the hangar
 * (landing is always the player's). Before noon the day goes on.
 */
export const DAY_LAST_CONTRACT = 12 * 60;

/** A contract done at `minutes`: true when that ends the day's work. */
export function workDoneAfterContract(minutes: number): boolean {
  return minutes >= DAY_LAST_CONTRACT;
}

/** The forced landing's bill: ECONOMY.forcedLanding (economy.ts), repeated here; a test keeps them equal. */
export const FORCED_LANDING_COST = 180;

export interface DayEndInput {
  minutes: number;
  inHangar: boolean;
  /** Stopped on its wheels by the truck on Aero Brasa. */
  parkedAtBase: boolean;
}

export type DayEnd = { kind: 'running' } | { kind: 'parked' } | { kind: 'smoke' } | { kind: 'forced'; cost: number };

export function dayEnd(input: DayEndInput): DayEnd {
  if (input.minutes < DAY_END) return { kind: 'running' };
  if (input.inHangar || input.parkedAtBase) return { kind: 'parked' };
  if (input.minutes < DAY_AUTOLAND) return { kind: 'smoke' };
  return { kind: 'forced', cost: FORCED_LANDING_COST };
}

/** `at`: the hour it came down (16:30, later with FÔLEGO or the landing light). */
export function forcedLandingLine(cost: number, at = '16:30'): string {
  return L(`ÀS ${at} O SERIEMA POUSOU SOZINHO: AVIÃO ARRANHADO, R$ ${cost} DE REPARO.`, `AT ${at} THE SERIEMA LANDED ITSELF: PLANE SCRATCHED, R$ ${cost} IN REPAIRS.`);
}
