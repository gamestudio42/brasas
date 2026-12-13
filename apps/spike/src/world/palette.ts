/**
 * The spike's palette: natural, contemporary Brazilian farmland, solid and
 * low-saturation. Provisional — the BRasas brand palette replaces it.
 * Clean low poly: no pixel post, no sepia (the GDD's 9.1 and 9.2).
 */
export const PALETTE = {
  sky: 0x9ec3d8,
  /** The horizon: the sky dome's lowest colour and the fog's, so the land fades into the sky. */
  fog: 0xd3dcd8,
  skyZenith: 0x4a84c2,
  sunGlow: 0xffe2b0,
  sun: 0xffe7c2,
  hemiSky: 0xb9d3ea,
  hemiGround: 0x5a5236,

  ground: 0x7d9355,
  groundAlt: 0x8c9c5e,
  forest: 0x4e6639,

  corn: 0x94a844,
  cornLight: 0xacbc58,
  cornDry: 0xbdb26b,
  cane: 0x6f8f39,
  caneLight: 0x88a648,
  capim: 0xa2a05a,
  capimLight: 0xb6b16c,
  scrub: 0x6d7c40,
  pasture: 0x869f5b,
  mataFloor: 0x4f653b,
  soil: 0x9d7c54,
  strip: 0x9b8867,
  rock: 0x8d8b7f,
  soy: 0x7f9b3e,
  soyLight: 0x97b04c,
  soyDark: 0x6a8634,
  rice: 0x6f9c5c,
  riceLight: 0x86b26a,
  /** Paddy water, between the rice. */
  paddy: 0x5f8c84,
  taipa: 0x8e7350,
  road: 0xa45a3a,
  carreador: 0xa8805a,
  vereda: 0x7fa356,
  town: 0x8f9363,
  praca: 0x7d9a55,
  mound: 0x9a6a44,
  moundDark: 0x7f5636,

  trunk: 0x5b452f,
  leaf: 0x516d36,
  leafDark: 0x3f5729,
  leafLight: 0x6a8a41,
  leafDry: 0x8a8a4a,
} as const;

/** The colour of a field patch on the ground, before noise and shading. */
export function groundColor(kind: string): number {
  switch (kind) {
    case 'corn':
      return PALETTE.corn;
    case 'cane':
      return PALETTE.cane;
    case 'pasture':
      return PALETTE.pasture;
    case 'mata':
      return PALETTE.mataFloor;
    case 'scrub':
      return PALETTE.scrub;
    case 'soil':
      return PALETTE.soil;
    case 'strip':
      return PALETTE.strip;
    default:
      return PALETTE.ground;
  }
}

/**
 * The light, as numbers to tune together: a weak sky fill against a strong
 * warm sun gives the ground a lit and a shaded side; the exposure brings the
 * total back after the filmic tone mapping; the fog hides where the detail ends.
 */
export const LIGHT = {
  exposure: 0.85,
  hemisphere: 0.6,
  sun: 2.8,
  /** FogExp2: about 54 % at 2.6 km, where the vegetation and the fine terrain end. */
  fogDensity: 0.00034,
} as const;
