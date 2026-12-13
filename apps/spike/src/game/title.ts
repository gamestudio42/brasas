/**
 * The title screen, before the hangar: the owner's logo (public/hud/logo.png,
 * by scripts/hud-logo.py) on dark, and under it either CLICK TO START or,
 * with a game saved, CONTINUE (the latest save) and NEW GAME. The click is
 * also the gesture the browser wants before it lets the sound start.
 *
 * Drawn on a 640x360 canvas at a whole factor, like the hangar.
 */
import { drawText } from './pixel-font';
import { CREAM, OCHRE, handCursor, scratch, type Ctx } from './pixel-draw';
import { WIDE_H, onSheet, wideButton } from './ui-sheet';
import { VERSION } from '../env';

const W = 640;
const H = 360;
const LOGO = { x: 32, y: 44, w: 576, h: 192 };

export interface TitleDeps {
  /** Something saved to go on with: its words for the button. */
  saved(): string | null;
  /** Off it goes: `continued` picks the latest save. */
  start(continued: boolean): void;
  /** CONFIGURAÇÕES: the clipboard's MENU over the title (owner, 13/12). */
  settings(): void;
}

type Button = { id: 'continuar' | 'novo' | 'comecar' | 'ajustes'; label: string; x: number; y: number; w: number; h: number };

export class TitleScreen {
  private readonly root = document.createElement('div');
  private readonly canvas: HTMLCanvasElement;
  private readonly c: Ctx;
  private logo: HTMLImageElement | null = null;
  private buttons: Button[] = [];
  private hover: Button['id'] | null = null;
  private saved: string | null = null;
  private time = 0;
  private blinkOn = true;
  open = false;

  constructor(private readonly deps: TitleDeps) {
    this.root.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#000;z-index:30;';
    const { canvas, c } = scratch(W, H);
    canvas.className = 'px';
    this.canvas = canvas;
    this.c = c;
    this.root.appendChild(canvas);
    document.body.appendChild(this.root);
    // The buttons are the clipboard's (public/hud/botoes.png): drawn again when the sheet comes.
    onSheet(() => {
      if (this.open) this.draw();
    });
    const image = new Image();
    image.onload = () => {
      this.logo = image;
      if (this.open) this.draw();
    };
    image.src = 'hud/logo.png';
    canvas.addEventListener('pointermove', (event) => {
      const id = this.buttonAt(event)?.id ?? null;
      if (id !== this.hover) {
        this.hover = id;
        canvas.style.cursor = id ? handCursor() : 'default';
        this.draw();
      }
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const button = this.buttonAt(event) ?? (this.saved ? null : this.buttons[0]);
      if (this.settingsOpen()) return;
      if (button) this.choose(button.id);
    });
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.open || this.settingsOpen() || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.choose(this.saved ? 'continuar' : 'comecar');
      },
      true,
    );
    window.addEventListener('resize', () => this.layout());
  }

  show(): void {
    this.open = true;
    this.saved = this.deps.saved();
    const y = 270;
    this.buttons = this.saved
      ? [
          { id: 'continuar', label: 'CONTINUAR', x: 150, y, w: 150, h: 24 },
          { id: 'novo', label: 'NOVO JOGO', x: 340, y, w: 150, h: 24 },
        ]
      : [{ id: 'comecar', label: 'CLIQUE PARA COMEÇAR', x: 220, y, w: 200, h: 24 }];
    // Under them, the settings: the volumes and the MENU's other rows, before playing.
    this.buttons.push({ id: 'ajustes', label: 'CONFIGURAÇÕES', x: 245, y: 310, w: 150, h: 24 });
    this.root.style.display = 'grid';
    this.layout();
    this.draw();
  }

  /** What a click on a button does (the tests call it too). */
  choose(id: Button['id']): void {
    if (!this.open) return;
    if (id === 'ajustes') {
      this.deps.settings();
      return;
    }
    this.open = false;
    this.root.style.display = 'none';
    this.deps.start(id === 'continuar');
  }

  /** Set by the game: whether the settings board is over the title (it takes the clicks). */
  settingsOpen: () => boolean = () => false;

  /** The prompt blinks while nothing is saved. */
  update(dt: number): void {
    if (!this.open || this.saved) return;
    this.time += dt;
    const on = this.time % 1.2 < 0.8;
    if (on !== this.blinkOn) {
      this.blinkOn = on;
      this.draw();
    }
  }

  private buttonAt(event: PointerEvent): Button | undefined {
    const box = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    const y = ((event.clientY - box.top) / box.height) * H;
    return this.buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  }

  private layout(): void {
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
    this.canvas.style.width = `${W * scale}px`;
    this.canvas.style.height = `${H * scale}px`;
  }

  private draw(): void {
    const c = this.c;
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    if (this.logo) c.drawImage(this.logo, LOGO.x, LOGO.y);
    else drawText(c, 'BRASAS', W / 2, 130, CREAM, 'center');
    for (const button of this.buttons) {
      if (button.id === 'comecar') {
        if (this.blinkOn) drawText(c, button.label, W / 2, button.y + 8, button.id === this.hover ? OCHRE : CREAM, 'center');
        continue;
      }
      wideButton(c, button.x, button.y + Math.floor((button.h - WIDE_H) / 2), button.w, button.label, button.id === this.hover ? 'hover' : 'normal');
    }
    if (this.saved) drawText(c, this.saved, W / 2, 300, OCHRE, 'center');
    // The version where the tagline was (owner, 13/12).
    drawText(c, `V${VERSION.toUpperCase()}`, W / 2, H - 18, OCHRE, 'center');
  }
}
