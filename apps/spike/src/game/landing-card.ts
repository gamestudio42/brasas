/**
 * The touchdown's verdict, stamped big for a moment over the view: POUSO
 * MACIO, FIRME, DURO or QUICOU, in the HUD's pixels, a little crooked as a
 * rubber stamp is.
 */
import { CREAM, GREEN, INK, OCHRE, RED, rect } from './pixel-draw';
import { drawText, textWidth } from './pixel-font';
import { L } from './lang.ts';

export type Touch = 'macio' | 'firme' | 'duro' | 'quicou';

/** The touch by the sink at touchdown, m/s (ground.ts: under 2.5 rolls, over it bounces). */
export function touchOf(sink: number): Touch {
  if (sink < 1.2) return 'macio';
  if (sink < 2) return 'firme';
  return 'duro';
}

const WORDS: Record<Touch, { text: string; colour: string }> = {
  macio: { text: L('POUSO MACIO', 'SOFT LANDING'), colour: GREEN },
  firme: { text: L('POUSO FIRME', 'FIRM LANDING'), colour: OCHRE },
  duro: { text: L('POUSO DURO', 'HARD LANDING'), colour: RED },
  quicou: { text: L('QUICOU!', 'BOUNCED!'), colour: RED },
};

const W = 160;
const H = 36;

export class LandingCard {
  private canvas: HTMLCanvasElement;
  private left = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.canvas.style.cssText = 'position:fixed;left:50%;top:22%;image-rendering:pixelated;pointer-events:none;display:none;z-index:7;transform-origin:center;';
    document.body.appendChild(this.canvas);
  }

  resize(scale: number): void {
    this.canvas.style.width = `${W * scale}px`;
    this.canvas.style.height = `${H * scale}px`;
    this.canvas.style.marginLeft = `${(-W * scale) / 2}px`;
  }

  show(touch: Touch, detail = ''): void {
    const { text, colour } = WORDS[touch];
    const c = this.canvas.getContext('2d')!;
    c.clearRect(0, 0, W, H);
    rect(c, 0, 0, W, H, colour);
    rect(c, 2, 2, W - 4, H - 4, CREAM);
    rect(c, 3, 3, W - 6, H - 6, colour);
    rect(c, 4, 4, W - 8, H - 8, CREAM);
    // The word at twice the font's size.
    const small = document.createElement('canvas');
    small.width = textWidth(text);
    small.height = 9;
    drawText(small.getContext('2d')!, text, 0, 2, colour);
    c.imageSmoothingEnabled = false;
    c.drawImage(small, Math.round((W - small.width * 2) / 2), detail ? 6 : 9, small.width * 2, 18);
    if (detail) drawText(c, detail, W / 2, 26, INK, 'center');
    this.canvas.style.transform = `rotate(${touch === 'macio' ? -4 : -7}deg)`;
    this.canvas.style.display = 'block';
    this.left = 2.6;
  }

  update(dt: number): void {
    if (this.left <= 0) return;
    this.left -= dt;
    this.canvas.style.opacity = `${Math.min(1, this.left / 0.5)}`;
    if (this.left <= 0) this.canvas.style.display = 'none';
  }
}
