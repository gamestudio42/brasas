import * as THREE from 'three';

/**
 * The eucalyptus of the windbreaks, made the way the Prestes kit's trees are
 * (owner, 16/12: every tree in the Prestes style, and the kit has no
 * eucalyptus): vertex-coloured, linear colours, a crown of small faceted lumps
 * in a few shades round a long trunk. Built in code, a few variants, 20 m tall
 * and standing on y = 0; the windbreaks scale each tree to its height.
 *
 * The look: a tall straight trunk, the bark dark and rough at the foot and
 * pale (the peeled cream-grey of the eucalyptus) above; a couple of thin
 * branches going up out of it; a narrow, loose crown of blue-green in its top
 * half, lighter at the top where the sun is. The crown stays inside
 * windbreaks.ts' CROWN_REACH (3.5 m), so what is seen is what is hit.
 */

export const EUCALIPTO_HEIGHT = 20;

type Rgb = readonly [number, number, number];

/** Bark at the foot, the peeled pale trunk, and the crown's blue-greens, dark to light (linear). */
const BARK: Rgb = [0.22, 0.17, 0.12];
const PALE: Rgb = [0.6, 0.56, 0.47];
const LEAVES: readonly Rgb[] = [
  [0.07, 0.13, 0.09],
  [0.1, 0.18, 0.12],
  [0.13, 0.23, 0.16],
  [0.17, 0.28, 0.2],
  [0.22, 0.34, 0.25],
];

function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

interface Part {
  readonly geometry: THREE.BufferGeometry;
  readonly colour: Rgb;
}

/** A tapered post from `from` to `to`, `sides` faces round. */
function limb(from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, sides: number, colour: Rgb): Part {
  const length = from.distanceTo(to);
  const geometry = new THREE.CylinderGeometry(r1, r0, length, sides, 1, true);
  geometry.translate(0, length / 2, 0);
  const direction = to.clone().sub(from).normalize();
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction));
  geometry.translate(from.x, from.y, from.z);
  return { geometry, colour };
}

/** One variant of the tree; `variant` picks the bend, the branches and the lumps. */
function build(variant: number): THREE.BufferGeometry {
  const H = EUCALIPTO_HEIGHT;
  const parts: Part[] = [];
  const bendX = (hash(variant, 1) - 0.5) * 0.9;
  const bendZ = (hash(variant, 2) - 0.5) * 0.9;
  const foot = new THREE.Vector3(0, -0.3, 0);
  const knee = new THREE.Vector3(bendX * 0.4, H * 0.3, bendZ * 0.4);
  const top = new THREE.Vector3(bendX, H * 0.86, bendZ);
  parts.push(limb(foot, knee, 0.42, 0.3, 6, BARK));
  parts.push(limb(knee, top, 0.3, 0.08, 6, PALE));
  const along = (t: number): THREE.Vector3 => knee.clone().lerp(top, t);

  // Two or three thin branches, up and out into the crown.
  const branches = 2 + Math.floor(hash(variant, 3) * 2);
  for (let index = 0; index < branches; index += 1) {
    const at = along(0.45 + index * 0.15);
    const angle = hash(variant, 10 + index) * Math.PI * 2;
    const reach = 1.6 + hash(variant, 20 + index) * 0.6;
    const end = at.clone().add(new THREE.Vector3(Math.cos(angle) * reach, 2.4, Math.sin(angle) * reach));
    parts.push(limb(at, end, 0.1, 0.05, 4, PALE));
  }

  // The crown: lumps from half the height up, narrow, the lower ones darker.
  const lumps = 14;
  for (let index = 0; index < lumps; index += 1) {
    const t = index / (lumps - 1);
    const y = H * (0.5 + 0.46 * t) + (hash(variant, 40 + index) - 0.5) * 1.2;
    const centre = along(Math.min(1, (y - knee.y) / (top.y - knee.y)));
    const spread = 1.3 * (1 - 0.55 * t);
    const angle = hash(variant, 60 + index) * Math.PI * 2 + index * 2.4;
    const radius = (1.1 + hash(variant, 80 + index) * 0.6) * (1 - 0.35 * t);
    const lump = new THREE.IcosahedronGeometry(1, 0);
    lump.scale(radius, radius * 0.8, radius);
    lump.rotateY(hash(variant, 100 + index) * Math.PI);
    lump.translate(centre.x + Math.cos(angle) * spread, y, centre.z + Math.sin(angle) * spread);
    const shade = Math.min(LEAVES.length - 1, Math.floor(t * 3.2 + hash(variant, 120 + index) * 2));
    parts.push({ geometry: lump, colour: LEAVES[shade]! });
  }
  return merge(parts);
}

function merge(parts: readonly Part[]): THREE.BufferGeometry {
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

let variants: THREE.BufferGeometry[] | null = null;

/** The eucalyptus, one of a few variants by `seed`: 20 m tall, on y = 0. */
export function eucalipto(seed: number): THREE.BufferGeometry {
  variants ??= [0, 1, 2, 3].map(build);
  return variants[Math.abs(Math.floor(seed)) % variants.length]!;
}
