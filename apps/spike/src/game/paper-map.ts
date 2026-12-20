/**
 * The paper map, on M: a folded sheet of the region in pixel art, the kind
 * the pilot keeps in the door pocket. It is drawn once, from the map-mvp
 * data and the field raster, into a small canvas shown enlarged; only the
 * little aircraft on it is drawn again, on a layer of its own, while it is
 * open. The game goes on underneath. There is no GPS in the Carcará Seriema 260: this is
 * how the pilot finds the way.
 */
import {
  CHAPADA_RIM,
  CONTRACTS,
  CONTRACT_FIELDS,
  COOPERATIVA,
  FIELD_CANE,
  FIELD_CARREADOR,
  FIELD_CORN,
  FIELD_MATA,
  FIELD_PASTURE,
  FIELD_PRACA,
  FIELD_RICE,
  FIELD_ROAD,
  FIELD_SCRUB,
  FIELD_SOIL,
  FIELD_SOY,
  FIELD_SOY_CONTOUR,
  FIELD_STRIP,
  FIELD_TAIPA,
  FIELD_TOWN,
  FIELD_VEREDA,
  FIELD_HORTA,
  HIGH_LINE,
  POWER_LINES,
  RADIO_MAST,
  RIVER_POINTS,
  ROADS,
  SEDES,
  STRIPS,
  TOWN_CENTRE,
  WATERFALL,
  WINDBREAKS,
  fieldKey,
  km,
  rimAt,
  type Point,
} from '../world/map-mvp';
import { drawText, textWidth } from './pixel-font';
import { CREAM, INK, METAL, PAPER_DARK, PAPER_SHADE, RED, YELLOW, disc, dot, compassStep, handCursor, hash2, line, planeTop, rect, ring, scratch, stampRotated, type Ctx } from './pixel-draw';
import { L } from './lang.ts';

/** The sheet: public/hud/papel-mapa.png when there is one (scripts/hud-prancheta.py), else drawn here. */
const W = 346;
const H = 238;
/**
 * The map's square, metres from the centre: where the work is, big enough to
 * read every talhão. The service area's limit (3.6 km) is past the sheet's
 * edge; the legend says so.
 */
const SPAN = 2200;
const MAP = { x: 10, y: 9, size: 220 };
const PER_PX = (SPAN * 2) / MAP.size;
/** The eucalyptus rows' ink (B7). */
const EUCALYPTUS = '#3e5a3a';
/** The FECHAR button, at the foot of the side column. */
const CLOSE = { x: MAP.x + MAP.size + 8, y: H - 24, w: 62, h: 13 };

/** Paper colours of the ground, faded as on a printed sheet. */
const GROUND: Record<number, string> = {
  [FIELD_SOY]: '#b9c48a',
  [FIELD_SOY_CONTOUR]: '#b9c48a',
  [FIELD_CORN]: '#d3cc82',
  [FIELD_CANE]: '#a4bf86',
  [FIELD_PASTURE]: '#d7d6a2',
  [FIELD_RICE]: '#9fc2a8',
  [FIELD_TAIPA]: '#9fc2a8',
  [FIELD_MATA]: '#7f9e6c',
  [FIELD_SCRUB]: '#c8c08e',
  [FIELD_VEREDA]: '#97b48a',
  [FIELD_HORTA]: '#8aa86a',
  [FIELD_SOIL]: '#d6b88c',
  [FIELD_STRIP]: '#c27c55',
  [FIELD_ROAD]: '#b89670',
  [FIELD_CARREADOR]: '#cdbb8c',
  [FIELD_TOWN]: '#cfb9a0',
  [FIELD_PRACA]: '#cfb9a0',
};

export class PaperMap {
  readonly root = document.createElement('div');
  private readonly sheet: HTMLCanvasElement;
  private readonly plane: HTMLCanvasElement;
  private readonly planeCtx: Ctx;
  private planeKey = '';
  private drawnContract = -1;
  /** The side mission's places (game/missions.ts), in red pen: an X and a word. */
  private marks: readonly { x: number; z: number; label: string }[] = [];
  /** The paper art, once loaded. */
  private paper: HTMLImageElement | null = null;
  /** Where the clipboard put the sheet, CSS px, and its scale; null: centred on its own. */
  private placed: { left: number; top: number; scale: number } | null = null;
  open = false;

