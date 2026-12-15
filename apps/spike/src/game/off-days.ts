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
import { L } from './lang.ts';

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
        { scene: 'hangar', art: 'oficina', lines: [L('NESTA SEMANA CHOVEU QUASE TODO DIA.', 'IT RAINED NEARLY EVERY DAY THIS WEEK.'), L('O SERIEMA FICOU NO HANGAR, COM O MOTOR ABERTO.', 'THE SERIEMA STAYED IN THE HANGAR, ENGINE OPEN.')] },
        fixed
          ? { scene: 'hangar', art: 'oficina', who: 'ozias', expression: 'resmungando', lines: [L(`SEGURA A LÂMPADA DIREITO, ${first}.`, `HOLD THE LAMP STEADY, ${first}.`), L(`PRONTO: ${fixed}. ESSA FICA POR MINHA CONTA.`, `DONE: ${fixed}. THIS ONE'S ON ME.`)] }
          : { scene: 'hangar', art: 'oficina', who: 'ozias', expression: 'satisfeito', lines: [L('VELHO, MAS TÁ TUDO NO LUGAR.', "OLD, BUT EVERYTHING'S IN PLACE."), L('DEI UMA GERAL. PODE VOAR SOSSEGADO.', 'I GAVE IT A GOOD LOOK. FLY EASY.')] },
      ];
    case 'pescaria':
      return [
        { scene: 'plain', art: 'pescaria', lines: [L('A COLHEITA ACABOU E A SEMANA FOI MANSA.', 'THE HARVEST WAS IN AND THE WEEK WAS QUIET.'), L('DOMINGO CEDO, PESCARIA NO RIO COM O SEU OZIAS.', 'EARLY SUNDAY, FISHING AT THE RIVER WITH SEU OZIAS.')] },
        { scene: 'plain', art: 'pescaria', who: 'ozias', expression: 'resmungando', lines: [L(`ACORDA, ${first}! TÁ PUXANDO A SUA LINHA!`, `WAKE UP, ${first}! SOMETHING'S ON YOUR LINE!`)] },
        { scene: 'plain', art: 'pescaria', who: 'juvenal', expression: 'sorriso_malandro', lines: [L('DEIXA ELE PUXAR, OZIAS.', 'LET IT PULL, OZIAS.'), L('O PEIXE TAMBÉM TEM DIREITO DE DESCANSAR.', 'FISH HAVE A RIGHT TO REST TOO.')] },
      ];
    case 'quermesse':
      return [
        { scene: 'night', art: 'quermesse', lines: [L('SÁBADO TEVE A QUERMESSE DA PADROEIRA NA PRAÇA:', "SATURDAY WAS THE PATRON SAINT'S FAIR ON THE SQUARE:"), L('LEILÃO DE PRENDA, BINGO, PAMONHA E PASTEL.', 'RAFFLES, BINGO, PAMONHA AND PASTEL.')] },
        { scene: 'night', art: 'quermesse', who: 'dulce', expression: 'rindo', lines: [L(`VEM DANÇAR, ${first}!`, `COME DANCE, ${first}!`), L('AVIÃO VOCÊ PILOTA, E UM ARRASTA-PÉ, NÃO?', 'YOU CAN FLY A PLANE BUT NOT A TWO-STEP?')] },
        { scene: 'night', art: 'quermesse', who: 'juvenal', expression: 'envergonhado', lines: [L('SÓ SE A SENHORA FOR NA FRENTE', 'ONLY IF YOU LEAD THE WAY,'), L('MOSTRANDO O CAMINHO, DONA DULCE.', 'DONA DULCE.')] },
      ];
    case 'cidade':
      return [
        { scene: 'plain', art: 'cidade', lines: [L('NA SEMANA NUBLADA, A DONA DULCE PRECISOU IR À CIDADE GRANDE.', 'IN THE CLOUDY WEEK, DONA DULCE HAD TO GO TO THE BIG CITY.'), L(`QUEM LEVOU NA CAMINHONETE FOI O ${first}.`, `${first} DROVE HER IN THE PICKUP.`)] },
        { scene: 'plain', art: 'cidade', who: 'dulce', expression: 'sorrindo', lines: [L('FARMÁCIA, FERRAGEM, CORREIO E BANCO.', 'PHARMACY, HARDWARE STORE, POST OFFICE AND BANK.'), L('É RAPIDINHO, VOCÊ NEM DESLIGA O MOTOR.', "JUST A QUICK ONE, DON'T EVEN SHUT THE ENGINE OFF.")] },
        { scene: 'plain', art: 'cidade', who: 'juvenal', expression: 'cansado', lines: [L('TRÊS HORAS DEPOIS...', 'THREE HOURS LATER...')] },
      ];
  }
}
