// The radio's script: every clip the radio's voice needs, in both languages and
// both voices, as JSON for scripts/voz-radio.py to record (and for the owner to
// record elsewhere, if he likes: who says it, the words read aloud).
//
//   node tools/voz-radio/falas.ts > tools/voz-radio/falas.json
//
// The fixed lines are read from the source, where they are written as
// L('português', 'English') (or T in the cockpit): every say(...) of main.ts, the
// guided test's steps (game/tutorial.ts), the cockpit's tips and the weather's
// bulletins. A line with a ${...} in it is left to game/radio-voice.ts
// (the wind, the order, the payment, said whole without the number), except the player's name and the compass
// point, spelled out here.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { POINTS, changingKeys, clipId, lineKey, speakable } from '../../apps/spike/src/game/radio-voice.ts';
import type { Lang } from '../../apps/spike/src/game/lang.ts';

const SRC = fileURLToPath(new URL('../../apps/spike/src/', import.meta.url));
const read = (path: string): string => readFileSync(join(SRC, path), 'utf8');

type Who = 'dulce' | 'rosalia';
interface Line {
  who: Who;
  pt: string;
  en: string;
  from: string;
}

/** The L('..', '..') / T('..', '..') pairs in a piece of code, in order. */
function pairs(code: string): [string, string][] {
  const found: [string, string][] = [];
  const literal = String.raw`('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60)`;
  const call = new RegExp(String.raw`\b[LT]\(\s*${literal}\s*,\s*${literal}\s*\)`, 'g');
  for (const match of code.matchAll(call)) found.push([unquote(match[1]!), unquote(match[2]!)]);
  return found;
}
function unquote(literal: string): string {
  return literal.slice(1, -1).replace(/\\(.)/g, '$1');
}
/** Two by two: the radio's lines come as [first, second]. */
function lines(code: string, who: Who, from: string): Line[] {
  const all = pairs(code);
  const out: Line[] = [];
  for (let i = 0; i + 1 < all.length; i += 2) out.push({ who, pt: `${all[i]![0]} ${all[i + 1]![0]}`, en: `${all[i]![1]} ${all[i + 1]![1]}`, from });
  return out;
}
const whoIn = (code: string, fallback: Who = 'rosalia'): Who => (/'dulce'/.test(code) ? 'dulce' : /'rosalia'/.test(code) ? 'rosalia' : fallback);

const found: Line[] = [];
// main.ts: each cockpit.say([...], seconds, who) on its line, and the landing's words.
for (const row of read('main.ts').split('\n')) {
  if (row.includes('cockpit.say(') && !row.includes('now.lines') && !row.includes('...weather')) found.push(...lines(row, whoIn(row), 'main.ts'));
  else if (row.includes('const said = { macio')) found.push(...lines(row, 'rosalia', 'main.ts (pouso)'));
}
// The guided test: each step's who, then its lines.
let stepWho: Who = 'rosalia';
for (const row of read('game/tutorial.ts').split('\n')) {
  const who = /who: '(dulce|rosalia)'/.exec(row);
  if (who) stepWho = who[1] as Who;
  if (/^\s*lines: \[/.test(row)) found.push(...lines(row, stepWho, 'tutorial.ts'));
}
// The cockpit's tips.
const cockpit = read('game/cockpit.ts');
const tips = cockpit.slice(cockpit.indexOf('private tips('), cockpit.indexOf('private drawPlate('));
for (const row of tips.split('\n')) if (row.includes("{ who: '")) found.push(...lines(row, whoIn(row), 'cockpit.ts (dicas)'));
// The weather's bulletins.
const weather = read('world/weather.ts');
const says = weather.slice(weather.indexOf('const SAYS'), weather.indexOf('};', weather.indexOf('const SAYS')));
for (const row of says.split('\n')) if (row.includes('[L(')) found.push(...lines(row, 'rosalia', 'weather.ts (boletim)'));

/** A line with ${...}: the player's name and the compass point spelled out; anything else is the pieces'. */
function spelled(text: string, lang: Lang): string[] {
  let texts = [text.replaceAll('${PLAYER.first}', 'JUVENAL')];
  if (texts[0]!.includes('${from}')) texts = POINTS[lang].map((point) => texts[0]!.replaceAll('${from}', point));
  return texts.filter((t) => !t.includes('${'));
}

interface Clip {
  id: string;
  lang: Lang;
  who: Who;
  key: string;
  say: string;
  from: string;
}
const clips = new Map<string, Clip>();
const add = (lang: Lang, who: Who, key: string, from: string): void => {
  const id = clipId(lang, who, key);
  if (!clips.has(id)) clips.set(id, { id, lang, who, key, say: speakable(lang, key), from });
};
for (const line of found) {
  for (const lang of ['pt', 'en'] as const) {
    for (const text of spelled(line[lang], lang)) {
      add(lang, line.who, lineKey(text), line.from);
    }
  }
}
// The changing lines, said whole without their numbers: only Rosália says them (the wind, the order, the payment).
for (const lang of ['pt', 'en'] as const) for (const key of changingKeys(lang)) add(lang, 'rosalia', key, 'cockpit.ts (vento, ordem, pagamento)');

process.stdout.write(`${JSON.stringify([...clips.values()], null, 1)}\n`);
