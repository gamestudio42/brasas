import { bakeHeightRows, bakeOuter, bakeShadeRows } from './terrain-data';
import { bakeVegetationTile, type KindRaster } from './spots';

/**
 * A bake worker: the world's noise is run here, once, at load. The page splits
 * the work into slices and hands them out to as many of these as the machine
 * has cores; what comes back is plain arrays, kept in IndexedDB.
 */
export type BakeRequest =
  | { readonly type: 'heights'; readonly id: number; readonly first: number; readonly last: number }
  | { readonly type: 'shade'; readonly id: number; readonly first: number; readonly last: number }
  | { readonly type: 'setup'; readonly id: number; readonly heights: Float32Array; readonly raster: KindRaster; readonly density: number }
  | { readonly type: 'vegetation'; readonly id: number; readonly tiles: readonly (readonly [number, number])[] }
  | { readonly type: 'outer'; readonly id: number };

export interface BakeResponse {
  readonly id: number;
  readonly rows?: Float32Array | Uint8Array;
  readonly tiles?: readonly Uint16Array[];
  readonly outer?: { readonly positions: Float32Array; readonly colors: Float32Array };
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<BakeRequest>) => void) | null;
  postMessage: (message: BakeResponse, transfer: Transferable[]) => void;
};

let heights: Float32Array | null = null;
let raster: KindRaster | null = null;
let density = 1;

scope.onmessage = (event) => {
  const request = event.data;
  switch (request.type) {
    case 'heights': {
      const rows = bakeHeightRows(request.first, request.last);
      scope.postMessage({ id: request.id, rows }, [rows.buffer]);
      break;
    }
    case 'shade': {
      const rows = bakeShadeRows(request.first, request.last);
      scope.postMessage({ id: request.id, rows }, [rows.buffer]);
      break;
    }
    case 'setup': {
      heights = request.heights;
      raster = request.raster;
      density = request.density;
      scope.postMessage({ id: request.id }, []);
      break;
    }
    case 'vegetation': {
      const tiles = request.tiles.map(([tx, tz]) => bakeVegetationTile(tx, tz, heights!, raster!, density));
      scope.postMessage({ id: request.id, tiles }, tiles.map((tile) => tile.buffer));
      break;
    }
    case 'outer': {
      const outer = bakeOuter(heights);
      scope.postMessage({ id: request.id, outer }, [outer.positions.buffer, outer.colors.buffer]);
      break;
    }
  }
};
