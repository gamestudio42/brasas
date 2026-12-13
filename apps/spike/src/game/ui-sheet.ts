/**
 * The clipboard's buttons, switches and slider: public/hud/botoes.png (made
 * by scripts/hud-botoes.py from the owner's sheet), drawn from these places;
 * without it, the same shapes in code at the same sizes.
 *
 * The wide button stretches: its 8-pixel ends are kept and the middle is
 * drawn across, so a longer word fits on it.
 */
import { drawText, textWidth } from './pixel-font';
import { INK, METAL, METAL_DARK, RED, GREEN, rect, type Ctx } from './pixel-draw';

export type ButtonState = 'normal' | 'hover' | 'pressed';

interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}
const SHEET: Record<string, Place> = {
  largo: { x: 4, y: 4, w: 56, h: 18 },
  'largo-hover': { x: 68, y: 4, w: 56, h: 18 },
  'largo-pressed': { x: 132, y: 4, w: 56, h: 18 },
  quadrado: { x: 4, y: 30, w: 18, h: 18 },
  'quadrado-hover': { x: 28, y: 30, w: 18, h: 18 },
  'quadrado-pressed': { x: 52, y: 30, w: 18, h: 18 },
  'chave-off': { x: 80, y: 32, w: 24, h: 12 },
  'chave-on': { x: 112, y: 32, w: 24, h: 12 },
  trilho: { x: 4, y: 58, w: 96, h: 6 },
  'botao-trilho': { x: 110, y: 55, w: 8, h: 12 },
  marca: { x: 4, y: 74, w: 68, h: 76 },
  clipe: { x: 84, y: 76, w: 10, h: 24 },
  fita: { x: 104, y: 78, w: 28, h: 10 },
  carimbo: { x: 140, y: 74, w: 28, h: 28 },
};
export const WIDE_H = 18;
export const SQUARE = 18;
export const SWITCH = { w: 24, h: 12 };
export const TRACK = { w: 96, h: 6 };
export const KNOB = { w: 8, h: 12 };
export const MARK = { w: 68, h: 76 };
export const TAPE = { w: 28, h: 10 };

let sheet: HTMLImageElement | null = null;
const listeners: (() => void)[] = [];
if (typeof document !== 'undefined' && new URLSearchParams(location.search).get('hud') !== 'codigo') {
  const image = new Image();
  image.onload = () => {
    sheet = image;
    for (const listener of listeners) listener();
  };
  image.src = 'hud/botoes.png';
}

/** The settings' icons, public/hud/icones.png: 16×16 each, at x = 4 + i·24, y = 4. */
export const ICONS = ['video', 'som', 'radio', 'controles', 'mouse', 'sacudida', 'tela-cheia', 'qualidade'] as const;
export type IconName = (typeof ICONS)[number];
export const ICON = 16;
let icons: HTMLImageElement | null = null;
if (typeof document !== 'undefined' && new URLSearchParams(location.search).get('hud') !== 'codigo') {
  const image = new Image();
  image.onload = () => {
    icons = image;
    for (const listener of listeners) listener();
  };
  image.src = 'hud/icones.png';
}

/** A settings icon; without the sheet, nothing. */
export function icon(c: Ctx, name: IconName, x: number, y: number): void {
  if (!icons) return;
  c.drawImage(icons, 4 + ICONS.indexOf(name) * 24, 4, ICON, ICON, x, y, ICON, ICON);
}

/** Called once the sheet has loaded: redraw. */
export function onSheet(listener: () => void): void {
  listeners.push(listener);
}

export const sheetLoaded = (): boolean => sheet !== null;

function sprite(c: Ctx, name: string, x: number, y: number, w?: number, h?: number): boolean {
  const place = SHEET[name]!;
  if (!sheet) return false;
  c.drawImage(sheet, place.x, place.y, place.w, place.h, x, y, w ?? place.w, h ?? place.h);
  return true;
}

const FILL: Record<ButtonState, string> = { normal: '#e4c48e', hover: '#f6e6c0', pressed: '#c9a26c' };

