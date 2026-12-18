/**
 * The photo-novel: a picture and the balloons over it, one panel after the
 * other, a click or Space to go on (a click while a line types shows it all).
 *
 * A panel is a screen of the story (`screen`, 1 to 22: the art in
 * public/hud/fotonovela/tela-<nn>.png, 640 x 360 (scripts/hud-geradas.py), its top band hidden under
 * the conversation strip) or a scene drawn in code (`scene`: the tow, the hangar, the
 * sunset) until there is art. Someone speaking (`who`) gets a box in the
 * strip with their talking portrait, framed on a sky, (game/portraits.ts): Juvenal on the
 * left, the others on the right; the mouth moves while the line types out,
 * then the line's expression stays. No one speaking: a caption in the strip.
 */
import { LINE_HEIGHT, drawText, drawTextZoomed, textWidth } from './pixel-font';
import { SMALL_CAP, blockTop } from './text-layout';

/** `?balao=pixelify`: the old Pixelify Sans in the box, to compare. */
const PIXELIFY = new URLSearchParams(location.search).get('balao') === 'pixelify';
import { BIG_LINE, bigHas, bigReady, bigWidth, drawBig } from './pixel-font-big';
import { plainText, typedMarks } from './key-marks';
import { WIDE_H, onSheet, wideButton } from './ui-sheet';
import { CREAM, EARTH, INK, METAL, METAL_DARK, OCHRE, RED, YELLOW, card, disc, dot, hash2, rect, scratch, type Ctx } from './pixel-draw';
import type { SheetArea } from './story';
import { CAST, MOUTH_BOX, MOUTH_SHEETS, expressionOf, mouthAt, mouthFile, mouthFrame, mouthOver, mouthPlace, portraitFile, typedLetters, type Character, type Expression } from './portraits';
import { L } from './lang.ts';

export type Scene = 'tow' | 'hangar' | 'sunset' | 'plain' | 'night' | 'paper';
export type { Character, Expression };

export interface Panel {
  /** A screen of the story, 1 to 22 (its art, or `scene` until the art comes). */
  screen?: number;
  /** What is drawn in code, without art. */
  scene: Scene;
  /** An event's picture (public/hud/eventos/, the picture window's size, scripts/hud-geradas.py): drawn whole in place of `scene`. */
  art?: string;
  /** Short lines in the font's capitals (a balloon holds about 70 letters a line). */
  lines: string[];
  who?: Character;
  /** The face once the line is out (while it types, the mouth moves). */
  expression?: Expression;
  /** A sheet with its own art (a letter, a photo): the words go in `area`, in the 640 x 360 picture's pixels. */
  sheet?: { art: string; area: SheetArea };
  /** Someone with no portrait sheet: their face cut from the screen's art (640 x 360 pixels), shown enlarged. */
  face?: { x: number; y: number; w: number; h: number };
}

/** The screen's titles, as the placeholder names them. */
export const SCREEN_TITLES: Record<number, string> = {
  1: L('EXPULSO DE CASA', 'THROWN OUT'),
  2: L('CHEGADA', 'ARRIVAL'),
  3: L('O TESTE', 'THE TEST'),
  4: L('A SURPRESA', 'THE SURPRISE'),
  5: L('O PRIMEIRO CONTRATO', 'THE FIRST CONTRACT'),
  6: L('O PRIMEIRO VOO', 'THE FIRST FLIGHT'),
  7: L('O FERRO-VELHO', 'THE SCRAPYARD'),
  8: L('NOITE EM CASA', 'A NIGHT AT HOME'),
  9: L('O RIVAL', 'THE RIVAL'),
  10: L('AVIÃO ZERO, DÍVIDA PAGA', 'PLANE LIKE NEW, DEBT PAID'),
};

/** The canvas, in its pixels: 3 to a screen pixel on a 1920 x 1080 window. */
const W = 640;
const H = 360;
/** The PULAR INTRO button's width, page px. */
const SKIP_W = 96;
/** The notice's sheet (public/hud/folha-aviso.png): where the words start and its ruled lines' spacing (12 fit). */
const FOLHA = { x: 124, y: 80, step: 17.5, w: 404 };
const FACE = 64;
const LINE = 11;
/**
 * The picture hangs in a wooden frame: a rail on top with the screen's title
 * (it stands where the art left its flat sky-cyan band, which is cut away), thin
 * sides, and the conversation box of planks over the foot of the picture.
 */
