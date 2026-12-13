/**
 * Where a block of text sits in a box, centred on what the eye reads (owner, 13/12: "centralize bem
 * esses textos verticalmente"). Pure, so the tests hold it.
 *
 * A block of `lines` lines, `step` apart, is as tall as (lines - 1) x step + `cap`: the cap height
 * of the last line, without the gap after it and without the font's empty space below. Accents above
 * the caps and the cedilla's tail below are left out, as type is centred. The block's top (its first
 * cap line) goes so that block sits in the middle of the area, rounded to a whole pixel.
 */
export function blockTop(areaTop: number, areaHeight: number, lines: number, step: number, cap: number): number {
  if (lines <= 0) return areaTop;
  const block = (lines - 1) * step + cap;
  return areaTop + Math.round((areaHeight - block) / 2);
}

/** The small font (pixel-font.ts): its caps are 7 high; accents take 2 rows over them, the cedilla 1 under. */
export const SMALL_CAP = 7;
export const SMALL_ABOVE = 2;
