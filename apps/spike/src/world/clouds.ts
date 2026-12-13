import * as THREE from 'three';
import { CLOUD, cloudLayout, cloudShadowMap, nearestCopy, sampleShadow, type Cloud } from './cloud-data';

/**
 * The clouds: low "maquete" cumulus that drift with the wind (world/cloud-data.ts
 * has where they are), and their shadows running over the land.
 *
 * The shadow is one texture lookup in every lit material: the pixel's world
 * position, moved up along the sun to the cloud base, reads the shadow map
 * that drifts with the clouds. Only the sun's light is taken; the sky's fill stays.
 */

/** Shared by every lit material; `Clouds.update` moves them. */
export const CLOUD_UNIFORMS = {
  uCloudMap: { value: null as THREE.Texture | null },
  /** How far the clouds have drifted, wrapped into the tile. */
  uCloudDrift: { value: new THREE.Vector2() },
  /** The sun's slant: how far a shadow lands from under its cloud per metre of height. */
  uCloudSun: { value: new THREE.Vector2() },
  uCloudBase: { value: 0 },
  uCloudPeriod: { value: CLOUD.period as number },
  /** 0 with no clouds; up to `CLOUD.shade`. */
  uCloudShade: { value: 0 },
};

const LIT = /varying vec3 vViewPosition|lights_(lambert|phong|toon|physical)_pars_fragment/;

/**
 * Teaches a lit material the cloud shadows. Every material gets it through
 * `installCloudShadows`; one that sets its own `onBeforeCompile` calls this too.
 * A material with `userData.cloudShadow === false` (the cabin's, the clouds') is left alone.
 */
export function cloudShadow(shader: THREE.WebGLProgramParametersWithUniforms, material: THREE.Material): void {
  if (material.userData.cloudShadow === false) return;
  if (!shader.fragmentShader.includes('#include <lights_fragment_end>') || !LIT.test(shader.fragmentShader)) return;
  Object.assign(shader.uniforms, CLOUD_UNIFORMS);
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
uniform sampler2D uCloudMap;
uniform vec2 uCloudDrift;
uniform vec2 uCloudSun;
uniform float uCloudBase;
uniform float uCloudPeriod;
uniform float uCloudShade;`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
if (uCloudShade > 0.0) {
  // The view-space point back into the world: the view matrix's rotation is orthonormal.
  vec3 cloudWorld = cameraPosition + transpose(mat3(viewMatrix)) * (-vViewPosition);
  vec2 cloudAt = cloudWorld.xz + uCloudSun * max(uCloudBase - cloudWorld.y, 0.0) - uCloudDrift;
  float cloudDark = texture2D(uCloudMap, cloudAt / uCloudPeriod).r * uCloudShade;
  reflectedLight.directDiffuse *= 1.0 - cloudDark;
  reflectedLight.directSpecular *= 1.0 - cloudDark;
}`,
    );
}

/** Every material without its own `onBeforeCompile` gets the shadows. */
export function installCloudShadows(): void {
  THREE.Material.prototype.onBeforeCompile = function (this: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms) {
    cloudShadow(shader, this);
  };
}

/** Marks every material under an object as outside the world (the cabin): no cloud shadow on it. */
export function noCloudShadow(root: THREE.Object3D): void {
  root.traverse((object) => {
    const material = (object as THREE.Mesh).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      m.userData.cloudShadow = false;
      m.customProgramCacheKey = () => `brasas-no-cloud-${m.type}`;
    }
  });
}

export class Clouds {
  readonly mesh: THREE.InstancedMesh;
  clouds: readonly Cloud[];
  private map: Uint8Array;
  private readonly texture: THREE.DataTexture;
  /** Room for the cloudiest day's puffs. */
  private readonly capacity: number;
  private readonly drift = new THREE.Vector2();
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly position = new THREE.Vector3();
  private readonly turns: number[] = [];
  readonly base: number;
  /** Where each cloud's puffs start among the instances. */
  private firstPuff: number[] = [];
  private dark: number[] = [];
  private readonly tint = new THREE.Color();

