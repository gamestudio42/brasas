/**
 * The talking portraits: who is in the story, their expressions, and which
 * face shows while a line is being said.
 *
 * Each person has a sheet of expressions (art-hud/retratos/<who>.png), cut by
 * scripts/hud-personagens.py into public/hud/retratos/<who>-<expression>.png,
 * 64 x 64. The main three have 8 expressions (a 4 x 2 sheet), the others 4
 * (a 4 x 1 sheet), each their own (SHEETS). A line asks for a mood (alegre,
 * serio, bravo...) or one of the speaker's own faces; NEAREST maps a mood to
 * each person's nearest. While a line types out, the mouth moves: the
 * face swaps between 'neutro' and 'falando'; once the line is out, the
 * line's expression shows.
 *
 * Pure: no DOM. It runs in the tests.
 */
import { L } from './lang.ts';
/** The expressions the story's lines ask for; each person's sheet has its own, and NEAREST picks. */
export type Mood = 'neutro' | 'alegre' | 'rindo' | 'serio' | 'bravo' | 'surpreso' | 'preocupado' | 'pensativo';
/** A line's expression: a mood, or one of the speaker's own (SHEETS). */
export type Expression = Mood | string;

export type Character = 'juvenal' | 'dulce' | 'rosalia' | 'ozias' | 'bile' | 'haroldo' | 'cida' | 'bar' | 'kaminski' | 'vidal' | 'tiao' | 'nenem' | 'mulher' | 'arlindo' | 'ingrid' | 'takeda' | 'moura';

/**
 * Each sheet's cells, left to right and top to bottom, as the prompts ask
 * for them: the first two are always 'neutro' and 'falando'. Eight cells are a
 * 4 x 2 sheet, four a 4 x 1. scripts/hud-personagens.py has the same table.
 */
export const SHEETS: Record<Character, readonly string[]> = {
  juvenal: ['neutro', 'falando', 'sorriso_malandro', 'preocupado', 'cansado', 'surpreso', 'envergonhado', 'orgulhoso'],
  dulce: ['neutro', 'falando', 'sorrindo', 'seria', 'brava', 'preocupada', 'rindo', 'saudosa'],
  rosalia: ['neutro', 'falando', 'rindo', 'fofocando', 'preocupada', 'brava', 'surpresa', 'microfone'],
  ozias: ['neutro', 'falando', 'resmungando', 'satisfeito'],
  bile: ['neutro', 'falando', 'vendendo', 'rindo'],
  haroldo: ['neutro', 'falando', 'desconfiado', 'aprovando'],
  cida: ['neutro', 'falando', 'sorrindo', 'apressada'],
  bar: ['neutro', 'falando', 'rindo', 'cobrando'],
  kaminski: ['neutro', 'falando', 'desconfiado', 'satisfeito'],
  vidal: ['neutro', 'falando', 'debochando', 'contrariado'],
  tiao: ['neutro', 'falando', 'animado', 'cansado'],
  nenem: ['neutro', 'falando', 'animado', 'cansado'],
  mulher: ['neutro', 'falando', 'brava', 'rindo'],
  // The long campaign's clients (18/12).
  arlindo: ['neutro', 'falando', 'desculpa', 'rindo'],
  ingrid: ['neutro', 'falando', 'desaprovando', 'satisfeita'],
  takeda: ['neutro', 'falando', 'preocupado', 'aprovando'],
  moura: ['neutro', 'falando', 'impaciente', 'rindo'],
};

