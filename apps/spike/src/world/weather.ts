/**
 * The day's weather (the owner's plan, 12/12): the season sets the odds, the
 * date draws the day, and no two days in a row are the same kind. A day played
 * is a week of the campaign (game/campaign.ts), so September is dry and smoky,
 * the first rain comes in October, the afternoon showers fill November to
 * March, January has its veranico, and the rain thins out in April.
 *
 * It nudges what the rest already does (world/daylight.ts, world/clouds.ts,
 * world/rain-data.ts, the wind in main.ts): it never fails a contract nor fines.
 * The player reads it in the world and from Rosália, not on a HUD.
 *
 * Pure: no Three, no DOM. The tests read it.
 */

export type DayKind = 'limpo' | 'aberto' | 'nublado' | 'pancadas' | 'ventoso' | 'abafado';
export type Special = 'queimada' | 'friagem' | 'primeira-chuva' | 'veranico';

export interface Weather {
  readonly kind: DayKind;
  readonly special: Special | null;
  /** The game date, and the sun's declination on it (degrees, + north). */
  readonly month: number;
  readonly declination: number;
  /** Where the wind comes from (degrees clockwise from north) and a factor on its speed. */
  readonly windFrom: number;
  readonly windScale: number;
  /** Added to the daylight's humidity (0..1): the mist lasts longer or shorter. */
  readonly humidity: number;
  /** A factor on the haze density, and smoke mixed into its colour (0..1). */
  readonly haze: number;
  readonly smoke: number;
  /** A factor on how many cloud families are in the sky (1 the usual). */
  readonly cover: number;
  /** The afternoon showers: the chance of any, and how many (world/rain-data.ts). */
  readonly showers: { readonly chance: number; readonly least: number; readonly most: number };
  /** For the hangar's thermometer and hygrometer: the day's low and high, °C, and the air's humidity at noon, %. */
  readonly low: number;
  readonly high: number;
  readonly noonHumidity: number;
  /** The forecast's words (the clipboard, the hangar). */
  readonly name: string;
  /** Rosália on the radio at the day's start: two short lines. */
  readonly bulletin: readonly [string, string];
}

/** The season by month (1..12): how often it rains, how damp, how hot. */
const SEASON: Record<number, { rain: number; damp: number; high: number }> = {
  1: { rain: 0.8, damp: 0.1, high: 30 },
  2: { rain: 0.85, damp: 0.12, high: 29 },
  3: { rain: 0.75, damp: 0.1, high: 29 },
  4: { rain: 0.4, damp: 0.02, high: 30 },
  5: { rain: 0.12, damp: -0.06, high: 29 },
  6: { rain: 0.03, damp: -0.12, high: 28 },
  7: { rain: 0.02, damp: -0.15, high: 29 },
  8: { rain: 0.03, damp: -0.18, high: 32 },
  9: { rain: 0, damp: -0.18, high: 34 },
  10: { rain: 0.55, damp: -0.04, high: 33 },
  11: { rain: 0.75, damp: 0.06, high: 31 },
  12: { rain: 0.85, damp: 0.1, high: 30 },
};

/** Each kind's touch on the day. `wet`: it is a rainy kind, drawn more often in the rainy months. */
const KINDS: Record<DayKind, { wet: boolean; windScale: number; humidity: number; haze: number; cover: number; showers: number; most: number; warm: number; name: string }> = {
  limpo: { wet: false, windScale: 1, humidity: -0.08, haze: 0.85, cover: 0.35, showers: 0, most: 1, warm: 1, name: 'CÉU LIMPO' },
  aberto: { wet: false, windScale: 1, humidity: 0, haze: 1, cover: 0.85, showers: 0.35, most: 1, warm: 0, name: 'POUCAS NUVENS' },
  ventoso: { wet: false, windScale: 1.25, humidity: -0.05, haze: 0.9, cover: 0.75, showers: 0.25, most: 1, warm: -1, name: 'VENTO FORTE' },
  abafado: { wet: true, windScale: 0.6, humidity: 0.05, haze: 1.3, cover: 0.9, showers: 1, most: 3, warm: 2, name: 'ABAFADO, TEMPORAL À TARDE' },
  pancadas: { wet: true, windScale: 1.05, humidity: 0.06, haze: 1.05, cover: 1.1, showers: 1, most: 3, warm: 0, name: 'PANCADAS À TARDE' },
  nublado: { wet: true, windScale: 0.9, humidity: 0.14, haze: 1.25, cover: 1.35, showers: 0.8, most: 2, warm: -2, name: 'NUBLADO, ÚMIDO' },
};
const KIND_LIST = Object.keys(KINDS) as DayKind[];

