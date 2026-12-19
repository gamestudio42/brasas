/**
 * The pilot's HUD, in pixel art: the work order on its clipboard (top left),
 * the windsock (top right), the tape compass (top centre) and the Carcará
 * Seriema 260's panel across the bottom, always there in every camera.
 *
 * Every piece is a small canvas at the HUD's own resolution, shown enlarged by
 * a whole factor (2× to 4×, by the window's height) with `image-rendering:
 * pixelated`. A piece is redrawn only when what it shows changes, read at the
 * resolution it can show it; the work order's sketch is read from the
 * coverage raster four times a second. Nothing here touches the DOM per frame
 * otherwise.
 *
 * The panel is clickable when the mouse is free (the elastic holding the
 * stick, or Esc): the lights, the boom, the map, the radio and the throttle.
 *
 * The panel shows the aircraft's state of conservation (conservation.ts): its
 * plate is that stage's art, and the worn stages give the parts drawn here
 * their faults: a needle that shakes, a lamp that drops out, a hissing radio.
 */
import { clipboardPlaceholder } from './clipboard';
import { HELP_KEYS_SIZE, drawHelp, type HelpSpot } from './help-layer';
import { TOUCH } from './ground';
import { CONSERVATION_START, defectsOf, type Conservation } from './conservation';
import { CONTRACT_FIELDS, FIELD_CANE, FIELD_CORN, FIELD_PASTURE, FIELD_RICE, type FieldPolygon } from '../world/map-mvp';
import { DOSE_DOUBLE, DOSE_TREATED, GRID_CELL, GRID_HALF, GRID_SIZE, IDEAL_HIGH, IDEAL_LOW, SWATH_HALF } from './drift';
import { LINE_HEIGHT, drawText, textWidth } from './pixel-font';
import { cutMarks } from './key-marks';
import { coarseFraction, dialAngle, fineFraction, RADIO_COARSE_MAX, RADIO_FINE_MAX } from './dial-scale';
import { PLAYER } from './campaign';
import { portraitFile, type Expression } from './portraits';
import { heightTone } from './height-ruler';
import { LEDS_SIDE, barReading, ledColour, type SwathLine } from './light-bar';
import {
  CREAM,
  EARTH,
  GREEN,
  INK,
  LCD,
  LCD_DARK,
  LCD_INK,
  METAL,
  METAL_DARK,
  OCHRE,
  OLIVE,
  OLIVE_DARK,
  OLIVE_LIGHT,
  PAPER_DARK,
  PAPER_SHADE,
  RED,
  SKY,
  YELLOW,
  card,
  compassStep,
  disc,
  dot,
  handCursor,
  hash2,
  line,
  planeTop,
  rect,
  ring,
  scratch,
  screw,
  stampRotated,
  type Ctx,
} from './pixel-draw';
// T, not L: L is the panel's layout here.
import { L as T, pick } from './lang.ts';

export interface CockpitState {
  /** m/s. */
  speed: number;
  /** Over the ground under the aircraft, m. */
  height: number;
  /** Radians, positive right wing down. */
  bank: number;
  /** Radians, nose up. */
  pitch: number;
  /** The game's heading: atan2(forward.x, forward.z). */
  heading: number;
  x: number;
  z: number;
  /** Where the wind blows to, m/s. */
  windX: number;
  windZ: number;
  /** Where it comes from, degrees clockwise from the north. */
  windFrom: number;
  spraying: boolean;
  /** 0..1. */
  calda: number;
  fuel: number;
  throttle: number;
  /** The stick as worked: −1..1, right wing down; −1..1, pulled back (nose up). */
  stickRoll: number;
  stickPitch: number;
  /** The speed the throttle holds, m/s. */
  targetSpeed: number;
  coverage: number;
  overlap: number;
  driftOff: number;
  /** The boom's height over the crop, m (drift.ts, swathAt). */
  boomHeight: number;
  /** On the wheels: the work order says CHÃO instead of a height. */
  onGround?: boolean;
  elastic: boolean;
  lights: boolean;
  /** The ignition key: on or off (owner, 13/12). */
  engineOn?: boolean;
  /** The music on (the tape player plays). */
  musicOn?: boolean;
  crashed: boolean;
  /** Where the contract's talhões are. */
  bearing: number;
  distance: number;
  /**
   * Low and near a strip: the sink the wheels will meet (m/s, positive down)
   * and the height, for the landing gauge; null otherwise.
   */
  landing?: { sink: number; height: number } | null;
  /** The day's clock, HH:MM, at the radio's top right. */
  clock?: string;
}

export interface CockpitActions {
  toggleSpray(): void;
  toggleLights(): void;
  /** The ignition key turned (G, or a click on it). */
  toggleEngine?(): void;
  /** The tape player over the radio clicked: the music on or off (the same as B). */
  toggleMusic?(): void;
  toggleMap(): void;
  toggleElastic(): void;
  /** The clipboard in the corner clicked: open it, on the work order. */
  openClipboard(): void;
  /** The throttle dragged: a new target speed, m/s. */
  setTargetSpeed(value: number): void;
}

/** The target speed's range, m/s, as the wheel sets it. */
export const SPEED_MIN = 48;
export const SPEED_MAX = 82;
/** Under this the elastic does not hold the stick, m. */
export const ELASTIC_FLOOR = 15;

const STALL_KMH = 140;
const SPEED_DIAL = [60, 320] as const;
export const PANEL_H = 76;

/**
 * Who talks on the radio. Dona Rosália, who keeps the boarding house and the
 * town's AM station, is the voice: the news, the weather, the gossip, the
 * contracts, the tips. Dona Dulce, who owns Aero Brasa and flies no more,
 * comes on only for the firm: the instalment, the hangar's orders, the
 * hiring test, the day's end with the debt.
 */
export type RadioVoice = 'dulce' | 'rosalia';
/** A line on the radio: who says it, her face (game/portraits.ts), two lines of 22 letters. */
export interface RadioLine {
  who: RadioVoice;
  expression?: Expression;
  lines: [string, string];
}
/** The radio's portrait, in the panel's pixels, over the speaker's grille left of the display. */
const RADIO_FACE = { x: 453, y: 23, size: 25 } as const;
const PANEL_BLOCK = 634;
/**
 * The panel's layout, in the block's pixels: where the art
 * (public/hud/painel-fundo-0..3.png, made by scripts/hud-painel.py) has its
 * wells. The script fits each stage's art to these numbers; change them and
 * change its WELLS and knots too.
 */
const L = {
  dials: [43, 105, 167] as const,
  dialY: 38,
  dialR: 23,
  stick: { x: 206, y: 12, w: 27, h: 47 },
  boot: { x: 204, y: 59, w: 32, h: 13 },
  /** The fuel and spray tank: two round needle gauges side by side (owner, 13/12: "mais integrados ao painel"). */
  gauges: [{ x: 258, y: 26 }, { x: 288, y: 26 }] as const,
  gaugeR: 10,
  rail: { x: 325, w: 15, top: 17, bottom: 52 },
  reading: { x: 318, y: 60, w: 33, h: 7 },
  slot: { x: 361, y: 20, w: 9, h: 34 },
  boomLamp: { x: 379, y: 64 },
  lights: { x: 424, y: 13 },
  map: { x: 424, y: 31 },
  /** The ignition: a lock and its key, between the two tubes (owner, 13/12). */
  ignition: { x: 273, y: 57 },
  elasticLamp: { x: 407, y: 58 },
  /** The boom's height: green in the band, yellow near, red off (game/height-ruler.ts). */
  heightLamp: { x: 392, y: 28 },
  radio: { x: 446, y: 12, w: 181, h: 55 },
  lcd: { x: 481, y: 23, w: 132, h: 23 },
  tuner: { x: 481, y: 53, w: 41, h: 8 },
  next: { x: 534, y: 53, w: 34, h: 8 },
  mute: { x: 580, y: 53, w: 32, h: 8 },
  /** The parts' columns, [x, width]: what each restores and redraws. */
  parts: {
    /** The two gauges and the ignition under them, one column (they share it). */
    gauges: [246, 56],
    throttle: [302, 48],
    boom: [350, 35],
    switches: [385, 60],
    radio: [445, 189],
  },
} as const;
/**
 * The collapsed clipboard in the corner: its plate, clip and sheet, in the
 * art's pixels (public/hud/prancheta-recolhida.png, when there is one).
 */
const ORDER_W = 150;
const ORDER_H = 112;
const ORDER_ART = { plate: { x: 4, y: 8, w: 142, h: 104 }, clip: { x: 52, y: 0, w: 47, h: 15 }, paper: { x: 10, y: 16, w: 130, h: 90 } };
/** The boom height scale on the card, m: 0 to this. */
const BOOM_SCALE = 20;
const SKETCH = { x: 13, y: 29, w: 124, h: 41 };
const WIND_W = 86;
const WIND_H = 66;
const COMPASS_W = 170;
const COMPASS_H = 32;
const RADIO_ROTATE = 15;
/** The guide's swath, m: the ideal height's (drift.ts). */
const SWATH = 2 * SWATH_HALF;
const TOAST_W = 300;
/** The swath light bar over the panel's top edge (light-bar.ts): the LEDs, then FAIXA N/T. */
/**
 * The panel clock (the owner, 12/12: a needle clock on the panel): a small round
 * clock screwed on top of the panel's edge, over the speed dial, as the old
 * crop dusters had an aftermarket one. Hours and minutes of the day's clock.
 */
const CLOCK_W = 34;
const CLOCK_H = 37;
/** The pocket tape player on the panel's edge, over the radio (public/hud/walkman-0|1.png, scripts/hud-walkman.py). */
const TAPE_W = 42;
const TAPE_H = 40;
/** The owner's lock (public/hud/cabine/fechadura-hd.png, cilindro-hd.png): its canvas in the art's pixels, and the
 * panel pixels it covers. Finer than the panel's pixel, so the generated art reads (owner, 13/12). */
const LOCK_W = 96;
const LOCK_H = 98;
const LOCK_ON_PANEL = 26;
/** The keyring hung from the key's bow (pino-hd, fita-hd), in the lock's fine pixels: its canvas, the pivot in it,
 * and the art's scale (the 3D cabin's ring is too long for the 2D panel, which ends at the screen's foot). */
const RING_W = 140;
const RING_H = 120;
const RING_PIVOT = { x: 70, y: 6 };
const RING_SCALE = 0.6;
/** The bow from the lock's centre, as a share of its size: above it with the key upright, right of it turned. */
const BOW = 0.26;
/** The owner's lever handles (public/hud/cabine/manete-hd.png, bola-hd.png, scripts/hud-alavancas.py), drawn over
 * their wells at 4 fine pixels to the panel's, like the lock, wider than their slots (owner, 13/12): the throttle's T grip and the spray valve's red ball. */
const HANDLE_FINE = 4;
const THROTTLE_PAD = { x: 9, top: 3, bottom: 3 };
const BOOM_PAD = { x: 4, top: 5 };
/** The grip's middle, down from the sprite's top, in fine pixels (the stem hangs below it, into the slot). */
const GRIP_MID = 22;
/** The ball's middle, down from the sprite's top. */
const BALL_MID = 28;
const BAR_W = 168;
const BAR_H = 13;
const LED_W = 5;
const LED_STEP = 7;
/** The sink arc's end, m/s (the radio altimeter's foot, on final). */
const SINK_DIAL = 7;

const kmh = (ms: number): number => ms * 3.6;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const percent = (value: number): string => `${Math.round(clamp(value, 0, 1) * 100)}%`;
const CARDINALS = pick(['N', 'L', 'S', 'O'], ['N', 'E', 'S', 'W']);
const COMPASS_POINTS = pick(['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'], ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']);
const pointOf = (degrees: number): string => COMPASS_POINTS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;

export function cropOf(kind: number): { crop: string; product: string } {
  if (kind === FIELD_CORN) return { crop: T('MILHO', 'CORN'), product: T('INSETICIDA', 'INSECTICIDE') };
  if (kind === FIELD_CANE) return { crop: T('CANA', 'CANE'), product: T('MATURADOR', 'RIPENER') };
  if (kind === FIELD_PASTURE) return { crop: T('PASTO', 'PASTURE'), product: T('HERBICIDA', 'HERBICIDE') };
  if (kind === FIELD_RICE) return { crop: T('ARROZ', 'RICE'), product: T('FUNGICIDA', 'FUNGICIDE') };
  return { crop: T('SOJA', 'SOY'), product: T('FUNGICIDA', 'FUNGICIDE') };
}

/** The wind band a pilot reads off the sock. */
function windBand(speedKmh: number): { label: string; fill: string; ink: string } {
  if (speedKmh < 12) return { label: T('BOM P/ VOAR', 'GOOD TO FLY'), fill: GREEN, ink: INK };
  if (speedKmh < 20) return { label: T('ATENÇÃO', 'CAUTION'), fill: YELLOW, ink: INK };
  return { label: T('PARAR', 'STOP'), fill: RED, ink: CREAM };
}

/** A canvas piece of the HUD at its own resolution. */
/** A ladybug, 11 x 10 pixels, red with black spots, a pixel in from the corner. */
function drawLadybug(c: Ctx): void {
  const dark = '#1b130e';
  const red = '#c23a24';
  const boxes: [number, number, number, number, string][] = [
    [4, 0, 1, 1, dark], [6, 0, 1, 1, dark], [3, 1, 5, 2, dark],
    [2, 3, 7, 5, red], [1, 4, 9, 3, red], [3, 8, 5, 1, red],
    [5, 3, 1, 6, dark], [3, 4, 1, 1, dark], [7, 4, 1, 1, dark], [2, 6, 1, 1, dark], [8, 6, 1, 1, dark],
    [4, 7, 1, 1, dark], [6, 7, 1, 1, dark], [3, 3, 1, 1, '#e8765a'],
  ];
  c.clearRect(0, 0, 13, 12);
  for (const [x, y, w, h, colour] of boxes) {
    c.fillStyle = colour;
    c.fillRect(x + 1, y + 1, w, h);
  }
}

class Piece {
  readonly canvas = document.createElement('canvas');
  readonly c: Ctx;
  key = '';
  constructor(
    public w: number,
    public h: number,
    clickable = false,
  ) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.className = 'px';
    this.canvas.style.pointerEvents = clickable ? 'auto' : 'none';
    this.c = this.canvas.getContext('2d')!;
    this.c.imageSmoothingEnabled = false;
    document.body.appendChild(this.canvas);
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.c.imageSmoothingEnabled = false;
    this.key = '';
  }

  place(scale: number, left: number | null, top: number | null, right: number | null = null, bottom: number | null = null): void {
    const style = this.canvas.style;
    style.width = `${this.w * scale}px`;
    style.height = `${this.h * scale}px`;
    style.left = left === null ? '' : `${left}px`;
    style.top = top === null ? '' : `${top}px`;
    style.right = right === null ? '' : `${right}px`;
    style.bottom = bottom === null ? '' : `${bottom}px`;
  }

  /** True once per change of `key`: draw then. */
  changed(key: string): boolean {
    if (key === this.key) return false;
    this.key = key;
    return true;
  }
}

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
  action: 'spray' | 'lights' | 'map' | 'elastic' | 'radio-next' | 'radio-mute' | 'throttle' | 'engine';
}

interface ContractInfo {
  number: number;
  farm: string;
  crop: string;
  product: string;
  fields: { id: number; points: readonly { x: number; z: number }[] }[];
}

