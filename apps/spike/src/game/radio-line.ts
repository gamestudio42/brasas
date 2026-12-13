/**
 * The radio balloon's timing and wrapping (game/radio-bubble.ts), pure so the tests reach it:
 * how long it stays, which letter is being spoken, the whole line broken at words.
 */

/** Letters a second the murmur speaks a radio line at (main.ts RADIO_SPEAK_RATE). */
export const BUBBLE_RATE = 15;
/** How long the balloon stays after the line is spoken, s. */
export const BUBBLE_LINGER = 3.5;
/** The longest a balloon stays, s, however long the line. */
export const BUBBLE_MAX = 14;
/** A mouth holds at least this long, s. */
const HOLD = 0.09;

/** How long a balloon for `text` stays on screen, s. */
export function bubbleSeconds(text: string): number {
  return Math.min(BUBBLE_MAX, text.length / BUBBLE_RATE + BUBBLE_LINGER);
}

/** The letter being spoken `seconds` into the line, sampled so a mouth holds; -1 once it is out (the mouth shut). */
export function spokenLetter(text: string, seconds: number): number {
  if (seconds >= text.length / BUBBLE_RATE) return -1;
  const at = Math.floor(Math.floor(seconds / HOLD) * HOLD * BUBBLE_RATE);
  return at < text.length ? at : -1;
}

/** `text` broken into lines no wider than `width` by `measure`. */
export function wrapWords(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
