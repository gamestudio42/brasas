import type { BuildingPlace } from './buildings';

/**
 * The trees that stand on their own outside the woods (round the airport, the
 * farms' orchards, the town's yards and blocks): all of them the Prestes kit's
 * models now (owner, 16/12: the mix of the town's ball trees and the Prestes
 * trees looked wrong). Whoever builds a place plants its trees here; main.ts
 * draws the lot from the tree kit, merged into one mesh, once the kit is loaded.
 * Pure: no Three, no DOM.
 *
 * A collision box, where a tree has one, stays with whoever planted it.
 */

const planted: BuildingPlace[] = [];

/** Plants a kit tree (name from the tree kit, ground height found when drawn). */
export function plantKitTree(place: BuildingPlace): void {
  planted.push(place);
}

/** Every kit tree planted so far. */
export function kitTrees(): readonly BuildingPlace[] {
  return planted;
}

/** The kit's height of each species used here, m: a tree of height h is scale h / this. */
export const KIT_TREE_HEIGHT: Readonly<Record<string, number>> = {
  'tree-broad': 6,
  aroeira: 5,
  ipe: 6,
  manaca: 4,
  'manaca-flowering': 4,
};

/**
 * A shade tree of about `height` metres, its species picked by `seed` among
 * the round ones that suit a yard or a fence (mango-like, aroeira, ipê).
 */
export function shadeTree(x: number, z: number, height: number, seed: number, species?: string): BuildingPlace {
  const names = ['tree-broad', 'tree-broad', 'aroeira', 'ipe'];
  const name = species ?? names[Math.abs(Math.floor(seed)) % names.length]!;
  const rotation = ((Math.sin(seed * 12.9898 + x * 0.17 + z * 0.31) * 43758.5453) % 1) * Math.PI * 2;
  return { name, x, z, rotation, scale: height / (KIT_TREE_HEIGHT[name] ?? 6) };
}
