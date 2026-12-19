/**
 * The work orders through the season (the owner's compressed calendar, 12/12):
 * a day played is a week, so what the farms ask for changes with the month.
 * Soy: the desiccation before planting (September, October), the weeds
 * (November), the caterpillar (December), the rust and the fungus (January,
 * March), the stink bug (February), the desiccation before the harvest
 * (April); in the off-season, the safrinha corn and the brachiaria seed. The pasture's weeds only in the rains; the rice from its planting in
 * October to the end of February; the Chapadão's big plots in the high season.
 * Each service pays its own share of the hectare (ECONOMY.hectare).
 *
 * Indexes are CONTRACTS' (world/map-mvp.ts): 0 Kaminski T1, 1 Kaminski T2 e T3,
 * 2 São Bento pasto, 3 Beira-Rio arroz, 4 Chapadão F1 a F3, 5 Boa Esperança milho (act 2:
 * main.ts puts it on the board only once Seu Arlindo has phoned), 6 Schultz, 7 Vidal,
 * 8 Takeda, 9 Santa Clara.
 *
 * Pure: no Three, no DOM. The tests read it.
 */
import { L } from './lang.ts';

export interface Service {
  /** What is sprayed, as the order writes it. */
  readonly product: string;
  /** A factor on the hectare's price. */
  readonly rate: number;
}

const SOY: Record<number, Service> = {
  9: { product: L('DESSECAÇÃO', 'DESICCATION'), rate: 0.9 },
  10: { product: L('DESSECAÇÃO', 'DESICCATION'), rate: 0.9 },
  11: { product: L('HERBICIDA', 'HERBICIDE'), rate: 1 },
  12: { product: L('INSETICIDA (LAGARTA)', 'INSECTICIDE (CATERPILLAR)'), rate: 1 },
  1: { product: L('FUNGICIDA', 'FUNGICIDE'), rate: 1.15 },
  2: { product: L('INSETICIDA (PERCEVEJO)', 'INSECTICIDE (STINK BUG)'), rate: 1 },
  3: { product: L('FUNGICIDA', 'FUNGICIDE'), rate: 1.15 },
  4: { product: L('DESSECAÇÃO PRÉ-COLHEITA', 'PRE-HARVEST DESICCATION'), rate: 0.9 },
};

/**
 * The off-season (May to August, game/campaign.ts): no soy, the safrinha corn
 * on Kaminski's plots in May and June, then the brachiaria seeded on São
 * Bento's pasture in the dry July and August. They pay less.
 */
const SAFRINHA: Record<number, Service> = {
  5: { product: L('HERBICIDA (MILHO SAFRINHA)', 'HERBICIDE (WINTER CORN)'), rate: 0.8 },
  6: { product: L('INSETICIDA (LAGARTA DO MILHO)', 'INSECTICIDE (CORN CATERPILLAR)'), rate: 0.8 },
};