export class Cockpit {
  scale = 3;
  private readonly order = new Piece(ORDER_W, ORDER_H, true);
  /** The collapsed clipboard's art, once loaded. */
  private orderArt: HTMLImageElement | null = null;
  private readonly wind = new Piece(WIND_W, WIND_H);
  private readonly compass = new Piece(COMPASS_W, COMPASS_H);
  private readonly panel = new Piece(PANEL_BLOCK, PANEL_H, true);
  /** The debug's ladybug over the panel's corner (owner, 13/12: the H: DEBUG card was ugly). */
  private readonly hint = new Piece(13, 12, true);
  private readonly toastPiece = new Piece(TOAST_W, 15);
  /** The swath light bar, over the panel (or the 3D cabin's dash). */
  private readonly barPiece = new Piece(BAR_W, BAR_H);
  /** The needle clock on the panel's top edge. */
  private readonly clockPiece = new Piece(CLOCK_W, CLOCK_H);
  /** The tape player: off and playing. */
  private readonly tapePiece = new Piece(TAPE_W, TAPE_H, true);
  private readonly tapeArt: (HTMLImageElement | null)[] = [null, null];
  /** The owner's stick (public/hud/manche.png, scripts/hud-manche.py), upright, its foot at the bottom. */
  private stickArt: HTMLImageElement | null = null;
  /** The lock over the panel art's own, on a canvas of its own: the plate, and the cylinder with the key. */
  private readonly lockPiece = new Piece(LOCK_W, LOCK_H, true);
  private readonly lockArt: { plate: HTMLImageElement | null; cylinder: HTMLImageElement | null; pin: HTMLImageElement | null; ribbon: HTMLImageElement | null } = { plate: null, cylinder: null, pin: null, ribbon: null };
  /** The keyring's canvas, below the lock's, swinging. */
  private readonly ringPiece = new Piece(RING_W, RING_H);
  private lockScale = 1;
  private readonly handleArt: { grip: HTMLImageElement | null; ball: HTMLImageElement | null } = { grip: null, ball: null };
  private readonly throttlePiece = new Piece((L.rail.w + THROTTLE_PAD.x * 2) * HANDLE_FINE,
    (L.rail.bottom - L.rail.top + THROTTLE_PAD.top + THROTTLE_PAD.bottom) * HANDLE_FINE);
  private readonly boomPiece = new Piece((L.slot.w + BOOM_PAD.x * 2) * HANDLE_FINE, (L.slot.h + BOOM_PAD.top) * HANDLE_FINE);
  /** The help layer (F1), over the whole window. */
  private readonly helpPiece = new Piece(1, 1);
  /** Whether the help layer is up. */
  helpOn = false;
  /** Set by the game while a screen covers the cockpit: the radio's lines do not move on. */
  radioHeld = false;
  /** The ladybug's canvas: the game shows it where the debug tools are and opens the panel on its click. */
  get debugBug(): HTMLCanvasElement {
    return this.hint.canvas;
  }
  /** One panel item's balloon alone, by its help name (the guided test flight), or none. */
  focus: string | null = null;
  private readonly stamp: HTMLCanvasElement;
  private readonly sketch: ImageData;
  private readonly regions: Region[] = [];
  private contract: ContractInfo = { number: 1, farm: '', crop: '', product: '', fields: [] };
  /** The sketch's pixels, read from the raster four times a second; and the next swath. */
  private sketchTimer = 0;
  private sketchKey = '';
  private nextSwath: { corners: [number, number][]; flag: [number, number]; line: SwathLine; ends: [{ x: number; z: number }, { x: number; z: number }] } | null = null;
  /**
   * The GPS light bar is on (owner, 12/12: the game is before GPS; it comes in
   * chapter 4). Before that the flaggers on the ground show the swath (world/flaggers.ts).
   */
  gps = true;

  /** The next swath's line on the ground, its two ends (world), or null: the flaggers stand there. */
  get swathEnds(): readonly [{ x: number; z: number }, { x: number; z: number }] | null {
    return this.nextSwath?.ends ?? null;
  }

  /** The next swath for the assistance's path (game/assist-path.ts): its ends, the way the one after lies, the spacing. */
  get swathGuide(): { ends: readonly [{ x: number; z: number }, { x: number; z: number }]; normal: { x: number; z: number }; spacing: number } | null {
    const next = this.nextSwath;
    return next ? { ends: next.ends, normal: next.line.n, spacing: this.swathWidth } : null;
  }
  private sketchView = { e0: 0, n1: 0, s: 1, ox: 0, oy: 0 };
  private radioTime = 0;
  private radioIndex = 0;
  radioOn = true;
  private toastText = '';
  private toastLeft = 0;
  private blink = 0;
  private time = 0;
  private knob = 0.5;
  /** The heights of the last second, [time, m]: a scratched altimeter reads half a second late. */
  private readonly heights: [number, number][] = [];
  /** A late horizon's bank and pitch, eased after the true ones. */
  private readonly lateHorizon = { bank: 0, pitch: 0 };
  private readonly stick = { x: 0, y: 0 };
  /** The panel's art per stage of conservation, once loaded (not with `?hud=codigo`); and the code's plate, to restore from. */
  private readonly arts: { fundo: HTMLImageElement; borda: HTMLImageElement }[] = [];
  private readonly art: { fundo: HTMLImageElement | null; borda: HTMLImageElement | null } = { fundo: null, borda: null };
  private conservation: Conservation = CONSERVATION_START;
  private plate: HTMLCanvasElement | null = null;
  private dragging = false;
  private blockX = 0;
  /** What the last frame cost, ms, and how many pieces it redrew (for the measure). */
  readonly stats = { ms: 0, redraws: 0, frames: 0, totalMs: 0 };
  lastState: CockpitState | null = null;

