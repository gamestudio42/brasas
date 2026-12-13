/** Field and plant kinds, shared by the generator, the worker and the renderer. */

export const PLANT_KINDS = ['corn', 'cane', 'capim', 'scrub', 'tree', 'soy', 'rice', 'mound'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];

export const FIELD_KINDS = ['corn', 'cane', 'pasture', 'mata', 'scrub', 'soil', 'strip'] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];

/** The plant cover a field patch draws, if any. */
export const PATCH_COVER: Readonly<Record<FieldKind, PlantKind | null>> = {
  corn: 'corn',
  cane: 'cane',
  pasture: 'capim',
  mata: null,
  scrub: 'scrub',
  soil: null,
  strip: null,
};

/** How thick the patch's cover is (pasture is grazed, so its grass is thin). */
export const PATCH_SCALE: Readonly<Record<FieldKind, number>> = {
  corn: 1,
  cane: 1,
  pasture: 0.35,
  mata: 1,
  scrub: 1,
  soil: 1,
  strip: 1,
};

/** How many trees a patch grows, against the land's own tree density. */
export const PATCH_TREE_SCALE: Readonly<Record<FieldKind, number>> = {
  corn: 0,
  cane: 0,
  pasture: 0.06,
  mata: 1,
  scrub: 0.18,
  soil: 0,
  strip: 0,
};

/** The land outside every patch: thin capim, a few trees. */
export const OUTSIDE_COVER: PlantKind = 'capim';
export const OUTSIDE_SCALE = 0.28;
export const OUTSIDE_TREE_SCALE = 0.08;
