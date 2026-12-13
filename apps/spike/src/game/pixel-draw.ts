/**
 * Pixel-art drawing on a small canvas shown enlarged (`image-rendering:
 * pixelated`): whole pixels only, no anti-aliasing, the HUD's palette.
 */

export const INK = '#1e1814';
export const CREAM = '#f0e2be';
export const RED = '#b03a28';
export const YELLOW = '#ffd23f';
export const OLIVE = '#4e5436';
export const GREEN = '#78b03c';
export const PAPER_SHADE = '#dccb9e';
export const PAPER_DARK = '#c2ae80';
export const OCHRE = '#c98a2a';
export const OLIVE_DARK = '#363b25';
export const OLIVE_LIGHT = '#6c7449';
export const SKY = '#5d93c4';
export const EARTH = '#8e4226';
export const LCD = '#a6cf68';
export const LCD_DARK = '#8fb757';
export const LCD_INK = '#23401a';
export const METAL = '#8f8c80';
export const METAL_DARK = '#5c5a52';

export type Ctx = CanvasRenderingContext2D;

export function rect(c: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  c.fillStyle = colour;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function dot(c: Ctx, x: number, y: number, colour: string): void {
  c.fillStyle = colour;
  c.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** A filled pixel disc. */
export function disc(c: Ctx, cx: number, cy: number, r: number, colour: string): void {
  c.fillStyle = colour;
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)) + 0.35);
    c.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/** A one-pixel ring. */
export function ring(c: Ctx, cx: number, cy: number, r: number, colour: string): void {
  c.fillStyle = colour;
  const steps = Math.max(16, Math.ceil(r * 8));
  for (let index = 0; index < steps; index += 1) {
    const a = (index / steps) * Math.PI * 2;
    c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
  }
}

/** A pixel line (Bresenham). `dash`: on, off lengths. */
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, colour: string, dash?: [number, number]): void {
  // A NaN or infinite end never reaches the other: the loop below would not stop.
  if (!Number.isFinite(x0 + y0 + x1 + y1)) return;
  c.fillStyle = colour;
  let x = Math.round(x0);
  let y = Math.round(y0);
  const xe = Math.round(x1);
  const ye = Math.round(y1);
  const dx = Math.abs(xe - x);
  const dy = -Math.abs(ye - y);
  const sx = x < xe ? 1 : -1;
  const sy = y < ye ? 1 : -1;
  let error = dx + dy;
  let step = 0;
  for (;;) {
    if (!dash || step % (dash[0] + dash[1]) < dash[0]) c.fillRect(x, y, 1, 1);
    step += 1;
    if (x === xe && y === ye) break;
    const e2 = 2 * error;
    if (e2 >= dy) {
      error += dy;
      x += sx;
    }
    if (e2 <= dx) {
      error += dx;
      y += sy;
    }
  }
}

/** A cream card with a dark border and a hard shadow, `w`×`h` with the shadow inside. */
export function card(c: Ctx, x: number, y: number, w: number, h: number, fill = CREAM): void {
  rect(c, x + 2, y + 2, w - 2, h - 2, 'rgba(30,24,20,0.6)');
  rect(c, x, y, w - 2, h - 2, INK);
  rect(c, x + 1, y + 1, w - 4, h - 4, fill);
}

/** A screw head: a small metal disc with a slot. */
export function screw(c: Ctx, cx: number, cy: number): void {
  disc(c, cx, cy, 2, METAL_DARK);
  disc(c, cx, cy, 1, METAL);
  dot(c, cx - 1, cy + 1, METAL_DARK);
  dot(c, cx + 1, cy - 1, METAL_DARK);
}

/** A small hash, 0..1, for paper speckle and worn edges. */
export function hash2(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A canvas of its own size, for drawing that is then stamped (rotated, say) onto another. */
export function scratch(w: number, h: number): { canvas: HTMLCanvasElement; c: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return { canvas, c };
}

/** Draws `source` centred at (cx, cy), turned by `angle` radians, pixel for pixel (no smoothing). */
export function stampRotated(c: Ctx, source: HTMLCanvasElement, cx: number, cy: number, angle: number, alpha = 1): void {
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = alpha;
  c.translate(Math.round(cx), Math.round(cy));
  c.rotate(angle);
  c.drawImage(source, -Math.round(source.width / 2), -Math.round(source.height / 2));
  c.restore();
}

/** The aircraft seen from above, a high wing, nose up, 13 by 13: the paper map's and the corner sketch's. */
export function planeTop(): HTMLCanvasElement {
  const { canvas, c } = scratch(13, 13);
  rect(c, 6, 1, 1, 10, INK);
  rect(c, 1, 4, 11, 2, INK);
  rect(c, 4, 10, 5, 1, INK);
  rect(c, 6, 2, 1, 8, YELLOW);
  rect(c, 2, 4, 9, 1, YELLOW);
  return canvas;
}

/** A heading turned to the 16 steps the plane icon is drawn at: radians, clockwise on screen with north up. */
export function compassStep(heading: number): number {
  return Math.round((-heading * 8) / Math.PI) * (Math.PI / 8);
}

/** The hand cursor over what can be clicked, in pixel art, as a CSS cursor value. */
export function handCursor(): string {
  const rows = [
    '     ##         ',
    '    #..#        ',
    '    #..#        ',
    '    #..#        ',
    '    #..###      ',
    '    #..#..###   ',
    ' ## #..#..#..## ',
    '#..##.......#.# ',
    '#...#.........# ',
    ' #............# ',
    '  #...........# ',
    '  #..........#  ',
    '   #.........#  ',
    '    #.......#   ',
    '    #########   ',
    '                ',
  ];
  const { canvas, c } = scratch(32, 32);
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === '#') rect(c, x * 2, y * 2, 2, 2, INK);
      if (char === '.') rect(c, x * 2, y * 2, 2, 2, CREAM);
    });
  });
  return `url(${canvas.toDataURL()}) 10 2, pointer`;
}
