/**
 * The help layer (F1): the panel has no lettering, so this names it. A
 * balloon per item, with its name, its key and what it does, and a leader
 * down to where it is; the flying keys in a card of their own. Drawn on one
 * canvas over the window, at the HUD's pixel scale, only when it changes.
 */
import { CREAM, INK, RED, card, dot, line, rect, type Ctx } from './pixel-draw';
import { drawText, textWidth } from './pixel-font';
import { plainText } from './key-marks';
import { L } from './lang.ts';
import { bandText } from './drift';

/** An item to name: where it is (the HUD's pixels over the window) and what it is. */
export interface HelpSpot {
  x: number;
  y: number;
  name: string;
  /** The key, or '' for an instrument that is only read. */
  key: string;
  text: string;
  /** Where the balloon goes: over the panel (stacked in rows), or beside the item. */
  place: 'panel' | 'right' | 'left' | 'below';
}

/** The flying keys, the card in the middle. */
const KEYS: readonly [string, string][] = [
  ['MOUSE', L('MIRA, O AVIÃO SEGUE', 'AIM, THE PLANE FOLLOWS')],
  ['{k:w} {k:s} {k:a} {k:d}', L('MANCHE, {k:q} {k:e}: LEME', 'STICK, {k:q} {k:e}: RUDDER')],
  [L('RODA {k:+} {k:-}', 'WHEEL {k:+} {k:-}'), L('POTÊNCIA', 'THROTTLE')],
  ['{k:spray}', L('BARRA ENQUANTO SEGURA', 'BOOM WHILE HELD')],
  ['{k:z}', L('NIVELA NA MIRA', 'LEVELS ON THE AIM')],
  ['{k:c}', L('OLHA EM VOLTA', 'LOOK AROUND')],
  ['{k:v}', L('CÂMERA FORA/DENTRO', 'CAMERA OUT/IN')],
  ['1-5', L('CONTRATO', 'CONTRACT')],
  ['ENTER', L('ENCERRA A PASSAGEM', 'ENDS THE PASS')],
  ['R', L('VOLTA PARA A PISTA', 'BACK TO THE STRIP')],
  ['F2', L('PAUSA', 'PAUSE')],
  [L('BARRA', 'BOOM'), L('REAL 3-4 M, JOGO {band} M', 'REAL 3-4 M, GAME {band} M')],
  ['F1', L('FECHA A AJUDA', 'CLOSES HELP')],
];

const PAD = 4;

/** A key's tag: the key the player has now (`{k:...}` marks resolved, key-marks.ts), in the tag's own yellow. */
function keyTag(c: Ctx, x: number, y: number, marked: string): number {
  const text = plainText(marked);
  const w = textWidth(text) + 4;
  rect(c, x, y, w, 9, '#14100d');
  drawText(c, text, x + 2, y + 1, '#ffd23f');
  return w;
}

/** A balloon's size: the name and its key on the first line, what it does on the second. */
function measure(spot: HelpSpot): { w: number; h: number } {
  const head = textWidth(spot.name) + (spot.key ? textWidth(plainText(spot.key)) + 10 : 0);
  return { w: Math.max(head, textWidth(spot.text)) + PAD * 2, h: PAD + 9 + 3 + 7 + PAD };
}

function balloon(c: Ctx, x: number, y: number, spot: HelpSpot, size: { w: number; h: number }): void {
  card(c, x, y, size.w + 2, size.h + 2);
  drawText(c, spot.name, x + PAD, y + PAD + 1, RED);
  if (spot.key) keyTag(c, x + PAD + textWidth(spot.name) + 5, y + PAD, spot.key);
  drawText(c, spot.text, x + PAD, y + PAD + 12, INK);
}

/** A leader from a balloon to its item: a cream line with a dark edge and a dot at the end. */
function leader(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  line(c, x0 + 1, y0, x1 + 1, y1, INK);
  line(c, x0, y0, x1, y1, CREAM);
  rect(c, x1 - 2, y1 - 2, 5, 5, INK);
  rect(c, x1 - 1, y1 - 1, 3, 3, CREAM);
  dot(c, x1, y1, RED);
}

