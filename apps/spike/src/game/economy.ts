/**
 * The money: Juvenal's cash, what he owes Dona Dulce (the Aero Brasa's owner,
 * who lent him the aircraft and is patient about it), the tab at the bar, and
 * the statement, a line per thing paid or earned, with its day.
 *
 * Every price is here, in ECONOMY, to balance in one place. Nothing is meant
 * to hurt: a bill bigger than the cash is not refused, Dona Dulce covers the
 * difference and it goes on the debt.
 *
 * Pure: no Three, no DOM. It runs in the tests.
 */
import { L } from './lang.ts';
export const ECONOMY = {
  /** Day 1: a little in the pocket, a big debt to Dona Dulce for the aircraft. */
  startCash: 400,
  startDebt: 18000,
  /**
   * What a hectare treated pays at full quality, before the service's share
   * (game/season-orders.ts: 0.7 the pasture to 1.15 a fungicide). Balanced
   * (12/12) for a season of some 33 days played: an easy pace, 25 ha a day,
   * makes about R$ 40 mil; the debt and the three overhauls are R$ 29,5 mil.
   */
  hectare: 65,
  /** The 16:20 forced landing's repair (day.ts uses it). */
  forcedLanding: 180,
  /** The tractor that drags the aircraft back to the strip. */
  tow: 120,
  /** A full tank of fuel; the calda is the farmer's product, it costs nothing. */
  fuelTank: 90,
  /** The bar's plate of the day, on the tab. */
  dinner: 18,
  /** The plate of the day (game/meals.ts), with its boost for the next day. */
  dinnerSpecial: 26,
  /** The bench's repairs, by damage (ground.ts). */
  repairs: {
    'trem-torto': 650,
    'helice-lascada': 900,
    'tela-rasgada': 380,
    arranhado: 150,
  } as Record<string, number>,
  /**
   * Seu Ozias's overhauls, each the next stage of the aircraft (0 to 3), paid
   * in cash: Dona Dulce lends for the repairs, not for the improvements.
   */
  overhauls: [
    { stage: 1, name: L('MOTOR REVISADO E RÁDIO NOVO', 'ENGINE OVERHAUL AND NEW RADIO'), price: 2500 },
    { stage: 2, name: L('ASA ALINHADA E CABOS NOVOS', 'WING TRUED AND NEW CABLES'), price: 3800 },
    { stage: 3, name: L('BARRA, BICOS E PAINEL', 'BOOM, NOZZLES AND PANEL'), price: 5200 },
  ],
  /** How many lines the statement keeps. */
  lines: 40,
} as const;

export interface Entry {
  day: number;
  text: string;
  /** Plus earned, minus spent. */
  value: number;
}

export interface Ledger {
  cash: number;
  debt: number;
  /** The bar's tab: what is owed there. */
  tab: number;
  /** Contracts done and not yet collected at the co-op. */
  owed: { text: string; value: number }[];
  entries: Entry[];
}

export function newLedger(): Ledger {
  return { cash: ECONOMY.startCash, debt: ECONOMY.startDebt, tab: 0, owed: [], entries: [{ day: 1, text: L('SALDO INICIAL', 'OPENING BALANCE'), value: ECONOMY.startCash }] };
}

/** A ledger read back from a save: whatever is missing or broken starts fresh. */
export function readLedger(value: unknown): Ledger {
  const fresh = newLedger();
  if (!value || typeof value !== 'object') return fresh;
  const raw = value as Partial<Ledger>;
  const number = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : or);
  return {
    cash: number(raw.cash, fresh.cash),
    debt: number(raw.debt, fresh.debt),
    tab: number(raw.tab, 0),
    owed: Array.isArray(raw.owed) ? raw.owed.filter((o) => o && typeof o.text === 'string' && Number.isFinite(o.value)) : [],
    entries: Array.isArray(raw.entries) ? raw.entries.filter((e) => e && typeof e.text === 'string' && Number.isFinite(e.value)).slice(-ECONOMY.lines) : fresh.entries,
  };
}

function line(ledger: Ledger, day: number, text: string, value: number): void {
  ledger.entries.push({ day, text, value });
  if (ledger.entries.length > ECONOMY.lines) ledger.entries.splice(0, ledger.entries.length - ECONOMY.lines);
}

/** Money in. */
export function earn(ledger: Ledger, day: number, text: string, value: number): Ledger {
  const amount = Math.max(0, Math.round(value));
  ledger.cash += amount;
  line(ledger, day, text, amount);
  return ledger;
}

/**
 * Money out. What the cash does not cover Dona Dulce pays and it goes on the
 * debt (a second line says so). Returns what went on the debt.
 */
export function spend(ledger: Ledger, day: number, text: string, value: number): number {
  const amount = Math.max(0, Math.round(value));
  const paid = Math.min(ledger.cash, amount);
  const short = amount - paid;
  ledger.cash -= paid;
  line(ledger, day, text, -amount);
  if (short > 0) {
    ledger.debt += short;
    line(ledger, day, L('DONA DULCE ADIANTOU', 'DONA DULCE ADVANCED'), short);
  }
  return short;
}

