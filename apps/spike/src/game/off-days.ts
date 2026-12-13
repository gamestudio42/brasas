/**
 * The days without flying (the owner, 12/12: "quero que entrem"). A day played
 * is a week's day of work (game/campaign.ts), so the rest of the week happens
 * off screen: now and then a morning opens with what went on in it, a frame of
 * the photo-novel. The day's flight goes on as usual afterwards; no day is lost.
 *
 * | Event | When | What it leaves |
 * | oficina | a week of showers (Oct to Apr) | Seu Ozias fixes one damage for free |
 * | pescaria | Mar or Apr, a dry week (the harvest ending) | nothing, a rest |
 * | quermesse | the patron saint's feast, mid-October (or June, if the game goes on) | nothing, a dance |
 * | cidade | a cloudy or muggy week, Nov to Mar | nothing, an errand |
 *
 * The season played runs 01/09/1986 to about 20/04/1987 (day 34), so all four fit in it.
 * Each once a season, never on one of the season's marked days (world/weather.ts),
 * never two close together, never in the hiring test. No money comes or goes:
 * the economy waits for its rebalance (the weather thread, 12/12).
 *
 * Pure: no DOM. It runs in the tests.
 */
import type { DayKind, Special } from '../world/weather';
import type { Character, Expression } from './portraits';

export type OffDay = 'oficina' | 'pescaria' | 'quermesse' | 'cidade';

/** Mornings between two of them, at least (days played, a week each). */
export const OFF_DAY_GAP = 4;
/** None before this day: the first days are for learning the job. */
export const OFF_DAY_FIRST = 3;

export interface OffDayFacts {
  day: number;
  year: number;
  month: number;
  /** The day of the month. */
  date: number;
  kind: DayKind;
  special: Special | null;
  licence: boolean;
  /** The aircraft's open damages. */
  damages: number;
}

interface Rule {
  /** Whether the week falls in its time of year. */
  when: (month: number, date: number) => boolean;
  kinds?: readonly DayKind[];
}

const RULES: Record<OffDay, Rule> = {
  oficina: { when: (month) => month >= 10 || month <= 4, kinds: ['pancadas'] },
  pescaria: { when: (month) => month === 3 || month === 4, kinds: ['limpo', 'aberto', 'nublado'] },
  // The patron saint's feast on 12 October: the two weeks around it; June's feast if the game goes that far.
  quermesse: { when: (month, date) => (month === 10 && date >= 6 && date <= 19) || month === 6 || month === 7 },
  cidade: { when: (month) => month >= 11 || month <= 3, kinds: ['nublado', 'abafado'] },
};
/** Tried in this order: the workshop first when the aircraft has something to fix. */
const ORDER: readonly OffDay[] = ['quermesse', 'oficina', 'pescaria', 'cidade'];

/** The key one happened under: "oficina-1986-14" (event, season's year, day). */
export function offDayKey(event: OffDay, year: number, day: number): string {
  return `${event}-${year}-${day}`;
}

/** The season's year: September to August is one (1986 for Sep 1986 to Aug 1987). */
export function seasonYear(year: number, month: number): number {
  return month >= 9 ? year : year - 1;
}

/** The morning's event, or null. `had` is the keys of those already played. */
export function offDayFor(facts: OffDayFacts, had: readonly string[]): OffDay | null {
  if (!facts.licence || facts.day < OFF_DAY_FIRST || facts.special) return null;
  const parsed = had.map((key) => {
    const [event, year, day] = key.split('-');
    return { event, year: Number(year), day: Number(day) };
  });
  if (parsed.some((one) => facts.day - one.day < OFF_DAY_GAP && one.day <= facts.day)) return null;
  const season = seasonYear(facts.year, facts.month);
  for (const event of ORDER) {
    const rule = RULES[event];
    if (!rule.when(facts.month, facts.date)) continue;
    if (rule.kinds && !rule.kinds.includes(facts.kind)) continue;
    if (parsed.some((one) => one.event === event && one.year === season)) continue;
    // The workshop waits for something to fix, until the rains are nearly over.
    if (event === 'oficina' && facts.damages === 0 && facts.month !== 3 && facts.month !== 4) continue;
    return event;
  }
  return null;
}

