import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REACH, STEP, lineKey, type PathPoint } from '../game/assist-path';
import { IDEAL_HIGH, IDEAL_LOW } from '../game/drift';

/**
 * The assistance's arches in the air (game/assist-path.ts plans the way, this stands it up): square arches to fly
 * through, one every 60 m, on the approach lined up with the next swath (white and orange, the flags of Tião and
 * Neném), down the swath at the boom's height (green, the radio altimeter's green) and on the strip's final
 * (cream). The way to them and the turns are the player's (owner, 15/12). A brighter arch runs along them. In the
 * world, not on the screen (owner, 12/12: no arcade HUD), and only with ASSISTÊNCIA on.
 */

/**
 * The boom's height on the swath, m over the crop: a metre over the middle of the difficulty's green (PILOTO 6 m,
 * PIÁ 8.5 m; owner, 16/12: "os retângulos devem ficar um pouco mais alto").
 */
export const lineHeight = (): number => (IDEAL_LOW + IDEAL_HIGH) / 2 + 1;
/** In the turns, over the trees, m. */
export const TURN_HEIGHT = 25;
/** The approach's height, over the edge's trees; at the edge itself; and how far into the swath the dive goes, m. */
const APPROACH_HEIGHT = 30;
const EDGE_HEIGHT = 22;
const DIVE = 100;
/** The height the take-off climbs to, straight out, before the first turn, m. */
const CLIMB_HEIGHT = 40;
/** The final's height at its start, m (about 3° down to the threshold). */
const FINAL_HEIGHT = 37;
/**
 * The parts shown (owner, 15/12: the whole way, turns and all, was too hard to follow with the mouse; "e se ficar só
 * na aproximação do campo?"): the approach lined up with the swath, the swath, and the strip's final. The way to
 * them and the turns are the player's; game/assist-path.ts still plans them, for the hand on the aim.
 */
export const SHOWN: ReadonlySet<PathPoint['kind']> = new Set(['lead', 'line', 'final']);
/** None nearer the aircraft than this, m: they would fill the windscreen. */
const NEAR = 8;

const COLOURS: Record<PathPoint['kind'], [THREE.Color, THREE.Color]> = {
  roll: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  climb: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  ferry: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  turn: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  lead: [new THREE.Color(0xf4f1e6), new THREE.Color(0xe0662a)],
  line: [new THREE.Color(0x6ccf4a), new THREE.Color(0x6ccf4a)],
  final: [new THREE.Color(0xf4e6c0), new THREE.Color(0xf4e6c0)],
};

/** The arches' inside, m: wider than the boom's swath is long, tall enough to pass at a glance. */
export const ARCH_W = 16;
export const ARCH_H = 10;
/** An arch every this many marks (4 × 15 m = 60 m). */
const ARCH_EVERY = 4;

/**
 * An arch to fly through (owner, 15/12: "como se fossem arcos para passar dentro?"): a square frame of four
 * thick bars across the way, centred where the aircraft should pass. The balls before it (a flat arrow before
 * them) read badly as a line to follow.
 */
function arch(): THREE.BufferGeometry {
  const t = 0.7;
  const w = ARCH_W + t;
  const h = ARCH_H + t;
  return mergeGeometries([
    new THREE.BoxGeometry(w + t, t, t).translate(0, h / 2, 0),
    new THREE.BoxGeometry(w + t, t, t).translate(0, -h / 2, 0),
    new THREE.BoxGeometry(t, h, t).translate(w / 2, 0, 0),
    new THREE.BoxGeometry(t, h, t).translate(-w / 2, 0, 0),
  ])!;
}

export function markHeight(p: PathPoint, meY: number, ground: (x: number, z: number) => number, floor: (x: number, z: number) => number): number {
  const me = { y: meY };
  const g = ground(p.x, p.z);
  let y: number;
  // The approach comes in high, over the trees and the wires at the crop's edge (Kaminski T1 has a row of 20 m
  // eucalyptus 60 m out), and dives over the edge as the pilots did: down to the boom's height in the swath's
  // first 100 m.
  const line = lineHeight();
  if (p.kind === 'line') y = floor(p.x, p.z) + line + (EDGE_HEIGHT - line) * Math.max(0, 1 - (p.s ?? 100) / DIVE);
  else if (p.kind === 'lead') y = g + APPROACH_HEIGHT - (APPROACH_HEIGHT - EDGE_HEIGHT) * Math.max(0, (p.t - 0.9) / 0.1);
  else if (p.kind === 'turn') y = Math.max(floor(p.x, p.z) + line, g + line + (TURN_HEIGHT - line) * Math.min(1, p.t * 4));
  else if (p.kind === 'final') y = g + 1 + (FINAL_HEIGHT - 1) * (1 - p.t);
  // The take-off: along the strip a little over it, then up to the height of the way, straight out.
  else if (p.kind === 'roll') y = g + 1.5;
  else if (p.kind === 'climb') y = g + 2 + (CLIMB_HEIGHT - 2) * p.t;
  // To the work: from the aircraft's height to the way's, never under it (after the climb, from there).
  else y = Math.max(g + TURN_HEIGHT, me.y + (g + CLIMB_HEIGHT - me.y) * Math.min(1, p.t * 1.6));
  return y;
}

