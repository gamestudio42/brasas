/**
 * The pause: the flight frozen (physics, clock, particles, drift, engine and
 * wind), the view darkened, and a L("PAUSADO", "PAUSED") plate in the middle. A small ‖
 * button in the top corner pauses and resumes with the mouse; Pause/Break and
 * F2 do it from the keyboard (main.ts).
 */
import { drawText, textWidth } from './pixel-font';
import { CREAM, INK, RED, rect } from './pixel-draw';
import { L } from './lang.ts';

const PLATE_W = 150;
const PLATE_H = 40;
const BUTTON = 13;

export class PauseScreen {
  readonly root: HTMLDivElement;
  readonly button: HTMLCanvasElement;
  private plate: HTMLCanvasElement;
  private shown = false;

  constructor(toggle: () => void) {
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:rgb(10 8 6 / 58%);z-index:40;cursor:pointer;';
    this.plate = document.createElement('canvas');
    this.plate.width = PLATE_W;
    this.plate.height = PLATE_H;
    this.plate.style.cssText = 'image-rendering:pixelated;';
    this.root.appendChild(this.plate);
    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
    this.button = document.createElement('canvas');
    this.button.width = BUTTON;
    this.button.height = BUTTON;
    this.button.title = L('PAUSA (F2)', 'PAUSE (F2)');
    this.button.style.cssText = 'position:fixed;image-rendering:pixelated;z-index:41;cursor:pointer;display:none;';
    this.button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
    document.body.append(this.root, this.button);
    this.drawPlate();
    this.drawButton(false);
  }

  /** The window's pixel scale, as the panel's: whole numbers only. */
  resize(scale: number): void {
    this.plate.style.width = `${PLATE_W * scale}px`;
    this.plate.style.height = `${PLATE_H * scale}px`;
    this.button.style.width = `${BUTTON * scale}px`;
    // Beside the compass tape, at the top middle: clear of the wind card and the work order.
    this.button.style.left = `calc(50% + ${92 * scale}px)`;
    this.button.style.top = `${5 * scale}px`;
    this.button.style.height = `${BUTTON * scale}px`;
  }

  /** The button shows where there is something running to pause. */
  set available(value: boolean) {
    this.button.style.display = value || this.shown ? 'block' : 'none';
  }

  set paused(value: boolean) {
    this.shown = value;
    this.root.style.display = value ? 'grid' : 'none';
    this.drawButton(value);
  }

  private drawPlate(): void {
    const c = this.plate.getContext('2d')!;
    rect(c, 0, 0, PLATE_W, PLATE_H, INK);
    rect(c, 1, 1, PLATE_W - 2, PLATE_H - 2, CREAM);
    rect(c, 3, 3, PLATE_W - 6, PLATE_H - 6, INK);
    rect(c, 4, 4, PLATE_W - 8, PLATE_H - 8, CREAM);
    const text = L('PAUSADO', 'PAUSED');
    // Twice the size: drawn small on a scratch, copied doubled.
    const small = document.createElement('canvas');
    small.width = textWidth(text);
    small.height = 9;
    drawText(small.getContext('2d')!, text, 0, 2, RED);
    c.imageSmoothingEnabled = false;
    c.drawImage(small, Math.round((PLATE_W - small.width * 2) / 2), 6, small.width * 2, small.height * 2);
    drawText(c, L('F2 OU CLIQUE PARA VOLTAR', 'F2 OR CLICK TO GO BACK'), PLATE_W / 2, 27, INK, 'center');
  }

  private drawButton(paused: boolean): void {
    const c = this.button.getContext('2d')!;
    c.clearRect(0, 0, BUTTON, BUTTON);
    rect(c, 0, 0, BUTTON, BUTTON, INK);
    rect(c, 1, 1, BUTTON - 2, BUTTON - 2, CREAM);
    if (paused) {
      // ▶: resume.
      for (let i = 0; i < 4; i += 1) rect(c, 4 + i, 3 + i, 1, 7 - i * 2, INK);
    } else {
      rect(c, 4, 3, 2, 7, INK);
      rect(c, 7, 3, 2, 7, INK);
    }
  }
}
