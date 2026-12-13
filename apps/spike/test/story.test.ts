import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, END_DAY, LETTERS, authorNote, chapterOf, disclaimer, lettersFound, screenPanels, screensFor, storyDone, type StoryFacts } from '../src/game/story.ts';
import { SHEETS } from '../src/game/portraits.ts';

const facts = (over: Partial<StoryFacts> = {}): StoryFacts => ({ day: 1, stage: 3, debt: 18000, licence: false, ...over });

test('four chapters, moved by the licence and the stage', () => {
  assert.equal(CHAPTERS.length, 4);
  assert.equal(chapterOf(facts()).n, 1);
  assert.equal(chapterOf(facts({ licence: true, stage: 0 })).n, 2);
  assert.equal(chapterOf(facts({ licence: true, stage: 1 })).n, 3);
  assert.equal(chapterOf(facts({ licence: true, stage: 2 })).n, 4);
});

test('the screens come with their events, each once', () => {
  assert.deepEqual(screensFor('novo-jogo', facts(), []), [1, 2, 3]);
  assert.deepEqual(screensFor('dia', facts({ day: 2 }), []), [], 'no contract before the licence');
  const lic = facts({ licence: true, stage: 0, day: 2 });
  assert.deepEqual(screensFor('licenca', lic, [1, 2, 3]), [4]);
  assert.deepEqual(screensFor('dia', lic, []), [5]);
  assert.deepEqual(screensFor('dia', facts({ licence: true, stage: 0, day: 1 }), []), []);
  assert.deepEqual(screensFor('voar', lic, []), [6]);
  assert.deepEqual(screensFor('voar', lic, [6]), [], 'once');
  assert.deepEqual(screensFor('ferro-velho', lic, []), [7]);
  assert.deepEqual(screensFor('dormir-casa', lic, []), [8]);
  assert.deepEqual(screensFor('hangar', lic, []), [], 'the rival waits for stage 1');
  assert.deepEqual(screensFor('hangar', facts({ licence: true, stage: 1 }), []), [9]);
});

test('the end: as new and nothing owed', () => {
  const end = facts({ licence: true, stage: 3, debt: 0 });
  assert.ok(storyDone(end));
  assert.ok(!storyDone(facts({ licence: true, stage: 3, debt: 1 })));
  assert.deepEqual(screensFor('hangar', end, [9]), [], 'the end waits for the last clue');
  assert.deepEqual(screensFor('hangar', { ...end, day: END_DAY }, [9]), [10]);
});

test('every screen has its lines, its speakers in the cast, short enough for a balloon', () => {
  for (let n = 1; n <= 10; n += 1) {
    const panels = screenPanels(n, 'JUVENAL', 'AB-0427');
    assert.ok(panels.length > 0, `screen ${n}`);
    for (const panel of panels) {
      assert.equal(panel.screen, n);
      if (panel.who) assert.ok(SHEETS[panel.who], `${n}: ${panel.who}`);
      for (const line of panel.lines) assert.ok(line.length <= 64, `${n}: ${line}`);
    }
  }
  assert.deepEqual(screenPanels(11, 'X', 'Y'), []);
});

test('the clues of Dona Dulce\'s secret come with the chapters and the season', () => {
  assert.equal(LETTERS.length, 5);
  assert.deepEqual(lettersFound(facts()).map((l) => l.n), []);
  assert.deepEqual(lettersFound(facts({ licence: true, stage: 0, day: 4 })).map((l) => l.n), [], 'none in September');
  assert.deepEqual(lettersFound(facts({ licence: true, stage: 0, day: 40 })).map((l) => l.n), [1, 2], 'chapter 2 holds two');
  assert.deepEqual(lettersFound(facts({ licence: true, stage: 3, day: 12 })).map((l) => l.n), [1, 2], 'the stage cannot rush the calendar');
  assert.deepEqual(lettersFound(facts({ licence: true, stage: 3, day: 26 })).map((l) => l.n), [1, 2, 3, 4, 5]);
  for (let i = 1; i < LETTERS.length; i += 1) assert.ok(LETTERS[i]!.from > LETTERS[i - 1]!.from, 'in the order of the season');
});

test('the notice before the title names the player and ends buckling up', () => {
  const lines = disclaimer('JUVENAL');
  assert.ok(lines.some((line) => line.includes('JUVENAL')));
  assert.equal(lines.at(-1), 'APERTE O CINTO.');
  for (const line of lines) assert.ok(line.length <= 56, line);
});

test('the notice\'s second sheet is the author\'s confession, signed', () => {
  const lines = authorNote();
  assert.equal(lines[0], 'UMA CONFISSÃO DO AUTOR:');
  assert.equal(lines.at(-1), 'GITHUB @PARZEWSKI');
  assert.ok(lines.length <= 12, 'fits the sheet: 12 ruled lines');
  for (const line of lines) assert.ok(line.length <= 56, line);
});