/**
 * Draws the layer on `c`, `w` × `h` HUD pixels. `panelTop` is where the
 * panel starts: its balloons stack in rows above it, each in the lowest row
 * where it does not overlap the one before. `keysAt` is where the card of
 * the flying keys goes (its top left). With `only`, just that item's balloon,
 * the view not dimmed and no keys (the guided test flight points at one thing).
 */
export function drawHelp(c: Ctx, w: number, h: number, panelTop: number, all: readonly HelpSpot[], keysAt: { x: number; y: number }, only?: string): void {
  c.clearRect(0, 0, w, h);
  const spots = only ? all.filter((spot) => spot.name === only) : all;
  if (!only) rect(c, 0, 0, w, h, 'rgba(14,11,9,0.42)');
  const placed: { x: number; y: number; spot: HelpSpot; size: { w: number; h: number }; ax: number; ay: number; tx: number; ty: number }[] = [];
  const rowsEnd: number[] = [];
  const panelSpots = spots.filter((spot) => spot.place === 'panel').sort((a, b) => a.x - b.x);
  const rowHeight = 30;
  for (const spot of panelSpots) {
    const size = measure(spot);
    const x = Math.max(2, Math.min(w - size.w - 4, Math.round(spot.x - size.w / 2)));
    let row = 0;
    while ((rowsEnd[row] ?? -Infinity) > x - 3) row += 1;
    rowsEnd[row] = x + size.w + 2;
    const y = panelTop - 4 - (row + 1) * rowHeight;
    placed.push({ x, y, spot, size, ax: Math.max(x + 3, Math.min(x + size.w - 3, spot.x)), ay: y + size.h + 1, tx: spot.x, ty: spot.y });
  }
  for (const spot of spots) {
    if (spot.place === 'panel') continue;
    const size = measure(spot);
    let x = spot.x;
    let y = spot.y - Math.round(size.h / 2);
    if (spot.place === 'left') x -= size.w + 2;
    if (spot.place === 'below') {
      x = Math.max(2, Math.min(w - size.w - 4, spot.x - Math.round(size.w / 2)));
      y = spot.y;
    }
    const ax = spot.place === 'right' ? x : spot.place === 'left' ? x + size.w : spot.x;
    const ay = spot.place === 'below' ? y : y + Math.round(size.h / 2);
    const tx = spot.place === 'right' ? spot.x - 8 : spot.place === 'left' ? spot.x + 8 : spot.x;
    const ty = spot.place === 'below' ? spot.y - 8 : spot.y;
    placed.push({ x, y, spot, size, ax, ay, tx, ty });
  }
  // The leaders under the balloons; each balloon over them.
  for (const item of placed) leader(c, item.ax, item.ay, Math.round(item.tx), Math.round(item.ty));
  for (const item of placed) balloon(c, item.x, item.y, item.spot, item.size);
  if (only) return;
  // The flying keys, in two columns.
  const half = Math.ceil(KEYS.length / 2);
  const columns = [0, 192];
  const kw = HELP_KEYS_SIZE.w;
  const kh = 16 + half * 11 + 3;
  const { x: kx, y: ky } = keysAt;
  card(c, kx, ky, kw, kh);
  drawText(c, L('AJUDA · PILOTAGEM', 'HELP · FLYING'), kx + 6, ky + 5, RED);
  KEYS.forEach(([key, text], index) => {
    const x = kx + 6 + columns[Math.floor(index / half)]!;
    const y = ky + 17 + (index % half) * 11;
    keyTag(c, x, y - 1, key);
    // The game's band is the difficulty's (drift.ts).
    drawText(c, text.replace('{band}', bandText()), x + 56, y, INK);
  });
}

/** The keys card's size, for placing it. */
export const HELP_KEYS_SIZE = { w: 374, h: 16 + Math.ceil(KEYS.length / 2) * 11 + 3 };
