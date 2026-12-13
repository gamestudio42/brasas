import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAST, SHEETS, expressionOf, mouthFrame, portraitFile, typedLetters, type Character, type Mood } from '../src/game/portraits.ts';
import { MOUTHS, MOUTH_HOLD, mouthAt, mouthOf, mouthOver } from '../src/game/portraits.ts';

const MOODS: Mood[] = ['neutro', 'alegre', 'rindo', 'serio', 'bravo', 'surpreso', 'preocupado', 'pensativo'];

test('every sheet has 8 or 4 cells, the first two neutral and talking', () => {
  for (const [who, sheet] of Object.entries(SHEETS)) {
    assert.ok(sheet.length === 8 || sheet.length === 4, who);
    assert.deepEqual(sheet.slice(0, 2), ['neutro', 'falando'], who);
    assert.equal(new Set(sheet).size, sheet.length, `${who}: no face twice`);
  }
  assert.equal(SHEETS.juvenal.length, 8);
  assert.equal(SHEETS.ozias.length, 4);
});

test('Juvenal stands on the left, everyone else on the right', () => {
  for (const [who, member] of Object.entries(CAST)) assert.equal(member.side, who === 'juvenal' ? 'left' : 'right', who);
});

test('every mood lands on a face each person has', () => {
  for (const who of Object.keys(SHEETS) as Character[]) {
    for (const mood of MOODS) assert.ok(SHEETS[who].includes(expressionOf(who, mood)), `${who} ${mood}`);
  }
  assert.equal(expressionOf('dulce', 'bravo'), 'brava');
  assert.equal(expressionOf('juvenal', 'orgulhoso'), 'orgulhoso', 'their own face, as it is');
  assert.equal(expressionOf('bile', 'orgulhoso'), 'neutro', 'a face of someone else: neutral');
  assert.equal(portraitFile('vidal', 'alegre'), 'hud/retratos/vidal-debochando.png');
});

test('the mouth moves while the line types, and rests after', () => {
  const faces = new Set([0, 0.1, 0.2, 0.3, 0.4].map((t) => mouthFrame('juvenal', 'alegre', t, true)));
  assert.deepEqual([...faces].sort(), ['falando', 'neutro']);
  assert.equal(mouthFrame('juvenal', 'alegre', 0.21, false), 'sorriso_malandro');
});

test('the line types out letter by letter, then stops', () => {
  assert.equal(typedLetters('OLÁ', 0), 0);
  assert.equal(typedLetters('OLÁ', 10), 3);
});

test('the mouth follows the letter: vowels, lips, at rest on the pauses', () => {
  assert.equal(MOUTHS.length, 8);
  assert.equal(mouthOf('Á'), 'a');
  assert.equal(mouthOf('ã'), 'a');
  assert.equal(mouthOf('É'), 'e');
  assert.equal(mouthOf('ô'), 'o');
  assert.equal(mouthOf('B'), 'mbp');
  assert.equal(mouthOf('v'), 'fv');
  assert.equal(mouthOf('ç'), 'e');
  assert.equal(mouthOf(' '), 'repouso');
  assert.equal(mouthOf(','), 'repouso');
  assert.equal(mouthOf('g'), 'repouso');
});

test('the mouth holds at least 70 ms, and rests once the line is out', () => {
  const text = 'OI, MÃE';
  assert.equal(mouthAt(text, 0.001, true), mouthAt(text, MOUTH_HOLD - 0.001, true));
  assert.equal(mouthAt(text, 10, false), 'repouso');
  assert.equal(mouthAt('', 0.2, true), 'repouso');
});

test('a line always ends with the mouth shut, typed out or skipped', () => {
  for (const text of ['OLÁ, MENINO.', 'NASCI PRA ISSO, DONA!', 'E LEVA ESSE CHAPÉU FEDIDO!', 'SÓ']) {
    let end = 0;
    while (typedLetters(text, end) < text.length) end += 0.01;
    assert.equal(mouthAt(text, end, false), 'repouso');
    assert.equal(mouthAt(text, 0.3, false), 'repouso');
    for (const who of ['juvenal', 'dulce', 'mulher'] as const) assert.notEqual(mouthFrame(who, 'neutro', end, false), 'falando');
  }
});

test('the mouth changes at most about eleven times a second', () => {
  const text = 'AERO BRASA. PRECISO DE PILOTO, NÃO DE CONVERSA.';
  let changes = 0;
  let last = mouthAt(text, 0, true);
  for (let t = 0; t < 1; t += 0.005) {
    const now = mouthAt(text, t, true);
    if (now !== last) changes += 1;
    last = now;
  }
  assert.ok(changes <= 12, `${changes} changes in a second`);
});

test('every face of those with a mouth sheet moves its mouth, shifted to where it is', () => {
  assert.equal(mouthOver('juvenal', 'neutro'), true);
  assert.equal(mouthOver('juvenal', 'orgulhoso'), true);
  for (const who of ['juvenal', 'dulce', 'rosalia'] as const) for (const face of SHEETS[who]) assert.ok(mouthOver(who, face as never), `${who} ${face} moves its mouth`);
  assert.equal(mouthOver('dulce', 'neutro'), true);
});
