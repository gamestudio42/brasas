import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REACH, STEP, type PathPoint } from '../game/assist-path';

/**
 * The assistance's trail in the air (game/assist-path.ts draws the way, this stands it up): a line of
 * small balls, one every 15 m, as the warning balls on a power line, at the height to fly. In the flags' colours of
 * Tião and Neném on the way and in the turn, green on the swath (the boom's height, the radio
 * altimeter's green) and cream on the final. A brighter pulse runs along them, so the way reads at a
 * glance. In the world, not on the screen (owner, 12/12: no arcade HUD), and only with ASSISTÊNCIA on.
 */

/** Height over the ground or the crop, m: on the swath the boom's middle, in the turns over the trees. */
export const LINE_HEIGHT = 5;
export const TURN_HEIGHT = 25;
/** The height the take-off climbs to, straight out, before the first turn, m. */
const CLIMB_HEIGHT = 40;
/** The final's height at its start, m (about 3° down to the threshold). */
const FINAL_HEIGHT = 37;
/** None nearer the aircraft than this, m: they would fill the windscreen. */
const NEAR = 30;

const COLOURS: Record<PathPoint['kind'], [THREE.Color, THREE.Color]> = {
  roll: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  climb: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  ferry: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  turn: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  lead: [new THREE.Color(0x9fe07a), new THREE.Color(0x9fe07a)],
  line: [new THREE.Color(0x6ccf4a), new THREE.Color(0x6ccf4a)],
  final: [new THREE.Color(0xf4e6c0), new THREE.Color(0xf4e6c0)],
};

/**
 * A ball, low poly, as the orange and white balls on the power lines: it reads from any side, behind
 * the aircraft as well as across (a flat arrow vanished edge on from the cockpit).
 */
function ball(): THREE.BufferGeometry {
  return new THREE.IcosahedronGeometry(0.9, 0);
}

export class AssistTrail {
  readonly mesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly colour = new THREE.Color();
  private readonly white = new THREE.Color(0xffffff);

  constructor() {
    const count = Math.ceil(REACH / STEP) + 8;
    this.mesh = new THREE.InstancedMesh(ball(), new THREE.MeshBasicMaterial({ fog: true }), count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.name = 'assistencia';
  }

  /**
   * Each frame: `points` the way (or null: hidden); `ground` the terrain's height and `floor` the
   * crop's top over it; `me` the aircraft, whose height the way to the work starts from.
   */
  update(points: readonly PathPoint[] | null, me: THREE.Vector3, ground: (x: number, z: number) => number, floor: (x: number, z: number) => number, time: number): void {
    if (!points || points.length === 0) {
      this.mesh.visible = false;
      return;
    }
    let count = 0;
    const pulse = Math.floor(time * 8);
    // Past the turn, the next line is paler and smaller: the one to fly now reads first.
    let afterTurn = false;
    points.forEach((p, index) => {
      if (p.kind === 'turn') afterTurn = true;
      const later = afterTurn && p.kind !== 'turn';
      if (count >= this.mesh.instanceMatrix.count) return;
      if (Math.hypot(p.x - me.x, p.z - me.z) < NEAR) return;
      const g = ground(p.x, p.z);
      let y: number;
      if (p.kind === 'line') y = floor(p.x, p.z) + LINE_HEIGHT;
      else if (p.kind === 'lead') y = g + TURN_HEIGHT + (floor(p.x, p.z) + LINE_HEIGHT - g - TURN_HEIGHT) * Math.min(1, p.t * 1.5);
      else if (p.kind === 'turn') y = Math.max(floor(p.x, p.z) + LINE_HEIGHT, g + LINE_HEIGHT + (TURN_HEIGHT - LINE_HEIGHT) * Math.min(1, p.t * 4));
      else if (p.kind === 'final') y = g + 1 + (FINAL_HEIGHT - 1) * (1 - p.t);
      // The take-off: along the strip a little over it, then up to the height of the way, straight out.
      else if (p.kind === 'roll') y = g + 1.5;
      else if (p.kind === 'climb') y = g + 2 + (CLIMB_HEIGHT - 2) * p.t;
      // To the work: from the aircraft's height to the way's, never under it (after the climb, from there).
      else y = Math.max(g + TURN_HEIGHT, me.y + (g + CLIMB_HEIGHT - me.y) * Math.min(1, p.t * 1.6));
      this.dummy.position.set(p.x, y, p.z);
      this.dummy.rotation.set(0, p.heading, 0);
      const far = Math.hypot(p.x - me.x, p.z - me.z);
      // Bigger far off, so they still read at a third of the resolution.
      this.dummy.scale.setScalar((0.8 + far / 260) * (later ? 0.7 : 1));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(count, this.dummy.matrix);
      this.colour.copy(COLOURS[p.kind][index % 2]!);
      if (later) this.colour.lerp(this.white, 0.45);
      else if ((((index - pulse) % 12) + 12) % 12 === 0) this.colour.lerp(this.white, 0.6);
      this.mesh.setColorAt(count, this.colour);
      count += 1;
    });
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = count > 0;
  }
}
