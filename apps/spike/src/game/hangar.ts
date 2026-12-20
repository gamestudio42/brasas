/**
 * The hangar: stopped on Aero Brasa, the game leaves the 3D for a pixel scene
 * of the hangar inside (public/hud/hangar.png, from the owner's art, by
 * scripts/hud-hangar.py), with the aircraft in its stage of conservation
 * (hangar-aviao-0..3.png). Its places are what the player does between
 * flights: the bench (repairs: for now the damage and the hopper), the board
 * with the telephone (the work orders), the radio (Dona Rosália's AM; Dona Dulce for the firm), the drums
 * (fill), the door (fly) and the notebook (save). F1 shows every balloon; Esc
 * opens the clipboard. The 3D world waits underneath, and so does the clock.
 *
 * From the hangar the crates by the door lead to the village (public/hud/vila.png,
 * the owner's map of it): the hangar and strip go back, the house is for
 * sleeping (the day ends), and the junkyard, the bar and the co-op wait for
 * their scenes. The clock runs in the village.
 *
 * Inside the village (pecas.png, bar.png, coop.png, the owner's art too):
 * the parts shop (buy, the catalogue, the scrapyard, orders), the bar and
 * store (the tab, the notice board, the news, the telephone, the truco
 * table) and the co-op's office (sign, the farms' map, the pay window, the
 * files). The work orders open the clipboard; buying shows the bench's list;
 * the rest say what they will do. The door goes back to the village, and the
 * clock runs in all of them. The house (casa.png) is where the day ends: the
 * bed sleeps, the wall of photos opens the saves, the radio talks.
 *
 * The people (gente-*.png) stand behind their counters, which the scene
 * paints in front of them: they are cut at its top. Idle, they breathe: the
 * upper half lifts a pixel now and then. Clicked, they say who they are.
 *
 * The places follow where things are in the art, in its pixels (640x360).
 */
import { calendarDate, GAME_START, gameDate } from './campaign';
import { ECONOMY, reais } from './economy';
import { AREAS, SHEET_ARTS, drawSheetButton, drawSheetHint, drawSheetText, drawStamp, type Sheet, type SheetArt, type SheetButton, type SheetText } from './place-sheets';
import { LINE_HEIGHT, drawText, textWidth } from './pixel-font';
import { CREAM, INK, OCHRE, RED, YELLOW, card, handCursor, rect, ring, scratch, type Ctx } from './pixel-draw';
import { L, pick } from './lang.ts';
import { bandText } from './drift';
import { CATALOG, CHECK_PRICE, DEFECT_NAMES, PARTS, RARE, partOf, type PartId, type PartsState, type ScrapOffer } from './parts.ts';

/** A day's numbers for the forecast board: the low and high (°C), the humidity at noon (%). */
export interface Reading {
  low: number;
  high: number;
  humidity: number;
}

export const HANGAR_W = 640;
export const HANGAR_H = 360;

export type SceneName = 'hangar' | 'vila' | 'pecas' | 'bar' | 'coop' | 'casa' | 'pista';
type Inside = 'pecas' | 'bar' | 'coop' | 'casa' | 'pista';
export type HangarPlace =
  | 'bancada' | 'quadro' | 'radio' | 'tambores' | 'portao' | 'caderneta' | 'calendario' | 'gato' | 'vila'
  | 'hangar' | 'pecas' | 'bar' | 'cooperativa' | 'casa' | 'igreja'
  | 'sair' | 'comprar' | 'catalogo' | 'sucata' | 'encomendas'
  | 'fiado' | 'recados' | 'noticias' | 'telefone' | 'truco'
  | 'assinar' | 'mapa' | 'pagamento' | 'historico'
  | 'jantar' | 'dormir' | 'album' | 'cozinhar' | 'previsao'
  | 'vendedor' | 'dono' | 'atendente'
  | 'pista' | 'vaga-1' | 'vaga-2' | 'vaga-3'
  | 'carta-1' | 'carta-2' | 'carta-3' | 'carta-4' | 'carta-5';

/** Dona Dulce's letters, found in the hangar one a chapter (game/story.ts): where each lies. */
const LETTER_SPOTS: Record<number, { x: number; y: number }> = {
  1: { x: 96, y: 166 },
  2: { x: 416, y: 95 },
  // On the crate by the cat, and pinned to the cork board: to be checked on the art.
  3: { x: 6, y: 250 },
  4: { x: 60, y: 100 },
  5: { x: 588, y: 236 },
};

