import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameDate } from '../src/game/campaign.ts';
import { cloudLayout } from '../src/world/cloud-data.ts';
import { showersFor } from '../src/world/rain-data.ts';
import { declinationOn, seasonWeather } from '../src/world/weather.ts';

const season = seasonWeather(40, gameDate);

test('no two days running are the same kind, and the season is not monotonous', () => {
  for (let n = 1; n < season.length; n++) assert.notEqual(season[n]!.kind, season[n - 1]!.kind, `day ${n + 1}`);
  assert.ok(new Set(season.map((w) => w.kind)).size >= 5);
  assert.deepEqual(seasonWeather(40, gameDate), season);
});

test('September is dry and smoky; the first rain comes once, in October; then the showers', () => {
  const september = season.filter((w) => w.month === 9);
  assert.ok(september.every((w) => w.showers.chance === 0));
  assert.ok(september.some((w) => w.special === 'queimada'));
  assert.ok(september.some((w) => w.special === 'friagem'));
  const first = season.findIndex((w) => w.special === 'primeira-chuva');
  assert.equal(season[first]!.month, 10);
  assert.equal(season.filter((w) => w.special === 'primeira-chuva').length, 1);
  assert.equal(season[first]!.showers.chance, 1);
  const wet = season.filter((w) => [11, 12, 2, 3].includes(w.month));
  assert.ok(wet.filter((w) => w.showers.chance > 0.5).length > wet.length / 2);
});

test('January has its veranico, dry and hot', () => {
  const veranico = season.filter((w) => w.special === 'veranico');
  assert.ok(veranico.length >= 1);
  assert.ok(veranico.every((w) => w.month === 1 && w.showers.chance < 0.1 && w.high >= 33));
});

test('the first day, the hiring test, is fair', () => {
  assert.equal(season[0]!.kind, 'aberto');
  assert.equal(season[0]!.showers.chance, 0);
});

test('the sun walks south over the season and back', () => {
  assert.ok(Math.abs(declinationOn(1986, 9, 1) - 8) < 1.5);
  assert.ok(declinationOn(1986, 12, 22) < -23);
  assert.ok(Math.abs(declinationOn(1987, 3, 21)) < 1.5);
});

test('every day has a forecast and Rosália has two lines for it', () => {
  for (const w of season) {
    assert.ok(w.name.length > 3);
    assert.equal(w.bulletin.length, 2);
    for (const line of w.bulletin) assert.ok(line.length <= 22, line);
    assert.ok(w.low < w.high && w.noonHumidity >= 15 && w.noonHumidity <= 95);
  }
});

test('the season odds drive the showers: none at chance 0, at least two on the first rain', () => {
  const clouds = cloudLayout(1986);
  for (let day = 1; day < 60; day++) {
    assert.equal(showersFor(day, clouds, { chance: 0, least: 1, most: 3 }).length, 0);
    assert.ok(showersFor(day, clouds, { chance: 1, least: 2, most: 3 }).length >= 2);
  }
});

test('the forecast reads the wind in the radio\'s words', async () => {
  const { compassPoint, forecastLines } = await import('../src/world/weather.ts');
  assert.equal(compassPoint(45), 'NE');
  assert.equal(compassPoint(170), 'S');
  assert.equal(compassPoint(-90), 'O');
  const lines = forecastLines(season[3]!);
  assert.equal(lines.length, 4);
  assert.ok(lines[1]!.includes('DE S'));
});
