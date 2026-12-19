/**
 * The clipboard, open: M (or a click on the one in the corner) brings it to
 * the middle of the window; Esc opens it on the last tab and closes it. Four card tabs on
 * its right edge, drawn here so the one open stands out:
 *
 * - O.S.: the work order in full, its sketch enlarged, the score and the
 *   boom's height;
 * - MAPA: the paper map (game/paper-map.ts), laid over the board;
 * - CONTAS: the money's notebook (game/economy.ts), balance, debt, tab
 *   and the statement's last lines;
 * - PILOTO: the pilot's licence (game/campaign.ts), once the hiring test
 *   is passed: a layer of its own over the paper, at the window's resolution;
 * - MENU: the camera's shake, the volumes, the conservation (debug) and SAIR;
 * - SALVAR: three polaroids, the saved games (game/save-game.ts).
 *
 * The art is public/hud/prancheta-aberta.png and polaroide.png, with their
 * rectangles in prancheta.json (scripts/hud-prancheta.py); without them the
 * board is drawn in code at the agreed sizes. One canvas at the HUD's whole
 * scale, drawn again only when something on it changes.
 */
import { drawText, textWidth } from './pixel-font';
import { GREEN, INK, METAL, METAL_DARK, OCHRE, PAPER_DARK, PAPER_SHADE, RED, card, dot, handCursor, hash2, rect, scratch, stampRotated, type Ctx } from './pixel-draw';
import { polaroidDate, type SaveState } from './save-game';
import { reais, type Ledger } from './economy';
import type { GpuInfo } from './gpu-info';
import { KEY_ACTIONS, bindable, keyName } from './keys';
import { KNOB, MARK, SWITCH, SQUARE, TAPE, WIDE_H, onSheet, penMark, slider, squareButton, switchButton, tape, wideButton, wideFor, icon, type ButtonState, type IconName } from './ui-sheet';
import { L } from './lang.ts';
import { bandText, type Difficulty } from './drift';
import { starRow } from './reputation.ts';

export type ClipboardTab = 'os' | 'mapa' | 'contas' | 'piloto' | 'menu' | 'salvar';
type MenuPage = 'video' | 'som' | 'controles' | 'teclas';
const MENU_PAGES: readonly { id: MenuPage; label: string }[] = [
  { id: 'video', label: L('VÍDEO', 'VIDEO') },
  { id: 'som', label: L('SOM', 'SOUND') },
  { id: 'controles', label: L('CONTROLES', 'CONTROLS') },
  { id: 'teclas', label: L('TECLAS', 'KEYS') },
];
const TABS: readonly { id: ClipboardTab; label: string; colour: string }[] = [
  { id: 'os', label: L('O.S.', 'JOBS'), colour: '#efe0bb' },
  { id: 'mapa', label: L('MAPA', 'MAP'), colour: '#d9b064' },
  { id: 'contas', label: L('CONTAS', 'MONEY'), colour: '#8fb3a0' },
  { id: 'piloto', label: L('PILOTO', 'PILOT'), colour: '#b7a2c4' },
  { id: 'menu', label: 'MENU', colour: '#a9b07a' },
  { id: 'salvar', label: L('SALVAR', 'SAVE'), colour: '#c77a62' },
];

const W = 400;
const H = 272;
/**
 * What of the board's art is shown: the art is 400 × 272 with a transparent
 * column on the right (where the tabs were) and transparent rows above and
 * below. Cut to the board itself, it takes a bigger scale; the tabs sit in the
 * board's bottom rim. Drawing stays in the art's pixels.
 */
const VIEW = { x: 0, y: 2, w: 374, h: 270 };
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The rectangles of the board's art; these are the agreed sizes, prancheta.json replaces them. */
const RECTS = {
  plate: { x: 6, y: 10, w: 366, h: 261 },
  clip: { x: 150, y: 0, w: 76, h: 20 },
  paper: { x: 16, y: 24, w: 346, h: 238 },
  tabs: { x: 372, y0: 34, step: 58, h: 50 },
  photo: { x: 5, y: 5, w: 53, h: 53 },
  strip: { x: 5, y: 61, w: 53, h: 11 },
};
const POLAROID = { w: 64, h: 76 };

/** What the clipboard shows and does, from the game. */
export interface ClipboardDeps {
  /** The work order: number, farm, crop, product. */
  order(): { number: number; farm: string; crop: string; product: string };
  /** The sketch of the contract, as the corner's clipboard draws it. */
  sketch(): HTMLCanvasElement;
  stamp(): HTMLCanvasElement;
  score(): { coverage: number; overlap: number; drift: number; boomHeight: number };
  drawBoomHeight(c: Ctx, height: number, y: number, x: number, width: number): void;
  /** The paper map on the MAPA tab: laid at (left, top) CSS px, shown or not. */
  showMap(value: boolean, left: number, top: number, scale: number, crop?: { top: number; bottom: number }): void;
  menu: {
    shake(): number;
    cycleShake(): void;
    volume(kind: 'master' | 'radio' | 'voices' | 'music'): number;
    setVolume(kind: 'master' | 'radio' | 'voices' | 'music', value: number): void;
    debug(): boolean;
    conservation(): string;
    cycleConservation(): void;
    quit(): void;
    /** The window full screen, and a flip of it. */
    fullscreen(): boolean;
    toggleFullscreen(): void;
    /** BAIXA, MÉDIA or ALTA (game/settings.ts), and the next one. */
    quality(): string;
    cycleQuality(): void;
    /** PIXEL or LIMPO; changed, it takes on the next start. */
    look(): string;
    toggleLook(): void;
    /** The engine's voice, A, B or C (game/audio.ts), and the next one. */
    engine(): string;
    toggleEngine(): void;
    /** The old guides in the middle of the screen, on or off (off by default). */
    guides(): boolean;
    toggleGuides(): void;
    /** ASSISTÊNCIA: the way to fly drawn in the air (on by default). */
    assist(): boolean;
    toggleAssist(): void;
    /** DIFICULDADE: PIÁ or PILOTO (settings.ts); changing it turns the assistance on or off with it. */
    difficulty(): Difficulty;
    toggleDifficulty(): void;
    /** The mouse's up and down flipped (pulls the nose down when moved down). */
    invertPitch(): boolean;
    toggleInvertPitch(): void;
    invertRoll(): boolean;
    toggleInvertRoll(): void;
    /** The key that does a game action now (game/keys.ts), and changing it. */
    keyFor(action: string): string;
    bindKey(action: string, key: string): void;
    resetKeys(): void;
    /** The tilt-shift, on or off, and whether the quality lets it show (only ALTA). */
    diorama(): boolean;
    dioramaShows(): boolean;
    toggleDiorama(): void;
    lookPending(): boolean;
    /** The video chip the game draws on (game/gpu-info.ts), for PLACA DE VÍDEO's help. */
    gpu(): GpuInfo;
  };
  slots(): (SaveState | null)[];
  save(slot: number): boolean;
  load(slot: number): boolean;
  erase(slot: number): boolean;
  close(): void;
  /** The pilot, for PILOTO: the licence's fields, and whether it was handed over yet. */
  pilot(): { licence: boolean; name: string; registration: string; hours: string; aircraft: string; stage: number; day: number; date: string; born: number; issued: number };
  /** The hiring test skipped (PILOTO, before the licence): Dona Dulce hands it over at the base. */
  skipTest?(): void;
  /** The name in town, for CONTAS: its points (game/reputation.ts). */
  name?(): number;
  /** The money, for CONTAS. */
  ledger(): Ledger;
  /** What the contract pays done well, and at the coverage so far. */
  pay(): { full: number; now: number };
  /** The day and its clock, for the O.S.'s corner. */
  clock(): string;
  /** A click: the panel's sound. */
  click?(): void;
}

