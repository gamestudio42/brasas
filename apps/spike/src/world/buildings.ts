import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeightAt } from './height';
import { BASE_URL } from '../env';

/**
 * The rural buildings, taken from the Prestes kit (`buildings-rural.glb`, the
 * same author): casa-sede, barn, engenho, warehouse, rancho, flour-house,
 * colonist house, chapel, wattle house, ferry house. The geometry is the
 * Prestes geometry, unchanged: the kit is a parametric Blender build and the
 * models carry their openings and roofs.
 *
 * The look is the one thing that changes. Every face's UVs sit inside one cell
 * of the environment atlas, so a new palette is a new atlas image — no
 * remodelling. This spike loads the original atlas to prove the geometry; the
 * BRasas pass repaints it.
 */

export interface FarmKit {
  geometry(name: string): THREE.BufferGeometry | undefined;
  readonly material: THREE.Material;
  readonly names: readonly string[];
}

export async function loadFarm(base = `${BASE_URL}models/`): Promise<FarmKit> {
  return loadKit('buildings-rural.glb', base);
}

/** The farm props (tractor, plough, ox-cart, cane press, hen house, pigsty…). */
export async function loadProps(base = `${BASE_URL}models/`): Promise<FarmKit> {
  return loadKit('props.glb', base);
}

export async function loadKit(file: string, base = `${BASE_URL}models/`): Promise<FarmKit> {
  const gltf = await new GLTFLoader().loadAsync(`${base}${file}`);
  gltf.scene.updateMatrixWorld(true);

  const geometries = new Map<string, THREE.BufferGeometry>();
  let material: THREE.Material | undefined;

  gltf.scene.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    geometries.set(mesh.name, geometry);
    if (!material) material = mesh.material as THREE.Material;
  });

  const found = material as THREE.MeshStandardMaterial | undefined;
  const map = found?.map ?? null;
  if (map) {
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
  }

  const built = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.FrontSide });

  return {
    geometry: (name) => geometries.get(name),
    material: built,
    names: [...geometries.keys()],
  };
}

export interface BuildingPlace {
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly rotation?: number;
  readonly scale?: number;
}

/**
 * The sedes of the MVP map's farms (map-mvp.ts, SEDES), from the kit: the
 * Kaminski yard is the old spike farm's, smaller, south of the road.
 */
export const FARM_YARD: readonly BuildingPlace[] = [
  // Kaminski (1.0, −1.07)
  { name: 'casa-sede', x: -1000, z: -1082, rotation: 0 },
  { name: 'barn', x: -1062, z: -1096, rotation: 0.2 },
  { name: 'rancho', x: -948, z: -1102, rotation: -0.3 },
  { name: 'flour-house', x: -1030, z: -1124, rotation: 0.1 },
  // Beira-Rio (−0.75, 0.55)
  { name: 'farmhouse', x: 750, z: 552, rotation: 1.5 },
  { name: 'rancho', x: 778, z: 578, rotation: 0.4 },
  // São Bento (1.2, −1.3)
  { name: 'farmhouse', x: -1200, z: -1298, rotation: 0.3 },
  { name: 'barn', x: -1236, z: -1322, rotation: 0.1 },
  // Chapadão (1.85, 1.45)
  { name: 'casa-sede', x: -1850, z: 1450, rotation: -0.1 },
  { name: 'barn', x: -1892, z: 1428, rotation: 0.2 },
  // Boa Esperança (1.86, −0.64): Seu Arlindo's small house, with its pigs and hens.
  { name: 'farmhouse', x: -1862, z: -636, rotation: 1.4 },
  { name: 'rancho', x: -1890, z: -608, rotation: 0.3 },
  // Agropecuária Schultz (0.97, 0.28): Dona Ingrid's tidy sede.
  { name: 'casa-sede', x: -970, z: 280, rotation: 0.1 },
  { name: 'barn', x: -1000, z: 300, rotation: 0.2 },
  // Capitão Vidal's (−1.75, −1.03), west of the river.
  { name: 'farmhouse', x: 1750, z: -1030, rotation: -1.2 },
  { name: 'barn', x: 1720, z: -1060, rotation: 0.4 },
  // Seu Takeda's (−0.155, −0.62): a small house in the middle of the horta, between T2 and T3.
  { name: 'farmhouse', x: 155, z: -620, rotation: 0.2 },
  // Santa Clara (−1.45, 1.805), the Mouras': the sede beside its own strip, and the hangar-barn.
  { name: 'casa-sede', x: 1450, z: 1805, rotation: 1.57 },
  { name: 'barn', x: 1490, z: 1830, rotation: 1.4 },
];

