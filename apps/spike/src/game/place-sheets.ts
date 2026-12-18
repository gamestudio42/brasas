/**
 * The places' screens: the owner's art of a paper or a board
 * (public/hud/lugares/<art>.png, 640 x 360, transparent round it, by
 * scripts/hud-geradas.py), laid over the scene with the game writing on it in
 * the pixel font, where the art left room (the areas below, measured on the art).
 *
 * A sheet is the art, its texts, its buttons (painted on a plaque or a tape of
 * the art, or a hotspot on a paper) and, for the contract, a stamp that falls.
 * A click off the art closes it. The hangar (game/hangar.ts) builds and shows them.
 */
import { LINE_HEIGHT, drawText, textWidth } from './pixel-font';
import { CREAM, INK, RED, card, rect, ring, type Ctx } from './pixel-draw';
import { L } from './lang.ts';

export type SheetArt =
  | 'quadro-contratos'
  | 'bancada-consertos'
  | 'caderneta-contas'
  | 'balcao-pecas'
  | 'contrato-coop'
  | 'recibo'
  | 'fiado'
  | 'calendario'
  | 'previsao'
  | 'catalogo'
  | 'sucata'
  | 'encomendas';

/** Every sheet, so the hangar asks for their art ahead (game/hangar.ts). */
export const SHEET_ARTS: readonly SheetArt[] = ['quadro-contratos', 'bancada-consertos', 'caderneta-contas', 'balcao-pecas', 'contrato-coop', 'recibo', 'fiado', 'calendario', 'previsao', 'catalogo', 'sucata', 'encomendas'];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where each art leaves room for words and buttons, in its pixels (640 x 360). */
export const AREAS = {
  'quadro-contratos': {
    papers: [
      { x: 72, y: 64, w: 132, h: 146 },
      { x: 252, y: 56, w: 132, h: 152 },
      { x: 418, y: 62, w: 128, h: 146 },
    ],
    note: { x: 82, y: 264, w: 124, h: 48 },
  },
  'bancada-consertos': {
    clipboard: { x: 64, y: 74, w: 184, h: 228 },
    tags: [
      { x: 302, y: 56, w: 78, h: 36 },
      { x: 302, y: 112, w: 78, h: 36 },
      { x: 302, y: 168, w: 78, h: 36 },
      { x: 302, y: 222, w: 78, h: 36 },
      { x: 302, y: 276, w: 78, h: 36 },
    ],
    note: { x: 532, y: 60, w: 62, h: 62 },
    plaque: { x: 446, y: 292, w: 150, h: 32 },
  },
  'caderneta-contas': {
    left: { x: 82, y: 64, w: 206, h: 200 },
    right: { x: 322, y: 64, w: 188, h: 236 },
    tapes: [
      { x: 84, y: 276, w: 94, h: 26 },
      { x: 194, y: 276, w: 94, h: 26 },
    ],
  },
  'balcao-pecas': {
    cells: [
      { x: 22, y: 40, w: 148, h: 128 },
      { x: 176, y: 40, w: 130, h: 128 },
      { x: 312, y: 40, w: 136, h: 128 },
      { x: 22, y: 178, w: 148, h: 112 },
      { x: 176, y: 178, w: 130, h: 112 },
      { x: 312, y: 178, w: 136, h: 112 },
    ],
    paper: { x: 470, y: 58, w: 132, h: 196 },
    plaque: { x: 462, y: 288, w: 144, h: 36 },
  },
  'contrato-coop': {
    head: { x: 304, y: 42, w: 122, h: 28 },
    body: { x: 220, y: 88, w: 202, h: 168 },
    sign: { x: 220, y: 284, w: 130, h: 20 },
    seal: { x: 394, y: 304, r: 30 },
  },
  recibo: {
    paper: { x: 60, y: 42, w: 206, h: 270 },
    envelope: { x: 330, y: 270, w: 228, h: 36 },
  },
  fiado: {
    pad: { x: 224, y: 60, w: 158, h: 206 },
    tape: { x: 248, y: 304, w: 118, h: 30 },
    second: { x: 224, y: 268, w: 158, h: 14 },
  },
  calendario: {
    title: { x: 240, y: 150, w: 160, h: 16 },
    grid: { x: 212, y: 196, w: 217, h: 132, cols: 7, head: 22, row: 22 },
    side: { x: 448, y: 80, w: 180, h: 140 },
  },
  // The forecast board: the thermometer's tube, the hygrometer's face (a circle), the pinned note.
  previsao: {
    tube: { x: 134, y: 99, w: 21, h: 170 },
    dial: { x: 280, y: 179, r: 61 },
    note: { x: 380, y: 128, w: 160, h: 122 },
  },
  // Bilé's shelves: three rows of two, the parts' icons on the boards; the top beam for the pocket.
  catalogo: {
    cells: [
      { x: 64, y: 84, w: 246, h: 66 },
      { x: 330, y: 84, w: 248, h: 66 },
      { x: 64, y: 170, w: 246, h: 68 },
      { x: 330, y: 170, w: 248, h: 68 },
      { x: 64, y: 256, w: 246, h: 68 },
      { x: 330, y: 256, w: 248, h: 68 },
    ],
    beam: { x: 170, y: 62, w: 300, h: 14 },
  },
  // The yard out the back: the sky for the words, the table for the used parts, three spots on it.
  sucata: {
    sky: { x: 150, y: 10, w: 340, h: 60 },
    buttons: [
      { x: 160, y: 80, w: 150, h: 16 },
      { x: 330, y: 80, w: 150, h: 16 },
    ],
    spots: [
      { x: 204, y: 216, w: 60, h: 50 },
      { x: 294, y: 216, w: 60, h: 50 },
      { x: 384, y: 216, w: 60, h: 50 },
    ],
    back: { x: 572, y: 8, w: 60, h: 16 },
  },
  // The orders' notebook: its squared page, the bus ticket clipped on its top right.
  encomendas: {
    head: { x: 124, y: 92, w: 250, h: 24 },
    rows: [
      { x: 120, y: 124, w: 336, h: 56 },
      { x: 120, y: 186, w: 336, h: 56 },
    ],
    foot: { x: 124, y: 254, w: 330, h: 44 },
  },
} as const;

