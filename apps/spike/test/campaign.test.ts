import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER, calendarDate, gameDate, offSeasonStart, seasonOf, seasonStart, markSeen, contractDone, deliverLicence, finishContract, flightHours, newCampaign, nextContract, readCampaign } from '../src/game/campaign.ts';

test('Juvenal is the player, his name in one place', () => {
  assert.equal(PLAYER.first, 'JUVENAL');
  assert.ok(PLAYER.name.startsWith(PLAYER.first));
});

test('a new game is the hiring test, no licence yet', () => {
  const campaign = newCampaign();
  assert.equal(campaign.mission, 'teste');
  assert.equal(campaign.licence, false);
});

test('the test passes once, and the licence comes only at the base after it', () => {
  const campaign = newCampaign();
  assert.equal(deliverLicence(campaign), false, 'not before passing');
  assert.equal(contractDone(campaign), true);
  assert.equal(contractDone(campaign), false, 'news once');
  assert.equal(campaign.licence, false);
  assert.equal(deliverLicence(campaign), true);
  assert.equal(campaign.mission, 'livre');
  assert.equal(deliverLicence(campaign), false);
  assert.equal(contractDone(campaign), false, 'free play: no test to pass');
});

test('a save from before the campaign is past the test', () => {
  const old = readCampaign(undefined);
  assert.equal(old.licence, true);
  assert.equal(old.mission, 'livre');
  const mid = readCampaign({ mission: 'teste', passed: true, licence: false, flightSeconds: 600 });
  assert.equal(mid.mission, 'teste');
  assert.equal(mid.licence, false);
  assert.equal(mid.flightSeconds, 600);
});

test('hours in the air, written the Brazilian way', () => {
  assert.equal(flightHours({ ...newCampaign(), flightSeconds: 0 }), '0,0');
  assert.equal(flightHours({ ...newCampaign(), flightSeconds: 5400 }), '1,5');
});

test('the game starts on 1 September 1986, and each day played turns the calendar a week', () => {
  assert.equal(calendarDate(1), '01/09/1986');
  assert.equal(calendarDate(2), '08/09/1986');
  assert.equal(calendarDate(5), '29/09/1986');
  assert.equal(calendarDate(6), '06/10/1986');
  // The season, September to April, in some 33 days played.
  assert.equal(calendarDate(34), '20/04/1987');
});

test('the screens seen are kept, once each; an old save has seen the first chapter', () => {
  const campaign = newCampaign();
  markSeen(campaign, [1, 2, 3]);
  markSeen(campaign, [3, 4]);
  assert.deepEqual(campaign.seen, [1, 2, 3, 4]);
  assert.deepEqual(readCampaign(undefined).seen, [1, 2, 3, 4]);
  assert.deepEqual(readCampaign({ mission: 'teste', licence: false }).seen, [1, 2, 3]);
  assert.deepEqual(readCampaign({ mission: 'livre', seen: [1, 2, 3, 4, 5, 7] }).seen, [1, 2, 3, 4, 5, 7]);
});

test('a contract done leaves the round, and the next order is one not done', () => {
  const campaign = newCampaign();
  assert.equal(finishContract(campaign, 0), true);
  assert.equal(finishContract(campaign, 0), false, 'news once');
  assert.equal(nextContract(campaign, 5, 0), 1);
  finishContract(campaign, 1);
  finishContract(campaign, 3);
  assert.equal(nextContract(campaign, 5, 1), 2);
  assert.equal(nextContract(campaign, 5, 4), 2, 'goes round the list');
});

test('every order done: a new round starts', () => {
  const campaign = newCampaign();
  for (let index = 0; index < 5; index += 1) finishContract(campaign, index);
  assert.equal(nextContract(campaign, 5, 4), 0);
  assert.deepEqual(campaign.done, []);
});

test('the done orders are kept in the save; an old save past the test has the first done', () => {
  assert.deepEqual(readCampaign({ mission: 'livre', done: [0, 2] }).done, [0, 2]);
  assert.deepEqual(readCampaign({ mission: 'livre' }).done, [0]);
  assert.deepEqual(readCampaign({ mission: 'teste', passed: false }).done, []);
  assert.deepEqual(readCampaign(undefined).done, [0]);
});

test('after April, the off-season: 6 days of three weeks, then September of the next year', () => {
  assert.equal(calendarDate(35), '27/04/1987');
  assert.equal(offSeasonStart(1), 36);
  assert.equal(calendarDate(36), '01/05/1987');
  assert.equal(calendarDate(37), '22/05/1987');
  assert.equal(calendarDate(41), '14/08/1987');
  assert.deepEqual(seasonOf(41), { season: 1, offSeason: true, dayInSeason: 6 });
  assert.equal(seasonStart(2), 42);
  assert.equal(calendarDate(42), '01/09/1987');
  assert.deepEqual(seasonOf(42), { season: 2, offSeason: false, dayInSeason: 1 });
  assert.equal(calendarDate(83), '01/09/1988');
  for (let n = 2; n < 130; n += 1) {
    const a = gameDate(n - 1);
    const b = gameDate(n);
    assert.ok(Date.UTC(b.year, b.month - 1, b.day) > Date.UTC(a.year, a.month - 1, a.day), `day ${n} after day ${n - 1}`);
  }
});
