import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, END_DAY, LETTERS, act2Of, authorNote, chapterOf, disclaimer, farmOpen, goalOf, lettersFound, screenPanels, screensFor, storyDone, type StoryFacts } from '../src/game/story.ts';
import { SHEETS } from '../src/game/portraits.ts';

const facts = (over: Partial<StoryFacts> = {}): StoryFacts => ({ day: 1, stage: 3, debt: 18000, licence: false, ...over });

test('four chapters, moved by the licence and the stage', () => {
  assert.equal(CHAPTERS.length, 9);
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
  for (let n = 1; n <= 24; n += 1) {
    const panels = screenPanels(n, 'JUVENAL', 'AB-0427', { earned: 41250, spent: 23800, debt: 2300, hours: '61,5', best: 'CHAPADÃO F1 A F3' });
    assert.ok(panels.length > 0, `screen ${n}`);
    for (const panel of panels) {
      // The farms' calls (23, 24) borrow the bar's phone picture of screen 13.
      assert.equal(panel.screen, n >= 23 ? 13 : n);
      if (panel.who) assert.ok(SHEETS[panel.who], `${n}: ${panel.who}`);
      for (const line of panel.lines) assert.ok(line.length <= 64, `${n}: ${line}`);
    }
  }
  assert.deepEqual(screenPanels(25, 'X', 'Y'), []);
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

test('the off-season opens with the balance and the dry months, then the 2nd season is act 2', () => {
  const lic = { licence: true, stage: 1, debt: 2000 };
  assert.deepEqual(screensFor('dia', facts({ ...lic, day: 35 }), [5]), [], 'not in the last week of April');
  assert.deepEqual(screensFor('dia', facts({ ...lic, day: 36 }), [5]), [11, 12]);
  assert.deepEqual(screensFor('dia', facts({ ...lic, day: 37 }), [5, 11, 12]), [], 'once');
  assert.equal(chapterOf(facts({ ...lic, day: 38 })).n, 3, 'the off-season keeps the chapter');
  assert.match(goalOf(facts({ ...lic, day: 38 })), /ENTRESSAFRA/);
  assert.equal(chapterOf(facts({ ...lic, day: 42 })).n, 5, 'September 1987: chapter 5, the debt carried over');
  assert.equal(chapterOf(facts({ ...lic, day: 42, act2: 2 })).n, 7);
  assert.equal(chapterOf(facts({ ...lic, day: 42, act2: 9 })).n, 8);
});

test('the balance tells the debt carried over, or that nothing is owed', () => {
  const owing = screenPanels(11, 'JUVENAL', 'AB-0427', { earned: 1, spent: 1, debt: 2300, hours: '1,0', best: null });
  assert.ok(owing.some((p) => p.lines.some((l) => l.includes('SEM JUROS'))));
  const clear = screenPanels(11, 'JUVENAL', 'AB-0427', { earned: 1, spent: 1, debt: 0, hours: '1,0', best: 'T1' });
  assert.ok(clear.some((p) => p.lines.includes('T1')));
  assert.ok(!clear.some((p) => p.lines.some((l) => l.includes('SEM JUROS'))));
});

test('act 2 opens with Seu Arlindo on the phone, and his pay in kind closes chapter 5', () => {
  const lic = { licence: true, stage: 3, debt: 0 };
  assert.deepEqual(screensFor('dia', facts({ ...lic, day: 41 }), [5, 11, 12]), [], 'not in the off-season');
  assert.deepEqual(screensFor('dia', facts({ ...lic, day: 42 }), [5, 11, 12]), [13]);
  assert.ok(!farmOpen('boaesperanca', [5, 11, 12]));
  assert.ok(farmOpen('boaesperanca', [13]));
  assert.deepEqual(screensFor('hangar', facts({ ...lic, day: 44 }), [9, 10, 13]), []);
  assert.deepEqual(screensFor('hangar', facts({ ...lic, day: 44, milestones: ['arlindo-pagou'] }), [9, 10, 13]), [14]);
  assert.equal(act2Of([13]), 0);
  assert.equal(act2Of([13, 14]), 1);
  assert.equal(chapterOf(facts({ ...lic, day: 44, act2: act2Of([13, 14]) })).n, 6);
});