const RAIL = 22;
const SIDE = 8;
/** The picture's window inside the frame. */
const PIC = { x: SIDE, y: RAIL, w: W - SIDE * 2, h: H - RAIL - SIDE };
/** The conversation box, over the foot of the picture. */
// 22 px taller than it was, so three lines of the doubled small font fit (owner, 13/12).
const BOX = { x: 14, y: H - SIDE - 108, w: W - 28, h: 102 };
/** The rows the art's flat band takes on top (scripts/hud-geradas.py paints them; screen 7 has a deeper one). */
const BAND_ROWS: Record<number, number> = { 7: 84 };
const BAND_DEFAULT = 62;
const WOOD = '#5e3a21';
const WOOD_LIGHT = '#a8703f';
const WOOD_DARK = '#2a180c';

export class PhotoNovel {
  private readonly root = document.createElement('div');
  private readonly canvas: HTMLCanvasElement;
  private readonly c: Ctx;
  private readonly sceneCanvas = scratch(320, 180);
  /**
   * PULAR INTRO (owner, 16/12: "já vi tantas vezes a abertura que tô com vontade de pôr um botão, pular intro"):
   * a button in the top right corner on the stories that can be skipped (play's `skippable`), the whole of it at once.
   */
  private readonly skip = scratch(SKIP_W, WIDE_H);
  private panels: Panel[] = [];
  private index = 0;
  private done: (() => void) | null = null;
  private readonly images = new Map<string, HTMLImageElement | null>();
  /** Art that failed to load: only then the code's stand-in is drawn. */
  private readonly missing = new Set<string>();
  /** When the panel's lines started typing, ms. */
  private began = 0;
  private skipped = false;
  private frame = 0;
  /** Letters already spoken on this panel. */
  private spoken = 0;
  /** Each letter as it shows, with who says it (the murmur). */
  onLetter: ((who: string, text: string, index: number) => void) | null = null;
  /** Each panel as it starts, with who says it and its whole line (the spoken voice); `who` undefined when the story closes. */
  onPanel: ((who: string | undefined, text: string) => void) | null = null;
  open = false;