  constructor(
    private readonly kinds: Uint8Array,
    private readonly size: number,
    private readonly half: number,
    onClose: () => void,
  ) {
    this.root.style.cssText = 'position:fixed;inset:0;display:none;z-index:7;pointer-events:none;';
    const { canvas: sheet } = scratch(W, H);
    const { canvas: plane, c: planeCtx } = scratch(W, H);
    this.sheet = sheet;
    this.plane = plane;
    this.planeCtx = planeCtx;
    for (const canvas of [sheet, plane]) {
      canvas.className = 'px';
      canvas.style.zIndex = '7';
      this.root.appendChild(canvas);
    }
    document.body.appendChild(this.root);
    // The sheet takes the mouse: a click on it never reaches the view. The hand over FECHAR.
    plane.style.pointerEvents = 'auto';
    const hand = handCursor();
    const overClose = (event: PointerEvent): boolean => {
      const box = plane.getBoundingClientRect();
      const scale = box.width / W;
      const x = (event.clientX - box.left) / scale;
      const y = (event.clientY - box.top) / scale;
      return x >= CLOSE.x && x < CLOSE.x + CLOSE.w && y >= CLOSE.y && y < CLOSE.y + CLOSE.h;
    };
    plane.addEventListener('pointermove', (event) => {
      plane.style.cursor = overClose(event) ? hand : 'default';
    });
    plane.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (overClose(event)) onClose();
    });
    const paper = new Image();
    paper.onload = () => {
      this.paper = paper;
      this.drawnContract = -1;
      if (this.open) this.draw(this.lastContract);
    };
    paper.src = `hud/papel-mapa.png`;
  }

  private lastContract = 0;

  /** The clipboard's MAPA tab: the sheet laid over the board, at its scale. */
  placeAt(left: number, top: number, scale: number, crop?: { top: number; bottom: number }): void {
    this.placed = { left, top, scale };
    this.crop = crop ?? null;
    this.layout();
  }

  /** Rows of the sheet hidden at its top and foot, sheet px (the clipboard's tabs and clip are there). */
  private crop: { top: number; bottom: number } | null = null;

  /** Sizes the sheet: about 60 % of the window, a whole factor. */
  layout(): void {
    const scale = this.placed?.scale ?? Math.max(1, Math.floor(Math.min((window.innerWidth * 0.62) / W, (window.innerHeight * 0.66) / H)));
    for (const canvas of [this.sheet, this.plane]) {
      canvas.style.width = `${W * scale}px`;
      canvas.style.height = `${H * scale}px`;
      canvas.style.left = `${this.placed ? this.placed.left : Math.round((window.innerWidth - W * scale) / 2)}px`;
      canvas.style.top = `${this.placed ? this.placed.top : Math.round((window.innerHeight * 0.86 - H * scale) / 2)}px`;
      canvas.style.clipPath = this.crop ? `inset(${this.crop.top * scale}px 0 ${this.crop.bottom * scale}px 0)` : '';
    }
  }

  /** Sets the mission's marks; the sheet is drawn again when they change. */
  setMarks(marks: readonly { x: number; z: number; label: string }[]): void {
    if (JSON.stringify(marks) === JSON.stringify(this.marks)) return;
    this.marks = marks;
    this.drawnContract = -1;
  }

  toggle(contract: number, value = !this.open): void {
    this.open = value;
    this.lastContract = contract;
    this.root.style.display = value ? 'block' : 'none';
    if (value) {
      this.layout();
      if (this.drawnContract !== contract) this.draw(contract);
      this.planeKey = '';
    }
  }

  /** The little aircraft: drawn again only when it moves a map pixel or turns. */
  update(x: number, z: number, heading: number): void {
    if (!this.open) return;
    const [px, py] = toMap(x, z);
    const compass = -heading;
    const key = `${Math.round(px)},${Math.round(py)},${Math.round((compass * 8) / Math.PI)}`;
    if (key === this.planeKey) return;
    this.planeKey = key;
    const c = this.planeCtx;
    c.clearRect(0, 0, W, H);
    const cx = Math.max(MAP.x + 3, Math.min(MAP.x + MAP.size - 4, Math.round(px)));
    const cy = Math.max(MAP.y + 3, Math.min(MAP.y + MAP.size - 4, Math.round(py)));
    stampRotated(c, planeTop(), cx, cy, compassStep(heading));
  }

  private draw(contract: number): void {
    this.drawnContract = contract;
    const c = this.sheet.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);
    placed.length = 0;
    // The paper: the art, or drawn here with worn edges.
    if (this.paper) c.drawImage(this.paper, 0, 0, W, H);
    else rect(c, 3, 3, W - 3, H - 3, 'rgba(20,14,10,0.55)');
    for (let y = 0; y < H - 3 && !this.paper; y += 1) {
      for (let x = 0; x < W - 3; x += 1) {
        const edge = Math.min(x, y, W - 4 - x, H - 4 - y);
        if (edge < 3 && hash2(x * 0.7, y * 1.3) < 0.5 - edge * 0.16) continue;
        const speck = hash2(x, y);
        dot(c, x, y, speck < 0.06 ? PAPER_SHADE : speck > 0.985 ? PAPER_DARK : CREAM);
      }
    }
    // The ground, read from the field raster.
    const image = c.getImageData(MAP.x, MAP.y, MAP.size, MAP.size);
    const data = image.data;
    const kindAt = (mx: number, my: number): number => {
      const x = -SPAN + (mx + 0.5) * PER_PX;
      const z = SPAN - (my + 0.5) * PER_PX;
      const wx = -x;
      const ix = Math.floor((wx + this.half) / ((this.half * 2) / this.size));
      const iz = Math.floor((z + this.half) / ((this.half * 2) / this.size));
      if (ix < 0 || iz < 0 || ix >= this.size || iz >= this.size) return 0;
      return this.kinds[iz * this.size + ix]!;
    };
    const kinds = new Uint8Array(MAP.size * MAP.size);
    for (let my = 0; my < MAP.size; my += 1) for (let mx = 0; mx < MAP.size; mx += 1) kinds[my * MAP.size + mx] = kindAt(mx, my);
    for (let my = 0; my < MAP.size; my += 1) {
      for (let mx = 0; mx < MAP.size; mx += 1) {
        const kind = kinds[my * MAP.size + mx]!;
        const colour = GROUND[kind];
        if (!colour) continue;
        const crop = kind !== FIELD_SCRUB && kind !== FIELD_MATA && kind !== FIELD_ROAD && kind !== FIELD_CARREADOR;
        const right = mx + 1 < MAP.size ? kinds[my * MAP.size + mx + 1]! : kind;
        const below = my + 1 < MAP.size ? kinds[(my + 1) * MAP.size + mx]! : kind;
        const edge = crop && (right !== kind || below !== kind);
        const hex = edge ? '#8a7a58' : kind === FIELD_MATA && (mx + my * 3) % 5 === 0 ? '#6a8a5a' : colour;
        const at = (my * MAP.size + mx) * 4;
        data[at] = parseInt(hex.slice(1, 3), 16);
        data[at + 1] = parseInt(hex.slice(3, 5), 16);
        data[at + 2] = parseInt(hex.slice(5, 7), 16);
        data[at + 3] = 255;
      }
    }
    c.putImageData(image, MAP.x, MAP.y);
    // The escarpment: the rim and hachures down its face, to the south.
    for (let mx = 0; mx < MAP.size; mx += 1) {
      const x = -SPAN + (mx + 0.5) * PER_PX;
      const [, ry] = toMap(-x, rimAt(-x));
      dot(c, MAP.x + mx, ry, '#7a4a2a');
      if (mx % 3 === 0) line(c, MAP.x + mx, ry + 1, MAP.x + mx, ry + 3, '#9a6a44');
    }
    void CHAPADA_RIM;
    // Roads, the river, the power line: held inside the map's frame (the river ran out past its foot).
    c.save();
    c.beginPath();
    c.rect(MAP.x, MAP.y, MAP.size, MAP.size);
    c.clip();
    // The paved ones (the highway, the town's main street) in a darker, doubled line.
    for (const road of ROADS) polyline(c, road.points, road.paved ? '#4a3a30' : '#7a5a3a', road.paved ? 2 : 1);
    polyline(c, RIVER_POINTS, '#3f6f9a', 2);
    const [wx, wy] = toMap(WATERFALL.x, WATERFALL.z);
    rect(c, wx - 1, wy - 1, 3, 3, '#e8f4ff');
    // The power line and its rural branches (B7): the branches cross the farmland.
    for (const powerLine of POWER_LINES) {
      polyline(c, powerLine, INK, 1, [2, 2]);
      for (let index = 0; index < powerLine.length; index += 1) {
        const [px, py] = toMap(powerLine[index]!.x, powerLine[index]!.z);
        rect(c, px - 1, py - 2, 3, 1, INK);
        rect(c, px, py - 2, 1, 3, INK);
      }
    }
    // The high-voltage line: a doubled dark line, a tower's cross at each of its points.
    polyline(c, HIGH_LINE, '#5a3a4a', 2);
    for (let index = 0; index < HIGH_LINE.length - 1; index += 1) {
      const [ax, ay] = toMap(HIGH_LINE[index]!.x, HIGH_LINE[index]!.z);
      const [bx, by] = toMap(HIGH_LINE[index + 1]!.x, HIGH_LINE[index + 1]!.z);
      const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 16));
      for (let step = 0; step <= steps; step += 1) {
        const px = Math.round(ax + ((bx - ax) * step) / steps);
        const py = Math.round(ay + ((by - ay) * step) / steps);
        line(c, px - 2, py - 2, px + 2, py + 2, '#5a3a4a');
        line(c, px - 2, py + 2, px + 2, py - 2, '#5a3a4a');
      }
    }
    // The eucalyptus rows: a dotted dark green line, a tree every few pixels.
    for (const row of WINDBREAKS) {
      for (let index = 0; index < row.points.length - 1; index += 1) {
        const [ax, ay] = toMap(row.points[index]!.x, row.points[index]!.z);
        const [bx, by] = toMap(row.points[index + 1]!.x, row.points[index + 1]!.z);
        const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 3));
        for (let step = 0; step <= steps; step += 1) {
          const t = step / steps;
          rect(c, Math.round(ax + (bx - ax) * t) - 1, Math.round(ay + (by - ay) * t) - 1, 2, 2, EUCALYPTUS);
        }
      }
    }
    c.restore();
    // The talhões, named.
    CONTRACT_FIELDS.forEach((field) => {
      let sx = 0;
      let sz = 0;
      for (const p of field.points) {
        sx += p.x;
        sz += p.z;
      }
      const [lx, ly] = toMap(sx / field.points.length, sz / field.points.length);
      const name = (field.id ?? '').toUpperCase();
      // A plot narrower than its name (Seu Takeda's) goes unnamed: the name would cover its neighbours.
      const xs = field.points.map((p) => toMap(p.x, p.z)[0]);
      if (Math.max(...xs) - Math.min(...xs) < textWidth(name) + 2) return;
      const w = textWidth(name);
      if (!claim(lx + 1 - w / 2, ly - 3, w, 8)) return;
      drawText(c, name, lx + 1, ly - 3, '#3a3020', 'center');
    });
    // Strips, the town, the sedes, the hazards: each name where it covers no other (QA 0.5, M2).
    for (const strip of STRIPS) {
      const [ax, ay] = toMap(strip.from.x, strip.from.z);
      const [bx, by] = toMap(strip.to.x, strip.to.z);
      line(c, ax, ay, bx, by, '#7a2a1a');
      line(c, ax, ay + 1, bx, by + 1, '#7a2a1a');
    }
    const [aeroX, aeroY] = toMap(STRIPS[0]!.from.x, STRIPS[0]!.from.z);
    label(c, 'AERO BRASA', aeroX - 4, aeroY + 4, -0.04, INK, true);
    const [chapX, chapY] = toMap(STRIPS[1]!.from.x, STRIPS[1]!.from.z);
    label(c, L('PISTA CHAPADÃO', 'CHAPADÃO STRIP'), chapX - 18, chapY - 12, 0.05, INK, true);
    const [townX, townY] = toMap(TOWN_CENTRE.x, TOWN_CENTRE.z);
    rect(c, townX - 1, townY - 3, 3, 1, INK);
    rect(c, townX, townY - 4, 1, 3, INK);
    label(c, 'STA. BRASA', townX - 64, townY - 12, 0.06, INK, true);
    for (const sede of SEDES) {
      const [sx, sy] = toMap(sede.at.x, sede.at.z);
      rect(c, sx - 1, sy - 1, 3, 3, INK);
      const name = sede.name.toUpperCase();
      // Near the sheet's right edge the name goes to the left of the house; Beira-Rio's above its rice.
      const w = textWidth(name);
      const right = sx + 4 + w > MAP.x + MAP.size - 2 ? sx - 4 - w : sx + 4;
      const spots: [number, number][] = [[right, sede.name === 'Beira-Rio' ? sy - 12 : sy - 3]];
      const moved = SEDE_LABELS[sede.name];
      if (moved) spots.unshift([moved.left ? sx - 4 - w : sx + (moved.dx ?? 4), sy + moved.dy]);
      spots.push([sx - 4 - w, sy - 3], [sx - w / 2, sy - 13], [sx - w / 2, sy + 1], [sx + 4, sy - 13], [sx - 4 - w, sy - 13], [sx + 4, sy + 1], [sx - 4 - w, sy + 1], [sx - w / 2, sy - 22], [sx - w / 2, sy + 10], [sx + 4, sy + 10], [sx - 4 - w, sy + 10]);
      const [lx, ly] = best(spots, w);
      label(c, name, lx, ly, (hash2(sx, sy) - 0.5) * 0.12, '#4a3a2a', true);
    }
    hazard(c, COOPERATIVA, 'SILOS', 4, -11);
    hazard(c, RADIO_MAST, L('TORRE', 'TOWER'), -30, -21);
    // The side mission's places: a red X and its word.
    for (const mark of this.marks) {
      const [mx, my] = toMap(mark.x, mark.z);
      line(c, mx - 3, my - 3, mx + 3, my + 3, RED);
      line(c, mx - 3, my + 3, mx + 3, my - 3, RED);
      line(c, mx - 2, my - 3, mx + 4, my + 3, RED);
      const w = textWidth(mark.label);
      const [lx, ly] = best([[mx + 5, my - 6], [mx - 5 - w, my - 6], [mx - w / 2, my + 4], [mx - w / 2, my - 15]], w);
      label(c, mark.label, lx, ly, -0.05, RED, true);
    }
    // The current contract, circled in red pen.
    const keys = CONTRACTS[contract]?.fields ?? [];
    let e0 = Infinity;
    let e1 = -Infinity;
    let n0 = Infinity;
    let n1 = -Infinity;
    for (const field of CONTRACT_FIELDS) {
      if (!keys.includes(fieldKey(field))) continue;
      for (const p of field.points) {
        const [px, py] = toMap(p.x, p.z);
        e0 = Math.min(e0, px);
        e1 = Math.max(e1, px);
        n0 = Math.min(n0, py);
        n1 = Math.max(n1, py);
      }
    }
    if (Number.isFinite(e0)) {
      const cx = (e0 + e1) / 2;
      const cy = (n0 + n1) / 2;
      const rx = (e1 - e0) / 2 + 6;
      const ry = (n1 - n0) / 2 + 5;
      for (let step = 0; step < 220; step += 1) {
        const a = (step / 200) * Math.PI * 2 - 0.4;
        const wobble = 1 + 0.06 * Math.sin(a * 3 + 1) + (step > 200 ? 0.08 : 0);
        dot(c, cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble, RED);
        dot(c, cx + Math.cos(a) * rx * wobble + 1, cy + Math.sin(a) * ry * wobble, RED);
      }
      const job = L(`SERVIÇO ${contract + 1}`, `JOB ${contract + 1}`);
      const w = textWidth(job);
      const spots: [number, number][] = [[cx - rx - 8, cy + ry + 1], [cx - w / 2, cy + ry + 1], [cx + rx - w + 6, cy + ry + 1], [cx - w / 2, cy - ry - 11], [cx + rx + 2, cy - 5], [cx - rx - w - 4, cy - 5], [cx - w / 2, cy + ry - 12], [cx - w / 2, cy - ry + 3]];
      const [jx, jy] = best(spots, w);
      label(c, job, jx, jy, -0.08, RED);
    }
    // The folds: one across, one down, a light and a dark line each.
    const fx = Math.round(W / 2);
    const fy = Math.round(H / 2);
    for (let y = 1; y < H - 4; y += 1) {
      dot(c, fx, y, 'rgba(90,70,40,0.35)');
      dot(c, fx + 1, y, 'rgba(255,255,240,0.5)');
    }
    for (let x = 1; x < W - 4; x += 1) {
      dot(c, x, fy, 'rgba(90,70,40,0.35)');
      dot(c, x, fy + 1, 'rgba(255,255,240,0.5)');
    }
    // The map's frame and the side column: title, north, scale, legend.
    line(c, MAP.x - 1, MAP.y - 1, MAP.x + MAP.size, MAP.y - 1, INK);
    line(c, MAP.x - 1, MAP.y + MAP.size, MAP.x + MAP.size, MAP.y + MAP.size, INK);
    line(c, MAP.x - 1, MAP.y - 1, MAP.x - 1, MAP.y + MAP.size, INK);
    line(c, MAP.x + MAP.size, MAP.y - 1, MAP.x + MAP.size, MAP.y + MAP.size, INK);
    const col = MAP.x + MAP.size + 8;
    label(c, L('MAPA DA', 'MAP OF THE'), col, 12, -0.03, INK);
    label(c, L('REGIÃO', 'REGION'), col, 22, -0.03, INK);
    drawText(c, 'STA. BRASA', col, 36, '#4a3a2a');
    drawText(c, 'DO CHAPADÃO', col, 46, '#4a3a2a');
    // North arrow.
    line(c, col + 44, 62, col + 44, 80, INK);
    line(c, col + 40, 67, col + 44, 62, INK);
    line(c, col + 48, 67, col + 44, 62, INK);
    drawText(c, 'N', col + 42, 82, INK);
    // Scale: 1 km.
    const kmPx = 1000 / PER_PX;
    rect(c, col, 98, Math.round(kmPx), 2, INK);
    rect(c, col, 96, 1, 6, INK);
    rect(c, col + Math.round(kmPx), 96, 1, 6, INK);
    drawText(c, '1 KM', col, 104, INK);
    const legend: [string, (x: number, y: number) => void][] = [
      [L('RIO', 'RIVER'), (x, y) => rect(c, x, y + 3, 8, 2, '#3f6f9a')],
      [L('ESTRADA', 'ROAD'), (x, y) => rect(c, x, y + 3, 8, 1, '#7a5a3a')],
      [L('REDE ELÉTR.', 'POWER LINE'), (x, y) => line(c, x, y + 3, x + 8, y + 3, INK, [2, 2])],
      [L('ALTA TENSÃO', 'HIGH VOLTAGE'), (x, y) => {
        rect(c, x, y + 3, 9, 2, '#5a3a4a');
        line(c, x + 2, y + 1, x + 6, y + 5, '#5a3a4a');
        line(c, x + 2, y + 5, x + 6, y + 1, '#5a3a4a');
      }],
      [L('EUCALIPTO', 'EUCALYPTUS'), (x, y) => {
        for (let i = 0; i < 9; i += 3) rect(c, x + i, y + 2, 2, 2, EUCALYPTUS);
      }],
      [L('ESCARPA', 'ESCARPMENT'), (x, y) => {
        rect(c, x, y + 2, 8, 1, '#7a4a2a');
        for (let i = 0; i < 8; i += 3) rect(c, x + i, y + 3, 1, 2, '#9a6a44');
      }],
      [L('PERIGO', 'DANGER'), (x, y) => warning(c, x + 4, y + 5)],
      [L('LIMITE 3,6 KM', 'LIMIT 3.6 KM'), (x, y) => line(c, x, y + 3, x + 8, y + 3, RED, [3, 3])],
      [L('SERVIÇO', 'JOB'), (x, y) => ring(c, x + 4, y + 3, 3, RED)],
    ];
    legend.forEach(([name, swatch], index) => {
      const y = 116 + index * 10;
      swatch(col, y);
      drawText(c, name, col + 12, y, INK);
    });
    rect(c, CLOSE.x, CLOSE.y, CLOSE.w, CLOSE.h, INK);
    rect(c, CLOSE.x + 1, CLOSE.y + 1, CLOSE.w - 2, CLOSE.h - 3, METAL);
    drawText(c, L('FECHAR', 'CLOSE'), CLOSE.x + 4, CLOSE.y + 3, INK);
    rect(c, CLOSE.x + 45, CLOSE.y + 2, 9, 9, '#14100d');
    drawText(c, 'M', CLOSE.x + 47, CLOSE.y + 3, YELLOW);
    void km;
    void textWidth;
    void disc;
  }
}

