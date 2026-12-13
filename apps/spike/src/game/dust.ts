/**
 * Red dust off the wheels: a puff at a touchdown or a bounce, a trail while
 * rolling fast on earth. Points, flat colour, a few hundred at most; each one
 * rises a little, spreads, drifts with the wind and sinks out of sight.
 */
import * as THREE from 'three';

const COUNT = 320;

export class Dust {
  readonly points: THREE.Points;
  private readonly position = new Float32Array(COUNT * 3);
  private readonly velocity = new Float32Array(COUNT * 3);
  private readonly life = new Float32Array(COUNT);
  private next = 0;

  constructor(private readonly wind: { x: number; z: number }) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xb98a5e, size: 2.6, transparent: true, opacity: 0.55, depthWrite: false }));
    this.points.frustumCulled = false;
    this.points.name = 'dust';
    this.life.fill(0);
    this.position.fill(-1e4);
  }

  /** `count` grains at (x, y, z), thrown out at up to `spread` m/s, carried at (vx, vz). */
  puff(x: number, y: number, z: number, count: number, spread = 4, vx = 0, vz = 0): void {
    for (let i = 0; i < count; i += 1) {
      const at = this.next;
      this.next = (this.next + 1) % COUNT;
      const angle = Math.random() * Math.PI * 2;
      const out = spread * (0.3 + Math.random() * 0.7);
      this.position[at * 3] = x + (Math.random() - 0.5) * 2;
      this.position[at * 3 + 1] = y + Math.random() * 0.5;
      this.position[at * 3 + 2] = z + (Math.random() - 0.5) * 2;
      this.velocity[at * 3] = Math.cos(angle) * out + vx * 0.3;
      this.velocity[at * 3 + 1] = 0.6 + Math.random() * 1.6;
      this.velocity[at * 3 + 2] = Math.sin(angle) * out + vz * 0.3;
      this.life[at] = 1.6 + Math.random() * 1.4;
    }
  }

  update(dt: number): void {
    let alive = false;
    const drag = Math.exp(-1.6 * dt);
    for (let i = 0; i < COUNT; i += 1) {
      if (this.life[i]! <= 0) continue;
      alive = true;
      this.life[i] = this.life[i]! - dt;
      const v = i * 3;
      this.velocity[v] = this.velocity[v]! * drag + this.wind.x * (1 - drag);
      this.velocity[v + 1] = this.velocity[v + 1]! * drag - 0.25 * dt;
      this.velocity[v + 2] = this.velocity[v + 2]! * drag + this.wind.z * (1 - drag);
      this.position[v] = this.position[v]! + this.velocity[v]! * dt;
      this.position[v + 1] = this.position[v + 1]! + this.velocity[v + 1]! * dt;
      this.position[v + 2] = this.position[v + 2]! + this.velocity[v + 2]! * dt;
      if (this.life[i]! <= 0) this.position[v + 1] = -1e4;
    }
    if (alive) (this.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }
}
