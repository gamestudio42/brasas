/**
 * Keys named in the game's texts (owner, 13/12: "quando for indicar uma letra no rádio ela tem
 * que ser em vermelho e bold"). A text writes `{k:<action>}` where a key goes, the action by its
 * default key (`{k:g}`) or by name (`{k:ignition}`); the fonts (pixel-font.ts, pixel-font-big.ts)
 * draw it as the key the player has for that action now (the TECLAS page), in red and bold.
 *
 * Pure: the resolver from action to key name is handed in by the game (main.ts), so a rebound
 * key shows at once, and the tests give their own.
 */
import { L } from './lang.ts';

/** Action names a text may use, and the default key each stands for (keys.ts KEY_ACTIONS ids). */
export const KEY_ALIASES: Readonly<Record<string, string>> = {
  ignition: 'g',
  look: 'c',
  camera: 'v',
  elastic: 'p',
  fill: 'f',
  map: 'm',
  radio: 'n',
  lights: 'l',
  tip: 't',
  spray: ' ',
  level: 'z',
  radinho: 'b',
};

/** The red of a key in a text. */
export const KEY_RED = '#c8281e';

export interface MarkSegment {
  text: string;
  key: boolean;
}

type Resolve = (action: string) => string;
const MARK = /\{k:([^}]+)\}/g;

/** The action's default key, from a name or the key itself. */
export function actionOf(name: string): string {
  const lower = name.toLowerCase();
  if (lower === 'espaço' || lower === 'space') return ' ';
  return KEY_ALIASES[lower] ?? lower;
}

/** The default: the key as it is, ESPAÇO for the space bar. */
let resolve: Resolve = (action) => (action === ' ' ? L('ESPAÇO', 'SPACE') : action.toUpperCase());

/** The game's resolver: the key the player has for an action now, as a label. */
export function setKeyResolver(fn: Resolve): void {
  resolve = fn;
}

export function hasMarks(text: string): boolean {
  return text.includes('{k:');
}

/** The text cut into plain runs and keys, the keys resolved. */
export function markSegments(text: string, by: Resolve = resolve): MarkSegment[] {
  if (!hasMarks(text)) return [{ text, key: false }];
  const out: MarkSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(MARK)) {
    if (match.index! > last) out.push({ text: text.slice(last, match.index), key: false });
    out.push({ text: by(actionOf(match[1]!)), key: true });
    last = match.index! + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), key: false });
  return out;
}

/** The text as read: the keys written out (the murmur speaks it, widths measure it). */
export function plainText(text: string, by: Resolve = resolve): string {
  return markSegments(text, by)
    .map((segment) => segment.text)
    .join('');
}

/** The first `letters` letters of a marked text as it types out: a key comes whole, never half a mark. */
export function typedMarks(text: string, letters: number, by: Resolve = resolve): string {
  if (!hasMarks(text)) return text.slice(0, letters);
  let left = letters;
  let out = '';
  let last = 0;
  for (const match of text.matchAll(MARK)) {
    const before = text.slice(last, match.index);
    if (left <= before.length) return out + before.slice(0, Math.max(0, left));
    out += before;
    left -= before.length;
    const key = by(actionOf(match[1]!));
    if (left <= 0) return out;
    out += match[0];
    left -= key.length;
    last = match.index! + match[0].length;
  }
  return out + text.slice(last, last + Math.max(0, left));
}

/** A marked text cut to its first `letters` letters, for a display that only takes so many: a key is kept whole or dropped. */
export function cutMarks(text: string): string {
  return text.replace(/\{[^}]*$/, '');
}