  /** `ground`: the airstrip's height; the base is `CLOUD.base` above it. `windFrom`: the trails of small clouds lie downwind of it. */
  constructor(sunDirection: THREE.Vector3, ground: number, windFrom: number, seed = 1986) {
    this.base = ground + CLOUD.base;
    this.clouds = cloudLayout(seed, windFrom);
    this.map = cloudShadowMap(this.clouds);
    const texture = new THREE.DataTexture(this.map, CLOUD.map, CLOUD.map, THREE.RedFormat, THREE.UnsignedByteType);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    this.texture = texture;
    CLOUD_UNIFORMS.uCloudMap.value = texture;
    CLOUD_UNIFORMS.uCloudBase.value = this.base;
    CLOUD_UNIFORMS.uCloudShade.value = CLOUD.shade;
    this.setSun(sunDirection);

    // White on the sunny side, a cool grey belly: the sky's fill from below is the ground's brown, so lift it.
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xa3acb8, emissiveIntensity: 0.8, flatShading: true });
    material.userData.cloudShadow = false;
    // A raining cloud darkens all through: its glow too, not only the sunlit side (the instance colour).
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
#ifdef USE_INSTANCING_COLOR
totalEmissiveRadiance *= vColor;
#endif`,
      );
    };
    material.customProgramCacheKey = () => 'brasas-cloud';
    const puffs = this.clouds.reduce((sum, cloud) => sum + cloud.puffs.length, 0);
    // The cloudiest sky (world/weather.ts: cover up to about 1.4) must fit.
    this.capacity = Math.max(puffs, Math.ceil(puffs * Clouds.MOST_COVER * 1.15));
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), material, this.capacity);
    this.mesh.count = puffs;
    this.mesh.name = 'clouds';
    this.mesh.frustumCulled = false;
    let first = 0;
    for (const cloud of this.clouds) {
      this.firstPuff.push(first);
      this.dark.push(0);
      first += cloud.puffs.length;
    }
    for (let i = 0; i < this.capacity; i++) this.mesh.setColorAt(i, this.tint.setRGB(1, 1, 1));
    let s = seed;
    for (let i = 0; i < this.capacity; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      this.turns.push((s / 4294967296) * Math.PI * 2);
    }
  }

  static readonly MOST_COVER = 1.4;

  /**
   * A new day's sky (world/weather.ts): another layout, its families' trails
   * lying down the day's wind, and `cover` times the usual families (0.3 a
   * clear day, 1.35 an overcast one). The drift carries on.
   */
  setDay(seed: number, windFrom: number, cover: number): void {
    const share = Math.min(Clouds.MOST_COVER, Math.max(0.1, cover));
    let clouds = cloudLayout(seed, windFrom, Math.round(CLOUD.families * share), CLOUD.period, Math.round(CLOUD.loose * Math.min(1.2, 0.4 + 0.6 * share)));
    let puffs = 0;
    clouds = clouds.filter((cloud) => (puffs + cloud.puffs.length <= this.capacity ? ((puffs += cloud.puffs.length), true) : false));
    this.clouds = clouds;
    this.map = cloudShadowMap(clouds);
    this.texture.image.data = this.map;
    this.texture.needsUpdate = true;
    this.firstPuff = [];
    this.dark = [];
    let first = 0;
    for (const cloud of clouds) {
      this.firstPuff.push(first);
      this.dark.push(0);
      first += cloud.puffs.length;
    }
    this.mesh.count = puffs;
    for (let i = 0; i < puffs; i++) this.mesh.setColorAt(i, this.tint.setRGB(1, 1, 1));
    this.mesh.instanceColor!.needsUpdate = true;
  }

  setSun(sunDirection: THREE.Vector3): void {
    const y = Math.max(sunDirection.y, 0.15);
    CLOUD_UNIFORMS.uCloudSun.value.set(sunDirection.x / y, sunDirection.z / y);
  }

  /** Drifts with the wind (m/s, the way it blows) and keeps the copy of each cloud nearest the camera. */
  update(dt: number, wind: { x: number; z: number }, camera: THREE.Vector3): void {
    const P = CLOUD.period;
    this.drift.x = (((this.drift.x + wind.x * CLOUD.windFactor * dt) % P) + P) % P;
    this.drift.y = (((this.drift.y + wind.z * CLOUD.windFactor * dt) % P) + P) % P;
    CLOUD_UNIFORMS.uCloudDrift.value.copy(this.drift);
    const half = P / 2;
    let index = 0;
    for (const cloud of this.clouds) {
      const x = nearestCopy(cloud.x + this.drift.x, camera.x, P);
      const z = nearestCopy(cloud.z + this.drift.y, camera.z, P);
      // Near the tile's edge, far in the haze, a cloud melts away instead of jumping to the other side.
      const far = Math.max(Math.abs(x - camera.x), Math.abs(z - camera.z));
      const fade = Math.min(1, Math.max(0, (half - far) / 700));
      for (const puff of cloud.puffs) {
        const grow = fade * fade * (3 - 2 * fade);
        this.position.set(x + puff.x, this.base + puff.y, z + puff.z);
        this.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, this.turns[index]!);
        this.scale.set(puff.r * grow + 0.001, puff.h * grow + 0.001, puff.r * grow + 0.001);
        this.matrix.compose(this.position, this.quaternion, this.scale);
        this.mesh.setMatrixAt(index++, this.matrix);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** A cloud's centre, the copy nearest a point. */
  centre(index: number, near: { x: number; z: number }, out = new THREE.Vector2()): THREE.Vector2 {
    const cloud = this.clouds[index]!;
    return out.set(nearestCopy(cloud.x + this.drift.x, near.x, CLOUD.period), nearestCopy(cloud.z + this.drift.y, near.z, CLOUD.period));
  }

  /** Darkens a cloud as it rains, 0 white .. 1 a slate-grey storm cloud. */
  setDark(index: number, amount: number): void {
    if (Math.abs(this.dark[index]! - amount) < 0.01) return;
    this.dark[index] = amount;
    this.tint.setRGB(1, 1, 1).lerp(new THREE.Color(0x4f5862), amount);
    const first = this.firstPuff[index]!;
    for (let i = 0; i < this.clouds[index]!.puffs.length; i++) this.mesh.setColorAt(first + i, this.tint);
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** How much of the sun a cloud takes at a point, 0..`CLOUD.shade`: the same as the shader's. */
  shadeAt(x: number, y: number, z: number): number {
    const sun = CLOUD_UNIFORMS.uCloudSun.value;
    const up = Math.max(this.base - y, 0);
    const u = x + sun.x * up - this.drift.x;
    const v = z + sun.y * up - this.drift.y;
    return sampleShadow(this.map, CLOUD.map, CLOUD.period, u, v) * CLOUD_UNIFORMS.uCloudShade.value;
  }
}

installCloudShadows();
