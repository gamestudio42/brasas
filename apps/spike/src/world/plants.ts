import * as THREE from 'three';
import { PALETTE } from './palette';
import type { PlantKind } from './kinds';

/**
 * The plants, built in code exactly as the Prestes kit builds them (same
 * author): corn as a crossed stalk with drooping leaves and a tassel, cane as
 * three stalk segments, capim as a fan of blades, scrub as squashed lumps.
 * What changed is the purpose: here they are drawn as *clumps* — four plants
 * in one instance — because at 100 m the individual plant is a few pixels and
 * the field reads by mass, not by silhouette.
 */

type Vec3 = [number, number, number];
type Tri = [Vec3, Vec3, Vec3];

const linear = (hex: number): [number, number, number] => {
  const toLinear = (channel: number): number =>
    channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  return [
    toLinear(((hex >> 16) & 0xff) / 255),
    toLinear(((hex >> 8) & 0xff) / 255),
    toLinear((hex & 0xff) / 255),
  ];
};

function geometryOf(tris: readonly Tri[], triColours?: readonly number[]): THREE.BufferGeometry {
  const positions = new Float32Array(tris.length * 9);
  tris.forEach((triangle, index) => triangle.forEach((vertex, corner) => positions.set(vertex, index * 9 + corner * 3)));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (triColours) {
    const colours = new Float32Array(tris.length * 9);
    tris.forEach((_, index) => {
      const [r, g, b] = linear(triColours[index] ?? 0xffffff);
      for (let corner = 0; corner < 3; corner += 1) colours.set([r, g, b], index * 9 + corner * 3);
    });
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A flat quad from `a` to `b` (its centreline) `width` wide across `side`. */
function quad(a: Vec3, b: Vec3, width: number, side: Vec3, taper = 1): Tri[] {
  const h = width / 2;
  const t = (width * taper) / 2;
  const a0: Vec3 = [a[0] - side[0] * h, a[1] - side[1] * h, a[2] - side[2] * h];
  const a1: Vec3 = [a[0] + side[0] * h, a[1] + side[1] * h, a[2] + side[2] * h];
  const b0: Vec3 = [b[0] - side[0] * t, b[1] - side[1] * t, b[2] - side[2] * t];
  const b1: Vec3 = [b[0] + side[0] * t, b[1] + side[1] * t, b[2] + side[2] * t];
  return taper === 0 ? [[a0, a1, b]] : [[a0, a1, b1], [a0, b1, b0]];
}

function stalk(bottom: number, top: number, width: number, lean: [number, number] = [0, 0]): Tri[] {
  const a: Vec3 = [0, bottom, 0];
  const b: Vec3 = [lean[0], top, lean[1]];
  return [...quad(a, b, width, [1, 0, 0], 0.7), ...quad(a, b, width, [0, 0, 1], 0.7)];
}

function leaf(height: number, angle: number, reach: number, droop: number, width: number): Tri[] {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  const mid: Vec3 = [dx * reach * 0.55, height + droop * 0.2, dz * reach * 0.55];
  const tip: Vec3 = [dx * reach, height - droop, dz * reach];
  const side: Vec3 = [-dz, 0, dx];
  return [...quad([0, height, 0], mid, width, side, 0.9), ...quad(mid, tip, width * 0.9, side, 0)];
}

/** Triangles of a primitive, scaled and moved into place. */
function primitiveTris(geometry: THREE.BufferGeometry, scale: Vec3, offset: Vec3): Tri[] {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = flat.getAttribute('position');
  const triangles: Tri[] = [];
  for (let index = 0; index < position.count; index += 3) {
    const vertex = (corner: number): Vec3 => [
      position.getX(index + corner) * scale[0] + offset[0],
      position.getY(index + corner) * scale[1] + offset[1],
      position.getZ(index + corner) * scale[2] + offset[2],
    ];
    triangles.push([vertex(0), vertex(1), vertex(2)]);
  }
  return triangles;
}

function corn(simple = false): Tri[] {
  const leaves = simple ? [0.9, 1.4] : [0.6, 0.9, 1.2, 1.5];
  return [
    ...stalk(0, 1.9, 0.07),
    ...leaves.flatMap((height, index) => leaf(height, index * 2.1 + 0.4, 0.5, 0.25, 0.1)),
    ...(simple
      ? []
      : [0, 2.1, 4.2].flatMap((angle) =>
          quad([0, 1.88, 0], [Math.cos(angle) * 0.12, 2.12, Math.sin(angle) * 0.12], 0.05, [-Math.sin(angle), 0, Math.cos(angle)], 0),
        )),
  ];
}

function cane(simple = false): Tri[] {
  return [
    ...stalk(0, 0.9, 0.08, [0.02, 0]),
    ...(simple ? [] : stalk(0.9, 1.8, 0.07, [0.05, 0.02])),
    ...stalk(simple ? 0.9 : 1.8, 2.5, 0.06, [0.08, 0.03]),
    ...leaf(1.6, 0.3, 0.95, 0.5, 0.09),
    ...leaf(2.0, 3.4, 0.85, 0.45, 0.08),
  ];
}

function capim(simple = false): Tri[] {
  const blades = simple ? 5 : 10;
  const triangles: Tri[] = [];
  for (let index = 0; index < blades; index += 1) {
    const angle = (index / blades) * Math.PI * 2 + (index % 3) * 0.4;
    const length = 0.65 + ((index * 7) % 5) * 0.1;
    const lean = 0.18 + ((index * 3) % 4) * 0.06;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    triangles.push(...quad([dx * 0.03, 0, dz * 0.03], [dx * lean, length, dz * lean], 0.05, [-dz, 0, dx], 0));
  }
  return triangles;
}

function scrub(simple = false): Tri[] {
  const lumps: Array<[number, number, number, number]> = simple ? [[0, 0.45, 0, 0.6]] : [[0, 0.45, 0, 0.55], [0.35, 0.35, 0.2, 0.4]];
  const triangles: Tri[] = [];
  for (const [x, y, z, size] of lumps) {
    triangles.push(...primitiveTris(new THREE.IcosahedronGeometry(size, 0), [1, 0.75, 1], [x, y, z]));
  }
  return triangles;
}

const BUILDERS: Readonly<Record<string, (simple?: boolean) => Tri[]>> = { corn, cane, capim, scrub, tree: scrub };

/** One plant of a kind, at its nominal size, base at the origin. */
export function plantGeometry(kind: PlantKind): THREE.BufferGeometry {
  return geometryOf((BUILDERS[kind] ?? scrub)());
}

/** Four simplified plants in one instance: what the field is drawn as from the air. */
export function clumpGeometry(kind: PlantKind): THREE.BufferGeometry {
  const spread = kind === 'scrub' ? 1.3 : 0.5;
  const offsets = [
    [-spread, -spread],
    [spread, -spread * 0.6],
    [-spread * 0.4, spread],
    [spread * 0.8, spread * 0.9],
  ] as const;
  const one = (BUILDERS[kind] ?? scrub)(true);
  const triangles: Tri[] = [];
  for (const [ox, oz] of offsets) {
    for (const triangle of one) {
      const moved: Tri = [
        [triangle[0][0] + ox, triangle[0][1], triangle[0][2] + oz],
        [triangle[1][0] + ox, triangle[1][1], triangle[1][2] + oz],
        [triangle[2][0] + ox, triangle[2][1], triangle[2][2] + oz],
      ];
      triangles.push(moved);
    }
  }
  return geometryOf(triangles);
}

/** A dark base and a light top: the volume a bunch of plants reads by. */
function withHeightShade(geometry: THREE.BufferGeometry, height: number): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index += 1) {
    const shade = 0.7 + 0.36 * Math.min(1, Math.max(0, position.getY(index) / height));
    colours.set([shade, shade, shade], index * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

/**
 * The mass stand-in, at unit size: a bunch of plants as two crossed blades,
 * six triangles, one metre tall and one wide. The instance's matrix carries
 * the crop's real size, so every crop shares this one geometry — one draw call
 * per tile — and the colour and height do the rest.
 */
export function unitSpeckGeometry(): THREE.BufferGeometry {
  const blade = (turn: number): Tri[] => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const across = (offset: number): [number, number] => [offset * cos, offset * sin];
    const [ax, az] = across(-0.5);
    const [bx, bz] = across(0.5);
    const a0: Vec3 = [ax, 0, az];
    const a1: Vec3 = [bx, 0, bz];
    const b0: Vec3 = [ax * 0.62, 0.94, az * 0.62];
    const b1: Vec3 = [bx * 0.62, 0.94, bz * 0.62];
    const tip: Vec3 = [0, 1, 0];
    return [
      [a0, a1, b1],
      [a0, b1, b0],
      [b0, b1, tip],
    ];
  };
  return withHeightShade(geometryOf([...blade(0), ...blade(Math.PI / 2)]), 1);
}

/** The far stand-in: one low lump, no detail. */
export function blobGeometry(kind: PlantKind): THREE.BufferGeometry {
  const geometry = new THREE.OctahedronGeometry(1, 0);
  const tall = kind === 'corn' || kind === 'cane';
  geometry.scale(kind === 'scrub' ? 1.1 : 0.9, tall ? 1.1 : 0.55, kind === 'scrub' ? 1.1 : 0.9);
  geometry.translate(0, tall ? 1.0 : 0.4, 0);
  const position = geometry.getAttribute('position');
  const colours = new Float32Array(position.count * 3).fill(1);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

/**
 * The mass stand-in: two crossed blades, six triangles, one bunch of plants.
 * At 100-200 m the individual plant is a couple of pixels wide, so a field is
 * drawn as bunches this wide — the mass is the point, and the crop texture on
 * the ground fills what is left between them.
 */
export function speckGeometry(kind: PlantKind): THREE.BufferGeometry {
  if (kind === 'scrub') {
    const geometry = new THREE.OctahedronGeometry(0.9, 0);
    geometry.scale(1.2, 0.85, 1.2);
    geometry.translate(0, 0.52, 0);
    const position = geometry.getAttribute('position');
    const colours = new Float32Array(position.count * 3).fill(1);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    return geometry;
  }
  const height = kind === 'corn' ? 2.05 : kind === 'cane' ? 2.55 : 0.95;
  const width = kind === 'cane' ? 1.05 : kind === 'corn' ? 0.9 : 1.1;
  const blade = (turn: number): Tri[] => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const across = (offset: number): [number, number] => [offset * cos, offset * sin];
    const [ax, az] = across(-width / 2);
    const [bx, bz] = across(width / 2);
    const a0: Vec3 = [ax, 0, az];
    const a1: Vec3 = [bx, 0, bz];
    const b0: Vec3 = [ax * 0.62, height * 0.94, az * 0.62];
    const b1: Vec3 = [bx * 0.62, height * 0.94, bz * 0.62];
    const tip: Vec3 = [0, height, 0];
    return [
      [a0, a1, b1],
      [a0, b1, b0],
      [b0, b1, tip],
    ];
  };
  return withHeightShade(geometryOf([...blade(0), ...blade(Math.PI / 2)]), height);
}

/** A tree: a trunk and three crowns, vertex-coloured (trunk brown, leaves green). */
export function treeGeometry(): THREE.BufferGeometry {
  const trunk: Tri[] = primitiveTris(new THREE.BoxGeometry(0.3, 2.4, 0.3), [1, 1, 1], [0, 1.2, 0]);
  const crownA: Tri[] = primitiveTris(new THREE.IcosahedronGeometry(1.9, 0), [1.1, 0.95, 1.1], [0, 3.5, 0]);
  const crownB: Tri[] = primitiveTris(new THREE.IcosahedronGeometry(1.4, 0), [1, 0.9, 1], [0.7, 4.6, 0.4]);
  const crownC: Tri[] = primitiveTris(new THREE.IcosahedronGeometry(1.2, 0), [1, 0.9, 1], [-0.8, 4.3, -0.5]);
  return geometryOf(
    [...trunk, ...crownA, ...crownB, ...crownC],
    [
      ...trunk.map(() => PALETTE.trunk),
      ...crownA.map(() => PALETTE.leaf),
      ...crownB.map(() => PALETTE.leafLight),
      ...crownC.map(() => PALETTE.leafDark),
    ],
  );
}

/** The tree's far stand-in: a box trunk and one octahedron crown. */
export function treeImpostorGeometry(): THREE.BufferGeometry {
  const trunk: Tri[] = primitiveTris(new THREE.BoxGeometry(0.34, 2.2, 0.34), [1, 1, 1], [0, 1.1, 0]);
  const crown: Tri[] = primitiveTris(new THREE.OctahedronGeometry(1, 0), [2.1, 2.0, 2.1], [0, 4.1, 0]);
  return geometryOf(
    [...trunk, ...crown],
    [...trunk.map(() => PALETTE.trunk), ...crown.map(() => PALETTE.leaf)],
  );
}
