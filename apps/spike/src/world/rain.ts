import * as THREE from 'three';
import type { Clouds } from './clouds';
import { USUAL_SHOWERS, rainAround, showerStrength, showersFor, type Shower, type ShowerOdds } from './rain-data';

/**
 * The afternoon showers (world/rain-data.ts says which clouds and when): the
 * cloud darkens, and a grey curtain of falling streaks hangs under it to the
 * ground, drifting with it. `amount` is how hard it rains where the plane is.
 */
const CURTAINS = 3;

function streaks(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const c = canvas.getContext('2d')!;
  c.clearRect(0, 0, 64, 128);
  let s = 7;
  const rand = (): number => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  // Soft grey veil, and long thin streaks over it.
  c.fillStyle = 'rgba(200, 206, 212, 0.38)';
  c.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rand() * 64);
    const y = Math.floor(rand() * 128);
    const h = 10 + Math.floor(rand() * 26);
    c.fillStyle = `rgba(235, 240, 245, ${0.35 + rand() * 0.4})`;
    c.fillRect(x, y, 1, h);
    if (y + h > 128) c.fillRect(x, 0, 1, y + h - 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The curtain's look: the streaks, soft at the sides (where the eye looks along
 * the surface), thin at the top inside the cloud and frayed at the foot, so it
 * reads as falling rain and not as a glass tube.
 */
function curtainMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uMap: { value: null }, uOpacity: { value: 0 }, uColour: { value: new THREE.Color(0x9aa3aa) }, uRepeat: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() } },
    ]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying float vFacing;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z));
        vFacing = abs(dot(n, normalize(-mvPosition.xyz)));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec3 uColour;
      uniform vec2 uRepeat;
      uniform vec2 uOffset;
      varying vec2 vUv;
      varying float vFacing;
      void main() {
        vec4 streak = texture2D(uMap, vUv * uRepeat + uOffset);
        float side = smoothstep(0.05, 0.55, vFacing);
        float ends = smoothstep(1.0, 0.82, vUv.y) * (0.55 + 0.45 * smoothstep(0.0, 0.12, vUv.y));
        gl_FragColor = vec4(uColour * streak.rgb * 1.1, streak.a * uOpacity * side * ends);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  material.uniforms.uMap!.value = texture;
  return material;
}

export class Rain {
  readonly group = new THREE.Group();
  /** How hard it rains at the plane, 0..1. */
  amount = 0;
  /** How hard the hardest shower rains anywhere now, 0..1: the light dims a little with it. */
  storm = 0;
  showers: Shower[] = [];
  private day = -1;
  private odds: ShowerOdds = USUAL_SHOWERS;
  private readonly curtains: { mesh: THREE.Mesh; material: THREE.ShaderMaterial; texture: THREE.Texture }[] = [];
  private readonly at = new THREE.Vector2();

  constructor(
    private readonly clouds: Clouds,
    private readonly groundAt: (x: number, z: number) => number,
  ) {
    const geometry = new THREE.CylinderGeometry(1, 1.12, 1, 24, 1, true);
    geometry.translate(0, 0.5, 0);
    for (let i = 0; i < CURTAINS; i++) {
      const texture = streaks();
      const material = curtainMaterial(texture);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = 'chuva';
      mesh.visible = false;
      mesh.renderOrder = 2;
      // Its matrix is set by hand: scaled, and sheared so the foot trails downwind.
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.curtains.push({ mesh, material, texture });
    }
  }

  /** The season's odds for the day (world/weather.ts), after the sky changed: the showers are drawn again. */
  setOdds(odds: ShowerOdds): void {
    for (const shower of this.showers) if (shower.cloud < this.clouds.clouds.length) this.clouds.setDark(shower.cloud, 0);
    this.showers = [];
    this.odds = odds;
    this.day = -1;
  }

  /** The day's showers, and how hard it rains where they are and at the plane. */
  /** `wind` m/s, the way it blows: the rain leans with it, its foot carried downwind of the cloud. */
  update(dt: number, minute: number, day: number, plane: THREE.Vector3, wind: { x: number; z: number } = { x: 0, z: 0 }): void {
    if (day !== this.day) {
      for (const shower of this.showers) if (shower.cloud < this.clouds.clouds.length) this.clouds.setDark(shower.cloud, 0);
      this.day = day;
      this.showers = showersFor(day, this.clouds.clouds, this.odds).slice(0, CURTAINS);
    }
    this.amount = 0;
    this.storm = 0;
    this.showers.forEach((shower, index) => {
      const strength = showerStrength(shower, minute);
      // The cloud darkens a little before it rains, and stays grey a while after.
      const looming = showerStrength({ ...shower, start: shower.start - 15, end: shower.end + 10 }, minute);
      this.clouds.setDark(shower.cloud, 0.85 * looming);
      this.storm = Math.max(this.storm, strength);
      const curtain = this.curtains[index]!;
      curtain.mesh.visible = strength > 0.01;
      if (!curtain.mesh.visible) return;
      const centre = this.clouds.centre(shower.cloud, plane, this.at);
      const ground = this.groundAt(centre.x, centre.y) - 30;
      const top = this.clouds.base + 30;
      const height = Math.max(50, top - ground);
      // The drops take a minute or so to fall: the wind carries them, and the foot lands downwind (the tail).
      const lean = Math.min(0.6, 0.11 * Math.hypot(wind.x, wind.z));
      const speed = Math.hypot(wind.x, wind.z) || 1;
      const dx = (wind.x / speed) * lean * height;
      const dz = (wind.z / speed) * lean * height;
      const r = shower.radius;
      curtain.mesh.matrix.set(r, -dx, 0, centre.x + dx, 0, height, 0, ground, 0, -dz, r, centre.y + dz, 0, 0, 0, 1);
      curtain.mesh.matrixWorldNeedsUpdate = true;
      curtain.material.uniforms.uOpacity!.value = 0.75 * strength;
      curtain.texture.repeat.set(Math.round((shower.radius * 2 * Math.PI) / 60), (top - ground) / 90);
      curtain.texture.offset.y = (curtain.texture.offset.y + dt * 1.6) % 1;
      curtain.material.uniforms.uRepeat!.value.copy(curtain.texture.repeat);
      curtain.material.uniforms.uOffset!.value.copy(curtain.texture.offset);
      if (plane.y < this.clouds.base + 80) {
        // The curtain at the plane's height: nearer the foot, further downwind.
        const low = 1 - Math.min(1, Math.max(0, (plane.y - ground) / height));
        const x = centre.x + dx * low;
        const z = centre.y + dz * low;
        this.amount = Math.max(this.amount, rainAround(Math.hypot(plane.x - x, plane.z - z), shower.radius, strength));
      }
    });
  }
}
