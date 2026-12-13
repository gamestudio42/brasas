/**
 * How the clipboard and the map peek hold time (owner, 2026-12-12): the
 * clipboard open (Esc, a click on it) stops the game, clock, physics and flight,
 * like the pause; holding M only shows the MAPA tab, as a glance, and time runs
 * on. Pure, so the rules are tested apart from main.ts.
 */
export interface ClipboardState {
  /** The clipboard is on screen. */
  open: boolean;
  /** It is on screen because M is held. */
  peeking: boolean;
}

/** The world stands still: the clipboard open for real, not a glance. */
export function clipboardHoldsTime(state: ClipboardState): boolean {
  return state.open && !state.peeking;
}

/**
 * What M does. Down with the clipboard closed: the glance starts. Down with it
 * open for real: it turns to MAPA. Up during a glance: the glance ends. Repeats
 * of a held key do nothing.
 */
export function mapKey(state: ClipboardState, down: boolean, repeat: boolean): 'peek' | 'mapa' | 'end' | 'none' {
  if (down) {
    if (repeat) return 'none';
    if (!state.open) return 'peek';
    return state.peeking ? 'none' : 'mapa';
  }
  return state.peeking ? 'end' : 'none';
}
