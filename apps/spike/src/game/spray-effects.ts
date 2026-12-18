import * as THREE from 'three';
import { BOOM_HALF_SPAN, CROP_ABOVE, DRAG_TIME, EJECT_DOWN, EJECT_OUT, SETTLE, doseAcross, landingOf, nozzled, swathAt, type Landing, type Swath } from './drift';

/**
 * What the pass looks like: the product leaving the boom and the mist it
 * leaves over the crop.
 *
 * Both are one `THREE.Points` each, over a fixed pool: a particle is written
 * once, where and when it is born, and the vertex shader moves, grows and
 * fades it from its age. Nothing is allocated per frame and nothing is moved
 * on the CPU; a frame writes only the few particles born in it. The sprites
 * are drawn into the pixel look's low-resolution target as soft discs in two
 * or three tones, so they read as pixel art, not as photographic smoke.
 *
 * The smoke: from the nozzles along the boom, at the aircraft's speed; the
 * air brakes it gradually, so it carries on after the aircraft and falls in a
 * curve, widening and drifting with the wind. Where it reaches the crop it
 * stops falling, spreads out sideways and thins away there, low, into the
 * mist, over about seven seconds; flown high, it thins away in the air.
 *
 * The mist: where the product lands, a row of low, faint puffs across the
 * swath, laid every few metres of the pass. Each appears 0.3 s before the
 * smoke above it lands, already half dense and the swath's width, and fills
 * out over one to two seconds. Their density
 * follows a patchy noise and the outer ones wander, so the edges are ragged
 * and some of the swath is thick and some nearly clear. They sit a couple of
 * metres over the crop, drift slowly downwind, stay clear through the return
 * turn and the next pass, and then thin away.
 */

/** The boom in the aircraft's frame: its span, under and behind the wing. */
const BOOM_Y = -1.1;
const BOOM_Z = -1.6;

const SMOKE_RATE = 360; // particles per second, across the boom
/** A particle lives this long, give or take a quarter. */
const SMOKE_LIFE = 7;
/** Room for every particle alive at once (rate × longest life), with a margin. */
const SMOKE_POOL = Math.ceil(SMOKE_RATE * SMOKE_LIFE * 1.25 * 1.15);

const MIST_SPACING = 6; // metres of pass between rows
const MIST_ACROSS = 6; // puffs across the swath
/**
 * How long the mist stays clear before it starts to thin, s. A hard return
 * turn at working height takes the instructor 12-13 s; back over the start
 * of the last pass of a 600 m field is about 32 s. It thins slowly (a
 * smoothstep over the rest of its life), so at 32 s it is still most of it;
 * fainter than it was (the owner, 12/12: fainter, and lasting 60-90 s).
 */
const MIST_CLEAR = 24;
/** Then it thins away over this long, s, drifting off with the wind: 60 to 90 s in all (each puff its own, 0.8-1.2 of MIST_LIFE). */
const MIST_FADE = 51;
const MIST_LIFE = MIST_CLEAR + MIST_FADE;
const MIST_LONGEST = MIST_LIFE * 1.2;
/** Room for a whole life of continuous spraying at 65 m/s, with a margin. */
const MIST_POOL = Math.ceil((65 / MIST_SPACING) * MIST_ACROSS * MIST_LONGEST * 1.1);
/** The mist starts this long before the smoke touches down, s. */
const MIST_LEAD = 0.3;
/** Patches of mist this size, m: some thick, some nearly clear. */
const MIST_PATCH = 22;