interface Place {
  id: HangarPlace;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where things are in the owner's hangar, in art pixels. */
export const HANGAR_PLACES: readonly Place[] = [
  { id: 'quadro', label: L('CONTRATOS', 'CONTRACTS'), x: 26, y: 48, w: 92, h: 70 },
  { id: 'calendario', label: L('CALENDÁRIO', 'CALENDAR'), x: 155, y: 66, w: 34, h: 50 },
  { id: 'caderneta', label: L('SALVAR', 'SAVE'), x: 150, y: 141, w: 29, h: 38 },
  { id: 'bancada', label: L('CONSERTOS', 'REPAIRS'), x: 6, y: 148, w: 124, h: 92 },
  { id: 'radio', label: L('RÁDIO: MÚSICA', 'RADIO: MUSIC'), x: 300, y: 58, w: 106, h: 50 },
  { id: 'portao', label: L('VOAR', 'FLY'), x: 420, y: 46, w: 136, h: 110 },
  { id: 'pista', label: L('PISTA: OS AVIÕES', 'STRIP: THE PLANES'), x: 420, y: 156, w: 136, h: 56 },
  { id: 'tambores', label: L('ENCHER', 'REFILL'), x: 448, y: 212, w: 156, h: 124 },
  { id: 'gato', label: L('GATO', 'CAT'), x: 8, y: 260, w: 58, h: 32 },
  { id: 'vila', label: L('IR PARA A VILA', 'GO TO TOWN'), x: 564, y: 84, w: 72, h: 130 },
];

/** Where things are on the owner's village map, in art pixels. */
export const VILLAGE_PLACES: readonly Place[] = [
  { id: 'hangar', label: L('VOLTAR AO HANGAR', 'BACK TO THE HANGAR'), x: 8, y: 28, w: 178, h: 118 },
  { id: 'pecas', label: L('FERRO-VELHO E PEÇAS', 'SCRAPYARD AND PARTS'), x: 216, y: 28, w: 168, h: 88 },
  { id: 'bar', label: L('BAR E MERCEARIA', 'BAR AND GROCERY'), x: 418, y: 38, w: 104, h: 74 },
  { id: 'cooperativa', label: L('COOPERATIVA', 'CO-OP'), x: 404, y: 132, w: 122, h: 84 },
  { id: 'casa', label: L('CASA', 'HOME'), x: 232, y: 196, w: 120, h: 76 },
  { id: 'igreja', label: L('PRAÇA DA IGREJA', 'CHURCH SQUARE'), x: 38, y: 188, w: 142, h: 124 },
];

/**
 * `?vila=v2`: the village v2 (public/hud/vila-v2.png), the owner's art that follows the 3D town's plan
 * (geradas/cidade teste.png, fixed by scripts/vila-v2-arte.py: the blank corner filled, the blank top cropped).
 * The click areas are measured on that 640 x 360. The pension with the radio aerial and the red antenna are in
 * the art, without a place yet.
 */
export const VILLAGE_V2 = new URLSearchParams(location.search).get('vila') !== 'v1'; // the default since 13/12; ?vila=v1 brings the old map back
export const VILLAGE_V2_PLACES: readonly Place[] = [
  { id: 'hangar', label: L('VOLTAR AO HANGAR', 'BACK TO THE HANGAR'), x: 128, y: 36, w: 86, h: 52 },
  { id: 'pecas', label: L('FERRO-VELHO E PEÇAS', 'SCRAPYARD AND PARTS'), x: 120, y: 107, w: 125, h: 80 },
  { id: 'bar', label: L('BAR E MERCEARIA', 'BAR AND GROCERY'), x: 395, y: 135, w: 60, h: 55 },
  { id: 'cooperativa', label: L('COOPERATIVA', 'CO-OP'), x: 387, y: 255, w: 70, h: 50 },
  { id: 'casa', label: L('CASA', 'HOME'), x: 267, y: 272, w: 66, h: 50 },
  { id: 'igreja', label: L('PRAÇA DA IGREJA', 'CHURCH SQUARE'), x: 105, y: 262, w: 73, h: 96 },
];

/** The village's insides, where things are in each art. */
export const INSIDE_PLACES: Record<Inside, readonly Place[]> = {
  pecas: [
    { id: 'vendedor', label: L('BILÉ, DO FERRO-VELHO', 'BILÉ, FROM THE SCRAPYARD'), x: 249, y: 144, w: 68, h: 74 },
    { id: 'comprar', label: L('COMPRAR', 'BUY'), x: 186, y: 165, w: 290, h: 140 },
    { id: 'catalogo', label: L('CATÁLOGO', 'CATALOG'), x: 80, y: 48, w: 178, h: 240 },
    { id: 'sucata', label: L('SUCATA: USADAS BARATAS', 'SCRAP: CHEAP USED PARTS'), x: 476, y: 86, w: 136, h: 180 },
    { id: 'encomendas', label: L('ENCOMENDAS', 'ORDERS'), x: 270, y: 104, w: 34, h: 54 },
    { id: 'sair', label: L('SAIR PARA A VILA', 'OUT TO TOWN'), x: 0, y: 70, w: 80, h: 236 },
  ],
  bar: [
    { id: 'dono', label: L('O DONO DO BAR', 'THE BAR OWNER'), x: 282, y: 98, w: 96, h: 110 },
    { id: 'fiado', label: L('FIADO E COMIDA', 'TAB AND FOOD'), x: 372, y: 190, w: 118, h: 110 },
    { id: 'recados', label: L('RECADOS E CONTRATOS', 'NOTES AND CONTRACTS'), x: 472, y: 80, w: 102, h: 86 },
    { id: 'noticias', label: L('NOTÍCIAS E CLIMA', 'NEWS AND WEATHER'), x: 306, y: 40, w: 136, h: 76 },
    { id: 'telefone', label: L('TELEFONE', 'PHONE'), x: 578, y: 112, w: 46, h: 72 },
    { id: 'truco', label: L('MESA DE TRUCO', 'TRUCO TABLE'), x: 36, y: 190, w: 258, h: 170 },
    { id: 'sair', label: L('SAIR PARA A VILA', 'OUT TO TOWN'), x: 6, y: 58, w: 44, h: 250 },
  ],
  coop: [
    { id: 'atendente', label: L('CIDA, SECRETÁRIA', 'CIDA, SECRETARY'), x: 268, y: 172, w: 63, h: 68 },
    { id: 'assinar', label: L('ASSINAR CONTRATO', 'SIGN CONTRACT'), x: 184, y: 200, w: 260, h: 130 },
    { id: 'mapa', label: L('ESCOLHER TALHÃO', 'PICK A FIELD'), x: 70, y: 50, w: 192, h: 124 },
    { id: 'pagamento', label: L('RECEBER PAGAMENTO', 'COLLECT PAYMENT'), x: 432, y: 106, w: 164, h: 120 },
    { id: 'historico', label: L('HISTÓRICO', 'HISTORY'), x: 70, y: 180, w: 70, h: 130 },
    { id: 'sair', label: L('SAIR PARA A VILA', 'OUT TO TOWN'), x: 4, y: 88, w: 56, h: 244 },
  ],
  casa: [
    { id: 'dormir', label: L('DORMIR: FIM DO DIA', 'SLEEP: END THE DAY'), x: 466, y: 178, w: 174, h: 150 },
    { id: 'jantar', label: L('JANTAR', 'DINNER'), x: 46, y: 228, w: 154, h: 128 },
    { id: 'album', label: L('ÁLBUM: SALVAR E CARREGAR', 'ALBUM: SAVE AND LOAD'), x: 484, y: 57, w: 134, h: 91 },
    { id: 'cozinhar', label: L('FOGÃO A LENHA', 'WOOD STOVE'), x: 167, y: 142, w: 86, h: 132 },
    { id: 'previsao', label: L('PREVISÃO DE AMANHÃ', "TOMORROW'S FORECAST"), x: 11, y: 60, w: 151, h: 118 },
    { id: 'radio', label: L('RÁDIO: MÚSICA', 'RADIO: MUSIC'), x: 384, y: 53, w: 57, h: 31 },
    { id: 'sair', label: L('SAIR PARA A VILA', 'OUT TO TOWN'), x: 260, y: 100, w: 89, h: 167 },
  ],
  // The strip beside the hangar (public/hud/pista.png): the hangar's door, and the three spots, nearest first.
  pista: [
    { id: 'hangar', label: L('VOLTAR AO HANGAR', 'BACK TO THE HANGAR'), x: 76, y: 74, w: 128, h: 140 },
    { id: 'vaga-1', label: L('VAGA 1', 'SPOT 1'), x: 330, y: 200, w: 270, h: 104 },
    { id: 'vaga-2', label: L('VAGA 2', 'SPOT 2'), x: 330, y: 172, w: 160, h: 54 },
    { id: 'vaga-3', label: L('VAGA 3', 'SPOT 3'), x: 300, y: 146, w: 150, h: 40 },
  ],
};

/** The people, where each stands in its scene (its feet behind the counter). */
const PEOPLE: Record<Inside, { file: string; x: number; y: number; breathe: boolean }[]> = {
  pecas: [{ file: 'vendedor', x: 247, y: 144, breathe: true }],
  bar: [
    // Bigger since 13/12 (owner: "os carinha tão pequenos demais", then "ainda achei pequeno"): 1.5x the
    // first cut, the owner's hands still on the counter and the table's feet still on the floor's edge.
    { file: 'dono', x: 278, y: 96, breathe: true },
    { file: 'truco', x: 30, y: 186, breathe: false },
  ],
  coop: [{ file: 'atendente', x: 266, y: 172, breathe: true }],
  casa: [],
  pista: [],
};

/** At the truco table: the village's talk, one line after another. */
/** `from`: the day it starts going round, so Dona Dulce's secret leaks over the season (docs/jogo/dulce.md). */
const GOSSIP: { from: number; lines: [string, string] }[] = [
  { from: 1, lines: [L('VENTO DE TARDE VIRA, PILOTO.', 'AFTERNOON WIND TURNS, PILOT.'), L('QUEM PULVERIZA CEDO NÃO PERDE CALDA.', "SPRAY EARLY AND YOU DON'T WASTE MIX.")] },
  { from: 1, lines: [L('O TALHÃO DO KAMINSKI TEM FIO NA CABECEIRA.', "KAMINSKI'S FIELD HAS A WIRE AT THE END."), L('OLHO NO POSTE!', 'WATCH THE POLE!')] },
  { from: 1, lines: [L('PASSADA SOBREPOSTA É DINHEIRO JOGADO FORA.', 'OVERLAPPING PASSES IS MONEY THROWN AWAY.'), L('O FAZENDEIRO REPARA.', 'THE FARMER NOTICES.')] },
  { from: 3, lines: [L('ESSE SERIEMA VELHO ERA DA DONA DULCE.', "THAT OLD SERIEMA WAS DONA DULCE'S."), L('FAZ ANOS QUE NINGUÉM TIRAVA A LONA DELE.', 'NOBODY TOOK THE TARP OFF IT IN YEARS.')] },
  { from: 6, lines: [L('O VIDAL? ESSE FALA MAIS DO QUE VOA.', 'VIDAL? HE TALKS MORE THAN HE FLIES.'), 'TRUCO!'] },
  { from: 8, lines: [L('A DULCE COMPROU AVIÃO NOVO E NÃO VOA.', "DULCE BOUGHT A NEW PLANE AND DOESN'T FLY."), L('DIZ QUE É PRA QUANDO DER VONTADE.', "SAYS IT'S FOR WHEN SHE FEELS LIKE IT.")] },
  { from: 14, lines: [L('TODO DEZEMBRO A DULCE VAI SOZINHA', 'EVERY DECEMBER DULCE GOES ALONE'), L('PRA BEIRA DO RIO. NINGUÉM PERGUNTA.', 'DOWN TO THE RIVER. NOBODY ASKS.')] },
  { from: 20, lines: [L('O OZIAS NÃO COMPRA PEÇA DO BILÉ FAZ ANOS.', "OZIAS HASN'T BOUGHT FROM BILÉ IN YEARS."), L('DIZ QUE É PROMESSA.', "SAYS IT'S A VOW.")] },
];

const SCENE_TITLES: Record<SceneName, string> = { hangar: 'HANGAR', vila: L('VILA', 'TOWN'), pecas: L('FERRO-VELHO E PEÇAS', 'SCRAPYARD AND PARTS'), bar: L('BAR E MERCEARIA', 'BAR AND GROCERY'), coop: L('COOPERATIVA', 'CO-OP'), casa: L('CASA', 'HOME'), pista: L('PISTA', 'STRIP') };

/** What the places that are not there yet will do. */
const SOON: Partial<Record<HangarPlace, [string, string[]]>> = {
  catalogo: [L('CATÁLOGO', 'CATALOG'), [L('AS PEÇAS NOVAS, COM PREÇO E PRAZO.', 'NEW PARTS, WITH PRICE AND LEAD TIME.'), L('EM BREVE.', 'COMING SOON.')]],
  sucata: [L('SUCATA', 'SCRAP'), [L('PEÇAS USADAS, BARATAS, QUE PODEM FALHAR.', 'USED PARTS, CHEAP, THAT MIGHT FAIL.'), L('EM BREVE.', 'COMING SOON.')]],
  encomendas: [L('ENCOMENDAS', 'ORDERS'), [L('O QUE VOCÊ PEDIU E QUANDO CHEGA.', 'WHAT YOU ORDERED AND WHEN IT COMES.'), L('EM BREVE.', 'COMING SOON.')]],
  telefone: [L('TELEFONE', 'PHONE'), [L('LIGAR PARA OS FAZENDEIROS.', 'CALL THE FARMERS.'), L('EM BREVE.', 'COMING SOON.')]],
  historico: [L('HISTÓRICO', 'HISTORY'), [L('OS TALHÕES FEITOS E AS NOTAS.', 'THE FIELDS DONE AND THE GRADES.'), L('EM BREVE.', 'COMING SOON.')]],
  cozinhar: [L('FOGÃO A LENHA', 'WOOD STOVE'), [L('O FOGÃO É SÓ DE ENFEITE.', 'THE STOVE IS JUST FOR SHOW.'), L(`O JUVENAL VIVE DE PF: O JANTAR VEM DO BAR.`, 'JUVENAL LIVES ON THE BAR\'S PLATE: DINNER COMES FROM THERE.')]],
  vendedor: [L('BILÉ, DO FERRO-VELHO', 'BILÉ, FROM THE SCRAPYARD'), [L('ESSA PEÇA? VEIO DE AVIÃO DE DEPUTADO.', "THIS PART? CAME OFF A CONGRESSMAN'S PLANE."), L('PEÇA NOVA NA PRATELEIRA, USADA LÁ NOS FUNDOS.', 'NEW PARTS ON THE SHELVES, USED ONES OUT BACK.')]],
  atendente: [L('CIDA, SECRETÁRIA DA COOPERATIVA', 'CIDA, THE CO-OP SECRETARY'), [L('OS CONTRATOS PASSAM POR AQUI, PILOTO.', 'CONTRACTS GO THROUGH HERE, PILOT.'), L('QUEM ASSINA É O DOUTOR HAROLDO.', 'DR. HAROLDO SIGNS THEM.')]],
};

/** A letter lying in the hangar: a folded sheet with a red seal, which glints while unread. */
function drawLetter(c: Ctx, at: { x: number; y: number }, read: boolean): void {
  rect(c, at.x + 1, at.y + 1, 14, 10, 'rgb(20 12 8 / 45%)');
  rect(c, at.x, at.y, 14, 10, read ? '#d9c9a0' : '#f3e6c4');
  rect(c, at.x, at.y, 14, 1, '#fff6dc');
  for (let i = 0; i < 7; i += 1) rect(c, at.x + i, at.y + Math.floor(i / 1.6), 1, 1, '#c9b68a');
  for (let i = 0; i < 7; i += 1) rect(c, at.x + 13 - i, at.y + Math.floor(i / 1.6), 1, 1, '#c9b68a');
  rect(c, at.x + 6, at.y + 4, 3, 3, RED);
  if (!read) rect(c, at.x + 12, at.y - 2, 1, 3, '#fff6dc');
}

/** A button on a note. */
interface NoteAction {
  label: string;
  run: () => void;
}

/** Dona Dulce's instalment, the caderneta's fixed payment. */
const INSTALMENT = 500;

/** The strip's spots (public/hud/pista.png), nearest first: where the wheels stand, and the sprite's scale there. */
const STRIP_SPOTS = [
  { x: 462, y: 302, scale: 0.9 },
  { x: 405, y: 224, scale: 0.55 },
  { x: 362, y: 186, scale: 0.36 },
];

/** The aircraft's sprite: 320x180, its wheels on the floor. */
const PLANE = { x: 160, y: 150, w: 320, h: 180 };

export interface HangarDeps {
  stage(): number;
  /** What is broken, in words (ground.ts, DAMAGE_NAMES). */
  damage(): string[];
  /** The hopper, in seconds of open boom. */
  tankSeconds(): number;
  /** The day, its number and the clock. */
  /** `end`: when the day's flying ends today (16:20, later with FÔLEGO or the landing light). */
  day(): { number: number; clock: string; end: string };
  /** The hopper and the fuel, 0..1, and filling them. */
  tanks(): { calda: number; fuel: number };
  fill(): void;
  contracts(index?: number): void;
  save(): void;
  fly(): void;
  clipboard(): void;
  /** A line from the radio, and who says it. */
  radioLine(): import('./cockpit').RadioLine;
  /** The radio turned: the music off or on; returns whether it plays now. */
  toggleMusic?(): boolean;
  /** The weather (world/weather.ts): today's and tomorrow's forecast lines, and tomorrow's date. */
  forecast?(): { today: string[]; tomorrow: string[]; date: string; read?: { today: Reading; tomorrow: Reading } };
  /** The house in the village: the day ends here (`hungry`: without dinner, by choice). */
  sleep(hungry?: boolean): void;
  /** Whether he has had dinner tonight (game/meals.ts). */
  ate?(): boolean;
  /** The bar's orelhão (act 2): the lines of who has called. */
  phone?(): string[];
  /** Tonight's plate of the day: its name, its boost and what it does. */
  plate?(): { name: string; boost: string; effect: string };
  /** The money (game/economy.ts): cash, debt, the bar's tab, what the co-op owes. */
  money(): { cash: number; debt: number; tab: number; owed: number };
  /** The bench's bill, a price per damage, and paying it (the answer, in words). */
  repairs(): { name: string; price: number }[];
  repair(): string;
  /** Seu Ozias's next overhaul (the next stage), and doing it (the answer, in words). */
  overhaul(): { stage: number; name: string; price: number } | null;
  doOverhaul(): string;
  /** The story's chapter and what it asks for (game/story.ts). */
  chapter(): { n: number; title: string; goal: string };
  /** A scene entered from the village (the story's screens wait on some). */
  entered?(scene: SceneName): void;
  /** Dona Dulce's letters found so far (one a chapter), and whether each was read. */
  letters(): { n: number; read: boolean; name: string }[];
  /** Opens letter `n` on the whole screen. */
  readLetter(n: number): void;
  /** Pays Dona Dulce up to `value` (what the pocket and the debt allow); the sum paid. */
  payDebt(value: number): number;
  /** The co-op pays what it owes; the sum. */
  collect(): number;
  /** A plate on the tab, the plain one or the plate of the day; the tab after it. */
  eat(kind?: 'simples' | 'do-dia'): number;
  /** Pays the tab as far as the cash goes; what was paid. */
  payTab(): number;
  /** A click's sound. */
  click?(): void;
  /** A paper's sound: a sheet opened, a page, the stamp. */
  paper?(kind: 'open' | 'page' | 'stamp'): void;
  /** The work orders on the board, the one being flown first or not (map-mvp.ts, CONTRACTS). */
  /** The orders on the board; `rate`: the service's share of the hectare (game/season-orders.ts). */
  /** `cash`: the share paid in money (Seu Arlindo pays the rest in kind). */
  board(): { number: number; farm: string; crop: string; product: string; rate?: number; cash?: number; hectares: number; current: boolean; done: boolean }[];
  /** The statement's lines, the newest last (economy.ts, Ledger.entries). */
  statement(): { day: number; text: string; value: number }[];
  /** Who signs: the player's name. */
  signer(): string;
  /** The parts (game/parts.ts): what is bought, on order, the scrapyard's table, and whether the shop and the yard are open. */
  parts?(): { state: PartsState; day: number; shop: boolean; scrap: boolean; offers: ScrapOffer[]; checked: readonly string[] };
  /** A new part from the shelves, or a rare one ordered: the answer, in words. */
  buyPart?(id: PartId): string;
  /** An owned part on the aircraft (`on`) or to the shelf, by its index. */
  fitPart?(index: number, on: boolean): string | void;
  /** Seu Ozias opens the scrapyard's part `key` (R$ 100), or it is bought: the answer. */
  checkScrap?(key: string): string;
  buyScrap?(key: string): string;
  /** The strip beside the hangar (game/fleet.ts, parkedOf): the planes on its spots, nearest first. */
  parked?(): { id: string; name: string; covered: boolean; price: number | null; plane?: number; stage?: number; model: string }[];
  /** The side missions on the bar's board (game/missions.ts): today's offers and the one in hand, and taking one. */
  missions?(): { offers: { kind: string; title: string; lines: string[]; pay: number }[]; active: string | null };
  acceptMission?(kind: string): string;
  /** The model of the plane of the day (game/fleet.ts): its sprite in the hangar. */
  model?(): string;
  /** Flies the fleet's plane `index` today (it comes into the hangar): the answer. */
  flyPlane?(index: number): string;
  /** Buys a model off the strip, the trade counted: the answer. */
  buyPlane?(model: string): string;
}

/** A date as the notebook writes it: "03/12". */
const shortDate = (n: number): string => {
  const date = gameDate(n);
  return `${String(date.day).padStart(2, '0')}/${String(date.month).padStart(2, '0')}`;
};

/** The parts on Bilé's counter, a cell each, and what each belongs to: an overhaul's stage, or the bench's propeller. */
const COUNTER: { name: string; stage?: number; damage?: string }[] = [
  { name: L('MOTOR', 'ENGINE'), stage: 1 },
  { name: L('RÁDIO', 'RADIO'), stage: 1 },
  { name: L('CABOS', 'CABLES'), stage: 2 },
  { name: L('BARRA', 'BOOM'), stage: 3 },
  { name: L('PAINEL', 'PANEL'), stage: 3 },
  { name: L('HÉLICE', 'PROP'), damage: L('HÉLICE LASCADA', 'CHIPPED PROP') },
];

const MONTHS = pick(
  ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'],
  ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'],
);

/** `text` cut to `w` pixels, with an ellipsis-free cut (the font has none). */
function fit(text: string, w: number): string {
  let out = text;
  while (out && textWidth(out) > w) out = out.slice(0, -1);
  return out;
}

const FILL_SECONDS = 3;

export class Hangar {
  private readonly root = document.createElement('div');
  private readonly canvas: HTMLCanvasElement;
  private readonly c: Ctx;
  private readonly art: { scenes: Partial<Record<SceneName, HTMLImageElement>>; people: Record<string, HTMLImageElement>; planes: (HTMLImageElement | null)[] } = { scenes: {}, people: {}, planes: [null, null, null, null] };
  /** The people's breath: a pixel up for a moment every couple of seconds. */
  private breath = 0;
  private breathUp = false;
  private gossip = 0;
  scene: SceneName = 'hangar';
  private shownClock = '';
  private hover: HangarPlace | null = null;
  private help = false;
  /** A card over the scene (the bench's list, the radio's line), closed by a click. */
  /** A card in the middle; with actions, a click on a button does its own. */
  private note: { title: string; lines: string[]; action?: NoteAction; actions?: NoteAction[] } | null = null;
  /** The part a first click asked to buy (pressPart): the second click buys it. */
  private pending: PartId | null = null;
  private noteButtons: { x: number; y: number; w: number; h: number; run: () => void }[] = [];
  private filling = -1;
  /** A place's screen over the scene (game/place-sheets.ts), and the art loaded for it. */
  private sheet: Sheet | null = null;
  private sheetHover = -1;
  /** ?hud=codigo: everything in code, no art. */
  private readonly codeArt = new URLSearchParams(location.search).get('hud') === 'codigo';
  /** Scenes and sheets whose art failed to load: only those fall back to the drawing in code. */
  private readonly failed = new Set<string>();
  private readonly sheetAsked = new Set<SheetArt>();
  private readonly sheetArt: Partial<Record<SheetArt, { image: HTMLImageElement; box: { x0: number; y0: number; x1: number; y1: number } }>> = {};
  open = false;