interface Region extends Box {
  /** Names the control, for its hover and pressed look. */
  id: string;
  action: () => void;
  /** A slider: dragged, it gives the place across it, 0..1. */
  drag?: (fraction: number) => void;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const percent = (value: number): string => `${Math.round(clamp(value, 0, 1) * 100)}%`;

export class Clipboard {
  readonly root = document.createElement('div');
  private readonly canvas: HTMLCanvasElement;
  private readonly c: Ctx;
  /** The licence on PILOTO, its own canvas at the art's resolution. */
  private readonly licence = document.createElement('canvas');
  private licenceArt: HTMLImageElement | null = null;
  private licenceFields: Record<string, number[]> = {};
  private licenceKey = '';
  /** The clip again, over the paper map on the MAPA tab: the sheet is held under it. */
  private readonly clipLayer: HTMLCanvasElement;
  private board: HTMLImageElement | null = null;
  private polaroid: HTMLImageElement | null = null;
  private rects = RECTS;
  private regions: Region[] = [];
  private key = '';
  private timer = 0;
  private quitArmed = false;
  /** MENU shows the video chip's help instead of its rows. */
  private gpuHelp = false;
  private message = '';
  private messageLeft = 0;
  private readonly thumbs = new Map<string, HTMLImageElement>();
  /** The control under the mouse, the one held down, and the slider being dragged. */
  private hover = '';
  private pressed = '';
  private dragging: Region | null = null;
  /** The polaroid picked on SALVAR: the buttons under them act on it. */
  picked = 0;
  private eraseArmed = false;
  /** Where the SALVAR tab's row of buttons is: FECHAR goes on it. */
  private saveRow = 0;
  scale = 3;
  left = 0;
  top = 0;
  open = false;
  tab: ClipboardTab = 'os';
  /**
   * The title's CONFIGURAÇÕES (owner, 13/12): the board over the title, only its MENU
   * card, without SAIR DO JOGO. Set before show().
   */
  solo = false;
  /** The MENU's page, and the action waiting for its new key on TECLAS. */
  menuPage: MenuPage = 'video';
  listening: string | null = null;