/** The sedes whose names move off their neighbours' (QA 0.5, M2): `left` of the house, or `dx`/`dy` from it, in map pixels. */
const SEDE_LABELS: Readonly<Record<string, { left?: boolean; dx?: number; dy: number }>> = {
  'Boa Esperança': { left: true, dy: -30 },
  Takeda: { left: true, dy: -4 },
  // Under its field A, clear of the Chapadão strip's name; Vidal's under his soy, clear of the town's.
  'Santa Clara': { dx: -34, dy: 24 },
  Vidal: { dx: -12, dy: 24 },
};

function toMap(x: number, z: number): [number, number] {
  // East (−x) to the right, north (+z) up.
  return [MAP.x + (-x + SPAN) / PER_PX, MAP.y + (SPAN - z) / PER_PX];
}

function polyline(c: Ctx, points: readonly Point[], colour: string, width = 1, dash?: [number, number]): void {
  for (let index = 0; index < points.length - 1; index += 1) {
    const [ax, ay] = toMap(points[index]!.x, points[index]!.z);
    const [bx, by] = toMap(points[index + 1]!.x, points[index + 1]!.z);
    line(c, ax, ay, bx, by, colour, dash);
    if (width > 1) line(c, ax + 1, ay, bx + 1, by, colour, dash);
  }
}

