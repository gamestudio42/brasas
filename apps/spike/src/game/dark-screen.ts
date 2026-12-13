/**
 * The dark screen of an event (16:30, a crash, lost, the end of a day): how long it stays,
 * on the wall clock, never the game's. The game's clock stands still under the clipboard and
 * the pause; a dark screen counted on it never lifted (owner, 13/12: "a tela do dia não
 * terminou bem, não deixa eu passar"). Pure, so the tests hold it.
 */

/** A click, Enter, Space or Esc lifts the screen after this long, s. */
export const DARK_SKIP_AFTER = 0.8;

/** The screen is still dark `now` (seconds, wall clock). */
export function stillDark(now: number, lostAt: number, darkFor: number): boolean {
  return now - lostAt < darkFor;
}

/** A press now lifts it. */
export function darkSkippable(now: number, lostAt: number, darkFor: number): boolean {
  return stillDark(now, lostAt, darkFor) && now - lostAt >= DARK_SKIP_AFTER;
}
