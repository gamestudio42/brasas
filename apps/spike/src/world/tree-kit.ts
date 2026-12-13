import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BASE_URL } from '../env';

/**
 * The trees, from the Prestes kit (Refloreste, the owner's own work): five
 * biome files of vertex-coloured species. The adult ids of the araucaria,
 * peroba, pequi and buriti are the legacy ones in `trees.glb`; the biome files
 * add the other species, their dead and flowering forms, the bushes and the
 * stumps.
 *
 * The far stand-in is the Prestes idea that makes a wood read as its species'
 * green from two kilometres: a 30-triangle crown whose colour is the mean of
 * the model's own leaves.
 */

export interface TreeKit {
  geometry(name: string): THREE.BufferGeometry | undefined;
  impostor(name: string): THREE.BufferGeometry | undefined;
  has(name: string): boolean;
  readonly names: readonly string[];
}

const FILES = ['trees', 'trees-mata-atlantica', 'trees-cerrado'];

export async function loadTrees(base = `${BASE_URL}models/`): Promise<TreeKit> {
  const loader = new GLTFLoader();
  const geometries = new Map<string, THREE.BufferGeometry>();

  for (const file of FILES) {
    try {
      const gltf = await loader.loadAsync(`${base}${file}.glb`);
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        geometries.set(mesh.name, geometry);
      });
    } catch (error) {
      console.warn(`trees: ${file}.glb did not load`, error);
    }
  }

  // The white ipê: the flowering one with its yellow crown turned white, a touch of pink.
  const flowering = geometries.get('ipe-flowering');
  if (flowering) geometries.set('ipe-branco', recoloured(flowering, (r, g, b) => r > 0.6 && g > 0.45 && b < 0.35, [0.95, 0.91, 0.92]));

  const impostors = new Map<string, THREE.BufferGeometry>();

  return {
    geometry: (name) => geometries.get(name),
    has: (name) => geometries.has(name),
    names: [...geometries.keys()],
    impostor: (name) => {
      let found = impostors.get(name);
      if (found) return found;
      const model = geometries.get(name);
      if (!model) return undefined;
      found = buildImpostor(model, palmNames.has(name.replace(/-dead$/, '')));
      impostors.set(name, found);
      return found;
    },
  };
}

/** A copy of `model` with the vertex colours `pick` chooses turned to `colour` (linear, as the model's). */
function recoloured(
  model: THREE.BufferGeometry,
  pick: (r: number, g: number, b: number) => boolean,
  colour: readonly [number, number, number],
): THREE.BufferGeometry {
  const copy = model.clone();
  const source = copy.getAttribute('color');
  if (!source) return copy;
  const colours = new THREE.Float32BufferAttribute(source.count * 3, 3);
  for (let index = 0; index < source.count; index += 1) {
    const r = source.getX(index);
    const g = source.getY(index);
    const b = source.getZ(index);
    if (pick(r, g, b)) colours.setXYZ(index, colour[0], colour[1], colour[2]);
    else colours.setXYZ(index, r, g, b);
  }
  copy.setAttribute('color', colours);
  return copy;
}

/** The species that are a bare trunk with a crown of fronds. */
const palmNames = new Set(['acai', 'tucuma', 'palmito-jucara', 'buriti']);

interface Part {
  readonly geometry: THREE.BufferGeometry;
  readonly colour: readonly [number, number, number];
}

/** One lump for the crown, one post for the trunk, coloured from the model. */
function buildImpostor(model: THREE.BufferGeometry, palm: boolean): THREE.BufferGeometry {
  const box = model.boundingBox ?? (model.computeBoundingBox(), model.boundingBox!);
  const width = Math.max(box.max.x - box.min.x, 0.5);
  const depth = Math.max(box.max.z - box.min.z, 0.5);
  const height = box.max.y - box.min.y;
  const split = palm ? box.min.y + height * 0.62 : box.min.y + height * 0.45;
  const crownHeight = Math.max(box.max.y - split, 0.3);
  const centreX = (box.min.x + box.max.x) / 2;
  const centreZ = (box.min.z + box.max.z) / 2;

  const crown = meanColour(model, split, true);
  const trunk = meanColour(model, split, false);

  const crownGeometry = new THREE.OctahedronGeometry(1, 0);
  crownGeometry.scale(width * 0.55, crownHeight * 0.55, depth * 0.55);
  crownGeometry.translate(centreX, split + crownHeight * 0.5, centreZ);

  const parts: Part[] = [{ geometry: crownGeometry, colour: crown }];
  if (height >= 2) {
    const post = new THREE.BoxGeometry(
      Math.max(width * 0.08, 0.22),
      Math.max(split - box.min.y, 0.2),
      Math.max(depth * 0.08, 0.22),
    );
    post.translate(centreX, box.min.y + Math.max(split - box.min.y, 0.2) / 2, centreZ);
    parts.push({ geometry: post, colour: trunk });
  }
  return mergeParts(parts);
}

/** The mean of the model's vertex colours above (leaves) or below (trunk) the split. */
function meanColour(model: THREE.BufferGeometry, split: number, above: boolean): [number, number, number] {
  const position = model.getAttribute('position');
  const colour = model.getAttribute('color');
  const leaves: [number, number, number] = [0, 0, 0];
  const woody: [number, number, number] = [0, 0, 0];
  const counts = { leaves: 0, woody: 0 };
  for (let index = 0; index < position.count; index += 1) {
    const r = colour ? colour.getX(index) : 0.35;
    const g = colour ? colour.getY(index) : 0.45;
    const b = colour ? colour.getZ(index) : 0.3;
    if (position.getY(index) < split) {
      woody[0] += r;
      woody[1] += g;
      woody[2] += b;
      counts.woody += 1;
      continue;
    }
    // The greenish vertices are the leaves; the grey ones are branches among them.
    if (g > r && g > b) {
      leaves[0] += r;
      leaves[1] += g;
      leaves[2] += b;
      counts.leaves += 1;
    }
  }
  const mean = (sum: [number, number, number], count: number, fallback: [number, number, number]): [number, number, number] =>
    count > 0 ? [sum[0] / count, sum[1] / count, sum[2] / count] : fallback;
  const crown = counts.leaves > 0 ? mean(leaves, counts.leaves, [0.3, 0.42, 0.24]) : mean(woody, counts.woody, [0.3, 0.42, 0.24]);
  return above ? crown : mean(woody, counts.woody, [0.28, 0.2, 0.14]);
}

function mergeParts(parts: readonly Part[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  for (const part of parts) {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    const source = geometry.getAttribute('position');
    for (let index = 0; index < source.count; index += 1) {
      positions.push(source.getX(index), source.getY(index), source.getZ(index));
      colours.push(part.colour[0], part.colour[1], part.colour[2]);
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}
