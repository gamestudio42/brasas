import * as THREE from 'three';
import { CoverageTally } from '@brasas/kernel';
import { SENSITIVE } from './field-map';
import { DOSE_DOUBLE, DOSE_TREATED, GRID_HALF, GRID_SIZE, IDEAL_SWATH, swathCells, type Swath } from '../game/drift';

/**
 * Where the product landed: one raster over the world, the same idea as the
 * painted field map. The aircraft lays a swath along its path and the raster
 * remembers it, so the coverage is a fact of the world and not a HUD number:
 * the ground shows it, and a mission can score it.
 *
 * 4 m per cell over the 8 km, the resolution the field map already uses. The
 * score is kept per talhão (the field map's talhão raster): a contract asks
 * for its own fields' coverage and overlap.
 */

export const SPRAY_SIZE = GRID_SIZE;
export const SPRAY_HALF = GRID_HALF;

export class SprayField {
  private readonly data = new Uint8Array(SPRAY_SIZE * SPRAY_SIZE);
  private readonly texture: THREE.DataTexture;
  private dirty = false;
  /** The cells changed since the last upload: only they go to the GPU. */
  private dirtyRect = { x0: SPRAY_SIZE, z0: SPRAY_SIZE, x1: -1, z1: -1 };
  /** Cells touched since the load: the coverage, in 16 m² each. */
  private touched = 0;
  /** The treated and double cells of every talhão. */
  readonly tally: CoverageTally;
  /** The talhões the current contract scores (ids in the talhão raster). */
  contract: readonly number[] = [];
  /** Cells of a sensitive area (the river, its mata, the protected strips) that received product. */
  sensitiveCells = 0;
  /** Cells first treated inside the contract's talhões, and outside them: the drift off target. */
  insideCells = 0;
  outsideCells = 0;

  /** `talhoes` is the field map's talhão raster, `count` the number of contract fields + 1. */
  constructor(private readonly talhoes: Uint8Array, count: number) {
    this.tally = new CoverageTally(talhoes, count);
    this.texture = new THREE.DataTexture(this.data, SPRAY_SIZE, SPRAY_SIZE, THREE.RedFormat, THREE.UnsignedByteType);
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.needsUpdate = true;
  }

  /** The dose raster, 1/128ths of a full dose per 4 m cell (the cockpit's sketch reads it). */
  get doses(): Uint8Array {
    return this.data;
  }

  /** The share of the product that landed outside the contract's talhões, 0..1. */
  get driftOff(): number {
    const total = this.insideCells + this.outsideCells;
    return total > 0 ? this.outsideCells / total : 0;
  }

  get map(): THREE.Texture {
    return this.texture;
  }

  /** The area covered, in hectares (a cell is 4 m × 4 m). */
  get hectares(): number {
    return (this.touched * 16) / 10_000;
  }

  /** The contract's talhões, in hectares: what it pays on. */
  get contractHectares(): number {
    return this.tally.hectares(this.contract, 16);
  }

  /** How much of the contract's talhões has been treated, 0..1. */
  get coverage(): number {
    return this.tally.coverage(this.contract);
  }

  /** The share of what was treated in the contract's talhões that was treated twice, 0..1. */
  get overlap(): number {
    return this.tally.overlap(this.contract);
  }

  /**
   * Lays the dose of a swath from one landing point to the next. Every cell
   * whose foot falls on this stretch of the line gets the dose for its
   * distance across (doseAcross: full in the middle, fading at the edges),
   * once, whatever the frame rate; neighbouring passes add up. A cell counts
   * as treated from DOSE_TREATED and as a double dose from DOSE_DOUBLE.
   *
   * The raster holds the dose in 1/128ths: 128 is one full dose, 255 two.
   * `swath` is the pass's for the boom's height (drift.ts, swathAt): low, a
   * narrow overdose; high, wide and thin.
   */
  paint(x0: number, z0: number, x1: number, z1: number, swath: Swath = IDEAL_SWATH): void {
    const treated = Math.round(DOSE_TREATED * 128);
    const double = Math.round(DOSE_DOUBLE * 128);
    let any = false;
    const area = swathCells(x0, z0, x1, z1, (index, dose) => {
      const before = this.data[index] ?? 0;
      const after = Math.min(255, before + Math.round(dose * 128));
      if (after === before) return;
      this.data[index] = after;
      any = true;
      const talhao = this.talhoes[index]!;
      if (before < treated && after >= treated) {
        this.touched += 1;
        if (this.contract.includes(talhao)) this.insideCells += 1;
        else this.outsideCells += 1;
        // The river, its mata and the protected strips: product there is a fault.
        if (talhao === SENSITIVE) this.sensitiveCells += 1;
        else this.tally.addTreated(talhao);
      }
      if (talhao !== SENSITIVE && before < double && after >= double) this.tally.addDouble(talhao);
    }, swath);
    if (!area) return;
    const { ix0, iz0, ix1, iz1 } = area;
    if (!any) return;
    const rect = this.dirtyRect;
    rect.x0 = Math.min(rect.x0, ix0);
    rect.z0 = Math.min(rect.z0, iz0);
    rect.x1 = Math.max(rect.x1, ix1);
    rect.z1 = Math.max(rect.z1, iz1);
    this.dirty = true;
  }

