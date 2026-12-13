/**
 * The bigger font: Pixelify Sans (OFL, public/fonts/), cut by
 * scripts/fonte-pixel.py into a 16 px bitmap atlas so every letter sits on whole
 * pixels. Used where there is room for it (the photo-novel's box); the small
 * text keeps the code font (game/pixel-font.ts), where the accents of this one
 * would melt. Until the atlas loads, `bigReady()` is false and callers fall back.
 */
import type { Ctx } from './pixel-draw';
import { KEY_RED, markSegments } from './key-marks';

interface Atlas {
  size: number;
  ascent: number;
  height: number;
  line: number;
  glyphs: Record<string, [number, number, number]>;
}

let atlas: Atlas | null = null;
let sheet: HTMLImageElement | null = null;
const tinted = new Map<string, HTMLCanvasElement>();

if (typeof window !== 'undefined') {
  const image = new Image();
  image.onload = () => {
    sheet = image;
  };
  image.src = 'fonts/pixelify-16.png';
  void fetch('fonts/pixelify-16.json')
    .then((response) => (response.ok ? (response.json() as Promise<Atlas>) : null))
    .then((data) => {
      atlas = data;
    })
    .catch(() => undefined);
}

export function bigReady(): boolean {
  return atlas !== null && sheet !== null;
}

/** The line height of the big font, px. */
export const BIG_LINE = 17;

/** Whether the atlas has every letter of `text` (one it lacks would come out as "?"). */
export function bigHas(text: string): boolean {
  return atlas !== null && [...text].every((ch) => ch === ' ' || ch in atlas!.glyphs);
}

export function bigWidth(text: string): number {
  if (!atlas) return 0;
  let width = 0;
  for (const segment of markSegments(text)) {
    for (const ch of segment.text) width += (atlas.glyphs[ch] ?? atlas.glyphs['?']!)[2] + (segment.key ? 1 : 0);
  }
  return width;
}

/** The atlas in one colour, made once. */
function sheetIn(colour: string): HTMLCanvasElement {
  let canvas = tinted.get(colour);
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.width = sheet!.width;
  canvas.height = sheet!.height;
  const c = canvas.getContext('2d')!;
  c.drawImage(sheet!, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = colour;
  c.fillRect(0, 0, canvas.width, canvas.height);
  tinted.set(colour, canvas);
  return canvas;
}

/** `text` with its top-left at (x, y), on whole pixels. */
export function drawBig(c: Ctx, text: string, x: number, y: number, colour: string): void {
  if (!atlas || !sheet) return;
  let at = Math.round(x);
  const top = Math.round(y) - 3;
  for (const segment of markSegments(text)) {
    // A key (key-marks.ts): red, and bold, drawn twice a pixel apart.
    const source = sheetIn(segment.key ? KEY_RED : colour);
    for (const ch of segment.text) {
      const glyph = atlas.glyphs[ch] ?? atlas.glyphs['?']!;
      if (ch !== ' ') {
        c.drawImage(source, glyph[0], 0, glyph[1], atlas.height, at - 1, top, glyph[1], atlas.height);
        if (segment.key) c.drawImage(source, glyph[0], 0, glyph[1], atlas.height, at, top, glyph[1], atlas.height);
      }
      at += glyph[2] + (segment.key ? 1 : 0);
    }
  }
}
