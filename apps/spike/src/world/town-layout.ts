import type { BuildingPlace } from './buildings';
import { shadeTree } from './kit-trees';
import { CHURCH, COOPERATIVA, FIELDS, FIELD_TOWN, HANGAR, RADIO_MAST, ROADS, insidePoints, km, polylineDistance } from './map-mvp';

/**
 * Where Santa Brasa do Chapadão's pieces stand (models/cidade.glb, made by
 * tools/blender-cidade/cidade.py). Pure: no Three, no DOM.
 *
 * The layout follows the owner's village map (art-hud/vila-original.png) turned
 * half round, so that its hangar corner is the real hangar's, south-east of the
 * town: the map's top is south, its right is west. Its cross of roads is the main
 * road (z −1000) and the street at x 700. South of the main road, from the hangar
 * side: the scrapyard, the shed, the bar (and the venda beside it), each off the
 * streets (x 700 and x ~940 run north-south, z −1100 and −850 east-west). North of it:
 * the pilot's house by the street, the co-op with its water tank and silos to the
 * west, the church's square in the north-east corner. The houses fill the streets.
 *
 * A piece's front (door) is its +Z; `rotation` turns it (buildings.ts: the mesh's
 * rotation.y is −rotation), so `facing(dx, dz)` turns a front toward (dx, dz).
 */

/** The rotation that turns a piece's front toward the direction (dx, dz). */
export function facing(dx: number, dz: number): number {
  return -Math.atan2(dx, dz);
}

const NORTH = facing(0, 1);
const SOUTH = facing(0, -1);
const EAST = facing(-1, 0);

/** The landmarks: one each, by the map. */
export const TOWN_LANDMARKS: readonly BuildingPlace[] = [
  { name: 'hangar', x: HANGAR.x, z: HANGAR.z, rotation: EAST },
  { name: 'ferro-velho', x: 652, z: -1138, rotation: NORTH },
  { name: 'galpao', x: 752, z: -1140, rotation: NORTH },
  { name: 'bar', x: 1010, z: -1132, rotation: NORTH },
  { name: 'venda', x: 1066, z: -1128, rotation: NORTH },
  { name: 'cooperativa', x: 992, z: -972, rotation: SOUTH },
  { name: 'caixa-dagua', x: 1022, z: -978 },
  { name: 'silo', x: COOPERATIVA.x - 15, z: COOPERATIVA.z },
  { name: 'silo', x: COOPERATIVA.x, z: COOPERATIVA.z },
  { name: 'silo', x: COOPERATIVA.x + 15, z: COOPERATIVA.z },
  { name: 'galpao', x: COOPERATIVA.x + 42, z: COOPERATIVA.z + 4, rotation: EAST },
  { name: 'casa-piloto', x: 668, z: -906, rotation: NORTH },
  { name: 'caminhonete', x: 678, z: -893, rotation: facing(-1, 0.3) },
  { name: 'igreja', x: CHURCH.x, z: CHURCH.z - 6, rotation: NORTH },
  { name: 'coreto', x: CHURCH.x + 26, z: CHURCH.z + 30 },
  { name: 'escola', x: 1118, z: -952, rotation: SOUTH },
  // The pensão, on the square's west side: the big hipped house, larger.
  { name: 'casa-c', x: CHURCH.x + 62, z: CHURCH.z + 8, rotation: EAST, scale: 1.4 },
];

/** How far the houses keep from each landmark, metres. */
const CLEAR: Record<string, number> = {
  hangar: 0,
  'ferro-velho': 24,
  galpao: 18,
  bar: 14,
  venda: 11,
  cooperativa: 16,
  'caixa-dagua': 6,
  silo: 12,
  'casa-piloto': 13,
  caminhonete: 4,
  igreja: 22,
  coreto: 8,
  escola: 18,
  'casa-c': 10,
};

const HOUSES = ['casa-a', 'casa-b', 'casa-c', 'casa-d'] as const;

