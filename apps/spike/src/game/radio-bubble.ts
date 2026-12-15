/**
 * The radio's speech balloon (owner, 13/12: "tem mais texto cortando no rádio, e se ele aparecesse
 * como um balão um pouco acima do hud"; "pode ter um balão típico de conversa de rádio"). When
 * someone speaks on the radio, a comic-book radio balloon shows the whole line a little above the
 * panel: cream paper, a 1 px dark rim with an electric serration, a zigzag bolt for a tail pointing
 * down at the radio, the speaker's small portrait on the left with its mouth on the murmur, radio
 * waves in the corner. It trembles a pixel with the static as the line starts and goes a few seconds
 * after the line is spoken. The radio's display keeps what fits in its two lines.
 *
 * Its own canvas, at the cockpit's whole scale. Hidden under the clipboard, the pause and any screen.
 */
import { BASE_URL } from '../env';
import { BIG_LINE, bigReady, bigWidth, drawBig } from './pixel-font-big';
import { LINE_HEIGHT, drawTextZoomed, textWidth } from './pixel-font';
import { SMALL_CAP, blockTop } from './text-layout';
import { hash2, rect, dot, type Ctx } from './pixel-draw';
import { plainText } from './key-marks';
import { BUBBLE_RATE, bubbleSeconds, spokenLetter, wrapWords } from './radio-line';
import { MOUTHS, MOUTH_BOX, mouthOf, mouthPlace, portraitFile, type Character, type Expression, type Mouth } from './portraits';

/** The text's widest line, art px (owner's testers, 15/12: the balloon was too big; it was 290 at double size). */
const TEXT_W = 200;
/**
 * The balloon's letters: the game's own 5 x 7 font, each pixel doubled (owner, 13/12: the Pixelify
 * Sans "está difícil de ler"); `?balao=pixelify` brings that one back, to compare.
 */
const BALLOON_FONT: 'big' | 'small' = new URLSearchParams(location.search).get('balao') === 'pixelify' ? 'big' : 'small';
/** Was 2 (each pixel doubled): at 1080p a letter stood 42 px tall. Now the font's own size, as the clipboard's. */
const SMALL_ZOOM = 1;
/** `text` in the small font, doubled (pixel-font.ts). */
function drawZoomed(c: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  drawTextZoomed(c, text, x, y, INK, SMALL_ZOOM);
}
const FACE = 22;
const PAD = 4;
const TAIL = 12;
const INK = '#2a1d14';
const PAPER = '#f3e6c4';
const PAPER_SHADE = '#dccaa0';

/** The mouth `seconds` into a radio line: the letter being spoken; shut once it is out. */
function bubbleMouth(text: string, seconds: number): Mouth {
  const at = spokenLetter(text, seconds);
  return at < 0 ? 'repouso' : mouthOf(text[at]!);
}

export interface BubbleSpeech {
  who: string;
  text: string;
  expression?: Expression;
}

export class RadioBubble {
  readonly canvas = document.createElement('canvas');
  private readonly c: Ctx;
  private speech: BubbleSpeech | null = null;
  private age = 0;
  private key = '';
  private readonly faces = new Map<string, HTMLImageElement>();

  constructor() {
    this.canvas.className = 'px';
    this.canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:6;display:none;image-rendering:pixelated;';
    this.c = this.canvas.getContext('2d')!;
    document.body.appendChild(this.canvas);
  }

  /** A new line on the radio: the balloon pops up with it. */
  show(speech: BubbleSpeech): void {
    if (!speech.text) return;
    this.speech = speech;
    this.age = 0;
    this.key = '';
  }

  /** The balloon gone at once (a screen over the cockpit, the radio muted). */
  clear(): void {
    this.speech = null;
    this.canvas.style.display = 'none';
  }

  get open(): boolean {
    return this.speech !== null;
  }

  /** The face of `who`: the mouth while speaking, the line's expression after. */
  private face(who: string, name: string): HTMLImageElement | null {
    const file = name.startsWith('boca-') ? `hud/retratos/${who}-${name}.png` : portraitFile(who as Character, name);
    let image = this.faces.get(file);
    if (!image) {
      image = new Image();
      image.onload = () => (this.key = '');
      image.src = `${BASE_URL}${file}`;
      this.faces.set(file, image);
    }
    return image.complete && image.naturalWidth > 0 ? image : null;
  }