/** What Rosália says of each kind, a couple of ways; the date picks one. At most 22 letters a line: the radio's display. */
const SAYS: Record<DayKind | Special, readonly (readonly [string, string])[]> = {
  limpo: [
    ['CÉU LIMPINHO HOJE,', 'NEM UMA NUVEM.'],
    ['DIA SECO E BONITO:', 'A CALDA SECA LIGEIRO.'],
  ],
  aberto: [
    ['UMAS NUVENZINHAS,', 'DIA BOM DE SERVIÇO.'],
    ['TEMPO FIRME HOJE.', 'SE CHOVER, É POUCO.'],
  ],
  ventoso: [
    ['VENTO FORTE HOJE!', 'OLHA A BIRUTA, VIU?'],
    ['TÁ VENTANDO MUITO.', 'A DERIVA VAI LONGE.'],
  ],
  abafado: [
    ['ABAFADO, CALOR DANADO.', 'DE TARDE VEM TEMPORAL.'],
    ['MORMAÇO DESDE CEDO.', 'TRABALHA DE MANHÃ.'],
  ],
  pancadas: [
    ['MANHÃ BOA, TARDE COM', 'PANCADA. DESVIA DELAS.'],
    ['O RÁDIO FALOU EM', 'PANCADA À TARDE.'],
  ],
  nublado: [
    ['CÉU FECHADO, ORVALHO.', 'A NÉVOA DEMORA HOJE.'],
    ['NUBLADO E FRESQUINHO.', 'NEBLINA NAS GROTAS.'],
  ],
  queimada: [['QUEIMADA LÁ NA SERRA.', 'CÉU AMARELO DE FUMAÇA.']],
  friagem: [['ENTROU FRIAGEM! DEZ', 'GRAUS CEDO. VENTO SUL.']],
  'primeira-chuva': [['CHEIRO DE CHUVA, VIU?', 'HOJE CAI A PRIMEIRA!']],
  veranico: [['VERANICO, SOL QUENTE.', 'O POVO REZA POR CHUVA.']],
};

function random(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The sun's declination on a date, degrees: about +8 at September's start, −23 at Christmas. */
export function declinationOn(year: number, month: number, day: number): number {
  const n = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000 + 1;
  return -23.44 * Math.cos(((2 * Math.PI) / 365) * (n + 10));
}

/** The day's special, if any, from its date (a week each: one day played). */
export function specialOn(month: number, day: number, firstRain: boolean): Special | null {
  if (month === 9 && day >= 8 && day <= 14) return 'queimada';
  if (month === 9 && day >= 22 && day <= 28) return 'friagem';
  if (firstRain) return 'primeira-chuva';
  if (month === 1 && day >= 10 && day <= 23) return 'veranico';
  return null;
}

function kindFor(seed: number, month: number, previous: DayKind | null, dry: boolean): DayKind {
  const season = SEASON[month]!;
  const rand = random(seed * 31 + 7);
  const weights = KIND_LIST.map((kind) => (kind === previous || (dry && KINDS[kind].wet) ? 0 : KINDS[kind].wet ? 0.1 + season.rain : 1.05 - season.rain));
  let pick = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < KIND_LIST.length; i++) {
    pick -= weights[i]!;
    if (pick < 0) return KIND_LIST[i]!;
  }
  return KIND_LIST.find((kind) => kind !== previous)!;
}

/**
 * The weather of day `n` played, at its `date`; `previous` is the day before's
 * kind (never the same twice running) and `rainedBefore` says whether the rains
 * have come yet this season (the first one is a day of its own).
 */
