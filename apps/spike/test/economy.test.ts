import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORCED_LANDING_COST } from '../src/game/day.ts';
import { ECONOMY, collect, contractPay, owe, daySummary, earn, newLedger, nextOverhaul, onTab, payDebt, payOverhaul, payTab, readLedger, reais, repairBill, seasonSummary, spend } from '../src/game/economy.ts';

test('day 1 starts with a little cash and the debt to Dona Dulce', () => {
  const ledger = newLedger();
  assert.equal(ledger.cash, ECONOMY.startCash);
  assert.equal(ledger.debt, ECONOMY.startDebt);
  assert.equal(ledger.tab, 0);
});

test('earning and spending move the cash and leave a line each', () => {
  const ledger = newLedger();
  earn(ledger, 1, 'CONTRATO KAMINSKI', 2500);
  spend(ledger, 1, 'COMBUSTÍVEL', 90);
  assert.equal(ledger.cash, ECONOMY.startCash + 2500 - 90);
  assert.deepEqual(ledger.entries.slice(-2).map((e) => e.value), [2500, -90]);
});

test('a bill bigger than the cash goes on the debt, never refused', () => {
  const ledger = newLedger();
  const short = spend(ledger, 2, 'CONSERTO', ECONOMY.startCash + 300);
  assert.equal(short, 300);
  assert.equal(ledger.cash, 0);
  assert.equal(ledger.debt, ECONOMY.startDebt + 300);
  assert.equal(ledger.entries.at(-1)!.text, 'DONA DULCE ADIANTOU');
});

test('the tab grows without cash and is paid as far as the cash goes', () => {
  const ledger = newLedger();
  onTab(ledger, 1, 'PRATO FEITO', 18);
  onTab(ledger, 1, 'PRATO FEITO', 18);
  assert.equal(ledger.tab, 36);
  assert.equal(ledger.cash, ECONOMY.startCash);
  assert.equal(payTab(ledger, 2), 36);
  assert.equal(ledger.tab, 0);
  assert.equal(ledger.cash, ECONOMY.startCash - 36);
});

test('paying the debt stops at the cash', () => {
  const ledger = newLedger();
  assert.equal(payDebt(ledger, 1, 10_000), ECONOMY.startCash);
  assert.equal(ledger.cash, 0);
  assert.equal(ledger.debt, ECONOMY.startDebt - ECONOMY.startCash);
});

test('a contract pays the hectares at the price, times the quality', () => {
  assert.equal(contractPay(20, 1, 0, 0).payment, 20 * ECONOMY.hectare);
  assert.ok(contractPay(20, 0.7, 0.1, 0).payment < 20 * ECONOMY.hectare);
  assert.equal(contractPay(20, 0, 0, 0).payment, 0);
});

test('repairs: a price per damage, counted once', () => {
  const bill = repairBill(['trem-torto', 'arranhado', 'arranhado']);
  assert.equal(bill.items.length, 2);
  assert.equal(bill.total, ECONOMY.repairs['trem-torto']! + ECONOMY.repairs.arranhado!);
});

test('the day in short leaves out the starting balance and the loans', () => {
  const ledger = newLedger();
  earn(ledger, 1, 'CONTRATO', 1000);
  spend(ledger, 1, 'REBOQUE', 120);
  spend(ledger, 2, 'CONSERTO', 5000);
  assert.deepEqual(daySummary(ledger, 1), { earned: 1000, spent: 120, cash: ledger.cash });
  assert.equal(daySummary(ledger, 2).spent, 5000);
});

test('a ledger read from a save: missing parts start fresh, the statement is kept', () => {
  assert.deepEqual(readLedger(null), newLedger());
  const back = readLedger({ cash: 50, debt: 10, tab: 3, entries: [{ day: 4, text: 'X', value: 5 }] });
  assert.equal(back.cash, 50);
  assert.equal(back.entries.length, 1);
  assert.equal(readLedger({ cash: 'a' }).cash, ECONOMY.startCash);
});

test('reais: thousands with a dot', () => {
  assert.equal(reais(18000), 'R$ 18.000');
  assert.equal(reais(-90), '-R$ 90');
  assert.equal(reais(5), 'R$ 5');
});

test('a contract done is owed until collected at the co-op', () => {
  const ledger = newLedger();
  owe(ledger, 'CONTRATO KAMINSKI T1', 2300);
  assert.equal(ledger.cash, ECONOMY.startCash);
  assert.equal(collect(ledger, 3), 2300);
  assert.equal(ledger.cash, ECONOMY.startCash + 2300);
  assert.equal(ledger.owed.length, 0);
  assert.equal(collect(ledger, 3), 0);
});

test('the forced landing costs the same in day.ts and in the price list', () => {
  assert.equal(FORCED_LANDING_COST, ECONOMY.forcedLanding);
});

test('the overhauls go a stage at a time, in cash only', () => {
  assert.equal(nextOverhaul(0)?.stage, 1);
  assert.equal(nextOverhaul(3), null);
  const ledger = newLedger();
  assert.equal(payOverhaul(ledger, 1, 0), false, 'R$ 400 does not pay it');
  assert.equal(ledger.debt, ECONOMY.startDebt, 'and Dona Dulce does not lend for it');
  ledger.cash = 3000;
  assert.equal(payOverhaul(ledger, 1, 0), true);
  assert.equal(ledger.cash, 3000 - nextOverhaul(0)!.price);
});

test('a season in money: what came in and went out between two days, and the best payment', () => {
  const ledger = newLedger();
  earn(ledger, 3, 'T1', 2000);
  earn(ledger, 10, 'CHAPADÃO', 5000);
  spend(ledger, 10, 'COMBUSTÍVEL', 300);
  earn(ledger, 40, 'DEPOIS', 9000);
  const s = seasonSummary(ledger, 1, 35);
  assert.equal(s.earned, 7000, 'the opening balance does not count');
  assert.equal(s.spent, 300);
  assert.equal(s.best?.text, 'CHAPADÃO');
});