/** The names already on the sheet, as boxes, so the next one can go where it covers none. */
const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];

function overlaps(x: number, y: number, w: number, h: number): boolean {
  return placed.some((b) => x < b.x1 && x + w > b.x0 && y < b.y1 && y + h > b.y0);
}

/** Takes the box if it is free; false when another name is there. */
function claim(x: number, y: number, w: number, h: number): boolean {
  if (overlaps(x, y, w, h)) return false;
  placed.push({ x0: x, y0: y, x1: x + w, y1: y + h });
  return true;
}

/** How much of a label of width `w` at (x, y) would cover other names, or fall off the map (0: none). */
function covered(x: number, y: number, w: number): number {
  const x1 = x + w + 4;
  const y0 = y + 2;
  const y1 = y + 11;
  let area = 0;
  for (const b of placed) area += Math.max(0, Math.min(x1, b.x1) - Math.max(x, b.x0)) * Math.max(0, Math.min(y1, b.y1) - Math.max(y0, b.y0));
  const off = Math.max(0, MAP.x - x) + Math.max(0, x1 - MAP.x - MAP.size) + Math.max(0, MAP.y - y0) + Math.max(0, y1 - MAP.y - MAP.size);
  return area + off * 40;
}

/** The first spot that covers nothing; failing that, the one that covers least. */
function best(spots: readonly [number, number][], w: number): [number, number] {
  let pick = spots[0]!;
  let least = Infinity;
  for (const spot of spots) {
    const cost = covered(spot[0], spot[1], w);
    if (cost === 0) return spot;
    if (cost < least) [pick, least] = [spot, cost];
  }
  return pick;
}

