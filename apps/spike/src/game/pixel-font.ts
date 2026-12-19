/**
 * The HUD's bitmap font, made here in code: capitals 5 × 7, the digits and
 * the signs the cockpit needs, and the Portuguese accents drawn over the
 * capital they sit on. Lower case is written as capitals. No font file, so no
 * licence to record and nothing to load.
 *
 * Coordinates are canvas pixels at the HUD's own scale (one font pixel is one
 * canvas pixel); the canvas is shown enlarged, `image-rendering: pixelated`.
 */
import { KEY_RED, markSegments } from './key-marks';

const G: Record<string, readonly string[]> = {
  A: [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
  B: ['#### ', '#   #', '#   #', '#### ', '#   #', '#   #', '#### '],
  C: [' ### ', '#   #', '#    ', '#    ', '#    ', '#   #', ' ### '],
  D: ['#### ', '#   #', '#   #', '#   #', '#   #', '#   #', '#### '],
  E: ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#####'],
  F: ['#####', '#    ', '#    ', '#### ', '#    ', '#    ', '#    '],
  G: [' ### ', '#   #', '#    ', '# ###', '#   #', '#   #', ' ####'],
  H: ['#   #', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
  I: ['###', ' # ', ' # ', ' # ', ' # ', ' # ', '###'],
  J: ['  ###', '   # ', '   # ', '   # ', '   # ', '#  # ', ' ##  '],
  K: ['#   #', '#  # ', '# #  ', '##   ', '# #  ', '#  # ', '#   #'],
  L: ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
  M: ['#   #', '## ##', '# # #', '# # #', '#   #', '#   #', '#   #'],
  N: ['#   #', '##  #', '# # #', '#  ##', '#   #', '#   #', '#   #'],
  O: [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  P: ['#### ', '#   #', '#   #', '#### ', '#    ', '#    ', '#    '],
  Q: [' ### ', '#   #', '#   #', '#   #', '# # #', '#  # ', ' ## #'],
  R: ['#### ', '#   #', '#   #', '#### ', '# #  ', '#  # ', '#   #'],
  S: [' ####', '#    ', '#    ', ' ### ', '    #', '    #', '#### '],
  T: ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '],
  U: ['#   #', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  V: ['#   #', '#   #', '#   #', '#   #', '#   #', ' # # ', '  #  '],
  W: ['#   #', '#   #', '#   #', '# # #', '# # #', '# # #', ' # # '],
  X: ['#   #', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '#   #'],
  Y: ['#   #', '#   #', ' # # ', '  #  ', '  #  ', '  #  ', '  #  '],
  Z: ['#####', '    #', '   # ', '  #  ', ' #   ', '#    ', '#####'],
  '0': [' ### ', '#   #', '#  ##', '# # #', '##  #', '#   #', ' ### '],
  '1': [' # ', '## ', ' # ', ' # ', ' # ', ' # ', '###'],
  '2': [' ### ', '#   #', '    #', '   # ', '  #  ', ' #   ', '#####'],
  '3': ['#####', '   # ', '  #  ', '   # ', '    #', '#   #', ' ### '],
  '4': ['   # ', '  ## ', ' # # ', '#  # ', '#####', '   # ', '   # '],
  '5': ['#####', '#    ', '#### ', '    #', '    #', '#   #', ' ### '],
  '6': ['  ## ', ' #   ', '#    ', '#### ', '#   #', '#   #', ' ### '],
  '7': ['#####', '    #', '   # ', '  #  ', ' #   ', ' #   ', ' #   '],
  '8': [' ### ', '#   #', '#   #', ' ### ', '#   #', '#   #', ' ### '],
  '9': [' ### ', '#   #', '#   #', ' ####', '    #', '   # ', ' ##  '],
  ' ': ['   ', '   ', '   ', '   ', '   ', '   ', '   '],
  '.': ['  ', '  ', '  ', '  ', '  ', '##', '##'],
  ',': ['  ', '  ', '  ', '  ', '  ', ' #', '# '],
  ':': [' ', '#', '#', ' ', '#', '#', ' '],
  '·': ['   ', '   ', '   ', ' # ', '   ', '   ', '   '],
  '-': ['   ', '   ', '   ', '###', '   ', '   ', '   '],
  '+': ['     ', '  #  ', '  #  ', '#####', '  #  ', '  #  ', '     '],
  '/': ['    #', '    #', '   # ', '  #  ', ' #   ', '#    ', '#    '],
  '%': ['##   ', '##  #', '   # ', '  #  ', ' #   ', '#  ##', '   ##'],
  $: ['  #  ', ' ####', '# #  ', ' ### ', '  # #', '#### ', '  #  '],
  '°': [' # ', '# #', ' # ', '   ', '   ', '   ', '   '],
  '!': ['#', '#', '#', '#', '#', ' ', '#'],
  '?': [' ### ', '#   #', '    #', '   # ', '  #  ', '     ', '  #  '],
  '@': [' ### ', '#   #', '# ###', '# # #', '# ###', '#    ', ' ####'],
  '(': [' #', '# ', '# ', '# ', '# ', '# ', ' #'],
  ')': ['# ', ' #', ' #', ' #', ' #', ' #', '# '],
  "'": ['#', '#', ' ', ' ', ' ', ' ', ' '],
  '>': ['#   ', ' #  ', '  # ', '   #', '  # ', ' #  ', '#   '],
  '<': ['   #', '  # ', ' #  ', '#   ', ' #  ', '  # ', '   #'],
  // The stars of the name in town (game/reputation.ts): one earned, one still to earn.
  '★': ['  #  ', '  #  ', '#####', ' ### ', ' ### ', '## ##', '#   #'],
  '☆': ['  #  ', ' # # ', '## ##', ' #  #', ' # # ', '## ##', '#   #'],
};

/** The marks over a capital, two rows, centred on a 5-wide letter. */
const MARKS: Record<string, readonly string[]> = {
  acute: ['   # ', '  #  '],
  grave: [' #   ', '  #  '],
  circumflex: ['  #  ', ' # # '],
  tilde: [' ## #', '#  # '],
};

const ACCENTS: Record<string, readonly [string, string]> = {
  Á: ['A', 'acute'],
  À: ['A', 'grave'],
  Â: ['A', 'circumflex'],
  Ã: ['A', 'tilde'],
  É: ['E', 'acute'],
  Ê: ['E', 'circumflex'],
  Í: ['I', 'acute'],
  Ó: ['O', 'acute'],
  Ô: ['O', 'circumflex'],
  Õ: ['O', 'tilde'],
  Ú: ['U', 'acute'],
};

/** Rows of a glyph start at the cap line; the font is 7 high, 2 more over it for the accents. */
export const FONT_HEIGHT = 7;
/** A line of text, accents and the gap included. */
export const LINE_HEIGHT = 10;

function glyphOf(char: string): readonly string[] {
  return G[char] ?? G['?']!;
}

function widthOf(char: string): number {
  if (char === 'Ç') return 5;
  const accented = ACCENTS[char];
  return glyphOf(accented ? accented[0] : char)[0]!.length;
}

/** Text width in pixels, one pixel between letters; a key (`{k:...}`, key-marks.ts) is a pixel wider a letter, for its bold. */
export function textWidth(text: string): number {
  let width = 0;
  for (const segment of markSegments(text)) {
    for (const char of segment.text.toLocaleUpperCase('pt-BR')) width += widthOf(char) + 1 + (segment.key ? 1 : 0);
  }
  return Math.max(0, width - 1);
}

function stamp(ctx: CanvasRenderingContext2D, rows: readonly string[], x: number, y: number, dx = 0): void {
  for (let row = 0; row < rows.length; row += 1) {
    const line = rows[row]!;
    let run = -1;
    for (let col = 0; col <= line.length; col += 1) {
      const on = line[col] === '#';
      if (on && run < 0) run = col;
      if (!on && run >= 0) {
        ctx.fillRect(x + dx + run, y + row, col - run, 1);
        run = -1;
      }
    }
  }
}

function drawChar(ctx: CanvasRenderingContext2D, char: string, at: number, top: number): void {
  if (char === 'Ç') {
    stamp(ctx, G.C!, at, top);
    ctx.fillRect(at + 2, top + 7, 1, 1);
    ctx.fillRect(at + 1, top + 8, 2, 1);
    return;
  }
  const accented = ACCENTS[char];
  if (accented) {
    const base = glyphOf(accented[0]);
    stamp(ctx, base, at, top);
    stamp(ctx, MARKS[accented[1]]!, at, top - 2, base[0]!.length === 3 ? -1 : 0);
  } else {
    stamp(ctx, glyphOf(char), at, top);
  }
}

/**
 * Writes `text` with its cap line at `y` (accents go two pixels above it).
 * `align`: where `x` is, the left edge, the middle or the right edge.
 */
export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  colour: string,
  align: 'left' | 'center' | 'right' = 'left',
): number {
  const width = textWidth(text);
  let at = Math.round(align === 'center' ? x - width / 2 : align === 'right' ? x - width : x);
  const top = Math.round(y);
  for (const segment of markSegments(text)) {
    // A key: red, and bold, drawn twice a pixel apart.
    ctx.fillStyle = segment.key ? KEY_RED : colour;
    for (const char of segment.text.toLocaleUpperCase('pt-BR')) {
      drawChar(ctx, char, at, top);
      if (segment.key) drawChar(ctx, char, at + 1, top);
      at += widthOf(char) + 1 + (segment.key ? 1 : 0);
    }
  }
  return width;
}

let zoomScratch: HTMLCanvasElement | null = null;

/**
 * `text` in this font `zoom` times over, crisp, its cap line at `y` as drawText's: drawn once at 1x on a
 * scratch canvas (room for the accents over the caps and the cedilla under), then copied up unsmoothed.
 */
export function drawTextZoomed(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, zoom: number): void {
  const w = textWidth(text) + 2;
  const h = LINE_HEIGHT + 1;
  zoomScratch ??= document.createElement('canvas');
  if (zoomScratch.width < w || zoomScratch.height < h) {
    zoomScratch.width = Math.max(zoomScratch.width, w);
    zoomScratch.height = Math.max(zoomScratch.height, h);
  }
  const z = zoomScratch.getContext('2d')!;
  z.clearRect(0, 0, zoomScratch.width, zoomScratch.height);
  // The cap line two rows down, so the accents over it are kept.
  drawText(z, text, 0, 2, colour);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(zoomScratch, 0, 0, w, h, x, y - 2 * zoom, w * zoom, h * zoom);
}
