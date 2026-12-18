/**
 * Dinner (docs/jogo/campanha-longa.md, the owner, 18/12: "deixa ele viver a
 * base do PF"): Juvenal does not cook. At home, JANTAR brings the bar's plate in
 * a lunchbox, on the tab: the plain plate (only fills him up) or the plate of
 * the day, a little dearer, that leaves one boost for the next day, until the
 * night. Sleeping without dinner asks first, and a hungry night makes him wake
 * half an hour late; it never blocks the night.
 *
 * A day played is a week (game/campaign.ts), so the plate of the day turns
 * with the day played, round a menu of five.
 *
 * Pure: no DOM. It runs in the tests.
 */
import { L } from './lang.ts';
import { ECONOMY } from './economy.ts';

/** The boosts of the plate of the day, and the hungry night's penalty. */
export type Boost = 'cedo' | 'folego' | 'mao' | 'olho' | 'conversa' | 'fome';

export const BOOSTS: Record<Boost, { name: string; effect: string }> = {
  cedo: { name: L('ACORDA CEDO', 'EARLY BIRD'), effect: L('O DIA COMEÇA 30 MIN ANTES', 'THE DAY STARTS 30 MIN EARLIER') },
  folego: { name: L('FÔLEGO', 'SECOND WIND'), effect: L('O AVISO DAS 16:20 VEM ÀS 17:00', 'THE 16:20 CALL COMES AT 17:00') },
  mao: { name: L('MÃO FIRME', 'STEADY HAND'), effect: L('O MANCHE TREME MENOS', 'THE STICK SHAKES LESS') },
  olho: { name: L('OLHO BOM', 'SHARP EYE'), effect: L('A SOBREPOSIÇÃO PESA MENOS', 'OVERLAP COUNTS LESS') },
  conversa: { name: L('BOA CONVERSA', 'SMOOTH TALK'), effect: L('O CLIENTE PAGA 5% A MAIS', 'THE CLIENT PAYS 5% MORE') },
  fome: { name: L('DORMIU COM FOME', 'WENT TO BED HUNGRY'), effect: L('ACORDOU 30 MIN MAIS TARDE', 'WOKE UP 30 MIN LATE') },
};

/** The plain plate and the plate of the day, R$ (economy.ts). */
export const PLAIN_PRICE = ECONOMY.dinner;
export const SPECIAL_PRICE = ECONOMY.dinnerSpecial;

export interface Plate {
  name: string;
  boost: Exclude<Boost, 'fome'>;
}

/** The bar's menu, round the days played. */
export const MENU: readonly Plate[] = [
  { name: L('ARROZ CARRETEIRO', 'CARRETEIRO RICE'), boost: 'mao' },
  { name: L('GALINHADA COM PEQUI', 'CHICKEN RICE WITH PEQUI'), boost: 'folego' },
  { name: L('FEIJÃO TROPEIRO', 'TROPEIRO BEANS'), boost: 'cedo' },
  { name: L('VACA ATOLADA', 'BEEF AND CASSAVA STEW'), boost: 'conversa' },
  { name: L('PEIXE FRITO DO RIO', 'FRIED RIVER FISH'), boost: 'olho' },
];

/** The plate of the day on day `n`. */
export function plateOf(n: number): Plate {
  return MENU[(((Math.floor(n) - 1) % MENU.length) + MENU.length) % MENU.length]!;
}

/** What the next day carries, from how the night went: the plate's boost, the hunger, or nothing. */
export function boostAfter(night: { ate: 'nada' | 'simples' | 'do-dia'; day: number }): Boost | null {
  if (night.ate === 'nada') return 'fome';
  if (night.ate === 'do-dia') return plateOf(night.day).boost;
  return null;
}

/** The morning's start, in minutes, with the boost: half an hour earlier or later. */
export function morningStart(dayStart: number, boost: Boost | null): number {
  if (boost === 'cedo') return dayStart - 30;
  if (boost === 'fome') return dayStart + 30;
  return dayStart;
}

/** The minutes the end of the day moves on (the 15:30 and 16:20 calls, the 16:30 landing). */
export function dayEndShift(boost: Boost | null): number {
  return boost === 'folego' ? 40 : 0;
}

/** The overlap as the pay counts it: half, with a sharp eye. */
export function overlapCounted(overlap: number, boost: Boost | null): number {
  return boost === 'olho' ? overlap * 0.5 : overlap;
}

/** The payment, 5% more with smooth talk. */
export function paymentWith(payment: number, boost: Boost | null): number {
  return boost === 'conversa' ? Math.round(payment * 1.05) : payment;
}

/** The airframe's shake, less with a steady hand. */
export function shakeWith(bumpy: number, boost: Boost | null): number {
  return boost === 'mao' ? bumpy * 0.6 : bumpy;
}

/** Read back from a save: a boost, or null. */
export function readBoost(value: unknown): Boost | null {
  return typeof value === 'string' && value in BOOSTS ? (value as Boost) : null;
}
