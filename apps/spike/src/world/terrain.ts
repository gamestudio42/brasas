import * as THREE from 'three';
import { cloudShadow } from './clouds';
import { puddles } from './puddles';
import { FINE_REACH, TERRAIN_TILE } from './height';
import {
  TILE_VERTICES,
  fillTile,
  outerFromBake,
  tileArrays,
  tileIndex,
  tileOnGrid,
  type OuterBake,
  type TerrainData,
  type TileArrays,
  type WorldGrid,
} from './terrain-data';
import type { TerrainRequest, TerrainResponse } from './terrain.worker';

/**
 * The ground. Two meshes are drawn: the fine tiles around the aircraft and one
 * coarse sheet out to the fog. The vertex colours carry the field patches —
 * that is the "mancha" seen from two kilometres — and two procedural textures
 * carry the crop itself: one tile is one row of corn (or cane), the other is
 * the grain of pasture and mata. They are mipmapped, so at distance the rows
 * average into the field's own tone instead of aliasing into moiré.
 */
function cropTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.Texture();
  const image = context.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const across = x / size;
      const along = y / size;
      // A row: plants on the centre, a furrow at each edge.
      const row = Math.cos((across - 0.5) * Math.PI * 2) * 0.5 + 0.5;
      const band = Math.pow(row, 0.65);
      // Clumps along the row, so the row is not a ruled line.
      const clump = 0.85 + 0.3 * (Math.sin(along * Math.PI * 2 * 3.1) * 0.5 + 0.5) * (Math.sin(along * Math.PI * 2 * 7.7 + 1.3) * 0.5 + 0.5);
      const grain = ((x * 73 + y * 151) % 97) / 97;
      const value = (0.62 + 0.55 * band) * clump * (0.9 + 0.2 * grain);
      const index = (y * size + x) * 4;
      data[index] = Math.min(255, value * 236);
      data[index + 1] = Math.min(255, value * 255);
      data[index + 2] = Math.min(255, value * 214);
      data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The grain of grazed and wooded ground: blotches, no rows. */
function grainTexture(): THREE.Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.Texture();
  const image = context.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let value = 0;
      let amplitude = 0.5;
      for (let octave = 0; octave < 3; octave += 1) {
        const scale = 4 * 2 ** octave;
        const n =
          Math.sin((x / size) * Math.PI * 2 * scale + octave * 3.1) *
          Math.cos((y / size) * Math.PI * 2 * scale + octave * 1.7);
        value += n * amplitude;
        amplitude *= 0.5;
      }
      const level = 0.9 + 0.2 * (value * 0.5 + 0.5);
      const index = (y * size + x) * 4;
      data[index] = Math.min(255, level * 246);
      data[index + 1] = Math.min(255, level * 255);
      data[index + 2] = Math.min(255, level * 232);
      data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The wind made visible on the fields: lighter gusts that run across the crops
 * downwind, as the leaves turn their pale side up. Shared by every field
 * material; main.ts sets the wind (m/s, the way it blows) and the clock each frame.
 */
export const FIELD_WIND = {
  uWind: { value: new THREE.Vector2(0, 0) },
  uWindTime: { value: 0 },
};

/**
 * The crops through the season (world/crop-season.ts): per crop, a tint and
 * how much of it, in `SEASON_SLOTS` order (soy, corn, rice, pasture, cane,
 * cerrado). main.ts sets them when the day changes.
 */
export const FIELD_SEASON = {
  uSeason: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
};

/**
 * `smooth`: the coarse land far away. Its cells are wide, so it is shaded with
 * smooth normals, and the bare steep ground is read from the vertex normal, not
 * the facet: a far escarpment reads as a slope, not as blocks.
 */
