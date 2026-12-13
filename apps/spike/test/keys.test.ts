import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bind, keyFor, remap, readBindings, bindable } from '../src/game/keys.ts';

test('no bindings: every key is itself', () => {
  assert.equal(remap({}, 'w'), 'w');
  assert.equal(remap({}, ' '), ' ');
  assert.equal(remap({}, 'x'), 'x');
  assert.equal(remap({}, '='), '+');
});

test('a key given to an action stands for its default; the default given away does nothing', () => {
  const b = bind({}, 'w', 'arrowup');
  assert.equal(remap(b, 'arrowup'), 'w');
  assert.equal(remap(b, 'w'), '');
});

test('giving a key another action had swaps them', () => {
  const b = bind({}, 'w', 's');
  assert.equal(keyFor(b, 'w'), 's');
  assert.equal(keyFor(b, 's'), 'w');
  assert.equal(remap(b, 's'), 'w');
  assert.equal(remap(b, 'w'), 's');
});

test('back to the default leaves nothing stored', () => {
  const b = bind(bind({}, 'p', 'x'), 'p', 'p');
  assert.deepEqual(b, {});
});

test('stored bindings read back; junk is dropped', () => {
  const storage = { getItem: () => JSON.stringify({ w: 'arrowup', nope: 'k', s: 3 }) };
  assert.deepEqual(readBindings(storage), { w: 'arrowup' });
  assert.deepEqual(readBindings({ getItem: () => '{oops' }), {});
});

test('the game keeps Esc, Enter and the pause', () => {
  assert.equal(bindable('Escape'), false);
  assert.equal(bindable('Enter'), false);
  assert.equal(bindable('k'), true);
  assert.equal(bindable('ArrowUp'), true);
});
