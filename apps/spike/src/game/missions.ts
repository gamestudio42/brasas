/**
 * The side missions (campanha-longa, 4): small jobs on the bar's notes, for a
 * day, paid little. The first two:
 *
 * - Remédio: a parcel for the isolated farm, landed on the Chapadão's dirt
 *   strip and stopped there before the time runs out.
 * - Queimada (July to September, dry): a fire in the pasture south of the
 *   capão runs north to it; water laid ahead of it and on it (the hopper's
 *   mix, the boom open) puts it out. It is lost if it reaches the trees.
 *
 * The fire is a grid of 20 m cells: burning cells light their neighbours,
 * northward with the wind every SPREAD_NORTH seconds, sideways more slowly, and
 * burn out; a wet cell neither lights nor burns.
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
import { gameDate } from './campaign.ts';
import { L } from './lang.ts';

export type MissionKind = 'remedio' | 'queimada' | 'gado' | 'foto' | 'enchente';

/** A place in the world, metres (x = −east, z = north), and how the note names it. */
export interface MissionSpot {
  x: number;
  z: number;
  where: string;
}

const km = (east: number, north: number): { x: number; z: number } => ({ x: -east * 1000, z: north * 1000 });
const spot = (east: number, north: number, where: string): MissionSpot => ({ ...km(east, north), where });

/**
 * Gado perdido (May to October, dry): a herd broke a fence and strayed into the
 * cerrado. Found from low over it (GADO_REACH across, under GADO_HEIGHT), its
 * owner rides out to it. Where it is changes with the day.
 */
export const GADO_PAY = 700;
export const GADO_REACH = 70;
export const GADO_HEIGHT = 80;
export const GADO_SPOTS: readonly MissionSpot[] = [
  spot(1.3, -2.05, L('NO CERRADO AO SUL DO PASTO DO SÃO BENTO', "IN THE CERRADO SOUTH OF SÃO BENTO'S PASTURE")),
  spot(0.85, 0.95, L('PERTO DA ESCARPA, AO NORTE DO SCHULTZ', 'BY THE ESCARPMENT, NORTH OF SCHULTZ')),
  spot(-1.75, -0.35, L('NA VEREDA A OESTE DO RIO', 'IN THE VEREDA WEST OF THE RIVER')),
  spot(1.6, -0.15, L('ENTRE A BOA ESPERANÇA E O SCHULTZ', 'BETWEEN BOA ESPERANÇA AND SCHULTZ')),
];
export const gadoSpotFor = (day: number): MissionSpot => GADO_SPOTS[day % GADO_SPOTS.length]!;

/**
 * Foto aérea: a farm wants its picture from the air, three frames over three
 * marks (white crosses on the ground): passed over within FOTO_REACH, between
 * FOTO_LOW and FOTO_HIGH above the ground, the wings level (under FOTO_BANK).
 */
export const FOTO_PAY = 900;
export const FOTO_REACH = 90;
export const FOTO_LOW = 120;
export const FOTO_HIGH = 320;
export const FOTO_BANK = 0.2;
export const FOTO_FARMS: readonly { farm: string; marks: readonly MissionSpot[] }[] = [
  { farm: 'Kaminski', marks: [spot(1.0, -1.07, L('A SEDE', 'THE HOUSE')), spot(0.3, -0.725, 'T1'), spot(0.955, -0.525, 'T3')] },
  { farm: 'Schultz', marks: [spot(0.97, 0.28, L('A SEDE', 'THE HOUSE')), spot(0.85, 0.075, L('A SOJA', 'THE SOY')), spot(1.5, 0.52, L('O MILHO', 'THE CORN'))] },
  { farm: 'Beira-Rio', marks: [spot(-0.75, 0.55, L('A SEDE', 'THE HOUSE')), spot(-0.7, 0.14, L('O ARROZ', 'THE RICE')), spot(-1.1, 0.1, L('O RIO', 'THE RIVER'))] },
];
export const fotoFarmFor = (day: number): (typeof FOTO_FARMS)[number] => FOTO_FARMS[day % FOTO_FARMS.length]!;

/** Whether a pass at (x, z), `height` over the ground and banked `bank` rad, takes the frame over `mark`. */
export function photoTaken(mark: { x: number; z: number }, x: number, z: number, height: number, bank: number): boolean {
  return Math.hypot(mark.x - x, mark.z - z) < FOTO_REACH && height >= FOTO_LOW && height <= FOTO_HIGH && Math.abs(bank) < FOTO_BANK;
}

/**
 * Enchente (December to February, the rains): the river is out of its banks
 * and a family is on its roof by the water. The sack of food goes down on them
 * from low (the boom's lever drops it): within ENCHENTE_REACH, under ENCHENTE_HEIGHT.
 */
