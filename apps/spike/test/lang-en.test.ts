import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLang, setLangForTests, L } from '../src/game/lang.ts';

// The English game (owner, 15/12): the language is set before the words are made.
setLangForTests('en');
const { TUTORIAL } = await import('../src/game/tutorial.ts');
const { plainText } = await import('../src/game/key-marks.ts');

test('the language kept wins, else the browser decides', () => {
  assert.equal(detectLang('en', ['pt-BR']), 'en');
  assert.equal(detectLang(null, ['pt-BR', 'en']), 'pt');
  assert.equal(detectLang(null, ['en-US']), 'en');
  assert.equal(detectLang('xx', []), 'pt');
});

test('L gives the English', () => {
  assert.equal(L('CONTINUAR', 'CONTINUE'), 'CONTINUE');
});

test('every English tutorial line fits the radio', () => {
  for (const step of TUTORIAL) for (const line of step.lines) assert.ok(plainText(line).length <= 26, `${step.id}: ${plainText(line)}`);
  assert.equal(TUTORIAL[0]!.lines[0], 'QUICK TEST, JUVENAL:');
});

test('every English forecast fits the radio', async () => {
  const { gameDate } = await import('../src/game/campaign.ts');
  const { seasonWeather } = await import('../src/world/weather.ts');
  for (const w of seasonWeather(40, gameDate)) for (const line of w.bulletin) assert.ok(line.length <= 22, line);
});

test('the English story fits its sheets', async () => {
  const { screenPanels, disclaimer, authorNote, LETTERS } = await import('../src/game/story.ts');
  for (let n = 1; n <= 10; n += 1)
    for (const panel of screenPanels(n, 'JUVENAL', 'AB-0427')) for (const line of panel.lines) assert.ok(line.length <= 64, `${n}: ${line}`);
  for (const line of [...disclaimer('JUVENAL'), ...authorNote()]) assert.ok(line.length <= 56, line);
  assert.equal(disclaimer('JUVENAL').at(-1), 'BUCKLE UP.');
  // The letters' paper is narrow: no line longer than the longest Portuguese one on the same paper.
  const longest: Record<number, number> = { 1: 49, 2: 32, 3: 43, 4: 30, 5: 41 };
  for (const letter of LETTERS) for (const line of letter.lines) assert.ok(line.length <= longest[letter.n]! + 2, `${letter.n}: ${line}`);
});
