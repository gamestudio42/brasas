/**
 * The work orders through the season (the owner's compressed calendar, 12/12):
 * a day played is a week, so what the farms ask for changes with the month.
 * Soy: the desiccation before planting (September, October), the weeds
 * (November), the caterpillar (December), the rust and the fungus (January,
 * March), the stink bug (February), the desiccation before the harvest
 * (April). The pasture's weeds only in the rains; the rice from its planting in
 * October to the end of February; the Chapadão's big plots in the high season.
 * Each service pays its own share of the hectare (ECONOMY.hectare).
 *
 * Indexes are CONTRACTS' (world/map-mvp.ts): 0 Kaminski T1, 1 Kaminski T2 e T3,
 * 2 São Bento pasto, 3 Beira-Rio arroz, 4 Chapadão F1 a F3.
 *
 * Pure: no Three, no DOM. The tests read it.
 */

export interface Service {
  /** What is sprayed, as the order writes it. */
  readonly product: string;
  /** A factor on the hectare's price. */
  readonly rate: number;
}

const SOY: Record<number, Service> = {
  9: { product: 'DESSECAÇÃO', rate: 0.9 },
  10: { product: 'DESSECAÇÃO', rate: 0.9 },
  11: { product: 'HERBICIDA', rate: 1 },
  12: { product: 'INSETICIDA (LAGARTA)', rate: 1 },
  1: { product: 'FUNGICIDA', rate: 1.15 },
  2: { product: 'INSETICIDA (PERCEVEJO)', rate: 1 },
  3: { product: 'FUNGICIDA', rate: 1.15 },
  4: { product: 'DESSECAÇÃO PRÉ-COLHEITA', rate: 0.9 },
};

/** Per contract, the months it is on the board and the service then. */
const ORDERS: Record<number, Record<number, Service>> = {
  0: SOY,
  1: SOY,
  2: {
    11: { product: 'HERBICIDA', rate: 0.7 },
    12: { product: 'HERBICIDA', rate: 0.7 },
    1: { product: 'HERBICIDA', rate: 0.7 },
    2: { product: 'HERBICIDA', rate: 0.7 },
    3: { product: 'HERBICIDA', rate: 0.7 },
  },
  3: {
    10: { product: 'HERBICIDA', rate: 1 },
    11: { product: 'HERBICIDA', rate: 1 },
    12: { product: 'FUNGICIDA', rate: 1.15 },
    1: { product: 'FUNGICIDA (BRUSONE)', rate: 1.15 },
    2: { product: 'INSETICIDA', rate: 1 },
  },
  4: { 11: SOY[11]!, 12: SOY[12]!, 1: SOY[1]!, 2: SOY[2]!, 3: SOY[3]! },
};

/** The service contract `index` asks for in `month` (1..12), or null when the farm has nothing then. */
export function serviceFor(index: number, month: number): Service | null {
  return ORDERS[index]?.[month] ?? null;
}

/** Whether contract `index` is on the board in `month`. */
export function onBoard(index: number, month: number): boolean {
  return serviceFor(index, month) !== null;
}
