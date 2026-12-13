/**
 * Raindrops on the windscreen (the owner: "gotas de água na tela"): pixel
 * drops that land, sit, and run back off the glass with the airspeed, out
 * from the middle of the view as on a moving windscreen. Drawn on a small
 * canvas over the world, under the HUD and above the panel.
 */
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  size: number;
}

const SCALE = 3;
const MAX_DROPS = 400;

export class RainGlass {
  private readonly canvas = document.createElement('canvas');
  private readonly c: CanvasRenderingContext2D;
  private readonly drops: Drop[] = [];
  private spawn = 0;
  private seed = 11;

  constructor() {
    this.canvas.className = 'px';
    this.canvas.style.zIndex = '2';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.left = '0';
    this.canvas.style.top = '0';
    this.canvas.style.display = 'none';
    this.c = this.canvas.getContext('2d')!;
    document.body.appendChild(this.canvas);
  }

  private rand(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** `rain` 0..1 where the plane is; `speed` m/s; `bottom` CSS px kept clear (the panel). */
  update(dt: number, rain: number, speed: number, bottom: number): void {
    if (rain <= 0 && this.drops.length === 0) {
      if (this.canvas.style.display !== 'none') this.canvas.style.display = 'none';
      return;
    }
    const w = Math.ceil(window.innerWidth / SCALE);
    const h = Math.max(1, Math.ceil((window.innerHeight - bottom) / SCALE));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.canvas.style.width = `${w * SCALE}px`;
      this.canvas.style.height = `${h * SCALE}px`;
    }
    this.canvas.style.display = 'block';
    this.spawn += dt * rain * 220;
    while (this.spawn >= 1 && this.drops.length < MAX_DROPS) {
      this.spawn -= 1;
      this.drops.push({ x: this.rand() * w, y: this.rand() * h, vx: 0, vy: 0, age: 0, size: ((r) => (r < 0.12 ? 3 : r < 0.5 ? 2 : 1))(this.rand()) });
    }
    this.spawn = Math.min(this.spawn, 1);
    const cx = w / 2;
    const cy = h * 0.42;
    // The airflow pushes them out from the middle, harder with speed; slow, they mostly run down.
    const push = Math.min(1, speed / 45);
    const c = this.c;
    c.clearRect(0, 0, w, h);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]!;
      d.age += dt;
      // A drop sits a moment before it runs.
      if (d.age > 0.25 + d.size * 0.2) {
        const dx = d.x - cx;
        const dy = d.y - cy;
        const len = Math.hypot(dx, dy) || 1;
        const run = 30 + 140 * push;
        d.vx += ((dx / len) * run * push - d.vx) * Math.min(1, dt * 3);
        d.vy += ((dy / len) * run * push + 18 * (1 - push) - d.vy) * Math.min(1, dt * 3);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      if (d.x < -4 || d.x > w + 4 || d.y < -4 || d.y > h + 4 || d.age > 6) {
        this.drops.splice(i, 1);
        continue;
      }
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      // The trail back along its run, then the drop: a bright bead with a dark rim under it.
      const speedPx = Math.hypot(d.vx, d.vy);
      if (speedPx > 30) {
        const tx = -d.vx / speedPx;
        const ty = -d.vy / speedPx;
        c.fillStyle = 'rgba(120, 136, 148, 0.3)';
        for (let k = 1; k <= Math.min(9, Math.round(speedPx / 25)); k++) c.fillRect(Math.round(x + tx * k), Math.round(y + ty * k), 1, 1);
      }
      // Water, not snow: a see-through, slightly dark body that bends the view, a dark rim
      // underneath and one bright glint at its top left.
      c.fillStyle = 'rgba(70, 88, 102, 0.38)';
      c.fillRect(x, y, d.size + 1, d.size + 1);
      c.fillStyle = 'rgba(28, 36, 44, 0.45)';
      c.fillRect(x, y + d.size + 1, d.size + 1, 1);
      c.fillStyle = 'rgba(240, 246, 250, 0.8)';
      c.fillRect(x, y, 1, 1);
    }
  }
}