  constructor(private readonly deps: ClipboardDeps) {
    this.root.style.cssText = 'position:fixed;inset:0;display:none;z-index:6;background:rgb(14 11 9 / 35%);';
    const { canvas, c } = scratch(VIEW.w, VIEW.h);
    canvas.className = 'px';
    canvas.style.position = 'absolute';
    this.canvas = canvas;
    this.c = c;
    this.root.appendChild(canvas);
    document.body.appendChild(this.root);
    const { canvas: clipLayer } = scratch(VIEW.w, VIEW.h);
    clipLayer.className = 'px';
    clipLayer.style.cssText += 'position:fixed;z-index:8;pointer-events:none;display:none;';
    this.clipLayer = clipLayer;
    document.body.appendChild(clipLayer);
    // The licence: its art (scripts/hud-personagens.py) and the fields written on it.
    this.licence.style.cssText = 'position:fixed;z-index:7;pointer-events:none;display:none;box-shadow:3px 4px 0 rgb(20 14 10 / 55%);';
    document.body.appendChild(this.licence);
    const licenceArt = new Image();
    licenceArt.onload = () => {
      this.licenceArt = licenceArt;
      this.licenceKey = '';
      this.placeMap();
    };
    licenceArt.src = 'hud/carteira.jpg';
    void fetch('hud/carteira.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { fields?: Record<string, number[]> } | null) => {
        if (data?.fields) this.licenceFields = data.fields;
      })
      .catch(() => undefined);
    const hand = handCursor();
    // TECLAS waiting: the next key is the new one (Esc gives up), and the game does not see it.
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.open || this.tab !== 'menu' || !this.listening) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.key !== 'Escape' && bindable(event.key)) this.deps.menu.bindKey(this.listening, event.key.toLowerCase());
        if (event.key === 'Escape' || bindable(event.key)) this.listening = null;
        this.key = '';
        this.draw();
      },
      true,
    );
    // A click outside the board puts it away.
    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (event.target === this.root) this.deps.close();
    });
    canvas.addEventListener('pointermove', (event) => {
      const region = this.regionAt(event);
      canvas.style.cursor = region ? hand : 'default';
      if (this.dragging) {
        this.slide(this.dragging, event);
        return;
      }
      const id = region?.id ?? '';
      if (id !== this.hover) {
        this.hover = id;
        this.key = '';
        this.draw();
      }
    });
    const release = (): void => {
      this.dragging = null;
      if (this.pressed) {
        this.pressed = '';
        this.key = '';
        this.draw();
      }
    };
    window.addEventListener('pointerup', release);
    canvas.addEventListener('pointerleave', () => {
      if (this.hover && !this.dragging) {
        this.hover = '';
        this.key = '';
        this.draw();
      }
    });
    onSheet(() => {
      this.key = '';
      if (this.open) this.draw();
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const [x, y] = this.toArt(event);
      const region = this.regionAt(event);
      if (region) {
        this.deps.click?.();
        this.pressed = region.id;
        if (region.drag) {
          this.dragging = region;
          this.slide(region, event);
        } else region.action();
        this.key = '';
        this.draw();
        return;
      }
      // Off the board (its transparent corners by the clip): outside.
      if (x < VIEW.x || y < VIEW.y || x >= VIEW.x + VIEW.w || y >= VIEW.y + VIEW.h || (y < this.rects.plate.y && (x < this.rects.clip.x || x > this.rects.clip.x + this.rects.clip.w))) this.deps.close();
    });
    const base = '';
    const codeOnly = new URLSearchParams(location.search).get('hud') === 'codigo';
    const image = (name: string, done: (img: HTMLImageElement) => void): void => {
      const img = new Image();
      img.onload = () => {
        done(img);
        this.key = '';
        if (this.open) this.draw();
      };
      if (!codeOnly) img.src = `${base}hud/${name}`;
    };
    image('prancheta-aberta.png', (img) => {
      this.board = img;
    });
    image('polaroide.png', (img) => {
      this.polaroid = img;
    });
    void fetch(`${base}hud/prancheta.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((json: { aberta?: Partial<typeof RECTS>; polaroide?: { photo: Box; strip: Box } } | null) => {
        if (!json?.aberta) return;
        this.rects = {
          ...RECTS,
          ...(json.aberta as object),
          photo: json.polaroide?.photo ?? RECTS.photo,
          strip: json.polaroide?.strip ?? RECTS.strip,
        } as typeof RECTS;
        this.key = '';
        if (this.open) this.layout();
      })
      .catch(() => undefined);
  }

  /**
   * Centred, as big as fits 96% of the window, counted in the screen's own
   * pixels (a display zoomed to 125% counts its real pixels). A whole scale
   * when one is close (within 0.2), else a quarter step: the owner wants the
   * board big more than every pixel the same width. `scale` is CSS pixels per
   * art pixel. `left` and `top` are where the art's (0, 0) falls; the canvas
   * shows only VIEW of it.
   */
  layout(): void {
    const ratio = window.devicePixelRatio || 1;
    const fit = Math.min((window.innerWidth * ratio * 0.96) / VIEW.w, (window.innerHeight * ratio * 0.96) / VIEW.h);
    const whole = Math.floor(fit);
    const device = Math.max(1, fit - whole < 0.2 ? whole : Math.floor(fit * 4) / 4);
    this.scale = device / ratio;
    const s = this.scale;
    const left = Math.round(((window.innerWidth - VIEW.w * s) / 2) * ratio) / ratio;
    const top = Math.round(((window.innerHeight - VIEW.h * s) / 2) * ratio) / ratio;
    this.left = left - VIEW.x * s;
    this.top = top - VIEW.y * s;
    const style = this.canvas.style;
    style.width = `${VIEW.w * s}px`;
    style.height = `${VIEW.h * s}px`;
    style.left = `${left}px`;
    style.top = `${top}px`;
    this.key = '';
    const clip = this.clipLayer.style;
    clip.width = style.width;
    clip.height = style.height;
    clip.left = style.left;
    clip.top = style.top;
    this.placeMap();
    if (this.open) this.draw();
  }

  /** Opens on `tab` (or the last one), or closes. */
  show(value: boolean, tab: ClipboardTab = this.tab): void {
    this.open = value;
    this.tab = tab;
    this.quitArmed = false;
    this.gpuHelp = false;
    this.eraseArmed = false;
    this.root.style.display = value ? 'block' : 'none';
    // Over the title (z-index 30) when it opens from there; under the game's own layers otherwise.
    this.root.style.zIndex = this.solo ? '31' : '6';
    // Closed, the map and the clip held over it go too (closed on MAPA, the clip stayed on screen).
    if (value) this.layout();
    else this.placeMap();
    this.key = '';
  }

  select(tab: ClipboardTab): void {
    this.tab = tab;
    this.quitArmed = false;
    this.gpuHelp = false;
    this.key = '';
    this.placeMap();
    this.draw();
  }

  /** A short note at the foot of the sheet: SALVO, CARREGADO. */
  note(text: string): void {
    this.message = text;
    this.messageLeft = 2.5;
    this.key = '';
  }

  private placeMap(): void {
    this.placeLicence();
    const mapOpen = this.open && this.tab === 'mapa';
    const licenceOpen = this.licence.style.display !== 'none';
    this.clipLayer.style.display = mapOpen || licenceOpen ? 'block' : 'none';
    if (licenceOpen) this.drawClipLayer();
    if (!mapOpen) {
      this.deps.showMap(false, 0, 0, 1);
      return;
    }
    this.drawClipLayer();
    const s = this.scale;
    const paper = this.rects.paper;
    // The map's sheet (346 × 238) laid over the board's paper, centred on it.
    const mx = Math.round(paper.x + (paper.w - 346) / 2);
    const my = Math.round(paper.y + (paper.h - 238) / 2);
    // Only as tall as the board's paper: its top and foot margins would lie over the clip and the tabs.
    const crop = { top: Math.max(0, paper.y - my), bottom: Math.max(0, my + 238 - (paper.y + paper.h)) };
    this.deps.showMap(true, this.left + mx * s, this.top + my * s, s, crop);
  }

  /** PILOTO with the licence in hand: its layer over the paper, the clip held over it. */
  private placeLicence(): void {
    const pilot = this.open && this.tab === 'piloto' ? this.deps.pilot() : null;
    const show = pilot !== null && pilot.licence && this.licenceArt !== null;
    this.licence.style.display = show ? 'block' : 'none';
    if (!show) return;
    const s = this.scale;
    const paper = this.rects.paper;
    const w = paper.w - 4;
    const h = Math.round((w * 768) / 1152);
    const style = this.licence.style;
    style.width = `${w * s}px`;
    style.height = `${h * s}px`;
    style.left = `${this.left + (paper.x + 2) * s}px`;
    style.top = `${this.top + (paper.y + Math.round((paper.h - h) / 2) + 4) * s}px`;
    this.drawLicence(pilot);
  }

  /** The licence's art and its fields, written as on a typewriter. */
  private drawLicence(pilot: ReturnType<ClipboardDeps['pilot']>): void {
    const key = JSON.stringify(pilot);
    if (key === this.licenceKey || !this.licenceArt) return;
    this.licenceKey = key;
    const canvas = this.licence;
    canvas.width = 1152;
    canvas.height = 768;
    const c = canvas.getContext('2d')!;
    c.drawImage(this.licenceArt, 0, 0);
    const f = this.licenceFields;
    const ink = '#2b1a10';
    const write = (field: string, text: string, size: number, colour = ink, dy = 0, align: CanvasTextAlign = 'left'): void => {
      const box = f[field];
      if (!box) return;
      const [x0, y0, x1, y1] = box as [number, number, number, number];
      c.font = `bold ${size}px "Courier New", Courier, monospace`;
      c.fillStyle = colour;
      c.textBaseline = 'middle';
      c.textAlign = align;
      const x = align === 'center' ? (x0 + x1) / 2 : x0 + 6;
      c.fillText(text, x, (y0 + y1) / 2 + dy, x1 - x0 - 8);
    };
    write('numero', pilot.registration, 27, '#8a2618');
    write('nome', pilot.name, 24);
    write('cpf', L('HORAS DE VOO:', 'FLIGHT HOURS:'), 15, '#4a3322', -12);
    write('cpf', `${pilot.hours} H`, 24, ink, 10);
    write('aeronave', pilot.aircraft, 21);
    write('brasao', L(`ESTÁGIO ${pilot.stage}`, `STAGE ${pilot.stage}`), 17, '#6a2a18', -26, 'center');
    write('brasao', L(`DIA ${pilot.day}`, `DAY ${pilot.day}`), 30, '#6a2a18', 10, 'center');
    write('brasao', pilot.date, 15, '#6a2a18', 36, 'center');
    write('nascimento', String(pilot.born % 100).padStart(2, '0'), 25, '#3a2618', 1, 'center');
    write('emissao', String(pilot.issued), 25, '#3a2618', 1);
    write('validade', String(pilot.issued + 5), 25, '#3a2618', 1);
  }

  /** Copies the clip (and a little round it) from the board onto the layer over the map. */
  private drawClipLayer(): void {
    const c = this.clipLayer.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.setTransform(1, 0, 0, 1, -VIEW.x, -VIEW.y);
    c.clearRect(0, 0, W, H);
    const { clip } = this.rects;
    if (this.board) c.drawImage(this.board, clip.x, clip.y, clip.w, clip.h + 2, clip.x, clip.y, clip.w, clip.h + 2);
    else clipboardPlaceholder(c, { x: 0, y: 0, w: 0, h: 0 }, clip, { x: 0, y: 0, w: 0, h: 0 });
    // On MAPA the map's sheet lies over the board: the tabs go over it again, so the open one
    // still rises into the page and the sheet's foot never shows over the others (the owner, 12/12).
    if (this.open && this.tab === 'mapa') {
      this.drawTabs(c, false, false);
      this.drawTabs(c, true, false);
    }
  }

  /** Redraws, four times a second at most, when what it shows has changed. */
  update(dt: number): void {
    if (!this.open) return;
    this.timer += dt;
    if (this.messageLeft > 0) {
      this.messageLeft -= dt;
      if (this.messageLeft <= 0) this.key = '';
    }
    if (this.timer < 0.25 && this.key !== '') return;
    this.timer = 0;
    this.draw();
  }

  private toArt(event: PointerEvent): [number, number] {
    const box = this.canvas.getBoundingClientRect();
    return [VIEW.x + (event.clientX - box.left) / this.scale, VIEW.y + (event.clientY - box.top) / this.scale];
  }

  private regionAt(event: PointerEvent): Region | null {
    const [x, y] = this.toArt(event);
    return this.regions.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) ?? null;
  }

  private slide(region: Region, event: PointerEvent): void {
    const [x] = this.toArt(event);
    region.drag!(clamp((x - region.x - KNOB.w / 2) / (region.w - KNOB.w), 0, 1));
    this.key = '';
    this.draw();
  }

  private look(id: string): ButtonState {
    if (this.pressed === id) return 'pressed';
    return this.hover === id ? 'hover' : 'normal';
  }

  private stateKey(): string {
    const score = this.deps.score();
    const menu = this.deps.menu;
    const slots = this.deps.slots().map((slot) => slot?.savedAt ?? '-');
    return [
      this.tab,
      this.board ? 1 : 0,
      this.polaroid ? 1 : 0,
      percent(score.coverage),
      percent(score.overlap),
      percent(score.drift),
      Math.round(score.boomHeight * 2),
      this.tab === 'os' ? this.deps.sketch().toDataURL().length : 0,
      menu.shake(),
      menu.volume('master').toFixed(2),
      menu.volume('radio').toFixed(2),
      menu.volume('voices').toFixed(2),
      menu.volume('music').toFixed(2),
      menu.debug() ? menu.conservation() : '',
      this.quitArmed ? 1 : 0,
      this.gpuHelp ? 1 : 0,
      this.eraseArmed ? 1 : 0,
      this.hover,
      this.pressed,
      this.picked,
      menu.fullscreen() ? 1 : 0,
      menu.quality(),
      menu.look(),
      menu.engine(),
      menu.guides() ? 1 : 0,
      menu.assist() ? 1 : 0,
      menu.difficulty(),
      menu.invertPitch() ? 1 : 0,
      menu.invertRoll() ? 1 : 0,
      this.menuPage,
      this.listening ?? '',
      KEY_ACTIONS.map((action) => menu.keyFor(action.id)).join(','),
      menu.diorama() ? 1 : 0,
      this.messageLeft > 0 ? this.message : '',
      ...slots,
      this.thumbs.size,
    ].join('|');
  }

  draw(): void {
    const key = this.stateKey();
    if (key === this.key) return;
    this.key = key;
    const c = this.c;
    c.setTransform(1, 0, 0, 1, -VIEW.x, -VIEW.y);
    c.clearRect(0, 0, W, H);
    this.regions = [];
    if (this.board) c.drawImage(this.board, 0, 0);
    else this.drawBoard(c);
    this.drawTabs(c, false);
    this.drawTabs(c, true);
    if (this.tab === 'os') this.drawOrder(c);
    if (this.tab === 'menu') this.drawMenu(c);
    if (this.tab === 'contas') this.drawLedger(c);
    if (this.tab === 'piloto') this.drawPilot(c);
    if (this.tab === 'salvar') this.drawSaves(c);
    if (this.tab === 'mapa' && this.clipLayer.style.display !== 'none') this.drawClipLayer();
    if (this.tab === 'os' || this.tab === 'menu' || this.tab === 'salvar' || this.tab === 'contas') {
      const paper = this.rects.paper;
      const w = wideFor(L('FECHAR', 'CLOSE'));
      const fy = this.tab === 'salvar' ? this.saveRow : paper.y + paper.h - WIDE_H - 6;
      this.button(c, paper.x + paper.w - w - 8, fy, w, L('FECHAR', 'CLOSE'), () => this.deps.close());
    }
    if (this.messageLeft > 0 && this.message) {
      const w = textWidth(this.message) + 12;
      const paper = this.rects.paper;
      card(c, Math.round(paper.x + (paper.w - w) / 2), paper.y + paper.h - 20, w, 15, '#ffd23f');
      drawText(c, this.message, paper.x + paper.w / 2, paper.y + paper.h - 16, INK, 'center');
    }
  }

  /** The board drawn in code, at the agreed rectangles: the art's stand-in. */
  private drawBoard(c: Ctx): void {
    const { plate, clip, paper } = this.rects;
    clipboardPlaceholder(c, plate, clip, paper);
  }

  /**
   * The index-card tabs along the board's bottom rim, under the sheet (the
   * owner asked for them down there, and the column they had on the right is
   * gone: the board gets bigger). All the same width and evenly spaced,
   * rounded corners, a 1 px dark rim, light on top and shade under, a faint
   * card grain. The others sit in the rim, darker; the open one rises into the
   * sheet's foot in the sheet's own cream, so it reads as part of the page,
   * with its colour as a stripe at the bottom. Under the mouse a tab lightens.
   */
  private drawTabs(c: Ctx, active: boolean, record = true): void {
    const paper = this.rects.paper;
    const plate = this.rects.plate;
    const gap = 3;
    const span = paper.w - 16;
    const w = Math.floor((span - gap * (TABS.length - 1)) / TABS.length);
    const x0 = paper.x + 8 + Math.floor((span - (w * TABS.length + gap * (TABS.length - 1))) / 2);
    const foot = paper.y + paper.h;
    // Down to the art's last row: the tabs hang a little under the rim, where the art is clear.
    const bottom = Math.max(plate.y + plate.h, VIEW.y + VIEW.h) - 1;
    TABS.forEach((tab, index) => {
      const on = tab.id === this.tab;
      // From the title the board shows its MENU alone: no card tabs under it (owner, 13/12: a leftover MENU card).
      if (on !== active || this.solo) return;
      const x = x0 + index * (w + gap);
      const hover = this.hover === `tab-${tab.id}`;
      const y = on ? foot - 4 : foot + (hover ? 0 : 1);
      const h = bottom - y;
      const base = on ? '#f3e6c4' : darken(muted(tab.colour), 0.1);
      const colour = hover && !on ? lighten(base, 0.08) : base;
      // The card, its lower corners rounded by a pixel; the open one has no top rim, it is the sheet.
      rect(c, x, y, w, h - 1, INK);
      rect(c, x + 1, y, w - 2, h, INK);
      rect(c, x + 1, on ? y : y + 1, w - 2, h - (on ? 1 : 2), colour);
      if (!on) rect(c, x + 1, y + 1, w - 3, 1, lighten(colour, 0.14));
      rect(c, x + 1, y + h - 2, w - 2, 1, darken(colour, 0.16));
      for (let k = 0; k < 8; k += 1) {
        const gx = x + 2 + Math.floor(hash2(index * 13 + k, 7) * (w - 5));
        const gy = y + 2 + Math.floor(hash2(k, index * 5 + 3) * Math.max(1, h - 5));
        dot(c, gx, gy, darken(colour, 0.06));
      }
      if (on) rect(c, x + 2, y + h - 3, w - 4, 1, muted(tab.colour));
      drawText(c, tab.label, x + Math.floor(w / 2), y + Math.floor((h - 7) / 2) + (on ? 0 : 0), on ? INK : '#3e3226', 'center');
      if (record) this.regions.push({ id: `tab-${tab.id}`, x, y: on ? y : foot - 2, w, h: bottom - (on ? y : foot - 2), action: () => this.select(tab.id) });
    });
  }

  private drawOrder(c: Ctx): void {
    const paper = this.rects.paper;
    const x = paper.x + 8;
    const order = this.deps.order();
    const score = this.deps.score();
    const top = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    drawText(c, L(`ORDEM DE SERVIÇO ${String(order.number).padStart(2, '0')}`, `WORK ORDER ${String(order.number).padStart(2, '0')}`), x, top, INK);
    drawText(c, this.deps.clock(), paper.x + paper.w - 64, top, INK, 'right');
    drawText(c, order.farm, x, top + 12, RED);
    drawText(c, `${order.crop} · ${order.product}`, x, top + 24, INK);
    const pay = this.deps.pay();
    drawText(c, L(`PAGA ${reais(pay.full)} · ASSIM: ${reais(pay.now)}`, `PAYS ${reais(pay.full)} · AS IS: ${reais(pay.now)}`), x, top + 36, '#2f5a2a');
    drawText(c, L(`BARRA A ${bandText()} M DA LAVOURA · META 90%`, `BOOM ${bandText()} M OVER THE CROP · GOAL 90%`), x, top + 46, '#4a3a2a');
    stampRotated(c, this.deps.stamp(), paper.x + paper.w - 34, top + 22, -0.3, 0.85);
    // The sketch, twice its size in the corner.
    const sketch = this.deps.sketch();
    const sy = top + 58;
    c.drawImage(sketch, x, sy, sketch.width * 2, sketch.height * 2);
    const bars: [string, number, string, number | null][] = [
      [L('COBERTURA', 'COVERAGE'), score.coverage, GREEN, 0.9],
      [L('SOBREPOSIÇÃO', 'OVERLAP'), score.overlap, OCHRE, null],
      [L('DERIVA FORA', 'DRIFT OFF'), score.drift, RED, null],
    ];
    const by = sy + sketch.height * 2 + 8;
    bars.forEach(([label, value, colour, goal], index) => {
      const y = by + index * 12;
      drawText(c, label, x, y, INK);
      const bx = x + 84;
      const bw = 150;
      rect(c, bx, y - 1, bw + 2, 9, INK);
      rect(c, bx + 1, y, bw, 7, '#f5ead0');
      rect(c, bx + 1, y, Math.round(bw * clamp(value, 0, 1)), 7, colour);
      if (goal !== null) rect(c, bx + 1 + Math.round(bw * goal), y - 2, 1, 11, INK);
      drawText(c, percent(value), bx + bw + 30, y, INK, 'right');
    });
    this.deps.drawBoomHeight(c, score.boomHeight, by + 38, x, Math.min(paper.w - 20, 264));
  }

  /** PILOTO before the licence: what it waits for. (With it, the licence's layer covers the paper.) */
  private drawPilot(c: Ctx): void {
    const pilot = this.deps.pilot();
    if (pilot.licence) {
      this.placeLicence();
      return;
    }
    const paper = this.rects.paper;
    const x = paper.x + 10;
    let y = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    drawText(c, L('CARTEIRA DE PILOTO AGRÍCOLA', 'AG PILOT LICENSE'), x, y, RED);
    y += 16;
    for (const line of [
      L(`${pilot.name}: EM TESTE NA AERO BRASA.`, `${pilot.name}: ON TRIAL AT AERO BRASA.`),
      '',
      L('A DONA DULCE ENTREGA A CARTEIRA', 'DONA DULCE HANDS OVER THE LICENSE'),
      L('DEPOIS DO VOO DE TESTE: DECOLE,', 'AFTER THE TEST FLIGHT: TAKE OFF,'),
      L('PULVERIZE A SOJA DE TESTE AO SUL', 'SPRAY THE TEST SOY SOUTH OF'),
      L('DA PISTA (90%) E POUSE. O RÁDIO', 'THE STRIP (90%) AND LAND. THE RADIO'),
      L('VAI DIZENDO O QUE FAZER.', 'TELLS YOU WHAT TO DO.'),
      '',
      L(`HORAS DE VOO: ${pilot.hours} H`, `FLIGHT HOURS: ${pilot.hours} H`),
      L(`AERONAVE: ${pilot.aircraft}, ESTÁGIO ${pilot.stage}`, `AIRCRAFT: ${pilot.aircraft}, STAGE ${pilot.stage}`),
    ]) {
      drawText(c, line, x, y, INK);
      y += 12;
    }
    // Who already knows how to fly skips the test: the licence waits at the base.
    const skip = this.deps.skipTest;
    if (skip) this.button(c, x, y + 4, wideFor(L('PULAR O TESTE', 'SKIP THE TEST'), 96), L('PULAR O TESTE', 'SKIP THE TEST'), () => skip());
  }

  /** CONTAS: the notebook of money, the totals and the statement's last lines. */
  private drawLedger(c: Ctx): void {
    const paper = this.rects.paper;
    const ledger = this.deps.ledger();
    const x = paper.x + 10;
    const right = paper.x + paper.w - 12;
    let y = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    drawText(c, L('CADERNETA DE CONTAS', 'ACCOUNT BOOK'), x, y, RED);
    y += 14;
    const owed = ledger.owed.reduce((sum, item) => sum + item.value, 0);
    const totals: [string, number, string][] = [
      [L('NO BOLSO', 'IN POCKET'), ledger.cash, '#2f5a2a'],
      [L('DEVE À DONA DULCE', 'OWED TO DONA DULCE'), ledger.debt, RED],
      [L('FIADO NO BAR', 'BAR TAB'), ledger.tab, INK],
      [L('A RECEBER NA COOPERATIVA', 'DUE FROM THE CO-OP'), owed, '#2f5a2a'],
    ];
    for (const [label, value, colour] of totals) {
      drawText(c, label, x, y, INK);
      drawText(c, reais(value), right, y, colour, 'right');
      y += 11;
    }
    if (this.deps.name) {
      drawText(c, L('NOME NA PRAÇA', 'NAME IN TOWN'), x, y, INK);
      drawText(c, starRow(this.deps.name()), right, y, '#a8741a', 'right');
      y += 11;
    }
    y += 4;
    rect(c, x, y, right - x, 1, '#8a7a5a');
    y += 5;
    drawText(c, L('EXTRATO', 'STATEMENT'), x, y, RED);
    y += 12;
    const room = Math.max(1, Math.floor((paper.y + paper.h - WIDE_H - 10 - y) / 10));
    const lines = ledger.entries.slice(-room).reverse();
    for (const entry of lines) {
      drawText(c, L(`DIA ${entry.day}`, `DAY ${entry.day}`), x, y, '#4a3a2a');
      drawText(c, entry.text.slice(0, 30), x + 44, y, INK);
      const shown = entry.value === 0 ? '-' : entry.value > 0 ? `+${reais(entry.value)}` : reais(entry.value);
      drawText(c, shown, right, y, entry.value < 0 ? RED : '#2f5a2a', 'right');
      y += 10;
    }
  }

  /** A wide button from the sheet, `w` across, with its hover and pressed looks. */
  private button(c: Ctx, x: number, y: number, w: number, label: string, action: () => void, tint?: string): void {
    const id = `b-${x}-${y}`;
    wideButton(c, x, y, w, label, this.look(id), tint);
    this.regions.push({ id, x, y, w, h: WIDE_H, action });
  }

  private square(c: Ctx, x: number, y: number, sign: string, action: () => void): void {
    const id = `q-${x}-${y}`;
    squareButton(c, x, y, sign, this.look(id));
    this.regions.push({ id, x, y, w: SQUARE, h: SQUARE, action });
  }

  private toggle(c: Ctx, x: number, y: number, on: boolean, action: () => void): void {
    switchButton(c, x, y, on);
    this.regions.push({ id: `s-${x}-${y}`, x, y, w: SWITCH.w, h: SWITCH.h, action });
  }

  /** A slider 96 wide with − and + at its ends; dragged or clicked, it sets `value`. */
  private sliderRow(c: Ctx, x: number, y: number, value: number, set: (value: number) => void): void {
    this.square(c, x, y, '-', () => set(clamp(Math.round((value - 0.1) * 10) / 10, 0, 1)));
    const tx = x + SQUARE + 4;
    slider(c, tx, y + 3, 96, value);
    this.regions.push({ id: `r-${x}-${y}`, x: tx, y: y + 3, w: 96, h: KNOB.h, action: () => undefined, drag: (f) => set(Math.round(f * 20) / 20) });
    this.square(c, tx + 100, y, '+', () => set(clamp(Math.round((value + 0.1) * 10) / 10, 0, 1)));
  }

  /** MENU's help for a slow game: the chip in use, and how to send the browser to the strong one. */
  private drawGpuHelp(c: Ctx): void {
    const paper = this.rects.paper;
    const gpu = this.deps.menu.gpu();
    const x = paper.x + 10;
    let y = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    drawText(c, L('JOGO LENTO? A PLACA DE VÍDEO', 'GAME SLOW? THE GRAPHICS CARD'), x, y, RED);
    y += 14;
    drawText(c, L('O JOGO ESTÁ DESENHANDO NA:', 'THE GAME IS DRAWING ON:'), x, y, INK);
    y += 11;
    drawText(c, gpu.name, x + 8, y, gpu.software || gpu.integrated ? RED : '#2f5a2a');
    y += 11;
    const verdict = gpu.software
      ? [L('SEM PLACA: O NAVEGADOR DESENHA NO PROCESSADOR.', 'NO CARD: THE BROWSER DRAWS ON THE CPU.'), L('LIGUE A ACELERAÇÃO DE HARDWARE (PASSO 3).', 'TURN ON HARDWARE ACCELERATION (STEP 3).')]
      : gpu.integrated
        ? [L('ESSA É A PLACA DO PROCESSADOR, A MAIS FRACA.', "THAT'S THE CPU'S BUILT-IN CARD, THE WEAKER ONE."), L('SE O NOTEBOOK TEM OUTRA, SIGA OS PASSOS.', 'IF THE LAPTOP HAS ANOTHER, FOLLOW THE STEPS.')]
        : [L('ESSA É A PLACA BOA. SE AINDA ESTIVER LENTO,', "THAT'S THE GOOD CARD. IF IT'S STILL SLOW,"), L('BAIXE A QUALIDADE AQUI NO MENU.', 'LOWER THE QUALITY HERE IN THE MENU.')];
    for (const line of verdict) {
      drawText(c, line, x, y, INK);
      y += 11;
    }
    y += 5;
    for (const line of [
      L('NOTEBOOK COM DUAS PLACAS: MANDE O NAVEGADOR', 'LAPTOP WITH TWO CARDS: SEND THE BROWSER'),
      L('PARA A FORTE.', 'TO THE STRONG ONE.'),
      L('1. WINDOWS: CONFIGURAÇÕES > SISTEMA > TELA >', '1. WINDOWS: SETTINGS > SYSTEM > DISPLAY >'),
      L('   GRÁFICOS > O NAVEGADOR > ALTO DESEMPENHO.', '   GRAPHICS > THE BROWSER > HIGH PERFORMANCE.'),
      L('2. OU NO PAINEL DA PLACA DE VÍDEO: CONFIGURAR', "2. OR IN THE GRAPHICS CARD'S PANEL: MANAGE"),
      L('   3D > POR PROGRAMA > O NAVEGADOR > ALTO DESEMPENHO.', '   3D > PER PROGRAM > THE BROWSER > HIGH PERFORMANCE.'),
      L('3. NO NAVEGADOR: CONFIGURAÇÕES > SISTEMA >', '3. IN THE BROWSER: SETTINGS > SYSTEM >'),
      L('   ACELERAÇÃO DE HARDWARE LIGADA.', '   HARDWARE ACCELERATION ON.'),
      L('4. FECHE E ABRA O NAVEGADOR. PARA CONFERIR,', '4. CLOSE AND REOPEN THE BROWSER. TO CHECK,'),
      L('   DIGITE CHROME://GPU OU EDGE://GPU NO ENDEREÇO.', '   TYPE CHROME://GPU OR EDGE://GPU IN THE ADDRESS BAR.'),
    ]) {
      drawText(c, line, x, y, INK);
      y += 11;
    }
    this.button(c, x, y + 4, wideFor(L('VOLTAR', 'BACK'), 64), L('VOLTAR', 'BACK'), () => {
      this.gpuHelp = false;
    });
  }

  private drawMenu(c: Ctx): void {
    const paper = this.rects.paper;
    const menu = this.deps.menu;
    if (this.gpuHelp) {
      this.drawGpuHelp(c);
      return;
    }
    const x = paper.x + 10;
    const control = paper.x + paper.w - 184;
    let y = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    // The MENU in four pages (owner, 13/12: it was cramped): a button for each across the top, the open one in red.
    MENU_PAGES.forEach((page, index) => {
      const bx = paper.x + 10 + index * 83;
      this.button(c, bx, y - 2, 79, page.label, () => {
        this.menuPage = page.id;
        this.listening = null;
        this.quitArmed = false;
      }, page.id === this.menuPage ? RED : undefined);
    });
    y += 24;
    const bottom = paper.y + paper.h - WIDE_H - 8;
    if (this.menuPage === 'teclas') {
      this.drawKeys(c, x, y - 4, bottom);
      return;
    }
    const step = 24;
    const row = (label: string, name?: IconName): number => {
      if (name) icon(c, name, x, y + 1);
      drawText(c, label, x + 20, y + 6, INK);
      for (let dx = x; dx < control - 6; dx += 3) dot(c, dx, y + 13, PAPER_DARK);
      const at = y;
      y += step;
      return at;
    };
    if (this.menuPage === 'video') {
      const qualityY = row(L('QUALIDADE', 'QUALITY'), 'qualidade');
      this.button(c, control, qualityY, 96, menu.quality(), () => menu.cycleQuality());
      const lookY = row(L('VISUAL', 'LOOK'), 'video');
      this.button(c, control, lookY, 96, menu.look(), () => menu.toggleLook());
      if (menu.lookPending()) drawText(c, L('AO REINICIAR', 'ON RESTART'), control + 100, lookY + 6, RED);
      const guidesY = row(L('GUIAS NA TELA', 'ON-SCREEN GUIDES'), 'video');
      this.toggle(c, control, guidesY + 3, menu.guides(), () => menu.toggleGuides());
      const dioramaY = row(L('EFEITO MAQUETE', 'TILT-SHIFT'), 'video');
      this.toggle(c, control, dioramaY + 3, menu.diorama(), () => menu.toggleDiorama());
      if (menu.diorama() && !menu.dioramaShows()) drawText(c, L('SÓ NA ALTA', 'HIGH ONLY'), control + SWITCH.w + 6, dioramaY + 6, RED);
      const fullY = row(L('TELA CHEIA', 'FULL SCREEN'), 'tela-cheia');
      this.toggle(c, control, fullY + 3, menu.fullscreen(), () => menu.toggleFullscreen());
      const gpuY = row(L('PLACA DE VÍDEO', 'GRAPHICS CARD'), 'video');
      this.button(c, control, gpuY, 96, L('AJUDA', 'HELP'), () => {
        this.gpuHelp = true;
      });
      const weak = menu.gpu();
      if (weak.integrated || weak.software) drawText(c, L('JOGO LENTO?', 'GAME SLOW?'), control + 100, gpuY + 6, RED);
      if (menu.debug()) {
        const at = row(L('CONSERVAÇÃO (DEBUG)', 'CONDITION (DEBUG)'));
        this.button(c, control, at, 140, menu.conservation(), () => menu.cycleConservation());
      }
      return;
    }
    if (this.menuPage === 'som') {
      const engineY = row(L('SOM DO MOTOR', 'ENGINE SOUND'), 'som');
      this.button(c, control, engineY, 96, menu.engine(), () => menu.toggleEngine());
      for (const [kind, label, name] of [['master', L('VOLUME GERAL', 'MASTER VOLUME'), 'som'], ['radio', L('VOLUME DO RÁDIO', 'RADIO VOLUME'), 'radio'], ['voices', L('VOLUME DAS VOZES', 'VOICES VOLUME'), 'radio'], ['music', L('VOLUME DA MÚSICA', 'MUSIC VOLUME'), 'som']] as const) {
        const at = row(label, name);
        this.sliderRow(c, control, at, menu.volume(kind), (value) => menu.setVolume(kind, value));
        drawText(c, percent(menu.volume(kind)), control + 166, at + 6, INK, 'right');
      }
      return;
    }
    // CONTROLES. First the difficulty (owner, 16/12) and the assistance (15/12): the way to fly drawn in the air.
    const difficultyY = row(L('DIFICULDADE', 'DIFFICULTY'), 'controles');
    this.button(c, control, difficultyY, 96, menu.difficulty() === 'pia' ? L('PIÁ', 'ROOKIE') : L('PILOTO', 'PILOT'), () => menu.toggleDifficulty());
    const assistY = row(L('ASSISTÊNCIA: CAMINHO NO AR', 'ASSIST: PATH IN THE AIR'), 'controles');
    this.toggle(c, control + 60, assistY + 3, menu.assist(), () => menu.toggleAssist());
    const pitchY = row(L('MOUSE: CIMA/BAIXO INVERTIDO', 'MOUSE: INVERT UP/DOWN'), 'mouse');
    this.toggle(c, control + 60, pitchY + 3, menu.invertPitch(), () => menu.toggleInvertPitch());
    const rollY = row(L('MOUSE: LADOS INVERTIDOS', 'MOUSE: INVERT SIDES'), 'mouse');
    this.toggle(c, control + 60, rollY + 3, menu.invertRoll(), () => menu.toggleInvertRoll());
    const shakeY = row(L('SACUDIDA DA CÂMERA', 'CAMERA SHAKE'), 'sacudida');
    this.sliderRow(c, control, shakeY, menu.shake(), (value) => {
      // Three stops: none, half, all.
      const stop = value < 0.25 ? 0 : value < 0.75 ? 0.5 : 1;
      while (menu.shake() !== stop) menu.cycleShake();
    });
    drawText(c, `${Math.round(menu.shake() * 100)}%`, control + 166, shakeY + 6, INK, 'right');
    if (this.solo) return;
    const quitY = row(L('SAIR DO JOGO', 'QUIT GAME'));
    this.button(c, control, quitY, wideFor(L('CLIQUE DE NOVO', 'CLICK AGAIN'), 96), this.quitArmed ? L('CLIQUE DE NOVO', 'CLICK AGAIN') : L('SAIR', 'QUIT'), () => {
      if (this.quitArmed) menu.quit();
      this.quitArmed = !this.quitArmed;
    }, this.quitArmed ? RED : undefined);
  }

  /**
   * TECLAS: each action and its key, in two columns. A click on a key waits for the next
   * key pressed (Esc gives up); a key another action had is swapped. PADRÃO puts them all back.
   */
  private drawKeys(c: Ctx, x: number, top: number, bottom: number): void {
    const menu = this.deps.menu;
    const perColumn = Math.ceil(KEY_ACTIONS.length / 2);
    // Tight on the board's paper: the last row must clear PADRÃO and FECHAR.
    const step = Math.min(21, Math.floor((bottom - 2 - top) / perColumn));
    KEY_ACTIONS.forEach((action, index) => {
      const column = Math.floor(index / perColumn);
      const cx = x + column * 172;
      const cy = top + (index % perColumn) * step;
      drawText(c, action.label, cx, cy + 6, INK);
      const waiting = this.listening === action.id;
      this.button(c, cx + 112, cy, 50, waiting ? '...' : keyName(menu.keyFor(action.id)), () => {
        this.listening = waiting ? null : action.id;
      }, waiting ? RED : undefined);
    });
    this.button(c, x, bottom, wideFor(L('PADRÃO', 'DEFAULT'), 60), L('PADRÃO', 'DEFAULT'), () => {
      menu.resetKeys();
      this.listening = null;
    });
    if (this.listening) drawText(c, L('APERTE A TECLA · ESC DESISTE', 'PRESS THE KEY · ESC CANCELS'), x + 70, bottom + 6, RED);
  }

  private thumb(state: SaveState): HTMLImageElement | null {
    if (!state.thumbnail) return null;
    const cached = this.thumbs.get(state.savedAt);
    if (cached) return cached.complete ? cached : null;
    const img = new Image();
    img.onload = () => {
      this.key = '';
      this.draw();
    };
    img.src = state.thumbnail;
    this.thumbs.set(state.savedAt, img);
    return null;
  }

  /**
   * Three polaroids twice their size across the sheet, a little over each
   * other and a little up and down, each held by a strip of tape. The picked
   * one comes to the front in a ring of red pen; the buttons act on it.
   */
  private drawSaves(c: Ctx): void {
    const paper = this.rects.paper;
    const top = Math.max(paper.y + 6, this.rects.clip.y + this.rects.clip.h + 3);
    drawText(c, L('SALVAR E CARREGAR', 'SAVE AND LOAD'), paper.x + 10, top, RED);
    const slots = this.deps.slots();
    const pw = POLAROID.w * 2;
    const ph = POLAROID.h * 2;
    const step = Math.floor((paper.w - pw) / Math.max(1, slots.length - 1));
    const x0 = paper.x + Math.round((paper.w - (step * (slots.length - 1) + pw)) / 2);
    const y0 = top + 12;
    const lift = [4, 0, 6];
    const order = slots.map((_, index) => index).filter((index) => index !== this.picked).concat(this.picked);
    for (const index of order) {
      const x = x0 + index * step;
      const y = y0 + (lift[index] ?? 0);
      this.drawPolaroid(c, x, y, slots[index] ?? null);
      tape(c, x + pw / 2 - TAPE.w, y - 5, 2);
      if (index === this.picked) penMark(c, x - (MARK.w * 2 - pw) / 2, y - (MARK.h * 2 - ph) / 2 - 2, 2);
      this.regions.push({ id: `p-${index}`, x, y, w: pw, h: ph, action: () => {
        this.picked = index;
        this.eraseArmed = false;
      } });
    }
    // Later regions win nothing: a click finds the first, so the front one goes first.
    this.regions.sort((a, b) => (a.id === `p-${this.picked}` ? -1 : b.id === `p-${this.picked}` ? 1 : 0));
    const slot = slots[this.picked] ?? null;
    const by = y0 + ph + 10;
    this.saveRow = by;
    let bx = paper.x + 8;
    this.button(c, bx, by, wideFor(L('SALVAR', 'SAVE')), L('SALVAR', 'SAVE'), () => {
      this.note(this.deps.save(this.picked) ? L(`SALVO NO ESPAÇO ${this.picked + 1}`, `SAVED IN SLOT ${this.picked + 1}`) : L('NÃO DEU PARA SALVAR', 'COULD NOT SAVE'));
    });
    bx += wideFor(L('SALVAR', 'SAVE')) + 4;
    if (slot) {
      this.button(c, bx, by, wideFor(L('CARREGAR', 'LOAD')), L('CARREGAR', 'LOAD'), () => {
        if (!this.deps.load(this.picked)) this.note(L('NÃO DEU PARA CARREGAR', 'COULD NOT LOAD'));
      });
      bx += wideFor(L('CARREGAR', 'LOAD')) + 4;
      const label = this.eraseArmed ? L('DE NOVO', 'AGAIN') : L('APAGAR', 'DELETE');
      this.button(c, bx, by, wideFor(label, 48), label, () => {
        if (this.eraseArmed) {
          this.deps.erase(this.picked);
          this.note(L(`ESPAÇO ${this.picked + 1} APAGADO`, `SLOT ${this.picked + 1} DELETED`));
        }
        this.eraseArmed = !this.eraseArmed;
      }, this.eraseArmed ? RED : undefined);
    }
  }

  /** A polaroid twice its size: the frame (the art, or a thick white one), the picture or VAZIO, the date on its strip. */
  private drawPolaroid(c: Ctx, x: number, y: number, slot: SaveState | null): void {
    const { photo, strip } = this.rects;
    const k = 2;
    rect(c, x + 3, y + 3, POLAROID.w * k, POLAROID.h * k, 'rgba(30,24,20,0.45)');
    if (this.polaroid) c.drawImage(this.polaroid, x, y, POLAROID.w * k, POLAROID.h * k);
    else {
      rect(c, x, y, POLAROID.w * k, POLAROID.h * k, '#7a5f43');
      rect(c, x + 1, y + 1, POLAROID.w * k - 2, POLAROID.h * k - 2, '#f7f2e6');
      rect(c, x + photo.x * k, y + photo.y * k, photo.w * k, photo.h * k, '#17110f');
    }
    const px0 = x + photo.x * k;
    const py0 = y + photo.y * k;
    const picture = slot ? this.thumb(slot) : null;
    if (picture) c.drawImage(picture, px0, py0, photo.w * k, photo.h * k);
    else if (!slot) {
      for (let py = 0; py < photo.h * k; py += 4) for (let px = (py / 4) % 2 ? 2 : 0; px < photo.w * k; px += 4) dot(c, px0 + px, py0 + py, '#2c2622');
      drawText(c, L('VAZIO', 'EMPTY'), px0 + (photo.w * k) / 2, py0 + (photo.h * k) / 2 - 3, PAPER_SHADE, 'center');
    }
    const when = slot ? polaroidDate(slot.savedAt) : null;
    drawText(c, when ? `${when.day} ${when.time}` : '--/--/--', x + (strip.x + strip.w / 2) * k, y + strip.y * k + Math.floor((strip.h * k - 7) / 2), '#4a3a2a', 'center');
  }
}

/** The board drawn in code: a worn plate, a metal clip and a sheet, for when there is no art. */
export function clipboardPlaceholder(c: Ctx, plate: Box, clip: Box, paper: Box): void {
  rect(c, plate.x + 2, plate.y + 2, plate.w, plate.h, 'rgba(30,24,20,0.5)');
  rect(c, plate.x, plate.y, plate.w, plate.h, INK);
  rect(c, plate.x + 1, plate.y + 1, plate.w - 2, plate.h - 2, '#c48a4a');
  for (let i = 0; i < (plate.w * plate.h) / 40; i += 1) {
    const sx = plate.x + 1 + ((i * 7919) % (plate.w - 2));
    const sy = plate.y + 1 + ((i * 104729) % (plate.h - 2));
    if (sx > paper.x - 1 && sx < paper.x + paper.w && sy > paper.y - 1 && sy < paper.y + paper.h) continue;
    dot(c, sx, sy, i % 3 === 0 ? '#b8542a' : '#a8693a');
  }
  rect(c, paper.x + 1, paper.y + 1, paper.w, paper.h, 'rgba(30,24,20,0.35)');
  rect(c, paper.x, paper.y, paper.w, paper.h, '#f0d9aa');
  rect(c, paper.x, paper.y, paper.w, 1, '#fbf3dc');
  rect(c, clip.x, clip.y, clip.w, clip.h, INK);
  rect(c, clip.x + 1, clip.y + 1, clip.w - 2, clip.h - 2, METAL);
  rect(c, clip.x + 1, clip.y + clip.h - 3, clip.w - 2, 2, METAL_DARK);
  dot(c, clip.x + 4, clip.y + Math.floor(clip.h / 2), METAL_DARK);
  dot(c, clip.x + clip.w - 5, clip.y + Math.floor(clip.h / 2), METAL_DARK);
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number): number => Math.round(clamp(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount), 0, 255));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
const lighten = (hex: string, amount: number): string => shade(hex, amount);
const darken = (hex: string, amount: number): string => shade(hex, -amount);
/** A tab's colour, a third of the way to the board's grey-beige: quieter, of the same family as the board. */
function muted(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const mix = (v: number, to: number): number => Math.round(v + (to - v) * 0.35);
  const r = mix((n >> 16) & 255, 0xb8);
  const g = mix((n >> 8) & 255, 0xa8);
  const b = mix(n & 255, 0x8c);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