/** For each person, the face of theirs nearest each mood (a mood missing here is 'neutro'). */
const NEAREST: Record<Character, Partial<Record<Mood, string>>> = {
  juvenal: { alegre: 'sorriso_malandro', rindo: 'sorriso_malandro', serio: 'cansado', bravo: 'preocupado', surpreso: 'surpreso', preocupado: 'preocupado', pensativo: 'preocupado' },
  dulce: { alegre: 'sorrindo', rindo: 'rindo', serio: 'seria', bravo: 'brava', surpreso: 'preocupada', preocupado: 'preocupada', pensativo: 'saudosa' },
  rosalia: { alegre: 'rindo', rindo: 'rindo', serio: 'preocupada', bravo: 'brava', surpreso: 'surpresa', preocupado: 'preocupada', pensativo: 'fofocando' },
  ozias: { alegre: 'satisfeito', rindo: 'satisfeito', serio: 'resmungando', bravo: 'resmungando', preocupado: 'resmungando', pensativo: 'resmungando' },
  bile: { alegre: 'vendendo', rindo: 'rindo', surpreso: 'rindo' },
  haroldo: { alegre: 'aprovando', rindo: 'aprovando', serio: 'desconfiado', bravo: 'desconfiado', surpreso: 'desconfiado', preocupado: 'desconfiado', pensativo: 'desconfiado' },
  cida: { alegre: 'sorrindo', rindo: 'sorrindo', surpreso: 'sorrindo', serio: 'apressada', bravo: 'apressada', preocupado: 'apressada' },
  bar: { alegre: 'rindo', rindo: 'rindo', surpreso: 'rindo', serio: 'cobrando', bravo: 'cobrando', preocupado: 'cobrando' },
  kaminski: { alegre: 'satisfeito', rindo: 'satisfeito', surpreso: 'satisfeito', serio: 'desconfiado', bravo: 'desconfiado', preocupado: 'desconfiado', pensativo: 'desconfiado' },
  vidal: { alegre: 'debochando', rindo: 'debochando', serio: 'contrariado', bravo: 'contrariado', surpreso: 'contrariado', preocupado: 'contrariado' },
  tiao: { alegre: 'animado', rindo: 'animado', surpreso: 'animado', serio: 'cansado', preocupado: 'cansado', bravo: 'cansado' },
  nenem: { alegre: 'animado', rindo: 'animado', surpreso: 'animado', serio: 'cansado', preocupado: 'cansado', bravo: 'cansado' },
  mulher: { alegre: 'rindo', rindo: 'rindo', serio: 'brava', bravo: 'brava', surpreso: 'brava', preocupado: 'brava' },
  arlindo: { alegre: 'rindo', rindo: 'rindo', serio: 'desculpa', preocupado: 'desculpa', surpreso: 'desculpa', pensativo: 'desculpa' },
  ingrid: { alegre: 'satisfeita', rindo: 'satisfeita', serio: 'desaprovando', bravo: 'desaprovando', surpreso: 'desaprovando', preocupado: 'desaprovando', pensativo: 'desaprovando' },
  takeda: { alegre: 'aprovando', rindo: 'aprovando', serio: 'preocupado', bravo: 'preocupado', preocupado: 'preocupado', pensativo: 'preocupado' },
  moura: { alegre: 'rindo', rindo: 'rindo', serio: 'impaciente', bravo: 'impaciente', preocupado: 'impaciente', pensativo: 'impaciente' },
};

export interface CastMember {
  /** As the balloon writes it. */
  name: string;
  /** Where the portrait stands: Juvenal on the left looking right, the others on the right looking left. */
  side: 'left' | 'right';
}

export const CAST: Record<Character, CastMember> = {
  juvenal: { name: 'JUVENAL', side: 'left' },
  dulce: { name: 'DONA DULCE', side: 'right' },
  rosalia: { name: 'DONA ROSÁLIA', side: 'right' },
  ozias: { name: 'SEU OZIAS', side: 'right' },
  bile: { name: 'BILÉ', side: 'right' },
  haroldo: { name: L('DOUTOR HAROLDO', 'DR. HAROLDO'), side: 'right' },
  cida: { name: 'CIDA', side: 'right' },
  bar: { name: L('O DONO DO BAR', 'THE BAR OWNER'), side: 'right' },
  kaminski: { name: 'SEU KAMINSKI', side: 'right' },
  vidal: { name: L('CAPITÃO VIDAL', 'CAPTAIN VIDAL'), side: 'right' },
  tiao: { name: 'TIÃO', side: 'right' },
  nenem: { name: 'NENÉM', side: 'right' },
  mulher: { name: L('A MULHER', 'THE WOMAN'), side: 'right' },
  arlindo: { name: 'SEU ARLINDO', side: 'right' },
  ingrid: { name: 'DONA INGRID', side: 'right' },
  takeda: { name: 'SEU TAKEDA', side: 'right' },
  moura: { name: 'SEU MOURA', side: 'right' },
};

/** The face of `who`'s sheet for `wanted`: their own if they have it, else the nearest to the mood. */
export function expressionOf(who: Character, wanted: Expression): string {
  if (SHEETS[who].includes(wanted)) return wanted;
  return NEAREST[who][wanted as Mood] ?? 'neutro';
}

/** The mouth's swap while typing, per second (each face holds half a period): about a syllable's pace (owner, 13/12: 7 was too fast). */
export const MOUTH_RATE = 4.5;

/**
 * The face shown `seconds` into a line: while it types, 'neutro' and
 * 'falando' take turns; once it is all out, the line's expression.
 */
export function mouthFrame(who: Character, expression: Expression, seconds: number, typing: boolean): string {
  if (!typing) return expressionOf(who, expression);
  return Math.floor(seconds * MOUTH_RATE) % 2 === 1 ? 'falando' : 'neutro';
}

/**
 * The mouths by sound, for those with a mouth sheet
 * (art-hud/retratos/<who>-bocas.png, 4 x 2 cells: the face the same, the mouth
 * in these shapes, in this order), cut into public/hud/retratos/<who>-boca-<m>.png.
 */
export const MOUTHS = ['repouso', 'a', 'e', 'i', 'o', 'u', 'mbp', 'fv'] as const;
export type Mouth = (typeof MOUTHS)[number];
/** Who has a mouth sheet to come. */
export const MOUTH_SHEETS: readonly Character[] = ['juvenal', 'dulce', 'rosalia'];
/**
 * Where the mouth is in each one's 64 x 64 face: that box of the mouth sheet's
 * cell is laid over the expression's face while a line types. Measured on the
 * owner's sheets (scripts/hud-geradas.py moves each mouth cell onto the neutral face).
 */