  constructor() {
    this.root.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#21160e;z-index:10;cursor:pointer;';
    const { canvas, c } = scratch(W, H);
    canvas.className = 'px';
    this.canvas = canvas;
    this.c = c;
    this.root.appendChild(canvas);
    this.skip.canvas.className = 'px';
    this.skip.canvas.style.cssText = 'position:absolute;display:none;cursor:pointer;';
    this.skip.canvas.title = L('Pular a introdução', 'Skip the intro');
    this.skip.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.finish();
    });
    this.root.appendChild(this.skip.canvas);
    onSheet(() => this.drawSkip());
    document.body.appendChild(this.root);
    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.press();
    });
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.open) return;
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (!event.repeat) this.press();
        }
      },
      true,
    );
    window.addEventListener('resize', () => this.layout());
  }

  play(panels: Panel[], onDone: () => void, skippable = false): void {
    this.skip.canvas.style.display = skippable ? 'block' : 'none';
    this.drawSkip();
    this.panels = panels;
    this.index = 0;
    this.done = onDone;
    this.open = true;
    this.opened = performance.now();
    this.root.style.display = 'grid';
    if (document.pointerLockElement) document.exitPointerLock();
    // Every panel's pictures asked for at once: the next ones are in by the time a click gets there.
    for (const panel of panels) {
      for (const src of this.artOf(panel)) this.image(src);
      if (panel.who && !panel.face) this.image(portraitFile(panel.who, panel.expression ?? 'neutro'));
    }
    this.layout();
    this.startPanel();
  }

  /**
   * The biggest whole scale that fits, counted in the screen's own pixels, as
   * the clipboard does: on a display zoomed to 125% a 1080 p screen takes the
   * 640 x 360 page at 3x (the whole screen), where CSS pixels alone gave 2x,
   * stretched to 2.5 device pixels a pixel. The corner sits on a
   * whole device pixel, so no column of art is smeared.
   */
  private layout(): void {
    const ratio = window.devicePixelRatio || 1;
    const device = Math.max(1, Math.floor(Math.min((window.innerWidth * ratio) / W, (window.innerHeight * ratio) / H)));
    const scale = device / ratio;
    const style = this.canvas.style;
    style.position = 'absolute';
    style.left = `${Math.round(((window.innerWidth - W * scale) / 2) * ratio) / ratio}px`;
    style.top = `${Math.round(((window.innerHeight - H * scale) / 2) * ratio) / ratio}px`;
    style.width = `${W * scale}px`;
    style.height = `${H * scale}px`;
    // PULAR INTRO in the page's top right corner, at the page's scale.
    const skip = this.skip.canvas.style;
    skip.left = `calc(${style.left} + ${(W - SKIP_W - 8) * scale}px)`;
    skip.top = `calc(${style.top} + ${8 * scale}px)`;
    skip.width = `${SKIP_W * scale}px`;
    skip.height = `${WIDE_H * scale}px`;
  }

  /** The next panel, as a click does (the tests). Typing, the line shows whole first. */
  next(): void {
    this.advance();
  }

  /** All of it put away at once, as the last click would (the tests). */
  finish(): void {
    if (!this.open) return;
    this.index = this.panels.length - 1;
    this.skipped = true;
    this.advance();
  }

  /** True while the panel's line is still typing out. */
  get typing(): boolean {
    if (!this.open || this.skipped) return false;
    const text = plainText(this.panels[this.index]?.lines.join('') ?? '');
    return typedLetters(text, this.elapsed) < text.length;
  }

  /** What shows now (the tests): the panel, the face, whether it types. */
  get state(): { index: number; count: number; screen?: number; who?: string; face?: string; typing: boolean } {
    const panel = this.panels[this.index];
    return {
      index: this.index,
      count: this.panels.length,
      screen: panel?.screen,
      who: panel?.who,
      face: panel?.who ? mouthFrame(panel.who, panel.expression ?? 'neutro', this.elapsed, this.typing) : undefined,
      typing: this.typing,
    };
  }

  /** When the photo-novel opened, ms: the box slides up from under the frame. */
  private opened = 0;
  /** The portrait's sky, drawn once. */
  private sky: HTMLCanvasElement | null = null;

  /** How far the box still sits below its place, px: whole steps of 4, for 0.2 s after opening. */
  private get slide(): number {
    const t = (performance.now() - this.opened) / 200;
    return t >= 1 ? 0 : Math.ceil(((1 - t) * (BOX.h + 12)) / 4) * 4;
  }

  private get elapsed(): number {
    return (performance.now() - this.began) / 1000;
  }

  private startPanel(): void {
    this.began = performance.now();
    this.skipped = false;
    this.spoken = 0;
    const panel = this.panels[this.index];
    this.tellPanel(panel?.who, plainText(panel?.lines.join(' ') ?? ''));
    this.tick();
  }

  /** The voice never stops the story, as the murmur (tick). */
  private tellPanel(who: string | undefined, text: string): void {
    try {
      this.onPanel?.(who, text);
    } catch (error) {
      console.warn('photo-novel: the panel\'s voice failed', error);
    }
  }

  /** Redraws while the line types (the letters, the mouth), then once more and stops. */
  private tick(): void {
    cancelAnimationFrame(this.frame);
    if (!this.open) return;
    this.draw();
    // The line ran out between frames: draw once more, so the last face is the closed one, never a mouth left open.
    if (!this.typing && !this.skipped) this.draw();
    const panel = this.panels[this.index];
    if (panel?.who && this.onLetter && !this.skipped) {
      const text = plainText(panel.lines.join(' '));
      const typed = Math.min(text.length, typedLetters(plainText(panel.lines.join('')), this.elapsed));
      // The voice never stops the line: a sound that fails is skipped, the letters go on (14/12: a
      // murmur that threw here froze the photo-novel half typed, and the game with it).
      for (; this.spoken < typed; this.spoken += 1) {
        try {
          this.onLetter(panel.who, text, this.spoken);
        } catch (error) {
          console.warn('photo-novel: the letter\'s sound failed', error);
        }
      }
    }
    if (this.typing || this.slide > 0) this.frame = requestAnimationFrame(() => this.tick());
  }

  /**
   * The player's click or key. A line someone speaks is not cut short: it is heard to
   * its end, and then a click goes on (owner, 13/12). A line no one speaks (the paper,
   * the narrator) still shows whole at a click.
   */
  private press(): void {
    if (this.typing && this.panels[this.index]?.who) return;
    this.advance();
  }

  private advance(): void {
    if (!this.open) return;
    if (this.typing) {
      this.skipped = true;
      this.tick();
      return;
    }
    this.index += 1;
    if (this.index < this.panels.length) {
      this.startPanel();
      return;
    }
    this.open = false;
    cancelAnimationFrame(this.frame);
    this.root.style.display = 'none';
    this.tellPanel(undefined, '');
    const done = this.done;
    this.done = null;
    done?.();
  }

  private drawSkip(): void {
    const { c } = this.skip;
    c.clearRect(0, 0, SKIP_W, WIDE_H);
    wideButton(c, 0, 0, SKIP_W, L('PULAR INTRO', 'SKIP INTRO'), 'normal');
  }

  /** An image by its path, loaded once; null while it loads or when there is none. */
  private image(src: string): HTMLImageElement | null {
    if (this.images.has(src)) return this.images.get(src) ?? null;
    this.images.set(src, null);
    const image = new Image();
    image.onload = () => {
      this.images.set(src, image);
      if (this.open) this.tick();
    };
    image.onerror = () => {
      this.missing.add(src);
      if (this.open) this.tick();
    };
    image.src = src;
    return null;
  }

  /** True while `src` is still on its way (neither loaded nor failed). */
  private waiting(src: string): boolean {
    return this.image(src) === null && !this.missing.has(src);
  }

  /** The panel's pictures: the sheet, the paper, the screen's art, the event's. */
  private artOf(panel: Panel): string[] {
    const files: string[] = [];
    if (panel.sheet) files.push(panel.sheet.art);
    if (panel.scene === 'paper' && !panel.screen) files.push('hud/folha-aviso.png');
    if (panel.screen) files.push(`hud/fotonovela/tela-${String(panel.screen).padStart(2, '0')}.png`);
    if (panel.art) files.push(`hud/eventos/${panel.art}.png`);
    return files;
  }

  private draw(): void {
    const c = this.c;
    const panel = this.panels[this.index]!;
    c.clearRect(0, 0, W, H);
    rect(c, 0, 0, W, H, '#21160e');
    // The art still loading: the dark alone, and the line waits for it. Drawing the code's
    // scene meanwhile flashed an ugly picture before the real one (owner, 16/12).
    if (this.artOf(panel).some((src) => this.waiting(src))) {
      this.began = performance.now();
      this.opened = performance.now();
      return;
    }
    // The words: typed out so far.
    // Counted on the letters as read: a key (key-marks.ts) types out whole.
    const total = plainText(panel.lines.join('')).length;
    let left = this.skipped ? total : typedLetters(plainText(panel.lines.join('')), this.elapsed);
    const shown = panel.lines.map((line) => {
      const part = typedMarks(line, Math.max(0, left));
      left -= plainText(line).length;
      return part;
    });
    const sheetArt = panel.sheet ? this.image(panel.sheet.art) : null;
    if (sheetArt && panel.sheet) {
      c.imageSmoothingEnabled = true;
      c.drawImage(sheetArt, 0, 0, W, H);
      c.imageSmoothingEnabled = false;
      this.onSheet(c, panel.lines, panel.sheet.area);
      this.more(c, W - 14, H - 14);
      return;
    }
    const folha = panel.scene === 'paper' && !panel.screen ? this.image('hud/folha-aviso.png') : null;
    if (folha) {
      // The owner's sheet on its clipboard (scripts/hud-geradas.py): the words on its ruled lines.
      rect(c, 0, 0, W, H, '#0d0a08');
      c.drawImage(folha, 0, 0, W, H);
      // In the bigger font when every line fits the paper; it sits on the line.
      const big = bigReady() && panel.lines.every((line) => bigHas(line) && bigWidth(line) <= FOLHA.w);
      shown.forEach((line, at) => {
        const y = Math.round(FOLHA.y + at * FOLHA.step);
        if (big) drawBig(c, line, FOLHA.x, y - 12, '#3a2618');
        else drawText(c, line, FOLHA.x, y - 9, '#3a2618');
      });
      this.more(c, W - 14, H - 14);
      return;
    }
    if (panel.scene === 'paper' && !panel.screen) {
      rect(c, 0, 0, W, H, '#0d0a08');
      const small = this.sceneCanvas;
      small.c.clearRect(0, 0, 320, 180);
      drawScene(small.c, panel.scene, 0, 0, 320, 180);
      c.drawImage(small.canvas, 0, 0, W, H);
      this.letter(c, shown);
      this.more(c, W - 14, H - 14);
      return;
    }
    // The picture: the screen's art without its band, filling the frame's window; or the scene in code.
    const art = panel.screen ? this.image(`hud/fotonovela/tela-${String(panel.screen).padStart(2, '0')}.png`) : null;
    const event = panel.art ? this.image(`hud/eventos/${panel.art}.png`) : null;
    if (event) {
      c.drawImage(event, PIC.x, PIC.y, PIC.w, PIC.h);
    } else if (art && panel.screen) {
      const cut = BAND_ROWS[panel.screen] ?? BAND_DEFAULT;
      const scale = Math.max(PIC.w / W, PIC.h / (H - cut));
      const sw = PIC.w / scale;
      const sh = PIC.h / scale;
      c.imageSmoothingEnabled = true;
      c.drawImage(art, (W - sw) / 2, cut, sw, sh, PIC.x, PIC.y, PIC.w, PIC.h);
      c.imageSmoothingEnabled = false;
    } else {
      const small = this.sceneCanvas;
      small.c.clearRect(0, 0, 320, 180);
      drawScene(small.c, panel.scene, 0, 0, 320, 180);
      c.drawImage(small.canvas, 0, 0, 320, 180, PIC.x, PIC.y, PIC.w, PIC.h);
    }
    this.woodFrame(c, panel.screen ? SCREEN_TITLES[panel.screen] ?? '' : '');
    if (panel.screen && !art) {
      const label = L('ARTE EM BREVE', 'ART COMING SOON');
      card(c, PIC.x + 6, PIC.y + 6, textWidth(label) + 12, 15, '#f5ead0');
      drawText(c, label, PIC.x + 12, PIC.y + 10, INK);
    }
    // The box: it slides up on opening, under the frame's foot, in whole steps.
    const slide = this.slide;
    c.save();
    c.beginPath();
    c.rect(PIC.x, PIC.y, PIC.w, PIC.h);
    c.clip();
    c.translate(0, slide);
    this.planks(c, BOX.x, BOX.y, BOX.w, BOX.h);
    if (panel.who) this.speech(c, panel, shown, art);
    else this.caption(c, shown);
    if (!slide) this.more(c, BOX.x + BOX.w - 16, BOX.y + BOX.h - 18);
    c.restore();
  }

  /** The arrow to go on, once the line is out. */
  private more(c: Ctx, x: number, y: number): void {
    if (this.typing) return;
    const more = this.index < this.panels.length - 1 ? '>' : 'OK';
    drawText(c, more, x - textWidth(more), y, RED);
  }

  /** The picture's frame: the rail on top with the title on a plaque, the sides, the foot, a nail at each corner. */
  private woodFrame(c: Ctx, title: string): void {
    this.planks(c, 0, 0, W, RAIL, true);
    rect(c, 0, PIC.y, SIDE, PIC.h, WOOD);
    rect(c, W - SIDE, PIC.y, SIDE, PIC.h, WOOD);
    rect(c, 0, H - SIDE, W, SIDE, WOOD);
    rect(c, 0, 0, 1, H, WOOD_LIGHT);
    rect(c, W - 1, 0, 1, H, WOOD_DARK);
    rect(c, 0, H - 1, W, 1, WOOD_DARK);
    // The inner edge: dark where the picture sinks in, light on the wood's lip.
    rect(c, PIC.x - 1, PIC.y - 1, PIC.w + 2, 1, WOOD_DARK);
    rect(c, PIC.x - 1, PIC.y + PIC.h, PIC.w + 2, 1, WOOD_LIGHT);
    rect(c, PIC.x - 1, PIC.y, 1, PIC.h, WOOD_DARK);
    rect(c, PIC.x + PIC.w, PIC.y, 1, PIC.h, WOOD_LIGHT);
    if (title) {
      const tw = textWidth(title) + 20;
      const tx = Math.round((W - tw) / 2);
      rect(c, tx, 4, tw, 14, WOOD_DARK);
      rect(c, tx + 1, 5, tw - 2, 12, '#c98a4a');
      rect(c, tx + 1, 16, tw - 2, 1, '#8a5a30');
      drawText(c, title, W / 2, 8, WOOD_DARK, 'center');
    }
    for (const [nx, ny] of [[3, 9], [W - 6, 9], [3, H - 6], [W - 6, H - 6]] as const) {
      rect(c, nx, ny, 3, 3, '#3b3530');
      dot(c, nx, ny, '#b8b0a0');
    }
  }

  /** Planks: wood in courses with a grain, a light edge on top, a dark one under, nails at the corners. */
  private planks(c: Ctx, x: number, y: number, w: number, h: number, bare = false): void {
    if (!bare) rect(c, x + 3, y + 3, w, h, 'rgba(20,12,6,0.55)');
    const courses = ['#6b4226', '#5e3a21', '#674024'];
    for (let py = 0, k = 0; py < h; py += 13, k += 1) {
      rect(c, x, y + py, w, Math.min(13, h - py), courses[k % courses.length]!);
      if (py > 0) rect(c, x, y + py, w, 1, '#3b2414');
      for (let gx = (k * 37) % 23; gx < w - 4; gx += 23) {
        const g = hash2(gx + x, k + y);
        if (g > 0.45) rect(c, x + gx, y + py + 3 + Math.floor(g * 7), Math.min(4 + Math.floor(g * 9), w - gx), 1, '#4c2e19');
      }
    }
    rect(c, x, y, w, 1, WOOD_LIGHT);
    rect(c, x, y + h - 1, w, 1, WOOD_DARK);
    if (bare) return;
    rect(c, x, y, 1, h, WOOD_LIGHT);
    rect(c, x + w - 1, y, 1, h, WOOD_DARK);
    for (const nx of [x + 3, x + w - 6]) for (const ny of [y + 3, y + h - 6]) {
      rect(c, nx, ny, 3, 3, '#3b3530');
      dot(c, nx, ny, '#b8b0a0');
    }
  }

  /** The speaker's portrait in a little wooden frame, a late-afternoon sky behind the face. */
  private portrait(c: Ctx, x: number, y: number): void {
    rect(c, x - 5, y - 5, FACE + 10, FACE + 10, WOOD_DARK);
    rect(c, x - 4, y - 4, FACE + 8, FACE + 8, '#c98a4a');
    rect(c, x - 2, y - 2, FACE + 4, FACE + 4, '#7a4a26');
    rect(c, x - 1, y - 1, FACE + 2, FACE + 2, WOOD_DARK);
    if (!this.sky) this.sky = portraitSky();
    c.drawImage(this.sky, x, y);
  }

  /**
   * Someone speaking: the portrait at their side of the box (Juvenal on the
   * left, the others on the right), the words beside it. Without a portrait
   * sheet, the face cut from the art (`face`); with neither, no portrait.
   */
  private speech(c: Ctx, panel: Panel, shown: string[], art: HTMLImageElement | null): void {
    const who = panel.who!;
    const member = CAST[who];
    const left = member.side === 'left';
    const fx = left ? BOX.x + 12 : BOX.x + BOX.w - 12 - FACE;
    // While the line types the portrait bobs a pixel, slowly: up for half a second, down for half.
    const fy = BOX.y + 8 + (this.typing ? Math.floor(this.elapsed * 2) % 2 : 0);
    const box = MOUTH_BOX[who];
    const expression = panel.expression ?? 'neutro';
    const mouth = mouthOver(who, expression) && box && this.typing ? this.image(mouthFile(who, mouthAt(panel.lines.join(''), this.elapsed, true))) : null;
    // A face of its own still while it types: never the neutral face flashed in for a mouth.
    const face = mouth || MOUTH_SHEETS.includes(who) ? expressionOf(who, expression) : mouthFrame(who, expression, this.elapsed, this.typing);
    const image = panel.face ? null : this.image(portraitFile(who, face));
    let pictured = false;
    if (image) {
      this.portrait(c, fx, fy);
      c.drawImage(image, fx, fy, FACE, FACE);
      // The mouth cut from its sheet at the neutral face's place, laid where this face has its mouth.
      const place = mouthPlace(who, expression);
      if (mouth && box && place) c.drawImage(mouth, box.x, box.y, box.w, box.h, fx + place.x, fy + place.y, box.w, box.h);
      pictured = true;
    } else if (panel.face && art) {
      this.portrait(c, fx, fy);
      c.drawImage(art, panel.face.x, panel.face.y, panel.face.w, panel.face.h, fx, fy, FACE, FACE);
      pictured = true;
    }
    const tx = pictured && left ? fx + FACE + 14 : BOX.x + 10;
    const tw = pictured ? BOX.w - FACE - 36 : BOX.w - 20;
    this.paper(c, tx, BOX.y + 7, tw, BOX.h - 14);
    drawText(c, member.name, tx + 8, BOX.y + 13, RED);
    this.words(c, panel.lines, shown, tx + 8, BOX.y + 25, tw - 16, BOX.h - 33);
  }

  /** The text's paper on the planks: cream, a dark edge, a shadow on the wood. */
  private paper(c: Ctx, x: number, y: number, w: number, h: number): void {
    rect(c, x + 2, y + 2, w, h, '#2a180c');
    rect(c, x, y, w, h, '#3b2414');
    rect(c, x + 1, y + 1, w - 2, h - 2, '#f5ead0');
    rect(c, x + 1, y + h - 3, w - 2, 2, '#e4d4ae');
  }

  /** A letter: the words on the sheet itself, by hand (the paper scene is the sheet). */
  private letter(c: Ctx, shown: string[]): void {
    shown.forEach((line, at) => drawText(c, line, 110, 52 + at * 24, '#3a2618'));
  }

  /**
   * The words on a sheet's art, in its blank area: wrapped to its width, the
   * typed part only, a line every 12 px, as many as the area holds.
   */
  private onSheet(c: Ctx, lines: string[], area: SheetArea): void {
    if (area.note) card(c, area.x, area.y, area.w, area.h, '#f5ead0');
    const pad = area.note ? 8 : 4;
    const wrapped = wrap(lines, area.w - pad * 2);
    let left = this.skipped ? Infinity : typedLetters(wrapped.join(''), this.elapsed);
    const rows = Math.floor((area.h - 8) / 12);
    wrapped.slice(0, rows).forEach((line, at) => {
      drawText(c, line.slice(0, Math.max(0, left)), area.x + pad, area.y + 6 + at * 12, '#3a2618');
      left -= line.length;
    });
  }

  /** No one speaking: the narration, on the paper across the box. */
  private caption(c: Ctx, shown: string[]): void {
    const panel = this.panels[this.index]!;
    this.paper(c, BOX.x + 10, BOX.y + 7, BOX.w - 20, BOX.h - 14);
    this.words(c, panel.lines, shown, BOX.x + 20, BOX.y + 12, BOX.w - 40, BOX.h - 24);
  }

  /**
   * The words in the box (owner, 13/12): the small font doubled, as the radio's balloon, wrapped to the
   * box's width and centred in its height on the caps (text-layout.ts); a text too long for three doubled
   * lines falls to the small font at 1x. `?balao=pixelify` keeps Pixelify Sans, to compare. Laid out on
   * the full lines, so the font and the place do not change as they type.
   */
  private words(c: Ctx, lines: string[], shown: string[], x: number, y: number, w: number, h: number): void {
    const typed = plainText(shown.join('')).length;
    if (PIXELIFY && bigReady() && lines.length * BIG_LINE <= h + 2 && lines.every((line) => bigWidth(line) <= w)) {
      const top = y + Math.max(0, Math.floor((h - lines.length * BIG_LINE) / 2));
      shown.forEach((line, at) => drawBig(c, line, x, top + at * BIG_LINE, INK));
      return;
    }
    let zoom = 2;
    let wrapped = wrap(lines, Math.floor(w / zoom));
    if ((wrapped.length - 1) * (LINE_HEIGHT + 1) * zoom + SMALL_CAP * zoom > h) {
      zoom = 1;
      wrapped = wrap(lines, w);
    }
    const step = (LINE_HEIGHT + 1) * zoom;
    const top = blockTop(y, h, wrapped.length, step, SMALL_CAP * zoom);
    let left = typed;
    wrapped.forEach((line, at) => {
      const part = typedMarks(line, Math.max(0, left));
      left -= plainText(line).length;
      if (part) drawTextZoomed(c, part, x, top + at * step, INK, zoom);
    });
  }
}