const smokeVertex = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform vec3 uWind;
attribute float aBirth;
attribute vec3 aVelocity;
attribute float aGround;
attribute float aSeed;
varying float vAlpha;
varying float vTone;
void main() {
  float age = uTime - aBirth;
  float life = ${SMOKE_LIFE.toFixed(2)} * (0.75 + 0.5 * aSeed);
  const float drag = ${(1 / DRAG_TIME).toFixed(4)};
  if (age < 0.0 || age > life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }
  // Linear drag toward the air's own motion (the wind, and settling under
  // gravity): the velocity eases from the aircraft's to that exponentially,
  // and the position is its exact integral, so the trail is an arc that
  // carries on, slows and bends down.
  vec3 settled = uWind + vec3(0.0, -${SETTLE.toFixed(3)}, 0.0);
  float braked = (1.0 - exp(-drag * age)) / drag;
  vec3 world = position + (aVelocity - settled) * braked + settled * age;
  // On the crop it stops falling and spreads out sideways where it landed,
  // low, and thins away there. How far under the crop the free fall would
  // be, over the settling speed, is about how long ago it landed.
  float crop = aGround + ${CROP_ABOVE.toFixed(2)};
  float landed = max(0.0, crop - world.y) / ${SETTLE.toFixed(3)};
  float spread = 1.0 - exp(-0.7 * landed);
  float angle = aSeed * 37.7;
  world.xz += vec2(cos(angle), sin(angle)) * (2.0 + 4.0 * fract(aSeed * 7.3)) * spread;
  // Landed, it no longer rides the wind at full speed: it creeps downwind, so
  // the smoke settles where the score marks the swath and only then drifts on.
  world.xz -= uWind.xz * 0.8 * landed;
  world.y = max(world.y, crop + 0.3 * spread);
  vec4 view = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * view;
  float t = age / life;
  // It swells quickly and then less and less, and thins slowly to nothing (ease-out both).
  float grown = 1.0 - (1.0 - t) * (1.0 - t);
  float size = (0.7 + 4.6 * grown * (0.8 + 0.4 * aSeed)) * (1.0 + 1.6 * spread);
  gl_PointSize = clamp(size * uScale / -view.z, 1.0, 40.0);
  float fade = 1.0 - smoothstep(0.25, 1.0, t);
  vAlpha = 0.17 * smoothstep(6.0, 18.0, -view.z) * fade * fade * smoothstep(0.0, 0.08, age);
  vTone = aSeed;
}
`;

const mistVertex = /* glsl */ `
uniform float uTime;
uniform float uMistLife;
uniform float uScale;
uniform vec3 uWind;
attribute float aBirth;
attribute float aSeed;
attribute float aDensity;
varying float vAlpha;
varying float vTone;
void main() {
  float age = uTime - aBirth;
  // A negative density: the puff is over water, where the product is gone in seconds.
  float water = step(aDensity, 0.0);
  float density = abs(aDensity);
  float life = ${MIST_LIFE.toFixed(1)} * uMistLife * (0.8 + 0.4 * fract(aSeed * 7.1)) * mix(1.0, 0.12, water);
  if (age < 0.0 || age > life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }
  // Born a moment before the smoke reaches it, already half there and the
  // swath's width, so the smoke touches down into it; it fills out over one
  // to two seconds (ease-out), then drifts slowly downwind and swells as it thins.
  float grow = 1.0 + fract(aSeed * 5.3);
  float g = clamp(age / grow, 0.0, 1.0);
  g = 1.0 - (1.0 - g) * (1.0 - g);
  // It creeps downwind, some puffs faster than others, so the mist stretches
  // along the wind, the whole of its life: it goes off with the drift as it thins.
  float creep = (0.06 + 0.2 * fract(aSeed * 3.7)) * age;
  vec3 world = position + uWind * creep + vec3(0.0, -0.6 * (1.0 - g) + 0.5 * sin(age * 0.3 + aSeed * 6.28), 0.0);
  vec4 view = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * view;
  float t = age / life;
  float size = (4.5 + 7.0 * aSeed) * (0.75 + 0.25 * g) * (1.0 + 0.5 * t) * (0.7 + 0.5 * density);
  gl_PointSize = clamp(size * uScale / -view.z, 1.0, 44.0);
  // Faint, and fainter close to the eye, so it never fogs the cockpit; clear
  // until the return pass, then thinning away.
  float near = smoothstep(15.0, 60.0, -view.z);
  float fade = 1.0 - smoothstep(${MIST_CLEAR.toFixed(1)} / ${MIST_LIFE.toFixed(1)}, 1.0, t);
  vAlpha = 0.09 * density * near * (0.45 + 0.55 * g) * fade;
  vTone = aSeed;
}
`;

/** A soft disc in a couple of flat tones: pixel-art smoke, not a gradient. */
const discFragment = /* glsl */ `
uniform vec3 uLight;
uniform vec3 uShade;
varying float vAlpha;
varying float vTone;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0 || vAlpha <= 0.001) discard;
  // Lit on top, shaded below, in two flat bands.
  vec3 colour = (p.y < 0.15 - vTone * 0.3) ? uLight : uShade;
  float edge = r > 0.55 ? 0.6 : 1.0;
  gl_FragColor = vec4(colour, vAlpha * edge);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Smooth value noise over the ground, 0..1, in patches of MIST_PATCH metres. */