export interface OffDayPanel {
  /** The scene drawn in code until the art comes (photo-novel.ts). */
  scene: 'hangar' | 'sunset' | 'plain' | 'night';
  /** Its picture in public/hud/eventos/. */
  art: string;
  lines: string[];
  who?: Character;
  expression?: Expression;
}

/** The frames of the morning: what the week had. `fixed` names the damage Seu Ozias fixed, if any. */
export function offDayPanels(event: OffDay, first: string, fixed: string | null): OffDayPanel[] {
  switch (event) {
    case 'oficina':
      return [
        { scene: 'hangar', art: 'oficina', lines: ['NESTA SEMANA CHOVEU QUASE TODO DIA.', 'O SERIEMA FICOU NO HANGAR, COM O MOTOR ABERTO.'] },
        fixed
          ? { scene: 'hangar', art: 'oficina', who: 'ozias', expression: 'resmungando', lines: [`SEGURA A LÂMPADA DIREITO, ${first}.`, `PRONTO: ${fixed}. ESSA FICA POR MINHA CONTA.`] }
          : { scene: 'hangar', art: 'oficina', who: 'ozias', expression: 'satisfeito', lines: ['VELHO, MAS TÁ TUDO NO LUGAR.', 'DEI UMA GERAL. PODE VOAR SOSSEGADO.'] },
      ];
    case 'pescaria':
      return [
        { scene: 'plain', art: 'pescaria', lines: ['A COLHEITA ACABOU E A SEMANA FOI MANSA.', 'DOMINGO CEDO, PESCARIA NO RIO COM O SEU OZIAS.'] },
        { scene: 'plain', art: 'pescaria', who: 'ozias', expression: 'resmungando', lines: [`ACORDA, ${first}! TÁ PUXANDO A SUA LINHA!`] },
        { scene: 'plain', art: 'pescaria', who: 'juvenal', expression: 'sorriso_malandro', lines: ['DEIXA ELE PUXAR, OZIAS.', 'O PEIXE TAMBÉM TEM DIREITO DE DESCANSAR.'] },
      ];
    case 'quermesse':
      return [
        { scene: 'night', art: 'quermesse', lines: ['SÁBADO TEVE A QUERMESSE DA PADROEIRA NA PRAÇA:', 'LEILÃO DE PRENDA, BINGO, PAMONHA E PASTEL.'] },
        { scene: 'night', art: 'quermesse', who: 'dulce', expression: 'rindo', lines: [`VEM DANÇAR, ${first}!`, 'AVIÃO VOCÊ PILOTA, E UM ARRASTA-PÉ, NÃO?'] },
        { scene: 'night', art: 'quermesse', who: 'juvenal', expression: 'envergonhado', lines: ['SÓ SE A SENHORA FOR NA FRENTE', 'MOSTRANDO O CAMINHO, DONA DULCE.'] },
      ];
    case 'cidade':
      return [
        { scene: 'plain', art: 'cidade', lines: ['NA SEMANA NUBLADA, A DONA DULCE PRECISOU IR À CIDADE GRANDE.', `QUEM LEVOU NA CAMINHONETE FOI O ${first}.`] },
        { scene: 'plain', art: 'cidade', who: 'dulce', expression: 'sorrindo', lines: ['FARMÁCIA, FERRAGEM, CORREIO E BANCO.', 'É RAPIDINHO, VOCÊ NEM DESLIGA O MOTOR.'] },
        { scene: 'plain', art: 'cidade', who: 'juvenal', expression: 'cansado', lines: ['TRÊS HORAS DEPOIS...'] },
      ];
  }
}