export class AssistTrail {
  readonly mesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly colour = new THREE.Color();
  private readonly white = new THREE.Color(0xffffff);
  /** The arches standing now (the line to fly now, not the paler next one): their middles, headings and lines. */
  arches: { x: number; y: number; z: number; heading: number; line: string }[] = [];

  /**
   * The arch the aircraft crossed between `from` and `to`: its line, and whether it went inside the opening
   * (not beside, over or under it); null when it crossed none (owner, 15/12: "garanta que precisa realmente passar dentro do retângulo para ele assumir").
   */
  through(from: THREE.Vector3, to: THREE.Vector3): { line: string; inside: boolean } | null {
    for (const arch of this.arches) {
      const ux = Math.sin(arch.heading);
      const uz = Math.cos(arch.heading);
      const a = (from.x - arch.x) * ux + (from.z - arch.z) * uz;
      const b = (to.x - arch.x) * ux + (to.z - arch.z) * uz;
      if (!(a < 0 && b >= 0)) continue;
      const k = a / (a - b);
      const x = from.x + (to.x - from.x) * k;
      const y = from.y + (to.y - from.y) * k;
      const z = from.z + (to.z - from.z) * k;
      const side = (x - arch.x) * uz - (z - arch.z) * ux;
      // Its plane crossed within a span or two of it: through, or beside / over / under it.
      if (Math.abs(side) > ARCH_W * 2 || Math.abs(y - arch.y) > ARCH_H * 2) continue;
      return { line: arch.line, inside: Math.abs(side) <= ARCH_W / 2 && Math.abs(y - arch.y) <= ARCH_H / 2 };
    }
    return null;
  }

  constructor() {
    const count = Math.ceil(REACH / STEP) + 8;
    this.mesh = new THREE.InstancedMesh(arch(), new THREE.MeshBasicMaterial({ fog: true }), count);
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
      this.arches = [];
      this.mesh.visible = false;
      return;
    }
    let count = 0;
    this.arches = [];
    const pulse = Math.floor(time * 3);
    // Past the turn, the next line is paler and smaller: the one to fly now reads first.
    let afterTurn = false;
    points.forEach((p) => {
      if (p.kind === 'turn') afterTurn = true;
      const later = afterTurn && p.kind !== 'turn';
      if (count >= this.mesh.instanceMatrix.count) return;
      if (!SHOWN.has(p.kind)) return;
      // Arches on every fourth mark of their stretch (fixed in the world, so they do not slide as the way is cut).
      const mark = Math.round((p.s ?? 0) / STEP);
      if (mark % ARCH_EVERY !== 0) return;
      // Centred where the aircraft passes: its middle 1.2 m over the boom (main.ts, s.height).
      const y = markHeight(p, me.y, ground, floor) + 1.2;
      const gate = mark / ARCH_EVERY;
      // Listed even when it is not drawn (right on top of the aircraft): that is when it is flown through.
      if (!later) this.arches.push({ x: p.x, y, z: p.z, heading: p.heading, line: lineKey(p) });
      if (Math.hypot(p.x - me.x, p.z - me.z) < NEAR) return;
      this.dummy.position.set(p.x, y, p.z);
      this.dummy.rotation.set(0, p.heading, 0);
      this.dummy.scale.setScalar(later ? 0.6 : 1);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(count, this.dummy.matrix);
      this.colour.copy(COLOURS[p.kind][gate % 2]!);
      if (later) this.colour.lerp(this.white, 0.45);
      else if ((((gate - pulse) % 4) + 4) % 4 === 0) this.colour.lerp(this.white, 0.5);
      this.mesh.setColorAt(count, this.colour);
      count += 1;
    });
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = count > 0;
  }
}