  constructor(
    private readonly talhoes: Uint8Array,
    private readonly doses: Uint8Array,
    private readonly actions: CockpitActions,
  ) {
    this.sketch = new ImageData(SKETCH.w, SKETCH.h);
    if (new URLSearchParams(location.search).get('hud') !== 'codigo') {
      const load = (name: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = `hud/${name}`;
        });
      const stages = [0, 1, 2, 3].map((stage) => Promise.all([load(`painel-fundo-${stage}.png`), load(`painel-borda-${stage}.png`)]));
      void Promise.all(stages)
        .then((loaded) => {
          for (const [fundo, borda] of loaded) this.arts.push({ fundo, borda });
          this.useArt();
        })
        .catch(() => console.warn('panel art did not load: drawn in code'));
    }
    this.stamp = this.drawStamp();
    // The radio's portraits, made small once: whoever has art (Rosália's falls back to the drawn one).
    for (const who of ['dulce', 'rosalia'] as const) {
      for (const expression of ['neutro', 'alegre', 'serio', 'pensativo'] as const) {
        const image = new Image();
        image.onload = () => {
          const small = document.createElement('canvas');
          small.width = small.height = RADIO_FACE.size - 2;
          const c = small.getContext('2d')!;
          c.imageSmoothingQuality = 'high';
          c.drawImage(image, 0, 0, small.width, small.height);
          this.radioFaces.set(`${who}-${expression}`, small);
          this.panel.key = '';
        };
        image.src = portraitFile(who, expression);
      }
    }
    for (const state of [0, 1] as const) {
      const image = new Image();
      image.onload = () => {
        this.tapeArt[state] = image;
        this.tapePiece.key = '';
      };
      image.src = `hud/walkman-${state}.png`;
    }
    for (const [part, file] of [['plate', 'fechadura-hd'], ['cylinder', 'cilindro-hd'], ['pin', 'pino-hd'], ['ribbon', 'fita-hd']] as const) {
      const image = new Image();
      image.onload = () => {
        this.lockArt[part] = image;
        this.lockPiece.key = '';
        this.parts.delete('gauges');
      };
      image.src = `hud/cabine/${file}.png`;
    }
    for (const [part, file] of [['grip', 'manete-hd'], ['ball', 'bola-hd']] as const) {
      const image = new Image();
      image.onload = () => {
        this.handleArt[part] = image;
        this.throttlePiece.key = '';
        this.boomPiece.key = '';
        this.parts.delete('throttle');
        this.parts.delete('boom');
      };
      image.src = `hud/cabine/${file}.png`;
    }
    this.lockPiece.canvas.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.actions.toggleEngine?.();
    });
    const stickArt = new Image();
    stickArt.onload = () => {
      this.stickArt = stickArt;
      this.parts.delete('stick');
    };
    stickArt.src = 'hud/manche.png';
    const hand = handCursor();
    this.tapePiece.canvas.style.cursor = hand;
    this.tapePiece.canvas.title = T('MÚSICA', 'MUSIC');
    this.tapePiece.canvas.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.actions.toggleMusic?.();
    });
    const orderArt = new Image();
    orderArt.onload = () => {
      this.orderArt = orderArt;
      this.order.key = '';
    };
    orderArt.src = `hud/prancheta-recolhida.png`;
    this.order.canvas.style.cursor = hand;
    this.order.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.actions.openClipboard();
    });
    const canvas = this.panel.canvas;
    canvas.addEventListener('pointermove', (event) => {
      const region = this.regionAt(event);
      canvas.style.cursor = region ? hand : 'default';
      if (this.dragging) this.dragThrottle(event);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const region = this.regionAt(event);
      if (!region) return;
      event.preventDefault();
      if (region.action === 'throttle') {
        this.dragging = true;
        canvas.setPointerCapture(event.pointerId);
        this.dragThrottle(event);
        return;
      }
      this.act(region);
    });
    const stop = (): void => {
      this.dragging = false;
    };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    this.layout();
  }

  /** The aircraft's state of conservation: the panel's plate and its parts' faults follow it. */
  /** The radar altimeter bought by order (game/parts.ts): the panel's reads clean, whatever the stage. */
  newAltimeter = false;
  /** The swath the guides space the passes by, m: the model's boom and the nozzles (game/fleet.ts, parts.ts). */
  swathWidth = SWATH;

  setConservation(stage: Conservation): void {
    this.conservation = stage;
    this.useArt();
  }

  private useArt(): void {
    const art = this.arts[this.conservation];
    if (!art) return;
    this.art.fundo = art.fundo;
    this.art.borda = art.borda;
    this.panel.key = '';
  }

  /** The panel's height on the screen, CSS px: the camera centres the view above it. None while the 3D cabin shows it. */
  get panelHeight(): number {
    return this.panelOff ? 0 : PANEL_H * this.scale;
  }

  /** Where the windscreen ends on the screen, CSS px from the bottom: the panel's top, or the 3D dash's. */
  get glassBottom(): number {
    return this.panelOff ? Math.round(window.innerHeight * 0.36) : PANEL_H * this.scale;
  }

  /** True while the 3D cabin draws the panel on its dash: the 2D one is still drawn, but not shown. */
  private panelOff = false;

  /** The panel's canvas and where its block starts in it: the 3D cabin's dash shows it. */
  get panelCanvas(): HTMLCanvasElement {
    return this.panel.canvas;
  }

  /** The needle clock's canvas: the 3D cabin puts it on its dash. */
  get clockCanvas(): HTMLCanvasElement {
    return this.clockPiece.canvas;
  }

  get panelBlockX(): number {
    return this.blockX;
  }

  /** Shows or hides the 2D panel (the 3D cabin's dash shows it instead). True when it changed. */
  setPanelOff(off: boolean): boolean {
    if (off === this.panelOff) return false;
    this.panelOff = off;
    this.panel.canvas.style.visibility = off ? 'hidden' : '';
    this.layout();
    return true;
  }

  layout(): void {
    // Whole factors only, and the panel's block must fit across.
    this.scale = clamp(Math.min(Math.floor(window.innerHeight / 320), Math.floor(window.innerWidth / PANEL_BLOCK)), 2, 4);
    const s = this.scale;
    const margin = 4 * s;
    this.order.place(s, margin, margin);
    this.wind.place(s, null, margin, margin);
    this.compass.place(s, Math.round((window.innerWidth - COMPASS_W * s) / 2), margin);
    const width = Math.ceil(window.innerWidth / s);
    this.panel.resize(width, PANEL_H);
    this.panel.place(s, 0, null, null, 0);
    this.blockX = Math.max(0, Math.floor((width - PANEL_BLOCK) / 2));
    // Over the panel, or (3D cabin) over the dash's place on the screen.
    const above = this.panelOff ? Math.round(window.innerHeight * 0.36) : PANEL_H * s;
    this.hint.place(s, null, null, margin, above + margin);
    // Over the light bar, which sits on the panel's edge.
    this.toastPiece.place(s, Math.round((window.innerWidth - TOAST_W * s) / 2), null, null, above + margin * 2 + BAR_H * s);
    this.toastPiece.key = '';
    this.barPiece.place(s, Math.round((window.innerWidth - BAR_W * s) / 2), null, null, above + s);
    this.barPiece.key = '';
    // Over the speed dial, its foot on the panel's edge (or, 3D cabin, where the edge would be).
    this.clockPiece.place(s, (this.blockX + L.dials[0] - CLOCK_W / 2) * s, null, null, above - 3 * s);
    this.clockPiece.key = '';
    // Its foot on the panel's edge, hung between the horizon and the radio altimeter: the radio's end is under the
    // F1 hint and off narrow windows, the middle under the toasts.
    this.tapePiece.place(s, (this.blockX + L.dials[1] + 8) * s, null, null, above - 4 * s);
    this.tapePiece.key = '';
    const lockScale = (s * LOCK_ON_PANEL) / LOCK_W;
    this.lockScale = lockScale;
    this.ringPiece.key = '';
    this.lockPiece.place(lockScale, (this.blockX + L.ignition.x) * s - (LOCK_W * lockScale) / 2, null, null,
      (PANEL_H - L.ignition.y) * s - (LOCK_H * lockScale) / 2);
    this.lockPiece.key = '';
    this.lockPiece.canvas.style.cursor = handCursor();
    const fine = s / HANDLE_FINE;
    this.throttlePiece.place(fine, (this.blockX + L.rail.x - THROTTLE_PAD.x) * s, null, null,
      (PANEL_H - L.rail.bottom - THROTTLE_PAD.bottom) * s);
    this.throttlePiece.key = '';
    this.boomPiece.place(fine, (this.blockX + L.slot.x - BOOM_PAD.x) * s, null, null, (PANEL_H - L.slot.y - L.slot.h) * s);
    this.boomPiece.key = '';
    this.helpPiece.resize(Math.ceil(window.innerWidth / s), Math.ceil(window.innerHeight / s));
    this.helpPiece.place(s, 0, 0);
    this.helpPiece.canvas.style.zIndex = '8';
    this.order.key = '';
    this.wind.key = '';
    this.compass.key = '';
    this.hint.key = '';
  }

  /** `service`: what the order sprays this month (game/season-orders.ts); without it, the crop's usual product. */
  setContract(index: number, name: string, fieldKeys: readonly string[], service?: string): void {
    const fields: ContractInfo['fields'] = [];
    let kind = 0;
    CONTRACT_FIELDS.forEach((field: FieldPolygon, at) => {
      if (!fieldKeys.includes(`${field.farm}/${field.id}`)) return;
      fields.push({ id: at + 1, points: field.points });
      if (!kind) kind = field.kind;
    });
    const { crop, product: usual } = cropOf(kind);
    const product = service ?? usual;
    this.contract = { number: index + 1, farm: name.toLocaleUpperCase('pt-BR'), crop, product, fields };
    // Fit the sketch: north up, east to the right (east is −x).
    let e0 = Infinity;
    let e1 = -Infinity;
    let n0 = Infinity;
    let n1 = -Infinity;
    for (const field of fields) {
      for (const p of field.points) {
        e0 = Math.min(e0, -p.x);
        e1 = Math.max(e1, -p.x);
        n0 = Math.min(n0, p.z);
        n1 = Math.max(n1, p.z);
      }
    }
    const pad = 20;
    e0 -= pad;
    e1 += pad;
    n0 -= pad;
    n1 += pad;
    const s = Math.min(SKETCH.w / (e1 - e0), SKETCH.h / (n1 - n0));
    this.sketchView = { e0, n1, s, ox: (SKETCH.w - (e1 - e0) * s) / 2, oy: (SKETCH.h - (n1 - n0) * s) / 2 };
    this.sketchTimer = 1;
    this.sketchKey = '';
    this.order.key = '';
    this.radioIndex = 0;
    this.radioTime = 0;
  }

  /** F1: the help layer up or down; returns whether it is up. */
  toggleHelp(value = !this.helpOn): boolean {
    this.helpOn = value;
    return value;
  }

  /**
   * What the help layer names: every item of the panel, where it is on the
   * window in the HUD's pixels, and the cards over the view.
   */
  helpSpots(): HelpSpot[] {
    const s = this.scale;
    const top = Math.floor(window.innerHeight / s) - PANEL_H;
    const width = Math.floor(window.innerWidth / s);
    const bx = this.blockX;
    const at = (x: number, y: number): { x: number; y: number } => ({ x: bx + x, y: top + y });
    const panel = (x: number, y: number, name: string, key: string, text: string): HelpSpot => ({ ...at(x, y), name, key, text, place: 'panel' });
    return [
      panel(L.dials[0], L.dialY - 14, T('VELOCÍMETRO', 'AIRSPEED'), '', T('KM/H NO AR', 'KM/H IN THE AIR')),
      panel(L.dials[1], L.dialY - 14, T('HORIZONTE', 'HORIZON'), '', T('ASAS E NARIZ', 'WINGS AND NOSE')),
      panel(L.dials[2], L.dialY - 14, T('RADIOALTÍMETRO', 'RADIO ALT.'), '', T('BARRA SOBRE A LAVOURA', 'BOOM OVER THE CROP')),
      panel(Math.round(width / 2) - bx, -7, T('BARRA DE LUZ', 'LIGHTBAR'), '', T('VIRE PARA A LUZ ATÉ O VERDE', 'TURN TOWARD THE LIGHT TILL GREEN')),
      panel(L.stick.x + 13, L.stick.y + 8, T('MANCHE', 'STICK'), 'WASD', T('O PEDIDO', 'WHAT YOU ASK')),
      panel(L.gauges[0].x, L.gauges[0].y, T('COMB.', 'FUEL'), '', T('ENCHE NA PISTA', 'REFILLS AT THE STRIP')),
      panel(L.gauges[1].x, L.gauges[1].y, T('CALDA', 'MIX'), '', T('O PRODUTO', 'THE CHEMICAL')),
      panel(L.rail.x + 7, L.rail.top + 4, T('POTÊNCIA', 'THROTTLE'), T('RODA', 'WHEEL'), T('VELOCIDADE', 'SPEED')),
      panel(L.slot.x + 5, L.slot.y + 4, T('BARRA', 'BOOM'), '{k:spray}', T('ABRE OS BICOS', 'OPENS THE NOZZLES')),
      panel(L.elasticLamp.x, L.elasticLamp.y, T('ELÁSTICO', 'BUNGEE'), '{k:p}', T('VOA RETO', 'FLIES STRAIGHT')),
      panel(L.heightLamp.x, L.heightLamp.y, T('ALTURA DA BARRA', 'BOOM HEIGHT'), '', T(`VERDE: ${IDEAL_LOW} A ${IDEAL_HIGH} M, BICOS ABERTOS`, `GREEN: ${IDEAL_LOW} TO ${IDEAL_HIGH} M, NOZZLES OPEN`)),
      panel(L.lights.x + 6, L.lights.y + 3, T('LUZES', 'LIGHTS'), '{k:l}', T('FAROL', 'LANDING LIGHT')),
      panel(L.ignition.x, L.ignition.y, T('MOTOR', 'ENGINE'), '{k:g}', T('A CHAVE: LIGA E DESLIGA', 'THE KEY: ON AND OFF')),
      panel(L.map.x + 6, L.map.y + 5, T('MAPA', 'MAP'), '{k:m}', T('DE PAPEL', 'ON PAPER')),
      panel(L.lcd.x + 40, L.lcd.y + 4, T('RÁDIO', 'RADIO'), '', T('AS DICAS', 'THE TIPS')),
      panel(L.next.x + 16, L.next.y + 4, T('TROCA', 'NEXT'), '{k:t}', T('PRÓXIMA DICA', 'NEXT TIP')),
      panel(L.mute.x + 16, L.mute.y + 4, this.radioOn ? T('MUDO', 'MUTE') : T('LIGA', 'ON'), '{k:n}', this.radioOn ? T('CALA O RÁDIO', 'MUTES THE RADIO') : T('LIGA O RÁDIO', 'TURNS THE RADIO ON')),
      { x: 4 + ORDER_W + 12, y: 4 + 56, name: T('PRANCHETA', 'CLIPBOARD'), key: '{k:m}', text: T('O.S., MAPA, MENU, SALVAR', 'JOBS, MAP, MENU, SAVE'), place: 'right' },
      { x: width - 4 - Math.round(WIND_W / 2), y: 4 + WIND_H + 10, name: T('BIRUTA', 'WINDSOCK'), key: '', text: T('O VENTO', 'THE WIND'), place: 'below' },
      { x: Math.round((width + COMPASS_W) / 2) + 12, y: 4 + 14, name: T('BÚSSOLA', 'COMPASS'), key: '', text: T('RUMO DO TALHÃO', 'HEADING TO THE FIELD'), place: 'right' },
    ];
  }

  /** Where the flying keys' card goes: right of the work order, under the compass. */
  private helpKeysAt(): { x: number; y: number } {
    const width = Math.floor(window.innerWidth / this.scale);
    const left = 4 + ORDER_W + 8;
    return { x: Math.max(left, Math.min(width - HELP_KEYS_SIZE.w - 4, Math.round((width - HELP_KEYS_SIZE.w) / 2))), y: 4 + COMPASS_H + 10 };
  }

  /** A short message over the panel, for `seconds`. */
  /** A message the radio says now, ahead of its tips, for `seconds` (the day's warnings). */
  say(lines: [string, string], seconds = 12, who: RadioVoice = 'rosalia', expression: Expression = 'neutro'): void {
    // Said once (owner, 13/12: "não precisa ficar repetindo, só uma vez, depois fica escrito no display"): the same
    // line again only keeps it up, unspoken; it stays on the display until another or the TROCA button.
    const same = this.sayLines !== null && this.sayLines.lines.join('/') === lines.join('/');
    this.sayLines = { who, expression, lines };
    this.sayLeft = seconds;
    if (!same) this.radioLines += 1;
  }
  /** The said line off the display (a new order, a new day): what was said for the last one is not this one's. */
  hush(): void {
    this.sayLines = null;
  }
  /** The tips already spoken: the rotation shows them again, but quiet. */
  private readonly heardTips = new Set<string>();
  /** Counts the radio's new lines (a warning, the next tip): the sound beeps on each. */
  radioLines = 0;
  private sayLines: RadioLine | null = null;
  /** Who is on the radio now, and the faces, made small once they load. */
  private radioWho: RadioLine = { who: 'dulce', lines: ['', ''] };
  private readonly radioFaces = new Map<string, HTMLCanvasElement>();
  /** What the radio says now, and who (the murmur speaks it). */
  get radioSaid(): { who: RadioVoice; text: string; expression?: Expression } {
    return { who: this.radioWho.who, text: this.radioWho.lines.join(' ').trim(), expression: this.radioWho.expression };
  }
  /** The radio's display on the screen, CSS px: its centre's x, the panel's top from the bottom, the scale (the balloon). */
  get radioAnchor(): { x: number; bottom: number; scale: number } {
    return { x: (this.blockX + L.lcd.x + L.lcd.w / 2) * this.scale, bottom: this.glassBottom, scale: this.scale };
  }
  /** Who speaks on the radio now (the tests). */
  get radioVoice(): RadioVoice {
    return this.radioWho.who;
  }
  private sayLeft = 0;
  private lastDt = 0;

  toast(text: string, seconds = 2.5): void {
    this.toastText = text;
    this.toastLeft = seconds;
  }

  /** The elastic would not hold: its lamp blinks a moment. */
  refuseElastic(): void {
    this.blink = 2;
    this.toast(T('BAIXO DEMAIS PARA O ELÁSTICO', 'TOO LOW FOR THE BUNGEE'));
  }

  update(dt: number, state: CockpitState): void {
    this.lastDt = dt;
    const started = performance.now();
    let redraws = 0;
    this.time += dt;
    this.lastState = state;
    this.blink = Math.max(0, this.blink - dt);
    this.toastLeft = Math.max(0, this.toastLeft - dt);
    this.knob += (state.throttle - this.knob) * (1 - Math.exp(-dt * 6));
    this.heights.push([this.time, state.height]);
    while (this.heights.length > 2 && this.heights[0]![0] < this.time - 1) this.heights.shift();
    const late = 1 - Math.exp(-dt / 0.6);
    this.lateHorizon.bank += (state.bank - this.lateHorizon.bank) * late;
    this.lateHorizon.pitch += (state.pitch - this.lateHorizon.pitch) * late;
    const ease = 1 - Math.exp(-dt * 10);
    this.stick.x += (clamp(state.stickRoll, -1, 1) - this.stick.x) * ease;
    this.stick.y += (clamp(state.stickPitch, -1, 1) - this.stick.y) * ease;
    // A screen over the cockpit (the photo-novel, the hangar, the title) holds the radio:
    // its lines wait, unread and unspoken, until the cockpit is back (owner, 13/12).
    // The tips turn only with nothing said on the radio; a said line stays.
    if (!this.radioHeld && this.sayLines === null) this.radioTime += dt;
    if (this.radioTime > RADIO_ROTATE) {
      this.radioTime = 0;
      this.radioIndex += 1;
    }
    this.sketchTimer += dt;
    if (this.sketchTimer >= 0.25) {
      this.sketchTimer = 0;
      if (this.readSketch(state)) this.order.key = '';
    }
    if (this.drawOrder(state)) redraws += 1;
    if (this.drawWind(state)) redraws += 1;
    if (this.drawCompass(state)) redraws += 1;
    redraws += this.drawPanel(state);
    if (this.hint.changed('h')) {
      drawLadybug(this.hint.c);
      redraws += 1;
    }
    if (this.drawBar(state)) redraws += 1;
    if (this.drawClock(state)) redraws += 1;
    if (this.drawTape(state)) redraws += 1;
    if (this.drawLock(state)) redraws += 1;
    if (this.drawRing(state)) redraws += 1;
    if (this.drawHandles(state)) redraws += 1;
    const toastKey = this.toastLeft > 0 ? this.toastText : '';
    if (this.toastPiece.changed(toastKey)) {
      const c = this.toastPiece.c;
      c.clearRect(0, 0, TOAST_W, 15);
      if (toastKey) {
        const w = Math.min(TOAST_W, textWidth(toastKey) + 12);
        card(c, Math.floor((TOAST_W - w) / 2), 0, w, 15, YELLOW);
        drawText(c, toastKey, TOAST_W / 2, 4, INK, 'center');
      }
      redraws += 1;
    }
    const size = `${this.helpPiece.w}|${this.helpPiece.h}|${this.radioOn}`;
    if (this.helpPiece.changed(this.helpOn ? `on|${size}` : this.focus ? `focus|${this.focus}|${size}` : 'off')) {
      const top = Math.floor(window.innerHeight / this.scale) - PANEL_H;
      if (this.helpOn) drawHelp(this.helpPiece.c, this.helpPiece.w, this.helpPiece.h, top, this.helpSpots(), this.helpKeysAt());
      else if (this.focus) drawHelp(this.helpPiece.c, this.helpPiece.w, this.helpPiece.h, top, this.helpSpots(), this.helpKeysAt(), this.focus);
      else this.helpPiece.c.clearRect(0, 0, this.helpPiece.w, this.helpPiece.h);
      this.helpPiece.canvas.style.display = this.helpOn || this.focus ? 'block' : 'none';
      redraws += 1;
    }
    const ms = performance.now() - started;
    this.stats.ms = ms;
    this.stats.redraws = redraws;
    this.stats.frames += 1;
    this.stats.totalMs += ms;
  }

  // ---- The work order -------------------------------------------------------

  private drawStamp(): HTMLCanvasElement {
    const { canvas, c } = scratch(34, 34);
    ring(c, 17, 17, 15, RED);
    ring(c, 17, 17, 14, RED);
    ring(c, 17, 17, 11, RED);
    drawText(c, 'COOP', 17, 10, RED, 'center');
    drawText(c, '86', 17, 19, RED, 'center');
    dot(c, 6, 17, RED);
    dot(c, 28, 17, RED);
    return canvas;
  }

  /** Reads the contract's talhões from the coverage raster into the sketch; true if it changed. */
  private readSketch(state: CockpitState): boolean {
    const { e0, n1, s, ox, oy } = this.sketchView;
    const ids = this.contract.fields.map((field) => field.id);
    const data = this.sketch.data;
    const treated = Math.round(DOSE_TREATED * 128);
    const double = Math.round(DOSE_DOUBLE * 128);
    const inside = new Uint8Array(SKETCH.w * SKETCH.h);
    let signature = 0;
    for (let py = 0; py < SKETCH.h; py += 1) {
      for (let px = 0; px < SKETCH.w; px += 1) {
        let fieldHits = 0;
        let treatedHits = 0;
        let doubleHits = 0;
        for (let sub = 0; sub < 4; sub += 1) {
          const e = e0 + (px + 0.25 + 0.5 * (sub & 1) - ox) / s;
          const n = n1 - (py + 0.25 + 0.5 * (sub >> 1) - oy) / s;
          const ix = Math.floor((-e + GRID_HALF) / GRID_CELL);
          const iz = Math.floor((n + GRID_HALF) / GRID_CELL);
          if (ix < 0 || iz < 0 || ix >= GRID_SIZE || iz >= GRID_SIZE) continue;
          const index = iz * GRID_SIZE + ix;
          if (!ids.includes(this.talhoes[index]!)) continue;
          fieldHits += 1;
          const dose = this.doses[index]!;
          if (dose >= treated) treatedHits += 1;
          if (dose >= double) doubleHits += 1;
        }
        const at = py * SKETCH.w + px;
        inside[at] = fieldHits >= 2 ? (doubleHits >= 2 ? 3 : treatedHits >= 2 ? 2 : 1) : 0;
        signature = (signature * 31 + inside[at]! * (at + 1)) | 0;
      }
    }
    for (let at = 0; at < inside.length; at += 1) {
      const px = at % SKETCH.w;
      const py = Math.floor(at / SKETCH.w);
      const value = inside[at]!;
      let colour: [number, number, number, number] = [0, 0, 0, 0];
      if (value > 0) {
        const edge =
          px === 0 || py === 0 || px === SKETCH.w - 1 || py === SKETCH.h - 1 ||
          !inside[at - 1] || !inside[at + 1] || !inside[at - SKETCH.w] || !inside[at + SKETCH.w];
        if (edge) colour = [0x1e, 0x18, 0x14, 255];
        else if (value === 3) colour = [0xc9, 0x8a, 0x2a, 255];
        else if (value === 2) colour = [0x78, 0xb0, 0x3c, 255];
        else colour = (px + py) % 4 === 0 ? [0xc2, 0xae, 0x80, 255] : [0xe4, 0xd3, 0xa6, 255];
      }
      data[at * 4] = colour[0];
      data[at * 4 + 1] = colour[1];
      data[at * 4 + 2] = colour[2];
      data[at * 4 + 3] = colour[3];
    }
    this.nextSwath = this.findNextSwath(state);
    const key = `${signature}:${this.nextSwath ? this.nextSwath.flag.join(',') : '-'}`;
    if (key === this.sketchKey) return false;
    this.sketchKey = key;
    return true;
  }

  /**
   * The next 15 m swath: parallel to the longest side of the least treated
   * talhão, the first band from that side still mostly untreated. Its flag is
   * at the end nearer the aircraft, where the pass would start.
   */
  private findNextSwath(state: CockpitState): Cockpit['nextSwath'] {
    const treated = Math.round(DOSE_TREATED * 128);
    for (const field of this.contract.fields) {
      const points = field.points;
      let best = 0;
      let longest = -1;
      for (let index = 0; index < points.length; index += 1) {
        const a = points[index]!;
        const b = points[(index + 1) % points.length]!;
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length > longest) {
          longest = length;
          best = index;
        }
      }
      const a = points[best]!;
      const b = points[(best + 1) % points.length]!;
      const ux = (b.x - a.x) / longest;
      const uz = (b.z - a.z) / longest;
      let nx = -uz;
      let nz = ux;
      const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
      const cz = points.reduce((sum, p) => sum + p.z, 0) / points.length;
      if ((cx - a.x) * nx + (cz - a.z) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      let depth = 0;
      let along0 = Infinity;
      let along1 = -Infinity;
      let x0 = Infinity;
      let x1 = -Infinity;
      let z0 = Infinity;
      let z1 = -Infinity;
      for (const p of points) {
        depth = Math.max(depth, (p.x - a.x) * nx + (p.z - a.z) * nz);
        const along = (p.x - a.x) * ux + (p.z - a.z) * uz;
        along0 = Math.min(along0, along);
        along1 = Math.max(along1, along);
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
      const bands = Math.ceil(depth / this.swathWidth);
      const total = new Uint32Array(bands);
      const done = new Uint32Array(bands);
      const ix0 = Math.max(0, Math.floor((x0 + GRID_HALF) / GRID_CELL));
      const ix1 = Math.min(GRID_SIZE - 1, Math.floor((x1 + GRID_HALF) / GRID_CELL));
      const iz0 = Math.max(0, Math.floor((z0 + GRID_HALF) / GRID_CELL));
      const iz1 = Math.min(GRID_SIZE - 1, Math.floor((z1 + GRID_HALF) / GRID_CELL));
      for (let iz = iz0; iz <= iz1; iz += 1) {
        const wz = -GRID_HALF + (iz + 0.5) * GRID_CELL;
        for (let ix = ix0; ix <= ix1; ix += 1) {
          const index = iz * GRID_SIZE + ix;
          if (this.talhoes[index] !== field.id) continue;
          const wx = -GRID_HALF + (ix + 0.5) * GRID_CELL;
          const band = Math.floor(((wx - a.x) * nx + (wz - a.z) * nz) / this.swathWidth);
          if (band < 0 || band >= bands) continue;
          total[band]! += 1;
          if (this.doses[index]! >= treated) done[band]! += 1;
        }
      }
      for (let band = 0; band < bands; band += 1) {
        if (total[band]! < 12 || done[band]! / total[band]! > 0.6) continue;
        const d0 = band * this.swathWidth;
        const d1 = d0 + this.swathWidth;
        const at = (along: number, d: number): [number, number] => this.toSketch(a.x + ux * along + nx * d, a.z + uz * along + nz * d);
        const start = at(along0, (d0 + d1) / 2);
        const end = at(along1, (d0 + d1) / 2);
        const [sx, sy] = this.toSketch(state.x, state.z);
        const near = Math.hypot(start[0] - sx, start[1] - sy) <= Math.hypot(end[0] - sx, end[1] - sy) ? start : end;
        return {
          corners: [at(along0, d0), at(along1, d0), at(along1, d1), at(along0, d1)],
          flag: [Math.round(near[0]), Math.round(near[1])],
          line: { a: { x: a.x, z: a.z }, n: { x: nx, z: nz }, d: (d0 + d1) / 2, band, bands },
          ends: [
            { x: a.x + ux * along0 + nx * (d0 + d1) / 2, z: a.z + uz * along0 + nz * (d0 + d1) / 2 },
            { x: a.x + ux * along1 + nx * (d0 + d1) / 2, z: a.z + uz * along1 + nz * (d0 + d1) / 2 },
          ],
        };
      }
    }
    return null;
  }

  private toSketch(x: number, z: number): [number, number] {
    const { e0, n1, s, ox, oy } = this.sketchView;
    return [SKETCH.x + ox + (-x - e0) * s, SKETCH.y + oy + (n1 - z) * s];
  }

  private drawOrder(state: CockpitState): boolean {
    const [px, py] = this.toSketch(state.x, state.z);
    const key = [
      this.order.key === '' ? 'x' : '',
      this.orderArt ? 'art' : '',
      this.sketchKey,
      percent(state.coverage),
      percent(state.overlap),
      percent(state.driftOff),
      Math.round(clamp(state.boomHeight, 0, BOOM_SCALE) * 2),
      state.onGround ? 'g' : '',
      `${Math.round(px)},${Math.round(py)},${compassStep(state.heading)}`,
    ].join('|');
    if (!this.order.changed(key)) return false;
    const c = this.order.c;
    c.clearRect(0, 0, ORDER_W, ORDER_H);
    if (this.orderArt) c.drawImage(this.orderArt, 0, 0);
    else clipboardPlaceholder(c, ORDER_ART.plate, ORDER_ART.clip, ORDER_ART.paper);
    const contract = this.contract;
    const paper = ORDER_ART.paper;
    drawText(c, fit(`${String(contract.number).padStart(2, '0')} · ${contract.farm}`, paper.w - 6), paper.x + 3, paper.y + 3, RED);
    this.drawSketch(c, state);
    // The coverage against its goal, and the boom's height: the rest is on the open clipboard.
    const y = SKETCH.y + SKETCH.h + 4;
    drawText(c, T('COB.', 'COV.'), paper.x + 3, y, INK);
    const bx = paper.x + 30;
    const bw = 62;
    rect(c, bx, y - 1, bw + 2, 9, INK);
    rect(c, bx + 1, y, bw, 7, '#f5ead0');
    rect(c, bx + 1, y, Math.round(bw * clamp(state.coverage, 0, 1)), 7, GREEN);
    rect(c, bx + 1 + Math.round(bw * 0.9), y - 2, 1, 11, INK);
    drawText(c, percent(state.coverage), paper.x + paper.w - 3, y, INK, 'right');
    this.drawBoomHeight(c, state.boomHeight, y + 11, paper.x + 3, paper.w - 6, true, state.onGround ?? false);
    return true;
  }

  /** The sketch of the contract's talhões, its next swath and the aircraft, at SKETCH on `c`. */
  private drawSketch(c: CanvasRenderingContext2D, state: CockpitState): void {
    const [px, py] = this.toSketch(state.x, state.z);
    const inSketch = px >= SKETCH.x && px < SKETCH.x + SKETCH.w && py >= SKETCH.y && py < SKETCH.y + SKETCH.h;
    rect(c, SKETCH.x - 1, SKETCH.y - 1, SKETCH.w + 2, SKETCH.h + 2, PAPER_DARK);
    rect(c, SKETCH.x, SKETCH.y, SKETCH.w, SKETCH.h, '#f5ead0');
    for (let gx = 0; gx < SKETCH.w; gx += 8) for (let gy = 0; gy < SKETCH.h; gy += 8) dot(c, SKETCH.x + gx, SKETCH.y + gy, PAPER_SHADE);
    const { canvas: layer, c: lc } = scratch(SKETCH.w, SKETCH.h);
    lc.putImageData(this.sketch, 0, 0);
    c.drawImage(layer, SKETCH.x, SKETCH.y);
    drawText(c, 'N', SKETCH.x + 3, SKETCH.y + 3, INK);
    line(c, SKETCH.x + 5, SKETCH.y + 11, SKETCH.x + 5, SKETCH.y + 15, INK);
    if (this.nextSwath) {
      const corners = this.nextSwath.corners;
      for (let index = 0; index < 4; index += 1) {
        const [ax, ay] = corners[index]!;
        const [bx, by] = corners[(index + 1) % 4]!;
        line(c, ax, ay, bx, by, RED);
      }
      const [fx, fy] = this.nextSwath.flag;
      line(c, fx, fy, fx, fy - 7, INK);
      rect(c, fx + 1, fy - 7, 4, 1, RED);
      rect(c, fx + 1, fy - 6, 3, 1, RED);
      rect(c, fx + 1, fy - 5, 2, 1, RED);
    }
    // The aircraft, turned with its heading; off the sketch, held at its edge, nose still true.
    const cx = clamp(Math.round(px), SKETCH.x + 4, SKETCH.x + SKETCH.w - 5);
    const cy = clamp(Math.round(py), SKETCH.y + 4, SKETCH.y + SKETCH.h - 5);
    c.save();
    c.beginPath();
    c.rect(SKETCH.x, SKETCH.y, SKETCH.w, SKETCH.h);
    c.clip();
    stampRotated(c, planeTop(), cx, cy, compassStep(state.heading), inSketch ? 1 : 0.55);
    c.restore();
  }

  /** The sketch alone, SKETCH's size, for the open clipboard to show enlarged. */
  sketchImage(): HTMLCanvasElement {
    const { canvas, c } = scratch(SKETCH.w + 2, SKETCH.h + 2);
    c.translate(1 - SKETCH.x, 1 - SKETCH.y);
    if (this.lastState) this.drawSketch(c, this.lastState);
    return canvas;
  }

  /** The contract on the work order: number, farm, crop and product. */
  get orderInfo(): { number: number; farm: string; crop: string; product: string } {
    const { number, farm, crop, product } = this.contract;
    return { number, farm, crop, product };
  }

  /** The cooperative's stamp, for the open order. */
  get stampImage(): HTMLCanvasElement {
    return this.stamp;
  }

  /**
   * ALTURA DA BARRA: the boom's height over the crop on a 0-20 m scale. The
   * green band is the working height (drift.ts, IDEAL_LOW..IDEAL_HIGH), ochre
   * where it overdoses low or thins out high, red where it is all drift.
   */
  drawBoomHeight(c: CanvasRenderingContext2D, height: number, y: number, x = 7, width = ORDER_W - 14, short = false, onGround = false): void {
    drawText(c, short ? T('BARRA', 'BOOM') : T('ALTURA DA BARRA', 'BOOM HEIGHT'), x, y, INK);
    const shown = clamp(height, 0, BOOM_SCALE);
    drawText(c, onGround ? T('CHÃO', 'GROUND') : height > BOOM_SCALE ? '+20 M' : `${Math.round(shown)} M`, x + width, y, INK, 'right');
    const bx = x;
    const bw = width;
    const by = y + 10;
    const at = (m: number): number => bx + 1 + Math.round(((bw - 2) * m) / BOOM_SCALE);
    rect(c, bx, by, bw, 7, INK);
    rect(c, bx + 1, by + 1, bw - 2, 5, '#f5ead0');
    const band = (from: number, to: number, colour: string): void => rect(c, at(from), by + 1, Math.max(1, at(to) - at(from)), 5, colour);
    band(0, IDEAL_LOW - 0.5, OCHRE);
    band(IDEAL_LOW - 0.5, IDEAL_HIGH + 1, GREEN);
    band(IDEAL_HIGH + 1, 15, OCHRE);
    band(15, BOOM_SCALE, RED);
    // The metres, every 5.
    for (let m = 5; m < BOOM_SCALE; m += 5) rect(c, at(m), by + 7, 1, 2, INK);
    // The marker: where the boom is now, a pointer over the scale.
    const mx = at(shown);
    rect(c, mx - 2, by - 3, 5, 1, INK);
    rect(c, mx - 1, by - 2, 3, 1, INK);
    rect(c, mx, by - 1, 1, 9, INK);
    rect(c, mx, by + 1, 1, 5, YELLOW);
  }

  // ---- The windsock ---------------------------------------------------------

  private drawWind(state: CockpitState): boolean {
    const speed = Math.hypot(state.windX, state.windZ);
    const kmhValue = Math.round(kmh(speed));
    // The sock relative to the nose: up is where the aircraft points.
    const rx = -Math.cos(state.heading);
    const rz = Math.sin(state.heading);
    const fx = Math.sin(state.heading);
    const fz = Math.cos(state.heading);
    const across = (state.windX * rx + state.windZ * rz) / Math.max(speed, 1e-6);
    const ahead = (state.windX * fx + state.windZ * fz) / Math.max(speed, 1e-6);
    const angle = Math.atan2(across, ahead);
    const quantised = Math.round((angle * 180) / Math.PI / 4) * 4;
    const filled = clamp(Math.ceil(kmh(speed) / 5.5), 1, 5);
    const from = pointOf(state.windFrom);
    if (!this.wind.changed(`${quantised}|${filled}|${kmhValue}|${from}`)) return false;
    const c = this.wind.c;
    c.clearRect(0, 0, WIND_W, WIND_H);
    card(c, 0, 0, WIND_W, WIND_H);
    drawText(c, T('VENTO', 'WIND'), 6, 5, INK);
    const cx = 22;
    const cy = 32;
    disc(c, cx, cy, 15, PAPER_SHADE);
    ring(c, cx, cy, 15, PAPER_DARK);
    // The nose, up.
    rect(c, cx, cy - 15, 1, 3, INK);
    dot(c, cx - 1, cy - 13, INK);
    dot(c, cx + 1, cy - 13, INK);
    const a = (quantised * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const length = 14;
    for (let py = cy - 16; py <= cy + 16; py += 1) {
      for (let px = cx - 16; px <= cx + 16; px += 1) {
        const ox = px + 0.5 - cx;
        const oy = py + 0.5 - cy;
        const along = ox * dx + oy * dy;
        const side = Math.abs(-ox * dy + oy * dx);
        if (along < 0 || along > length) continue;
        const half = 3.6 - (2.2 * along) / length;
        if (side > half) continue;
        const segment = Math.min(4, Math.floor((along / length) * 5));
        const rim = side > half - 1 || along > length - 1;
        if (segment < filled) dot(c, px, py, rim ? INK : segment % 2 === 0 ? RED : '#fbf6e8');
        else if (rim) dot(c, px, py, PAPER_DARK);
      }
    }
    disc(c, cx, cy, 1, INK);
    drawText(c, T(`DE ${from}`, `FROM ${from}`), 44, 18, INK);
    drawText(c, `${kmhValue} KM/H`, 44, 30, INK);
    const band = windBand(kmhValue);
    rect(c, 5, 51, WIND_W - 12, 10, INK);
    rect(c, 6, 52, WIND_W - 14, 8, band.fill);
    drawText(c, band.label, (WIND_W - 2) / 2, 53, band.ink, 'center');
    return true;
  }

  // ---- The tape compass -----------------------------------------------------

  private drawCompass(state: CockpitState): boolean {
    const perDegree = 1.2;
    // The game's heading grows toward +X, the west; the compass grows clockwise from the north (+Z).
    // A worn compass swings on its pivot: degrees either side, slow and quick.
    const swing = defectsOf(this.conservation).compassSwing * (0.7 * Math.sin(this.time * 1.7) + 0.3 * Math.sin(this.time * 4.3 + 1));
    const heading = (((((-state.heading * 180) / Math.PI + swing) % 360) + 360) % 360);
    const bearing = ((((-state.bearing * 180) / Math.PI) % 360) + 360) % 360;
    const key = `${Math.round(heading * perDegree)}|${Math.round(bearing * perDegree)}|${(state.distance / 1000).toFixed(1)}`;
    if (!this.compass.changed(key)) return false;
    const c = this.compass.c;
    const w = COMPASS_W;
    c.clearRect(0, 0, w, COMPASS_H);
    card(c, 0, 0, w, 21);
    const mid = Math.round((w - 2) / 2);
    const first = Math.ceil((heading - 70) / 5) * 5;
    for (let degrees = first; degrees <= heading + 70; degrees += 5) {
      const wrapped = ((degrees % 360) + 360) % 360;
      const x = Math.round(mid + (degrees - heading) * perDegree);
      if (x < 3 || x > w - 5) continue;
      const cardinal = wrapped % 90 === 0;
      const major = wrapped % 30 === 0;
      const tall = cardinal || major ? 4 : 2;
      rect(c, x, 17 - tall, 1, tall, INK);
      if (cardinal) drawText(c, CARDINALS[wrapped / 90]!, x + 1, 4, RED, 'center');
      else if (wrapped % 45 === 0) drawText(c, pointOf(wrapped), x + 1, 4, INK, 'center');
      else if (major) drawText(c, String(wrapped / 10), x + 1, 4, PAPER_DARK, 'center');
    }
    // The talhão's bearing: a green mark on the tape, or an arrow at the edge.
    // Into -180..180 by a modulo: a loop never ends on an infinite angle.
    const raw = bearing - heading;
    const delta = Number.isFinite(raw) ? ((((raw + 180) % 360) + 360) % 360) - 180 : 0;
    const bx = Math.round(mid + delta * perDegree);
    if (bx >= 4 && bx <= w - 6) {
      rect(c, bx - 1, 14, 3, 3, GREEN);
      rect(c, bx - 2, 15, 5, 1, GREEN);
    } else {
      drawText(c, delta < 0 ? '<' : '>', delta < 0 ? 4 : w - 7, 11, GREEN);
    }
    // The yellow marker and the heading.
    rect(c, mid - 2, 1, 5, 1, YELLOW);
    rect(c, mid - 1, 2, 3, 1, YELLOW);
    dot(c, mid, 3, YELLOW);
    line(c, mid - 3, 0, mid, 3, INK);
    line(c, mid + 3, 0, mid, 3, INK);
    const label = `${String(Math.round(heading) % 360).padStart(3, '0')}°`;
    const lw = textWidth(label) + 8;
    rect(c, mid - Math.floor(lw / 2), 19, lw, 12, INK);
    drawText(c, label, mid + 1, 21, YELLOW, 'center');
    const distance = `${(state.distance / 1000).toFixed(1).replace('.', ',')} KM`;
    const dw = textWidth(distance) + 8;
    rect(c, w - dw - 6, 19, dw, 12, INK);
    rect(c, w - dw - 3, 23, 3, 3, GREEN);
    drawText(c, distance, w - 6 - dw / 2 + 3, 21, CREAM, 'center');
    return true;
  }

  // ---- The panel ------------------------------------------------------------

  /** What a region does when pressed (the throttle is dragged instead). */
  private act(region: Region): void {
    if (region.action === 'spray') this.actions.toggleSpray();
    if (region.action === 'lights') this.actions.toggleLights();
    if (region.action === 'engine') this.actions.toggleEngine?.();
    if (region.action === 'map') this.actions.toggleMap();
    if (region.action === 'elastic') this.actions.toggleElastic();
    if (region.action === 'radio-next') this.nextTip();
    if (region.action === 'radio-mute') this.toggleRadio();
    this.panel.key = '';
  }

  /**
   * A press on the panel at (x, y) of its block, in its art pixels: the 3D
   * cabin's panel, hit by a ray, comes here. 'down' presses (or grabs the
   * throttle), 'move' drags it, 'up' lets go. True when it met a control.
   */
  pressAt(x: number, y: number, phase: 'down' | 'move' | 'up'): boolean {
    if (phase === 'up') {
      this.dragging = false;
      return false;
    }
    if (phase === 'move') {
      if (this.dragging) this.throttleAt(y);
      return this.dragging;
    }
    const region = this.regions.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    if (!region) return false;
    if (region.action === 'throttle') {
      this.dragging = true;
      this.throttleAt(y);
    } else this.act(region);
    return true;
  }

  /** Is (x, y) of the block on a control? For the hand cursor over the 3D panel. */
  controlAt(x: number, y: number): boolean {
    return this.regions.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  }

  private throttleAt(y: number): void {
    const f = clamp((L.rail.bottom - y) / (L.rail.bottom - L.rail.top), 0, 1);
    this.actions.setTargetSpeed(SPEED_MIN + f * (SPEED_MAX - SPEED_MIN));
  }

  private regionAt(event: PointerEvent): Region | null {
    const box = this.panel.canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / this.scale - this.blockX;
    const y = (event.clientY - box.top) / this.scale;
    return this.regions.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) ?? null;
  }

  private dragThrottle(event: PointerEvent): void {
    this.throttleAt((event.clientY - this.panel.canvas.getBoundingClientRect().top) / this.scale);
  }

  /** T, or the TROCA button: the radio's next line. */
  nextTip(): void {
    if (this.sayLines) this.sayLines = null;
    else this.radioIndex += 1;
    this.radioTime = 0;
  }

  /** N, or the MUDO button: the radio off and on. With no sound yet, off blanks the display. */
  toggleRadio(): void {
    this.radioOn = !this.radioOn;
  }

  /** The radio's round, Dona Rosália's: two lines of at most 22 letters, what the display holds. */
  private tips(state: CockpitState): RadioLine[] {
    const wind = Math.round(kmh(Math.hypot(state.windX, state.windZ)));
    const from = pointOf(state.windFrom);
    const band = windBand(wind);
    const advice = band.label === T('PARAR', 'STOP') ? T('MELHOR ESPERAR', 'BETTER WAIT') : band.label === T('ATENÇÃO', 'CAUTION') ? T('CUIDADO COM A DERIVA', 'MIND THE DRIFT') : T('TÁ BOM PRA VOAR, VAI', 'GOOD TO FLY, GO ON');
    const contract = this.contract;
    return [
      { who: 'rosalia', lines: [T(`VENTO ${from} A ${wind} KM/H:`, `WIND ${from} AT ${wind} KM/H:`), advice] },
      { who: 'rosalia', lines: [T(`ORDEM ${contract.number}: ${contract.farm}`, `ORDER ${contract.number}: ${contract.farm}`), T(`${contract.crop}, FAIXA 15 M`, `${contract.crop}, 15 M SWATH`)] },
      { who: 'rosalia', lines: [T('META: 90% COBERTO', 'GOAL: 90% COVERED'), T('E POUCA SOBREPOSIÇÃO', 'AND LITTLE OVERLAP')] },
      { who: 'rosalia', lines: [T('VOA BAIXO, A 5 M,', 'FLY LOW, AT 5 M,'), T('FECHA A BARRA NA CURVA', 'BOOM OFF IN THE TURN')] },
      { who: 'rosalia', lines: [T(`VENTO DE ${from}: DESLOCA`, `WIND FROM ${from}: SHIFT`), T('A FAIXA CONTRA O VENTO', 'THE SWATH UPWIND')] },
      { who: 'rosalia', lines: [T('NADA DE CALDA NO RIO', 'NO MIX IN THE RIVER'), T('NEM NA MATA DA BEIRA', 'OR THE WOODS BY IT')] },
      { who: 'rosalia', lines: [T('OLHO NA REDE ELÉTRICA', 'WATCH THE POWER LINE'), T('PERTO DA CIDADE!', 'NEAR TOWN!')] },
      { who: 'rosalia', lines: [T('BOLA LARANJA NO FIO', 'ORANGE BALL ON A WIRE'), T('É REDE: PASSA POR CIMA', 'IS A LINE: GO OVER IT')] },
      { who: 'rosalia', lines: [T('EUCALIPTO NA PONTA?', 'EUCALYPTUS AT THE END?'), T('SOBE ANTES, NÃO DEPOIS', 'CLIMB BEFORE, NOT AFTER')] },
      { who: 'rosalia', lines: [T('CALDA NO AR É DINHEIRO', 'MIX IN THE AIR IS CASH'), T(`JOGADO FORA, ${PLAYER.first}`, `THROWN AWAY, ${PLAYER.first}`)] },
    ];
  }

  /**
   * The panel's plate, once: the art (public/hud/painel-fundo.png) with its
   * edge tile repeated to the strip's ends, or, with `?hud=codigo` or before
   * the art has loaded, the same layout drawn here. The parts restore their
   * piece of it before they are drawn again.
   */
  private drawPlate(c: Ctx, width: number): void {
    const bx = this.blockX;
    const art = this.art;
    if (art.fundo && art.borda) {
      // The edge tile repeated past the block's ends, as wide as its art (128 px: scripts/hud-painel-v2.py).
      const tile = art.borda.width;
      for (let x = bx - tile; x > -tile; x -= tile) c.drawImage(art.borda, x, 0);
      for (let x = bx + PANEL_BLOCK; x < width; x += tile) c.drawImage(art.borda, x, 0);
      c.drawImage(art.fundo, bx, 0);
      return;
    }
    rect(c, 0, 0, width, PANEL_H, OLIVE);
    rect(c, 0, 0, width, 1, INK);
    rect(c, 0, 1, width, 1, OLIVE_LIGHT);
    rect(c, 0, PANEL_H - 2, width, 2, OLIVE_DARK);
    for (let x = 2; x < width; x += 6) dot(c, x, PANEL_H - 4 - ((x * 7) % 3), OLIVE_DARK);
    for (let x = 8; x < width - 4; x += Math.max(60, Math.floor(width / 12))) {
      screw(c, x, 5);
      screw(c, x, PANEL_H - 6);
    }
    // The wells the parts sit in, as the art has them.
    for (const cx of L.dials) {
      disc(c, bx + cx, L.dialY, L.dialR + 2, OLIVE_DARK);
      ring(c, bx + cx, L.dialY, L.dialR + 1, METAL);
      disc(c, bx + cx, L.dialY, L.dialR, INK);
    }
    const well = (x: number, y: number, w: number, h: number): void => {
      rect(c, bx + x - 1, y - 1, w + 2, h + 2, OLIVE_LIGHT);
      rect(c, bx + x, y, w, h, INK);
    };
    well(L.stick.x, L.stick.y, L.stick.w, L.stick.h);
    rect(c, bx + L.boot.x, L.boot.y, L.boot.w, L.boot.h, '#3a332d');
    for (const g of L.gauges) {
      ring(c, bx + g.x, g.y, L.gaugeR + 1, METAL);
      disc(c, bx + g.x, g.y, L.gaugeR, INK);
    }
    well(L.rail.x, L.rail.top - 3, L.rail.w, L.rail.bottom - L.rail.top + 6);
    well(L.reading.x, L.reading.y, L.reading.w, L.reading.h);
    well(L.slot.x, L.slot.y, L.slot.w, L.slot.h);
    well(L.boomLamp.x - 4, L.boomLamp.y - 3, 8, 7);
    well(L.elasticLamp.x - 4, L.elasticLamp.y - 4, 9, 9);
    well(L.heightLamp.x - 4, L.heightLamp.y - 4, 9, 9);
    well(L.lights.x, L.lights.y, 13, 12);
    well(L.map.x, L.map.y, 13, 11);
    rect(c, bx + L.radio.x, L.radio.y, L.radio.w, L.radio.h, METAL_DARK);
    rect(c, bx + L.radio.x + 1, L.radio.y + 1, L.radio.w - 2, L.radio.h - 2, '#6a685e');
    for (let gy = 0; gy < 5; gy += 1) for (let gx = 0; gx < 6; gx += 1) dot(c, bx + 452 + gx * 4, 26 + gy * 4, INK);
    well(L.lcd.x, L.lcd.y, L.lcd.w, L.lcd.h);
    for (const b of [L.tuner, L.next, L.mute]) well(b.x, b.y, b.w, b.h);
  }

  /** Restores a part's piece of the plate, from y 2 to y 72. */
  private restore(c: Ctx, x: number, w: number): void {
    const bx = this.blockX;
    if (this.art.fundo) c.drawImage(this.art.fundo, x, 2, w, PANEL_H - 4, bx + x, 2, w, PANEL_H - 4);
    else if (this.plate) c.drawImage(this.plate, bx + x, 2, w, PANEL_H - 4, bx + x, 2, w, PANEL_H - 4);
  }

  /** Redraws what changed on the panel; returns how many parts it drew. */
  /** The light bar: dark on the ground, out of the work or with no swath left; else the LED toward the line. */
  private drawBar(state: CockpitState): boolean {
    const reading = state.onGround || !this.gps ? null : barReading(this.nextSwath?.line ?? null, state.x, state.z, state.heading);
    const key = reading ? `${reading.led}|${reading.label}` : 'off';
    if (!this.barPiece.changed(key)) return false;
    const c = this.barPiece.c;
    c.clearRect(0, 0, BAR_W, BAR_H);
    this.barPiece.canvas.style.display = reading ? 'block' : 'none';
    if (!reading) return true;
    const leds = LEDS_SIDE * 2 + 1;
    const ledsW = leds * LED_STEP + 3;
    rect(c, 0, 0, BAR_W, BAR_H, INK);
    rect(c, 1, 1, ledsW - 2, BAR_H - 2, '#0e0b09');
    const lit = { green: '#8fe04a', amber: '#ffb43a', red: '#ff4a32' };
    const dim = { green: '#2c4a1c', amber: '#4e3a16', red: '#4a1c14' };
    for (let i = 0; i < leds; i += 1) {
      const at = i - LEDS_SIDE;
      const colour = ledColour(at);
      const on = at === reading.led;
      const x = 3 + i * LED_STEP;
      rect(c, x, 3, LED_W, BAR_H - 6, on ? lit[colour] : dim[colour]);
      if (on) dot(c, x + 1, 4, '#fff6dc');
    }
    drawText(c, reading.label, ledsW + (BAR_W - ledsW) / 2, 3, YELLOW, 'center');
    return true;
  }

  /** The owner's lock over the panel's: the key upright off, turned a quarter right on. Hidden in the 3D cabin. */
  private drawLock(state: CockpitState): boolean {
    const { plate, cylinder } = this.lockArt;
    const on = state.engineOn !== false;
    if (!this.lockPiece.changed(`${on}|${this.panelOff}|${plate && cylinder ? 1 : 0}`)) return false;
    const c = this.lockPiece.c;
    c.clearRect(0, 0, LOCK_W, LOCK_H);
    this.lockPiece.canvas.style.display = plate && cylinder && !this.panelOff ? 'block' : 'none';
    if (!plate || !cylinder) return true;
    c.drawImage(plate, 0, 0);
    c.save();
    c.translate(LOCK_W / 2, LOCK_H / 2);
    if (on) c.rotate(Math.PI / 2);
    c.drawImage(cylinder, -LOCK_W / 2, -LOCK_H / 2);
    c.restore();
    return true;
  }

  /**
   * The keyring from the key's bow: the extinguisher pin by its ring, the REMOVER ANTES DO VOO ribbon from the
   * pin's ring, swinging a little (two pendulums, the ribbon looser), more with the airframe's shake.
   */
  private drawRing(state: CockpitState): boolean {
    const { pin, ribbon } = this.lockArt;
    const on = state.engineOn !== false;
    const shake = state.onGround ? 0.3 : 1;
    const swing = Math.round(Math.sin(this.time * 1.9) * 8 * shake);
    const loose = Math.round(Math.sin(this.time * 1.3 + 0.8) * 14 * shake);
    if (!this.ringPiece.changed(`${on}|${this.panelOff}|${pin && ribbon ? 1 : 0}|${swing}|${loose}|${this.lockScale}`)) return false;
    const c = this.ringPiece.c;
    c.imageSmoothingEnabled = true; // drawn at 0.6 of its pixel and turned: smooth, not torn
    c.clearRect(0, 0, RING_W, RING_H);
    this.ringPiece.canvas.style.display = pin && ribbon && !this.panelOff ? 'block' : 'none';
    if (!pin || !ribbon) return true;
    // Where the bow is on the screen, and the canvas's pivot on it.
    const k = this.lockScale;
    const s = this.scale;
    const cx = (this.blockX + L.ignition.x) * s + (on ? BOW * LOCK_W * k : 0);
    // Upright, it hangs from the bow's foot near the centre, so the key's head stays in sight above it.
    const cy = window.innerHeight - (PANEL_H - L.ignition.y) * s + (on ? 0 : 0.08 * LOCK_H * k);
    this.ringPiece.place(k, cx - RING_PIVOT.x * k, cy - RING_PIVOT.y * k);
    const pw = pin.width * RING_SCALE;
    const ph = pin.height * RING_SCALE;
    c.save();
    c.translate(RING_PIVOT.x, RING_PIVOT.y);
    c.rotate((swing * Math.PI) / 180);
    c.save();
    c.translate(0, ph * 0.36);
    c.rotate(((loose - swing) * Math.PI) / 180);
    c.drawImage(ribbon, -(ribbon.width * RING_SCALE) / 2, -2, ribbon.width * RING_SCALE, ribbon.height * RING_SCALE);
    c.restore();
    c.drawImage(pin, -pw / 2, 0, pw, ph);
    c.restore();
    return true;
  }

  /**
   * The owner's lever handles over their wells: the throttle's grip at the knob's place on its rail, the spray ball
   * up with the boom shut and down with it open. Each stem runs down into its slot and ends at the canvas's foot.
   * Hidden in the 3D cabin, whose panel keeps the drawn ones.
   */
  private drawHandles(state: CockpitState): boolean {
    const { grip, ball } = this.handleArt;
    const shown = !this.panelOff;
    // The grip's middle, in fine pixels from the canvas's top: its whole height stays inside the rail's well
    // (owner, 13/12: "tá passando para baixo"), so the travel is the rail less the grip.
    const half = GRIP_MID / HANDLE_FINE;
    const travel = L.rail.bottom - L.rail.top - 2 * half;
    const knob = Math.round((L.rail.bottom - half - this.knob * travel - (L.rail.top - THROTTLE_PAD.top)) * HANDLE_FINE);
    let redrawn = false;
    if (this.throttlePiece.changed(`${knob}|${shown}|${grip ? 1 : 0}`)) {
      const c = this.throttlePiece.c;
      c.clearRect(0, 0, this.throttlePiece.w, this.throttlePiece.h);
      this.throttlePiece.canvas.style.display = grip && shown ? 'block' : 'none';
      if (grip) {
        c.drawImage(grip, Math.round((this.throttlePiece.w - grip.width) / 2), knob - GRIP_MID);
      }
      redrawn = true;
    }
    if (this.boomPiece.changed(`${state.spraying}|${shown}|${ball ? 1 : 0}`)) {
      const c = this.boomPiece.c;
      c.clearRect(0, 0, this.boomPiece.w, this.boomPiece.h);
      this.boomPiece.canvas.style.display = ball && shown ? 'block' : 'none';
      if (ball) {
        const mid = state.spraying ? L.slot.h - 6 : 4;
        const y = (mid + BOOM_PAD.top) * HANDLE_FINE;
        c.drawImage(ball, Math.round((this.boomPiece.w - ball.width) / 2), y - BALL_MID);
      }
      redrawn = true;
    }
    return redrawn;
  }

  /** The tape player on the panel's edge: playing with the music on; hidden in the 3D cabin (its radio is on the visor). */
  private drawTape(state: CockpitState): boolean {
    const on = state.musicOn === true;
    const art = this.tapeArt[on ? 1 : 0];
    if (!this.tapePiece.changed(`${on}|${this.panelOff}|${art ? 1 : 0}`)) return false;
    const c = this.tapePiece.c;
    c.clearRect(0, 0, TAPE_W, TAPE_H);
    this.tapePiece.canvas.style.display = art && !this.panelOff ? 'block' : 'none';
    if (art) c.drawImage(art, 0, 0);
    return true;
  }

  /** The needle clock: an hour and a minute hand on a dark face, in a steel bezel on a bracket. */
  private drawClock(state: CockpitState): boolean {
    const [hh, mm] = (state.clock ?? '').split(':').map(Number);
    const known = Number.isFinite(hh) && Number.isFinite(mm);
    const key = known ? `${hh}:${mm}` : 'off';
    if (!this.clockPiece.changed(key)) return false;
    const c = this.clockPiece.c;
    c.clearRect(0, 0, CLOCK_W, CLOCK_H);
    // In the 3D cabin the clock is on the dash itself (game/cabin3d.ts draws this canvas there).
    this.clockPiece.canvas.style.display = known && !this.panelOff ? 'block' : 'none';
    if (!known) return true;
    const cx = 17;
    const cy = 16;
    // The bracket, screwed to the panel's edge.
    rect(c, cx - 5, 29, 10, 5, METAL_DARK);
    rect(c, cx - 9, 33, 18, 4, METAL_DARK);
    rect(c, cx - 8, 34, 16, 2, METAL);
    dot(c, cx - 6, 34, INK);
    dot(c, cx + 5, 34, INK);
    disc(c, cx, cy, 16, INK);
    disc(c, cx, cy, 15, METAL_DARK);
    ring(c, cx, cy, 15, METAL);
    disc(c, cx, cy, 13, INK);
    for (let hour = 0; hour < 12; hour += 1) {
      const a = (hour / 12) * Math.PI * 2;
      const long = hour % 3 === 0;
      const x0 = cx + Math.sin(a) * 12;
      const y0 = cy - Math.cos(a) * 12;
      const x1 = cx + Math.sin(a) * (long ? 9 : 11);
      const y1 = cy - Math.cos(a) * (long ? 9 : 11);
      line(c, x0, y0, x1, y1, long ? CREAM : PAPER_SHADE);
    }
    const hourAngle = (((hh! % 12) + mm! / 60) / 12) * Math.PI * 2;
    const minuteAngle = (mm! / 60) * Math.PI * 2;
    // The hour hand short and thick, the minute hand long and yellow, like the dials' needles.
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) line(c, cx + dx!, cy + dy!, cx + dx! + Math.sin(hourAngle) * 6, cy + dy! - Math.cos(hourAngle) * 6, CREAM);
    line(c, cx, cy, cx + Math.sin(minuteAngle) * 10, cy - Math.cos(minuteAngle) * 10, YELLOW);
    disc(c, cx, cy, 1, OCHRE);
    // A glint on the glass.
    dot(c, cx - 7, cy - 9, PAPER_SHADE);
    dot(c, cx - 8, cy - 8, PAPER_SHADE);
    return true;
  }

  private drawPanel(state: CockpitState): number {
    const panel = this.panel;
    const c = panel.c;
    const bx = this.blockX;
    let drawn = 0;
    if (panel.changed(`bg|${panel.w}|${this.art.fundo ? `art${this.conservation}` : 'code'}`)) {
      this.drawPlate(c, panel.w);
      // The plate as drawn, for the parts to restore from when it is the code's.
      if (!this.art.fundo) {
        const { canvas, c: pc } = scratch(panel.w, PANEL_H);
        pc.drawImage(panel.canvas, 0, 0);
        this.plate = canvas;
      }
      this.parts.clear();
      drawn += 1;
    }
    const part = (name: string, key: string, x: number, w: number, draw: () => void): void => {
      if (this.parts.get(name) === key) return;
      this.parts.set(name, key);
      this.restore(c, x, w);
      draw();
      drawn += 1;
    };
    const [d0, d1, d2] = L.dials;
    const defects = defectsOf(this.conservation);
    // The worn stages' faults, stepped in time (8 to 12 a second), so a part
    // redraws when its fault moves and not every frame.
    const tick = Math.floor(this.time * 12);
    const shake = (salt: number): number => (defects.needleShake ? (hash2(Math.floor(this.time * 9), salt) * 2 - 1) * defects.needleShake : 0);
    /** A lit lamp that drops out now and then: dark for a few ticks running. */
    const lampOut = (salt: number): boolean => defects.lampDropout > 0 && hash2(Math.floor(this.time * 7), salt) < defects.lampDropout;
    const speedKmh = kmh(state.speed);
    const speedF = clamp((speedKmh - SPEED_DIAL[0]) / (SPEED_DIAL[1] - SPEED_DIAL[0]) + shake(1), 0, 1);
    const glassKey = `${this.conservation}`;
    part('speed', `${Math.round(speedF * 135)}|${Math.round(speedKmh)}|${glassKey}`, d0 - 30, 61, () => {
      this.dial(c, bx + d0, L.dialY, speedF, T('VELOC.', 'SPEED'), String(Math.round(speedKmh)), 'KM/H',
        [[0, (STALL_KMH - SPEED_DIAL[0]) / (SPEED_DIAL[1] - SPEED_DIAL[0]), RED], [(150 - 60) / 260, (280 - 60) / 260, GREEN]],
        [0, 40, 80, 120, 160, 200, 240].map((v) => v / 260));
      if (defects.dirtyGlass) glass(c, bx + d0, L.dialY, 'dirty', 1);
    });
    // The altimeter: behind cracked, fogged glass at stage 0 (no number, the
    // needle a smear), scratched and half a second late at 1, dirty at 2.
    // A radar altimeter from São Paulo (game/parts.ts) reads clean on any stage.
    const altimeter = this.newAltimeter ? 'clean' : defects.altimeter;
    const shownHeight = altimeter === 'scratched' ? (this.heights.find(([t]) => t >= this.time - 0.5) ?? [0, state.height])[1] : state.height;
    // The application's radio altimeter: the boom over the crop, 0 to 30 m, linear; green 3 to 7 m
    // (drift.ts), amber either side, red under 2 m. Over 30 m the needle rests on the stop.
    const shownBoom = shownHeight - (state.height - state.boomHeight);
    // Two scales (owner, 13/12; game/dial-scale.ts): the long needle fine, its green 3 to 7 m wide, on
    // its stop over RADIO_FINE_MAX; the short cream one at rest till then, then turning to 300 m.
    // The reading is always the boom's height over the crop, the score's.
    const boomNow = state.onGround ? 0 : Math.max(0, shownBoom);
    const heightF = clamp(fineFraction(boomNow) + shake(2), 0, 1);
    const coarseF = coarseFraction(boomNow);
    const heightText = altimeter === 'cracked' ? '' : String(Math.round(boomNow));
    // The lamp under the reading, with the boom open: green on the height, amber off it.
    const onHeight = boomNow >= IDEAL_LOW && boomNow <= IDEAL_HIGH;
    const lamp = state.spraying ? (onHeight ? GREEN : YELLOW) : '';
    // On final (state.landing), the sink too: a mark on a short arc in the dial's foot, the touch's
    // limits on it (ground.ts, TOUCH). It took the place of the card beside the aim (the owner, 12/12).
    const sinkMark = state.landing ? Math.round(clamp(state.landing.sink, 0, SINK_DIAL) * 4) : -1;
    part('height', `${IDEAL_LOW}|${Math.round(heightF * 220)}|${Math.round(coarseF * 110)}|${heightText}|${glassKey}|${sinkMark}|${lamp}`, d2 - 30, 61, () => {
      const f = fineFraction;
      this.dial(c, bx + d2, L.dialY, heightF, T('RADIOALT.', 'RAD. ALT'), heightText, 'M',
        [[0, f(IDEAL_LOW - 1), RED], [f(IDEAL_LOW - 1), f(IDEAL_LOW), YELLOW], [f(IDEAL_LOW), f(IDEAL_HIGH), GREEN], [f(IDEAL_HIGH), f(IDEAL_HIGH + 3), YELLOW]],
        [0, 2, 4, 6, 8, 10, 15, 20].map(f), altimeter === 'cracked', coarseF);
      if (lamp && sinkMark < 0) disc(c, bx + d2, L.dialY + 21, 1, lamp);
      if (sinkMark >= 0) this.sinkArc(c, bx + d2, L.dialY, sinkMark / 4);
      if (altimeter !== 'clean') glass(c, bx + d2, L.dialY, altimeter, 2);
    });
    // The horizon: dead at stage 0 (the OFF flag, the disc stuck askew), late
    // and wandering at 1.
    const horizonState = defects.horizon;
    let bankShown = state.bank;
    let pitchShown = state.pitch;
    if (horizonState === 'off') {
      bankShown = 0.16;
      pitchShown = 0.07;
    } else if (horizonState === 'lagging') {
      bankShown = this.lateHorizon.bank + 0.05 * Math.sin(this.time / 9);
      pitchShown = this.lateHorizon.pitch + 0.015 * Math.sin(this.time / 13 + 2);
    }
    const bank = Math.round((bankShown * 180) / Math.PI / 2) * 2;
    const pitch = Math.round(pitchShown * 56);
    part('horizon', `${bank}|${pitch}|${glassKey}`, d1 - 30, 61, () => {
      this.horizon(c, bx + d1, L.dialY, (bank * Math.PI) / 180, pitch);
      if (horizonState === 'off') offFlag(c, bx + d1, L.dialY);
      if (defects.dirtyGlass) glass(c, bx + d1, L.dialY, 'dirty', 3);
    });
    const sx = Math.round(this.stick.x * 7);
    const sy = Math.round(this.stick.y * 7);
    part('stick', `${sx}|${sy}`, L.stick.x - 1, L.stick.w + 2, () => this.drawStick(c, bx + L.stick.x + Math.floor(L.stick.w / 2), sx, sy));
    // The fuel gauge: stuck near half at stage 0, and now and then, for a
    // moment, it jumps to the truth and falls back; off by up to 10% at 1.
    let fuelShown = state.fuel;
    if (defects.fuel === 'stuck') {
      const slot = Math.floor(this.time / 7);
      const truth = hash2(slot, 41) < 0.4 && this.time - slot * 7 < 0.9;
      fuelShown = truth ? state.fuel : 0.52 + 0.02 * Math.sin(this.time * 0.3);
    } else if (defects.fuel === 'off') {
      fuelShown = clamp(state.fuel + 0.1 * Math.sin(this.time / 40 + 1), 0, 1);
    }
    const engineOn = state.engineOn !== false;
    part('gauges', `${percent(fuelShown)}|${percent(state.calda)}|${engineOn}|${this.panelOff}`, L.parts.gauges[0], L.parts.gauges[1], () => {
      this.gauge(c, bx + L.gauges[0].x, L.gauges[0].y, fuelShown, YELLOW, 'fuel');
      this.gauge(c, bx + L.gauges[1].x, L.gauges[1].y, state.calda, GREEN, 'spray');
      this.ignition(c, bx, engineOn);
    });
    const travel = L.rail.bottom - L.rail.top;
    const knob = Math.round(this.knob * travel);
    part('throttle', `${knob}|${Math.round(kmh(state.targetSpeed))}|${this.panelOff}`, L.parts.throttle[0], L.parts.throttle[1], () => this.throttle(c, bx, knob, state.targetSpeed));
    // The boom's lamp is the one that fails: lit, it drops out now and then.
    const boomLit = state.spraying && !lampOut(3);
    part('boom', `${state.spraying}|${boomLit}|${this.panelOff}`, L.parts.boom[0], L.parts.boom[1], () => this.lever(c, bx, state.spraying, boomLit));
    const blinking = this.blink > 0 && Math.floor(this.blink * 6) % 2 === 0;
    // The lamp: green only with the height right and the boom open; amber and red warn either way.
    const reading = heightTone(state.boomHeight, !state.onGround);
    const tone = reading === 'green' && !state.spraying ? 'off' : reading;
    part('switches', `${state.lights}|${state.elastic}|${blinking}|${tone}`, L.parts.switches[0], L.parts.switches[1], () => this.switches(c, bx, state.lights, state.elastic, blinking, tone));
    const tips = this.tips(state);
    this.sayLeft -= this.lastDt;
    const said: RadioLine = state.crashed
      ? { who: 'rosalia', lines: [T('BATEU! VOLTOU PRA PISTA', 'CRASHED! BACK TO STRIP'), T('RESPIRA E DECOLA', 'BREATHE AND TAKE OFF')] }
      : (this.sayLines ?? tips[this.radioIndex % tips.length]!);
    // A tip is spoken the first time it comes up, and only then.
    if (!state.crashed && !this.sayLines && !this.radioHeld) {
      const text = said.lines.join('/');
      if (!this.heardTips.has(text)) {
        if (this.heardTips.size > 0 || this.radioIndex > 0) this.radioLines += 1;
        this.heardTips.add(text);
      }
    }
    this.radioWho = said;
    const tip = said.lines;
    const faceKey = `${said.who}-${said.expression ?? 'neutro'}|${this.radioFaces.size}`;
    const clock = state.clock ?? '';
    // The hiss: specks of static over the display, new ones a dozen times a second.
    const hiss = this.radioOn ? defects.radioStatic : 0;
    part('radio', `${this.radioOn}|${tip.join('/')}|${hiss ? tick : ''}|${clock}|${faceKey}`, L.parts.radio[0], L.parts.radio[1], () =>
      this.radio(c, bx, this.radioOn ? tip : null, hiss, tick, '', this.radioOn ? said : null)); // dono 13/12: sem relógio no rádio, a tela já tem um
    if (this.regions.length === 0) {
      this.regions.push(
        { x: L.rail.x - 2, y: L.rail.top - 4, w: L.rail.w + 4, h: travel + 10, action: 'throttle' },
        { x: L.slot.x - 6, y: L.slot.y - 2, w: L.slot.w + 12, h: 52, action: 'spray' },
        { x: 385, y: 12, w: 52, h: 14, action: 'lights' },
        { x: L.ignition.x - 9, y: L.ignition.y - 12, w: 18, h: 26, action: 'engine' },
        { x: 385, y: 30, w: 52, h: 13, action: 'map' },
        { x: 385, y: 45, w: 50, h: 22, action: 'elastic' },
        { x: L.next.x, y: L.next.y, w: L.next.w, h: L.next.h, action: 'radio-next' },
        { x: L.mute.x, y: L.mute.y, w: L.mute.w, h: L.mute.h, action: 'radio-mute' },
      );
    }
    return drawn;
  }

  private readonly parts = new Map<string, string>();

  /**
   * The sink on final, in the radio altimeter's foot (the gap the 220° scale leaves): a short arc
   * inside the scale, from the lower left (0 m/s) to the lower right (SINK_DIAL), green to the good touch, amber to the
   * hard one, red past it, and a cream mark where the sink is now.
   */
  private sinkArc(c: Ctx, cx: number, cy: number, sink: number): void {
    // Inside the scale's own arcs, under the reading's window: it never reads as the height's colours.
    const r = L.dialR - 6;
    const angle = (v: number): number => ((212 - (64 * clamp(v, 0, SINK_DIAL)) / SINK_DIAL) * Math.PI) / 180;
    const at = (v: number, radius: number): [number, number] => [cx + Math.sin(angle(v)) * radius, cy - Math.cos(angle(v)) * radius];
    for (let v = 0; v <= SINK_DIAL; v += 0.05) {
      const colour = v < TOUCH.goodSink ? GREEN : v < TOUCH.hardSink ? YELLOW : RED;
      const [x0, y0] = at(v, r);
      const [x1, y1] = at(v, r - 1);
      dot(c, x0, y0, colour);
      dot(c, x1, y1, colour);
    }
    const [mx, my] = at(sink, r - 2);
    const [ox, oy] = at(sink, r + 2);
    line(c, mx, my, ox, oy, CREAM);
    dot(c, ox, oy, CREAM);
  }

  private dial(
    c: Ctx,
    cx: number,
    cy: number,
    f: number,
    label: string,
    value: string,
    unit: string,
    arcs: [number, number, string][],
    ticks: number[],
    smeared = false,
    coarse?: number,
  ): void {
    const r = L.dialR;
    disc(c, cx, cy, r, INK);
    const at = (fraction: number, radius: number): [number, number] => {
      const a = (dialAngle(fraction) * Math.PI) / 180;
      return [cx + Math.sin(a) * radius, cy - Math.cos(a) * radius];
    };
    // The stop at the scale's end: the needle rests on it, never past.
    const [px, py] = at(1, r - 4);
    dot(c, px + 2, py, METAL);
    dot(c, px + 2, py + 1, METAL);
    // Two scales (the radio altimeter): the outer ring the high one, the fine one inside it, its arc thin.
    const two = coarse !== undefined;
    const inner = two ? 3 : 0;
    for (const [a0, a1, colour] of arcs) {
      for (let fraction = a0; fraction <= a1; fraction += 0.004) {
        const [x0, y0] = at(fraction, r - 2 - inner);
        dot(c, x0, y0, colour);
        if (!two) {
          const [x1, y1] = at(fraction, r - 3);
          dot(c, x1, y1, colour);
        }
      }
    }
    for (const tick of ticks) {
      const [x0, y0] = at(tick, r - 1 - inner);
      const [x1, y1] = at(tick, r - 5 - inner);
      line(c, x0, y0, x1, y1, CREAM);
    }
    if (two) {
      // The outer scale: a dotted ochre ring, a short mark at 50 m and a long one at each 100 m. No
      // numbers: digits there read as the fine scale's metres.
      for (let fraction = 0; fraction <= 1; fraction += 0.03) {
        const [x0, y0] = at(fraction, r - 1);
        dot(c, x0, y0, OCHRE);
      }
      for (const metres of [50, 100, 200, 300]) {
        const fraction = (metres - RADIO_FINE_MAX) / (RADIO_COARSE_MAX - RADIO_FINE_MAX);
        const [x0, y0] = at(fraction, r);
        const [x1, y1] = at(fraction, metres === 50 ? r - 1 : r - 3);
        line(c, x0, y0, x1, y1, OCHRE);
      }
    }
    // The short cream needle (the radio altimeter's high scale), under the long one, its tip a triangle.
    if (coarse !== undefined) {
      const [kx, ky] = at(coarse, r - 9);
      line(c, cx, cy, kx, ky, CREAM);
      line(c, cx + 1, cy, kx + 1, ky, CREAM);
      const [lx, ly] = at(coarse - 0.035, r - 13);
      const [rx, ry] = at(coarse + 0.035, r - 13);
      line(c, lx, ly, kx, ky, CREAM);
      line(c, rx, ry, kx, ky, CREAM);
      line(c, lx, ly, rx, ry, CREAM);
    }
    // The needle under the lettering, so the label and the reading stay legible.
    const [nx, ny] = at(f, r - 6);
    // A smeared needle (behind fogged glass): ghosts either side of it.
    if (smeared) {
      for (const ghost of [-0.025, 0.025]) {
        const [gx, gy] = at(f + ghost, r - 7);
        line(c, cx, cy, gx, gy, OCHRE);
      }
    }
    line(c, cx, cy, nx, ny, YELLOW);
    const [tx, ty] = at(f, r - 8);
    line(c, cx + 1, cy, tx + 1, ty, YELLOW);
    disc(c, cx, cy, 2, METAL);
    // No lettering on the panel (F1 names it): only the reading in its window.
    void label;
    void unit;
    rect(c, cx - 12, cy + 6, 25, 10, '#0e0b09');
    drawText(c, value, cx + 1, cy + 7, YELLOW, 'center');
  }

  private horizon(c: Ctx, cx: number, cy: number, bank: number, pitchPx: number): void {
    const r = L.dialR;
    const cos = Math.cos(bank);
    const sin = Math.sin(bank);
    const image = c.getImageData(cx - r, cy - r, r * 2 + 1, r * 2 + 1);
    const data = image.data;
    const paint = (index: number, hex: string): void => {
      data[index] = parseInt(hex.slice(1, 3), 16);
      data[index + 1] = parseInt(hex.slice(3, 5), 16);
      data[index + 2] = parseInt(hex.slice(5, 7), 16);
      data[index + 3] = 255;
    };
    const ten = ((10 * Math.PI) / 180) * 56;
    for (let y = -r; y <= r; y += 1) {
      for (let x = -r; x <= r; x += 1) {
        if (x * x + y * y > r * r + r * 0.7) continue;
        // Undo the horizon's turn: a right bank turns the world anticlockwise on the screen.
        const u = x * cos - y * sin;
        const v = x * sin + y * cos;
        const index = ((y + r) * (r * 2 + 1) + (x + r)) * 4;
        const height = v - pitchPx;
        let colour = height < 0 ? SKY : EARTH;
        if (Math.abs(height) < 0.6) colour = CREAM;
        else if (Math.abs(u) < 6 && (Math.abs(height + ten) < 0.5 || Math.abs(height - ten) < 0.5)) colour = CREAM;
        else if (Math.abs(u) < 3 && (Math.abs(height + ten / 2) < 0.5 || Math.abs(height - ten / 2) < 0.5)) colour = CREAM;
        paint(index, colour);
      }
    }
    c.putImageData(image, cx - r, cy - r);
    // The bank scale, fixed at the top: 0, 30 and 60 degrees each side.
    for (const degrees of [-60, -30, 0, 30, 60]) {
      const a = (degrees * Math.PI) / 180;
      line(c, cx + Math.sin(a) * (r - 1), cy - Math.cos(a) * (r - 1), cx + Math.sin(a) * (r - 4), cy - Math.cos(a) * (r - 4), CREAM);
    }
    // The little aircraft, fixed.
    rect(c, cx - 13, cy, 8, 2, YELLOW);
    rect(c, cx + 6, cy, 8, 2, YELLOW);
    rect(c, cx - 1, cy, 3, 3, YELLOW);
    rect(c, cx - 13, cy + 2, 8, 1, INK);
    rect(c, cx + 6, cy + 2, 8, 1, INK);
  }

  /**
   * The stick seen from the seat, from above and behind: the shaft
   * out of the boot and the black grip with its red trigger. It leans with
   * the roll asked and goes forward (up the screen) with the push.
   */
  private drawStick(c: Ctx, cx: number, dx: number, dy: number): void {
    const s = L.stick;
    rect(c, cx - Math.floor(s.w / 2), s.y, s.w, s.h, INK);
    const base = L.boot.y + 3;
    const art = this.stickArt;
    if (art) {
      // The owner's stick: pivoting on its foot in the boot, leaning with the roll (3° a step), rising with the push.
      c.save();
      c.beginPath();
      c.rect(cx - Math.floor(s.w / 2), s.y, s.w, s.h);
      c.clip();
      c.translate(cx, base + dy);
      c.rotate((dx * 3 * Math.PI) / 180);
      c.drawImage(art, -Math.floor(art.width / 2), -art.height);
      c.restore();
      return;
    }
    const gx = cx + dx;
    const gy = 32 + dy;
    line(c, cx, base, gx, gy + 8, METAL_DARK);
    line(c, cx + 1, base, gx + 1, gy + 8, METAL);
    line(c, cx - 1, base, gx - 1, gy + 8, METAL_DARK);
    rect(c, gx - 4, gy - 4, 9, 13, '#0b0907');
    rect(c, gx - 3, gy - 5, 7, 1, '#0b0907');
    rect(c, gx - 3, gy - 3, 7, 11, '#2c2622');
    rect(c, gx - 3, gy - 3, 1, 9, '#4a423a');
    rect(c, gx - 1, gy - 4, 3, 2, RED);
    dot(c, gx, gy - 4, '#d8664c');
  }

  /**
   * A small round needle gauge (fuel, spray tank): empty at the lower left, full at the lower right, over 270°,
   * a coloured arc for the level's band and a red stretch near empty. The name is F1's (helpSpots).
   */
  private gauge(c: Ctx, cx: number, cy: number, value: number, colour: string, icon: 'fuel' | 'spray'): void {
    const r = L.gaugeR;
    disc(c, cx, cy, r, INK);
    // What it measures, a tiny sign low on the face (owner, 13/12: "?"): a fuel pump, or a drop of spray.
    const ix = cx - 2;
    const iy = cy + 3;
    if (icon === 'fuel') {
      rect(c, ix, iy, 3, 4, colour);
      dot(c, ix + 1, iy + 1, INK);
      rect(c, ix + 3, iy + 1, 1, 2, colour);
    } else {
      dot(c, ix + 1, iy, colour);
      rect(c, ix, iy + 1, 3, 3, colour);
    }
    const at = (f: number, d: number): [number, number] => {
      const a = (135 + 270 * f) * (Math.PI / 180);
      return [Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d)];
    };
    for (let i = 0; i <= 8; i += 1) {
      const [x, y] = at(i / 8, r - 2);
      dot(c, x, y, i < 2 ? RED : i === 8 ? colour : CREAM);
    }
    const f = clamp(value, 0, 1);
    for (let d = 1; d <= r - 3; d += 1) {
      const [x, y] = at(f, d);
      dot(c, x, y, f < 0.15 ? RED : CREAM);
    }
    dot(c, cx, cy, METAL);
  }

  private throttle(c: Ctx, bx: number, knob: number, target: number): void {
    const rail = L.rail;
    rect(c, bx + rail.x, rail.top - 3, rail.w, rail.bottom - rail.top + 6, INK);
    const mid = bx + rail.x + Math.floor(rail.w / 2);
    rect(c, mid - 1, rail.top - 2, 3, rail.bottom - rail.top + 4, '#2c2622');
    const y = rail.bottom - knob;
    if (!(this.handleArt.grip && !this.panelOff)) {
      rect(c, mid - 6, y - 2, 13, 6, '#0b0907');
      rect(c, mid - 5, y - 1, 11, 4, '#2c2622');
      rect(c, mid - 5, y - 1, 11, 1, METAL_DARK);
    }
    const box = L.reading;
    rect(c, bx + box.x, box.y, box.w, box.h, '#0e0b09');
    drawText(c, `${Math.round(kmh(target))}`, bx + box.x + Math.floor(box.w / 2) + 1, box.y + 1, YELLOW, 'center');
  }

  private lever(c: Ctx, bx: number, open: boolean, lit = open): void {
    const slot = L.slot;
    const cx = bx + slot.x + Math.floor(slot.w / 2);
    rect(c, bx + slot.x, slot.y, slot.w, slot.h, INK);
    const y = open ? slot.y + slot.h - 6 : slot.y + 4;
    if (!(this.handleArt.ball && !this.panelOff)) {
      rect(c, cx, open ? slot.y + 6 : y, 1, open ? slot.h - 12 : 4, METAL);
      rect(c, cx - 5, y - 2, 11, 7, '#0b0907');
      rect(c, cx - 4, y - 1, 9, 5, RED);
      rect(c, cx - 4, y - 1, 9, 1, '#d8664c');
    }
    const lamp = L.boomLamp;
    disc(c, bx + lamp.x, lamp.y, 3, INK);
    disc(c, bx + lamp.x, lamp.y, 2, lit ? '#9df06a' : OLIVE_DARK);
    if (lit) dot(c, bx + lamp.x - 1, lamp.y - 1, '#e8ffd0');
  }

  /**
   * The ignition: a brass lock in a dark ring, the key in it. Off, the key stands up;
   * on, it is turned a quarter to the right, and the lamp over it is lit green.
   */
  private ignition(c: Ctx, bx: number, on: boolean): void {
    const { x, y } = L.ignition;
    const cx = bx + x;
    if (this.lockArt.plate && this.lockArt.cylinder && !this.panelOff) return; // the owner's lock on its own canvas
    if (this.art.fundo) {
      // The panel art has the lock's brass bezel and keyhole (owner, 13/12: "a chave tá estranha"): the key is drawn
      // on it pixel by pixel, crisp, instead of the cabin's sprites boxed down. Off it stands up; on it is turned a
      // quarter right. The red REMOVER ANTES DO VOO tag hangs from the bow. No lamp: the key's turn says it.
      const brass = '#c8a048';
      const brassDark = '#7a5a20';
      if (on) {
        rect(c, cx - 2, y - 1, 5, 2, brassDark);
        rect(c, cx - 2, y - 1, 5, 1, brass);
        rect(c, cx + 3, y - 3, 5, 6, INK);
        rect(c, cx + 4, y - 2, 3, 4, brass);
        dot(c, cx + 5, y, INK);
        rect(c, cx + 8, y, 2, 7, RED);
        dot(c, cx + 8, y + 3, CREAM);
      } else {
        rect(c, cx - 1, y - 2, 2, 5, brassDark);
        rect(c, cx - 1, y - 2, 1, 5, brass);
        rect(c, cx - 3, y - 8, 6, 6, INK);
        rect(c, cx - 2, y - 7, 4, 4, brass);
        dot(c, cx - 1, y - 6, INK);
        if (!this.panelOff) {
          rect(c, cx + 2, y - 6, 2, 7, RED);
          dot(c, cx + 2, y - 3, CREAM);
        }
      }
      return;
    }
    disc(c, cx, y, 7, INK);
    disc(c, cx, y, 6, METAL);
    disc(c, cx, y, 4, '#b89a52');
    disc(c, cx, y, 2, INK);
    if (on) {
      // Turned: the key lies to the right, its bow past the lock.
      rect(c, cx - 1, y - 1, 7, 3, CREAM);
      rect(c, cx + 5, y - 3, 4, 7, CREAM);
      dot(c, cx + 7, y, INK);
    } else {
      rect(c, cx - 1, y - 7, 3, 7, CREAM);
      rect(c, cx - 3, y - 11, 7, 4, CREAM);
      dot(c, cx, y - 9, INK);
    }
    // The lamp under it: green with the engine on.
    disc(c, cx, y + 11, 3, INK);
    disc(c, cx, y + 11, 2, on ? '#8fe04a' : OLIVE_DARK);
    if (on) dot(c, cx - 1, y + 10, '#eaffd0');
  }

  private switches(c: Ctx, bx: number, lights: boolean, elastic: boolean, blinking: boolean, tone: ReturnType<typeof heightTone> = 'off'): void {
    // The boom height's lamp: off high up and on the ground.
    const hl = L.heightLamp;
    const lit = tone === 'green' ? '#8fe04a' : tone === 'yellow' ? '#ffd23f' : tone === 'red' ? '#ff4a32' : OLIVE_DARK;
    disc(c, bx + hl.x, hl.y, 4, INK);
    disc(c, bx + hl.x, hl.y, 3, lit);
    if (tone !== 'off') dot(c, bx + hl.x - 1, hl.y - 1, '#fff6dc');
    // The lights: a toggle switch in its well.
    const sw = L.lights;
    rect(c, bx + sw.x, sw.y, 13, 12, INK);
    rect(c, bx + sw.x + 2, lights ? sw.y + 1 : sw.y + 6, 9, 5, lights ? YELLOW : METAL);
    // The map: a push button.
    const map = L.map;
    rect(c, bx + map.x, map.y, 13, 11, INK);
    disc(c, bx + map.x + 6, map.y + 5, 3, CREAM);
    dot(c, bx + map.x + 5, map.y + 4, '#ffffff');
    // The elastic's lamp.
    const lamp = L.elasticLamp;
    disc(c, bx + lamp.x, lamp.y, 4, INK);
    disc(c, bx + lamp.x, lamp.y, 3, elastic || blinking ? '#ffb43a' : OLIVE_DARK);
    if (elastic || blinking) dot(c, bx + lamp.x - 1, lamp.y - 1, '#fff0c0');
  }

  private radio(c: Ctx, bx: number, lines: [string, string] | null, hiss = 0, tick = 0, clock = '', said: RadioLine | null = null): void {
    const lcd = L.lcd;
    // Who speaks: her portrait over the grille, framed like a second little screen.
    if (said) {
      const f = RADIO_FACE;
      rect(c, bx + f.x, f.y, f.size, f.size, '#0e0b09');
      const face = this.radioFaces.get(`${said.who}-${said.expression ?? 'neutro'}`);
      if (face) c.drawImage(face, bx + f.x + 1, f.y + 1);
      else operatorFace(c, bx + f.x + 1, f.y + 1, f.size - 2);
    }
    rect(c, bx + lcd.x, lcd.y, lcd.w, lcd.h, LCD);
    rect(c, bx + lcd.x, lcd.y, lcd.w, 2, LCD_DARK);
    // The clock, digital, at the top line's right; the line's words keep left of it.
    const clockW = clock ? textWidth(clock) + 6 : 0;
    if (clock) drawText(c, clock, bx + lcd.x + lcd.w - 2, lcd.y + 4, LCD_INK, 'right');
    if (lines) {
      drawText(c, fit(lines[0], lcd.w - 4 - clockW), bx + lcd.x + 2, lcd.y + 4, LCD_INK);
      drawText(c, fit(lines[1], lcd.w - 4), bx + lcd.x + 2, lcd.y + 4 + LINE_HEIGHT + 1, LCD_INK);
    } else {
      drawText(c, '· · ·', bx + lcd.x + Math.floor(lcd.w / 2), lcd.y + 9, LCD_DARK, 'center');
    }
    // Static: specks and short streaks, some dark, some as pale as the glass,
    // that eat into the letters; now and then a whole band of noise.
    for (let index = 0; index < hiss; index += 1) {
      const x = bx + lcd.x + 1 + Math.floor(hash2(tick, index * 2 + 1) * (lcd.w - 4));
      const y = lcd.y + 2 + Math.floor(hash2(tick, index * 2 + 2) * (lcd.h - 3));
      const long = hash2(index, tick) < 0.25;
      rect(c, x, y, long ? 3 : 1, 1, hash2(tick + 7, index) < 0.5 ? LCD_INK : LCD);
    }
    if (hiss > 8 && hash2(tick, 99) < 0.12) {
      const y = lcd.y + 3 + Math.floor(hash2(tick, 98) * (lcd.h - 6));
      for (let x = 1; x < lcd.w - 1; x += 1) if (hash2(x, tick) < 0.5) dot(c, bx + lcd.x + x, y, LCD_DARK);
    }
    // The tuner and the buttons.
    const tuner = L.tuner;
    rect(c, bx + tuner.x, tuner.y, tuner.w, tuner.h, '#0e0b09');
    for (let tick = 0; tick < 15; tick += 1) rect(c, bx + tuner.x + 2 + tick * 4, tuner.y + (tick % 3 === 0 ? 2 : 5), 1, tick % 3 === 0 ? 5 : 2, OLIVE_LIGHT);
    rect(c, bx + tuner.x + 31, tuner.y + 1, 1, tuner.h - 2, RED);
    button(c, bx + L.next.x, L.next.y, L.next.w, L.next.h, 'next');
    button(c, bx + L.mute.x, L.mute.y, L.mute.w, L.mute.h, this.radioOn ? 'sound' : 'muted');
  }

  /** How long the HUD took per frame, on average, ms. */
  get averageMs(): number {
    return this.stats.frames ? this.stats.totalMs / this.stats.frames : 0;
  }

  get last(): CockpitState | null {
    return this.lastState;
  }
}

