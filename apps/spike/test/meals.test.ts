import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOSTS, MENU, PLAIN_PRICE, SPECIAL_PRICE, boostAfter, dayEndShift, morningStart, overlapCounted, paymentWith, plateOf, readBoost, shakeWith } from '../src/game/meals.ts';
import { newCampaign, readCampaign, turnNight } from '../src/game/campaign.ts';

test('the plate of the day turns round the menu, each with its own boost, dearer than the plain one', () => {
  assert.equal(plateOf(1), MENU[0]);
  assert.equal(plateOf(MENU.length + 1), MENU[0]);
  assert.equal(new Set(MENU.map((plate) => plate.boost)).size, MENU.length, 'five plates, five boosts');
  assert.ok(SPECIAL_PRICE > PLAIN_PRICE);
});

test('the night decides the morning: the plate of the day, nothing, or the hungry night', () => {
  assert.equal(boostAfter({ ate: 'simples', day: 3 }), null);
  assert.equal(boostAfter({ ate: 'do-dia', day: 3 }), plateOf(3).boost);
  assert.equal(boostAfter({ ate: 'nada', day: 3 }), 'fome');
  assert.equal(morningStart(360, 'cedo'), 330);
  assert.equal(morningStart(360, 'fome'), 390);
  assert.equal(morningStart(360, 'mao'), 360);
  assert.equal(dayEndShift('folego'), 40);
  assert.equal(overlapCounted(0.2, 'olho'), 0.1);
  assert.equal(paymentWith(1000, 'conversa'), 1050);
  assert.ok(shakeWith(1, 'mao') < 1);
  for (const boost of Object.keys(BOOSTS)) assert.equal(readBoost(boost), boost);
  assert.equal(readBoost('pizza'), null);
});

test('a night with no dinner punishes only when he chose to sleep hungry; the evening starts over', () => {
  const c = newCampaign();
  assert.equal(turnNight(c, 4), null, 'the day ended in the hangar: no dinner asked');
  c.hungry = true;
  assert.equal(turnNight(c, 4), 'fome');
  assert.equal(c.hungry, false);
  c.ate = 'do-dia';
  assert.equal(turnNight(c, 2), plateOf(2).boost);
  assert.equal(c.ate, 'nada');
  const back = readCampaign(JSON.parse(JSON.stringify({ ...c, boost: 'cedo', ate: 'simples' })));
  assert.equal(back.boost, 'cedo');
  assert.equal(back.ate, 'simples');
  assert.equal(readCampaign({}).boost, null, 'an old save');
});