/** Lines broken at the spaces to fit `width` pixels; an empty line stays (a pause in the letter). */
export function wrap(lines: readonly string[], width: number): string[] {
  const out: string[] = [];
  for (const line of lines) {
    if (line === '') {
      out.push('');
      continue;
    }
    let row = '';
    for (const word of line.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && textWidth(next) > width) {
        out.push(row);
        row = word;
      } else row = next;
    }
    out.push(row);
  }
  return out;
}

/** Fits `text` to `width` pixels, cutting letters off its end. */
function fit(text: string, width: number): string {
  let out = text;
  while (out.length > 1 && textWidth(out) > width) out = out.slice(0, -1);
  return out;
}

/** Someone without a portrait yet: a head and shoulders, and their initial. */
function placeholderFace(c: Ctx, x: number, y: number, name: string, talking: boolean): void {
  rect(c, x, y, FACE, FACE, '#8a6f52');
  rect(c, x, y, FACE, 22, '#9b7f60');
  disc(c, x + 32, y + 26, 14, '#5a4433');
  rect(c, x + 12, y + 44, 40, 20, '#4a3829');
  rect(c, x + 27, y + 33, 10, talking ? 4 : 2, '#2a1c14');
  const initial = name.replace(/^(DONA|SEU|DOUTOR|CAPITÃO|O DONO DO) /, '').slice(0, 1);
  drawText(c, initial, x + 4, y + 4, CREAM);
}

