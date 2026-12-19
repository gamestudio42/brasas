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
import { VersionNotes } from './version-notes';
import { L, lang, switchLang, type Lang } from './lang.ts';
import { BANDS, type Difficulty } from './drift';

const W = 640;
const H = 360;
const LOGO = { x: 32, y: 44, w: 576, h: 192 };
/** The language flags, top right (owner, 15/12: "escolher a lingua tem que ser bandeirinhas"). */
const FLAG_W = 22;
const FLAG_H = 15;
const FLAGS: { id: Lang; x: number; y: number }[] = [
  { id: 'pt', x: W - 2 * FLAG_W - 22, y: 12 },
  { id: 'en', x: W - FLAG_W - 12, y: 12 },
];

export interface TitleDeps {
  /** Something saved to go on with: its words for the button. */
  saved(): string | null;
  /** Off it goes: `continued` picks the latest save. */
  start(continued: boolean): void;
  /** CONFIGURAÇÕES: the clipboard's MENU over the title (owner, 13/12). */
  settings(): void;
  /** A new game's difficulty, picked before it starts (owner, 16/12: "no novo jogo, o jogador escolher a dificuldade"). */
  pickDifficulty(difficulty: Difficulty): void;
  /** The free mode (campanha-longa, 6): the models the latest save has uncovered, or null before the first season is over. */
  free?(): { id: string; name: string }[] | null;
  /** Flies `model` at `stage`, with no money, debt or clock: nothing goes back to the campaign. */
  startFree?(model: string, stage: number): void;
}

type Button = { id: 'continuar' | 'novo' | 'comecar' | 'ajustes' | Difficulty | 'voltar' | 'livre' | `modelo:${string}` | `estagio:${number}`; label: string; x: number; y: number; w: number; h: number };