  constructor(private readonly deps: HangarDeps) {
    this.root.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#0d0a08;z-index:9;';
    const { canvas, c } = scratch(HANGAR_W, HANGAR_H);
    canvas.className = 'px';
    this.canvas = canvas;
    this.c = c;
    this.root.appendChild(canvas);
    document.body.appendChild(this.root);
    // The dark around the picture is outside the paper too: a click there closes a sheet.
    this.root.addEventListener('pointerdown', (event) => {
      if (event.target === this.root) this.dismissSheet();
    });
    if (new URLSearchParams(location.search).get('hud') !== 'codigo') {
      const load = (src: string, put: (image: HTMLImageElement) => void, fail?: () => void): void => {
        const image = new Image();
        image.onload = () => {
          put(image);
          if (this.open) this.draw();
        };
        image.onerror = () => {
          fail?.();
          if (this.open) this.draw();
        };
        image.src = src;
      };
      const files: Record<SceneName, string> = { hangar: 'hangar', vila: VILLAGE_V2 ? 'vila-v2' : 'vila', pecas: 'pecas', bar: 'bar', coop: 'coop', casa: 'casa', pista: 'pista' };
      for (const name of ['vendedor', 'dono', 'atendente', 'truco']) load(`hud/gente-${name}.png`, (image) => (this.art.people[name] = image));
      // The parts' icons (game/parts.ts), for the shelves, the yard's table and the notebook.
      for (const part of PARTS) load(`hud/pecas/${part.id}.png`, (image) => (this.art.people[`peca-${part.id}`] = image));
      for (const scene of Object.keys(files) as SceneName[]) load(`hud/${files[scene]}.png`, (image) => (this.art.scenes[scene] = image), () => this.failed.add(scene));
      // The places' sheets too, ahead: one opened before its art came showed a bare card with the words.
      for (const art of SHEET_ARTS) this.loadSheet(art);
      // The Seriema with its propeller drawn straight through the hub (hangar-aviao-N-helice.png, 19/12).
      for (let stage = 0; stage < 4; stage += 1) load(`hud/hangar-aviao-${stage}-helice.png`, (image) => (this.art.planes[stage] = image));
      // The planes parked on the strip (scripts/hud-geradas.py pista), under the tarp and uncovered.
      for (const id of ['anu', 'seriema-novo', 'tuiuiu']) for (const tarp of ['', '-lona']) load(`hud/pista-${id}${tarp}.png`, (image) => (this.art.people[`pista-${id}${tarp}`] = image));
      for (let stage = 0; stage < 4; stage += 1) {
        load(`hud/pista-seriema-velho-${stage}.png`, (image) => (this.art.people[`pista-seriema-velho-${stage}`] = image));
        for (const id of ['anu', 'tuiuiu']) load(`hud/hangar-${id}-${stage}.png`, (image) => (this.art.people[`hangar-${id}-${stage}`] = image));
      }
    }
    canvas.addEventListener('pointermove', (event) => {
      const at = this.at(event);
      if (this.sheet) {
        const index = this.sheet.buttons.findIndex((b) => at.x >= b.x && at.x < b.x + b.w && at.y >= b.y && at.y < b.y + b.h);
        if (index !== this.sheetHover) {
          this.sheetHover = index;
          canvas.style.cursor = index >= 0 ? handCursor() : 'default';
          this.draw();
        }
        return;
      }
      const place = this.places().find((p) => at.x >= p.x && at.x < p.x + p.w && at.y >= p.y && at.y < p.y + p.h)?.id ?? null;
      if (place !== this.hover) {
        this.hover = place;
        canvas.style.cursor = place ? handCursor() : 'default';
        this.draw();
      }
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.deps.click?.();
      const at = this.at(event);
      if (this.sheet) {
        this.pressSheet(at);
        return;
      }
      if (this.note) {
        const hit = this.noteButtons.find((b) => at.x >= b.x && at.x < b.x + b.w && at.y >= b.y && at.y < b.y + b.h);
        this.note = null;
        hit?.run();
        this.draw();
        return;
      }
      const place = this.places().find((p) => at.x >= p.x && at.x < p.x + p.w && at.y >= p.y && at.y < p.y + p.h);
      if (place) this.use(place.id);
    });
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.open) return;
        if (event.key === 'F1') {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.help = !this.help;
          this.draw();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopImmediatePropagation();
          // A place's sheet up: Esc puts it away first; otherwise the clipboard.
          if (!this.dismissSheet()) this.deps.clipboard();
        }
      },
      true,
    );
    window.addEventListener('resize', () => this.layout());
  }

  private places(): readonly Place[] {
    if (this.scene === 'hangar') {
      // The letters lying about come first: they sit on top of the bench, the shelf, the drums.
      const letters = this.deps.letters().map(({ n, read, name }): Place => {
        const spot = LETTER_SPOTS[n]!;
        return { id: `carta-${n}` as HangarPlace, label: read ? L(`${name} (JÁ VISTO)`, `${name} (SEEN)`) : L('UM PAPEL VELHO', 'AN OLD PAPER'), x: spot.x - 4, y: spot.y - 4, w: 22, h: 18 };
      });
      return [...letters, ...HANGAR_PLACES];
    }
    if (this.scene === 'vila') return VILLAGE_V2 ? VILLAGE_V2_PLACES : VILLAGE_PLACES;
    if (this.scene === 'pista' && this.deps.parked) {
      // Each spot says what stands on it: under the tarp, only "a covered plane".
      const parked = this.deps.parked();
      return INSIDE_PLACES.pista.map((place) => {
        const one = place.id.startsWith('vaga-') ? parked[Number(place.id.slice(-1)) - 1] : undefined;
        return one ? { ...place, label: one.covered ? L('UM AVIÃO COBERTO', 'A COVERED PLANE') : one.name } : place;
      });
    }
    return INSIDE_PLACES[this.scene];
  }

  /** Opens on `scene` (where it was, unless told). */
  show(scene: SceneName = this.scene): void {
    this.scene = scene;
    this.open = true;
    this.note = null;
    this.sheet = null;
    this.filling = -1;
    this.root.style.display = 'grid';
    if (document.pointerLockElement) document.exitPointerLock();
    this.layout();
    this.draw();
  }

  /** A note over the scene now (the morning's news), closed with a click like the others. */
  notice(title: string, lines: string[]): void {
    this.note = { title, lines };
    this.draw();
  }

  hide(): void {
    this.open = false;
    this.root.style.display = 'none';
  }

  /** What a click on a place does (the tests call it too). */
  use(place: HangarPlace): void {
    const deps = this.deps;
    if (place === 'portao') {
      this.hide();
      deps.fly();
    } else if (place.startsWith('carta-')) deps.readLetter(Number(place.slice(6)));
    else if (place === 'recados' && deps.missions && (deps.missions().offers.length || deps.missions().active)) {
      // The bar's board: today's side missions first (game/missions.ts), the contracts behind them.
      const { offers, active } = deps.missions();
      const take = (kind: string): void => {
        this.note = { title: L('RECADO ACEITO', 'JOB TAKEN'), lines: [deps.acceptMission?.(kind) ?? ''] };
      };
      this.note = {
        title: L('RECADOS DO DIA', "TODAY'S NOTES"),
        lines: active ? [L('NA MÃO:', 'IN HAND:'), active] : offers.flatMap((one) => [`${one.title} · ${reais(one.pay)}`, ...one.lines]),
        actions: [
          ...(active ? [] : offers.map((one) => ({ label: L(`ACEITAR: ${one.title}`, `TAKE: ${one.title}`), run: () => take(one.kind) }))),
          { label: L('VER OS CONTRATOS', 'SEE THE CONTRACTS'), run: () => this.showSheet(this.boardSheet()) },
        ],
      };
    }
    else if (place === 'quadro' || place === 'recados') {
      this.boardPage = 0;
      this.showSheet(this.boardSheet());
    }
    else if (place === 'assinar') this.showSheet(this.contractSheet());
    else if (place === 'caderneta') this.showSheet(this.ledgerSheet());
    else if (place === 'pagamento') this.showSheet(this.receiptSheet());
    else if (place === 'fiado') this.showSheet(this.tabSheet());
    else if (place === 'jantar') this.note = this.dinnerNote();
    else if (place === 'tambores') {
      if (this.filling < 0) this.filling = 0;
    } else if (place === 'radio') {
      // A click turns the radio, and the music with it (owner, 13/12); on, it says the day's line too.
      const on = deps.toggleMusic ? deps.toggleMusic() : true;
      const said = deps.radioLine();
      this.note = on
        ? { title: said.who === 'dulce' ? L('RÁDIO LIGADO · DONA DULCE', 'RADIO ON · DONA DULCE') : L('RÁDIO LIGADO · RÁDIO AM', 'RADIO ON · AM RADIO'), lines: [...said.lines] }
        : { title: L('RÁDIO DESLIGADO', 'RADIO OFF'), lines: [L('SEM MÚSICA. UM CLIQUE NO RÁDIO LIGA DE NOVO.', 'NO MUSIC. A CLICK ON THE RADIO TURNS IT BACK ON.')] };
    } else if (place === 'calendario') this.showSheet(this.calendarSheet());
    else if ((place === 'noticias' || place === 'previsao') && deps.forecast?.().read) this.showSheet(this.forecastSheet(place === 'previsao'));
    else if ((place === 'noticias' || place === 'previsao') && deps.forecast) {
      const cast = deps.forecast();
      // The village's board has today's and tomorrow's; at home, at dusk, the sky tells tomorrow.
      this.note =
        place === 'noticias'
          ? { title: L('O TEMPO, NO JORNAL', 'THE WEATHER, IN THE PAPER'), lines: [L(`HOJE: ${cast.today[0]}`, `TODAY: ${cast.today[0]}`), cast.today[2]!, L(`AMANHÃ: ${cast.tomorrow[0]}`, `TOMORROW: ${cast.tomorrow[0]}`)] }
          : { title: L(`AMANHÃ, ${cast.date}`, `TOMORROW, ${cast.date}`), lines: cast.tomorrow };
    }
    else if (place === 'dono') {
      this.note = { title: L('O DONO DO BAR', 'THE BAR OWNER'), lines: [L('UM CAFEZINHO É POR CONTA DA CASA.', "COFFEE'S ON THE HOUSE."), L('O PRATO FEITO VAI NO CADERNO.', 'THE PLAIN PLATE GOES IN THE BOOK.')], action: { label: L('PRATO FEITO, NO FIADO', 'PLAIN PLATE, ON THE TAB'), run: () => { const tab = this.deps.eat(); this.note = { title: L('BOM APETITE', 'ENJOY'), lines: [L('ARROZ, FEIJÃO, BIFE E UM OVO.', 'RICE, BEANS, STEAK AND AN EGG.'), L(`O FIADO ESTÁ EM ${reais(tab)}.`, `THE TAB IS AT ${reais(tab)}.`)] }; } } };
    } else if (place === 'gato') this.note = { title: L('O GATO', 'THE CAT'), lines: ['ZZZ...'] };
    else if (place === 'vila' || place === 'hangar' || place === 'sair' || place === 'pecas' || place === 'bar' || place === 'cooperativa' || place === 'casa' || place === 'pista') {
      const to: Record<string, SceneName> = { vila: 'vila', sair: 'vila', hangar: 'hangar', pecas: 'pecas', bar: 'bar', cooperativa: 'coop', casa: 'casa', pista: 'pista' };
      this.scene = to[place]!;
      this.hover = null;
      this.filling = -1;
      deps.entered?.(this.scene);
    } else if (place === 'mapa') deps.contracts();
    else if ((place === 'vaga-1' || place === 'vaga-2' || place === 'vaga-3') && deps.parked) {
      const one = deps.parked()[Number(place.slice(-1)) - 1];
      if (one) {
        const said = (title: string, words: string): void => {
          this.note = { title, lines: [words] };
        };
        if (one.covered) this.note = { title: L('DEBAIXO DA LONA', 'UNDER THE TARP'), lines: [L('AINDA NÃO.', 'NOT YET.'), L('SÓ DÁ PARA VER O FEITIO DELE.', 'ONLY ITS SHAPE SHOWS.')] };
        else if (one.plane !== undefined && deps.flyPlane)
          this.note = { title: one.name, lines: [L('PARADO NA PISTA, PRONTO.', 'PARKED ON THE STRIP, READY.')], action: { label: L('VOAR HOJE', 'FLY TODAY'), run: () => said(one.name, deps.flyPlane!(one.plane!)) } };
        else if (one.price !== null && deps.buyPlane)
          this.note = { title: one.name, lines: [L(`À VENDA: ${reais(one.price)}, À VISTA.`, `FOR SALE: ${reais(one.price)}, CASH.`), one.id === 'seriema-novo' ? L('A DULCE VENDE: NO SUL ELA VAI DE TUIUIÚ COM VOCÊ.', 'DULCE SELLS IT: DOWN SOUTH SHE GOES IN THE TUIUIÚ WITH YOU.') : L('SE JÁ TIVER AVIÃO, ELE ENTRA POR 60% E FICA NA PISTA.', 'A PLANE OF YOURS GOES IN AT 60% AND STAYS ON THE STRIP.')], action: { label: L(`COMPRAR ${reais(one.price)}`, `BUY ${reais(one.price)}`), run: () => said(one.name, deps.buyPlane!(one.model)) } };
        else if (one.id === 'seriema-novo') this.note = { title: one.name, lines: [L('É DA DULCE. DE MANHÃ ELA SOBE COM ELE.', "IT'S DULCE'S. IN THE MORNING SHE TAKES IT UP.")] };
        else this.note = { title: one.name, lines: [L('PARADO NA PISTA.', 'PARKED ON THE STRIP.')] };
      }
    }
    else if (place === 'catalogo' && deps.parts) this.showSheet(this.catalogSheet());
    else if (place === 'sucata' && deps.parts) this.showSheet(this.scrapSheet());
    else if (place === 'encomendas' && deps.parts) this.showSheet(this.ordersSheet());
    else if (place === 'telefone' && deps.phone) this.note = { title: L('TELEFONE', 'PHONE'), lines: deps.phone() };
    else if (SOON[place]) {
      const [title, lines] = SOON[place]!;
      this.note = { title, lines };
    } else if (place === 'album') deps.clipboard();
    else if (place === 'truco') {
      const told = GOSSIP.filter((one) => deps.day().number >= one.from);
      const [a, b] = told[this.gossip % told.length]!.lines;
      this.gossip += 1;
      this.note = { title: L('NA MESA DE TRUCO', 'AT THE TRUCO TABLE'), lines: [a, b] };
    } else if (place === 'dormir') {
      // Without dinner, it asks first (owner, 18/12: "aviso e um castigo leve"); it never blocks the night.
      if (deps.ate && !deps.ate()) {
        this.note = {
          title: L('VAI DORMIR COM FOME?', 'GOING TO BED HUNGRY?'),
          lines: [L('SEM JANTA, ACORDA MEIA HORA MAIS TARDE.', 'NO DINNER, YOU WAKE HALF AN HOUR LATE.')],
          actions: [
            { label: L('JANTAR', 'HAVE DINNER'), run: () => { this.note = this.dinnerNote(); } },
            { label: L('DORMIR ASSIM MESMO', 'SLEEP ANYWAY'), run: () => { this.note = null; this.hide(); deps.sleep(true); } },
          ],
        };
      } else {
        this.hide();
        deps.sleep();
        return;
      }
    } else if (place === 'igreja') this.note = { title: L('PRAÇA DA IGREJA', 'CHURCH SQUARE'), lines: [L('O SINO BATE A CADA HORA.', 'THE BELL RINGS EVERY HOUR.')] };
    else if (place === 'bancada') this.showSheet(this.benchSheet());
    else if (place === 'comprar') this.showSheet(this.counterSheet());
    this.draw();
  }

  // ---------------------------------------------------------------------------
  // The places' screens (game/place-sheets.ts)

  /** Shows a sheet over the scene, with a paper's sound; its art loads the first time. */
  private showSheet(sheet: Sheet, sound: 'open' | 'page' | null = 'open'): void {
    const first = this.sheet?.art !== sheet.art;
    this.sheet = sheet;
    this.note = null;
    this.sheetHover = -1;
    if (sound) this.deps.paper?.(first ? sound : 'page');
    this.loadSheet(sheet.art);
  }

  /** A sheet's art, loaded once; where it is opaque is where a click stays on the sheet. */
  private loadSheet(art: SheetArt): void {
    if (this.sheetArt[art] || this.sheetAsked.has(art)) return;
    this.sheetAsked.add(art);
    const image = new Image();
    image.onerror = () => {
      this.failed.add(art);
      if (this.open) this.draw();
    };
    image.onload = () => {
      // Where the art is opaque: a click outside it closes the sheet.
      const { canvas, c } = scratch(image.width, image.height);
      c.drawImage(image, 0, 0);
      const data = c.getImageData(0, 0, image.width, image.height).data;
      let x0 = image.width;
      let y0 = image.height;
      let x1 = 0;
      let y1 = 0;
      for (let y = 0; y < image.height; y += 1) {
        for (let x = 0; x < image.width; x += 1) {
          if (data[(y * image.width + x) * 4 + 3]! < 128) continue;
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
      }
      void canvas;
      this.sheetArt[art] = { image, box: { x0, y0, x1, y1 } };
      if (this.open) this.draw();
    };
    image.src = `hud/lugares/${art}.png`;
  }

  /** Which sheet is up (the tests ask). */
  get sheetName(): SheetArt | null {
    return this.sheet?.art ?? null;
  }

  /** Presses a sheet's button by its label (the tests). */
  pressSheetButton(label: string): boolean {
    const button = this.sheet?.buttons.find((b) => b.label === label || (b.plain && label === ''));
    if (!button) return false;
    button.run();
    this.draw();
    return true;
  }

  private pressSheet(at: { x: number; y: number }): void {
    const sheet = this.sheet!;
    const button = sheet.buttons.find((b) => at.x >= b.x && at.x < b.x + b.w && at.y >= b.y && at.y < b.y + b.h);
    if (button) {
      if (!sheet.stamp || sheet.stamp.done) button.run();
      this.draw();
      return;
    }
    const box = this.sheetArt[sheet.art]?.box;
    const inside = box && at.x >= box.x0 && at.x <= box.x1 && at.y >= box.y0 && at.y <= box.y1;
    if (!inside) this.dismissSheet();
  }

  /** The sheet up put away (a click outside the paper, Esc). True when there was one. */
  dismissSheet(): boolean {
    const sheet = this.sheet;
    if (!sheet) return false;
    this.closeSheet();
    sheet.closes?.();
    this.draw();
    return true;
  }

  /** The board's sheet of three shown (boardSheet); back to the first each time the board is opened. */
  private boardPage = 0;

  private closeSheet(): void {
    this.sheet = null;
    this.canvas.style.cursor = 'default';
  }

  /** The board: the work orders on its papers, the one being flown first; a paper opens it on the clipboard. */
  private boardSheet(): Sheet {
    const items = this.deps.board();
    const first = Math.max(0, items.findIndex((item) => item.current));
    // Three papers fit: more orders turn over three at a time on the note (QA 0.5, M1: Seu Takeda's was hidden).
    const pages = Math.max(1, Math.ceil(items.length / 3));
    const page = this.boardPage % pages;
    const shown = [...items.slice(first), ...items.slice(0, first)].slice(page * 3, page * 3 + 3);
    const { papers, note } = AREAS['quadro-contratos'];
    const texts: SheetText[] = [];
    const buttons: SheetButton[] = [];
    shown.forEach((item, index) => {
      const box = papers[index]!;
      texts.push({ ...box, lines: [L(`O.S. ${String(item.number).padStart(2, '0')}`, `W.O. ${String(item.number).padStart(2, '0')}`)], colour: RED });
      texts.push({
        x: box.x,
        y: box.y + 16,
        w: box.w,
        lines: [item.farm, `${item.crop} · ${item.product}`, `${item.hectares.toFixed(1).replace('.', ',')} HA`, L(`ATÉ ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1) * (item.cash ?? 1)))}`, `UP TO ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1) * (item.cash ?? 1)))}`), (item.cash ?? 1) < 1 ? L('E O RESTO EM ESPÉCIE', 'AND THE REST IN KIND') : '', item.current ? L('EM ANDAMENTO', 'IN PROGRESS') : item.done ? L('CONCLUÍDO', 'DONE') : L('NA FILA', 'QUEUED')],
      });
      buttons.push({ ...box, label: item.farm, plain: true, run: () => { this.closeSheet(); this.deps.contracts(item.number - 1); } });
    });
    if (pages > 1) {
      texts.push({ ...note, lines: [L(`${items.length} ORDENS NA COOP.`, `${items.length} CO-OP ORDERS.`), L(`FOLHA ${page + 1} DE ${pages}.`, `SHEET ${page + 1} OF ${pages}.`), L('AQUI: AS OUTRAS.', 'HERE: THE OTHERS.')], step: 11 });
      buttons.push({ ...note, label: L('AS OUTRAS', 'THE OTHERS'), plain: true, run: () => { this.boardPage = page + 1; this.showSheet(this.boardSheet()); } });
    } else texts.push({ ...note, lines: [L(`${items.length} ORDENS NA COOP.`, `${items.length} CO-OP ORDERS.`), L('UM PAPEL ABRE', 'A PAPER OPENS'), L('NA PRANCHETA.', 'ON THE CLIPBOARD.')], step: 11 });
    return { art: 'quadro-contratos', texts, buttons };
  }

  /** Seu Ozias's bench: the bill on the clipboard, a tag a price, CONSERTAR (or REFORMAR) on the plaque. */
  private benchSheet(said?: string): Sheet {
    const deps = this.deps;
    const bill = deps.repairs();
    const total = bill.reduce((sum, item) => sum + item.price, 0);
    const cash = deps.money().cash;
    const overhaul = deps.overhaul();
    const { clipboard, tags, note, plaque } = AREAS['bancada-consertos'];
    const texts: SheetText[] = [
      { ...clipboard, lines: [L('CONSERTOS · SEU OZIAS', 'REPAIRS · SEU OZIAS')], colour: RED },
      {
        x: clipboard.x,
        y: clipboard.y + 16,
        w: clipboard.w,
        lines: [
          L(`ESTÁGIO ${deps.stage()} DE 3 · TANQUE ${deps.tankSeconds()} S`, `STAGE ${deps.stage()} OF 3 · TANK ${deps.tankSeconds()} S`),
          '',
          ...(bill.length ? [L(`${bill.length} AVARIA${bill.length > 1 ? 'S' : ''}: ${reais(total)}`, `${bill.length} DAMAGE${bill.length > 1 ? 'S' : ''}: ${reais(total)}`), total > cash ? L('NÃO DÁ: A DONA DULCE ADIANTA A DIFERENÇA.', 'SHORT: DONA DULCE ADVANCES THE REST.') : L('DÁ PARA PAGAR.', 'YOU CAN PAY IT.')] : [L('NENHUMA AVARIA ANOTADA.', 'NO DAMAGE NOTED.')]),
          '',
          ...(overhaul ? [L('REFORMA:', 'OVERHAUL:'), overhaul.name, L(`${reais(overhaul.price)}, À VISTA.`, `${reais(overhaul.price)}, CASH.`), L(`VAI PARA O ESTÁGIO ${overhaul.stage}.`, `GOES TO STAGE ${overhaul.stage}.`), L('AS PEÇAS SÃO DO BILÉ.', "THE PARTS ARE BILÉ'S.")] : [L('O SERIEMA ESTÁ ZERO.', 'THE SERIEMA IS LIKE NEW.')]),
          ...(said ? ['', said] : []),
        ],
      },
      { ...note, lines: [L('NO BOLSO', 'IN POCKET'), reais(cash)], align: 'center', step: 12 },
    ];
    bill.slice(0, tags.length).forEach((item, index) => {
      const tag = tags[index]!;
      texts.push({ x: tag.x + 14, y: tag.y + 3, w: tag.w - 16, lines: [item.name, reais(item.price)], step: 11 });
    });
    const buttons: SheetButton[] = [];
    if (bill.length)
      buttons.push({ ...plaque, label: L(`CONSERTAR ${reais(total)}`, `REPAIR ${reais(total)}`), run: () => this.showSheet(this.benchSheet(deps.repair()), 'page') });
    else if (overhaul)
      buttons.push({ ...plaque, label: L(`REFORMAR ${reais(overhaul.price)}`, `OVERHAUL ${reais(overhaul.price)}`), run: () => this.showSheet(this.benchSheet(deps.doOverhaul()), 'page') });
    return { art: 'bancada-consertos', texts, buttons };
  }

  /** The account book: the money on the left page, the statement on the right, SALVAR and PAGAR on the tapes. */
  private ledgerSheet(said?: string): Sheet {
    const deps = this.deps;
    const money = deps.money();
    const { left, right, tapes } = AREAS['caderneta-contas'];
    const step = 15;
    const lines = deps.statement().slice(-14);
    const texts: SheetText[] = [
      { ...left, lines: [L('CADERNETA DE CONTAS', 'ACCOUNT BOOK')], colour: RED, step },
      {
        x: left.x,
        y: left.y + step,
        w: left.w,
        step,
        lines: [
          L(`NO BOLSO: ${reais(money.cash)}`, `IN POCKET: ${reais(money.cash)}`),
          L(`DEVE À DONA DULCE: ${reais(money.debt)}`, `OWED TO DONA DULCE: ${reais(money.debt)}`),
          L(`FIADO NO BAR: ${reais(money.tab)}`, `BAR TAB: ${reais(money.tab)}`),
          money.owed > 0 ? L(`A COOPERATIVA DEVE: ${reais(money.owed)}`, `THE CO-OP OWES: ${reais(money.owed)}`) : L('A COOPERATIVA NÃO DEVE.', 'THE CO-OP OWES NOTHING.'),
          '',
          L(`A PARCELA É ${reais(INSTALMENT)}.`, `THE INSTALLMENT IS ${reais(INSTALMENT)}.`),
          ...(said ? [said] : []),
        ],
      },
      { ...right, lines: [L('EXTRATO', 'STATEMENT')], colour: RED, step },
      { x: right.x, y: right.y + step, w: right.w - 50, step, lines: lines.map((entry) => fit(`${entry.day} ${entry.text}`, right.w - 52)) },
      { x: right.x, y: right.y + step, w: right.w, step, align: 'right', lines: lines.map((entry) => `${entry.value < 0 ? '-' : '+'}${Math.abs(Math.round(entry.value))}`) },
    ];
    const pay = money.debt > 0 && money.cash > 0 ? Math.min(money.cash >= INSTALMENT ? INSTALMENT : money.cash, money.debt) : 0;
    const paid = (value: number): void => {
      const got = deps.payDebt(value);
      const after = deps.money();
      this.showSheet(this.ledgerSheet(after.debt > 0 ? L(`PAGOU ${reais(got)}. FALTA ${reais(after.debt)}.`, `PAID ${reais(got)}. ${reais(after.debt)} TO GO.`) : L('A DÍVIDA ESTÁ QUITADA!', 'THE DEBT IS PAID OFF!')), 'page');
    };
    const buttons: SheetButton[] = [{ ...tapes[0], label: L('SALVAR', 'SAVE'), run: () => { this.closeSheet(); deps.save(); } }];
    if (pay > 0) buttons.push({ ...tapes[1], label: L(`PAGAR ${reais(pay)}`, `PAY ${reais(pay)}`), run: () => paid(pay) });
    const all = Math.min(money.cash, money.debt);
    if (all > pay) buttons.push({ x: left.x, y: left.y + step * 9, w: left.w, h: 13, label: L(`PAGAR TUDO: ${reais(all)}`, `PAY IT ALL: ${reais(all)}`), run: () => paid(all) });
    return { art: 'caderneta-contas', texts, buttons };
  }

  /** Bilé's counter: the six parts, those of the next overhaul marked, REFORMAR on the plaque. */
  private counterSheet(said?: string): Sheet {
    const deps = this.deps;
    const stage = deps.stage();
    const next = deps.overhaul();
    const cash = deps.money().cash;
    const bill = deps.repairs();
    const { cells, paper, plaque } = AREAS['balcao-pecas'];
    const status = (part: (typeof COUNTER)[number]): string => {
      if (part.damage) {
        const repair = bill.find((item) => item.name === part.damage);
        return repair ? L(`CONSERTO ${reais(repair.price)}`, `REPAIR ${reais(repair.price)}`) : L('INTEIRA', 'INTACT');
      }
      if (part.stage! <= stage) return L('TROCADO', 'REPLACED');
      return part.stage === next?.stage ? L('NESTA REFORMA', 'THIS OVERHAUL') : L(`REFORMA ${part.stage}`, `OVERHAUL ${part.stage}`);
    };
    const marked = COUNTER.map((part) => part.stage !== undefined && part.stage === next?.stage);
    const texts: SheetText[] = COUNTER.map((part, index) => {
      const cell = cells[index]!;
      return { x: cell.x + 8, y: cell.y + cell.h - 26, w: cell.w - 16, lines: [part.name, status(part)], card: true, step: 11, colour: marked[index] ? RED : INK };
    });
    texts.push({ ...paper, lines: [L('BALCÃO DO BILÉ', "BILÉ'S COUNTER")], colour: RED });
    texts.push({
      x: paper.x,
      y: paper.y + 16,
      w: paper.w,
      lines: [
        ...(next ? [L(`REFORMA ${next.stage}:`, `OVERHAUL ${next.stage}:`), next.name, L(`${reais(next.price)}, À VISTA.`, `${reais(next.price)}, CASH.`), L('AS PEÇAS MARCADAS.', 'THE PARTS MARKED.'), '', L(`NO BOLSO ${reais(cash)}`, `IN POCKET ${reais(cash)}`), cash < next.price ? L('FALTA DINHEIRO.', 'NOT ENOUGH MONEY.') : L('O OZIAS MONTA.', 'OZIAS PUTS THEM IN.')] : [L('O SERIEMA ESTÁ ZERO.', 'THE SERIEMA IS LIKE NEW.'), L('NÃO FALTA PEÇA.', 'NO PART MISSING.')]),
        ...(bill.length ? ['', L('AVARIAS: NA BANCADA DO OZIAS.', "DAMAGE: AT OZIAS'S BENCH.")] : []),
        ...(said ? ['', said] : []),
      ],
    });
    const buttons: SheetButton[] = next ? [{ ...plaque, label: L(`REFORMAR ${reais(next.price)}`, `OVERHAUL ${reais(next.price)}`), run: () => this.showSheet(this.counterSheet(deps.doOverhaul()), 'page') }] : [];
    const marks = (c: Ctx): void => {
      cells.forEach((cell, index) => {
        if (!marked[index]) return;
        rect(c, cell.x, cell.y, cell.w, 2, YELLOW);
        rect(c, cell.x, cell.y + cell.h - 2, cell.w, 2, YELLOW);
        rect(c, cell.x, cell.y, 2, cell.h, YELLOW);
        rect(c, cell.x + cell.w - 2, cell.y, 2, cell.h, YELLOW);
      });
    };
    return { art: 'balcao-pecas', texts, buttons, marks };
  }

  /** A part's icon (public/hud/pecas/<id>.png), or a plain tag while it loads. */
  private drawPart(c: Ctx, id: PartId, x: number, y: number): void {
    const icon = this.art.people[`peca-${id}`];
    if (icon) c.drawImage(icon, x, y);
    else card(c, x + 4, y + 4, 32, 32);
  }

  /**
   * The index of the part `id` the shelves and the notebook work on: a new one (on the aircraft first), else a
   * used one on the shelf. A used one on the aircraft is not it: the click buys the new one then (QA 0.3.0).
   */
  private ownedOf(state: PartsState, id: PartId): number {
    const owned = state.owned;
    const on = owned.findIndex((one) => one.id === id && !one.used && one.fitted);
    if (on >= 0) return on;
    const fresh = owned.findIndex((one) => one.id === id && !one.used);
    return fresh >= 0 ? fresh : owned.findIndex((one) => one.id === id && !one.fitted);
  }

  /** The status of a part not in hand (ownedOf -1): a used one on the aircraft, and the new one's price. */
  private priceLine(state: PartsState, id: PartId, price: string): string {
    return state.owned.some((one) => one.id === id && one.fitted) ? L(`USADA NO AVIÃO · NOVA ${price}`, `USED ON THE PLANE · NEW ${price}`) : price;
  }

  /** An owned part's line: on the aircraft (take it off) or on the shelf (put it on). */
  private ownedLine(state: PartsState, index: number): string {
    const one = state.owned[index]!;
    const used = one.used ? L(' · USADA', ' · USED') : '';
    return one.fitted ? L(`NO AVIÃO (TIRAR)${used}`, `ON THE PLANE (REMOVE)${used}`) : L(`GUARDADA (MONTAR)${used}`, `ON THE SHELF (FIT)${used}`);
  }

  /** Clicked on a part: owned, it goes on or off; else bought (or ordered). The sheet again, with the answer. */
  private pressPart(id: PartId, again: (said?: string) => Sheet): void {
    const deps = this.deps;
    const view = deps.parts!();
    const index = this.ownedOf(view.state, id);
    let said: string;
    if (index >= 0) {
      const on = !view.state.owned[index]!.fitted;
      const refused = deps.fitPart?.(index, on);
      said = refused ? refused : on ? L(`O OZIAS MONTOU: ${partOf(id).name}.`, `OZIAS FITTED IT: ${partOf(id).name}.`) : L(`${partOf(id).name}: NA PRATELEIRA DO HANGAR.`, `${partOf(id).name}: ON THE HANGAR'S SHELF.`);
    } else if (this.pending !== id && deps.money().cash >= partOf(id).price) {
      // A purchase asks twice: one stray click spent half the pocket (QA 0.3.0).
      this.pending = id;
      said = L(`${reais(partOf(id).price)}? CLIQUE DE NOVO PARA COMPRAR.`, `${reais(partOf(id).price)}? CLICK AGAIN TO BUY.`);
    } else {
      this.pending = null;
      said = deps.buyPart?.(id) ?? '';
    }
    if (index >= 0) this.pending = null;
    this.showSheet(again(said), 'page');
  }

  /** Bilé's shelves (the catalogue): the six new parts, what each gains and loses, and what is on the aircraft. */
  private catalogSheet(said?: string): Sheet {
    if (said === undefined) this.pending = null;
    const deps = this.deps;
    const view = deps.parts!();
    const { cells, beam } = AREAS.catalogo;
    const cash = deps.money().cash;
    const texts: SheetText[] = [
      { ...beam, lines: [said ?? (view.shop ? L(`PRATELEIRA DO BILÉ · NO BOLSO ${reais(cash)}`, `BILÉ'S SHELVES · IN POCKET ${reais(cash)}`) : L('O BILÉ: AS PEÇAS NOVAS SÓ NA PRÓXIMA SAFRA.', 'BILÉ: NEW PARTS ONLY NEXT SEASON.'))], card: true, align: 'center', colour: said ? RED : INK },
    ];
    const buttons: SheetButton[] = [];
    CATALOG.forEach((part, n) => {
      const cell = cells[n]!;
      const index = this.ownedOf(view.state, part.id);
      const status = index >= 0 ? this.ownedLine(view.state, index) : this.priceLine(view.state, part.id, reais(part.price));
      texts.push({ x: cell.x + 50, y: cell.y + 10, w: cell.w - 58, step: 11, card: true, lines: [part.name, `+ ${part.gain}`, `- ${part.loss}`, status], colour: index >= 0 && view.state.owned[index]!.fitted ? RED : INK });
      if (view.shop) buttons.push({ ...cell, label: part.name, plain: true, run: () => this.pressPart(part.id, (s) => this.catalogSheet(s)) });
    });
    const marks = (c: Ctx): void => CATALOG.forEach((part, n) => this.drawPart(c, part.id, cells[n]!.x + 2, cells[n]!.y + Math.round((cells[n]!.h - 40) / 2)));
    return { art: 'catalogo', texts, buttons, marks };
  }

  /** The orders' notebook: the rare parts from São Paulo, on the bus, paid at once. */
  private ordersSheet(said?: string): Sheet {
    if (said === undefined) this.pending = null;
    const deps = this.deps;
    const view = deps.parts!();
    const { head, rows, foot } = AREAS.encomendas;
    const texts: SheetText[] = [
      { ...head, lines: [L('ENCOMENDAS DE SÃO PAULO', 'ORDERS FROM SÃO PAULO'), L('PELO ÔNIBUS. PAGA NA HORA.', 'BY BUS. PAID UP FRONT.')], colour: RED, step: 11 },
    ];
    const buttons: SheetButton[] = [];
    RARE.forEach((part, n) => {
      const row = rows[n]!;
      const index = this.ownedOf(view.state, part.id);
      const coming = view.state.orders.find((one) => one.id === part.id);
      const status = index >= 0 ? this.ownedLine(view.state, index) : coming ? L(`A CAMINHO: CHEGA DIA ${shortDate(coming.arrives)}`, `ON ITS WAY: COMES ON ${shortDate(coming.arrives)}`) : this.priceLine(view.state, part.id, L(`${reais(part.price)} · CHEGA DIA ${shortDate(deps.day().number + (part.lead ?? 0))}`, `${reais(part.price)} · COMES ON ${shortDate(deps.day().number + (part.lead ?? 0))}`));
      texts.push({ x: row.x + 50, y: row.y + 8, w: row.w - 56, step: 11, lines: [part.name, `+ ${part.gain}`, status], colour: index >= 0 && view.state.owned[index]!.fitted ? RED : INK });
      if (view.shop && !coming) buttons.push({ ...row, label: part.name, plain: true, run: () => this.pressPart(part.id, (s) => this.ordersSheet(s)) });
    });
    texts.push({ ...foot, step: 11, lines: said ? [said] : view.shop ? [L(`NO BOLSO ${reais(deps.money().cash)}`, `IN POCKET ${reais(deps.money().cash)}`), L('O AVIÃO NOVO TAMBÉM VEM POR AQUI. UM DIA.', 'THE NEW PLANE COMES THIS WAY TOO. SOME DAY.')] : [L('O BILÉ SÓ ENCOMENDA NA PRÓXIMA SAFRA.', 'BILÉ ONLY ORDERS NEXT SEASON.')], colour: said ? RED : INK });
    const marks = (c: Ctx): void => RARE.forEach((part, n) => this.drawPart(c, part.id, rows[n]!.x + 4, rows[n]!.y + 6));
    return { art: 'encomendas', texts, buttons, marks };
  }

  /** The scrapyard out the back: three used parts on the table, Seu Ozias to open one, after screen 10 only. */
  private scrapSheet(said?: string, pick?: string): Sheet {
    const deps = this.deps;
    const view = deps.parts!();
    const { sky, buttons: tapes, spots, back } = AREAS.sucata;
    const offer = view.offers.find((one) => one.key === pick);
    const checked = offer ? view.checked.includes(offer.key) : false;
    const lines = !view.scrap
      ? [L('O OZIAS: PEÇA DO BILÉ, NÃO.', 'OZIAS: NOT BILÉ\'S JUNK.'), L('ELE NÃO QUER SUCATA NO SERIEMA.', "HE WANTS NO SCRAP ON THE SERIEMA.")]
      : offer
        ? [`${partOf(offer.id).name} · ${reais(offer.price)}`, `+ ${partOf(offer.id).gain}`, checked ? L(`O OZIAS ABRIU: ${DEFECT_NAMES[offer.defect]}.`, `OZIAS OPENED IT: ${DEFECT_NAMES[offer.defect]}.`) : L(`TEM UM DEFEITO. O OZIAS OLHA POR ${reais(CHECK_PRICE)}.`, `IT HAS A DEFECT. OZIAS LOOKS FOR ${reais(CHECK_PRICE)}.`)]
        : view.offers.length
          ? [L('O OZIAS: TRAZ QUE EU OLHO.', 'OZIAS: BRING IT, I\'LL LOOK.'), L('USADAS A 40%. CADA UMA COM UM DEFEITO ESCONDIDO.', 'USED, AT 40%. EACH WITH A HIDDEN DEFECT.'), L('CLIQUE NUMA PEÇA DA MESA.', 'CLICK A PART ON THE TABLE.')]
          : [L('A MESA ESTÁ VAZIA.', 'THE TABLE IS EMPTY.'), L('O BILÉ JUNTA MAIS NA SEMANA QUE VEM.', 'BILÉ GATHERS MORE NEXT WEEK.')];
    const texts: SheetText[] = [{ ...sky, step: 11, card: true, lines: [L(`SUCATA DO BILÉ · NO BOLSO ${reais(deps.money().cash)}`, `BILÉ'S SCRAP · IN POCKET ${reais(deps.money().cash)}`), ...lines, ...(said ? [said] : [])] }];
    const buttons: SheetButton[] = [{ ...back, label: L('VOLTAR', 'BACK'), run: () => this.dismissSheet() }];
    if (view.scrap) {
      view.offers.forEach((one, n) => buttons.push({ ...spots[n]!, label: partOf(one.id).name, plain: true, run: () => this.showSheet(this.scrapSheet(undefined, one.key), 'page') }));
      if (offer) {
        buttons.push({ ...tapes[0]!, label: L(`COMPRAR ${reais(offer.price)}`, `BUY ${reais(offer.price)}`), run: () => this.showSheet(this.scrapSheet(deps.buyScrap?.(offer.key)), 'page') });
        if (!checked) buttons.push({ ...tapes[1]!, label: L(`OZIAS OLHA: ${reais(CHECK_PRICE)}`, `OZIAS LOOKS: ${reais(CHECK_PRICE)}`), run: () => this.showSheet(this.scrapSheet(deps.checkScrap?.(offer.key), offer.key), 'page') });
      }
    }
    const marks = (c: Ctx): void => {
      // The buttons on cards: they read over the sky and the roof.
      for (const button of buttons) if (!button.plain) card(c, button.x, button.y - 1, button.w, button.h + 3);
      if (!view.scrap) return;
      view.offers.forEach((one, n) => {
        const spot = spots[n]!;
        this.drawPart(c, one.id, spot.x + 10, spot.y + 4);
        if (one.key === pick) rect(c, spot.x + 10, spot.y + spot.h - 4, 40, 2, YELLOW);
      });
    };
    return { art: 'sucata', texts, buttons, marks };
  }

  /** The co-op's contract for the order being flown: ASSINAR signs, the stamp falls, the clipboard opens on it. */
  private contractSheet(): Sheet {
    const deps = this.deps;
    const item = deps.board().find((order) => order.current) ?? deps.board()[0]!;
    const { head, body, sign, seal } = AREAS['contrato-coop'];
    const texts: SheetText[] = [
      { ...head, lines: [L('COOPERATIVA', 'CO-OP'), L('SANTA BRASA', 'SANTA BRASA')], align: 'center', colour: RED, step: 11 },
      { ...body, lines: [L('CONTRATO DE APLICAÇÃO AÉREA', 'AERIAL APPLICATION CONTRACT')], colour: RED },
      {
        x: body.x,
        y: body.y + 18,
        w: body.w,
        lines: [
          L(`O.S. ${String(item.number).padStart(2, '0')} · ${item.farm}`, `W.O. ${String(item.number).padStart(2, '0')} · ${item.farm}`),
          `${item.crop} · ${item.product}`,
          L(`ÁREA: ${item.hectares.toFixed(1).replace('.', ',')} HA`, `AREA: ${item.hectares.toFixed(1)} HA`),
          L(`PAGA ${reais(Math.round(ECONOMY.hectare * (item.rate ?? 1)))} O HECTARE,`, `PAYS ${reais(Math.round(ECONOMY.hectare * (item.rate ?? 1)))} A HECTARE,`),
          (item.cash ?? 1) < 1
            ? L(`ATÉ ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1) * item.cash!))} E O RESTO EM ESPÉCIE.`, `UP TO ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1) * item.cash!))}, THE REST IN KIND.`)
            : L(`ATÉ ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1)))} COM 90% COBERTOS.`, `UP TO ${reais(Math.round(item.hectares * ECONOMY.hectare * (item.rate ?? 1)))} WITH 90% COVERED.`),
          L(`BARRA A ${bandText()} M DA LAVOURA.`, `BOOM ${bandText()} M OVER THE CROP.`),
          L('NADA NA ÁREA SENSÍVEL.', 'NOTHING ON THE SENSITIVE AREA.'),
          L(`ATÉ AS 16:20 DE ${calendarDate(deps.day().number)}.`, `BY 16:20 ON ${calendarDate(deps.day().number)}.`),
        ],
      },
    ];
    const sheet: Sheet = { art: 'contrato-coop', texts, buttons: [] };
    sheet.buttons.push({
      ...sign,
      label: L('ASSINAR', 'SIGN'),
      run: () => {
        sheet.buttons = [];
        texts.push({ x: sign.x, y: sign.y + 4, w: sign.w, lines: [deps.signer()], colour: '#2a3a6a' });
        sheet.stamp = { x: seal.x, y: seal.y, r: seal.r, word: L('ASSINADO', 'SIGNED'), t: 0, then: () => { this.closeSheet(); deps.contracts(); } };
        deps.paper?.('stamp');
      },
    });
    return sheet;
  }

  /** The co-op's receipt: what the delivered fields pay, RECEBER on the envelope. */
  private receiptSheet(said?: string): Sheet {
    const deps = this.deps;
    const owed = deps.money().owed;
    const { paper, envelope } = AREAS.recibo;
    const texts: SheetText[] = [
      { ...paper, lines: [L('RECIBO', 'RECEIPT')], colour: RED, align: 'center' },
      {
        x: paper.x,
        y: paper.y + 18,
        w: paper.w,
        lines: [
          L('COOPERATIVA SANTA BRASA', 'SANTA BRASA CO-OP'),
          calendarDate(deps.day().number),
          '',
          ...(owed > 0 ? [L('TALHÕES ENTREGUES:', 'FIELDS DELIVERED:'), reais(owed), '', L('RECEBI A QUANTIA ACIMA.', 'RECEIVED THE SUM ABOVE.'), '', deps.signer()] : said ? [] : [L('NADA A RECEBER AINDA.', 'NOTHING TO COLLECT YET.'), L('TERMINE UM TALHÃO (90%)', 'FINISH A FIELD (90%)'), L('E VOLTE.', 'AND COME BACK.')]),
          ...(said ? [said] : []),
        ],
      },
    ];
    const buttons: SheetButton[] = owed > 0
      ? [{ ...envelope, label: L(`RECEBER ${reais(owed)}`, `COLLECT ${reais(owed)}`), run: () => { const got = deps.collect(); this.showSheet(this.receiptSheet(L(`RECEBIDO: ${reais(got)}. NO BOLSO: ${reais(deps.money().cash)}.`, `COLLECTED: ${reais(got)}. IN POCKET: ${reais(deps.money().cash)}.`)), 'page'); } }]
      : [];
    return { art: 'recibo', texts, buttons };
  }

  /** The day's receipt (the day's end): its lines on the paper, GUARDAR on the envelope. */
  dayReceipt(day: number, lines: readonly string[], then?: () => void): void {
    const { paper, envelope } = AREAS.recibo;
    const put = (): void => {
      this.closeSheet();
      then?.();
    };
    this.showSheet({
      art: 'recibo',
      texts: [
        { ...paper, lines: [L(`O DIA ${day}`, `DAY ${day}`)], colour: RED, align: 'center' },
        { x: paper.x, y: paper.y + 18, w: paper.w, lines: [calendarDate(day), '', ...lines] },
      ],
      buttons: [{ ...envelope, label: L('GUARDAR', 'SAVE'), run: put }],
      closes: put,
    });
    this.draw();
  }

  /** The bar's tab book: what is owed, PAGAR (or a plate) on the tape. */
  private tabSheet(said?: string): Sheet {
    const deps = this.deps;
    const money = deps.money();
    const { pad, tape, second } = AREAS.fiado;
    const step = 16;
    const plates = deps.statement().filter((entry) => /PRATO|FIADO|PLATE|TAB|CREDIT/.test(entry.text)).slice(-5);
    const texts: SheetText[] = [
      { ...pad, lines: [L('FIADO DO BAR', 'BAR TAB')], colour: RED, step },
      {
        x: pad.x,
        y: pad.y + step,
        w: pad.w,
        step,
        lines: [
          L(`DEVE: ${reais(money.tab)}`, `OWED: ${reais(money.tab)}`),
          L(`NO BOLSO: ${reais(money.cash)}`, `IN POCKET: ${reais(money.cash)}`),
          L(`PRATO FEITO: ${reais(ECONOMY.dinner)}`, `PLAIN PLATE: ${reais(ECONOMY.dinner)}`),
          '',
          ...plates.map((entry) => fit(L(`DIA ${entry.day}: ${entry.text}`, `DAY ${entry.day}: ${entry.text}`), pad.w)),
          ...(said ? ['', said] : []),
        ],
      },
    ];
    const eat = (): void => {
      const tab = deps.eat();
      this.showSheet(this.tabSheet(L(`BOM APETITE! FIADO EM ${reais(tab)}.`, `ENJOY! TAB AT ${reais(tab)}.`)), 'page');
    };
    const buttons: SheetButton[] = [];
    if (money.tab > 0 && money.cash > 0) {
      buttons.push({ ...tape, label: L(`PAGAR ${reais(Math.min(money.tab, money.cash))}`, `PAY ${reais(Math.min(money.tab, money.cash))}`), run: () => { const got = deps.payTab(); this.showSheet(this.tabSheet(L(`PAGOU ${reais(got)}.`, `PAID ${reais(got)}.`)), 'page'); } });
      buttons.push({ ...second, label: L('PRATO FEITO, NO FIADO', 'PLAIN PLATE, ON THE TAB'), run: eat });
    } else buttons.push({ ...tape, label: L('PRATO FEITO', 'PLAIN PLATE'), run: eat });
    return { art: 'fiado', texts, buttons };
  }

  /** The calendar: the month, the days gone crossed out, today ringed; the chapter on a note beside it. */
  /**
   * The forecast board (art: public/hud/lugares/previsao.png): the thermometer at the day's high, the
   * hygrometer at the noon's humidity, the note with the forecast. At home, at dusk, tomorrow's; in the
   * village, today's (and tomorrow's in a line).
   */
  private forecastSheet(tomorrow: boolean): Sheet {
    const cast = this.deps.forecast!();
    const read = tomorrow ? cast.read!.tomorrow : cast.read!.today;
    const { tube, dial, note } = AREAS.previsao;
    const lines = tomorrow ? cast.tomorrow : [...cast.today, '', L(`AMANHÃ: ${cast.tomorrow[0]}`, `TOMORROW: ${cast.tomorrow[0]}`)];
    const marks = (c: Ctx): void => {
      // The thermometer: 0 to 40 °C up the tube, a tick every 5 and a number every 10; the mercury at the high.
      const bottom = tube.y + tube.h - 14;
      const top = tube.y + 8;
      const at = (t: number): number => Math.round(bottom - ((bottom - top) * t) / 40);
      for (let t = 0; t <= 40; t += 5) {
        rect(c, tube.x + tube.w - (t % 10 === 0 ? 7 : 4), at(t), t % 10 === 0 ? 7 : 4, 1, INK);
        if (t % 10 === 0) drawText(c, String(t), tube.x - 3, at(t) - 3, INK, 'right');
      }
      const level = at(Math.max(0, Math.min(40, read.high)));
      rect(c, tube.x + 6, level, 6, tube.y + tube.h - level, RED);
      // The hygrometer: 0 to 100 % round 270°, from the bottom left; a tick every 10, the needle at the humidity.
      const angle = (h: number): number => ((135 + (270 * h) / 100) * Math.PI) / 180;
      for (let h = 0; h <= 100; h += 10) {
        const a = angle(h);
        for (let r = dial.r - (h % 50 === 0 ? 12 : 7); r < dial.r - 3; r += 1) rect(c, Math.round(dial.x + Math.cos(a) * r), Math.round(dial.y + Math.sin(a) * r), 2, 2, INK);
      }
      drawText(c, '0', dial.x - 36, dial.y + 34, INK, 'center');
      drawText(c, '100', dial.x + 36, dial.y + 34, INK, 'center');
      drawText(c, L('UMIDADE', 'HUMIDITY'), dial.x, dial.y + 18, INK, 'center');
      drawText(c, `${read.humidity}%`, dial.x, dial.y + 36, RED, 'center');
      const a = angle(Math.max(0, Math.min(100, read.humidity)));
      for (let r = -6; r < dial.r - 14; r += 1) rect(c, Math.round(dial.x + Math.cos(a) * r), Math.round(dial.y + Math.sin(a) * r), 2, 2, RED);
      rect(c, dial.x - 3, dial.y - 3, 6, 6, INK);
    };
    return {
      art: 'previsao',
      texts: [{ x: note.x + 6, y: note.y + 6, w: note.w - 12, lines: [tomorrow ? L(`AMANHÃ, ${cast.date}`, `TOMORROW, ${cast.date}`) : L('O TEMPO, NO JORNAL', 'THE WEATHER, IN THE PAPER'), '', ...lines], step: 11 }],
      buttons: [],
      marks,
    };
  }

  private calendarSheet(): Sheet {
    const deps = this.deps;
    const day = deps.day();
    const chapter = deps.chapter();
    const { title, grid, side } = AREAS.calendario;
    const now = gameDate(day.number);
    const today = new Date(Date.UTC(now.year, now.month - 1, now.day));
    const start = new Date(Date.UTC(GAME_START.year, GAME_START.month - 1, GAME_START.day));
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();
    const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const colW = grid.w / grid.cols;
    const marks = (c: Ctx): void => {
      ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((letter, col) => drawText(c, letter, grid.x + colW * (col + 0.5), grid.y + 7, col === 0 ? RED : INK, 'center'));
      for (let date = 1; date <= days; date += 1) {
        const at = first + date - 1;
        // Five rows: a sixth week's days share the last one, as on the old calendars.
        const row = Math.min(4, Math.floor(at / 7));
        const col = at % 7;
        const x = grid.x + colW * col;
        const y = grid.y + grid.head + row * grid.row + (Math.floor(at / 7) > 4 ? 10 : 0);
        const when = Date.UTC(year, month, date);
        drawText(c, String(date), x + 3, y + 3, col === 0 ? RED : INK);
        if (when === today.getTime()) ring(c, Math.round(x + colW / 2), Math.round(y + grid.row / 2), 9, RED);
        else if (when < today.getTime() && when >= start.getTime()) {
          for (let k = 0; k < 12; k += 1) {
            rect(c, Math.round(x + 9 + k * 1.4), Math.round(y + 4 + k), 1, 1, RED);
            rect(c, Math.round(x + 25 - k * 1.4), Math.round(y + 4 + k), 1, 1, RED);
          }
        }
      }
    };
    return {
      art: 'calendario',
      texts: [
        { ...title, lines: [L(`${MONTHS[month]} DE ${year}`, `${MONTHS[month]} ${year}`)], align: 'center', card: true, colour: RED },
        { ...side, card: true, lines: [L(`DIA ${day.number} · ${day.clock}`, `DAY ${day.number} · ${day.clock}`), L(`O EXPEDIENTE ACABA ÀS ${day.end}.`, `WORK ENDS AT ${day.end}.`), '', L(`CAPÍTULO ${chapter.n}:`, `CHAPTER ${chapter.n}:`), chapter.title, '', chapter.goal] },
      ],
      buttons: [],
      marks,
    };
  }

  private drawSheet(c: Ctx, sheet: Sheet): void {
    rect(c, 0, 0, HANGAR_W, HANGAR_H, 'rgb(13 10 8 / 72%)');
    const art = this.sheetArt[sheet.art];
    if (art) c.drawImage(art.image, 0, 0);
    else if (this.codeArt || this.failed.has(sheet.art)) card(c, 160, 40, 320, 280);
    // Still loading: the dimmed scene only, and the sheet when its art comes (owner, 16/12).
    else return;
    for (const text of sheet.texts) drawSheetText(c, text);
    sheet.marks?.(c);
    sheet.buttons.forEach((button, index) => drawSheetButton(c, button, index === this.sheetHover));
    const stamp = sheet.stamp;
    if (stamp) {
      const t = Math.min(1, stamp.t / 0.35);
      drawStamp(c, stamp.x, stamp.y, stamp.r, stamp.word, 2.4 - 1.4 * t * t, 0.35 + 0.6 * t);
    }
    drawSheetHint(c, HANGAR_W, HANGAR_H);
  }

  /** The drums' fill, a few seconds of it; the clock does not run here. */
  update(dt: number): void {
    if (!this.open) return;
    // The contract's stamp falling, then what it opens.
    const stamp = this.sheet?.stamp;
    if (stamp && !stamp.done) {
      stamp.t += dt;
      if (stamp.t >= 1.1) {
        stamp.done = true;
        stamp.then?.();
      }
      this.draw();
      return;
    }
    // In the village the clock runs: redraw when the minute changes.
    const clock = this.deps.day().clock;
    if (clock !== this.shownClock && this.filling < 0) {
      this.shownClock = clock;
      this.draw();
    }
    // The people breathe: up for 0.4 s in every 2.2.
    this.breath = (this.breath + dt) % 2.2;
    const up = this.breath > 1.8;
    if (up !== this.breathUp && this.scene !== 'hangar' && this.scene !== 'vila') {
      this.breathUp = up;
      if (this.filling < 0) this.draw();
    }
    if (this.filling < 0) return;
    this.filling += dt;
    if (this.filling >= FILL_SECONDS) {
      this.filling = -1;
      this.deps.fill();
    }
    this.draw();
  }

  private at(event: PointerEvent): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * HANGAR_W, y: ((event.clientY - box.top) / box.height) * HANGAR_H };
  }

  private layout(): void {
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / HANGAR_W, window.innerHeight / HANGAR_H)));
    this.canvas.style.width = `${HANGAR_W * scale}px`;
    this.canvas.style.height = `${HANGAR_H * scale}px`;
  }

  draw(): void {
    const c = this.c;
    const hangar = this.scene === 'hangar';
    const bg = this.art.scenes[this.scene];
    if (bg) c.drawImage(bg, 0, 0);
    else if (this.codeArt || this.failed.has(this.scene)) this.placeholder(c);
    else {
      // The art still loading: the dark alone. The boxes in code flashed ugly behind the
      // picture on changing screens (owner, 16/12); it draws again when the art comes.
      rect(c, 0, 0, HANGAR_W, HANGAR_H, '#0d0a08');
      return;
    }
    if (hangar) {
      const model = this.deps.model?.() ?? 'seriema';
      const plane = model === 'seriema' ? this.art.planes[this.deps.stage()] : this.art.people[`hangar-${model}-${this.deps.stage()}`];
      if (plane) c.drawImage(plane, PLANE.x, PLANE.y);
      else if (this.codeArt) rect(c, PLANE.x + 40, PLANE.y + 80, PLANE.w - 80, 60, '#6a5034');
      for (const { n, read } of this.deps.letters()) drawLetter(c, LETTER_SPOTS[n]!, read);
    }
    if (this.scene === 'pista' && this.deps.parked) {
      // The far spot first: the near plane stands in front.
      const parked = this.deps.parked();
      for (let n = STRIP_SPOTS.length - 1; n >= 0; n -= 1) {
        const one = parked[n];
        const spot = STRIP_SPOTS[n]!;
        const image = one && this.art.people[one.id === 'seriema-velho' ? `pista-seriema-velho-${one.stage ?? 0}` : `pista-${one.id}${one.covered ? '-lona' : ''}`];
        if (!image) continue;
        const w = Math.round(image.width * spot.scale);
        const h = Math.round(image.height * spot.scale);
        c.drawImage(image, Math.round(spot.x - w / 2), spot.y - h, w, h);
      }
    }
    if (this.scene !== 'hangar' && this.scene !== 'vila') {
      for (const who of PEOPLE[this.scene]) {
        const image = this.art.people[who.file];
        if (!image) continue;
        c.drawImage(image, who.x, who.y);
        // Breathing in: the head and shoulders a pixel up.
        if (who.breathe && this.breathUp) {
          const top = Math.round(image.height * 0.55);
          c.drawImage(image, 0, 0, image.width, top, who.x, who.y - 1, image.width, top);
        }
      }
    }
    for (const place of this.places()) {
      if (place.id === this.hover || this.help) this.balloon(c, place, place.id === this.hover);
    }
    // The top line: the day and the clock, and what the hopper and fuel hold.
    const day = this.deps.day();
    const tanks = this.deps.tanks();
    const cash = reais(this.deps.money().cash);
    const top = hangar ? L(`DIA ${day.number} · ${day.clock} · ${cash} · CALDA ${Math.round(tanks.calda * 100)}% · COMBUSTÍVEL ${Math.round(tanks.fuel * 100)}%`, `DAY ${day.number} · ${day.clock} · ${cash} · MIX ${Math.round(tanks.calda * 100)}% · FUEL ${Math.round(tanks.fuel * 100)}%`) : L(`${SCENE_TITLES[this.scene]} · DIA ${day.number} · ${day.clock} · ${cash}`, `${SCENE_TITLES[this.scene]} · DAY ${day.number} · ${day.clock} · ${cash}`);
    card(c, 4, 4, textWidth(top) + 10, LINE_HEIGHT + 8);
    drawText(c, top, 9, 8, INK);
    if (!this.help) drawText(c, L('F1: AJUDA', 'F1: HELP'), HANGAR_W - 6, HANGAR_H - 12, CREAM, 'right');
    if (this.filling >= 0) {
      const w = 160;
      // Inside the picture with its card's margin: at 480 the card ran 4 px past the right edge (owner, 16/12).
      const x = HANGAR_W - w - 14;
      const y = 196;
      card(c, x - 4, y - 16, w + 8, 30);
      drawText(c, L('ENCHENDO', 'REFILLING'), x, y - 12, INK);
      rect(c, x, y, w, 8, INK);
      rect(c, x + 1, y + 1, Math.round((w - 2) * Math.min(1, this.filling / FILL_SECONDS)), 6, OCHRE);
    }
    if (this.sheet) this.drawSheet(c, this.sheet);
    else if (this.note) this.drawNote(c, this.note);
  }

  private balloon(c: Ctx, place: Place, lit: boolean): void {
    if (lit) {
      rect(c, place.x, place.y, place.w, 1, CREAM);
      rect(c, place.x, place.y + place.h - 1, place.w, 1, CREAM);
      rect(c, place.x, place.y, 1, place.h, CREAM);
      rect(c, place.x + place.w - 1, place.y, 1, place.h, CREAM);
    }
    const w = textWidth(place.label) + 10;
    const x = Math.max(2, Math.min(HANGAR_W - w - 2, place.x + Math.floor((place.w - w) / 2)));
    const y = Math.max(22, place.y - 16);
    card(c, x, y, w, LINE_HEIGHT + 7);
    drawText(c, place.label, x + 5, y + 4, lit ? RED : INK);
  }

  /** JANTAR at home: the bar's plate in a lunchbox, the plain one or the plate of the day (game/meals.ts). */
  private dinnerNote(): NonNullable<Hangar['note']> {
    const deps = this.deps;
    const money = deps.money();
    if (deps.ate?.()) return { title: L('JANTAR', 'DINNER'), lines: [L('JÁ JANTOU HOJE. A MARMITA ESTÁ VAZIA.', 'YOU HAD DINNER ALREADY. THE LUNCHBOX IS EMPTY.')] };
    const plate = deps.plate?.();
    const enjoy = (tab: number, lines: string[]): void => {
      this.note = { title: L('BOM APETITE', 'ENJOY'), lines: [...lines, L(`O FIADO ESTÁ EM ${reais(tab)}.`, `THE TAB IS AT ${reais(tab)}.`)] };
    };
    return {
      title: L('JANTAR', 'DINNER'),
      lines: [
        L('A JANTA DO BAR, TRAZIDA NA MARMITA.', 'DINNER FROM THE BAR, IN A LUNCHBOX.'),
        L(`FIADO: ${reais(money.tab)} · NO BOLSO: ${reais(money.cash)}`, `TAB: ${reais(money.tab)} · IN POCKET: ${reais(money.cash)}`),
        ...(plate ? [L(`PF DO DIA: ${plate.name}, ${reais(ECONOMY.dinnerSpecial)}.`, `PLATE OF THE DAY: ${plate.name}, ${reais(ECONOMY.dinnerSpecial)}.`), L(`AMANHÃ: ${plate.boost} (${plate.effect}).`, `TOMORROW: ${plate.boost} (${plate.effect}).`)] : []),
      ],
      actions: [
        { label: L(`PF SIMPLES, ${reais(ECONOMY.dinner)}`, `PLAIN PLATE, ${reais(ECONOMY.dinner)}`), run: () => enjoy(deps.eat('simples'), [L('ARROZ, FEIJÃO, BIFE E UM OVO.', 'RICE, BEANS, STEAK AND AN EGG.')]) },
        ...(plate ? [{ label: L(`PF DO DIA, ${reais(ECONOMY.dinnerSpecial)}`, `PLATE OF THE DAY, ${reais(ECONOMY.dinnerSpecial)}`), run: () => enjoy(deps.eat('do-dia'), [plate.name + '.', L(`AMANHÃ: ${plate.boost}.`, `TOMORROW: ${plate.boost}.`)]) }] : []),
      ],
    };
  }

  private drawNote(c: Ctx, note: NonNullable<Hangar['note']>): void {
    const actions = note.actions ?? (note.action ? [note.action] : []);
    const buttonsW = actions.reduce((sum, action) => sum + textWidth(action.label) + 20, 0) + (actions.length ? textWidth(L('FORA: FECHAR', 'OUTSIDE: CLOSE')) + 10 : 0);
    const w = Math.max(textWidth(note.title), buttonsW, ...note.lines.map((text) => textWidth(text))) + 24;
    const h = (note.lines.length + 1) * (LINE_HEIGHT + 3) + 30;
    const x = Math.floor((HANGAR_W - w) / 2);
    const y = Math.floor((HANGAR_H - h) / 2);
    card(c, x, y, w, h);
    drawText(c, note.title, x + 12, y + 10, RED);
    note.lines.forEach((text, index) => drawText(c, text, x + 12, y + 26 + index * (LINE_HEIGHT + 3), INK));
    drawText(c, actions.length ? L('FORA: FECHAR', 'OUTSIDE: CLOSE') : L('CLIQUE PARA FECHAR', 'CLICK TO CLOSE'), x + w - 8, y + h - 12, OCHRE, 'right');
    this.noteButtons = [];
    let bx = x + 10;
    for (const action of actions) {
      const bw = textWidth(action.label) + 14;
      const button = { x: bx, y: y + h - 17, w: bw, h: 13, run: action.run };
      rect(c, button.x, button.y, button.w, button.h, INK);
      rect(c, button.x + 1, button.y + 1, button.w - 2, button.h - 2, '#ffd23f');
      drawText(c, action.label, button.x + 7, button.y + 3, INK);
      this.noteButtons.push(button);
      bx += bw + 6;
    }
  }

  /** Until the art loads (or with ?hud=codigo): walls, floor, and the places as boxes. */
  private placeholder(c: Ctx): void {
    rect(c, 0, 0, HANGAR_W, 230, '#6b4426');
    rect(c, 0, 230, HANGAR_W, HANGAR_H - 230, '#857661');
    for (const place of this.places()) {
      rect(c, place.x, place.y, place.w, place.h, '#4a2f1b');
      drawText(c, place.label, place.x + 3, place.y + 3, CREAM);
    }
  }
}
