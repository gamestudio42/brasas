/**
 * The story of the MVP, the lore's first act, "Caindo aos pedaços": four
 * chapters and the photo-novel's ten screens, as data, and when each screen
 * plays.
 *
 * | Chapter | Opens | Goal |
 * | 1 O teste | screens 1-3, a new game | the hiring test; screen 4 hands the licence over |
 * | 2 Caindo aos pedaços | screen 5, day 2 | engine and radio: stage 1 |
 * | 3 A cidade de olho | screen 9, stage 1 | wing and cables: stage 2 |
 * | 4 Seriema zero | stage 2 | boom and panel, stage 3, and the debt paid: screen 10 |
 *
 * Screens 6 to 8 come with their first time: the first flight in the old
 * aircraft, the first visit to Bilé's scrapyard, the first night at home.
 * The chapters move on milestones of repair and money, never the calendar.
 *
 * Pure: no DOM. It runs in the tests.
 */
import type { Character, Expression } from './portraits';

/** What a screen is drawn as in code, until its art comes (photo-novel.ts). */
export type StoryScene = 'tow' | 'hangar' | 'sunset' | 'plain' | 'night' | 'paper';

export interface StoryPanel {
  screen?: number;
  scene: StoryScene;
  lines: string[];
  who?: Character;
  expression?: Expression;
  /** Someone with no portrait sheet: their face cut from the screen's art (640 x 360 pixels). */
  face?: { x: number; y: number; w: number; h: number };
}

export interface Chapter {
  n: number;
  title: string;
  /** What the chapter asks for, as the clipboard writes it. */
  goal: string;
}

export const CHAPTERS: readonly Chapter[] = [
  { n: 1, title: 'O TESTE', goal: 'VOO DE TESTE: A SOJA AO SUL DA PISTA (90%) E POUSAR' },
  { n: 2, title: 'CAINDO AOS PEDAÇOS', goal: 'REVISAR O MOTOR E TROCAR O RÁDIO: ESTÁGIO 1' },
  { n: 3, title: 'A CIDADE DE OLHO', goal: 'ALINHAR A ASA E TROCAR OS CABOS: ESTÁGIO 2' },
  { n: 4, title: 'SERIEMA ZERO', goal: 'BARRA, BICOS E PAINEL (ESTÁGIO 3) E A DÍVIDA PAGA' },
];

/** What the story needs to know of the game. */
export interface StoryFacts {
  day: number;
  /** The aircraft's stage, 0 (wreck) to 3 (as new). */
  stage: number;
  debt: number;
  licence: boolean;
  /** The MVP's end has been seen. */
  ended?: boolean;
}

/** The chapter the game is in. */
export function chapterOf(facts: StoryFacts): Chapter {
  if (!facts.licence) return CHAPTERS[0]!;
  if (facts.stage < 1) return CHAPTERS[1]!;
  if (facts.stage < 2) return CHAPTERS[2]!;
  return CHAPTERS[3]!;
}

/** The MVP's end: the aircraft as new, the debt paid. */
export function storyDone(facts: StoryFacts): boolean {
  return facts.licence && facts.stage >= 3 && facts.debt <= 0;
}

/** What happened, for the screens that wait on it. */
export type StoryEvent = 'novo-jogo' | 'licenca' | 'dia' | 'voar' | 'ferro-velho' | 'dormir-casa' | 'hangar';

/** The screens `event` brings, given the game and the screens already seen, in order. */
export function screensFor(event: StoryEvent, facts: StoryFacts, seen: readonly number[]): number[] {
  const want: number[] = [];
  if (event === 'novo-jogo') want.push(1, 2, 3);
  if (event === 'licenca' && facts.licence) want.push(4);
  if (event === 'dia' && facts.licence && facts.day >= 2) want.push(5);
  if (event === 'voar' && facts.licence) want.push(6);
  if (event === 'ferro-velho' && facts.licence) want.push(7);
  if (event === 'dormir-casa' && facts.licence) want.push(8);
  if (event === 'hangar' && facts.licence && facts.stage >= 1) want.push(9);
  if (event === 'hangar' && storyDone(facts) && facts.day >= END_DAY) want.push(10);
  return want.filter((n) => !seen.includes(n));
}

/**
 * The clues of Dona Dulce's secret lying in the hangar (docs/jogo/dulce.md):
 * three letters to her mother in the South, Bilé's receipt, and her Christmas
 * note of 1979 on a photo, never posted. Screen 10 closes it.
 */