/** What a working yard has around the buildings. */
export const YARD_PROPS: readonly BuildingPlace[] = [
  { name: 'tractor', x: -1040, z: -1068, rotation: 0.6 },
  { name: 'plough', x: -1052, z: -1064, rotation: 0.6 },
  { name: 'haystack', x: -968, z: -1126 },
  { name: 'well', x: -984, z: -1066 },
  { name: 'crate', x: -1016, z: -1104 },
  { name: 'hen-house', x: -932, z: -1080, rotation: 0.8 },
  { name: 'haystack', x: 732, z: 570 },
  { name: 'well', x: 766, z: 534 },
  { name: 'pigsty', x: -1180, z: -1326, rotation: 0.2 },
  { name: 'pigsty', x: -1884, z: -664, rotation: -0.4 },
  { name: 'hen-house', x: -1838, z: -606, rotation: 0.5 },
  { name: 'tractor', x: -1862, z: 1482, rotation: -0.4 },
];

/** A footprint in world space, for the aircraft to hit. */
export interface BuildingBox {
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
  readonly top: number;
}

/** The boxes the buildings and props occupy, from the kit's own bounds. */
export function buildingBoxes(kit: FarmKit, places: readonly BuildingPlace[]): BuildingBox[] {
  const boxes: BuildingBox[] = [];
  for (const place of places) {
    const geometry = kit.geometry(place.name);
    const bounds = geometry?.boundingBox;
    if (!bounds) continue;
    const width = (bounds.max.x - bounds.min.x) * (place.scale ?? 1);
    const depth = (bounds.max.z - bounds.min.z) * (place.scale ?? 1);
    const height = (bounds.max.y - bounds.min.y) * (place.scale ?? 1);
    const turn = place.rotation ?? 0;
    const cos = Math.abs(Math.cos(turn));
    const sin = Math.abs(Math.sin(turn));
    boxes.push({
      x: place.x,
      z: place.z,
      halfX: (width * cos + depth * sin) / 2,
      halfZ: (width * sin + depth * cos) / 2,
      top: height + 1,
    });
  }
  return boxes;
}

export function placeBuildings(kit: FarmKit, places: readonly BuildingPlace[] = FARM_YARD): THREE.Group {
  const group = new THREE.Group();
  group.name = 'farmyard';
  for (const place of places) {
    const geometry = kit.geometry(place.name);
    if (!geometry) {
      console.warn(`farm kit: no model for ${place.name}`);
      continue;
    }
    const mesh = new THREE.Mesh(geometry, kit.material);
    mesh.position.set(place.x, terrainHeightAt(place.x, place.z), place.z);
    mesh.rotation.y = -(place.rotation ?? 0);
    if (place.scale) mesh.scale.setScalar(place.scale);
    mesh.name = place.name;
    group.add(mesh);
  }
  return group;
}

/**
 * A kit's pieces at their places, merged into one mesh (one draw call): for the
 * town, a couple of hundred houses. Each stands on the ground at its centre.
 */
export function placeMerged(kit: FarmKit, places: readonly BuildingPlace[], name: string): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const scale = new THREE.Vector3();
  const at = new THREE.Vector3();
  for (const place of places) {
    const geometry = kit.geometry(place.name);
    if (!geometry) {
      console.warn(`kit: no model for ${place.name}`);
      continue;
    }
    turn.setFromAxisAngle(up, -(place.rotation ?? 0));
    matrix.compose(at.set(place.x, terrainHeightAt(place.x, place.z), place.z), turn, scale.setScalar(place.scale ?? 1));
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    part.applyMatrix4(matrix);
    parts.push(part);
  }
  const merged = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, kit.material);
  mesh.name = name;
  return mesh;
}