  /**
   * Each frame: `hidden` holds it off the screen (the clipboard, the pause, a screen over the
   * cockpit) without losing its place; `x` the radio's centre and `bottom` the panel's top, CSS px;
   * `scale` the cockpit's whole scale.
   */
  update(dt: number, hidden: boolean, x: number, bottom: number, scale: number): void {
    const speech = this.speech;
    if (!speech) return;
    this.age += dt;
    // The timing and the mouth go by the letters as read: a key's mark is its key.
    const read = plainText(speech.text);
    if (this.age > bubbleSeconds(read)) {
      this.clear();
      return;
    }
    if (hidden) {
      this.canvas.style.display = 'none';
      return;
    }
    const big = BALLOON_FONT === 'big' && bigReady();
    const measure = big ? bigWidth : (text: string): number => textWidth(text) * SMALL_ZOOM;
    const lines = wrapWords(speech.text, TEXT_W, measure);
    const step = big ? BIG_LINE : (LINE_HEIGHT + 2) * SMALL_ZOOM;
    const textW = Math.max(...lines.map(measure));
    const boxW = PAD + FACE + PAD + textW + PAD + 12;
    const boxH = Math.max(FACE + PAD * 2, lines.length * step + PAD * 2 + 2);
    const w = boxW + 2;
    const h = boxH + TAIL;
    const speaking = this.age < read.length / BUBBLE_RATE;
    const mouth = speaking ? bubbleMouth(read, this.age) : 'repouso';
    // The static's tremble: a pixel each way for the first moment.
    const shake = this.age < 0.45 ? Math.round(hash2(Math.floor(this.age * 20), 3) * 2 - 1) : 0;
    const key = `${speech.text}|${mouth}|${shake}|${big}|${this.faces.size}|${scale}|${x}|${bottom}`;
    if (key !== this.key) {
      this.key = key;
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.draw(this.c, speech, lines, step, big, boxW, boxH, mouth, speaking);
    }
    const style = this.canvas.style;
    style.display = 'block';
    style.width = `${w * scale}px`;
    style.height = `${h * scale}px`;
    // Its tail over the radio, the box kept on the screen, a little above the panel.
    const left = Math.max(4 * scale, Math.min(window.innerWidth - (w + 4) * scale, x - (w - 40) * scale));
    style.left = `${Math.round(left + shake * scale)}px`;
    style.top = '';
    style.bottom = `${Math.round(bottom + 2 * scale)}px`;
    this.tailX = Math.round((x - left) / scale);
  }

  /** Where the tail ends, art px from the canvas' left. */
  private tailX = 0;

  private draw(c: Ctx, speech: BubbleSpeech, lines: string[], step: number, big: boolean, boxW: number, boxH: number, mouth: Mouth, speaking: boolean): void {
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    // The shadow, then the paper with its dark rim, the corners cut.
    rect(c, 2, 2, boxW, boxH, 'rgba(20,14,10,0.45)');
    rect(c, 1, 0, boxW - 2, boxH, INK);
    rect(c, 0, 1, boxW, boxH - 2, INK);
    rect(c, 1, 1, boxW - 2, boxH - 2, PAPER);
    rect(c, 1, boxH - 2, boxW - 2, 1, PAPER_SHADE);
    // The electric serration: the rim broken by small gaps, a dash every twelve pixels.
    for (let x = 10; x < boxW - 10; x += 12) {
      rect(c, x, 0, 2, 1, PAPER);
      rect(c, x + 6, boxH - 1, 2, 1, PAPER);
    }
    for (let y = 8; y < boxH - 8; y += 12) {
      rect(c, 0, y, 1, 2, PAPER);
      rect(c, boxW - 1, y + 6, 1, 2, PAPER);
    }
    // The tail: a zigzag bolt from the box's foot down to the radio, paper inside a dark rim.
    const tx = Math.max(12, Math.min(boxW - 12, this.tailX));
    const rows = TAIL;
    const centre = (y: number): number => {
      // Three legs: right, back left, right again, ending on the radio.
      if (y < 4) return tx - 3 + y;
      if (y < 8) return tx + 1 - (y - 4) * 1.6;
      return tx - 5 + (y - 8) * 2;
    };
    for (let y = 0; y < rows; y += 1) {
      const cx = Math.round(centre(y));
      const half = Math.max(0, Math.round(4 - (y * 4) / rows));
      rect(c, cx - half - 1, boxH - 1 + y, half * 2 + 3, 1, INK);
      if (half > 0 || y === 0) rect(c, cx - half, boxH - 1 + y, half * 2 + 1, 1, PAPER);
    }
    rect(c, tx - 7, boxH - 2, 8, 1, PAPER_SHADE);
    // The portrait, framed, on the left.
    const fx = PAD;
    const fy = Math.floor((boxH - FACE) / 2);
    rect(c, fx - 1, fy - 1, FACE + 2, FACE + 2, INK);
    rect(c, fx, fy, FACE, FACE, '#8fb6c9');
    // Speaking, the line's own face with the mouth by sound laid where that face has its mouth (13/12: the whole
    // neutral face swapped in for it, so a smile turned straight while she talked).
    const expression = speech.expression ?? 'neutro';
    const place = mouthPlace(speech.who as Character, expression as Expression);
    const box = MOUTH_BOX[speech.who as Character];
    const talking = speaking && place && box && MOUTHS.includes(mouth) ? this.face(speech.who, `boca-${mouth}`) : null;
    const name = speaking && !place ? 'falando' : expression;
    const face = this.face(speech.who, name) ?? this.face(speech.who, 'neutro');
    if (face) {
      c.imageSmoothingEnabled = true;
      c.drawImage(face, fx, fy, FACE, FACE);
      if (talking && place && box) {
        const k = FACE / 64;
        c.drawImage(talking, box.x, box.y, box.w, box.h, fx + place.x * k, fy + place.y * k, box.w * k, box.h * k);
      }
      c.imageSmoothingEnabled = false;
    }
    // The words, all of them.
    const tx0 = fx + FACE + PAD;
    // Centred on the caps, inside the rim (text-layout.ts).
    const ty0 = big ? Math.floor((boxH - lines.length * step) / 2) : blockTop(1, boxH - 2, lines.length, step, SMALL_CAP * SMALL_ZOOM);
    lines.forEach((line, at) => (big ? drawBig(c, line, tx0, ty0 + at * step, INK) : drawZoomed(c, line, tx0, ty0 + at * step)));
    // The radio's waves in the top right corner.
    const wx = boxW - 8;
    const wy = 4;
    dot(c, wx, wy + 3, INK);
    rect(c, wx + 2, wy + 2, 1, 3, INK);
    rect(c, wx + 4, wy + 1, 1, 5, INK);
  }
}
