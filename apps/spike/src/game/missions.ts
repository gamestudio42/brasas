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

export type MissionKind = 'remedio' | 'queimada';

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

/** The notes on the bar's board today: the parcel every third day, the fire on dry days in July to September. */
export function missionsOn(day: number): MissionOffer[] {
  const out: MissionOffer[] = [];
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
  return out;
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
