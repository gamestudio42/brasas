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
 * | 5 Nome na praça | the 2nd season, September 1987 | the phone and the first new farm |
 * | 6 O capitão na cola | (later: Vidal takes a client) | keep the clients, please Dona Ingrid |
 * | 7 Asas novas | (later) | the Anu 150, Dona Dulce in the air again |
 * | 8 A safra do nome | (later) | Vidal's emergency, the season's party |
 *
 * Between the 1st and 2nd seasons, the off-season (game/campaign.ts): its
 * first morning plays screen 11, the season's balance, and screen 12, the dry
 * months. Chapters 6 to 8 open on milestones the next batches add (act2).
 *
 * Screens 6 to 8 come with their first time: the first flight in the old
 * aircraft, the first visit to Bilé's scrapyard, the first night at home.
 * The chapters move on milestones of repair and money, never the calendar.
 *
 * Pure: no DOM. It runs in the tests.
 */
import type { Character, Expression } from './portraits';
import { L } from './lang.ts';
import { gameDate, offSeasonStart, seasonOf } from './campaign.ts';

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
  { n: 1, title: L('O TESTE', 'THE TEST'), goal: L('VOO DE TESTE: A SOJA AO SUL DA PISTA (90%) E POUSAR', 'TEST FLIGHT: THE SOY SOUTH OF THE STRIP (90%), THEN LAND') },
  { n: 2, title: L('CAINDO AOS PEDAÇOS', 'FALLING TO PIECES'), goal: L('REVISAR O MOTOR E TROCAR O RÁDIO: ESTÁGIO 1', 'OVERHAUL THE ENGINE AND SWAP THE RADIO: STAGE 1') },
  { n: 3, title: L('A CIDADE DE OLHO', 'THE TOWN IS WATCHING'), goal: L('ALINHAR A ASA E TROCAR OS CABOS: ESTÁGIO 2', 'TRUE THE WING AND SWAP THE CABLES: STAGE 2') },
  { n: 4, title: L('SERIEMA ZERO', 'SERIEMA LIKE NEW'), goal: L('BARRA, BICOS E PAINEL (ESTÁGIO 3) E A DÍVIDA PAGA', 'BOOM, NOZZLES AND PANEL (STAGE 3), AND THE DEBT PAID') },
  { n: 5, title: L('NOME NA PRAÇA', 'A NAME IN TOWN'), goal: L('ATENDER O TELEFONE E ABRIR UMA FAZENDA NOVA', 'ANSWER THE PHONE AND OPEN A NEW FARM') },
  { n: 6, title: L('O CAPITÃO NA COLA', 'THE CAPTAIN ON YOUR TAIL'), goal: L('SEGURAR OS CLIENTES E AGRADAR A DONA INGRID', 'KEEP THE CLIENTS AND PLEASE DONA INGRID') },
  { n: 7, title: L('ASAS NOVAS', 'NEW WINGS'), goal: L('COMPRAR O ANU 150 E VER A DONA DULCE VOAR', 'BUY THE ANU 150 AND SEE DONA DULCE FLY') },
  { n: 8, title: L('A SAFRA DO NOME', 'THE SEASON OF THE NAME'), goal: L('AJUDAR O VIDAL E FECHAR A SEGUNDA SAFRA', 'HELP VIDAL AND CLOSE THE SECOND SEASON') },
  { n: 9, title: L('RUMO AO SUL', 'SOUTHWARD'), goal: L('COMPRAR O TUIUIÚ 400 E LEVAR A DULCE A PELOTAS', 'BUY THE TUIUIÚ 400 AND TAKE DULCE TO PELOTAS') },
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
  /** The milestones of act 2 reached (0 to 3): each one opens the next chapter, 6 to 8 (act2Of). */
  act2?: number;
  /** What happened that the act 2 screens wait on (campaign.milestones): 'arlindo-pagou'. */
  milestones?: readonly string[];
}

/** The screens that close each of act 2's chapters (5 to 7): seen, they open the next. */
const ACT2_CLOSES = [14, 16, 18] as const;

/** The act 2 milestones reached, from the screens seen. */
export function act2Of(seen: readonly number[]): number {
  return ACT2_CLOSES.filter((n) => seen.includes(n)).length;
}

/** Whether a farm of act 2 is open (its orders on the board): Boa Esperança from Seu Arlindo's call, screen 13. */
export function farmOpen(farm: string, seen: readonly number[]): boolean {
  if (farm === 'boaesperanca') return seen.includes(13);
  // Dona Ingrid's from Vidal's poaching (screen 15); Capitão Vidal's own in his emergency (screen 19).
  if (farm === 'schultz') return seen.includes(15);
  if (farm === 'vidal') return seen.includes(19);
  return true;
}

/** The chapter the game is in. */
export function chapterOf(facts: StoryFacts): Chapter {
  if (!facts.licence) return CHAPTERS[0]!;
  // The 2nd season opens act 2, whatever was left of the first (the debt passes on, with no interest).
  // The 3rd season opens act 3 (chapter 9: the Tuiuiú and the South).
  if (seasonOf(facts.day).season >= 3 && !seasonOf(facts.day).offSeason) return CHAPTERS[8]!;
  if (seasonOf(facts.day).season >= 2 && !seasonOf(facts.day).offSeason) return CHAPTERS[4 + Math.max(0, Math.min(3, facts.act2 ?? 0))]!;
  if (facts.stage < 1) return CHAPTERS[1]!;
  if (facts.stage < 2) return CHAPTERS[2]!;
  return CHAPTERS[3]!;
}