/** A contract done: the co-op owes it until it is collected. */
export function owe(ledger: Ledger, text: string, value: number): Ledger {
  const amount = Math.max(0, Math.round(value));
  if (amount > 0) ledger.owed.push({ text, value: amount });
  return ledger;
}

/** The co-op pays what it owes; returns the sum. */
export function collect(ledger: Ledger, day: number): number {
  let sum = 0;
  for (const item of ledger.owed) {
    earn(ledger, day, item.text, item.value);
    sum += item.value;
  }
  ledger.owed = [];
  return sum;
}

/** On the bar's tab: no cash moves. */
export function onTab(ledger: Ledger, day: number, text: string, value: number): Ledger {
  const amount = Math.max(0, Math.round(value));
  ledger.tab += amount;
  line(ledger, day, L(`${text} (FIADO)`, `${text} (ON CREDIT)`), 0);
  return ledger;
}

/** Pays as much of the tab as the cash allows. */
export function payTab(ledger: Ledger, day: number): number {
  const amount = Math.min(ledger.cash, ledger.tab);
  if (amount <= 0) return 0;
  ledger.cash -= amount;
  ledger.tab -= amount;
  line(ledger, day, L('FIADO PAGO NO BAR', 'BAR TAB PAID'), -amount);
  return amount;
}

/** Pays Dona Dulce `value` of the debt, as far as the cash goes. */
export function payDebt(ledger: Ledger, day: number, value: number): number {
  const amount = Math.max(0, Math.min(ledger.cash, ledger.debt, Math.round(value)));
  if (amount <= 0) return 0;
  ledger.cash -= amount;
  ledger.debt -= amount;
  line(ledger, day, L('PAGO À DONA DULCE', 'PAID TO DONA DULCE'), -amount);
  return amount;
}

/** The overhaul that takes the aircraft from `stage` to the next, or null at 3. */
export function nextOverhaul(stage: number): (typeof ECONOMY.overhauls)[number] | null {
  return ECONOMY.overhauls.find((item) => item.stage === stage + 1) ?? null;
}

/** Pays the next overhaul in cash. False (nothing paid) without the money. */
export function payOverhaul(ledger: Ledger, day: number, stage: number): boolean {
  const next = nextOverhaul(stage);
  if (!next || ledger.cash < next.price) return false;
  ledger.cash -= next.price;
  line(ledger, day, next.name, -next.price);
  return true;
}

/**
 * What a contract pays: the hectares at the full price, times the quality
 * (the coverage, less for overlap and for sensitive cells hit).
 */
export function contractPay(hectares: number, coverage: number, overlap: number, sensitiveCells: number, rate = 1): { quality: number; payment: number } {
  const quality = Math.max(0, Math.min(1, coverage * 1.15 - overlap * 0.35 - sensitiveCells * 0.01));
  return { quality, payment: Math.round(hectares * ECONOMY.hectare * rate * quality) };
}

/** The repairs for these damages: each one's price and the total. */
export function repairBill(damage: readonly string[]): { items: { name: string; price: number }[]; total: number } {
  const seen = [...new Set(damage)];
  const items = seen.map((name) => ({ name, price: ECONOMY.repairs[name] ?? 300 }));
  return { items, total: items.reduce((sum, item) => sum + item.price, 0) };
}

/** A day in short: what came in, what went out (the tab apart), from the statement. */
/** The day's lines that are no work: the advance and the opening, in either language (a save keeps the words it was made in). */
const NOT_EARNED = ['DONA DULCE ADIANTOU', 'DONA DULCE ADVANCED', 'SALDO INICIAL', 'OPENING BALANCE'];

export function daySummary(ledger: Ledger, day: number): { earned: number; spent: number; cash: number } {
  let earned = 0;
  let spent = 0;
  for (const entry of ledger.entries) {
    if (entry.day !== day || NOT_EARNED.includes(entry.text)) continue;
    if (entry.value > 0) earned += entry.value;
    else spent -= entry.value;
  }
  return { earned, spent, cash: ledger.cash };
}

/**
 * A season in money (the balance at the end of April, game/story.ts screen 11):
 * what came in and went out from day `from` to day `to`, and the best payment.
 */
export function seasonSummary(ledger: Ledger, from: number, to: number): { earned: number; spent: number; cash: number; debt: number; best: Entry | null } {
  let earned = 0;
  let spent = 0;
  let best: Entry | null = null;
  for (const entry of ledger.entries) {
    if (entry.day < from || entry.day > to || NOT_EARNED.includes(entry.text)) continue;
    if (entry.value > 0) {
      earned += entry.value;
      if (!best || entry.value > best.value) best = entry;
    } else spent -= entry.value;
  }
  return { earned, spent, cash: ledger.cash, debt: ledger.debt, best };
}

/** R$ 1.234, the way the paper says it. */
export function reais(value: number): string {
  const sign = value < 0 ? '-' : '';
  const digits = String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}R$ ${digits}`;
}
