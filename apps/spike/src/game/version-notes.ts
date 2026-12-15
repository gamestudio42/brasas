/**
 * The letter of news (owner, 15/12, "como no Prestes, uma cartinha"): an
 * envelope in the title's bottom right corner, next to the version, opens a
 * sheet of paper with every version since the first alpha, newest first, read
 * from CHANGELOG.md or CHANGELOG.en.md by the game's language. A version the
 * player has not read yet puts a red seal and NOVO on the envelope, until the
 * letter is opened (brasas.novidades-lidas holds the version last read).
 *
 * Drawn on the title's own 640x360 canvas, in the HUD's pixels; the title
 * hands it the clicks, the wheel and the keys while it is open.
 */
import changelogPt from '../../../../CHANGELOG.md?raw';
import changelogEn from '../../../../CHANGELOG.en.md?raw';
import { hasNews, parseChangelog, wrapWords, type ChangelogVersion } from './changelog';
import { LINE_HEIGHT, drawText, textWidth } from './pixel-font';
import { CREAM, INK, OCHRE, OLIVE, PAPER_DARK, PAPER_SHADE, RED, disc, dot, hash2, line, rect, type Ctx } from './pixel-draw';
import { SQUARE, squareButton, type ButtonState } from './ui-sheet';
import { VERSION } from '../env';

export type NotesLang = 'pt' | 'en';

const VERSIONS: Readonly<Record<NotesLang, readonly ChangelogVersion[]>> = {
  pt: parseChangelog(changelogPt),
  en: parseChangelog(changelogEn),
};

const WORDS: Readonly<Record<NotesLang, { title: string; under: string; news: string; tip: string }>> = {
  pt: { title: 'NOVIDADES DO BRASAS', under: 'O QUE MUDOU EM CADA VERSÃO', news: 'NOVO!', tip: 'Novidades' },
  en: { title: "WHAT'S NEW IN BRASAS", under: 'WHAT CHANGED IN EVERY VERSION', news: 'NEW!', tip: "What's new" },
};

/** The version last read, in localStorage. */
export const READ_KEY = 'brasas.novidades-lidas';

const W = 640;
const H = 360;
const PAGE = { x: 96, y: 14, w: 448, h: 332 };
const BODY = { x: PAGE.x + 24, y: PAGE.y + 54, w: PAGE.w - 60, h: PAGE.h - 66 };
const CLOSE = { x: PAGE.x + PAGE.w - SQUARE - 8, y: PAGE.y + 8 };
const BAR_X = PAGE.x + PAGE.w - 20;
/** The envelope, by the version at the bottom of the title. */
export const ENVELOPE = { x: 588, y: 322, w: 30, h: 20 };

type Row = { y: number; x: number; text: string; colour: string; right?: string; rule?: boolean };

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

const inside = (x: number, y: number, box: { x: number; y: number; w: number; h: number }): boolean =>
  x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;

export class VersionNotes {
  open = false;
  private rows: Row[] = [];
  private height = 0;
  private scroll = 0;

  constructor(private readonly language: () => NotesLang = () => 'pt') {}

  /** The seal: a version not read yet (a first visit with nothing saved counts as read). */
  news(saved: boolean): boolean {
    const store = storage();
    let read: string | null = null;
    try {
      read = store?.getItem(READ_KEY) ?? null;
    } catch {
      /* no storage: no seal */
      return false;
    }
    const fresh = hasNews(read, VERSION, saved);
    if (read === null && !fresh) this.markRead();
    return fresh;
  }

  /** The envelope's tooltip, in the game's language. */
  tip(): string {
    return WORDS[this.language()].tip;
  }

  show(): void {
    this.open = true;
    this.scroll = 0;
    this.layout();
    this.markRead();
  }

  close(): void {
    this.open = false;
  }

  hitEnvelope(x: number, y: number): boolean {
    return inside(x, y, { x: ENVELOPE.x - 2, y: ENVELOPE.y - 12, w: ENVELOPE.w + 4, h: ENVELOPE.h + 14 });
  }

  hitClose(x: number, y: number): boolean {
    return inside(x, y, { x: CLOSE.x, y: CLOSE.y, w: SQUARE, h: SQUARE });
  }

  hitPage(x: number, y: number): boolean {
    return inside(x, y, PAGE);
  }

  /** The wheel, in screen pixels: three lines a notch. */
  wheel(deltaY: number): void {
    this.scrollBy(Math.sign(deltaY) * LINE_HEIGHT * 3);
  }

  /** A key while the letter is open; true when it was the letter's. */
  key(key: string): boolean {
    const page = BODY.h - LINE_HEIGHT * 2;
    if (key === 'Escape' || key === 'Enter' || key === ' ') this.close();
    else if (key === 'ArrowDown') this.scrollBy(LINE_HEIGHT);
    else if (key === 'ArrowUp') this.scrollBy(-LINE_HEIGHT);
    else if (key === 'PageDown') this.scrollBy(page);
    else if (key === 'PageUp') this.scrollBy(-page);
    else if (key === 'Home') this.scrollBy(-this.height);
    else if (key === 'End') this.scrollBy(this.height);
    else return false;
    return true;
  }

