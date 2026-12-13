import * as THREE from 'three';

/**
 * The sky: a large dome with a gradient from a pale, slightly warm horizon to
 * a blue zenith, and a soft glow toward the sun. It writes no depth and rides
 * with the camera, so it is always behind everything. The horizon colour is
 * the fog's, so the land fades into the sky with no line where the detail ends.
 */
export interface SkyColours {
  readonly horizon: number;
  readonly zenith: number;
  readonly glow: number;
}

export class Sky {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;

  constructor(colours: SkyColours, sunDirection: THREE.Vector3, radius = 20000) {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uHorizon: { value: new THREE.Color(colours.horizon) },
        uZenith: { value: new THREE.Color(colours.zenith) },
        uGlow: { value: new THREE.Color(colours.glow) },
        uSun: { value: sunDirection.clone().normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDirection;
        void main() {
          vDirection = normalize(position);
          vec4 world = modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uHorizon;
        uniform vec3 uZenith;
        uniform vec3 uGlow;
        uniform vec3 uSun;
        varying vec3 vDirection;
        void main() {
          vec3 direction = normalize(vDirection);
          // Below the horizon the sky stays the horizon colour: the fog covers the land there.
          float height = max(direction.y, 0.0);
          vec3 colour = mix(uHorizon, uZenith, pow(height, 0.4));
          float toSun = max(dot(direction, uSun), 0.0);
          colour += uGlow * (pow(toSun, 48.0) * 0.55 + pow(toSun, 6.0) * 0.18);
          gl_FragColor = vec4(colour, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
  }

  /** The day passing (world/daylight.ts): where the sun is and the colours. */
  setSun(sunDirection: THREE.Vector3): void {
    (this.material.uniforms.uSun!.value as THREE.Vector3).copy(sunDirection).normalize();
  }

  setColours(colours: SkyColours): void {
    (this.material.uniforms.uHorizon!.value as THREE.Color).setHex(colours.horizon);
    (this.material.uniforms.uZenith!.value as THREE.Color).setHex(colours.zenith);
    (this.material.uniforms.uGlow!.value as THREE.Color).setHex(colours.glow);
  }

  /** Keeps the dome centred on the camera. */
  follow(camera: THREE.Camera): void {
    this.mesh.position.copy(camera.position);
  }
}