function drawScene(c: Ctx, scene: Scene, x: number, y: number, w: number, h: number): void {
  if (scene === 'paper') {
    rect(c, x, y, w, h, '#3a2a1e');
    rect(c, x + 40, y + 10, w - 80, h - 20, '#efe1bd');
    for (let ly = y + 30; ly < y + h - 20; ly += 12) rect(c, x + 50, ly, w - 100, 1, '#d8c69a');
    return;
  }
  if (scene === 'night') {
    rect(c, x, y, w, h, '#141a2c');
    for (let i = 0; i < 30; i += 1) rect(c, x + ((i * 71) % w), y + ((i * 37) % Math.round(h * 0.5)), 1, 1, '#e8e2c8');
    rect(c, x, y + Math.round(h * 0.62), w, h, '#1d2416');
    rect(c, x + 120, y + Math.round(h * 0.62) - 40, 70, 40, '#4a3424');
    rect(c, x + 140, y + Math.round(h * 0.62) - 28, 14, 12, '#f2c255');
    return;
  }
  const sunset = scene === 'sunset';
  // Sky in bands, the ground under it.
  const sky = sunset ? ['#e7a35a', '#d9844a', '#b0603e'] : ['#8fbadb', '#a9cbe2', '#c9dde6'];
  const horizon = y + Math.round(h * 0.58);
  sky.forEach((colour, at) => rect(c, x, y + Math.round(((horizon - y) * at) / 3), w, Math.ceil((horizon - y) / 3) + 1, colour));
  rect(c, x, horizon, w, y + h - horizon, sunset ? '#6b6a3a' : '#7d9355');
  for (let i = 0; i < 40; i += 1) rect(c, x + ((i * 53) % w), horizon + 4 + ((i * 29) % (y + h - horizon - 6)), 6, 1, sunset ? '#5a5a30' : '#6c8446');
  // A line of trees far off.
  for (let i = 0; i < w; i += 9) disc(c, x + i + 4, horizon - 2, 4 + ((i * 7) % 3), sunset ? '#3e4a2a' : '#4e6639');
  if (sunset) disc(c, x + w - 60, horizon - 14, 10, '#ffd88a');
  if (scene === 'tow') {
    const gy = horizon + 34;
    // The tractor, red, big rear wheel.
    const tx = x + 56;
    rect(c, tx, gy - 18, 30, 12, RED);
    rect(c, tx + 18, gy - 30, 12, 12, RED);
    rect(c, tx + 20, gy - 28, 8, 6, '#9cc3d6');
    rect(c, tx + 4, gy - 24, 3, 8, INK);
    disc(c, tx + 24, gy - 4, 9, INK);
    disc(c, tx + 24, gy - 4, 4, METAL);
    disc(c, tx + 4, gy - 2, 5, INK);
    // The tow bar, then the aircraft tail-first: wing, fuselage, the yellow and the prop.
    rect(c, tx + 33, gy - 8, 26, 2, METAL_DARK);
    const ax = tx + 60;
    rect(c, ax, gy - 22, 120, 9, YELLOW);
    rect(c, ax, gy - 14, 120, 2, OCHRE);
    rect(c, ax + 30, gy - 34, 70, 6, YELLOW);
    rect(c, ax + 30, gy - 29, 70, 1, OCHRE);
    rect(c, ax - 2, gy - 30, 10, 12, YELLOW);
    rect(c, ax + 118, gy - 24, 3, 14, METAL_DARK);
    disc(c, ax + 50, gy - 6, 5, INK);
    disc(c, ax + 80, gy - 6, 5, INK);
    disc(c, ax + 4, gy - 9, 2, INK);
    // Dust behind them.
    for (let i = 0; i < 12; i += 1) disc(c, tx - 8 - i * 4, gy - 3 - (i % 3), 3, '#c7a276');
  }
  if (scene === 'hangar') {
    rect(c, x + 40, horizon - 50, 150, 50, METAL);
    rect(c, x + 40, horizon - 56, 150, 8, METAL_DARK);
    rect(c, x + 80, horizon - 40, 70, 40, '#2b2622');
    rect(c, x + 200, horizon - 18, 40, 18, EARTH);
  }
}

/** The portrait's late-afternoon sky: blue above, peach at the horizon, a 2 x 2 ordered step between the tones. */
function portraitSky(): HTMLCanvasElement {
  const { canvas, c } = scratch(FACE, FACE);
  const tones = ['#5d93c4', '#7fa9c9', '#a9bcc6', '#d6b9a0', '#f2b48a'];
  const band = FACE / tones.length;
  for (let row = 0; row < FACE; row += 1) {
    const t = row / band;
    const k = Math.min(tones.length - 1, Math.floor(t));
    const next = Math.min(tones.length - 1, k + 1);
    const f = t - k;
    for (let col = 0; col < FACE; col += 1) {
      const threshold = (((col & 1) * 2 + (row & 1) * 3) % 4) / 4;
      dot(c, col, row, f > 0.55 + threshold * 0.4 ? tones[next]! : tones[k]!);
    }
  }
  return canvas;
}