function patchAt(x: number, z: number): number {
  const u = x / MIST_PATCH;
  const v = z / MIST_PATCH;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fu = u - i;
  const fv = v - j;
  const su = fu * fu * (3 - 2 * fu);
  const sv = fv * fv * (3 - 2 * fv);
  const a = cornerAt(i, j);
  const b = cornerAt(i + 1, j);
  const c = cornerAt(i, j + 1);
  const d = cornerAt(i + 1, j + 1);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

function cornerAt(i: number, j: number): number {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 0x100000000;
}

function pointsOf(
  pool: number,
  vertexShader: string,
  attributes: Record<string, number>,
  light: number,
  shade: number,
  uniforms: { uTime: { value: number }; uScale: { value: number }; uWind: { value: THREE.Vector3 } },
): THREE.Points {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pool * 3), 3).setUsage(THREE.DynamicDrawUsage));
  for (const [name, size] of Object.entries(attributes)) {
    const array = new Float32Array(pool * size);
    if (name === 'aBirth') array.fill(-1e6);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage));
  }
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms,
      uLight: { value: new THREE.Color(light) },
      uShade: { value: new THREE.Color(shade) },
    },
    vertexShader,
    fragmentShader: discFragment,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return points;
}

/** A ring over a pool: where the next particle goes, and which slots changed this frame. */
class Ring {
  next = 0;
  private first = -1;
  private count = 0;
  constructor(readonly size: number) {}

  take(): number {
    const slot = this.next;
    this.next = (this.next + 1) % this.size;
    if (this.first < 0) this.first = slot;
    this.count += 1;
    return slot;
  }

  /** Marks the slots written since the last flush for upload, and starts over. */
  flush(geometry: THREE.BufferGeometry): void {
    if (this.count === 0) return;
    const count = Math.min(this.size, this.count);
    for (const attribute of Object.values(geometry.attributes) as THREE.BufferAttribute[]) {
      attribute.clearUpdateRanges();
      const width = attribute.itemSize;
      const end = this.first + count;
      if (end <= this.size) {
        attribute.addUpdateRange(this.first * width, count * width);
      } else {
        attribute.addUpdateRange(this.first * width, (this.size - this.first) * width);
        attribute.addUpdateRange(0, (end - this.size) * width);
      }
      attribute.needsUpdate = true;
    }
    this.first = -1;
    this.count = 0;
  }
}

export class SprayEffects {
  readonly group = new THREE.Group();
  private readonly uniforms = {
    uTime: { value: 0 },
    uScale: { value: 400 },
    uWind: { value: new THREE.Vector3() },
    /** The share of its life the mist lasts: 1 in a wet morning, less in a dry noon (world/daylight.ts). */
    uMistLife: { value: 1 },
  };
  private readonly smoke: THREE.Points;
  private readonly mist: THREE.Points;
  private readonly smokeRing = new Ring(SMOKE_POOL);
  private readonly mistRing = new Ring(MIST_POOL);
  private smokeOwed = 0;
  private mistTravel = 0;
  private time = 0;
  private seed = 1;
  private readonly right = new THREE.Vector3();
  private readonly nozzle = new THREE.Vector3();
  private readonly lastMist = new THREE.Vector3();
  private hasLastMist = false;
  private readonly boomCentre = new THREE.Vector3();
  /**
   * Where this frame's product lands, from the middle of the boom (the drift
   * model in drift.ts). The coverage raster is painted from it, so the score,
   * the smoke and the mist agree.
   */
  readonly landing: Landing = { x: 0, z: 0, y: 0, t: 0 };
  /** The boom's height over the crop under it now, m. */
  height = 0;
  /** This frame's swath for that height and the wind (drift.ts, swathAt): the score lays it, the mist shows it. */
  readonly swath: Swath = swathAt(5);
  /** The nozzles on the boom (game/parts.ts): the swath's width and what the wind takes of it. */
  nozzles = { width: 1, drift: 1 };

  private readonly wind: { x: number; z: number };

