import * as THREE from 'three';
import { cellCentre, type Fire } from './missions.ts';

const MAX = 400;

/**
 * The grass fire (game/missions.ts) in the world: a flickering flame on each
 * burning cell, a dark smoke puff over it, a black patch where it burned out.
 * Three instanced meshes; nothing drawn with no fire.
 */
export class FireView {
  readonly group = new THREE.Group();
  private readonly flames: THREE.InstancedMesh;
  private readonly smoke: THREE.InstancedMesh;
  private readonly ash: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly at = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private time = 0;

  constructor(private readonly groundAt: (x: number, z: number) => number) {
    this.flames = new THREE.InstancedMesh(new THREE.ConeGeometry(4, 9, 5), new THREE.MeshBasicMaterial({ color: 0xff8a1e }), MAX);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(6, 0), new THREE.MeshLambertMaterial({ color: 0x4a4440, flatShading: true, transparent: true, opacity: 0.75 }), MAX);
    this.ash = new THREE.InstancedMesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a2420 }), MAX);
    for (const mesh of [this.flames, this.smoke, this.ash]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  update(fire: Fire | null, dt: number): void {
    this.time += dt;
    let flames = 0;
    let ash = 0;
    if (fire) {
      for (let i = 0; i < fire.cells.length && flames < MAX; i += 1) {
        const cell = fire.cells[i];
        if (cell !== 1 && cell !== 2) continue;
        const p = cellCentre(fire, i);
        const y = this.groundAt(p.x, p.z);
        if (cell === 2) {
          this.matrix.makeTranslation(p.x, y + 0.3, p.z);
          this.ash.setMatrixAt(ash, this.matrix);
          ash += 1;
          continue;
        }
        const flicker = 0.75 + 0.35 * Math.sin(this.time * 9 + i * 1.7);
        this.size.set(1, flicker, 1);
        this.at.set(p.x, y + 4.5 * flicker, p.z);
        this.matrix.compose(this.at, this.turn.identity(), this.size);
        this.flames.setMatrixAt(flames, this.matrix);
        const rise = (this.time * 0.4 + i * 0.37) % 1;
        this.size.setScalar(0.8 + rise * 1.6);
        this.at.set(p.x + rise * 6, y + 12 + rise * 30, p.z + rise * 10);
        this.matrix.compose(this.at, this.turn.identity(), this.size);
        this.smoke.setMatrixAt(flames, this.matrix);
        flames += 1;
      }
    }
    this.flames.count = flames;
    this.smoke.count = flames;
    this.ash.count = ash;
    for (const mesh of [this.flames, this.smoke, this.ash]) mesh.instanceMatrix.needsUpdate = true;
  }
}
