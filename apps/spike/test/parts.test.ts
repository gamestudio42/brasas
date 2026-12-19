import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, CHECK_PRICE, NO_TUNING, PARTS, RARE, SEASON_LIFE, USED_SHARE, buyNew, buyUsed, failsToday, fit, morning, newParts, order, partOf, readParts, scrapOffers, scrapOpen, shopOpen, tuningOf, unfit } from '../src/game/parts.ts';
import { newCampaign, readCampaign } from '../src/game/campaign.ts';
import { nozzled, swathAt } from '../src/game/drift.ts';

test('six parts on the shelves, two rare ones by order, each with its price', () => {
  assert.equal(CATALOG.length, 6);
  assert.deepEqual(RARE.map((part) => part.id), ['radioaltimetro', 'radio-vhf']);
  assert.equal(partOf('tanque-grande').price, 4000);
  assert.equal(partOf('farol').price, 1800);
  for (const part of RARE) assert.ok(part.lead! >= 2 && part.lead! <= 3);
  assert.equal(CHECK_PRICE, 100);
  assert.equal(new Set(PARTS.map((part) => part.id)).size, PARTS.length);
});

test('a new part goes on at once; one of each kind, the other to the shelf', () => {
  const state = newParts();
  buyNew(state, 'bicos-leque', 3);
  assert.equal(tuningOf(state, 3).width, 1.15);
  buyNew(state, 'bicos-gota', 4);
  assert.deepEqual(state.owned.map((one) => one.fitted), [false, true]);
  const t = tuningOf(state, 4);
  assert.equal(t.width, 0.9);
  assert.ok(t.drift < 1);
  fit(state, 0, 5);
  assert.deepEqual(state.owned.map((one) => one.fitted), [true, false]);
  unfit(state, 0);
  assert.deepEqual(tuningOf(state, 5), NO_TUNING);
});

test('each part changes the aircraft with a trade', () => {
  const state = newParts();
  for (const id of ['tanque-grande', 'motor-envenenado', 'helice-nova', 'farol'] as const) buyNew(state, id, 1);
  const t = tuningOf(state, 1);
  assert.equal(t.capacity, 1.3);
  assert.ok(t.power > 1.2 && t.climb > 1);
  assert.equal(t.fuel, 1.25);
  assert.ok(t.loudness < 1);
  assert.equal(t.later, 100);
});

test('the scrapyard: three used parts a week at 40%, each with a defect; bought, it leaves the table', () => {
  const state = newParts();
  const offers = scrapOffers(state, 10);
  assert.equal(offers.length, 3);
  assert.deepEqual(scrapOffers(state, 12), offers);
  for (const offer of offers) {
    assert.equal(offer.price, Math.round((partOf(offer.id).price * USED_SHARE) / 10) * 10);
    assert.ok(['gasta', 'falha', 'dura'].includes(offer.defect));
  }
  const part = buyUsed(state, offers[0]!, 10, false);
  assert.equal(part.used, true);
  assert.equal(part.known, false);
  assert.equal(part.fitted, true);
  assert.equal(scrapOffers(state, 10).length, 2);
});

test('the defects: it burns more, it fails one day in four, it lasts one season', () => {
  const state = newParts();
  state.owned.push({ id: 'farol', used: true, defect: 'gasta', known: false, fitted: true, since: 1 });
  assert.equal(tuningOf(state, 2).fuel, 1.15);
  state.owned = [{ id: 'farol', used: true, defect: 'falha', known: false, fitted: true, since: 1 }];
  let failed = 0;
  for (let day = 1; day <= 400; day += 1) if (failsToday(state.owned[0]!, day)) failed += 1;
  assert.ok(failed > 60 && failed < 140, `${failed}`);
  state.owned = [{ id: 'farol', used: true, defect: 'dura', known: true, fitted: true, since: 1 }];
  assert.deepEqual(morning(state, SEASON_LIFE).broke, []);
  assert.deepEqual(morning(state, SEASON_LIFE + 1).broke, ['farol']);
  assert.equal(state.owned.length, 0);
});

test('a part that lasts a season keeps counting when it comes off and goes on again', () => {
  const state = newParts();
  state.owned = [{ id: 'farol', used: true, defect: 'dura', known: true, fitted: true, since: 1 }];
  unfit(state, 0);
  fit(state, 0, 20);
  assert.equal(state.owned[0]!.since, 1);
  assert.deepEqual(morning(state, SEASON_LIFE + 1).broke, ['farol']);
});

test('an order comes on the bus in its days, on the aircraft if nothing of its kind is', () => {
  const state = newParts();
  const placed = order(state, 'radio-vhf', 20);
  assert.equal(placed.arrives, 22);
  assert.deepEqual(morning(state, 21).came, []);
  assert.deepEqual(morning(state, 22).came, ['radio-vhf']);
  assert.equal(state.orders.length, 0);
  assert.equal(tuningOf(state, 22).vhf, true);
});

test('the shop opens with screen 10 or the second season; the scrapyard only with screen 10', () => {
  assert.equal(shopOpen([1, 2, 3], 1), false);
  assert.equal(shopOpen([10], 1), true);
  assert.equal(shopOpen([], 2), true);
  assert.equal(scrapOpen([], ), false);
  assert.equal(scrapOpen([10]), true);
});

test('the parts go in the save and come back; an old save has none', () => {
  const campaign = newCampaign();
  buyNew(campaign.parts, 'farol', 4);
  order(campaign.parts, 'radioaltimetro', 4);
  const back = readCampaign(JSON.parse(JSON.stringify(campaign)));
  assert.deepEqual(back.parts, campaign.parts);
  assert.deepEqual(readCampaign({ mission: 'livre' }).parts, newParts());
  // Two of a kind on in a bad save: only the first stays on.
  const bad = readParts({ owned: [{ id: 'bicos-leque', fitted: true }, { id: 'bicos-gota', fitted: true }, { id: 'nada', fitted: true }] });
  assert.deepEqual(bad.owned.map((one) => [one.id, one.fitted]), [['bicos-leque', true], ['bicos-gota', false]]);
});

test('the nozzles widen or narrow the swath and what the wind takes, the same product over it', () => {
  const high = swathAt(16, 4);
  const base = { ...high };
  const fan = nozzled({ ...high }, { width: 1.15, drift: 1.6 });
  assert.ok(fan.half > base.half && fan.kept < base.kept);
  const coarse = nozzled({ ...high }, { width: 0.9, drift: 0.25 });
  assert.ok(coarse.half < base.half && coarse.kept > base.kept);
  const same = nozzled({ ...high }, { width: 1, drift: 1 });
  assert.deepEqual(same, base);
});

test('on the aircraft: the big hopper full weighs more, the souped-up engine pulls and climbs more', async () => {
  const { SPRAYER_INSTRUCTOR } = await import('../src/game/instructor.ts');
  const { burdened } = await import('../src/game/ground.ts');
  const plain = burdened(SPRAYER_INSTRUCTOR, { load: 1, heaviness: 0, damage: [] });
  const big = burdened(SPRAYER_INSTRUCTOR, { load: 1, heaviness: 0, damage: [], tuning: { capacity: 1.3, power: 1, climb: 1 } });
  const hot = burdened(SPRAYER_INSTRUCTOR, { load: 1, heaviness: 0, damage: [], tuning: { capacity: 1, power: 1.15, climb: 1.2 } });
  assert.ok(big.thrust < plain.thrust && big.minSpeed > plain.minSpeed);
  assert.ok(hot.thrust > plain.thrust && hot.maxClimb > plain.maxClimb);
});
