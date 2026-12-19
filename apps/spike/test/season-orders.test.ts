import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameDate } from '../src/game/campaign.ts';
import { ECONOMY, contractPay } from '../src/game/economy.ts';
import { onBoard, serviceFor } from '../src/game/season-orders.ts';

const SEASON = [9, 10, 11, 12, 1, 2, 3, 4];

test('every month of the season has at least two orders on the board', () => {
  for (const month of SEASON) {
    const open = [0, 1, 2, 3, 4].filter((index) => onBoard(index, month));
    assert.ok(open.length >= 2, `month ${month}: ${open}`);
  }
});

test('the soy asks for its season: desiccation, weeds, caterpillar, fungus, stink bug, desiccation', () => {
  assert.equal(serviceFor(0, 9)!.product, 'DESSECAÇÃO');
  assert.equal(serviceFor(0, 12)!.product, 'INSETICIDA (LAGARTA)');
  assert.equal(serviceFor(0, 2)!.product, 'INSETICIDA (PERCEVEJO)');
  assert.equal(serviceFor(0, 4)!.product, 'DESSECAÇÃO PRÉ-COLHEITA');
});

test('the pasture only in the rains, the rice from planting to February, the Chapadão in the high season', () => {
  assert.equal(onBoard(2, 9), false);
  assert.equal(onBoard(2, 1), true);
  assert.equal(onBoard(3, 9), false);
  assert.equal(onBoard(3, 10), true);
  assert.equal(onBoard(3, 3), false);
  assert.equal(onBoard(4, 10), false);
  assert.equal(onBoard(4, 12), true);
});

test('Seu Arlindo has work from the September he phones, through the summer corn and the safrinha', () => {
  for (const month of [9, 10, 11, 12, 1, 5, 6]) assert.equal(onBoard(5, month), true, `month ${month}`);
  assert.equal(onBoard(5, 3), false);
});

test('an easy pace pays the debt and the overhauls within the season, an expert one well before', () => {
  const needs = ECONOMY.startDebt + ECONOMY.overhauls.reduce((sum, item) => sum + item.price, 0);
  const season = (hectaresADay: number): number => {
    let money = 0;
    for (let day = 2; day <= 34; day++) {
      const { month } = gameDate(day);
      const rates = [0, 1, 2, 3, 4].map((index) => serviceFor(index, month)?.rate).filter((rate): rate is number => rate !== undefined);
      const rate = rates.reduce((a, b) => a + b, 0) / rates.length;
      money += contractPay(hectaresADay, 0.85, 0.05, 0, rate).payment;
      money -= ECONOMY.fuelTank + ECONOMY.dinner;
    }
    return money;
  };
  const easy = season(25);
  const expert = season(50);
  assert.ok(easy > needs * 1.15 && easy < needs * 2, `easy ${easy}, needs ${needs}`);
  assert.ok(expert > needs * 2.2, `expert ${expert}`);
});

test('the off-season has something to fly every month: the safrinha corn, then the brachiaria seed', () => {
  for (const month of [5, 6, 7, 8]) assert.ok([0, 1, 2, 3, 4].some((index) => onBoard(index, month)), `month ${month}`);
  assert.match(serviceFor(0, 5)!.product, /SAFRINHA/);
  assert.match(serviceFor(2, 7)!.product, /BRAQUIÁRIA/);
  assert.equal(onBoard(4, 6), false, 'no Chapadão in the dry');
});