/**
 * Dona Rosália, at the AM station's microphone, until she has art of her
 * own: a head with a headset, in the display's green.
 */
function operatorFace(c: Ctx, x: number, y: number, size: number): void {
  rect(c, x, y, size, size, LCD);
  const cx = x + Math.floor(size / 2);
  disc(c, cx, y + 9, 6, LCD_DARK);
  rect(c, cx - 9, y + size - 7, 18, 7, LCD_DARK);
  rect(c, cx - 7, y + 2, 14, 1, LCD_INK);
  rect(c, cx - 8, y + 3, 1, 6, LCD_INK);
  rect(c, cx + 7, y + 3, 1, 6, LCD_INK);
  rect(c, cx - 9, y + 7, 2, 4, LCD_INK);
  rect(c, cx + 7, y + 7, 2, 4, LCD_INK);
  rect(c, cx + 5, y + 12, 4, 1, LCD_INK);
}

/**
 * The glass over a dial, drawn over the reading and the bezel: cracked (a
 * star of cracks from a knock on the rim, and a fog that eats into the
 * face), scratched (a few long pale scratches), or dirty (specks). Fixed per
 * dial (`salt`): the same cracks every frame.
 */
function glass(c: Ctx, cx: number, cy: number, kind: 'cracked' | 'scratched' | 'dirty', salt: number): void {
  const r = L.dialR;
  const inside = (x: number, y: number): boolean => (x - cx) ** 2 + (y - cy) ** 2 <= (r + 2) ** 2;
  if (kind === 'cracked') {
    // The fog: a fine dither of the glass's grey, thicker toward the knock.
    const knock = salt * 2.1 + 0.7;
    const kx = cx + Math.sin(knock) * (r - 3);
    const ky = cy - Math.cos(knock) * (r - 3);
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        const near = 1 - Math.min(1, Math.hypot(x - kx, y - ky) / (r * 1.6));
        if (hash2(x * 0.37 + salt, y * 0.71) < 0.18 + 0.4 * near && (x + y) % 2 === 0) dot(c, x, y, METAL);
      }
    }
    // The cracks: branches from the knock, each a crooked walk inward.
    for (let branch = 0; branch < 6; branch += 1) {
      let x = kx;
      let y = ky;
      let a = Math.atan2(cy - ky, cx - kx) + (hash2(salt, branch) - 0.5) * 2.4;
      const steps = 4 + Math.floor(hash2(branch, salt + 9) * 6);
      for (let index = 0; index < steps; index += 1) {
        a += (hash2(index + branch * 13, salt) - 0.5) * 0.9;
        const nx = x + Math.cos(a) * 4;
        const ny = y + Math.sin(a) * 4;
        if (!inside(nx, ny)) break;
        line(c, x + 1, y + 1, nx + 1, ny + 1, INK);
        line(c, x, y, nx, ny, CREAM);
        x = nx;
        y = ny;
      }
    }
    return;
  }
  if (kind === 'scratched') {
    for (let index = 0; index < 3; index += 1) {
      const a = hash2(salt, index) * Math.PI;
      const off = (hash2(index, salt) - 0.5) * r;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      for (let t = -r; t <= r; t += 1) {
        const x = Math.round(cx + dx * t - dy * off);
        const y = Math.round(cy + dy * t + dx * off);
        if ((x - cx) ** 2 + (y - cy) ** 2 < (r - 1) ** 2 && hash2(t, index + salt) < 0.7) dot(c, x, y, METAL);
      }
    }
  }
  // Dirt: specks, on the scratched glass too.
  for (let index = 0; index < 16; index += 1) {
    const a = hash2(index, salt + 3) * Math.PI * 2;
    const d = Math.sqrt(hash2(salt + 5, index)) * (r - 2);
    dot(c, Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), index % 3 === 0 ? '#2c2622' : '#5e4a28');
  }
}