export const ENCHENTE_PAY = 1000;
export const ENCHENTE_REACH = 35;
export const ENCHENTE_HEIGHT = 45;
export const ENCHENTE_AT: MissionSpot = spot(-1.15, -0.3, L('NA BEIRA DO RIO, ACIMA DA CIDADE', 'BY THE RIVER, ABOVE TOWN'));
/** The flood's water round the house, m. */
export const FLOOD_RADIUS = 140;

/** Whether `x, z` at `height` is a drop on the roof. */
export function dropHits(x: number, z: number, height: number): boolean {
  return Math.hypot(ENCHENTE_AT.x - x, ENCHENTE_AT.z - z) < ENCHENTE_REACH && height < ENCHENTE_HEIGHT;
}

/** Whether a low pass at (x, z) finds the herd of `day`. */
export function herdFound(day: number, x: number, z: number, height: number): boolean {
  const herd = gadoSpotFor(day);
  return Math.hypot(herd.x - x, herd.z - z) < GADO_REACH && height < GADO_HEIGHT;
}

/** The most notes on the board in a day. */
export const MAX_NOTES = 3;

export interface MissionOffer {
  kind: MissionKind;
  title: string;
  lines: string[];
  pay: number;
}

export const REMEDIO_PAY = 600;
export const QUEIMADA_PAY = 1200;
/** Game minutes to land the parcel, from when it is taken. */
export const REMEDIO_MINUTES = 90;

/**
 * The notes on the bar's board today: the parcel every third day, the fire on
 * dry days in July to September, the strayed cattle in the dry months, a
 * photograph now and then, the flood in the rains. MAX_NOTES at most.
 */
export function missionsOn(day: number): MissionOffer[] {
  const out: MissionOffer[] = [];
  const now = gameDate(day).month;
  if ([12, 1, 2].includes(now) && day % 3 === 1)
    out.push({
      kind: 'enchente',
      title: L('ENCHENTE NO RIO', 'FLOOD ON THE RIVER'),
      lines: [L(`UMA FAMÍLIA ILHADA NO TELHADO, ${ENCHENTE_AT.where}.`, `A FAMILY STRANDED ON THEIR ROOF, ${ENCHENTE_AT.where}.`), L('SOLTAR O SACO DE MANTIMENTO BAIXO, EM CIMA DELES (A BARRA).', 'DROP THE FOOD SACK LOW, RIGHT ON THEM (THE BOOM).')],
      pay: ENCHENTE_PAY,
    });
  if (day % 3 === 0)
    out.push({
      kind: 'remedio',
      title: L('REMÉDIO PARA O CHAPADÃO', 'MEDICINE FOR THE CHAPADÃO'),
      lines: [L('UM PACOTE DA FARMÁCIA PARA A FAZENDA ISOLADA.', 'A PARCEL FROM THE CHEMIST FOR THE ISOLATED FARM.'), L(`POUSAR NA PISTA DO CHAPADÃO EM ${REMEDIO_MINUTES} MINUTOS.`, `LAND ON THE CHAPADÃO STRIP WITHIN ${REMEDIO_MINUTES} MINUTES.`)],
      pay: REMEDIO_PAY,
    });
  const month = gameDate(day).month;
  if (month >= 7 && month <= 9 && day % 2 === 1)
    out.push({
      kind: 'queimada',
      title: L('QUEIMADA NO PASTO', 'GRASS FIRE'),
      lines: [L('O FOGO CORRE PARA O CAPÃO, A LESTE DO RIO.', 'THE FIRE RUNS TO THE WOODS, EAST OF THE RIVER.'), L('JOGAR ÁGUA NA FRENTE DELE E EM CIMA.', 'LAY WATER AHEAD OF IT AND ON IT.')],
      pay: QUEIMADA_PAY,
    });
  if (month >= 5 && month <= 10 && day % 4 === 1)
    out.push({
      kind: 'gado',
      title: L('GADO PERDIDO', 'STRAYED CATTLE'),
      lines: [L(`O GADO ARREBENTOU A CERCA. DIZEM QUE ESTÁ ${gadoSpotFor(day).where}.`, `THE CATTLE BROKE THE FENCE. THEY SAY THEY ARE ${gadoSpotFor(day).where}.`), L(`ACHAR VOANDO BAIXO, ABAIXO DE ${GADO_HEIGHT} M.`, `FIND THEM FLYING LOW, UNDER ${GADO_HEIGHT} M.`)],
      pay: GADO_PAY,
    });
  if (day % 5 === 2) {
    const farm = fotoFarmFor(day);
    out.push({
      kind: 'foto',
      title: L(`FOTO AÉREA DA ${farm.farm.toUpperCase()}`, `AERIAL PHOTO OF ${farm.farm.toUpperCase()}`),
      lines: [L(`TRÊS FOTOS SOBRE AS CRUZES BRANCAS: ${farm.marks.map((m) => m.where).join(', ')}.`, `THREE FRAMES OVER THE WHITE CROSSES: ${farm.marks.map((m) => m.where).join(', ')}.`), L(`DE ${FOTO_LOW} A ${FOTO_HIGH} M, ASA NIVELADA.`, `${FOTO_LOW} TO ${FOTO_HIGH} M, WINGS LEVEL.`)],
      pay: FOTO_PAY,
    });
  }
  return out.slice(0, MAX_NOTES);
}