export function weatherOn(n: number, date: { year: number; month: number; day: number }, previous: DayKind | null, rainedBefore: boolean): Weather {
  const { month } = date;
  const season = SEASON[month]!;
  const firstRain = !rainedBefore && month >= 10 && month <= 12;
  const special = n === 1 ? null : specialOn(month, date.day, firstRain);
  // Day 1 is the hiring test: a fair day. Before the first rain, the dry kinds only.
  let kind: DayKind = n === 1 ? 'aberto' : kindFor(n, month, previous, !rainedBefore && !firstRain);
  // The specials' own sky: a still, smoky day; a clear cold one; the first rain's heavy one; the veranico's glare.
  const own: Partial<Record<Special, DayKind>> = { queimada: 'limpo', friagem: 'ventoso', 'primeira-chuva': 'abafado', veranico: 'limpo' };
  if (special && own[special]) kind = own[special] === previous ? 'aberto' : own[special]!;
  const k = KINDS[kind];
  const rand = random(n * 131 + 3);
  let windFrom = 45 + (rand() - 0.5) * 80;
  let windScale = k.windScale;
  let humidity = season.damp + k.humidity;
  let haze = k.haze;
  let smoke = 0;
  let cover = k.cover;
  // Before the first rain there is none; after it, the season's odds on the kind's.
  let chance = !rainedBefore && !firstRain ? 0 : Math.min(1, k.showers * (0.4 + season.rain));
  let least = 1;
  let most = k.most;
  let high = season.high + k.warm + Math.round((rand() - 0.5) * 2);
  let low = high - (humidity > 0 ? 9 : 14);
  let name = k.name;
  if (special === 'queimada') {
    smoke = 0.55;
    haze *= 1.7;
    windScale = 0.8;
    cover = Math.min(cover, 0.4);
    name = 'FUMAÇA DE QUEIMADA';
  } else if (special === 'friagem') {
    windFrom = 170 + (rand() - 0.5) * 30;
    windScale = 1.15;
    humidity = -0.2;
    haze = 0.65;
    cover = 0.3;
    high = 25;
    low = 10;
    name = 'FRIAGEM, VENTO SUL';
  } else if (special === 'primeira-chuva') {
    chance = 1;
    least = 2;
    most = 3;
    cover = Math.max(cover, 1.15);
    haze = Math.max(haze, 1.1);
    name = 'A PRIMEIRA CHUVA';
  } else if (special === 'veranico') {
    chance = 0.05;
    most = 1;
    cover = Math.min(cover, 0.5);
    humidity = Math.min(humidity, -0.08);
    high = Math.max(high, 33);
    name = 'VERANICO';
  }
  const noonHumidity = Math.round(Math.min(95, Math.max(15, 45 + 160 * humidity + (chance > 0.5 ? 10 : 0))));
  const lines = SAYS[special ?? kind];
  const bulletin = lines[Math.floor(rand() * lines.length)]!;
  return {
    kind,
    special,
    month,
    declination: declinationOn(date.year, month, date.day),
    windFrom,
    windScale,
    humidity,
    haze,
    smoke,
    cover,
    showers: { chance, least, most },
    low,
    high,
    noonHumidity,
    name,
    bulletin,
  };
}

/** The season so far, day by day from day 1: each day's weather, so the kinds never repeat and the first rain comes once. */
export function seasonWeather(days: number, dateOf: (n: number) => { year: number; month: number; day: number }): Weather[] {
  const out: Weather[] = [];
  let previous: DayKind | null = null;
  let rained = false;
  for (let n = 1; n <= days; n++) {
    const weather = weatherOn(n, dateOf(n), previous, rained);
    if (weather.showers.chance > 0) rained = true;
    previous = weather.kind;
    out.push(weather);
  }
  return out;
}

const POINTS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
/** Where the wind comes from, in the radio's words (N, NE, L, ...). */
export function compassPoint(from: number): string {
  return POINTS[Math.round((((from % 360) + 360) % 360) / 45) % 8]!;
}

/** The forecast as the paper and the radio read it: the sky, the wind, the heat, the air at noon. */
export function forecastLines(w: Weather): string[] {
  const wind = w.windScale >= 1.2 ? 'FORTE' : w.windScale <= 0.7 ? 'FRACO' : 'MODERADO';
  return [w.name + '.', `VENTO ${wind} DE ${compassPoint(w.windFrom)}.`, `MÍNIMA ${w.low}°, MÁXIMA ${w.high}°.`, `UMIDADE AO MEIO-DIA: ${w.noonHumidity}%.`];
}
