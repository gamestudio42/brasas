import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUBBLE_LINGER, BUBBLE_MAX, BUBBLE_RATE, bubbleSeconds, spokenLetter, wrapWords } from '../src/game/radio-line.ts';

test('the balloon keeps the whole line, broken at words', () => {
  const text = 'VENTO VIROU PRA NORDESTE, BRASA, SOBE A BARRA E CUIDADO COM O RIO!';
  const lines = wrapWords(text, 120, (s) => s.length * 6);
  assert.equal(lines.join(' '), text);
  for (const line of lines) assert.ok(line.length * 6 <= 120 || !line.includes(' '));
});

test('the balloon stays while the line is spoken and a little after, never too long', () => {
  const text = 'POUSE ANTES DAS 16:20, VIU?';
  assert.equal(bubbleSeconds(text), text.length / BUBBLE_RATE + BUBBLE_LINGER);
  assert.equal(bubbleSeconds('A'.repeat(1000)), BUBBLE_MAX);
});

test('the mouth follows the letters and ends shut', () => {
  const text = 'BRASA, ME OUVE?';
  const end = text.length / BUBBLE_RATE;
  assert.equal(spokenLetter(text, end + 0.01), -1);
  const seen = new Set<number>();
  for (let t = 0; t < end; t += 0.01) seen.add(spokenLetter(text, t));
  assert.ok(seen.size >= 10 && seen.size <= text.length);
});