export interface Letter {
  n: number;
  /** The chapter from which it lies in the hangar. */
  chapter: number;
  /** And the day from which (the season's calendar, one week a day). */
  from: number;
  /** What it is, once read. */
  name: string;
  lines: string[];
  /**
   * Its art (public/hud/cartas/carta-<n>.png, 1920 x 1080) and the blank of the
   * paper on it, in the 640 x 360 picture's pixels, where the words go. Until
   * the art comes, the sheet is drawn in code.
   */
  art: string;
  area: SheetArea;
}

/** Where the words go on a sheet's art; `note`: on a cream note laid over it (the photo). */
export interface SheetArea {
  x: number;
  y: number;
  w: number;
  h: number;
  note?: boolean;
}

/**
 * The day (a week each, game/campaign.ts) from which each clue lies about, so
 * the secret takes the whole season, September to April (the owner, 13/12:
 * "mais longo para desvendar, durante toda a campanha"). Day 5 is early
 * October, 10 November, 18 January, 22 February, 26 March.
 */
export const LETTERS: readonly Letter[] = [
  {
    n: 1,
    chapter: 2,
    from: 5,
    name: 'CARTA DA DONA DULCE',
    art: 'hud/cartas/carta-1.png',
    area: { x: 148, y: 40, w: 330, h: 272 },
    lines: ['SANTA BRASA, MARÇO DE 1973.', '', 'MÃE, O SERIEMA CHEGOU: VERDE, FAIXA CREME,', 'CHEIRANDO A TINTA. VOEI SOZINHA SOBRE O CHAPADÃO.', 'NO BAR DISSERAM QUE MULHER NÃO AGUENTA UMA SAFRA.', 'VOU AGUENTAR DEZ.', '', 'DA SUA DULCE.'],
  },
  {
    n: 2,
    chapter: 2,
    from: 10,
    name: 'CARTA DA DONA DULCE',
    art: 'hud/cartas/carta-2.png',
    area: { x: 158, y: 46, w: 210, h: 256 },
    lines: ['SANTA BRASA, AGOSTO DE 1976.', '', 'MÃE, GEADA AÍ, SECA AQUI.', 'ANO MAGRO. O OZIAS MONTA O MOTOR', 'COM O QUE ACHA NO FERRO-VELHO', 'DO BILÉ. DIZ QUE O SERIEMA É', 'TEIMOSO IGUAL À DONA.', '', 'D.'],
  },
  {
    n: 3,
    chapter: 3,
    from: 18,
    name: 'CARTA DA DONA DULCE',
    art: 'hud/cartas/carta-1.png',
    area: { x: 148, y: 40, w: 330, h: 272 },
    lines: ['SANTA BRASA, NOVEMBRO DE 1978.', '', 'MÃE, UM TAL CAPITÃO VIDAL ABRIU EMPRESA', 'NA CIDADE E LEVOU METADE DOS MEUS CLIENTES.', 'NO BAR ELE ME CHAMA DE VOVÓ DO AR.', 'NÃO FAZ MAL: O SERIEMA AINDA É', 'O MAIS BONITO DO CÉU.', '', 'D.'],
  },
  {
    n: 4,
    chapter: 4,
    from: 22,
    name: 'RECIBO DO BILÉ',
    art: 'hud/cartas/carta-2.png',
    area: { x: 158, y: 46, w: 210, h: 256 },
    lines: ['FERRO-VELHO DO BILÉ', 'SANTA BRASA, AGOSTO DE 1979.', '', '1 BOMBA DE COMBUSTÍVEL, USADA.', 'VEIO DE AVIÃO DE DEPUTADO.', '', 'PAGO À VISTA: OZIAS.', 'GARANTIA: NENHUMA.'],
  },
  {
    n: 5,
    chapter: 4,
    from: 26,
    name: 'FOTO DA DONA DULCE',
    art: 'hud/cartas/carta-3.png',
    // The photo fills the picture: the words go on a note pinned over its corner.
    area: { x: 14, y: 190, w: 250, h: 160, note: true },
    lines: ['NATAL DE 1979. ESSA NÃO VAI PRO CORREIO.', '', 'O MOTOR PAROU EM CIMA DO RIO. POUSEI', 'NA VÁRZEA, NINGUÉM SE MACHUCOU. MAS A MÃO', 'TREMEU, E O VIDAL CONTOU PRA CIDADE TODA.', 'GUARDEI O MACACÃO DEBAIXO DA LONA.', 'NUNCA TIVE CORAGEM DE ABRIR O MOTOR.', 'QUEM CONSERTAR, QUE ME DIGA O QUE FOI.', '', 'D.'],
  },
];

