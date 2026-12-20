/**
 * What the side missions put in the world (game/missions.ts): the strayed herd
 * in the cerrado, the photo marks (white crosses of canvas on the ground, as a
 * survey lays them) and the flood: the river's water over the low ground, the
 * house and the family on its roof. One group, rebuilt when the mission changes.
 */
import * as THREE from 'three';
import { ENCHENTE_AT, FLOOD_RADIUS, type MissionSpot } from '../game/missions';
import { terrainHeightAt } from './height';

export type MissionMarks =
  | { kind: 'gado'; herd: MissionSpot }
  | { kind: 'foto'; marks: readonly MissionSpot[]; shot: readonly boolean[] }
  | { kind: 'enchente'; fed: boolean }
  | null;

const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function painted(geometry: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const c = new THREE.Color(colour);
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) c.toArray(colours, index * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return flat;
}

function box(parts: THREE.BufferGeometry[], w: number, h: number, d: number, colour: number, x: number, y: number, z: number, turn = 0): void {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  g.rotateY(turn);
  g.translate(x, y, z);
  parts.push(painted(g, colour));
}

function mesh(parts: THREE.BufferGeometry[], material: THREE.Material): THREE.Mesh {
  let total = 0;
  for (const g of parts) total += g.getAttribute('position').count;
  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  let at = 0;
  for (const g of parts) {
    const n = g.getAttribute('position').count;
    position.set(g.getAttribute('position').array as Float32Array, at * 3);
    normal.set(g.getAttribute('normal').array as Float32Array, at * 3);
    color.set(g.getAttribute('color').array as Float32Array, at * 3);
    at += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return new THREE.Mesh(out, material);
}

/** A cow: body, head, legs, standing at (x, z) turned `turn`. */
function cow(parts: THREE.BufferGeometry[], x: number, z: number, turn: number, colour: number): void {
  const y = terrainHeightAt(x, z);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c];
  box(parts, 0.9, 0.8, 2.0, colour, x, y + 0.7, z, turn);
  const [hx, hz] = at(0, 1.2);
  box(parts, 0.5, 0.5, 0.6, colour, hx, y + 1.1, hz, turn);
  for (const [dx, dz] of [[-0.3, 0.7], [0.3, 0.7], [-0.3, -0.7], [0.3, -0.7]] as const) {
    const [lx, lz] = at(dx, dz);
    box(parts, 0.16, 0.7, 0.16, 0x3a2a20, lx, y, lz, turn);
  }
}

export class MissionMarksView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly water = new THREE.MeshLambertMaterial({ color: 0x9a8a6a, transparent: true, opacity: 0.9 });
  private shown = '';

  constructor() {
    this.group.name = 'missoes';
  }

  set(marks: MissionMarks): void {
    const key = JSON.stringify(marks);
    if (key === this.shown) return;
    this.shown = key;
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    }
    if (!marks) return;
    const parts: THREE.BufferGeometry[] = [];
    if (marks.kind === 'gado') {
      const { herd } = marks;
      for (let index = 0; index < 16; index += 1) {
        const angle = hash(index, 1) * Math.PI * 2;
        const r = Math.sqrt(hash(index, 2)) * 28;
        cow(parts, herd.x + Math.cos(angle) * r, herd.z + Math.sin(angle) * r, hash(index, 3) * Math.PI * 2, hash(index, 4) > 0.35 ? 0xece6da : 0x7a5638);
      }
    } else if (marks.kind === 'foto') {
      marks.marks.forEach((mark, index) => {
        const y = terrainHeightAt(mark.x, mark.z) + 0.15;
        // A cross of white canvas, 30 m arms: from 200 m up it reads. Taken, it turns yellow.
        const colour = marks.shot[index] ? 0xe8c040 : 0xf4f2ea;
        box(parts, 30, 0.1, 4, colour, mark.x, y, mark.z);
        box(parts, 4, 0.1, 30, colour, mark.x, y, mark.z);
      });
    } else if (marks.kind === 'enchente') {
      const at = ENCHENTE_AT;
      const ground = terrainHeightAt(at.x, at.z);
      // The water: a disc over the low ground, a little over the house's floor.
      const disc = new THREE.CircleGeometry(FLOOD_RADIUS, 28);
      disc.rotateX(-Math.PI / 2);
      disc.translate(at.x, ground + 0.9, at.z);
      const water = new THREE.Mesh(disc, this.water);
      water.name = 'enchente-agua';
      this.group.add(water);
      // The house to its eaves in the water, its roof, the family and a white sheet waving for help.
      box(parts, 6, 2.6, 5, 0xe9e1cc, at.x, ground, at.z);
      const roof = new THREE.ConeGeometry(4.6, 1.8, 4);
      roof.rotateY(Math.PI / 4);
      roof.translate(at.x, ground + 3.5, at.z);
      parts.push(painted(roof, 0xa4553a));
      if (!marks.fed) {
        for (const [dx, colour] of [[-1.2, 0x3f5f7a], [0, 0xc23a2e], [1.0, 0xd9a441]] as const) {
          box(parts, 0.5, 1.6, 0.4, colour, at.x + dx, ground + 3.2, at.z - 1.2);
        }
        // The sheet big enough to see from the air (3 by 2 m), on a tall pole.
        box(parts, 0.1, 3.4, 0.1, 0x6a5038, at.x + 2.0, ground + 3.4, at.z - 1.0);
        box(parts, 3.0, 2.0, 0.05, 0xf4f2ea, at.x + 3.55, ground + 4.7, at.z - 1.0);
      } else {
        // The sack on the roof, the family waving.
        box(parts, 0.9, 0.5, 0.6, 0xd8c89a, at.x, ground + 3.4, at.z - 1.0);
        for (const [dx, colour] of [[-1.2, 0x3f5f7a], [1.0, 0xd9a441]] as const) box(parts, 0.5, 1.6, 0.4, colour, at.x + dx, ground + 3.2, at.z - 1.4);
      }
      // A few treetops out of the water.
      for (let index = 0; index < 9; index += 1) {
        const angle = hash(index, 7) * Math.PI * 2;
        const r = 30 + hash(index, 8) * (FLOOD_RADIUS - 40);
        const x = at.x + Math.cos(angle) * r;
        const z = at.z + Math.sin(angle) * r;
        const crown = new THREE.IcosahedronGeometry(2.2 + hash(index, 9) * 1.5, 0);
        crown.translate(x, ground + 2.2, z);
        parts.push(painted(crown, 0x3e7a36));
      }
    }
    if (parts.length) this.group.add(mesh(parts, this.material));
  }
}