/** A wide button `w` across (at least 24), with `label` on its plain middle. */
export function wideButton(c: Ctx, x: number, y: number, w: number, label: string, state: ButtonState, tint?: string): void {
  const name = state === 'normal' ? 'largo' : `largo-${state}`;
  if (sheet) {
    const place = SHEET[name]!;
    const end = 8;
    c.drawImage(sheet, place.x, place.y, end, place.h, x, y, end, place.h);
    c.drawImage(sheet, place.x + end, place.y, place.w - 2 * end, place.h, x + end, y, w - 2 * end, place.h);
    c.drawImage(sheet, place.x + place.w - end, place.y, end, place.h, x + w - end, y, end, place.h);
  } else {
    rect(c, x + 1, y + 1, w, WIDE_H, 'rgba(30,24,20,0.45)');
    rect(c, x, y, w, WIDE_H, INK);
    rect(c, x + 1, y + 1, w - 2, WIDE_H - 2, FILL[state]);
    rect(c, x + 2, y + WIDE_H - 3, w - 4, 1, '#a0784e');
  }
  if (tint) {
    c.globalAlpha = 0.35;
    rect(c, x + 3, y + 3, w - 6, WIDE_H - 6, tint);
    c.globalAlpha = 1;
  }
  const dy = state === 'pressed' ? 1 : 0;
  drawText(c, label, x + Math.round(w / 2), y + 5 + dy, INK, 'center');
}

/** A square button with a sign on it (−, +, ×). */
export function squareButton(c: Ctx, x: number, y: number, sign: string, state: ButtonState): void {
  const name = state === 'normal' ? 'quadrado' : `quadrado-${state}`;
  if (!sprite(c, name, x, y)) {
    rect(c, x + 1, y + 1, SQUARE, SQUARE, 'rgba(30,24,20,0.45)');
    rect(c, x, y, SQUARE, SQUARE, INK);
    rect(c, x + 1, y + 1, SQUARE - 2, SQUARE - 2, FILL[state]);
  }
  const dy = state === 'pressed' ? 1 : 0;
  drawText(c, sign, x + SQUARE / 2 + 1, y + 6 + dy, INK, 'center');
}

/** The switch: off (grey) or on (green). */
export function switchButton(c: Ctx, x: number, y: number, on: boolean): void {
  if (sprite(c, on ? 'chave-on' : 'chave-off', x, y)) return;
  rect(c, x, y, SWITCH.w, SWITCH.h, INK);
  rect(c, x + 1, y + 1, SWITCH.w - 2, SWITCH.h - 2, METAL);
  rect(c, x + 3, y + 3, SWITCH.w - 6, SWITCH.h - 6, METAL_DARK);
  rect(c, on ? x + 12 : x + 4, y + 3, 8, SWITCH.h - 6, on ? GREEN : '#b4b1a4');
}

/** The slider: the track `w` wide (the sheet's is 96) and its knob at `value`, 0..1. Returns the knob's x. */
export function slider(c: Ctx, x: number, y: number, w: number, value: number): number {
  const ty = y + Math.round((KNOB.h - TRACK.h) / 2);
  if (!sprite(c, 'trilho', x, ty, w, TRACK.h)) {
    rect(c, x, ty, w, TRACK.h, INK);
    rect(c, x + 1, ty + 1, w - 2, TRACK.h - 2, METAL);
    rect(c, x + 3, ty + 2, w - 6, 2, '#3a2f28');
  }
  const kx = x + Math.round((w - KNOB.w) * Math.max(0, Math.min(1, value)));
  if (!sprite(c, 'botao-trilho', kx, y)) {
    rect(c, kx, y, KNOB.w, KNOB.h, INK);
    rect(c, kx + 1, y + 1, KNOB.w - 2, KNOB.h - 2, RED);
  }
  return kx;
}

/** The red pen's mark round a picked polaroid, at `scale` times the sheet. */
export function penMark(c: Ctx, x: number, y: number, scale = 2): void {
  const w = MARK.w * scale;
  const h = MARK.h * scale;
  if (sprite(c, 'marca', x, y, w, h)) return;
  for (let i = 0; i < 2; i += 1) {
    rect(c, x + i, y + 2 + i, w - 2, 2, RED);
    rect(c, x + 2 - i, y + h - 4 - i, w - 3, 2, RED);
    rect(c, x + 1 + i, y + 1, 2, h - 3, RED);
    rect(c, x + w - 4 + i, y + 3, 2, h - 5, RED);
  }
}

/** A strip of tape, at `scale`. */
export function tape(c: Ctx, x: number, y: number, scale = 1): void {
  if (sprite(c, 'fita', x, y, TAPE.w * scale, TAPE.h * scale)) return;
  c.globalAlpha = 0.75;
  rect(c, x, y, TAPE.w * scale, TAPE.h * scale, '#e8da9a');
  c.globalAlpha = 1;
}

/** Text on a wide button needs this much room: the word plus the button's ends. */
export const wideFor = (label: string, least = 56): number => Math.max(least, textWidth(label) + 16);