/** A hand-lettered label: a little crooked. `keep` books its box for the names after it. */
function label(c: Ctx, text: string, x: number, y: number, angle: number, colour: string, keep = false): void {
  if (keep) placed.push({ x0: x, y0: y + 2, x1: x + textWidth(text) + 4, y1: y + 11 });
  const w = textWidth(text) + 2;
  const { canvas, c: lc } = scratch(w + 2, 12);
  drawText(lc, text, 1, 3, colour);
  stampRotated(c, canvas, x + w / 2, y + 5, angle);
}

function warning(c: Ctx, x: number, y: number): void {
  for (let row = 0; row < 5; row += 1) rect(c, x - row, y - 4 + row, row * 2 + 1, 1, RED);
  rect(c, x, y - 3, 1, 2, CREAM);
}

function hazard(c: Ctx, at: Point, name: string, dx: number, dy: number): void {
  const [x, y] = toMap(at.x, at.z);
  warning(c, Math.round(x), Math.round(y));
  const w = textWidth(name);
  const spots: [number, number][] = [[x + dx, y + dy], [x + 5, y - 6], [x - 5 - w, y - 6], [x - w / 2, y - 16], [x - w / 2, y + 2], [x + 5, y + 2], [x - 5 - w, y + 2], [x - w / 2, y - 26], [x - w / 2, y + 12], [x + 12, y - 6], [x - 12 - w, y - 6]];
  const [lx, ly] = best(spots, w);
  label(c, name, lx, ly, 0.08, RED, true);
}