/** A small deterministic hash, 0..1. */
const hash = (a: number, b: number, salt: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7 + salt * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The square, kept free of houses (the praça's paved patch, map-mvp.ts). */
export const PRACA = { x0: km(-0.46, 0).x, x1: km(-0.56, 0).x, z0: km(0, -0.93).z, z1: km(0, -0.82).z };

/** Where the village is thickest: the crossing of the main road and the street at x 700. */
const CROSSING = { x: 700, z: -1000 };

/**
 * The houses: rows along both sides of the town's streets, a lot every 15 m,
 * the front toward the street. Thick by the crossing, thinning out to the town's
 * edge. Deterministic: the same every load.
 */
const YARDS = ['quintal-a', 'quintal-b', 'quintal-c', 'quintal-d'] as const;
/** A yard piece is 12 m wide and 22 m deep (cidade.py, YARD_W and YARD_D). */
const YARD_DEPTH = 22;
/** How far apart the lots go along a street: 10 to 12 m of front in the small towns of Minas. */
const LOT = 12;

/**
 * The lots along the streets, the way a small town of the interior of Minas or
 * Goiás has them: houses at the front (a small setback), close together in the
 * centre, and behind each one its yard (quintal), walled, with its trees, beds,
 * clothesline and hens, the backs of two yards meeting in the middle of the block.
 * What is left in a block's middle gets a big mango tree now and then; toward the
 * edge the lots thin out to empty ones. Reference: Claraval (MG).
 */
function lots(): { houses: BuildingPlace[]; yards: BuildingPlace[]; trees: BuildingPlace[]; palms: BuildingPlace[] } {
  const town = FIELDS.find((field) => field.kind === FIELD_TOWN)!;
  const streets = ROADS.filter((road) => road.half <= 3.6 || road.points.some((p) => insidePoints(town.points, p.x, p.z)));
  const kept = (x: number, z: number, pad = 7): boolean =>
    TOWN_LANDMARKS.some((place) => Math.hypot(x - place.x, z - place.z) < (CLEAR[place.name] ?? 10) + pad) ||
    Math.hypot(x - RADIO_MAST.x, z - RADIO_MAST.z) < 22 ||
    (x > PRACA.x0 - pad && x < PRACA.x1 + pad && z > PRACA.z0 - pad && z < PRACA.z1 + pad);
  const houses: BuildingPlace[] = [];
  const yards: BuildingPlace[] = [];
  const near = (x: number, z: number): number => {
    let best = Number.POSITIVE_INFINITY;
    for (const road of streets) best = Math.min(best, polylineDistance(x, z, road.points) - road.half);
    return best;
  };
  for (const road of streets) {
    const back = road.half + 6;
    for (let k = 0; k < road.points.length - 1; k += 1) {
      const a = road.points[k]!;
      const b = road.points[k + 1]!;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 0.01) continue;
      const tx = (b.x - a.x) / length;
      const tz = (b.z - a.z) / length;
      for (let t = 0; t < length; t += LOT / 3) {
        const cx = a.x + tx * t;
        const cz = a.z + tz * t;
        for (const side of [-1, 1]) {
          // Outward, away from the street.
          const ox = -tz * side;
          const oz = tx * side;
          const x = cx + ox * back;
          const z = cz + oz * back;
          const sx = Math.round(x / LOT);
          const sz = Math.round(z / LOT);
          if (houses.some((house) => Math.hypot(house.x - x, house.z - z) < LOT * 0.85)) continue;
          if (yards.some((yard) => Math.hypot(yard.x - x, yard.z - z) < 12)) continue;
          if (!insidePoints(town.points, x, z) || kept(x, z) || near(x, z) < 5) continue;
          const r = Math.hypot(x - CROSSING.x, z - CROSSING.z);
          const chance = r < 200 ? 0.92 : r < 330 ? 0.62 : 0.25;
          if (hash(sx, sz, 3) > chance) continue;
          const rotation = facing(-ox, -oz);
          houses.push({
            name: HOUSES[Math.floor(hash(sx, sz, 4) * HOUSES.length)]!,
            x: x + tx * (hash(sx, sz, 1) - 0.5) * 1.5,
            z: z + tz * (hash(sx, sz, 1) - 0.5) * 1.5,
            rotation,
            scale: 0.92 + hash(sx, sz, 5) * 0.16,
          });
          // Its yard behind it, if the block has the room (not across another street, a landmark or a yard).
          // In a deep block a second one behind it (the long lots of the old towns), so the block fills.
          for (let deep = 0; deep < 2; deep += 1) {
            const yx = x + ox * (4 + YARD_DEPTH / 2 + deep * YARD_DEPTH);
            const yz = z + oz * (4 + YARD_DEPTH / 2 + deep * YARD_DEPTH);
            const roomy =
              insidePoints(town.points, yx, yz) &&
              !kept(yx, yz, 12) &&
              near(yx, yz) > YARD_DEPTH / 2 - 1 + deep * 8 &&
              !yards.some((yard) => Math.hypot(yard.x - yx, yard.z - yz) < 11) &&
              !houses.some((house) => Math.hypot(house.x - yx, house.z - yz) < 12);
            if (!roomy) break;
            yards.push({ name: YARDS[Math.floor(hash(sx, sz, 6 + deep * 7) * YARDS.length)]!, x: yx, z: yz, rotation });
          }
        }
      }
    }
  }
  // The blocks' middles: a big mango tree here and there where nothing stands.
  const trees: BuildingPlace[] = [];
  // A third of them a palm instead (the owner, 12/12): drawn from the tree kit, not the town's set.
  const palms: BuildingPlace[] = [];
  const xs = town.points.map((p) => p.x);
  const zs = town.points.map((p) => p.z);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 14) {
    for (let z = Math.min(...zs); z < Math.max(...zs); z += 14) {
      const sx = Math.round(x / 14);
      const sz = Math.round(z / 14);
      const at = { x: x + (hash(sx, sz, 7) - 0.5) * 8, z: z + (hash(sx, sz, 8) - 0.5) * 8 };
      if (!insidePoints(town.points, at.x, at.z) || kept(at.x, at.z, 10) || near(at.x, at.z) < 8) continue;
      const r = Math.hypot(at.x - CROSSING.x, at.z - CROSSING.z);
      if (hash(sx, sz, 9) > (r < 330 ? 0.4 : 0.18)) continue;
      if (yards.some((yard) => Math.hypot(yard.x - at.x, yard.z - at.z) < 13) || houses.some((house) => Math.hypot(house.x - at.x, house.z - at.z) < 9)) continue;
      if ([...trees, ...palms].some((tree) => Math.hypot(tree.x - at.x, tree.z - at.z) < 10)) continue;
      const rotation = hash(sx, sz, 10) * Math.PI * 2;
      if (hash(sx, sz, 12) < 0.33) // Juçara only: the kits have no tucumã model, and half the palms went missing with a warning each (13/12).
      palms.push({ name: 'palmito-jucara', x: at.x, z: at.z, rotation, scale: 1.2 + hash(sx, sz, 11) * 0.6 });
      else trees.push({ name: 'mangueira', x: at.x, z: at.z, rotation, scale: 0.8 + hash(sx, sz, 11) * 0.5 });
    }
  }
  return { houses, yards, trees, palms };
}