  drawEnvelope(c: Ctx, hover: boolean, news: boolean): void {
    const { x, y, w, h } = ENVELOPE;
    rect(c, x + 2, y + 2, w, h, 'rgba(30,24,20,0.6)');
    rect(c, x, y, w, h, INK);
    rect(c, x + 1, y + 1, w - 2, h - 2, hover ? '#f6e6c0' : CREAM);
    // The flap: two lines from the top corners to the middle.
    const mx = x + Math.floor(w / 2);
    const my = y + Math.floor(h / 2) + 1;
    line(c, x + 1, y + 1, mx, my, PAPER_DARK);
    line(c, x + w - 2, y + 1, mx, my, PAPER_DARK);
    line(c, x + 1, y + h - 2, mx - 4, my - 2, PAPER_SHADE);
    line(c, x + w - 2, y + h - 2, mx + 4, my - 2, PAPER_SHADE);
    if (news) {
      disc(c, mx, my, 4, RED);
      disc(c, mx, my, 2, '#7a2418');
      dot(c, mx - 1, my - 2, '#d8644e');
      drawText(c, WORDS[this.language()].news, mx + 1, y - 10, RED, 'center');
    }
  }

  draw(c: Ctx, closeState: ButtonState): void {
    const words = WORDS[this.language()];
    c.fillStyle = 'rgba(0,0,0,0.72)';
    c.fillRect(0, 0, W, H);
    // The paper, with its speckle.
    rect(c, PAGE.x + 3, PAGE.y + 3, PAGE.w, PAGE.h, 'rgba(30,24,20,0.6)');
    rect(c, PAGE.x, PAGE.y, PAGE.w, PAGE.h, INK);
    rect(c, PAGE.x + 1, PAGE.y + 1, PAGE.w - 2, PAGE.h - 2, CREAM);
    for (let yy = PAGE.y + 2; yy < PAGE.y + PAGE.h - 2; yy += 3) {
      for (let xx = PAGE.x + 2; xx < PAGE.x + PAGE.w - 2; xx += 3) {
        if (hash2(xx, yy) > 0.93) dot(c, xx, yy, PAPER_SHADE);
      }
    }
    drawText(c, words.title, PAGE.x + PAGE.w / 2, PAGE.y + 16, RED, 'center');
    drawText(c, words.under, PAGE.x + PAGE.w / 2, PAGE.y + 30, OLIVE, 'center');
    rect(c, PAGE.x + 16, PAGE.y + 44, PAGE.w - 32, 1, PAPER_DARK);
    squareButton(c, CLOSE.x, CLOSE.y, 'X', closeState);

    c.save();
    c.beginPath();
    c.rect(BODY.x - 2, BODY.y - 3, BODY.w + 4, BODY.h + 3);
    c.clip();
    for (const row of this.rows) {
      const y = BODY.y + row.y - this.scroll;
      if (y < BODY.y - LINE_HEIGHT || y > BODY.y + BODY.h) continue;
      if (row.rule) {
        rect(c, BODY.x, y, BODY.w, 1, PAPER_DARK);
        continue;
      }
      drawText(c, row.text, row.x, y, row.colour);
      if (row.right) drawText(c, row.right, BODY.x + BODY.w, y, OLIVE, 'right');
    }
    c.restore();

    // The scroll bar, when the letter is longer than the page.
    const max = this.maxScroll();
    if (max > 0) {
      rect(c, BAR_X, BODY.y, 3, BODY.h, PAPER_SHADE);
      const thumb = Math.max(12, Math.round((BODY.h * BODY.h) / this.height));
      const at = BODY.y + Math.round(((BODY.h - thumb) * this.scroll) / max);
      rect(c, BAR_X, at, 3, thumb, OCHRE);
    }
  }

  private markRead(): void {
    try {
      storage()?.setItem(READ_KEY, VERSION);
    } catch {
      /* no storage: the seal comes back next time, nothing worse */
    }
  }

  private maxScroll(): number {
    return Math.max(0, this.height - BODY.h);
  }

  private scrollBy(dy: number): void {
    this.scroll = Math.min(this.maxScroll(), Math.max(0, this.scroll + dy));
  }

  /** The letter's lines for the language now chosen, top to bottom. */
  private layout(): void {
    const rows: Row[] = [];
    let y = 2;
    const indent = 10;
    for (const version of VERSIONS[this.language()]) {
      if (rows.length) {
        rows.push({ y: y + 2, x: BODY.x, text: '', colour: INK, rule: true });
        y += LINE_HEIGHT;
      }
      rows.push({ y, x: BODY.x, text: version.version, colour: RED, right: version.date });
      y += LINE_HEIGHT + 4;
      for (const entry of version.lines) {
        if (entry.kind === 'group') {
          y += 4;
          rows.push({ y, x: BODY.x, text: entry.text, colour: OCHRE });
          y += LINE_HEIGHT + 2;
          continue;
        }
        const left = entry.kind === 'item' ? BODY.x + indent : BODY.x;
        const lines = wrapWords(entry.text, BODY.x + BODY.w - left, textWidth);
        lines.forEach((text, index) => {
          if (entry.kind === 'item' && index === 0) rows.push({ y, x: BODY.x + 2, text: '-', colour: INK });
          rows.push({ y, x: left, text, colour: INK });
          y += LINE_HEIGHT;
        });
        y += entry.kind === 'item' ? 2 : 6;
      }
    }
    this.rows = rows;
    this.height = y;
  }
}
