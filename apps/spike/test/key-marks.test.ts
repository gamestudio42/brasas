import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionOf, cutMarks, markSegments, plainText, typedMarks } from '../src/game/key-marks.ts';
import { bind, keyFor, keyName } from '../src/game/keys.ts';

const plain = (action: string): string => keyName(action);

test('a key mark becomes the key, apart from the words', () => {
  assert.deepEqual(markSegments('GIRA A CHAVE ({k:ignition}): LIGA', plain), [
    { text: 'GIRA A CHAVE (', key: false },
    { text: 'G', key: true },
    { text: '): LIGA', key: false },
  ]);
  assert.equal(plainText('SEGURA {k:spray}: ABRE', plain), 'SEGURA ESPAÇO: ABRE');
  assert.equal(actionOf('look'), 'c');
  assert.equal(actionOf('g'), 'g');
  assert.deepEqual(markSegments('SEM TECLA', plain), [{ text: 'SEM TECLA', key: false }]);
});

test('a rebound key shows as the new one', () => {
  const bindings = bind({}, 'g', 'k');
  const resolve = (action: string): string => keyName(keyFor(bindings, action));
  assert.equal(plainText('{k:ignition} LIGA O MOTOR', resolve), 'K LIGA O MOTOR');
  assert.equal(plainText('{k:look} OLHA', resolve), 'C OLHA');
});

test('typing out and cutting never leave half a mark', () => {
  const text = 'A {k:ignition} B';
  assert.equal(typedMarks(text, 2, plain), 'A ');
  assert.equal(typedMarks(text, 3, plain), 'A {k:ignition}');
  assert.equal(typedMarks(text, 5, plain), 'A {k:ignition} B');
  assert.equal(cutMarks('LIGA {k:igni'), 'LIGA ');
});

test('a key is never in parentheses: its red is enough (docs/decisoes.md)', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const root = new URL('../src/', import.meta.url);
  const files: string[] = [];
  const walk = (dir: URL): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(new URL(`${entry.name}/`, dir));
      else if (entry.name.endsWith('.ts')) files.push(new URL(entry.name, dir).pathname.replace(/^\/([A-Z]:)/, '$1'));
    }
  };
  walk(root);
  const bad: string[] = [];
  for (const file of files) {
    for (const [at, line] of readFileSync(file, 'utf8').split('\n').entries()) {
      // Strings only: a quoted text with a key mark or a lone capital key in parentheses.
      for (const text of line.match(/'[^']*'/g) ?? []) {
        if (/\(\{k:[^}]+\}\)|\((?:[A-Z]|ESPAÇO|ESC)\)/.test(text) && !/Depuração/.test(text)) bad.push(`${file}:${at + 1}: ${text}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});
