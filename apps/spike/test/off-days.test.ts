import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameDate } from '../src/game/campaign.ts';
import { OFF_DAY_GAP, offDayFor, offDayKey, offDayPanels, seasonYear, type OffDayFacts } from '../src/game/off-days.ts';
import { seasonWeather } from '../src/world/weather.ts';

const base: OffDayFacts = { day: 10, year: 1986, month: 12, date: 8, kind: 'pancadas', special: null, licence: true, damages: 1 };

test('none in the test, in the first days, or on a marked day', () => {
  assert.equal(offDayFor({ ...base, licence: false }, []), null);
  assert.equal(offDayFor({ ...base, day: 2 }, []), null);
  assert.equal(offDayFor({ ...base, special: 'veranico' }, []), null);
  assert.equal(offDayFor(base, []), 'oficina');
});

test('the workshop waits for a damage until the rains end', () => {
  assert.equal(offDayFor({ ...base, damages: 0 }, []), null);
  assert.equal(offDayFor({ ...base, damages: 0, year: 1987, month: 3 }, []), 'oficina');
});

test('the patron saint feast falls in mid-October', () => {
  assert.equal(offDayFor({ ...base, month: 10, date: 13, kind: 'limpo' }, []), 'quermesse');
  assert.equal(offDayFor({ ...base, month: 10, date: 27, kind: 'limpo' }, []), null);
});

test('once a season, and never close together', () => {
  const had = [offDayKey('oficina', 1986, 8)];
  assert.equal(offDayFor(base, had), null, 'the same season');
  assert.equal(offDayFor({ ...base, kind: 'nublado', day: 8 + OFF_DAY_GAP - 1 }, had), null, 'too close');
  assert.equal(offDayFor({ ...base, kind: 'nublado', day: 8 + OFF_DAY_GAP }, had), 'cidade');
  assert.equal(seasonYear(1987, 3), 1986);
});

test('the season played (to about day 34) has all four', () => {
  const had: string[] = [];
  for (let n = 1; n <= 34; n += 1) {
    const w = seasonWeather(n, gameDate).at(-1)!;
    const d = gameDate(n);
    const event = offDayFor({ day: n, year: d.year, month: d.month, date: d.day, kind: w.kind, special: w.special, licence: true, damages: 1 }, had);
    if (event) had.push(offDayKey(event, seasonYear(d.year, d.month), n));
  }
  assert.deepEqual(had.map((key) => key.split('-')[0]).sort(), ['cidade', 'oficina', 'pescaria', 'quermesse']);
});

test('the frames name the player and the fix', () => {
  const panels = offDayPanels('oficina', 'JUVENAL', 'RÁDIO');
  assert.ok(panels.some((panel) => panel.lines.join(' ').includes('RÁDIO')));
  assert.ok(panels.every((panel) => panel.art === 'oficina'));
  for (const event of ['pescaria', 'quermesse', 'cidade'] as const) assert.ok(offDayPanels(event, 'JUVENAL', null).length >= 2);
});
