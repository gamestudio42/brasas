import * as THREE from 'three';
import { cloudShadow } from './clouds';
import { unitSpeckGeometry, treeGeometry, treeImpostorGeometry } from './plants';
import { ALL_SPECIES, TREE_CODE, VEG_BAKE_SIDE, VEG_BAKE_TILE, decodeVegetationTile, type DecodedTile, type InstanceList } from './spots';
import { WORLD_HALF } from './height';
import type { TreeKit } from './tree-kit';
import type { BakedWorld } from './world-store';

/**
 * The vegetation around the aircraft, read from the baked world.
 *
 * Nothing is generated in flight. A 256 m tile coming into reach is decoded
 * from its records (a hash per plant, no noise) within a small budget per
 * frame, nearest first, and the ring is decoded well before it is seen, so a
 * dive or a turn never waits for a tile.
 *
 * What is drawn is decided by horizontal distance alone, in the vertex shader:
 * each plant has a fixed rank from its position, and the farther it stands the
 * fewer ranks are drawn, so the land thins out smoothly instead of in bands.
 * A plant past its limit dissolves over a few dozen metres, a screen-door of
 * pixels (an ordered dither), at its full size: it never pops, and it never
 * grows out of the ground either (owner, 13/12: the trees seemed to sprout as
 * the aircraft came; they used to scale up from nothing). Altitude does not enter into it.
 *
 * Crops are one instanced mesh per tile, taken from a pool and refilled in
 * place. Trees are one instanced mesh per species for the whole ring (the full
 * model near, the Prestes stand-in farther), refilled when the ring changes:
 * a couple of dozen draw calls in all. Past the trees there is no vegetation:
 * the horizon is relief and colour.
 */

/** Crops: all of them to CROP_FULL, thinning to none at CROP_FAR (metres). */
export const CROP_FULL = 110;
export const CROP_FAR = 260;
/**
 * Trees: all to TREE_FULL, thinning to none at TREE_FAR. Tiles inside
 * TREE_MODEL (× the reach of MÉDIA and ALTA) draw the full Prestes model
 * (400 to 740 triangles); past it the 20-triangle stand-in. The owner (16/12)
 * did not want the wood to spend long as a heap of diamonds before it turned
 * into trees: the model now goes to 450 m (585 m on ALTA), and the stand-in is
 * left to the last stretch, where a tree is a few game pixels and dissolving.
 * Measured on the owner's PC, every tree to 600 m as the full model (3.4 M
 * triangles on screen) cost the same frame as the stand-ins (~0.85 ms). BAIXA,
 * for a weak notebook, keeps the old TREE_MODEL_LOW.
 */
export const TREE_FULL = 200;
export const TREE_FAR = 600;
export const TREE_MODEL = 450;
export const TREE_MODEL_LOW = 150;
/** Tiles are decoded this far past where they are drawn, so they are ready before they are seen. */
const READY_MARGIN = 220;

export interface VegetationStats {
  tiles: number;
  instances: number;
  triangles: number;
  queued: number;
  inFlight: number;
  buildMs: number;
  builds: number;
  /** The last refill of the tree stands, ms. */
  refillMs: number;
  byBand: [number, number, number];
}

interface TileEntry {
  readonly key: number;
  readonly cx: number;
  readonly cz: number;
  readonly decoded: DecodedTile;
  crop: THREE.InstancedMesh | null;
  near: boolean;
}