/** The end (screen 10, Seu Ozias's confession) waits for the last clue: late March. */
export const END_DAY = 27;

/** The clues lying in the hangar now: those of the chapters reached, from their day. */
export function lettersFound(facts: StoryFacts): Letter[] {
  const chapter = chapterOf(facts).n;
  return LETTERS.filter((letter) => letter.chapter <= chapter && facts.day >= letter.from);
}

/** The notice before the title, the lore's words, on a sheet. `name` is the player's first name. */
export function disclaimer(name: string): string[] {
  return [
    'BRASAS É UMA OBRA DE FICÇÃO.',
    'SANTA BRASA, A AERO BRASA E TODO MUNDO QUE MORA LÁ',
    `SÃO INVENTADOS, INCLUSIVE O ${name},`,
    'QUE NÃO É EXEMPLO PRA NINGUÉM.',
    '',
    'O JOGO NÃO INCENTIVA O USO DE DROGAS',
    'NEM A AVIAÇÃO IRRESPONSÁVEL.',
    'AVIÃO AGRÍCOLA DE VERDADE É COISA SÉRIA,',
    'PILOTADO POR GENTE TREINADA, SÓBRIA E DENTRO DA LEI.',
    'AQUI É SÓ BRINCADEIRA.',
    '',
    'APERTE O CINTO.',
  ];
}

/**
 * The notice's second sheet: the author's confession, in his words (the owner,
 * 12/12). GPT, Suno, Claude and Freesound (the CC0 sounds, 13/12) are named here as credits, the one exception to the
 * rule of no real brands.
 */
export function authorNote(): string[] {
  // The sheet holds 12 lines, as the notice's first.
  return [
    'UMA CONFISSÃO DO AUTOR:',
    'AS IMAGENS SAÍRAM DO GPT; A MÚSICA, DO SUNO.',
    'O CÓDIGO E A MONTAGEM, DO CLAUDE (QUE É UM LINDO).',
    'DE MIM, AS IDEIAS E HORAS E HORAS DE CONSERTO.',
    'OS SONS, DE GRAVAÇÕES LIVRES DO FREESOUND.',
    'O SONHO? CONTRATAR DEVS E ILUSTRADORES.',
    'MAS ISSO ESTÁ TÃO LONGE QUANTO',
    'AS MONTANHAS DO CHAPADÃO.',
    'FICA O AVISO AOS MAIS SENSÍVEIS',
    'À DESTRUIÇÃO DO PLANETA PELAS BIGTECHS.',
    '',
    'GITHUB @PARZEWSKI',
  ];
}

