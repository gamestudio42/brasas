import * as THREE from 'three';

/**
 * The airframe's paint and wear, in code: the GLB and its palette texture
 * stay as they are (the model is other work). Its one material learns, in its
 * shader, the Carcará Seriema 260's scheme from the owner's reference
 * (art-hud/aviao-4-fases-ref.png), matched to the panel's colours: olive
 * green, a broad cream band down the fuselage, a cream cowl and cream upper
 * wing, green tips, one cream band on the fin, orange propeller tips. The scheme is
 * drawn by masks on the position in the aircraft's own frame, over the
 * texels that are paint (glass, tyres and black parts keep theirs).
 *
 * Over it, the wear, one uniform from 0 (new) to 1 (the aircraft as bought):
 * the paint fades, rust grows from the panel seams, the rivets and the
 * edges and runs down, and at the worst grey sheet patches are riveted over
 * the holes. It reads the same on every part, because the masks and the
 * noise are in the aircraft's frame (the root's inverse, set each frame by
 * `wearFrame`), not in each node's own.
 *
 * And the worn engine's smoke: dark puffs out of the exhaust now and then,
 * one instanced mesh of a few dozen low-poly puffs.
 */

/** The wear every patched material reads, 0..1. */
export const wear = { value: 0 };
/** The aircraft's root, inverted: model space to the aircraft's frame. */
const rootInverse = { value: new THREE.Matrix4() };

/** Once a frame, after the aircraft has moved: where its frame is. */
export function wearFrame(root: THREE.Object3D): void {
  rootInverse.value.copy(root.matrixWorld).invert();
}

/**
 * Another aircraft's own paint frame and wear (a parked plane, Dona Dulce's in the air): the
 * shared ones are the player's, and a scheme masked in his frame painted the others wrong.
 */
export interface OwnWear {
  root: { value: THREE.Matrix4 };
  wear: { value: number };
}
export const ownWear = (value = 0): OwnWear => ({ root: { value: new THREE.Matrix4() }, wear: { value } });
/** An own frame, once it has moved: `root` is the aircraft's group (its matrixWorld up to date). */
export function ownWearFrame(own: OwnWear, root: THREE.Object3D): void {
  own.root.value.copy(root.matrixWorld).invert();
}

const PATCHED = new WeakSet<THREE.Material>();

/** A colour of the scheme, as the shader wants it (linear). */
const lin = (hex: string): string => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

/**
 * Teaches a material the paint and the wear. Lambert, Phong or Standard: all
 * have the `map_fragment` chunk, after which the texel's colour is in
 * `diffuseColor`.
 */