/**
 * The trees of each yard piece, where cidade.py used to draw them as balls:
 * Blender's x and y (the yard's front toward −y), and the old size (a tree of
 * about 6 × size m). The pale crowns ('copa-clara') are aroeiras now, the
 * others the kit's round tree (owner, 16/12: the town's trees the Prestes kit's too).
 */
const YARD_TREES: Readonly<Record<(typeof YARDS)[number], readonly (readonly [number, number, number, boolean])[]>> = {
  'quintal-a': [[-2.5, 4.5, 1.15, false]],
  'quintal-b': [[2.8, 6.5, 1.0, true]],
  'quintal-c': [[2.6, 2.0, 1.25, false]],
  'quintal-d': [[-2.8, 7.0, 1.05, false], [3.0, 2.0, 0.8, true]],
};

/** The yards' trees and the blocks' mango trees, as kit trees. */
function townTrees(yards: readonly BuildingPlace[], mangos: readonly BuildingPlace[]): BuildingPlace[] {
  const out: BuildingPlace[] = [];
  for (const yard of yards) {
    const trees = YARD_TREES[yard.name as (typeof YARDS)[number]] ?? [];
    // As buildings.ts places the piece: glTF (x, −y), turned by −rotation round +Y.
    const turn = -(yard.rotation ?? 0);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    trees.forEach(([bx, by, size, pale], index) => {
      const lx = bx;
      const lz = -by;
      const x = yard.x + lx * c + lz * s;
      const z = yard.z - lx * s + lz * c;
      out.push(shadeTree(x, z, 6 * size, Math.round(x * 7 + z * 3) + index, pale ? 'aroeira' : 'tree-broad'));
    });
  }
  // The old mangueira piece was a 9.6 m ball tree at scale 1: the kit's round tree, as big.
  for (const mango of mangos) out.push({ name: 'tree-broad', x: mango.x, z: mango.z, rotation: mango.rotation, scale: 1.6 * (mango.scale ?? 1) });
  return out;
}

const LOTS = lots();
export const TOWN_HOUSES: readonly BuildingPlace[] = LOTS.houses;
/** The yards: drawn with the town, but nothing to crash into (low walls). */
export const TOWN_YARDS: readonly BuildingPlace[] = LOTS.yards;
/** The palms in the blocks' middles: the tree kit's juçara. */
export const TOWN_PALMS: readonly BuildingPlace[] = LOTS.palms;
/** The yards' trees and the blocks' mango trees: the tree kit's, nothing to crash into (soft crowns). */
export const TOWN_TREES: readonly BuildingPlace[] = townTrees(LOTS.yards, LOTS.trees);
export const TOWN_PLACES: readonly BuildingPlace[] = [...TOWN_LANDMARKS, ...TOWN_HOUSES];