export const MOUTH_BOX: Partial<Record<Character, { x: number; y: number; w: number; h: number }>> = {
  juvenal: { x: 32, y: 29, w: 18, h: 12 },
  dulce: { x: 20, y: 35, w: 14, h: 10 },
  rosalia: { x: 9, y: 35, w: 15, h: 11 },
};
/**
 * Where the mouths by sound go on each expression's face: the shift, px, of MOUTH_BOX from the neutral face they were
 * cut from. Found by matching the neutral mouth and moustache on each face, checked by eye (the hand over Rosália's
 * mouth when she gossips and the microphone fooled the match: set by hand). Owner, 13/12: the neutral mouth pasted
 * unshifted landed on proud Juvenal's cheek, and then, left out, "o Juvenal não mexe a boca".
 */
export const MOUTH_SHIFT: Partial<Record<Character, Record<string, readonly [number, number]>>> = {
  juvenal: { neutro: [0, 0], falando: [0, 0], sorriso_malandro: [0, 0], preocupado: [0, 0], cansado: [0, 1], surpreso: [0, 0], envergonhado: [0, 1], orgulhoso: [1, -7] },
  dulce: { neutro: [0, 0], falando: [0, 0], sorrindo: [0, 0], seria: [0, 0], brava: [0, 0], preocupada: [0, 0], rindo: [-1, -1], saudosa: [-2, -2] },
  rosalia: { neutro: [0, 0], falando: [0, 0], rindo: [0, 0], fofocando: [1, 0], preocupada: [0, 0], brava: [0, 0], surpresa: [0, 0], microfone: [2, 1] },
};

/** Where the mouth by sound goes over `expression`'s face (MOUTH_BOX shifted), or null when it has no mouth sheet. */
export function mouthPlace(who: Character, expression: Expression): { x: number; y: number; w: number; h: number } | null {
  const box = MOUTH_BOX[who];
  const shift = MOUTH_SHIFT[who]?.[expressionOf(who, expression)];
  if (!MOUTH_SHEETS.includes(who) || !box || !shift) return null;
  return { x: box.x + shift[0], y: box.y + shift[1], w: box.w, h: box.h };
}

/** Whether the mouths by sound move on `expression`'s face. */
export function mouthOver(who: Character, expression: Expression): boolean {
  return mouthPlace(who, expression) !== null;
}

/** A mouth holds at least this long, s, however fast the letters go: near a syllable (0.09 flapped, owner 13/12). */
export const MOUTH_HOLD = 0.15;

/** The mouth a letter makes: the vowels their own, m b p shut, f v on the lip; the rest half open or at rest. */
export function mouthOf(letter: string): Mouth {
  const l = letter.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (l === 'a') return 'a';
  if (l === 'e') return 'e';
  if (l === 'i' || l === 'y') return 'i';
  if (l === 'o') return 'o';
  if (l === 'u' || l === 'w') return 'u';
  if (l === 'm' || l === 'b' || l === 'p') return 'mbp';
  if (l === 'f' || l === 'v') return 'fv';
  // The tongue's consonants open the mouth a little; the others close it.
  if (l.length === 1 && 'lnrsdtcz'.includes(l)) return 'e';
  return 'repouso';
}

/**
 * The mouth `seconds` into a line of `text`: the letter being typed then,
 * sampled every MOUTH_HOLD so a mouth never flickers. At rest once it is out.
 */
export function mouthAt(text: string, seconds: number, typing: boolean): Mouth {
  if (!typing || text.length === 0) return 'repouso';
  const sampled = Math.floor(seconds / MOUTH_HOLD) * MOUTH_HOLD;
  const at = Math.min(text.length - 1, Math.max(0, typedLetters(text, sampled + 1e-6) - 1));
  return mouthOf(text[at]!);
}

/** The file of a mouth: public/hud/retratos/<who>-boca-<mouth>.png. */
export function mouthFile(who: Character, mouth: Mouth): string {
  return `hud/retratos/${who}-boca-${mouth}.png`;
}

/** Letters per second as a line types out: about reading pace (owner, 13/12: 30 was too fast, and the mouths with it). */
export const TYPE_RATE = 18;
/** The breath after a comma and after the end of a sentence, seconds: the line types as it would be read. */
const PAUSE_COMMA = 0.16;
const PAUSE_STOP = 0.38;

/** How many letters of `text` show `seconds` into the line. */
export function typedLetters(text: string, seconds: number): number {
  let time = 0;
  for (let index = 0; index < text.length; index += 1) {
    time += 1 / TYPE_RATE;
    if (time > seconds) return index;
    const letter = text[index]!;
    if (letter === ',' || letter === ';' || letter === ':') time += PAUSE_COMMA;
    else if ((letter === '.' || letter === '!' || letter === '?') && text[index + 1] !== '.') time += PAUSE_STOP;
  }
  return text.length;
}

/** The file of a face: public/hud/retratos/<who>-<expression>.png. */
export function portraitFile(who: Character, expression: Expression): string {
  return `hud/retratos/${who}-${expressionOf(who, expression)}.png`;
}