export function fieldMaterial(fieldMap: THREE.Texture, mapHalf: number, spray: THREE.Texture, flat = false, smooth = false): THREE.MeshLambertMaterial {
  // Flat: one normal per triangle, so the relief reads as facets (the pixel look).
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: flat && !smooth });
  const crop = cropTexture();
  const grain = grainTexture();
  material.onBeforeCompile = (shader) => {
    cloudShadow(shader, material);
    puddles(shader);
    shader.uniforms.uCrop = { value: crop };
    shader.uniforms.uGrain = { value: grain };
    shader.uniforms.uFields = { value: fieldMap };
    shader.uniforms.uSpray = { value: spray };
    shader.uniforms.uMapHalf = { value: mapHalf };
    shader.uniforms.uWind = FIELD_WIND.uWind;
    shader.uniforms.uWindTime = FIELD_WIND.uWindTime;
    shader.uniforms.uSeason = FIELD_SEASON.uSeason;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aMap;
varying float vMap;
varying vec3 vWorldPos;
varying float vSteep;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMap = aMap;
vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vSteep = 1.0 - abs(normal.y);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uCrop;
uniform sampler2D uGrain;
uniform sampler2D uFields;
uniform sampler2D uSpray;
uniform float uMapHalf;
uniform vec2 uWind;
uniform float uWindTime;
uniform vec4 uSeason[6];
varying float vMap;
varying vec3 vWorldPos;
varying float vSteep;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Water stands on the airstrip, the dirt roads, the town and the tracks (world/puddles.ts).
        float brasasPuddle = 0.0;
        if (vMap > 0.5) {
          // The painted field map: its colour, and the crop its kind asks for.
          vec4 field = texture2D(uFields, (vWorldPos.xz + uMapHalf) / (uMapHalf * 2.0));
          float kind = floor(field.a * 255.0 + 0.5);
          // FIELD_STRIP 7, FIELD_ROAD 10, FIELD_TOWN 11, FIELD_CARREADOR 15 (world/map-mvp.ts).
          if (abs(kind - 7.0) < 0.5 || abs(kind - 10.0) < 0.5 || abs(kind - 11.0) < 0.5 || abs(kind - 15.0) < 0.5) brasasPuddle = 1.0;
          vec3 colour = field.rgb * vColor.r;
          if (kind > 0.5 && kind < 1.5) {
            colour *= texture2D(uCrop, vec2(vWorldPos.z / 0.9, vWorldPos.x / 2.0)).rgb * 1.06;
          } else if (kind > 1.5 && kind < 2.5) {
            colour *= texture2D(uCrop, vec2(vWorldPos.x / 1.5, vWorldPos.z / 2.0)).rgb * 1.06;
          } else if (kind > 7.5 && kind < 8.5) {
            // Soy: rows east to west.
            colour *= texture2D(uCrop, vec2(vWorldPos.z / 0.7, vWorldPos.x / 2.0)).rgb * 1.08;
          } else if (kind > 11.5 && kind < 12.5) {
            // Soy on the contour: the rows bend with the slope.
            float bend = vWorldPos.z + 22.0 * sin(vWorldPos.x / 70.0) + 9.0 * sin(vWorldPos.x / 23.0 + 1.3);
            colour *= texture2D(uCrop, vec2(bend / 0.7, vWorldPos.x / 2.0)).rgb * 1.08;
          } else if (kind > 8.5 && kind < 9.5) {
            // Irrigated rice: the paddy water shows between the rows.
            float rows = texture2D(uCrop, vec2(vWorldPos.x / 0.6, vWorldPos.z / 2.0)).g;
            colour = mix(vec3(0.22, 0.36, 0.31) * vColor.r, colour * 1.05, smoothstep(0.5, 0.8, rows));
          } else if (kind > 16.5 && kind < 17.5) {
            // Seu Takeda's horta: beds of greens 1.2 m wide, dark earth paths between them, east to west.
            float bed = smoothstep(0.62, 0.72, fract(vWorldPos.z / 1.6));
            colour = mix(colour * texture2D(uGrain, vWorldPos.xz / 5.0).rgb * 1.1, vec3(0.30, 0.20, 0.13) * vColor.r, bed);
          } else if (kind > 2.5) {
            colour *= texture2D(uGrain, vWorldPos.xz / 13.0).rgb;
          }
          // The season (world/crop-season.ts): straw, soil and sprouts, green, yellow, stubble. The rows
          // and the grain keep their light and dark: the tint takes the painted colour's place.
          int slot = -1;
          if ((kind > 7.5 && kind < 8.5) || (kind > 11.5 && kind < 12.5)) slot = 0;
          else if (kind > 0.5 && kind < 1.5) slot = 1;
          else if (kind > 8.5 && kind < 9.5) slot = 2;
          else if (kind > 2.5 && kind < 3.5) slot = 3;
          else if (kind > 1.5 && kind < 2.5) slot = 4;
          else if (kind < 0.5 || (kind > 4.5 && kind < 5.5)) slot = 5;
          if (slot >= 0) {
            vec4 tint = uSeason[0];
            if (slot == 1) tint = uSeason[1];
            else if (slot == 2) tint = uSeason[2];
            else if (slot == 3) tint = uSeason[3];
            else if (slot == 4) tint = uSeason[4];
            else if (slot == 5) tint = uSeason[5];
            float base = max(dot(field.rgb * vColor.r, vec3(0.3333)), 0.02);
            float light = clamp(dot(colour, vec3(0.3333)) / base, 0.55, 1.5);
            colour = mix(colour, tint.rgb * vColor.r * light, tint.a);
          }
          // The wind, seen: lighter gusts some 30 m apart run downwind across the crop at twice
          // the wind's speed, in patches that come and go, stronger as the wind rises.
          // Only what grows and bends: corn, cane, pasture, soy, rice (kinds in world/map-mvp.ts).
          bool bends = (kind > 0.5 && kind < 3.5) || (kind > 7.5 && kind < 9.5) || (kind > 11.5 && kind < 12.5);
          float windSpeed = length(uWind);
          if (bends && windSpeed > 0.3) {
            vec2 down = uWind / windSpeed;
            float along = dot(vWorldPos.xz, down) - uWindTime * windSpeed * 2.0;
            float across = dot(vWorldPos.xz, vec2(-down.y, down.x));
            float ripple = sin(along / 31.0 * 6.2832 + 1.8 * sin(across / 57.0) + 0.9 * sin(across / 23.0 + along / 90.0));
            float patches = 0.5 + 0.5 * sin(along / 170.0 + across / 130.0) * sin(across / 210.0 - along / 260.0 + 0.7);
            float gust = smoothstep(0.45, 0.95, ripple) * smoothstep(0.3, 0.75, patches) * smoothstep(1.0, 5.0, windSpeed);
            colour *= 1.0 + 0.16 * gust;
          }
          diffuseColor.rgb = colour;
          // What has been sprayed is darker and wetter: the product is on the crop.
          float sprayed = texture2D(uSpray, (vWorldPos.xz + uMapHalf) / (uMapHalf * 2.0)).r;
          // The raster is the dose: 0.5 is one full dose, 1.0 two. Half a dose
          // already reads as treated; a double dose is darker still.
          // Stronger since 12/12 (the owner: the applied ground should read at a glance until the day ends):
          // darker, a little bluer, as wet leaves are.
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.68, 0.84), smoothstep(0.08, 0.36, sprayed));
          diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.6, 0.85, sprayed);
        } else {
          // The open land off the painted map is cerrado too: it dries in the same season.
          float lum = max(dot(diffuseColor.rgb, vec3(0.3333)), 0.02);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSeason[5].rgb * lum / 0.5, uSeason[5].a * 0.8);
        }
        // Steep ground is bare: the red laterite of a Cerrado escarpment, a darker band where it is steepest.
        ${smooth ? 'float steep = vSteep * 1.25;' : `vec3 faceNormal = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
        float steep = 1.0 - abs(faceNormal.y);`}
        vec3 laterite = mix(vec3(0.42, 0.17, 0.08), vec3(0.30, 0.11, 0.05), smoothstep(0.45, 0.7, steep));
        diffuseColor.rgb = mix(diffuseColor.rgb, laterite, smoothstep(0.16, 0.3, steep));`,
      );
  };
  material.customProgramCacheKey = () => (smooth ? 'brasas-field-smooth' : flat ? 'brasas-field-flat' : 'brasas-field');
  return material;
}

const keyOf = (tx: number, ty: number): string => `${tx},${ty}`;

export interface TerrainStats {
  tiles: number;
  triangles: number;
  pending: number;
  buildMs: number;
}

/**
 * The fine tiles around the camera and the coarse sheet beyond them. With a
 * baked world (see `world-store.ts`) a tile on the grid is a copy of baked
 * heights into a geometry taken from a pool: no noise, no allocation, a
 * fraction of a millisecond, done on this thread within a budget per frame,
 * nearest first. Only a tile off the baked grid (past the world's edge) still
 * asks the worker for its noise.
 */
export class TerrainStreamer {
  readonly group = new THREE.Group();
  readonly stats: TerrainStats = { tiles: 0, triangles: 0, pending: 0, buildMs: 0 };

  private readonly material: THREE.MeshLambertMaterial;
  private readonly tiles = new Map<string, THREE.Mesh>();
  private readonly waiting = new Set<string>();
  private readonly ready: TerrainResponse[] = [];
  private readonly sphere = new THREE.Sphere();
  private readonly pool: THREE.BufferGeometry[] = [];
  private readonly index = new THREE.BufferAttribute(tileIndex(), 1);
  private readonly wanted: { tx: number; ty: number; distance: number }[] = [];
  private worker: Worker | null = null;
  private nextId = 1;

  constructor(
    fieldMap: THREE.Texture,
    mapHalf: number,
    spray: THREE.Texture,
    flat: boolean,
    private readonly grid: WorldGrid,
    outer: OuterBake,
  ) {
    this.material = fieldMaterial(fieldMap, mapHalf, spray, flat);
    const mesh = new THREE.Mesh(geometryOf(outerFromBake(outer)), fieldMaterial(fieldMap, mapHalf, spray, flat, true));
    mesh.name = 'outer-land';
    mesh.matrixAutoUpdate = false;
    // Drawn after the fine tiles, so the depth test throws away the part under them.
    mesh.renderOrder = 1;
    this.group.add(mesh);
    this.recount();
  }

  private ask(request: TerrainRequest): void {
    if (!this.worker) {
      this.worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (event: MessageEvent<TerrainResponse>) => {
        this.ready.push(event.data);
      };
    }
    this.worker.postMessage(request);
  }

  update(camera: THREE.PerspectiveCamera, frustum: THREE.Frustum, budgetMs = 2.5): void {
    const started = performance.now();
    this.stats.buildMs = 0;
    while (this.ready.length > 0 && performance.now() - started < budgetMs) {
      const response = this.ready.shift()!;
      this.waiting.delete(keyOf(response.tx, response.ty));
      this.place(response.tx, response.ty, (geometry) => copyInto(geometry, response.data));
      this.stats.buildMs = response.ms;
    }

    const reach = FINE_REACH;
    const cx = camera.position.x;
    const cz = camera.position.z;
    const minTx = Math.floor((cx - reach) / TERRAIN_TILE);
    const maxTx = Math.floor((cx + reach) / TERRAIN_TILE);
    const minTy = Math.floor((cz - reach) / TERRAIN_TILE);
    const maxTy = Math.floor((cz + reach) / TERRAIN_TILE);

    this.wanted.length = 0;
    for (let ty = minTy; ty <= maxTy; ty += 1) {
      for (let tx = minTx; tx <= maxTx; tx += 1) {
        const key = keyOf(tx, ty);
        if (this.tiles.has(key) || this.waiting.has(key)) continue;
        const centerX = tx * TERRAIN_TILE + TERRAIN_TILE / 2;
        const centerZ = ty * TERRAIN_TILE + TERRAIN_TILE / 2;
        const distance = Math.hypot(centerX - cx, centerZ - cz);
        if (distance > reach) continue;
        this.sphere.center.set(centerX, 0, centerZ);
        this.sphere.radius = TERRAIN_TILE * 0.71 + 60;
        // Near tiles are built even behind the camera, so turning around never opens a hole.
        if (distance > 900 && !frustum.intersectsSphere(this.sphere)) continue;
        this.wanted.push({ tx, ty, distance });
      }
    }
    this.wanted.sort((a, b) => a.distance - b.distance);
    for (const { tx, ty } of this.wanted) {
      if (tileOnGrid(tx, ty)) {
        if (performance.now() - started > budgetMs && this.tiles.size > 0) continue;
        const before = performance.now();
        this.place(tx, ty, (geometry) => fillGeometry(geometry, tx, ty, this.grid));
        this.stats.buildMs += performance.now() - before;
      } else if (this.waiting.size < 4) {
        this.ask({ id: this.nextId++, tx, ty });
        this.waiting.add(keyOf(tx, ty));
      }
    }

    for (const [key, mesh] of this.tiles) {
      if (Math.hypot(mesh.userData.cx - cx, mesh.userData.cz - cz) > reach * 1.35) {
        mesh.removeFromParent();
        this.pool.push(mesh.geometry);
        this.tiles.delete(key);
        this.recount();
      }
    }

    this.stats.pending = this.waiting.size + this.wanted.length;
  }

  /** Takes a geometry from the pool (or makes one), lets `fill` write it, and shows it. */
  private place(tx: number, ty: number, fill: (geometry: THREE.BufferGeometry) => void): void {
    const key = keyOf(tx, ty);
    const previous = this.tiles.get(key);
    if (previous) {
      previous.removeFromParent();
      this.pool.push(previous.geometry);
      this.tiles.delete(key);
    }
    const geometry = this.pool.pop() ?? this.blank();
    fill(geometry);
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.name = `terrain-${tx}-${ty}`;
    mesh.matrixAutoUpdate = false;
    mesh.userData.cx = tx * TERRAIN_TILE + TERRAIN_TILE / 2;
    mesh.userData.cz = ty * TERRAIN_TILE + TERRAIN_TILE / 2;
    this.group.add(mesh);
    this.tiles.set(key, mesh);
    this.recount();
  }

  private blank(): THREE.BufferGeometry {
    const arrays = tileArrays();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(arrays.positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(arrays.normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(arrays.colors, 3));
    geometry.setAttribute('aMap', new THREE.BufferAttribute(new Float32Array(TILE_VERTICES).fill(1), 1));
    geometry.setIndex(this.index);
    return geometry;
  }

  private recount(): void {
    let triangles = 0;
    for (const child of this.group.children) triangles += ((child as THREE.Mesh).geometry.index?.count ?? 0) / 3;
    this.stats.tiles = this.tiles.size;
    this.stats.triangles = triangles;
  }
}

function arraysOf(geometry: THREE.BufferGeometry): TileArrays {
  return {
    positions: geometry.getAttribute('position').array as Float32Array,
    normals: geometry.getAttribute('normal').array as Float32Array,
    colors: geometry.getAttribute('color').array as Float32Array,
  };
}

function touched(geometry: THREE.BufferGeometry): void {
  geometry.getAttribute('position').needsUpdate = true;
  geometry.getAttribute('normal').needsUpdate = true;
  geometry.getAttribute('color').needsUpdate = true;
  geometry.computeBoundingSphere();
}

function fillGeometry(geometry: THREE.BufferGeometry, tx: number, ty: number, grid: WorldGrid): void {
  fillTile(tx, ty, arraysOf(geometry), grid);
  touched(geometry);
}

function copyInto(geometry: THREE.BufferGeometry, data: TerrainData): void {
  const arrays = arraysOf(geometry);
  arrays.positions.set(data.positions);
  arrays.normals.set(data.normals);
  arrays.colors.set(data.colors);
  touched(geometry);
}

function geometryOf(data: TerrainData): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute('aMap', new THREE.BufferAttribute(data.maps, 1));
  geometry.setIndex(new THREE.BufferAttribute(data.index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