  /** Product that blew away instead of landing as a dose (drift.ts, Swath.kept): `area` m² of swath, lost to drift. */
  lose(area: number): void {
    this.outsideCells += area / 16;
  }

  /**
   * A saved game put back: the raster starts empty and takes the saved cells
   * (`paste` calls back each index and its dose); the treated and double
   * counts are worked out again from them, the drift's from `counts`.
   */
  restore(paste: (visit: (index: number, value: number) => void) => void, counts: { inside: number; outside: number; sensitive: number }): void {
    this.reset();
    const treated = Math.round(DOSE_TREATED * 128);
    const double = Math.round(DOSE_DOUBLE * 128);
    paste((index, value) => {
      if (index < 0 || index >= this.data.length) return;
      this.data[index] = value;
      if (value < treated) return;
      this.touched += 1;
      const talhao = this.talhoes[index]!;
      if (talhao === SENSITIVE) return;
      this.tally.addTreated(talhao);
      if (value >= double) this.tally.addDouble(talhao);
    });
    this.insideCells = counts.inside;
    this.outsideCells = counts.outside;
    this.sensitiveCells = counts.sensitive;
  }

  /** A new pass: the ground forgets what was treated. */
  reset(): void {
    this.data.fill(0);
    this.touched = 0;
    this.tally.reset();
    this.sensitiveCells = 0;
    this.insideCells = 0;
    this.outsideCells = 0;
    this.dirty = true;
    this.dirtyRect = { x0: 0, z0: 0, x1: SPRAY_SIZE - 1, z1: SPRAY_SIZE - 1 };
  }

  /**
   * Sends what changed to the GPU, once per frame at most. The raster is 4 MB:
   * sending it whole every frame of a pass cost the frame several
   * milliseconds, so only the rectangle the swath touched goes, a few
   * kilobytes. The first upload (and a reset) still sends it all.
   */
  upload(renderer: THREE.WebGLRenderer): void {
    if (!this.dirty) return;
    this.dirty = false;
    const rect = this.dirtyRect;
    this.dirtyRect = { x0: SPRAY_SIZE, z0: SPRAY_SIZE, x1: -1, z1: -1 };
    if (rect.x1 < rect.x0) return;
    const properties = renderer.properties.get(this.texture) as { __webglTexture?: WebGLTexture };
    const whole = rect.x0 === 0 && rect.z0 === 0 && rect.x1 === SPRAY_SIZE - 1 && rect.z1 === SPRAY_SIZE - 1;
    if (!properties.__webglTexture || whole) {
      this.texture.needsUpdate = true;
      return;
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const state = renderer.state as unknown as {
      bindTexture: (type: number, texture: WebGLTexture) => void;
      pixelStorei: (name: number, value: number) => void;
    };
    state.bindTexture(gl.TEXTURE_2D, properties.__webglTexture);
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    state.pixelStorei(gl.UNPACK_ROW_LENGTH, SPRAY_SIZE);
    state.pixelStorei(gl.UNPACK_SKIP_PIXELS, rect.x0);
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, rect.z0);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      rect.x0,
      rect.z0,
      rect.x1 - rect.x0 + 1,
      rect.z1 - rect.z0 + 1,
      gl.RED,
      gl.UNSIGNED_BYTE,
      this.data,
    );
    state.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    state.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }
}