  constructor(
    private readonly groundAt: (x: number, z: number) => number,
    wind: { x: number; z: number },
    /**
     * What the mist settles on over the ground: the canopy of a mata or a
     * cerrado (m over the ground), or the river's water. Without it, the ground.
     */
    private readonly surfaceAt: (x: number, z: number) => { lift: number; water: number | null } = () => ({ lift: 0, water: null }),
  ) {
    this.wind = wind;
    this.uniforms.uWind.value.set(wind.x, 0, wind.z);
    // The product's tones: a white mist lit by the sun, a cool grey in its shade.
    this.smoke = pointsOf(SMOKE_POOL, smokeVertex, { aBirth: 1, aVelocity: 3, aGround: 1, aSeed: 1 }, 0xf2f4ea, 0xc4ccc8, this.uniforms);
    this.mist = pointsOf(MIST_POOL, mistVertex, { aBirth: 1, aSeed: 1, aDensity: 1 }, 0xe9efe6, 0xc9d3d0, this.uniforms);
    this.smoke.name = 'spray-smoke';
    this.mist.name = 'spray-mist';
    this.group.add(this.mist, this.smoke);
  }

  private random(): number {
    // A small LCG: the effect needs variety, not a stream anyone replays.
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  /**
   * One frame. Works out where the product leaving the boom now will land
   * (`landing`), then lays the smoke and, there and then, the mist.
   */
  /** The share of its life the mist lasts, 0.3..1 (the pool holds no more than a whole life). */
  setMistLife(share: number): void {
    this.uniforms.uMistLife.value = Math.min(1, Math.max(0.3, share));
  }

  update(
    dt: number,
    spraying: boolean,
    position: THREE.Vector3,
    quaternion: THREE.Quaternion,
    velocity: THREE.Vector3,
    camera: THREE.PerspectiveCamera,
    viewHeight: number,
  ): void {
    this.time += dt;
    // The wind turns and gusts slowly: the smoke and the mist follow it as the drift does.
    this.uniforms.uWind.value.set(this.wind.x, 0, this.wind.z);
    this.uniforms.uTime.value = this.time;
    // With a view offset (the frame centred above the panel) the screen shows only part of the frustum.
    const shown = camera.view?.enabled ? camera.view.height / camera.view.fullHeight : 1;
    this.uniforms.uScale.value = viewHeight / (2 * Math.tan((camera.fov * Math.PI) / 360) * shown);

    this.boomCentre.set(0, BOOM_Y, BOOM_Z).applyQuaternion(quaternion).add(position);
    landingOf(this.boomCentre, velocity, this.wind, this.groundAt, this.landing);
    this.height = this.boomCentre.y - this.groundAt(this.boomCentre.x, this.boomCentre.z) - CROP_ABOVE;
    swathAt(this.height, Math.hypot(this.wind.x, this.wind.z), this.swath);
    nozzled(this.swath, this.nozzles);
    if (spraying) {
      this.emitSmoke(dt, position, quaternion, velocity);
      // Sprayed too high, what is left is too thin to show where it lands: it went with the wind.
      if (this.swath.kept > 0.05) this.emitMist(quaternion);
    } else {
      this.smokeOwed = 0;
      this.hasLastMist = false;
    }
    this.smokeRing.flush(this.smoke.geometry);
    this.mistRing.flush(this.mist.geometry);
  }

  private emitSmoke(dt: number, position: THREE.Vector3, quaternion: THREE.Quaternion, velocity: THREE.Vector3): void {
    const geometry = this.smoke.geometry;
    const positions = geometry.getAttribute('position').array as Float32Array;
    const births = geometry.getAttribute('aBirth').array as Float32Array;
    const velocities = geometry.getAttribute('aVelocity').array as Float32Array;
    const grounds = geometry.getAttribute('aGround').array as Float32Array;
    const seeds = geometry.getAttribute('aSeed').array as Float32Array;
    this.right.set(1, 0, 0).applyQuaternion(quaternion);
    this.smokeOwed += SMOKE_RATE * dt;
    const count = Math.min(SMOKE_POOL, Math.floor(this.smokeOwed));
    this.smokeOwed -= count;
    for (let index = 0; index < count; index += 1) {
      const slot = this.smokeRing.take();
      const across = (this.random() * 2 - 1) * BOOM_HALF_SPAN;
      this.nozzle.set(across, BOOM_Y, BOOM_Z).applyQuaternion(quaternion).add(position);
      // Born through the frame, not all at its end: the trail has no gaps at speed.
      const back = this.random() * dt;
      positions[slot * 3] = this.nozzle.x - velocity.x * back;
      positions[slot * 3 + 1] = this.nozzle.y - velocity.y * back;
      positions[slot * 3 + 2] = this.nozzle.z - velocity.z * back;
      births[slot] = this.time - back;
      // Leaves at the aircraft's speed, a little outward and down; the shader brakes it.
      const spread = (this.random() - 0.5) * 3;
      velocities[slot * 3] = velocity.x + this.right.x * (across * EJECT_OUT + spread);
      velocities[slot * 3 + 1] = velocity.y - EJECT_DOWN + (this.random() - 0.5) * 2;
      velocities[slot * 3 + 2] = velocity.z + this.right.z * (across * EJECT_OUT + spread);
      // It settles on the crop where the drift model lands it.
      grounds[slot] = this.landing.y - CROP_ABOVE;
      seeds[slot] = this.random();
    }
  }

  private emitMist(quaternion: THREE.Quaternion): void {
    const landing = this.landing;
    const position = this.boomCentre.set(landing.x, 0, landing.z);
    if (!this.hasLastMist) {
      this.lastMist.copy(position);
      this.hasLastMist = true;
      this.mistTravel = MIST_SPACING;
    }
    this.mistTravel += Math.hypot(position.x - this.lastMist.x, position.z - this.lastMist.z);
    this.lastMist.copy(position);
    if (this.mistTravel < MIST_SPACING) return;
    this.mistTravel = 0;
    const geometry = this.mist.geometry;
    const positions = geometry.getAttribute('position').array as Float32Array;
    const births = geometry.getAttribute('aBirth').array as Float32Array;
    const seeds = geometry.getAttribute('aSeed').array as Float32Array;
    const densities = geometry.getAttribute('aDensity').array as Float32Array;
    this.right.set(1, 0, 0).applyQuaternion(quaternion);
    this.right.y = 0;
    this.right.normalize();
    for (let index = 0; index < MIST_ACROSS; index += 1) {
      // Ragged edges: the outer puffs wander more, and some of the swath gets none.
      // Across the whole swath the score counts, edges included, as thick as its dose.
      const edge = Math.abs((index + 0.5) / MIST_ACROSS - 0.5) * 2;
      const swath = this.swath;
      const across = ((index + 0.5) / MIST_ACROSS - 0.5) * 2 * (swath.half + swath.ramp * 0.25) + (this.random() - 0.5) * (2 + 3 * edge);
      const x = landing.x + this.right.x * across + (this.random() - 0.5) * 5;
      const z = landing.z + this.right.z * across + (this.random() - 0.5) * 5;
      const density = Math.min(1.5, (patchAt(x, z) * 1.5 - 0.1 + (this.random() - 0.5) * 0.5) * (0.35 + 0.65 * Math.min(1.5, doseAcross(across, swath))) * Math.min(1, swath.kept * 1.4));
      if (density < 0.08) continue;
      const slot = this.mistRing.take();
      // On any ground, not only in the talhões: over the trees' tops, over the water.
      const surface = this.surfaceAt(x, z);
      const ground = surface.water ?? this.groundAt(x, z) + surface.lift;
      positions[slot * 3] = x;
      positions[slot * 3 + 1] = ground + 2.0 + this.random() * 1.4;
      positions[slot * 3 + 2] = z;
      // It appears where and when the smoke lands, not under the aircraft.
      // A little before the computed touchdown (the coverage is marked at it, by the caller).
      births[slot] = this.time + Math.max(0, landing.t - MIST_LEAD) + this.random() * 0.15;
      seeds[slot] = this.random();
      densities[slot] = surface.water === null ? density : -density;
    }
  }

  /** A new pass: the mist and the smoke are gone. */
  clear(): void {
    for (const points of [this.smoke, this.mist]) {
      const births = points.geometry.getAttribute('aBirth') as THREE.BufferAttribute;
      (births.array as Float32Array).fill(-1e6);
      births.clearUpdateRanges();
      births.needsUpdate = true;
    }
  }
}