/** `scheme`: paint the Seriema's scheme over it (the Anu and the Tuiuiú come painted, and only wear). */
export function wearMaterial(material: THREE.Material, scheme = true, own?: OwnWear): void {
  if (PATCHED.has(material)) return;
  PATCHED.add(material);
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.uWear = own?.wear ?? wear;
    shader.uniforms.uWearRoot = own?.root ?? rootInverse;
    shader.uniforms.uScheme = { value: scheme ? 1 : 0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uWearRoot;\nvarying vec3 vWearPos;\nvarying vec3 vWearN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWearPos = (uWearRoot * modelMatrix * vec4(transformed, 1.0)).xyz;\nvWearN = normalize(mat3(uWearRoot) * mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uWear;
uniform float uScheme;
varying vec3 vWearPos;
varying vec3 vWearN;
float wearHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wearNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(wearHash(i), wearHash(i + vec3(1, 0, 0)), f.x), mix(wearHash(i + vec3(0, 1, 0)), wearHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(wearHash(i + vec3(0, 0, 1)), wearHash(i + vec3(1, 0, 1)), f.x), mix(wearHash(i + vec3(0, 1, 1)), wearHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec3 texel = diffuseColor.rgb;
  float hi = max(texel.r, max(texel.g, texel.b));
  float lo = min(texel.r, min(texel.g, texel.b));
  // What is not paint: the glass (blue), the black parts and tyres, the bare metal (a light grey).
  bool glass = texel.b > texel.r * 1.6 && texel.b > 0.15;
  bool black = hi < 0.015;
  bool metal = hi - lo < 0.06 && hi > 0.3 && hi < 0.6;
  vec3 p = vWearPos;
  vec3 n = normalize(vWearN);
  float ax = abs(p.x);
  if (uScheme > 0.5 && !glass && !black && !metal) {
    // The scheme. Olive green over all...
    vec3 olive = ${lin('#5f6b35')};
    vec3 cream = ${lin('#e6cf9a')};
    vec3 colour = olive;
    bool wing = ax > 0.7 && p.z > -3.0 && p.z < 1.6 && p.y < 0.5;
    bool tail = p.z < -3.95;
    // ...a broad cream band down the fuselage, from the cowl to the tail,
    if (!wing && !tail && p.y > 0.08 && p.y < 0.42) colour = cream;
    if (tail && ax < 0.12 && p.y > 0.12 && p.y < 0.36) colour = cream;
    // the cowl cream,
    if (!wing && p.z > 1.2 && p.z < 2.4) colour = cream;
    // the wing cream on top, green at the tips,
    if (wing && n.y > 0.3) colour = cream;
    if (wing && ax > 5.2) colour = olive;
    // the tailplane cream with green tips, the fin and rudder with one band,
    if (tail && ax > 0.15 && p.y < 0.75) colour = ax > 1.45 ? olive : cream;
    if (tail && ax < 0.15 && p.y > 0.7) colour = p.y > 1.05 && p.y < 1.5 ? cream : olive;
    // and the propeller's tips orange.
    float hub = length(p.xy - vec2(0.0, 0.18));
    if (p.z > 1.91 && hub > 0.85) colour = ${lin('#e08a1e')};
    if (p.z > 1.91 && hub <= 0.85 && hub > 0.25) colour = texel;
    diffuseColor.rgb = colour;
  }
  if (uWear > 0.0 && !glass) {
    vec3 paint = diffuseColor.rgb;
    float light = dot(paint, vec3(0.299, 0.587, 0.114));
    // The sun's fade: the paint toward a chalky, duller tone.
    paint = mix(paint, vec3(light) * vec3(1.05, 1.0, 0.9) + 0.02, 0.4 * uWear);
    // Seams and rivets: panel lines every 0.8 m along, 0.6 m round, rivets on them.
    vec3 cell = p * vec3(1.6, 1.6, 1.25);
    vec3 seam = abs(fract(cell) - 0.5);
    float onSeam = 1.0 - smoothstep(0.0, 0.06, 0.5 - max(seam.x, seam.z));
    float rivet = onSeam * step(0.6, fract((p.x + p.y + p.z) * 8.0));
    // Rust: noise, thicker on the seams, the rivets and the edges facing
    // forward and down, running down in streaks; more of it the more worn.
    float blot = wearNoise(p * 3.1) * 0.65 + wearNoise(p * 9.0) * 0.35;
    float streak = wearNoise(vec3(p.x * 7.0, p.y * 0.9, p.z * 7.0));
    float edge = clamp(-n.y * 0.5 + max(n.z, 0.0) * 0.3, 0.0, 1.0);
    float rustAmount = blot + onSeam * 0.25 + rivet * 0.35 + edge * 0.2 + (streak - 0.5) * 0.35;
    float rustLine = 1.25 - 0.85 * uWear;
    float rust = smoothstep(rustLine, rustLine + 0.08, rustAmount);
    // Mostly the dark rust, the light one in flecks; over the cream it comes
    // out paler, so a ghost of the bands shows through even at the worst.
    vec3 rustColour = mix(${lin('#8e4a22')}, ${lin('#b8662e')}, smoothstep(0.55, 0.85, wearNoise(p * 5.0 + 7.0)));
    rustColour *= mix(0.7, 1.15, clamp(light * 1.6, 0.0, 1.0));
    paint = mix(paint, rustColour, rust * 0.9);
    // At the worst, grey sheet patches riveted over the holes, on the fuselage.
    if (uWear > 0.8 && ax < 0.75) {
      vec3 sheet = floor(p * vec3(2.2, 2.6, 1.4));
      if (wearHash(sheet + 3.0) > 0.86) {
        vec3 inSheet = abs(fract(p * vec3(2.2, 2.6, 1.4)) - 0.5);
        bool border = max(inSheet.y, inSheet.z) > 0.42;
        paint = border && fract((p.y + p.z) * 14.0) < 0.35 ? ${lin('#3a3632')} : ${lin('#8a8c86')};
      }
    }
    diffuseColor.rgb = paint;
  }
}`,
      );
  };
  material.needsUpdate = true;
}

/** Every material under the object, taught the wear. */
export function wearObject(object: THREE.Object3D, scheme = true, own?: OwnWear): void {
  object.traverse((child) => {
    const material = (child as THREE.Mesh).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) wearMaterial(m, scheme, own);
  });
}

const PUFFS = 40;
/** Where the exhaust is, in the model's frame: low on the cowl's right side (the pilot's right is -X). */
const EXHAUST = new THREE.Vector3(-0.56, -0.22, 0.9);
const LIFE = 1.4;

/**
 * The worn engine's smoke: bursts of dark puffs, a burst every few seconds,
 * left in the air behind the aircraft, growing and rising a little with the
 * wind, then shrinking away. One draw call; nothing when it is off.
 */
export class ExhaustSmoke {
  readonly mesh: THREE.InstancedMesh;
  enabled = false;
  private readonly puffs: { x: number; y: number; z: number; age: number; size: number }[] = [];
  private next = 0;
  private burst = 0;
  private time = 0;
  private emit = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly at = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  constructor() {
    const material = new THREE.MeshLambertMaterial({ color: 0x45403a, flatShading: true });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), material, PUFFS);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let index = 0; index < PUFFS; index += 1) this.puffs.push({ x: 0, y: 0, z: 0, age: LIFE, size: 1 });
  }

  private seed = 1986;
  /** 0..1, from the seed (a small LCG). */
  private random(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** In a burst now: the engine coughs (game/audio.ts). */
  get coughing(): boolean {
    return this.enabled && this.burst > 0;
  }

  update(dt: number, model: THREE.Object3D, wind: { x: number; z: number }): void {
    this.time += dt;
    if (this.enabled && this.time >= this.next) {
      // A cough: a burst of 0.3 to 0.9 s, then quiet for 2.5 to 7 s; the times from a
      // fixed seed, so a flight coughs the same way each time. It starts with a bang:
      // a fat dark puff out of the pipe as the exhaust pops (game/audio.ts).
      this.burst = 0.3 + this.random() * 0.6;
      this.next = this.time + this.burst + 2.5 + this.random() * 4.5;
      this.at.copy(EXHAUST).applyMatrix4(model.matrixWorld);
      for (let k = 0; k < 4; k += 1) {
        const puff = this.puffs.find((p) => p.age >= LIFE);
        if (!puff) break;
        puff.x = this.at.x + (this.random() - 0.5) * 0.5;
        puff.y = this.at.y + (this.random() - 0.5) * 0.3;
        puff.z = this.at.z + (this.random() - 0.5) * 0.5;
        puff.age = 0;
        puff.size = 1.0 + this.random() * 0.5;
      }
    }
    if (this.enabled && this.burst > 0) {
      this.burst -= dt;
      this.emit += dt;
      while (this.emit > 0.03) {
        this.emit -= 0.03;
        const puff = this.puffs.find((p) => p.age >= LIFE);
        if (!puff) break;
        this.at.copy(EXHAUST).applyMatrix4(model.matrixWorld);
        puff.x = this.at.x + (Math.random() - 0.5) * 0.2;
        puff.y = this.at.y;
        puff.z = this.at.z + (Math.random() - 0.5) * 0.2;
        puff.age = 0;
        puff.size = 0.45 + Math.random() * 0.45;
      }
    }
    let count = 0;
    for (const puff of this.puffs) {
      if (puff.age >= LIFE) continue;
      puff.age += dt;
      if (puff.age >= LIFE) continue;
      puff.x += wind.x * dt;
      puff.z += wind.z * dt;
      puff.y += 0.6 * dt;
      const t = puff.age / LIFE;
      // Grows fast, then shrinks away: no transparency, so it fades by size.
      const size = puff.size * (0.35 + 1.6 * Math.sqrt(t)) * (1 - t * t);
      this.scale.setScalar(size);
      this.turn.setFromAxisAngle(this.at.set(0.3, 1, 0.2).normalize(), puff.size * 9 + t);
      this.matrix.compose(this.at.set(puff.x, puff.y, puff.z), this.turn, this.scale);
      this.mesh.setMatrixAt(count, this.matrix);
      count += 1;
    }
    this.mesh.count = count;
    if (count > 0) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** The cabin, in the model's frame: over the pilot's seat, where the canopy's vents are. */
const CABIN = new THREE.Vector3(0, 1.0, 0.1);
const WISP_LIFE = 2.2;

/**
 * 16:20 and still in the air: a pale wisp out of the cabin, the end of the
 * day's shift (a gag the owner asked for, only hinted at: never named). A
 * puff every few tenths of a second while it is on; one draw call.
 */
export class CabinSmoke {
  readonly mesh: THREE.InstancedMesh;
  enabled = false;
  private readonly puffs: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; size: number }[] = [];
  private emit = 0;
  /** Where the cabin was a frame ago: its speed, which a new wisp keeps for a moment. */
  private readonly last = new THREE.Vector3();
  private hasLast = false;
  private readonly velocity = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();
  private readonly at = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  constructor() {
    const material = new THREE.MeshLambertMaterial({ color: 0xd8d2c4, flatShading: true });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.4, 0), material, PUFFS);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let index = 0; index < PUFFS; index += 1) this.puffs.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: WISP_LIFE, size: 1 });
  }

  update(dt: number, model: THREE.Object3D, wind: { x: number; z: number }): void {
    // The cabin's speed: a wisp leaves with most of it, so it trails just behind the
    // canopy where the pilot (and the chase camera) can see it, instead of far back.
    this.at.copy(CABIN).applyMatrix4(model.matrixWorld);
    if (this.hasLast && dt > 0) this.velocity.copy(this.at).sub(this.last).divideScalar(dt);
    else this.velocity.set(0, 0, 0);
    if (this.velocity.length() > 120) this.velocity.set(0, 0, 0);
    this.last.copy(this.at);
    this.hasLast = true;
    if (this.enabled) {
      this.emit += dt;
      while (this.emit > 0.08) {
        this.emit -= 0.08;
        const puff = this.puffs.find((p) => p.age >= WISP_LIFE);
        if (!puff) break;
        this.at.copy(CABIN).applyMatrix4(model.matrixWorld);
        puff.x = this.at.x + (Math.random() - 0.5) * 0.3;
        puff.y = this.at.y;
        puff.z = this.at.z + (Math.random() - 0.5) * 0.3;
        puff.vx = this.velocity.x * 0.9;
        puff.vy = this.velocity.y * 0.9;
        puff.vz = this.velocity.z * 0.9;
        puff.age = 0;
        puff.size = 0.5 + Math.random() * 0.4;
      }
    }
    let count = 0;
    for (const puff of this.puffs) {
      if (puff.age >= WISP_LIFE) continue;
      puff.age += dt;
      if (puff.age >= WISP_LIFE) continue;
      // The aircraft's speed fades fast (the air stops it); the wind and the rise stay.
      const keep = Math.exp(-dt * 1.5);
      puff.vx *= keep;
      puff.vy *= keep;
      puff.vz *= keep;
      puff.x += (puff.vx + wind.x) * dt;
      puff.z += (puff.vz + wind.z) * dt;
      puff.y += (puff.vy + 0.8) * dt;
      const t = puff.age / WISP_LIFE;
      const size = puff.size * (0.4 + 1.4 * Math.sqrt(t)) * (1 - t * t);
      this.scale.setScalar(size);
      this.turn.setFromAxisAngle(this.at.set(0.2, 1, 0.3).normalize(), puff.size * 7 + t);
      this.matrix.compose(this.at.set(puff.x, puff.y, puff.z), this.turn, this.scale);
      this.mesh.setMatrixAt(count, this.matrix);
      count += 1;
    }
    this.mesh.count = count;
    if (count > 0) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