/** What the clipboard asks for now: the chapter's goal, or the off-season's. */
export function goalOf(facts: StoryFacts): string {
  if (facts.licence && seasonOf(facts.day).offSeason) return L('ENTRESSAFRA: MILHO SAFRINHA E BRAQUIÁRIA. A SAFRA VOLTA EM SETEMBRO', 'OFF-SEASON: WINTER CORN AND BRACHIARIA. THE SEASON COMES BACK IN SEPTEMBER');
  return chapterOf(facts).goal;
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
  // The first morning of the off-season: the season's balance, then the dry months.
  if (event === 'dia' && facts.licence && facts.day >= offSeasonStart(1)) want.push(11, 12);
  // The 2nd season's first morning: the phone rings at the bar (Seu Arlindo, Boa Esperança).
  const second = seasonOf(facts.day);
  if (event === 'dia' && facts.licence && (second.season >= 2 && !second.offSeason)) want.push(13);
  // Back at the base with Seu Arlindo's corn done: he pays, partly in kind. Chapter 5 closes.
  if (event === 'hangar' && facts.licence && facts.milestones?.includes('arlindo-pagou')) want.push(14);
  // Chapter 6: the morning after Seu Arlindo, Vidal takes a client and Dona Ingrid calls (15); her soy
  // done to her standard (95%), she gives her word (16).
  const inSeason = facts.licence && second.season >= 2 && !second.offSeason;
  if (event === 'dia' && inSeason && seen.includes(14)) want.push(15);
  if (event === 'hangar' && seen.includes(15) && facts.milestones?.includes('ingrid-boa')) want.push(16);
  // Chapter 7: the Anu bought (17), and the next morning Dona Dulce flies again (18).
  if (event === 'hangar' && seen.includes(16) && facts.milestones?.includes('anu-comprado')) want.push(17);
  if (event === 'dia' && inSeason && seen.includes(17)) want.push(18);
  // Chapter 8: from January, Vidal's emergency (19); his soy done, or the season over, the party (20).
  const month = gameDate(facts.day).month;
  if (event === 'dia' && inSeason && seen.includes(18) && month >= 1 && month <= 4) want.push(19);
  if (event === 'hangar' && seen.includes(19) && facts.milestones?.includes('vidal-ajudado')) want.push(20);
  if (event === 'dia' && facts.licence && seen.includes(18) && facts.day >= offSeasonStart(2)) want.push(20);
  // Act 3: the 3rd season's first morning, southward (21); the Tuiuiú bought, Pelotas (22).
  if (event === 'dia' && facts.licence && second.season >= 3 && !second.offSeason) want.push(21);
  if (event === 'hangar' && seen.includes(21) && facts.milestones?.includes('tuiuiu-comprado')) want.push(22);
  // The better farms' calls (game/reputation.ts): the morning after the name reaches them.
  if (event === 'dia' && facts.milestones?.includes('takeda-ligou')) want.push(23);
  if (event === 'dia' && facts.milestones?.includes('santaclara-ligou')) want.push(24);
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
    name: L('CARTA DA DONA DULCE', 'LETTER FROM DONA DULCE'),
    art: 'hud/cartas/carta-1.png',
    area: { x: 148, y: 40, w: 330, h: 272 },
    lines: [L('SANTA BRASA, MARÇO DE 1973.', 'SANTA BRASA, MARCH 1973.'), '', L('MÃE, O SERIEMA CHEGOU: VERDE, FAIXA CREME,', 'MOM, THE SERIEMA CAME: GREEN, CREAM STRIPE,'), L('CHEIRANDO A TINTA. VOEI SOZINHA SOBRE O CHAPADÃO.', 'SMELLING OF PAINT. I FLEW ALONE OVER THE CHAPADÃO.'), L('NO BAR DISSERAM QUE MULHER NÃO AGUENTA UMA SAFRA.', "AT THE BAR THEY SAY A WOMAN WON'T LAST A HARVEST."), L('VOU AGUENTAR DEZ.', "I'LL LAST TEN."), '', L('DA SUA DULCE.', 'YOUR DULCE.')],
  },
  {
    n: 2,
    chapter: 2,
    from: 10,
    name: L('CARTA DA DONA DULCE', 'LETTER FROM DONA DULCE'),
    art: 'hud/cartas/carta-2.png',
    area: { x: 158, y: 46, w: 210, h: 256 },
    lines: [L('SANTA BRASA, AGOSTO DE 1976.', 'SANTA BRASA, AUGUST 1976.'), '', L('MÃE, GEADA AÍ, SECA AQUI.', 'MOM, FROST THERE, DROUGHT HERE.'), L('ANO MAGRO. O OZIAS MONTA O MOTOR', 'LEAN YEAR. OZIAS BUILDS THE ENGINE'), L('COM O QUE ACHA NO FERRO-VELHO', "FROM WHAT HE FINDS AT BILÉ'S"), L('DO BILÉ. DIZ QUE O SERIEMA É', 'SCRAPYARD. SAYS THE SERIEMA IS'), L('TEIMOSO IGUAL À DONA.', 'AS STUBBORN AS ITS OWNER.'), '', 'D.'],
  },
  {
    n: 3,
    chapter: 3,
    from: 18,
    name: L('CARTA DA DONA DULCE', 'LETTER FROM DONA DULCE'),
    art: 'hud/cartas/carta-1.png',
    area: { x: 148, y: 40, w: 330, h: 272 },
    lines: [L('SANTA BRASA, NOVEMBRO DE 1978.', 'SANTA BRASA, NOVEMBER 1978.'), '', L('MÃE, UM TAL CAPITÃO VIDAL ABRIU EMPRESA', 'MOM, SOME CAPTAIN VIDAL OPENED A COMPANY'), L('NA CIDADE E LEVOU METADE DOS MEUS CLIENTES.', 'IN TOWN AND TOOK HALF MY CUSTOMERS.'), L('NO BAR ELE ME CHAMA DE VOVÓ DO AR.', 'AT THE BAR HE CALLS ME GRANNY OF THE SKIES.'), L('NÃO FAZ MAL: O SERIEMA AINDA É', 'NEVER MIND: THE SERIEMA IS STILL'), L('O MAIS BONITO DO CÉU.', 'THE PRETTIEST THING IN THE SKY.'), '', 'D.'],
  },
  {
    n: 4,
    chapter: 4,
    from: 22,
    name: L('RECIBO DO BILÉ', "BILÉ'S RECEIPT"),
    art: 'hud/cartas/carta-2.png',
    area: { x: 158, y: 46, w: 210, h: 256 },
    lines: [L('FERRO-VELHO DO BILÉ', "BILÉ'S SCRAPYARD"), L('SANTA BRASA, AGOSTO DE 1979.', 'SANTA BRASA, AUGUST 1979.'), '', L('1 BOMBA DE COMBUSTÍVEL, USADA.', '1 FUEL PUMP, USED.'), L('VEIO DE AVIÃO DE DEPUTADO.', "CAME OFF A CONGRESSMAN'S PLANE."), '', L('PAGO À VISTA: OZIAS.', 'PAID IN CASH: OZIAS.'), L('GARANTIA: NENHUMA.', 'WARRANTY: NONE.')],
  },
  {
    n: 5,
    chapter: 4,
    from: 26,
    name: L('FOTO DA DONA DULCE', "DONA DULCE'S PHOTO"),
    art: 'hud/cartas/carta-3.png',
    // The photo fills the picture: the words go on a note pinned over its corner.
    area: { x: 14, y: 190, w: 250, h: 160, note: true },
    lines: [L('NATAL DE 1979. ESSA NÃO VAI PRO CORREIO.', 'CHRISTMAS 1979. THIS ONE STAYS UNMAILED.'), '', L('O MOTOR PAROU EM CIMA DO RIO. POUSEI', 'THE ENGINE QUIT OVER THE RIVER. I LANDED'), L('NA VÁRZEA, NINGUÉM SE MACHUCOU. MAS A MÃO', 'IN THE FLOODPLAIN, NOBODY HURT. BUT MY HAND'), L('TREMEU, E O VIDAL CONTOU PRA CIDADE TODA.', 'SHOOK, AND VIDAL TOLD THE WHOLE TOWN.'), L('GUARDEI O MACACÃO DEBAIXO DA LONA.', 'I PUT MY COVERALLS AWAY UNDER THE TARP.'), L('NUNCA TIVE CORAGEM DE ABRIR O MOTOR.', 'I NEVER HAD THE NERVE TO OPEN THE ENGINE.'), L('QUEM CONSERTAR, QUE ME DIGA O QUE FOI.', 'WHOEVER FIXES IT, TELL ME WHAT IT WAS.'), '', 'D.'],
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
    L('BRASAS É UMA OBRA DE FICÇÃO.', 'BRASAS IS A WORK OF FICTION.'),
    L('SANTA BRASA, A AERO BRASA E TODO MUNDO QUE MORA LÁ', 'SANTA BRASA, AERO BRASA AND EVERYONE WHO LIVES THERE'),
    L(`SÃO INVENTADOS, INCLUSIVE O ${name},`, `ARE MADE UP, ${name} INCLUDED,`),
    L('QUE NÃO É EXEMPLO PRA NINGUÉM.', "WHO IS NOBODY'S ROLE MODEL."),
    '',
    L('O JOGO NÃO INCENTIVA O USO DE DROGAS', 'THE GAME DOES NOT ENCOURAGE DRUG USE'),
    L('NEM A AVIAÇÃO IRRESPONSÁVEL.', 'OR RECKLESS FLYING.'),
    L('AVIÃO AGRÍCOLA DE VERDADE É COISA SÉRIA,', 'REAL CROP DUSTING IS SERIOUS BUSINESS,'),
    L('PILOTADO POR GENTE TREINADA, SÓBRIA E DENTRO DA LEI.', 'FLOWN BY TRAINED, SOBER PEOPLE, WITHIN THE LAW.'),
    L('AQUI É SÓ BRINCADEIRA.', 'THIS IS JUST FOR FUN.'),
    '',
    L('APERTE O CINTO.', 'BUCKLE UP.'),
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
    L('UMA CONFISSÃO DO AUTOR:', 'A CONFESSION FROM THE AUTHOR:'),
    L('AS IMAGENS SAÍRAM DO GPT; A MÚSICA, DO SUNO.', 'THE PICTURES CAME FROM GPT, THE MUSIC FROM SUNO.'),
    L('O CÓDIGO E A MONTAGEM, DO CLAUDE (QUE É UM LINDO).', 'THE CODE AND THE ASSEMBLY FROM CLAUDE (A SWEETHEART).'),
    L('DE MIM, AS IDEIAS E HORAS E HORAS DE CONSERTO.', 'FROM ME, THE IDEAS AND HOURS AND HOURS OF FIXING.'),
    L('OS SONS, DE GRAVAÇÕES LIVRES DO FREESOUND.', 'THE SOUNDS FROM FREE RECORDINGS ON FREESOUND.'),
    L('O SONHO? CONTRATAR DEVS, ILUSTRADORES E DUBLADORES.', 'THE DREAM? TO HIRE DEVS, ILLUSTRATORS AND VOICE ACTORS.'),
    L('MAS ISSO ESTÁ TÃO LONGE QUANTO', "BUT THAT'S AS FAR AWAY AS"),
    L('AS MONTANHAS DO CHAPADÃO.', 'THE MOUNTAINS OF THE CHAPADÃO.'),
    L('FICA O AVISO AOS MAIS SENSÍVEIS', 'A WORD TO THE MORE SENSITIVE'),
    L('À DESTRUIÇÃO DO PLANETA PELAS BIGTECHS.', 'ABOUT BIG TECH WRECKING THE PLANET.'),
    '',
    'GITHUB @PARZEWSKI',
  ];
}

