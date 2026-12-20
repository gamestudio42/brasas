import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, MODEL_IDS, readModel, stallHornKmh } from '../src/game/fleet.ts';
import { SPRAYER_INSTRUCTOR } from '../src/game/instructor.ts';
import { burdened } from '../src/game/ground.ts';
import { newCampaign, readCampaign } from '../src/game/campaign.ts';

test('the Seriema flies as it always did', () => {
  const seriema = MODELS.seriema;
  assert.equal(seriema.envelope, SPRAYER_INSTRUCTOR);
  assert.deepEqual([seriema.tank, seriema.swath, seriema.fuel], [1, 1, 1]);
  assert.equal(seriema.file, 'aircraft-ag.glb');
  assert.equal(Math.round(stallHornKmh(seriema)), 132);
});

test('the Anu is small and quick, the Tuiuiú big and slow in the turn', () => {
  const { anu, seriema, tuiuiu } = MODELS;
  assert.ok(anu.envelope.maxRollRate > seriema.envelope.maxRollRate && seriema.envelope.maxRollRate > tuiuiu.envelope.maxRollRate);
  assert.ok(anu.envelope.minSpeed < seriema.envelope.minSpeed && seriema.envelope.minSpeed < tuiuiu.envelope.minSpeed);
  assert.ok(anu.envelope.thrust < seriema.envelope.thrust && seriema.envelope.thrust < tuiuiu.envelope.thrust);
  assert.ok(anu.tank < 1 && tuiuiu.tank > 1.5);
  assert.ok(anu.swath < 1 && tuiuiu.swath > 1);
  assert.ok(anu.fuel < 1 && tuiuiu.fuel > 1);
  for (const id of MODEL_IDS) {
    assert.ok(MODELS[id].wheels.tailDown > 0.1 && MODELS[id].wheels.tailDown < 0.35, id);
    // Loaded, each still keeps its order: a full hopper never makes it outclimb a lighter one.
    const full = burdened(MODELS[id].envelope, { load: 1, heaviness: 0, damage: [] });
    assert.ok(full.thrust < MODELS[id].envelope.thrust);
  }
});

test('the model he flies goes in the save; an old save flies the Seriema', () => {
  const campaign = newCampaign();
  assert.equal(campaign.model, 'seriema');
  campaign.model = 'anu';
  assert.equal(readCampaign(JSON.parse(JSON.stringify(campaign))).model, 'anu');
  assert.equal(readCampaign({ mission: 'livre' }).model, 'seriema');
  assert.equal(readModel('jato'), 'seriema');
});

test('the strip: everything under a tarp in the first season; the Anu on sale from the second', async () => {
  const { parkedOf } = await import('../src/game/fleet.ts');
  assert.deepEqual(parkedOf(1).map((one) => one.covered), [true, true, true]);
  const second = parkedOf(2);
  assert.equal(second[0]!.id, 'anu');
  assert.equal(second[0]!.covered, false);
  assert.equal(second[0]!.price, 15000);
  assert.deepEqual(second.slice(1).map((one) => one.covered), [true, true]);
});

test('buying: the first plane at full price; the next one with his own in at 60%, and it stays as Aero Brasa\'s', async () => {
  const { newFleet, priceWithTrade, buyPlane, rentOf, parkedOf, readFleet } = await import('../src/game/fleet.ts');
  const fleet = newFleet(2);
  assert.equal(rentOf(fleet), 0);
  assert.deepEqual(priceWithTrade(fleet, 'anu'), { price: 15000, traded: null });
  const anu = buyPlane(fleet, 'anu');
  assert.equal(fleet.planes[anu]!.stage, 3);
  assert.equal(fleet.planes[anu]!.mine, true);
  // Still flying the old Seriema: now Dona Dulce takes her share.
  assert.equal(rentOf(fleet), 0.2);
  fleet.flying = anu;
  assert.equal(rentOf(fleet), 0);
  // On the strip: the old Seriema, uncovered, to fly; the Anu is no longer for sale.
  const strip = parkedOf(2, fleet);
  assert.equal(strip[0]!.id, 'seriema-velho');
  assert.equal(strip[0]!.plane, 0);
  assert.ok(!strip.some((one) => one.id === 'anu'));
  assert.deepEqual(priceWithTrade(fleet, 'tuiuiu'), { price: 45000 - 9000, traded: anu });
  buyPlane(fleet, 'tuiuiu');
  assert.equal(fleet.planes[anu]!.mine, false);
  assert.deepEqual(readFleet(JSON.parse(JSON.stringify(fleet))), fleet);
  assert.deepEqual(readFleet(undefined).planes.length, 1);
});

test("Dona Dulce's new Seriema: under the tarp, then hers in act 2 (up by day), on sale in act 3", async () => {
  const { dulcePlane, parkedOf, newFleet, buyPlane, priceWithTrade, SERIEMA_NEW_PRICE, DULCE_UP } = await import('../src/game/fleet.ts');
  assert.equal(dulcePlane(2, [17], DULCE_UP + 30), 'lona');
  assert.equal(dulcePlane(2, [18], DULCE_UP + 30), 'voando');
  assert.equal(dulcePlane(2, [18], DULCE_UP - 30), 'pista');
  assert.equal(dulcePlane(3, [18], DULCE_UP + 30), 'lona');
  const novo = (list: ReturnType<typeof parkedOf>) => list.find((one) => one.id === 'seriema-novo');
  assert.equal(novo(parkedOf(2, newFleet(), 'pista'))!.covered, false);
  assert.equal(novo(parkedOf(2, newFleet(), 'pista'))!.price, null);
  assert.equal(novo(parkedOf(2, newFleet(), 'voando')), undefined);
  const fleet = newFleet(3);
  assert.equal(novo(parkedOf(3, fleet))!.price, SERIEMA_NEW_PRICE);
  const anu = buyPlane(fleet, 'anu');
  fleet.flying = anu;
  assert.equal(priceWithTrade(fleet, 'seriema').price, SERIEMA_NEW_PRICE - 9000);
  const bought = buyPlane(fleet, 'seriema');
  fleet.flying = 0;
  const strip = parkedOf(3, fleet);
  assert.equal(strip.find((one) => one.plane === bought)!.id, 'seriema-novo');
  assert.equal(strip.filter((one) => one.id === 'seriema-novo').length, 1);
  // Traded in, the new Seriema is worth 60% of its own price, not the old one's nothing.
  assert.equal(priceWithTrade(fleet, 'tuiuiu').price, 45000 - Math.round(SERIEMA_NEW_PRICE * 0.6));
});