export class TitleScreen {
  private readonly root = document.createElement('div');
  private readonly canvas: HTMLCanvasElement;
  private readonly c: Ctx;
  private logo: HTMLImageElement | null = null;
  private buttons: Button[] = [];
  private hover: Button['id'] | Lang | null = null;
  private saved: string | null = null;
  private time = 0;
  private blinkOn = true;
  /** The letter of news, by the version (owner, 15/12). */
  readonly notes = new VersionNotes(lang);
  private news = false;
  private hoverEnvelope = false;
  private hoverClose = false;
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
      const at = this.pointAt(event);
      const letter = this.notes.open;
      const id = letter ? null : (this.flagAt(event)?.id ?? this.buttonAt(event)?.id ?? null);
      const envelope = !letter && this.notes.hitEnvelope(at.x, at.y);
      const close = letter && this.notes.hitClose(at.x, at.y);
      if (id !== this.hover || envelope !== this.hoverEnvelope || close !== this.hoverClose) {
        this.hover = id;
        this.hoverEnvelope = envelope;
        this.hoverClose = close;
        canvas.style.cursor = id || envelope || close ? handCursor() : 'default';
        canvas.title = envelope ? this.notes.tip() : '';
        this.draw();
      }
    });
    canvas.addEventListener(
      'wheel',
      (event) => {
        if (!this.notes.open) return;
        event.preventDefault();
        this.notes.wheel(event.deltaY);
        this.draw();
      },
      { passive: false },
    );
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.settingsOpen()) return;
      // The letter of news: open, it takes every click (X or outside the paper closes it).
      const at = this.pointAt(event);
      if (this.notes.open) {
        if (this.notes.hitClose(at.x, at.y) || !this.notes.hitPage(at.x, at.y)) this.closeNotes();
        return;
      }
      if (this.notes.hitEnvelope(at.x, at.y)) {
        this.openNotes();
        return;
      }
      const flag = this.flagAt(event);
      if (flag) {
        switchLang(flag.id);
        return;
      }
      const button = this.buttonAt(event) ?? (this.saved || this.picking ? null : this.buttons[0]);
      if (button) this.choose(button.id);
    });
    window.addEventListener(
      'keydown',
      (event) => {
        if (this.open && this.notes.open) {
          if (this.notes.key(event.key)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!this.notes.open) this.closeNotes();
            else this.draw();
          }
          return;
        }
        if (this.open && this.picking && event.key === 'Escape') {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.choose('voltar');
          return;
        }
        if (!this.open || this.settingsOpen() || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.choose(this.picking ? 'pia' : this.saved ? 'continuar' : 'comecar');
      },
      true,
    );
    window.addEventListener('resize', () => this.layout());
  }

  show(): void {
    this.open = true;
    this.picking = false;
    this.saved = this.deps.saved();
    this.news = this.notes.news(this.saved !== null);
    const y = 270;
    this.buttons = this.saved
      ? [
          { id: 'continuar', label: L('CONTINUAR', 'CONTINUE'), x: 150, y, w: 150, h: 24 },
          { id: 'novo', label: L('NOVO JOGO', 'NEW GAME'), x: 340, y, w: 150, h: 24 },
        ]
      : [{ id: 'comecar', label: L('CLIQUE PARA COMEÇAR', 'CLICK TO START'), x: 220, y, w: 200, h: 24 }];
    // Under them, the settings: the volumes and the MENU's other rows, before playing.
    // Beside them, once the first season is over, the free mode (campanha-longa, 6).
    if (this.deps.free?.()) {
      this.buttons.push({ id: 'ajustes', label: L('CONFIGURAÇÕES', 'SETTINGS'), x: 150, y: 310, w: 150, h: 24 });
      this.buttons.push({ id: 'livre', label: L('MODO LIVRE', 'FREE MODE'), x: 340, y: 310, w: 150, h: 24 });
    } else this.buttons.push({ id: 'ajustes', label: L('CONFIGURAÇÕES', 'SETTINGS'), x: 245, y: 310, w: 150, h: 24 });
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
    // A new game: first the difficulty, PIÁ or PILOTO (VOLTAR goes back to the title's buttons).
    if (id === 'novo' || id === 'comecar') {
      this.pickDifficulty();
      return;
    }
    if (id === 'voltar') {
      this.show();
      return;
    }
    // The free mode: the plane, then how worn it is.
    if (id === 'livre') {
      this.pickFree();
      return;
    }
    if (id.startsWith('modelo:')) {
      this.freeModel = id.slice(7);
      this.pickStage();
      return;
    }
    if (id.startsWith('estagio:')) {
      this.open = false;
      this.root.style.display = 'none';
      this.deps.startFree?.(this.freeModel, Number(id.slice(8)));
      return;
    }
    if (id === 'pia' || id === 'piloto') this.deps.pickDifficulty(id);
    this.open = false;
    this.root.style.display = 'none';
    this.deps.start(id === 'continuar');
  }

  private freeModel = 'seriema';
  /** What the free mode's row asks: the plane, or how worn (drawn over the buttons). */
  private freeAsk: string | null = null;

  private pickFree(): void {
    this.picking = true;
    this.hover = null;
    const models = this.deps.free?.() ?? [];
    const w = 140;
    const gap = 12;
    const x0 = Math.round((640 - (models.length * w + (models.length - 1) * gap)) / 2);
    this.freeAsk = L('MODO LIVRE: QUAL AVIÃO?', 'FREE MODE: WHICH PLANE?');
    this.buttons = models.map((one, n) => ({ id: `modelo:${one.id}` as const, label: one.name.replace('CARCARÁ ', ''), x: x0 + n * (w + gap), y: 270, w, h: 24 }));
    this.buttons.push({ id: 'voltar', label: L('VOLTAR', 'BACK'), x: 245, y: 313, w: 150, h: 24 });
    this.draw();
  }

  private pickStage(): void {
    this.hover = null;
    this.freeAsk = L('E O ESTADO DELE?', 'AND HOW WORN?');
    const names = [L('REGAÇADO', 'WRECKED'), L('USADO', 'USED'), L('OPERACIONAL', 'SERVICEABLE'), L('NOVO', 'NEW')];
    this.buttons = names.map((label, n) => ({ id: `estagio:${n}` as const, label, x: 32 + n * 148, y: 270, w: 132, h: 24 }));
    this.buttons.push({ id: 'voltar', label: L('VOLTAR', 'BACK'), x: 245, y: 313, w: 150, h: 24 });
    this.draw();
  }

  /** True while the new game's difficulty is being picked. */
  picking = false;

  private pickDifficulty(): void {
    this.picking = true;
    this.freeAsk = null;
    this.hover = null;
    const y = 270;
    this.buttons = [
      { id: 'pia', label: L('PIÁ', 'ROOKIE'), x: 150, y, w: 150, h: 24 },
      { id: 'piloto', label: L('PILOTO', 'PILOT'), x: 340, y, w: 150, h: 24 },
      { id: 'voltar', label: L('VOLTAR', 'BACK'), x: 245, y: 313, w: 150, h: 24 },
    ];
    this.draw();
  }

  /** Opens the letter of news (the envelope; the tests call it too). The seal goes. */
  openNotes(): void {
    if (!this.open) return;
    this.notes.show();
    this.news = false;
    this.hoverEnvelope = false;
    this.canvas.title = '';
    this.draw();
  }

  closeNotes(): void {
    this.notes.close();
    this.hoverClose = false;
    this.canvas.style.cursor = 'default';
    this.draw();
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

  private pointAt(event: PointerEvent): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
  }

  private buttonAt(event: PointerEvent): Button | undefined {
    const { x, y } = this.pointAt(event);
    return this.buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  }

  /** The flag under the pointer, with a little room around it. */
  private flagAt(event: PointerEvent): (typeof FLAGS)[number] | undefined {
    const { x, y } = this.pointAt(event);
    return FLAGS.find((f) => x >= f.x - 3 && x < f.x + FLAG_W + 3 && y >= f.y - 3 && y < f.y + FLAG_H + 3);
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
    if (this.picking) {
      drawText(c, this.freeAsk ?? L('ESCOLHA A DIFICULDADE', 'PICK THE DIFFICULTY'), W / 2, 252, CREAM, 'center');
      // What each one is, under its button.
      const band = (d: Difficulty): string => `${BANDS[d][0]}-${BANDS[d][1]} M`;
      if (!this.freeAsk) {
        drawText(c, L(`ARCOS NO AR · VERDE ${band('pia')}`, `ARCHES IN THE AIR · GREEN ${band('pia')}`), 225, 300, OCHRE, 'center');
        drawText(c, L(`SEM ARCOS · VERDE ${band('piloto')}`, `NO ARCHES · GREEN ${band('piloto')}`), 415, 300, OCHRE, 'center');
      }
    } else if (this.saved) drawText(c, this.saved, W / 2, 300, OCHRE, 'center');
    for (const flag of FLAGS) drawFlag(c, flag.id, flag.x, flag.y, flag.id === lang() ? 'on' : flag.id === this.hover ? 'hover' : 'off');
    // The version where the tagline was (owner, 13/12).
    drawText(c, `V${VERSION.toUpperCase()}`, W / 2, H - 18, OCHRE, 'center');
    // Next to it, the envelope with the letter of news; over everything, the letter when open.
    this.notes.drawEnvelope(c, this.hoverEnvelope, this.news);
    if (this.notes.open) this.notes.draw(c, this.hoverClose ? 'hover' : 'normal');
  }
}

