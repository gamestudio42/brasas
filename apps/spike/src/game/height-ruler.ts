/**
 * The boom's height, beside the aim: a small vertical rule, 0 to 20 m over the
 * crop, the working band (drift.ts, IDEAL_LOW..IDEAL_HIGH) in green and a
 * little aircraft where the boom is now. It shows only when it matters: low
 * (under 30 m) or with the boom open, in the air. `heightTone` is the same
 * reading for the panel's lamp.
 */
import { IDEAL_HIGH, IDEAL_LOW } from './drift';
import { CREAM, GREEN, INK, OCHRE, RED, YELLOW, rect } from './pixel-draw';
import { drawText } from './pixel-font';

/** Over this, m, the rule hides (unless the boom is open). */
export const RULER_TOP = 30;
/** The rule's own scale, m: as the work order's (0 to 20), so the band reads the same. */
const SCALE = 20;
const W = 26;
const H = 84;
const BAR = { x: 4, y: 4, w: 6, h: 64 };

export type HeightTone = 'off' | 'green' | 'yellow' | 'red';

/** The lamp's reading of the boom's height: green in the band, yellow near it, red far off it. */
export function heightTone(height: number, inAir: boolean): HeightTone {
  if (!inAir || height > RULER_TOP) return 'off';
  if (height >= IDEAL_LOW && height <= IDEAL_HIGH) return 'green';
  if (height >= IDEAL_LOW - 1.5 && height <= IDEAL_HIGH + 5) return 'yellow';
  return 'red';
}

export class HeightRuler {
  readonly canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private key = '';
  private scale = 2;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.canvas.style.cssText = 'position:fixed;image-rendering:pixelated;pointer-events:none;display:none;z-index:6;';
    this.c = this.canvas.getContext('2d')!;
    document.body.appendChild(this.canvas);
  }

  resize(scale: number): void {
    this.scale = scale;
    this.canvas.style.width = `${W * scale}px`;
    this.canvas.style.height = `${H * scale}px`;
    this.key = '';
  }

  /** Out of sight (the clipboard over the view). */
  hide(): void {
    this.canvas.style.display = 'none';
  }

  /** `x`, `y`: the aim circle's centre on the screen, CSS px. */
  update(height: number, inAir: boolean, boomOpen: boolean, x: number, y: number, aimShown: boolean): void {
    const shown = aimShown && inAir && (height < RULER_TOP || boomOpen);
    this.canvas.style.display = shown ? 'block' : 'none';
    if (!shown) return;
    // Left of the aim: the landing gauge takes its right.
    this.canvas.style.left = `${Math.round(x - (34 + W) * this.scale)}px`;
    this.canvas.style.top = `${Math.round(y - (H / 2) * this.scale)}px`;
    const metres = Math.max(0, Math.min(SCALE, height));
    const key = `${IDEAL_LOW}|${Math.round(metres * 2)}|${heightTone(height, inAir)}`;
    if (key === this.key) return;
    this.key = key;
    this.draw(metres, height);
  }

  private draw(metres: number, height: number): void {
    const c = this.c;
    c.clearRect(0, 0, W, H);
    // A card, as the landing gauge's: it reads over sky and crop alike.
    rect(c, 0, 0, W, H, INK);
    rect(c, 1, 1, W - 2, H - 2, CREAM);
    const yOf = (m: number): number => BAR.y + BAR.h - 1 - Math.round(((BAR.h - 2) * m) / SCALE);
    rect(c, BAR.x, BAR.y, BAR.w, BAR.h, INK);
    const band = (from: number, to: number, colour: string): void => {
      const top = yOf(to);
      rect(c, BAR.x + 1, top, BAR.w - 2, Math.max(1, yOf(from) - top), colour);
    };
    band(0, IDEAL_LOW - 1.5, RED);
    band(IDEAL_LOW - 1.5, IDEAL_LOW, OCHRE);
    band(IDEAL_LOW, IDEAL_HIGH, GREEN);
    band(IDEAL_HIGH, IDEAL_HIGH + 5, OCHRE);
    band(IDEAL_HIGH + 5, 15, '#e9dcb8');
    band(15, SCALE, RED);
    // Every 5 m, a tick on the right.
    for (let m = 5; m < SCALE; m += 5) rect(c, BAR.x + BAR.w, yOf(m), 2, 1, INK);
    // The aircraft: a little side view where the boom is.
    const py = yOf(metres);
    const tone = heightTone(height, true);
    const body = tone === 'green' ? GREEN : tone === 'yellow' ? YELLOW : RED;
    rect(c, BAR.x + BAR.w + 1, py - 2, 9, 5, INK);
    rect(c, BAR.x + BAR.w + 2, py - 1, 7, 3, body);
    rect(c, BAR.x + BAR.w + 8, py - 4, 2, 3, INK);
    rect(c, BAR.x + BAR.w, py, 2, 1, INK);
    // The metres, under the rule.
    drawText(c, height > SCALE ? `+${SCALE}` : `${Math.round(height)} M`, W / 2, BAR.y + BAR.h + 5, INK, 'center');
  }
}
