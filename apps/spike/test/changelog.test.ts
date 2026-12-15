import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasNews, parseChangelog, wrapWords } from '../src/game/changelog.ts';

/**
 * The letters the HUD font draws, read from pixel-font.ts (it imports without
 * extensions, so node cannot load it): its glyphs, its accented capitals, Ç.
 */
const FONT = readFileSync(new URL('../src/game/pixel-font.ts', import.meta.url), 'utf8');
const DRAWN = new Set(['Ç', ...[...FONT.matchAll(/^ {2}(?:'(.)'|"(.)"|([^\s'"])): \[/gmu)].map((m) => m[1] ?? m[2] ?? m[3] ?? '')]);
const fontHas = (ch: string): boolean => DRAWN.has(ch.toLocaleUpperCase('pt-BR'));
/** Every letter 6 px wide: near enough to test the wrapping. */
const textWidth = (s: string): number => s.length * 6;
import { VERSION } from '../src/env.ts';

const read = (name: string): string => readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');
const PT = parseChangelog(read('CHANGELOG.md'));
const EN = parseChangelog(read('CHANGELOG.en.md'));

test('a changelog splits into versions, groups, entries and paragraphs', () => {
  const versions = parseChangelog(
    ['# Title', 'preface left out', '', '## Alfa 0.2.0 (1 de janeiro de 2027)', 'A **big** one.', '', '**Voo**', '- one', '  carried on', '- `two`', '', '## Alfa 0.1.0'].join('\r\n'),
  );
  assert.equal(versions.length, 2);
  assert.deepEqual(versions[0], {
    version: 'Alfa 0.2.0',
    date: '1 de janeiro de 2027',
    lines: [
      { kind: 'text', text: 'A big one.' },
      { kind: 'group', text: 'Voo' },
      { kind: 'item', text: 'one carried on' },
      { kind: 'item', text: 'two' },
    ],
  });
  assert.deepEqual(versions[1], { version: 'Alfa 0.1.0', date: '', lines: [] });
});

test('the two letters tell the same versions, the newest the one the title shows', () => {
  assert.ok(PT.length > 0);
  assert.equal(PT.length, EN.length);
  const number = (v: string): string => /\d+\.\d+\.\d+/.exec(v)?.[0] ?? '';
  assert.deepEqual(PT.map((v) => number(v.version)), EN.map((v) => number(v.version)));
  PT.forEach((v, i) => assert.equal(v.lines.length, EN[i]!.lines.length, `${v.version}: same number of lines in both`));
  assert.equal(number(PT[0]!.version), number(VERSION));
});

test('every letter of both changelogs is one the game can draw', () => {
  for (const [name, versions] of [['CHANGELOG.md', PT], ['CHANGELOG.en.md', EN]] as const) {
    for (const v of versions) {
      for (const text of [v.version, v.date, ...v.lines.map((l) => l.text)]) {
        const missing = [...text].filter((ch) => ch !== ' ' && !fontHas(ch));
        assert.deepEqual(missing, [], `${name}, ${v.version}: "${text}"`);
        assert.ok(!/\{k:/.test(text), `${name}: a key mark would be drawn as a key`);
      }
    }
  }
});

test('wrapping keeps whole words inside the width', () => {
  const lines = wrapWords('pulverizar faixa por faixa com as bandeirinhas do Tião', 80, textWidth);
  assert.ok(lines.length > 1);
  assert.equal(lines.join(' '), 'pulverizar faixa por faixa com as bandeirinhas do Tião');
  for (const line of lines) assert.ok(textWidth(line) <= 80 || !line.includes(' '), line);
});

test('the seal: a version not read yet, never on a first visit with nothing saved', () => {
  assert.equal(hasNews(null, '0.2.0', false), false);
  assert.equal(hasNews(null, '0.2.0', true), true);
  assert.equal(hasNews('0.1.0', '0.2.0', false), true);
  assert.equal(hasNews('0.2.0', '0.2.0', true), false);
});
