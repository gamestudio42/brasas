/**
 * The cockpit in pixel art, over the 3D in the cockpit camera: the
 * windscreen's frame (public/hud/cabine-canopi.png, 704x307), the gloved hand
 * on the stick (cabine-mao.png, 96x128) and, looking sideways, the door with
 * its window (cabine-lateral.png, 640x360), all from the owner's art by
 * scripts/hud-cabine.py. Order: the 3D, the frame and the sides, the panel
 * and the HUD, and the hand over all of them, in front view only: as the head
 * turns away it drops out of sight. Neither layer takes a click.
 *
 * Free look (C) moves the layers against the view, in whole art pixels so the
 * edges never shimmer: the frame up to 32 px, the hand a third of that. From
 * 50 to 70 degrees of turn the frame slides away and the side slides in; the
 * look stops at 110 degrees across and 20 up or down (cockpit.ts and main.ts
 * clamp it).
 */
const CANOPY = { w: 704, h: 307, margin: 32, marginY: 12 };
const SIDE = { w: 640, h: 360 };
const HAND = { w: 96, h: 128 };
export const CABIN_YAW = (110 * Math.PI) / 180;
export const CABIN_PITCH = (20 * Math.PI) / 180;
const SLIDE_FROM = (50 * Math.PI) / 180;
const SLIDE_TO = (70 * Math.PI) / 180;

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface CabinView {
  /** Free look, radians: yaw positive to the left, pitch positive up. */
  yaw: number;
  pitch: number;
  /** The stick, about -1..1 each way. */
  stickRoll: number;
  stickPitch: number;
  /** The whole factor the HUD is drawn at, and the panel's height in art pixels. */
  scale: number;
  panelHeight: number;
}

export class Cabin {
  readonly canvas = document.createElement('canvas');
  /** The hand, over the panel (z-index 4, the panel is 3). */
  readonly handCanvas = document.createElement('canvas');
  private readonly c: CanvasRenderingContext2D;
  private readonly hc: CanvasRenderingContext2D;
  private readonly art: { canopy: HTMLImageElement | null; side: HTMLImageElement | null; hand: HTMLImageElement | null } = { canopy: null, side: null, hand: null };
  private key = '';
  visible = false;

  constructor() {
    this.canvas.className = 'px';
    this.canvas.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;image-rendering:pixelated;display:none;';
    this.c = this.canvas.getContext('2d')!;
    this.handCanvas.className = 'px';
    this.handCanvas.style.cssText = 'left:0;top:0;pointer-events:none;display:none;z-index:4;';
    document.body.appendChild(this.handCanvas);
    this.hc = this.handCanvas.getContext('2d')!;
    const load = (src: string, put: (image: HTMLImageElement) => void): void => {
      const image = new Image();
      image.onload = () => {
        put(image);
        this.key = '';
      };
      image.src = src;
    };
    load('hud/cabine-canopi.png', (image) => (this.art.canopy = image));
    load('hud/cabine-lateral.png', (image) => (this.art.side = image));
    load('hud/cabine-mao.png', (image) => (this.art.hand = image));
  }

  /** Shown or not (the cockpit camera); redrawn only when what it shows changes. */
  update(show: boolean, view: CabinView): void {
    if (show !== this.visible) {
      this.visible = show;
      this.canvas.style.display = show ? 'block' : 'none';
      this.handCanvas.style.display = show ? 'block' : 'none';
      this.key = '';
    }
    if (!show) return;
    const s = view.scale;
    const w = Math.ceil(window.innerWidth / s);
    const h = Math.ceil(window.innerHeight / s);
    const yaw = clamp(view.yaw, -CABIN_YAW, CABIN_YAW);
    const pitch = clamp(view.pitch, -CABIN_PITCH, CABIN_PITCH);
    // How much of the front is still in view, 1 to 0, as the head turns.
    const front = 1 - smooth(SLIDE_FROM, SLIDE_TO, Math.abs(yaw));
    const dx = Math.round(clamp(yaw / SLIDE_FROM, -1, 1) * CANOPY.margin);
    const dy = Math.round((pitch / CABIN_PITCH) * CANOPY.marginY);
    const slide = Math.round((1 - front) * w) * Math.sign(yaw);
    const handX = Math.round(view.stickRoll * 8 + dx / 3);
    // Turning away, the hand drops below the screen's edge.
    const handY = Math.round(-view.stickPitch * 5 + dy / 3 + (1 - front) * (HAND.h + 16) * 1.6);
    const key = `${w}|${h}|${s}|${dx}|${dy}|${slide}|${handX}|${handY}|${!!this.art.canopy}${!!this.art.side}${!!this.art.hand}`;
    if (key === this.key) return;
    this.key = key;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.canvas.style.width = `${w * s}px`;
      this.canvas.style.height = `${h * s}px`;
      this.handCanvas.width = w;
      this.handCanvas.height = h;
      this.handCanvas.style.width = `${w * s}px`;
      this.handCanvas.style.height = `${h * s}px`;
    }
    const c = this.c;
    c.clearRect(0, 0, w, h);
    // The view above the panel; the frame's lower band goes under the panel.
    const bottom = h - view.panelHeight;
    if (front > 0 && this.art.canopy) {
      const x = Math.round((w - CANOPY.w) / 2) + dx + slide;
      // The frame's lower bar just above the panel.
      const y = bottom - CANOPY.h + 8 + dy;
      c.drawImage(this.art.canopy, x, y);
    }
    if (front < 1 && this.art.side) {
      // The side the head turned to: from that edge in; the right side is the left mirrored.
      const left = yaw > 0;
      const x = Math.round((w - SIDE.w) / 2) + (left ? -1 : 1) * Math.round(front * w);
      const y = bottom - SIDE.h + 96 + dy;
      c.save();
      if (!left) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      c.drawImage(this.art.side, left ? x : w - x - SIDE.w, y);
      c.restore();
    }
    this.hc.clearRect(0, 0, w, h);
    if (front > 0 && this.art.hand) {
      // Rising from the screen's lower edge, over the panel, right of its middle.
      const x = Math.round(w / 2 + 70) + handX + Math.round(slide * 0.5);
      const y = h - HAND.h + 14 + handY;
      this.hc.drawImage(this.art.hand, x, y);
    }
  }
}
