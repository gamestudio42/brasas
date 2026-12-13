import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOICES, plan, syllableOf, voiceOf } from '../src/game/murmur.ts';

test('spaces and punctuation are silent, vowels voiced, s is a puff', () => {
  const voice = voiceOf('dulce');
  assert.equal(syllableOf(voice, 'a b', 1), null);
  assert.equal(syllableOf(voice, 'oi!', 2), null);
  assert.equal(syllableOf(voice, 'a', 0)?.kind, 'voiced');
  assert.equal(syllableOf(voice, 's', 0)?.kind, 'noise');
});

test('each vowel has its own pitch: i above a above u', () => {
  const voice = { ...voiceOf('dulce'), wobble: 0 };
  const pitch = (letter: string): number => syllableOf(voice, letter, 0)!.pitch;
  assert.ok(pitch('i') > pitch('a'));
  assert.ok(pitch('a') > pitch('u'));
  assert.equal(pitch('á'), pitch('a'));
});

test('a question rises toward its mark', () => {
  const voice = { ...voiceOf('rosalia'), wobble: 0 };
  const said = syllableOf(voice, 'tudo bem.', 6)!.pitch;
  const asked = syllableOf(voice, 'tudo bem?', 6)!.pitch;
  assert.ok(asked > said);
});

test('the voices: Juvenal and Ozias low, Rosália and Cida high', () => {
  assert.ok(VOICES.juvenal!.pitch < VOICES.dulce!.pitch);
  assert.ok(VOICES.ozias!.pitch < VOICES.dulce!.pitch);
  assert.ok(VOICES.rosalia!.pitch > VOICES.dulce!.pitch);
  assert.ok(VOICES.cida!.pitch > VOICES.dulce!.pitch);
  assert.ok(VOICES.bile!.nasal);
  assert.ok((VOICES.ozias!.hoarse ?? 0) > 0);
});

test('a line is planned at the typing rate, a syllable per vowel group', () => {
  const syllables = plan(voiceOf('juvenal'), 'ola, sou eu', 20);
  assert.equal(syllables[0]!.at, 0);
  assert.ok(syllables.every((s, i) => i === 0 || s.at > syllables[i - 1]!.at));
  // o, la, sou, eu: the u of "sou" and of "eu" ride on the vowel before.
  assert.equal(syllables.length, 4);
  assert.ok(Math.abs(syllables[syllables.length - 1]!.at - 9 / 20) < 1e-9);
});

test('the consonant before a vowel colours its start', () => {
  const voice = voiceOf('dulce');
  assert.equal(syllableOf(voice, 'ta', 1)?.onset, 'stop');
  assert.equal(syllableOf(voice, 'sa', 1)?.onset, 'hiss');
  assert.equal(syllableOf(voice, 'ma', 1)?.onset, 'nasal');
  assert.equal(syllableOf(voice, 'la', 1)?.onset, 'liquid');
  assert.equal(syllableOf(voice, 'a', 0)?.onset, 'none');
  assert.equal(syllableOf(voice, 'ta', 0), null, 'the consonant itself is silent');
});

test('a diphthong glides into its second vowel', () => {
  const voice = voiceOf('dulce');
  const ou = syllableOf(voice, 'ou', 0)!;
  assert.notDeepEqual(ou.to, ou.formants);
  assert.equal(syllableOf(voice, 'ou', 1), null);
});

test('a sentence falls from its start to its end', () => {
  const voice = { ...voiceOf('dulce'), wobble: 0 };
  const text = 'a ba ba ba ba ba ba a.';
  const first = syllableOf(voice, text, 0)!.pitch;
  const last = syllableOf(voice, text, text.length - 2)!.pitch;
  // Stress can lift one by 8%; the fall is 12%.
  assert.ok(last < first * 1.01);
});