export interface SheetText {
  x: number;
  y: number;
  w: number;
  lines: readonly string[];
  colour?: string;
  align?: 'left' | 'center' | 'right';
  /** Pixels between lines; the default fits the lined paper. */
  step?: number;
  /** Drawn on a cream card of its own (a note laid over the scene). */
  card?: boolean;
}

export interface SheetButton extends Box {
  label: string;
  run: () => void;
  /** A hotspot (a paper on the board): no label, a red outline when the pointer is on it. */
  plain?: boolean;
}

export interface Sheet {
  art: SheetArt;
  texts: SheetText[];
  buttons: SheetButton[];
  /** Drawn after the art and the texts (the calendar's days, the shop's marks). */
  marks?: (c: Ctx) => void;
  /** Runs on a click off the art, in place of just closing (the day's receipt must start the morning). */
  closes?: () => void;
  /** The co-op's stamp: falls on `at` (seconds into it), then `then` runs. */
  stamp?: { x: number; y: number; r: number; word: string; t: number; then?: () => void; done?: boolean };
}

/** Lines cut to `w` pixels, by words. */
export function wrap(lines: readonly string[], w: number): string[] {
  const out: string[] = [];
  for (const line of lines) {
    if (!line) {
      out.push('');
      continue;
    }
    let now = '';
    for (const word of line.split(' ')) {
      const next = now ? `${now} ${word}` : word;
      if (textWidth(next) > w && now) {
        out.push(now);
        now = word;
      } else now = next;
    }
    out.push(now);
  }
  return out;
}

/** A sheet's text, wrapped to its width; what does not fit its area is cut. */
export function drawSheetText(c: Ctx, text: SheetText, maxLines = 99): void {
  const step = text.step ?? LINE_HEIGHT + 3;
  const lines = wrap(text.lines, text.w).slice(0, maxLines);
  if (text.card) card(c, text.x - 8, text.y - 7, text.w + 16, lines.length * step + 12);
  const x = text.align === 'center' ? text.x + text.w / 2 : text.align === 'right' ? text.x + text.w : text.x;
  lines.forEach((line, index) => drawText(c, line, x, text.y + index * step, text.colour ?? INK, text.align ?? 'left'));
}

/** A button painted on the art: its label in the middle, red under the pointer. */
export function drawSheetButton(c: Ctx, button: SheetButton, lit: boolean): void {
  if (button.plain) {
    if (!lit) return;
    for (const [x, y, w, h] of [
      [button.x, button.y, button.w, 1],
      [button.x, button.y + button.h - 1, button.w, 1],
      [button.x, button.y, 1, button.h],
      [button.x + button.w - 1, button.y, 1, button.h],
    ] as const)
      rect(c, x, y, w, h, RED);
    return;
  }
  const label = wrap([button.label], button.w - 6);
  const top = Math.round(button.y + (button.h - label.length * (LINE_HEIGHT + 1)) / 2) + 1;
  if (lit) {
    rect(c, button.x + 2, button.y + button.h - 3, button.w - 4, 1, RED);
  }
  label.forEach((text, index) => drawText(c, text, button.x + button.w / 2, top + index * (LINE_HEIGHT + 1), lit ? RED : INK, 'center'));
}

/** The co-op's round stamp, `scale` times its size (it falls from 2.4 to 1), turned a little. */
export function drawStamp(c: Ctx, x: number, y: number, r: number, word: string, scale: number, alpha: number): void {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(-0.22);
  c.scale(scale, scale);
  ring(c, 0, 0, r - 2, RED);
  ring(c, 0, 0, r - 5, RED);
  drawText(c, 'COOP.', 0, -14, RED, 'center');
  drawText(c, word, 0, -3, RED, 'center');
  drawText(c, '1986', 0, 7, RED, 'center');
  c.restore();
}

/** The hint under the sheet. */
export function drawSheetHint(c: Ctx, width: number, height: number): void {
  drawText(c, L('CLIQUE FORA DO PAPEL PARA FECHAR', 'CLICK OFF THE PAPER TO CLOSE'), width - 6, height - 12, CREAM, 'right');
}