/**
 * A flag in pixels: Brazil's (green, the yellow diamond, the blue globe) or the
 * United States' (owner, 15/12: the American one for English). The language in
 * use has a cream frame; the other is dimmed until the pointer is on it.
 */
function drawFlag(c: Ctx, id: Lang, x: number, y: number, state: 'on' | 'hover' | 'off'): void {
  c.save();
  if (id === 'pt') {
    c.fillStyle = '#1f8f3a';
    c.fillRect(x, y, FLAG_W, FLAG_H);
    c.fillStyle = '#f2c714';
    const cx = x + FLAG_W / 2;
    const cy = y + Math.floor(FLAG_H / 2);
    for (let row = 0; row < FLAG_H - 4; row += 1) {
      const dy = row - Math.floor((FLAG_H - 4) / 2);
      const half = Math.round((FLAG_W / 2 - 2) * (1 - Math.abs(dy) / ((FLAG_H - 4) / 2 + 0.5)));
      if (half > 0) c.fillRect(cx - half, cy + dy, half * 2, 1);
    }
    c.fillStyle = '#1d3f8f';
    c.fillRect(cx - 3, cy - 3, 6, 7);
    c.fillRect(cx - 4, cy - 2, 8, 5);
    c.fillStyle = '#f0e2be';
    c.fillRect(cx - 4, cy, 8, 1);
  } else {
    for (let row = 0; row < FLAG_H; row += 1) {
      c.fillStyle = Math.floor(row / 2) % 2 === 0 ? '#b5302a' : '#f0e2be';
      c.fillRect(x, y + row, FLAG_W, 1);
    }
    c.fillStyle = '#25336e';
    c.fillRect(x, y, 10, 8);
    c.fillStyle = '#f0e2be';
    for (let sy = 1; sy < 8; sy += 2) for (let sx = 1 + ((sy >> 1) % 2); sx < 10; sx += 2) c.fillRect(x + sx, y + sy, 1, 1);
  }
  if (state === 'off') {
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillRect(x, y, FLAG_W, FLAG_H);
  }
  if (state !== 'off') {
    c.fillStyle = state === 'on' ? CREAM : OCHRE;
    c.fillRect(x - 2, y - 2, FLAG_W + 4, 1);
    c.fillRect(x - 2, y + FLAG_H + 1, FLAG_W + 4, 1);
    c.fillRect(x - 2, y - 2, 1, FLAG_H + 4);
    c.fillRect(x + FLAG_W + 1, y - 2, 1, FLAG_H + 4);
  }
  c.restore();
}
