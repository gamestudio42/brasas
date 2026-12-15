import { GRID_SIDE, SHADE_SIDE, type OuterBake, type WorldGrid } from './terrain-data';
import { VEG_BAKE_SIDE, type KindRaster } from './spots';
import type { BakeRequest, BakeResponse } from './bake.worker';
import { L } from '../game/lang.ts';

/**
 * The world, generated once and kept on the player's machine.
 *
 * The first opening runs the noise in workers behind a loading bar: the height
 * every 4 m, the ground's brightness every 8 m, where every plant stands and
 * the coarse land out to the fog. The result goes to IndexedDB under a key
 * made of the generator's version and the settings, so the next opening reads
 * it back instead. In flight nothing is generated: tiles are copies and
 * decodes of these arrays.
 *
 * Change BAKE_VERSION whenever the generator changes (height, spots, fields):
 * an old cache would otherwise show the old world.
 */
export const BAKE_VERSION = 'mvp-13';

export interface BakedWorld {
  readonly grid: WorldGrid;
  /** Every vegetation tile's records, end to end. */
  readonly vegetation: Uint16Array;
  /** Where each tile's records start, in records (VEG_BAKE_SIDE² + 1 entries). */
  readonly vegetationOffsets: Uint32Array;
  readonly outer: OuterBake;
}

export interface LoadReport {
  readonly fromCache: boolean;
  readonly ms: number;
  readonly bytes: number;
}

type Progress = (done: number, label: string) => void;
/** A request before its id: the union kept apart, one shape per kind. */
type BakeJob = BakeRequest extends infer R ? (R extends BakeRequest ? Omit<R, 'id'> : never) : never;

const DB_NAME = 'brasas';
const STORE = 'world';

function openStore(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function readCache(db: IDBDatabase, key: string): Promise<BakedWorld | null> {
  return new Promise((resolve) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => resolve((request.result as BakedWorld | undefined) ?? null);
    request.onerror = () => resolve(null);
  });
}

function writeCache(db: IDBDatabase, key: string, world: BakedWorld): Promise<void> {
  return new Promise((resolve) => {
    const transaction = db.transaction(STORE, 'readwrite');
    const store = transaction.objectStore(STORE);
    // One world at a time: an older bake is dead weight on the player's disk.
    store.clear();
    store.put(world, key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => resolve();
    transaction.onabort = () => resolve();
  });
}

export function sizeOf(world: BakedWorld): number {
  return (
    world.grid.heights.byteLength +
    world.grid.shade.byteLength +
    world.vegetation.byteLength +
    world.vegetationOffsets.byteLength +
    world.outer.positions.byteLength +
    world.outer.colors.byteLength
  );
}

/** A pool of bake workers: hand out requests, get their answers back in any order. */
class Bakers {
  private readonly workers: Worker[] = [];
  private readonly waiting = new Map<number, (response: BakeResponse) => void>();
  private nextId = 1;

  constructor(count: number) {
    for (let index = 0; index < count; index += 1) {
      const worker = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<BakeResponse>) => {
        const done = this.waiting.get(event.data.id);
        this.waiting.delete(event.data.id);
        done?.(event.data);
      };
      this.workers.push(worker);
    }
  }

  get count(): number {
    return this.workers.length;
  }

  ask(worker: number, request: BakeJob, transfer: Transferable[] = []): Promise<BakeResponse> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.workers[worker % this.workers.length]!.postMessage({ ...request, id }, transfer);
    });
  }

  close(): void {
    for (const worker of this.workers) worker.terminate();
  }
}

/** Runs `count` jobs over the workers, a few in flight each, reporting progress. */
async function spread<T>(
  bakers: Bakers,
  count: number,
  job: (index: number, worker: number) => Promise<T>,
  progress: (done: number) => void,
): Promise<T[]> {
  const results: T[] = new Array(count);
  let next = 0;
  let done = 0;
  const lane = async (worker: number): Promise<void> => {
    while (next < count) {
      const index = next++;
      results[index] = await job(index, worker);
      done += 1;
      progress(done / count);
    }
  };
  await Promise.all(Array.from({ length: bakers.count }, (_, worker) => lane(worker)));
  return results;
}