/** The ten screens: what is said on each. `name` is the player's first name. */
export function screenPanels(n: number, name: string, registration: string): StoryPanel[] {
  const s = (scene: StoryScene, who: Character | undefined, expression: Expression | undefined, ...lines: string[]): StoryPanel => ({
    screen: n,
    scene,
    lines,
    ...(who ? { who } : {}),
    ...(expression ? { expression } : {}),
  });
  switch (n) {
    case 1:
      return [
        s('plain', undefined, undefined, 'NO SUL, NO FIM DO INVERNO DE 1986.'),
        { ...s('plain', 'mulher', 'bravo', 'E LEVA ESSE CHAPÉU FEDIDO!'), face: { x: 498, y: 86, w: 32, h: 32 } },
        s('plain', 'juvenal', 'envergonhado', 'CALMA, BEM... EU VOLTO RICO!'),
      ];
    case 2:
      return [
        s('plain', undefined, undefined, 'SETEMBRO DE 1986. SANTA BRASA DO CHAPADÃO, GOIÁS.'),
        s('plain', 'juvenal', 'alegre', 'PELO MENOS O CALCÁRIO NÃO COBROU A PASSAGEM.'),
      ];
    case 3:
      return [
        s('hangar', 'dulce', 'serio', 'AERO BRASA. PRECISO DE PILOTO, NÃO DE CONVERSA.', 'VOO DE TESTE: A SOJA AO SUL DA PISTA, 90%.'),
        s('hangar', 'juvenal', 'rindo', 'NASCI PRA ISSO, DONA!'),
        s('hangar', 'dulce', 'neutro', 'O SERIEMA NOVO TÁ NA CABECEIRA. NÃO ME RISCA ELE.'),
      ];
    case 4:
      return [
        s('hangar', 'dulce', 'alegre', `PASSOU NO TESTE, ${name}!`, 'A SOJA DE TESTE FICOU NO PONTO.'),
        s('hangar', 'dulce', 'serio', 'AQUI ESTÁ SUA CARTEIRA DE PILOTO.', `REGISTRO ${registration}.`),
        s('hangar', 'juvenal', 'orgulhoso', 'E O SERIEMA NOVO, FICA COMIGO?'),
        s('hangar', 'dulce', 'rindo', 'O NOVO É MEU. O SEU É AQUELE, LÁ NO FUNDO, DEBAIXO DA LONA.', 'DEZOITO MIL, EM SUAVES PRESTAÇÕES.'),
        s('hangar', 'juvenal', 'preocupado', 'E ELE... AINDA VOA?'),
        s('hangar', 'dulce', 'saudosa', 'JÁ VOOU MAIS QUE MUITO PILOTO POR AÍ.', 'TIRA ELE DO CHÃO, QUE O OZIAS TE AJUDA.'),
        s('hangar', 'juvenal', 'orgulhoso', 'VELHO, MAS VOA. BORA TRABALHAR.'),
      ];
    case 5:
      return [
        s('plain', 'kaminski', 'serio', 'O SENHOR É O PILOTO NOVO? COM AQUELE AVIÃO VELHO?'),
        s('plain', 'juvenal', 'alegre', 'PODE CONFIAR, EU JÁ FUI O MELHOR DO SUL.'),
        s('plain', 'kaminski', 'serio', 'T1 E T2. SE SUJAR A CASA OU O RIO, NÃO PAGO.'),
      ];
    case 6:
      return [s('plain', 'rosalia', 'rindo', 'ATENÇÃO, SANTA BRASA: NÃO É QUEIMADA,', 'É O BRASA VOANDO.')];
    case 7:
      return [
        s('plain', 'bile', 'vendendo', 'ESSA VEIO DE AVIÃO DE DEPUTADO.'),
        s('plain', 'juvenal', 'preocupado', 'E O DEPUTADO, CHEGOU INTEIRO?'),
      ];
    case 8:
      return [
        s('night', 'rosalia', 'fofocando', 'BOA NOITE, BRASA. QUE CHEIRINHO DE MATO, HEIN.'),
        s('night', 'juvenal', 'envergonhado', 'É O REPELENTE, DONA ROSÁLIA.'),
      ];
    case 9:
      return [
        s('hangar', 'vidal', 'alegre', 'VENDE PRA MIM, QUE EU FAÇO UM VASO DE PLANTA.'),
        s('hangar', 'juvenal', 'orgulhoso', 'ESSE VASO AINDA VAI TE PASSAR, CAPITÃO.'),
      ];
    case 10:
      return [
        s('sunset', 'rosalia', 'rindo', 'E NÃO É QUE O BRASA PAGOU?'),
        s('sunset', 'dulce', 'pensativo', `TÁ QUITE, ${name}.`, 'E ELE TÁ IGUAL AO DIA EM QUE CHEGOU.'),
        s('sunset', 'ozias', 'resmungando', 'DULCE... A BOMBA QUE PAROU EM 79 FUI EU QUE PUS.', 'USADA, DO BILÉ. ACHEI ELA NA REFORMA DO MOTOR.'),
        s('sunset', 'dulce', 'saudosa', 'SETE ANOS ACHANDO QUE A MÃO TINHA SIDO MINHA...'),
        s('sunset', 'dulce', 'rindo', `AMANHÃ CEDO O SERIEMA É MEU, ${name}.`, 'UMA VOLTA SÓ.'),
        s('sunset', 'juvenal', 'orgulhoso', 'SERIEMA ZERO. DÍVIDA ZERO.', 'E A DONA DULCE DE VOLTA PRO AR.'),
        s('sunset', undefined, undefined, 'FIM DO PRIMEIRO ATO.', 'O JOGO CONTINUA: A SAFRA NÃO ESPERA.'),
      ];
    default:
      return [];
  }
}
