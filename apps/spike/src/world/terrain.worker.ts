import { buildTileData, type TerrainData } from './terrain-data';

/** The terrain worker: a tile off the baked grid (past the world's edge), from the noise. */
export interface TerrainRequest {
  readonly id: number;
  readonly tx: number;
  readonly ty: number;
}

export interface TerrainResponse {
  readonly id: number;
  readonly tx: number;
  readonly ty: number;
  readonly ms: number;
  readonly data: TerrainData;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<TerrainRequest>) => void) | null;
  postMessage: (message: TerrainResponse, transfer: Transferable[]) => void;
};

scope.onmessage = (event) => {
  const request = event.data;
  const started = performance.now();
  const data = buildTileData(request.tx, request.ty);
  const transfer: Transferable[] = [
    data.positions.buffer,
    data.normals.buffer,
    data.colors.buffer,
    data.maps.buffer,
    data.index.buffer,
  ];
  scope.postMessage(
    { id: request.id, tx: request.tx, ty: request.ty, ms: performance.now() - started, data },
    transfer,
  );
};