/** Shared uniforms: the thinning, and the density the [ and ] keys turn. */
function thinning(material: THREE.Material, full: { value: number }, far: { value: number }, fade: number, density: { value: number }, name: string): void {
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    shader.uniforms.uVegFull = full;
    shader.uniforms.uVegFar = far;
    shader.uniforms.uVegFade = { value: fade };
    shader.uniforms.uVegDensity = density;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uVegFull;
uniform float uVegFar;
uniform float uVegFade;
uniform float uVegDensity;
varying float vVegShow;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
{
  vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  // A fixed rank per plant, from where it stands.
  vec3 p3 = fract(vec3(origin.xzx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  float rank = fract((p3.x + p3.y) * p3.z);
  float limit = uVegFar - (uVegFar - uVegFull) * sqrt(rank);
  float show = smoothstep(limit, limit - uVegFade, distance(origin.xz, cameraPosition.xz));
  show *= step(rank, uVegDensity);
  vVegShow = show;
  // Gone altogether: folded to a point, so the fragments are not even drawn.
  transformed *= step(0.001, show);
}
#else
vVegShow = 1.0;
#endif`,
      );
    // The dissolve: a 4 x 4 ordered dither on the screen's pixels, the plant's share of them shown.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vVegShow;
float vegBayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float a = mod(q.x, 2.0) * 2.0 + mod(q.y + q.x, 2.0);
  vec2 h = floor(q / 2.0);
  float b = mod(h.x, 2.0) * 2.0 + mod(h.y + h.x, 2.0);
  return (a * 4.0 + b + 0.5) / 16.0;
}`,
      )
      .replace(
        'void main() {',
        `void main() {
  if (vVegShow < 0.999 && vVegShow <= vegBayer(gl_FragCoord.xy)) discard;`,
      );
  };
  material.customProgramCacheKey = () => name;
}

/** An instanced mesh whose buffers only grow: refilled in place, never reallocated per frame. */
class Stand {
  mesh: THREE.InstancedMesh;
  constructor(
    private readonly geometry: THREE.BufferGeometry,
    private readonly material: THREE.Material,
    capacity: number,
  ) {
    this.mesh = Stand.make(geometry, material, capacity);
  }

  static make(geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; // the shader thins by distance; the tile sphere culls crops
    mesh.matrixAutoUpdate = false;
    mesh.count = 0;
    return mesh;
  }

  /** Copies these lists in, growing (once, by doubling) if they do not fit. */
  fill(lists: readonly InstanceList[], group: THREE.Group): void {
    const total = lists.reduce((sum, list) => sum + list.count, 0);
    const capacity = this.mesh.instanceMatrix.count;
    if (total > capacity) {
      this.mesh.removeFromParent();
      this.mesh.dispose();
      this.mesh = Stand.make(this.geometry, this.material, Math.max(total, capacity * 2));
      group.add(this.mesh);
    }
    const matrices = this.mesh.instanceMatrix.array as Float32Array;
    const colors = this.mesh.instanceColor!.array as Float32Array;
    let at = 0;
    for (const list of lists) {
      matrices.set(list.matrices, at * 16);
      colors.set(list.colors, at * 3);
      at += list.count;
    }
    this.mesh.count = total;
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceMatrix.addUpdateRange(0, total * 16);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.clearUpdateRanges();
    this.mesh.instanceColor!.addUpdateRange(0, total * 3);
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

export class VegetationStreamer {
  readonly group = new THREE.Group();
  readonly stats: VegetationStats = {
    tiles: 0,
    instances: 0,
    triangles: 0,
    queued: 0,
    inFlight: 0,
    buildMs: 0,
    builds: 0,
    refillMs: 0,
    byBand: [0, 0, 0],
  };

  private readonly density = { value: 1 };
  /** The settings' reach: every range below times this (game/settings.ts). */
  private reachScale = 1;
  private readonly ranges = { cropFull: { value: CROP_FULL }, cropFar: { value: CROP_FAR }, treeFull: { value: TREE_FULL }, treeFar: { value: TREE_FAR } };
  private readonly cropMaterial = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
  private readonly treeMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly speck = unitSpeckGeometry();
  private readonly tiles = new Map<number, TileEntry>();
  private readonly cropPool: THREE.InstancedMesh[] = [];
  private readonly treeStands = new Map<string, Stand>();
  private readonly sphere = new THREE.Sphere();
  private readonly wanted: { tx: number; tz: number; distance: number }[] = [];
  private treesDirty = true;

  constructor(
    private readonly world: BakedWorld,
    private readonly trees: TreeKit | null = null,
    density = 1,
  ) {
    thinning(this.cropMaterial, this.ranges.cropFull, this.ranges.cropFar, 30, this.density, 'brasas-veg-crop');
    thinning(this.treeMaterial, this.ranges.treeFull, this.ranges.treeFar, 90, this.density, 'brasas-veg-tree');
    this.setDensity(density);

    // Everything the flight will need is made now, at load: a crop mesh big
    // enough for the fullest tile, enough of them for the ring, and every
    // species' two stands (building a stand-in is not free). In flight the
    // meshes are only refilled.
    const offsets = world.vegetationOffsets;
    let fullest = 0;
    for (let tile = 0; tile + 1 < offsets.length; tile += 1) {
      let crops = 0;
      for (let at = offsets[tile]!; at < offsets[tile + 1]!; at += 1) if (world.vegetation[at * 3 + 2]! < TREE_CODE) crops += 1;
      fullest = Math.max(fullest, crops);
    }
    this.cropCapacity = Math.max(256, fullest);
    for (let index = 0; index < 12; index += 1) this.cropPool.push(Stand.make(this.speck, this.cropMaterial, this.cropCapacity));
    ALL_SPECIES.forEach((species, index) => {
      for (const near of [true, false]) this.stand(`${near ? 'n' : 'f'}:${TREE_CODE + index}`);
    });
  }

  private readonly cropCapacity: number;

  private stand(name: string): Stand {
    let stand = this.treeStands.get(name);
    if (!stand) {
      const code = Number(name.slice(2));
      const species = ALL_SPECIES[code - TREE_CODE] ?? 'tree-broad';
      const geometry =
        name[0] === 'n'
          ? (this.trees?.geometry(species) ?? treeGeometry())
          : (this.trees?.impostor(species) ?? treeImpostorGeometry());
      stand = new Stand(geometry, this.treeMaterial, name[0] === 'n' ? 1024 : 2048);
      stand.mesh.name = `tree:${name}`;
      this.group.add(stand.mesh);
      this.treeStands.set(name, stand);
    }
    return stand;
  }

  /** 1 draws every baked plant; less thins them all evenly. */
  /** How far the vegetation goes, × the base ranges (the quality setting). */
  setReach(scale: number): void {
    this.reachScale = scale;
    this.ranges.cropFull.value = CROP_FULL * scale;
    this.ranges.cropFar.value = CROP_FAR * scale;
    this.ranges.treeFull.value = TREE_FULL * scale;
    this.ranges.treeFar.value = TREE_FAR * scale;
    this.treesDirty = true;
  }

  setDensity(value: number): void {
    this.density.value = Math.max(0, Math.min(1, value));
  }

  update(camera: THREE.Camera, frustum: THREE.Frustum, budgetMs = 2): void {
    const started = performance.now();
    this.stats.buildMs = 0;
    this.stats.refillMs = 0;
    const cx = camera.position.x;
    const cz = camera.position.z;
    const reach = TREE_FAR * this.reachScale + READY_MARGIN;

    // 1. What the ring needs: every tile whose nearest point is within reach, nearest first.
    const first = (value: number): number => Math.floor((value + WORLD_HALF) / VEG_BAKE_TILE);
    const minX = Math.max(0, first(cx - reach));
    const maxX = Math.min(VEG_BAKE_SIDE - 1, first(cx + reach));
    const minZ = Math.max(0, first(cz - reach));
    const maxZ = Math.min(VEG_BAKE_SIDE - 1, first(cz + reach));
    this.wanted.length = 0;
    for (let tz = minZ; tz <= maxZ; tz += 1) {
      for (let tx = minX; tx <= maxX; tx += 1) {
        const distance = nearest(tx, tz, cx, cz);
        if (distance > reach || this.tiles.has(tz * VEG_BAKE_SIDE + tx)) continue;
        this.wanted.push({ tx, tz, distance });
      }
    }
    this.wanted.sort((a, b) => a.distance - b.distance);

    // 2. Decode within the budget; with nothing standing yet (the first frame), decode it all.
    let decoded = 0;
    const empty = this.tiles.size === 0;
    for (const { tx, tz } of this.wanted) {
      if (!empty && decoded > 0 && performance.now() - started > budgetMs) break;
      const before = performance.now();
      this.decode(tx, tz);
      this.stats.buildMs += performance.now() - before;
      decoded += 1;
    }

    // 3. Each tile: its crops in or out, its trees near or far, out of reach dropped.
    for (const [key, entry] of this.tiles) {
      const distance = Math.hypot(Math.max(0, Math.abs(entry.cx - cx) - VEG_BAKE_TILE / 2), Math.max(0, Math.abs(entry.cz - cz) - VEG_BAKE_TILE / 2));
      if (distance > reach + VEG_BAKE_TILE) {
        this.releaseCrop(entry);
        this.tiles.delete(key);
        this.treesDirty = true;
        continue;
      }
      const wantsCrop = distance < CROP_FAR * this.reachScale + 40 && entry.decoded.crops.count > 0;
      if (wantsCrop && !entry.crop) this.takeCrop(entry);
      else if (!wantsCrop && entry.crop) this.releaseCrop(entry);
      if (entry.crop) {
        this.sphere.center.set(entry.cx, entry.crop.userData.cy as number, entry.cz);
        this.sphere.radius = VEG_BAKE_TILE * 0.71 + 20;
        entry.crop.visible = frustum.intersectsSphere(this.sphere);
      }
      const near = distance < (this.reachScale < 1 ? TREE_MODEL_LOW * this.reachScale : TREE_MODEL * this.reachScale);
      if (near !== entry.near) {
        entry.near = near;
        this.treesDirty = true;
      }
    }

    // 4. The trees, when the ring changed.
    if (this.treesDirty) {
      const before = performance.now();
      this.refillTrees();
      this.stats.refillMs = performance.now() - before;
    }

    this.stats.queued = Math.max(0, this.wanted.length - decoded);
    this.recount();
  }

  private decode(tx: number, tz: number): void {
    const key = tz * VEG_BAKE_SIDE + tx;
    const offsets = this.world.vegetationOffsets;
    const records = this.world.vegetation.subarray(offsets[key]! * 3, offsets[key + 1]! * 3);
    const decoded = decodeVegetationTile(tx, tz, records, this.world.grid.heights);
    const cx = -WORLD_HALF + tx * VEG_BAKE_TILE + VEG_BAKE_TILE / 2;
    const cz = -WORLD_HALF + tz * VEG_BAKE_TILE + VEG_BAKE_TILE / 2;
    this.tiles.set(key, { key, cx, cz, decoded, crop: null, near: false });
    this.treesDirty = true;
    this.stats.builds += 1;
  }

  private takeCrop(entry: TileEntry): void {
    const list = entry.decoded.crops;
    const mesh = this.cropPool.pop() ?? Stand.make(this.speck, this.cropMaterial, this.cropCapacity);
    (mesh.instanceMatrix.array as Float32Array).set(list.matrices);
    (mesh.instanceColor!.array as Float32Array).set(list.colors);
    mesh.count = list.count;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, list.count * 16);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.clearUpdateRanges();
    mesh.instanceColor!.addUpdateRange(0, list.count * 3);
    mesh.instanceColor!.needsUpdate = true;
    // The tile's ground height, for its culling sphere: the first plant's will do.
    mesh.userData.cy = list.count > 0 ? list.matrices[13]! : 0;
    this.group.add(mesh);
    entry.crop = mesh;
  }

  private releaseCrop(entry: TileEntry): void {
    if (!entry.crop) return;
    entry.crop.removeFromParent();
    entry.crop.count = 0;
    this.cropPool.push(entry.crop);
    entry.crop = null;
  }

  /** Every species' trees, near and far, in one mesh each: rebuilt in place when the ring changes. */
  private refillTrees(): void {
    this.treesDirty = false;
    const lists = new Map<string, InstanceList[]>();
    for (const entry of this.tiles.values()) {
      for (const [code, list] of entry.decoded.trees) {
        const name = `${entry.near ? 'n' : 'f'}:${code}`;
        let found = lists.get(name);
        if (!found) {
          found = [];
          lists.set(name, found);
        }
        found.push(list);
      }
    }
    for (const [name, stand] of this.treeStands) {
      if (!lists.has(name)) stand.fill([], this.group);
    }
    for (const [name, found] of lists) this.stand(name).fill(found, this.group);
  }

  private recount(): void {
    let crops = 0;
    let triangles = 0;
    for (const entry of this.tiles.values()) {
      if (!entry.crop) continue;
      crops += entry.crop.count;
      triangles += entry.crop.count * 6;
    }
    let near = 0;
    let far = 0;
    for (const [name, stand] of this.treeStands) {
      const count = stand.mesh.count;
      const geometry = stand.mesh.geometry;
      triangles += count * ((geometry.index?.count ?? geometry.getAttribute('position').count) / 3);
      if (name[0] === 'n') near += count;
      else far += count;
    }
    this.stats.tiles = this.tiles.size;
    this.stats.instances = crops + near + far;
    this.stats.triangles = triangles;
    this.stats.byBand = [crops + near, far, 0];
  }
}

/** Horizontal distance from a point to a tile's nearest edge (0 inside it). */
function nearest(tx: number, tz: number, x: number, z: number): number {
  const x0 = -WORLD_HALF + tx * VEG_BAKE_TILE;
  const z0 = -WORLD_HALF + tz * VEG_BAKE_TILE;
  const dx = Math.max(0, x0 - x, x - (x0 + VEG_BAKE_TILE));
  const dz = Math.max(0, z0 - z, z - (z0 + VEG_BAKE_TILE));
  return Math.hypot(dx, dz);
}