/** The dead horizon's flag: OFF in a red box, in the top of the dial. */
function offFlag(c: Ctx, cx: number, cy: number): void {
  const w = textWidth('OFF') + 4;
  rect(c, cx + 4, cy - 19, w, 10, INK);
  rect(c, cx + 5, cy - 18, w - 2, 8, RED);
  drawText(c, 'OFF', cx + 7, cy - 17, CREAM);
}

/** A key's tag: the shortcut, small, in a dark box (the F1 help's balloons). */
function tag(c: Ctx, x: number, y: number, text: string): void {
  rect(c, x, y, textWidth(text) + 3, 9, '#14100d');
  drawText(c, text, x + 2, y + 1, YELLOW);
}

/** A radio button with a pictogram, no lettering: next (two arrows), sound (a speaker), muted (a speaker, crossed). */
function button(c: Ctx, x: number, y: number, w: number, h: number, icon: 'next' | 'sound' | 'muted'): void {
  rect(c, x, y, w, h, INK);
  rect(c, x + 1, y + 1, w - 2, h - 2, '#b4b1a4');
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  if (icon === 'next') {
    for (const ox of [-4, 1]) for (let i = 0; i < 3; i += 1) rect(c, cx + ox + i, cy - 2 + i, 1, 5 - i * 2, INK);
    return;
  }
  rect(c, cx - 5, cy - 1, 2, 3, INK);
  for (let i = 0; i < 3; i += 1) rect(c, cx - 3 + i, cy - 1 - i, 1, 3 + i * 2, INK);
  if (icon === 'sound') {
    rect(c, cx + 2, cy - 1, 1, 3, INK);
    rect(c, cx + 4, cy - 2, 1, 5, INK);
  } else {
    for (let i = -2; i <= 2; i += 1) {
      dot(c, cx + 3 + i, cy + i, RED);
      dot(c, cx + 3 + i, cy - i, RED);
    }
  }
}

/** Cuts a line to `width` pixels. */
function fit(text: string, width: number): string {
  let out = text;
  while (out.length > 1 && textWidth(cutMarks(out)) > width) out = out.slice(0, -1);
  return cutMarks(out);
}

export { hash2 };