async function bake(raster: KindRaster, density: number, progress: Progress): Promise<BakedWorld> {
  const bakers = new Bakers(Math.max(2, Math.min(6, (navigator.hardwareConcurrency ?? 4) - 1)));
  try {
    // 1. Heights, in bands of rows: about half the work.
    const band = 64;
    const heightBands = Math.ceil(GRID_SIDE / band);
    const heightRows = await spread(
      bakers,
      heightBands,
      (index, worker) =>
        bakers.ask(worker, { type: 'heights', first: index * band, last: Math.min(GRID_SIDE, (index + 1) * band) }),
      (share) => progress(share * 0.5, L('relevo', 'terrain')),
    );
    const heights = new Float32Array(GRID_SIDE * GRID_SIDE);
    heightRows.forEach((response, index) => heights.set(response.rows as Float32Array, index * band * GRID_SIDE));

    // 2. The ground's brightness.
    const shadeBands = Math.ceil(SHADE_SIDE / band);
    const shadeRows = await spread(
      bakers,
      shadeBands,
      (index, worker) =>
        bakers.ask(worker, { type: 'shade', first: index * band, last: Math.min(SHADE_SIDE, (index + 1) * band) }),
      (share) => progress(0.5 + share * 0.1, L('chão', 'ground')),
    );
    const shade = new Uint8Array(SHADE_SIDE * SHADE_SIDE);
    shadeRows.forEach((response, index) => shade.set(response.rows as Uint8Array, index * band * SHADE_SIDE));

    // 3. Every worker gets the heights and the field map; then the plants, a row of tiles at a time,
    // while one worker also lays the coarse land.
    await Promise.all(
      Array.from({ length: bakers.count }, (_, worker) =>
        bakers.ask(worker, { type: 'setup', heights, raster, density }),
      ),
    );
    const outerJob = bakers.ask(0, { type: 'outer' });
    const rows = await spread(
      bakers,
      VEG_BAKE_SIDE,
      (tz, worker) =>
        bakers.ask(worker, {
          type: 'vegetation',
          tiles: Array.from({ length: VEG_BAKE_SIDE }, (_, tx) => [tx, tz] as const),
        }),
      (share) => progress(0.6 + share * 0.35, L('plantas', 'plants')),
    );
    const tiles = rows.flatMap((response) => response.tiles ?? []);
    const offsets = new Uint32Array(tiles.length + 1);
    let total = 0;
    tiles.forEach((tile, index) => {
      offsets[index] = total;
      total += tile.length / 3;
    });
    offsets[tiles.length] = total;
    const vegetation = new Uint16Array(total * 3);
    tiles.forEach((tile, index) => vegetation.set(tile, offsets[index]! * 3));

    progress(0.96, L('horizonte', 'horizon'));
    const outer = (await outerJob).outer!;
    return { grid: { heights, shade }, vegetation, vegetationOffsets: offsets, outer };
  } finally {
    bakers.close();
  }
}

/**
 * The world for these settings: from the cache when it is there, baked (and
 * cached) when it is not. `fresh` skips the cache.
 */
export async function loadWorld(
  raster: KindRaster,
  density: number,
  progress: Progress,
  fresh = false,
): Promise<{ world: BakedWorld; report: LoadReport }> {
  const started = performance.now();
  const key = `${BAKE_VERSION}|density=${density}`;
  const db = await openStore();
  if (db && !fresh) {
    progress(0.1, L('lendo o mundo salvo', 'reading the saved world'));
    const cached = await readCache(db, key);
    if (cached) {
      progress(1, L('pronto', 'ready'));
      return { world: cached, report: { fromCache: true, ms: performance.now() - started, bytes: sizeOf(cached) } };
    }
  }
  const world = await bake(raster, density, progress);
  if (db) {
    progress(0.98, L('salvando', 'saving'));
    await writeCache(db, key, world);
  }
  progress(1, L('pronto', 'ready'));
  return { world, report: { fromCache: false, ms: performance.now() - started, bytes: sizeOf(world) } };
}