/** The season's balance, as screen 11 reads it out. */
export interface SeasonBalance {
  earned: number;
  spent: number;
  debt: number;
  /** Hours in the air, as the licence writes them ("12,4"). */
  hours: string;
  /** The best payment of the season, its text, or null. */
  best: string | null;
}

/** R$ 1.234 (as economy.ts writes it, repeated so the story stays on its own). */
function money(value: number): string {
  return `R$ ${Math.round(value).toLocaleString('pt-BR')}`;
}

/** The screens: what is said on each. `name` is the player's first name; `balance` fills screen 11. */
export function screenPanels(n: number, name: string, registration: string, balance?: SeasonBalance): StoryPanel[] {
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
        s('plain', undefined, undefined, L('NO SUL, NO FIM DO INVERNO DE 1986.', 'DOWN SOUTH, LATE WINTER, 1986.')),
        { ...s('plain', 'mulher', 'bravo', L('E LEVA ESSE CHAPÉU FEDIDO!', 'AND TAKE THAT STINKING HAT!')), face: { x: 498, y: 86, w: 32, h: 32 } },
        s('plain', 'juvenal', 'envergonhado', L('CALMA, BEM... EU VOLTO RICO!', "EASY, HONEY... I'LL COME BACK RICH!")),
      ];
    case 2:
      return [
        s('plain', undefined, undefined, L('SETEMBRO DE 1986. SANTA BRASA DO CHAPADÃO, GOIÁS.', 'SEPTEMBER 1986. SANTA BRASA DO CHAPADÃO, GOIÁS.')),
        s('plain', 'juvenal', 'alegre', L('PELO MENOS O CALCÁRIO NÃO COBROU A PASSAGEM.', "AT LEAST THE LIME TRUCK DIDN'T CHARGE FOR THE RIDE.")),
      ];
    case 3:
      return [
        s('hangar', 'dulce', 'serio', L('AERO BRASA. PRECISO DE PILOTO, NÃO DE CONVERSA.', 'AERO BRASA. I NEED A PILOT, NOT A TALKER.'), L('VOO DE TESTE: A SOJA AO SUL DA PISTA, 90%.', 'TEST FLIGHT: THE SOY SOUTH OF THE STRIP, 90%.')),
        s('hangar', 'juvenal', 'rindo', L('NASCI PRA ISSO, DONA!', "I WAS BORN FOR THIS, MA'AM!")),
        s('hangar', 'dulce', 'neutro', L('O SERIEMA NOVO TÁ NA CABECEIRA. NÃO ME RISCA ELE.', "THE NEW SERIEMA'S AT THE RUNWAY END. DON'T SCRATCH IT.")),
      ];
    case 4:
      return [
        s('hangar', 'dulce', 'alegre', L(`PASSOU NO TESTE, ${name}!`, `YOU PASSED, ${name}!`), L('A SOJA DE TESTE FICOU NO PONTO.', 'THE TEST SOY CAME OUT JUST RIGHT.')),
        s('hangar', 'dulce', 'serio', L('AQUI ESTÁ SUA CARTEIRA DE PILOTO.', "HERE'S YOUR PILOT'S LICENSE."), L(`REGISTRO ${registration}.`, `REGISTRATION ${registration}.`)),
        s('hangar', 'juvenal', 'orgulhoso', L('E O SERIEMA NOVO, FICA COMIGO?', 'AND THE NEW SERIEMA, IS IT MINE?')),
        s('hangar', 'dulce', 'rindo', L('O NOVO É MEU. O SEU É AQUELE, LÁ NO FUNDO, DEBAIXO DA LONA.', "THE NEW ONE'S MINE. YOURS IS BACK THERE, UNDER THE TARP."), L('DEZOITO MIL, EM SUAVES PRESTAÇÕES.', 'EIGHTEEN THOUSAND, IN EASY INSTALLMENTS.')),
        s('hangar', 'juvenal', 'preocupado', L('E ELE... AINDA VOA?', 'AND IT... STILL FLIES?')),
        s('hangar', 'dulce', 'saudosa', L('JÁ VOOU MAIS QUE MUITO PILOTO POR AÍ.', "IT'S FLOWN MORE THAN MOST PILOTS AROUND."), L('TIRA ELE DO CHÃO, QUE O OZIAS TE AJUDA.', 'GET IT OFF THE GROUND, OZIAS WILL HELP YOU.')),
        s('hangar', 'juvenal', 'orgulhoso', L('VELHO, MAS VOA. BORA TRABALHAR.', "OLD, BUT IT FLIES. LET'S GET TO WORK.")),
      ];
    case 5:
      return [
        s('plain', 'kaminski', 'serio', L('O SENHOR É O PILOTO NOVO? COM AQUELE AVIÃO VELHO?', "YOU'RE THE NEW PILOT? WITH THAT OLD PLANE?")),
        s('plain', 'juvenal', 'alegre', L('PODE CONFIAR, EU JÁ FUI O MELHOR DO SUL.', 'TRUST ME, I WAS ONCE THE BEST IN THE SOUTH.')),
        s('plain', 'kaminski', 'serio', L('T1 E T2. SE SUJAR A CASA OU O RIO, NÃO PAGO.', "T1 AND T2. DIRTY THE HOUSE OR THE RIVER AND I DON'T PAY.")),
      ];
    case 6:
      return [s('plain', 'rosalia', 'rindo', L('ATENÇÃO, SANTA BRASA: NÃO É QUEIMADA,', "HEADS UP, SANTA BRASA: THAT'S NO BRUSH FIRE,"), L('É O BRASA VOANDO.', "IT'S BRASA FLYING."))];
    case 7:
      return [
        s('plain', 'bile', 'vendendo', L('ESSA VEIO DE AVIÃO DE DEPUTADO.', "THIS ONE CAME OFF A CONGRESSMAN'S PLANE.")),
        s('plain', 'juvenal', 'preocupado', L('E O DEPUTADO, CHEGOU INTEIRO?', 'AND THE CONGRESSMAN, DID HE MAKE IT IN ONE PIECE?')),
      ];
    case 8:
      return [
        s('night', 'rosalia', 'fofocando', L('BOA NOITE, BRASA. QUE CHEIRINHO DE MATO, HEIN.', 'EVENING, BRASA. SMELLS LIKE SOME HERB, HUH.')),
        s('night', 'juvenal', 'envergonhado', L('É O REPELENTE, DONA ROSÁLIA.', "IT'S THE BUG SPRAY, DONA ROSÁLIA.")),
      ];
    case 9:
      return [
        s('hangar', 'vidal', 'alegre', L('VENDE PRA MIM, QUE EU FAÇO UM VASO DE PLANTA.', "SELL IT TO ME, I'LL MAKE IT A FLOWER POT.")),
        s('hangar', 'juvenal', 'orgulhoso', L('ESSE VASO AINDA VAI TE PASSAR, CAPITÃO.', 'THAT POT WILL OUTFLY YOU YET, CAPTAIN.')),
      ];
    case 10:
      return [
        s('sunset', 'rosalia', 'rindo', L('E NÃO É QUE O BRASA PAGOU?', 'WELL, WHAT DO YOU KNOW, BRASA PAID UP!')),
        s('sunset', 'dulce', 'pensativo', L(`TÁ QUITE, ${name}.`, `WE'RE SQUARE, ${name}.`), L('E ELE TÁ IGUAL AO DIA EM QUE CHEGOU.', 'AND IT LOOKS JUST LIKE THE DAY IT CAME.')),
        s('sunset', 'ozias', 'resmungando', L('DULCE... A BOMBA QUE PAROU EM 79 FUI EU QUE PUS.', "DULCE... THE PUMP THAT QUIT IN '79, I PUT IT IN."), L('USADA, DO BILÉ. ACHEI ELA NA REFORMA DO MOTOR.', 'A USED ONE, FROM BILÉ. I FOUND IT IN THE OVERHAUL.')),
        s('sunset', 'dulce', 'saudosa', L('SETE ANOS ACHANDO QUE A MÃO TINHA SIDO MINHA...', 'SEVEN YEARS THINKING IT WAS MY HAND...')),
        s('sunset', 'dulce', 'rindo', L(`AMANHÃ CEDO O SERIEMA É MEU, ${name}.`, `TOMORROW MORNING THE SERIEMA'S MINE, ${name}.`), L('UMA VOLTA SÓ.', 'JUST ONE LAP.')),
        s('sunset', 'juvenal', 'orgulhoso', L('SERIEMA ZERO. DÍVIDA ZERO.', 'SERIEMA LIKE NEW. DEBT AT ZERO.'), L('E A DONA DULCE DE VOLTA PRO AR.', 'AND DONA DULCE BACK IN THE AIR.')),
        s('sunset', undefined, undefined, L('FIM DO PRIMEIRO ATO.', 'END OF THE FIRST ACT.'), L('O JOGO CONTINUA: A SAFRA NÃO ESPERA.', "THE GAME GOES ON: THE HARVEST WON'T WAIT.")),
      ];
    case 11: {
      const b = balance ?? { earned: 0, spent: 0, debt: 0, hours: '0,0', best: null };
      return [
        s('night', undefined, undefined, L('O BALANÇO DA SAFRA 1986/87.', 'THE BALANCE OF THE 1986/87 SEASON.'), L(`GANHOU ${money(b.earned)} · GASTOU ${money(b.spent)}.`, `EARNED ${money(b.earned)} · SPENT ${money(b.spent)}.`), L(`${b.hours} HORAS DE VOO.`, `${b.hours} HOURS IN THE AIR.`)),
        ...(b.best ? [s('night', 'dulce', 'neutro', L('O MELHOR SERVIÇO FOI ESSE AQUI:', 'THE BEST JOB WAS THIS ONE:'), b.best)] : []),
        b.debt > 0
          ? s('night', 'dulce', 'serio', L(`AINDA FALTAM ${money(b.debt)}, ${name}.`, `THERE'S STILL ${money(b.debt)} TO GO, ${name}.`), L('PASSA PRA SAFRA QUE VEM. SEM JUROS, QUE EU NÃO SOU BANCO.', "IT CARRIES OVER TO NEXT SEASON. NO INTEREST, I'M NOT A BANK."))
          : s('night', 'dulce', 'alegre', L('E NÃO DEVE NADA. QUEM DIRIA.', 'AND YOU OWE NOTHING. WHO KNEW.')),
        s('night', 'juvenal', 'orgulhoso', L('UMA SAFRA INTEIRA, DONA. E O SERIEMA AINDA INTEIRO.', 'A WHOLE SEASON, MA\'AM. AND THE SERIEMA STILL IN ONE PIECE.')),
      ];
    }
    case 13:
      return [
        s('plain', 'rosalia', 'fofocando', L('BRASA! TELEFONE PRA VOCÊ, DA BOA ESPERANÇA!', 'BRASA! A CALL FOR YOU, FROM BOA ESPERANÇA!')),
        s('plain', 'juvenal', 'surpreso', L('ALÔ? SEU ARLINDO? PULVERIZAR O MILHO?', 'HELLO? SEU ARLINDO? SPRAY THE CORN?')),
        s('plain', 'arlindo', 'falando', L('O SERVIÇO É PEQUENO, MAS O PAGAMENTO É GARANTIDO!', 'THE JOB IS SMALL, BUT THE PAY IS GUARANTEED!')),
        s('plain', 'arlindo', 'desculpa', L('...MAIS OU MENOS GARANTIDO.', '...MORE OR LESS GUARANTEED.')),
        s('plain', 'rosalia', 'rindo', L('ANOTEI: BOA ESPERANÇA, A LESTE DO KAMINSKI.', 'NOTED: BOA ESPERANÇA, EAST OF THE KAMINSKIS.'), L('JÁ ESTÁ NO QUADRO.', "IT'S ON THE BOARD.")),
      ];
    case 14:
      return [
        s('plain', 'arlindo', 'rindo', L(`FICOU UMA BELEZA, SEU ${name}!`, `IT CAME OUT BEAUTIFUL, SEU ${name}!`)),
        s('plain', 'arlindo', 'desculpa', L('O DINHEIRO... VEIO UMA PARTE.', 'THE MONEY... PART OF IT CAME.'), L('O RESTO É ESSE PORQUINHO GORDO.', 'THE REST IS THIS FAT LITTLE PIG.')),
        s('plain', 'juvenal', 'envergonhado', L('E O QUE EU FAÇO COM UM PORCO, SEU ARLINDO?', 'AND WHAT DO I DO WITH A PIG, SEU ARLINDO?')),
        s('plain', 'arlindo', 'rindo', L('E TRÊS SACOS DE ARROZ! É DE CORAÇÃO, HEIN!', 'AND THREE SACKS OF RICE! FROM THE HEART!')),
        s('plain', undefined, undefined, L('O NOME DO BRASA COMEÇA A CORRER NA PRAÇA.', "BRASA'S NAME STARTS GOING ROUND TOWN.")),
      ];
    case 15:
      return [
        s('plain', 'rosalia', 'fofocando', L('BRASA, SOUBE? O CAPITÃO VIDAL PEGOU O KAMINSKI DE JEITO.', 'BRASA, HEARD? CAPITÃO VIDAL HAS GRABBED KAMINSKI.'), L('FEZ PREÇO MAIS BAIXO.', 'HE WENT CHEAPER.')),
        s('plain', 'vidal', 'debochando', L('NEGÓCIO É NEGÓCIO, BRASA. QUEM VOA MELHOR, VOA MAIS.', 'BUSINESS IS BUSINESS, BRASA. WHO FLIES BETTER, FLIES MORE.')),
        s('plain', 'juvenal', 'preocupado', L('E AGORA?', 'NOW WHAT?')),
        s('plain', 'ingrid', 'falando', L('SENHOR BRASA? INGRID SCHULTZ, DA AGROPECUÁRIA.', 'MR BRASA? INGRID SCHULTZ, OF THE AGROPECUÁRIA.'), L('O VIDAL DEIXOU FALHA NA MINHA SOJA. QUERO VER O SEU.', 'VIDAL LEFT GAPS IN MY SOY. I WANT TO SEE YOURS.')),
        s('plain', 'rosalia', 'rindo', L('A SCHULTZ, ENTRE O KAMINSKI E O CAPÃO. JÁ ESTÁ NO QUADRO.', 'THE SCHULTZ, BETWEEN THE KAMINSKIS AND THE WOODS. ON THE BOARD.'), L('ELA PAGA 30% A MAIS SE FICAR PERFEITO.', 'SHE PAYS 30% MORE IF IT IS PERFECT.')),
      ];
    case 16:
      return [
        s('plain', 'ingrid', 'desaprovando', L('EU ANDEI O TALHÃO INTEIRO, SENHOR BRASA.', 'I WALKED THE WHOLE FIELD, MR BRASA.')),
        s('plain', 'ingrid', 'satisfeita', L('NENHUMA FALHA. NENHUMA DERIVA NO VIZINHO.', 'NOT ONE GAP. NO DRIFT ON THE NEIGHBOUR.'), L('A SAFRA INTEIRA É SUA.', 'THE WHOLE SEASON IS YOURS.')),
        s('plain', 'juvenal', 'orgulhoso', L('A SENHORA NÃO VAI SE ARREPENDER.', "YOU WON'T REGRET IT, MA'AM.")),
        s('plain', undefined, undefined, L('NA PRAÇA, JÁ CHAMAM O BRASA DE "O DO SERVIÇO LIMPO".', 'IN TOWN THEY CALL BRASA "THE CLEAN-JOB MAN" NOW.')),
      ];
    case 17:
      return [
        s('plain', 'bile', undefined, L('TÁ AÍ, BRASA. O ANU 150, ZERINHO.', 'THERE SHE IS, BRASA. THE ANU 150, BRAND NEW.')),
        s('plain', 'juvenal', 'orgulhoso', L('O PRIMEIRO AVIÃO QUE É MEU.', 'THE FIRST PLANE THAT IS MINE.'), L('COM CINQUENTA E UM ANOS.', 'AT FIFTY-ONE.')),
        s('plain', 'ozias', 'satisfeito', L('PEQUENO, MAS VALENTE. DECOLA EM QUALQUER PASTO.', 'SMALL BUT BRAVE. TAKES OFF FROM ANY PASTURE.')),
        s('plain', 'dulce', 'saudosa', L('E O SERIEMA FICA NA PISTA, À VISTA.', 'AND THE SERIEMA STAYS ON THE STRIP, IN SIGHT.'), L('PARA LEMBRAR DE ONDE VOCÊ COMEÇOU.', 'TO REMIND YOU WHERE YOU STARTED.')),
      ];
    case 18:
      return [
        s('plain', 'dulce', 'seria', L('BRASA. ME EMPRESTA O SERIEMA HOJE.', 'BRASA. LEND ME THE SERIEMA TODAY.')),
        s('plain', 'juvenal', 'surpreso', L('A SENHORA VAI VOAR?', "YOU'RE GOING TO FLY?")),
        s('plain', 'dulce', 'sorrindo', L('FAZ OITO ANOS QUE EU NÃO SUBO.', "IT'S BEEN EIGHT YEARS SINCE I WENT UP."), L('ESTÁ NA HORA.', "IT'S TIME.")),
        s('plain', 'rosalia', 'microfone', L('ATENÇÃO, SANTA BRASA: A DONA DULCE ESTÁ NO AR!', 'ATTENTION, SANTA BRASA: DONA DULCE IS IN THE AIR!')),
        s('plain', 'dulce', 'rindo', L('AINDA SEI FAZER A CURVA DE BALÃO, VIU?', 'I STILL KNOW HOW TO DO THE TEARDROP TURN, SEE?')),
      ];
    case 19:
      return [
        s('plain', 'rosalia', 'preocupada', L('BRASA, O AVIÃO DO VIDAL ESTÁ NO CHÃO, COM O MOTOR ABERTO.', "BRASA, VIDAL'S PLANE IS DOWN, ITS ENGINE OPEN.")),
        s('plain', 'vidal', 'contrariado', L('O PERCEVEJO NÃO ESPERA, BRASA. A MINHA SOJA PERDE TUDO.', "THE STINK BUG WON'T WAIT, BRASA. MY SOY LOSES IT ALL.")),
        s('plain', 'vidal', 'falando', L('...VOCÊ FAZ PARA MIM?', '...WILL YOU DO IT FOR ME?')),
        s('plain', 'juvenal', 'sorriso_malandro', L('FAÇO, CAPITÃO. QUEM VOA MELHOR, VOA MAIS.', 'I WILL, CAPTAIN. WHO FLIES BETTER, FLIES MORE.')),
        s('plain', 'rosalia', 'rindo', L('A FAZENDA DO VIDAL, DO OUTRO LADO DO RIO. JÁ ESTÁ NO QUADRO.', "VIDAL'S FARM, ACROSS THE RIVER. ON THE BOARD.")),
      ];
    case 20:
      return [
        s('plain', undefined, undefined, L('FIM DA SAFRA, NA PENSÃO DA ROSÁLIA.', 'END OF THE SEASON, AT ROSÁLIA\'S BOARDING HOUSE.')),
        s('plain', 'vidal', 'neutro', L('UM BRINDE AO BRASA. ESSE EU DEVO.', 'A TOAST TO BRASA. THIS ONE I OWE.')),
        s('plain', 'arlindo', 'rindo', L('E O PORCO ESTÁ ÓTIMO, VIU?', 'AND THE PIG IS DOING GREAT, SEE?')),
        s('plain', 'dulce', 'sorrindo', L('A AERO BRASA TEM NOME NA PRAÇA DE NOVO.', 'AERO BRASA HAS A NAME IN TOWN AGAIN.')),
        s('plain', 'juvenal', 'orgulhoso', L('E A GENTE SÓ COMEÇOU.', 'AND WE HAVE ONLY JUST STARTED.')),
      ];
    case 21:
      return [
        s('plain', 'dulce', 'saudosa', L('CHEGOU CARTA DE PELOTAS. A MINHA MÃE.', 'A LETTER CAME FROM PELOTAS. MY MOTHER.')),
        s('plain', 'dulce', 'falando', L('A PISTA DO ARROZ ONDE EU APRENDI AINDA ESTÁ LÁ.', 'THE RICE STRIP WHERE I LEARNED IS STILL THERE.'), L('E O ARROZ PRECISA DE QUEM VOE.', 'AND THE RICE NEEDS SOMEONE TO FLY IT.')),
        s('plain', 'juvenal', 'surpreso', L('ATÉ O RIO GRANDE? COM O ANU NÃO DÁ.', 'ALL THE WAY TO RIO GRANDE? NOT WITH THE ANU.')),
        s('plain', 'haroldo', 'aprovando', L('A COOPERATIVA FINANCIA O TUIUIÚ 400, BRASA.', 'THE CO-OP WILL FINANCE THE TUIUIÚ 400, BRASA.'), L('20% DE ENTRADA, O RESTO NA CADERNETA.', '20% DOWN, THE REST IN THE ACCOUNT BOOK.')),
      ];
    case 22:
      return [
        s('plain', undefined, undefined, L('PELOTAS, RIO GRANDE DO SUL. AS VÁRZEAS DE ARROZ.', 'PELOTAS, RIO GRANDE DO SUL. THE RICE PADDIES.')),
        s('plain', 'dulce', 'rindo', L('FOI AQUI, BRASA. EM 1947 COMEÇOU TUDO AQUI.', 'IT WAS HERE, BRASA. IN 1947 IT ALL STARTED HERE.')),
        s('plain', 'juvenal', 'orgulhoso', L('E AGORA A AERO BRASA VOLTA PARA CASA.', 'AND NOW AERO BRASA COMES HOME.')),
        s('plain', undefined, undefined, L('CONTINUA... AS VÁRZEAS DO SUL VÊM NUMA PRÓXIMA VERSÃO.', 'TO BE CONTINUED... THE SOUTHERN PADDIES COME IN A LATER VERSION.')),
      ];
    // The farms that phone once the name is known (game/reputation.ts): at the bar's phone, as Seu Arlindo did.
    case 23:
      return [
        { ...s('plain', 'rosalia', 'fofocando', L('BRASA! TELEFONE! É O SEU TAKEDA, DA COLÔNIA.', "BRASA! THE PHONE! IT'S SEU TAKEDA, FROM THE COLÔNIA.")), screen: 13 },
        { ...s('plain', 'takeda', 'falando', L('BOM DIA, SENHOR BRASA. OUVI FALAR BEM DO SEU SERVIÇO.', "GOOD MORNING, MR BRASA. I'VE HEARD GOOD THINGS OF YOUR WORK.")), screen: 13 },
        { ...s('plain', 'takeda', 'preocupado', L('O MEU TOMATE É PEQUENO E FICA COLADO NA HORTA.', 'MY TOMATOES ARE SMALL AND RIGHT BY THE VEGETABLE GARDEN.'), L('NA HORTA NÃO PODE CAIR NADA. NADA.', 'NOTHING MAY FALL ON THE GARDEN. NOTHING.')), screen: 13 },
        { ...s('plain', 'juvenal', 'sorriso_malandro', L('BICO FECHADO NA BEIRADA E VOO BAIXINHO. PODE DEIXAR.', 'NOZZLES SHUT AT THE EDGE AND FLYING LOW. LEAVE IT TO ME.')), screen: 13 },
        { ...s('plain', 'takeda', 'aprovando', L('SERVIÇO LIMPO, PAGO MELHOR. É ASSIM NA COLÔNIA.', "CLEAN WORK, BETTER PAY. THAT'S HOW IT IS IN THE COLÔNIA.")), screen: 13 },
        { ...s('plain', 'rosalia', 'rindo', L('ANOTEI: OS TALHÕES DO TAKEDA, AO NORTE DA PISTA.', "NOTED: TAKEDA'S PLOTS, NORTH OF THE STRIP."), L('JÁ ESTÁ NO QUADRO.', "IT'S ON THE BOARD.")), screen: 13 },
      ];
    case 24:
      return [
        { ...s('plain', 'rosalia', 'fofocando', L('BRASA! INTERURBANO! SÃO OS MOURA, DA SANTA CLARA.', "BRASA! LONG DISTANCE! IT'S THE MOURAS, FROM SANTA CLARA.")), screen: 13 },
        { ...s('plain', 'moura', 'falando', L('AQUI É O MOURA. A GENTE TEM SOJA LÁ EM CIMA DO CHAPADÃO,', 'MOURA HERE. WE HAVE SOY UP ON THE CHAPADA,'), L('LONGE DE TUDO.', 'FAR FROM EVERYTHING.')), screen: 13 },
        { ...s('plain', 'moura', 'impaciente', L('O ÚLTIMO PILOTO NÃO QUIS POUSAR NA NOSSA PISTA.', "THE LAST PILOT WOULDN'T LAND ON OUR STRIP."), L('DISSE QUE ERA CURTA.', 'SAID IT WAS SHORT.')), screen: 13 },
        { ...s('plain', 'juvenal', 'orgulhoso', L('CURTA PRA QUEM? EU POUSO ATÉ EM QUINTAL.', "SHORT FOR WHOM? I'D LAND IN A BACKYARD.")), screen: 13 },
        { ...s('plain', 'moura', 'rindo', L('ENTÃO VEM. PAGO VINTE E CINCO POR CENTO A MAIS PELA VIAGEM.', 'THEN COME. I PAY TWENTY-FIVE PERCENT MORE FOR THE TRIP.')), screen: 13 },
        { ...s('plain', 'rosalia', 'rindo', L('ANOTEI: SANTA CLARA, NO NOROESTE, COM PISTA PRÓPRIA.', 'NOTED: SANTA CLARA, TO THE NORTH-WEST, WITH ITS OWN STRIP.'), L('JÁ ESTÁ NO QUADRO.', "IT'S ON THE BOARD.")), screen: 13 },
      ];
    case 12:
      return [
        s('plain', undefined, undefined, L('MAIO A AGOSTO DE 1987: A ENTRESSAFRA.', 'MAY TO AUGUST 1987: THE OFF-SEASON.'), L('SEM SOJA NO CHÃO. SÓ O MILHO SAFRINHA E O PASTO SECO.', 'NO SOY IN THE GROUND. JUST THE WINTER CORN AND THE DRY PASTURE.')),
        s('plain', 'juvenal', 'alegre', L('CADA DIA AGORA VALE TRÊS SEMANAS.', 'EACH DAY IS THREE WEEKS NOW.'), L('DÁ TEMPO DE MEXER NO AVIÃO E DE CONHECER GENTE.', 'TIME TO WORK ON THE PLANE AND MEET PEOPLE.')),
      ];
    default:
      return [];
  }
}