/** Per contract, the months it is on the board and the service then. */
const ORDERS: Record<number, Record<number, Service>> = {
  0: { ...SOY, ...SAFRINHA },
  1: { ...SOY, ...SAFRINHA },
  2: {
    7: { product: L('SEMENTE DE BRAQUIÁRIA', 'BRACHIARIA SEED'), rate: 0.6 },
    8: { product: L('SEMENTE DE BRAQUIÁRIA', 'BRACHIARIA SEED'), rate: 0.6 },
    11: { product: L('HERBICIDA', 'HERBICIDE'), rate: 0.7 },
    12: { product: L('HERBICIDA', 'HERBICIDE'), rate: 0.7 },
    1: { product: L('HERBICIDA', 'HERBICIDE'), rate: 0.7 },
    2: { product: L('HERBICIDA', 'HERBICIDE'), rate: 0.7 },
    3: { product: L('HERBICIDA', 'HERBICIDE'), rate: 0.7 },
  },
  3: {
    10: { product: L('HERBICIDA', 'HERBICIDE'), rate: 1 },
    11: { product: L('HERBICIDA', 'HERBICIDE'), rate: 1 },
    12: { product: L('FUNGICIDA', 'FUNGICIDE'), rate: 1.15 },
    1: { product: L('FUNGICIDA (BRUSONE)', 'FUNGICIDE (BLAST)'), rate: 1.15 },
    2: { product: L('INSETICIDA', 'INSECTICIDE'), rate: 1 },
  },
  4: { 11: SOY[11]!, 12: SOY[12]!, 1: SOY[1]!, 2: SOY[2]!, 3: SOY[3]! },
  // Seu Arlindo's summer corn, and the safrinha after it. He pays a little less (and the rest in kind).
  // September too: the phone rings then (screen 13) and Rosália says the order is already on the board.
  5: {
    9: { product: L('DESSECAÇÃO (PRÉ-PLANTIO)', 'DESICCATION (PRE-PLANTING)'), rate: 0.8 },
    10: { product: L('HERBICIDA (MILHO)', 'HERBICIDE (CORN)'), rate: 0.85 },
    11: { product: L('INSETICIDA (LAGARTA-DO-CARTUCHO)', 'INSECTICIDE (FALL ARMYWORM)'), rate: 0.85 },
    12: { product: L('INSETICIDA (LAGARTA-DO-CARTUCHO)', 'INSECTICIDE (FALL ARMYWORM)'), rate: 0.85 },
    1: { product: L('FUNGICIDA (MILHO)', 'FUNGICIDE (CORN)'), rate: 0.9 },
    5: SAFRINHA[5]!,
    6: SAFRINHA[6]!,
  },
  // Dona Ingrid's soy (game/story.ts, screen 15): the whole season; she pays 30% more done well (main.ts).
  6: { ...SOY },
  // Capitão Vidal's soy, in his emergency (screen 19): the stink bug in February and March.
  7: { 1: SOY[1]!, 2: SOY[2]!, 3: SOY[3]! },
  // Seu Takeda's tomato (act 3, 3 stars): the dry-season crop of the colônia, March to October, so he
  // asks in the off-season too. Small plots by the horta: it pays well for the precision (main.ts).
  8: {
    3: { product: L('FUNGICIDA (REQUEIMA)', 'FUNGICIDE (LATE BLIGHT)'), rate: 1.3 },
    4: { product: L('FUNGICIDA (REQUEIMA)', 'FUNGICIDE (LATE BLIGHT)'), rate: 1.3 },
    5: { product: L('INSETICIDA (TRAÇA)', 'INSECTICIDE (TOMATO MOTH)'), rate: 1.3 },
    6: { product: L('INSETICIDA (MOSCA-BRANCA)', 'INSECTICIDE (WHITEFLY)'), rate: 1.3 },
    7: { product: L('INSETICIDA (TRAÇA)', 'INSECTICIDE (TOMATO MOTH)'), rate: 1.3 },
    8: { product: L('FUNGICIDA (PINTA-PRETA)', 'FUNGICIDE (EARLY BLIGHT)'), rate: 1.3 },
    9: { product: L('FUNGICIDA (PINTA-PRETA)', 'FUNGICIDE (EARLY BLIGHT)'), rate: 1.3 },
    10: { product: L('INSETICIDA (TRAÇA)', 'INSECTICIDE (TOMATO MOTH)'), rate: 1.3 },
  },
  // The Mouras' soy (act 3, 4 stars), far up on the chapada: the high season, a quarter more for the trip.
  9: Object.fromEntries([10, 11, 12, 1, 2, 3].map((month) => [month, { ...SOY[month]!, rate: SOY[month]!.rate * 1.25 }])),
};

/** The service contract `index` asks for in `month` (1..12), or null when the farm has nothing then. */
export function serviceFor(index: number, month: number): Service | null {
  return ORDERS[index]?.[month] ?? null;
}

/** Whether contract `index` is on the board in `month`. */
export function onBoard(index: number, month: number): boolean {
  return serviceFor(index, month) !== null;
}