// ---------------------------------------------------------------------------
// The fire

export const FIRE_CELL = 20;
export const SPREAD_NORTH = 14;
export const SPREAD_SIDE = 30;
export const BURN_SECONDS = 45;

/** 0 dry grass, 1 burning, 2 burnt out, 3 wet. */
export type Cell = 0 | 1 | 2 | 3;

export interface Fire {
  /** The grid's corner in world metres (its south-west: x = −east, so the columns run east, x falling), its size in cells. */
  x0: number;
  z0: number;
  cols: number;
  rows: number;
  cells: Uint8Array;
  /** Seconds each burning cell has burned, and since it last spread. */
  age: Float32Array;
  clock: { north: number; side: number };
  /** Reached the last row (the trees), or put out. */
  lost: boolean;
  out: boolean;
}

/** A fire on `cols` × `rows` cells from the corner, lit along the first row's middle. */
export function newFire(x0: number, z0: number, cols: number, rows: number): Fire {
  const fire: Fire = { x0, z0, cols, rows, cells: new Uint8Array(cols * rows), age: new Float32Array(cols * rows), clock: { north: 0, side: 0 }, lost: false, out: false };
  const from = Math.floor(cols * 0.25);
  const to = Math.ceil(cols * 0.75);
  for (let c = from; c < to; c += 1) fire.cells[c] = 1;
  return fire;
}

/** The cell's centre in the world (the columns run east from x0: x falls). */
export function cellCentre(fire: Fire, index: number): { x: number; z: number } {
  const c = index % fire.cols;
  const r = Math.floor(index / fire.cols);
  return { x: fire.x0 - (c + 0.5) * FIRE_CELL, z: fire.z0 + (r + 0.5) * FIRE_CELL };
}

/** Water laid in a circle (the swath's half width round where the mix lands). */
export function wet(fire: Fire, x: number, z: number, radius: number): number {
  let hit = 0;
  for (let i = 0; i < fire.cells.length; i += 1) {
    const p = cellCentre(fire, i);
    if (Math.hypot(p.x - x, p.z - z) > radius + FIRE_CELL * 0.5) continue;
    if (fire.cells[i] === 0 || fire.cells[i] === 1) {
      fire.cells[i] = 3;
      hit += 1;
    }
  }
  return hit;
}

/** `dt` seconds of fire. */
export function stepFire(fire: Fire, dt: number): void {
  if (fire.lost || fire.out) return;
  fire.clock.north += dt;
  fire.clock.side += dt;
  const north = fire.clock.north >= SPREAD_NORTH;
  const side = fire.clock.side >= SPREAD_SIDE;
  if (north) fire.clock.north = 0;
  if (side) fire.clock.side = 0;
  const light: number[] = [];
  let burning = 0;
  for (let i = 0; i < fire.cells.length; i += 1) {
    if (fire.cells[i] !== 1) continue;
    fire.age[i] = fire.age[i]! + dt;
    if (fire.age[i]! >= BURN_SECONDS) {
      fire.cells[i] = 2;
      continue;
    }
    burning += 1;
    const c = i % fire.cols;
    const r = Math.floor(i / fire.cols);
    if (north && r + 1 < fire.rows) light.push(i + fire.cols);
    if (side && c > 0) light.push(i - 1);
    if (side && c + 1 < fire.cols) light.push(i + 1);
  }
  for (const i of light) {
    if (fire.cells[i] !== 0) continue;
    fire.cells[i] = 1;
    fire.age[i] = 0;
    burning += 1;
    if (Math.floor(i / fire.cols) === fire.rows - 1) fire.lost = true;
  }
  if (burning === 0) fire.out = true;
}

export const burningCount = (fire: Fire): number => fire.cells.reduce((sum, cell) => sum + (cell === 1 ? 1 : 0), 0);
