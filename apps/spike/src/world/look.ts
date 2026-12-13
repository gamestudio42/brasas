import * as THREE from 'three';

/**
 * The pixel look (spike, `visual-pixelado`): the world is drawn into a small
 * target — one game pixel is `scale` screen pixels — and shown with nearest
 * filtering, so every edge of the low poly world lands on a pixel grid. On the
 * way out the colour is cut to a few levels with an ordered (Bayer) dither and
 * a dark line is drawn where depth jumps, so a ridge, a roof or a tree reads
 * as a drawn silhouette. Drawing fewer pixels is cheaper, not dearer: at scale
 * 3 the fragment work is a ninth of full resolution.
 *
 * `?look=clean` turns it off; `?pixel=2|3|4` sets the scale; `?levels=` the
 * colour levels per channel.
 */
/** The overlay layer drawn at full resolution, over the pixel picture. */
export const CRISP_LAYER = 1;
/** The overlay's share of the depth range, in front of the world's. */
const OVERLAY_DEPTH = 0.002;

export class PixelLook {
  readonly enabled: boolean;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    public scale: number,
    levels: number,
    enabled: boolean,
  ) {
    this.enabled = enabled;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    this.target.texture.colorSpace = THREE.SRGBColorSpace;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: this.target.texture },
        uDepth: { value: this.target.depthTexture },
        uSize: { value: new THREE.Vector2(1, 1) },
        uLevels: { value: levels },
        uNear: { value: 1 },
        uFar: { value: 30000 },
        uTilt: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uColor;
        uniform sampler2D uDepth;
        uniform vec2 uSize;
        uniform float uLevels;
        uniform float uNear;
        uniform float uFar;
        uniform float uTilt;
        varying vec2 vUv;

        float linearDepth(vec2 uv) {
          float d = texture2D(uDepth, uv).r * 2.0 - 1.0;
          return 2.0 * uNear * uFar / (uFar + uNear - d * (uFar - uNear));
        }

        float bayer4(vec2 p) {
          int x = int(mod(p.x, 4.0));
          int y = int(mod(p.y, 4.0));
          int i = x + y * 4;
          float m[16];
          m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;
          m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
          for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.0 - 0.5;
          return 0.0;
        }

        void main() {
          vec2 texel = 1.0 / uSize;
          vec2 pixel = floor(vUv * uSize);
          vec2 uv = (pixel + 0.5) * texel;
          // The target holds linear colour, before tone mapping (three tone maps
          // only what goes to the screen): tone map it here, then make the cut
          // on what the eye sees (sRGB).
          vec3 linear = max(texture2D(uColor, uv).rgb, 0.0);
          // The miniature's lens (tilt-shift): sharp in a band just under the middle, where the
          // aircraft flies, and blurred more and more above and below it (the panel hides the
          // bottom fifth, so the band sits higher than the screen's middle would put it).
          float spread = uTilt * smoothstep(0.06, 0.32, abs(vUv.y - 0.46));
          if (spread > 0.05) {
            vec3 sum = linear;
            for (int k = 0; k < 8; k++) {
              float a = float(k) * 0.785398 + 0.39;
              vec2 o = vec2(cos(a), sin(a)) * spread * texel;
              sum += max(texture2D(uColor, uv + o).rgb, 0.0);
              sum += max(texture2D(uColor, uv + o * 0.5).rgb, 0.0);
            }
            linear = sum / 17.0;
          }
          #ifdef TONE_MAPPING
          linear = toneMapping(linear);
          #endif
          vec3 colour = pow(linear, vec3(1.0 / 2.2));

          // The outline: where the ground or an object ends against something far behind it.
          float here = linearDepth(uv);
          float behind = max(max(linearDepth(uv + vec2(texel.x, 0.0)), linearDepth(uv - vec2(texel.x, 0.0))),
                             max(linearDepth(uv + vec2(0.0, texel.y)), linearDepth(uv - vec2(0.0, texel.y))));
          float edge = smoothstep(0.06, 0.12, (behind - here) / here) * (1.0 - smoothstep(1500.0, 4000.0, here));
          colour *= 1.0 - edge * 0.38;

          // The sky (nothing drawn there writes depth) keeps its smooth gradient:
          // cut to a few levels, its long ramp broke into tinted bands.
          if (here > uFar * 0.9) {
            gl_FragColor = vec4(clamp(colour, 0.0, 1.0), 1.0);
            return;
          }
          // A touch more saturation, then the colour cut to a few levels with an ordered dither.
          float grey = dot(colour, vec3(0.299, 0.587, 0.114));
          colour = mix(vec3(grey), colour, 1.18);
          colour = floor(colour * uLevels + 0.5 + bayer4(pixel) * 0.6) / uLevels;
          gl_FragColor = vec4(clamp(colour, 0.0, 1.0), 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
  }

  setSize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width / this.scale));
    const h = Math.max(1, Math.round(height / this.scale));
    this.target.setSize(w, h);
    (this.material.uniforms.uSize!.value as THREE.Vector2).set(w, h);
    this.viewHeight = this.enabled ? h : height;
  }

  /** The tilt-shift's widest blur, in game pixels; 0 is off (the MENU's EFEITO MAQUETE, on the high quality). */
  tilt = 0;

  /** The height in pixels of what the world is drawn into: what a point sprite's size is measured in. */
  viewHeight = 1;

  /**
   * Drawn over the world with the same camera, the depth cleared first: the
   * 3D cabin (game/cabin3d.ts), only while it is visible. What is on layer 0
   * goes into the pixel picture with the world (outlined and dithered); what
   * is on `CRISP_LAYER` (the panel, the stick and the hand) is drawn after,
   * at the window's own resolution, so the panel's needles and words read.
   *
   * No depth clear between them (on ANGLE, clearing the depth texture cost
   * 3 ms a frame): the world is drawn into the depth range [OVERLAY_DEPTH, 1]
   * and the overlay into [0, OVERLAY_DEPTH], so it is always in front.
   */
  overlay: { scene: THREE.Scene; visible(): boolean } | null = null;

  private drawOverlay(camera: THREE.PerspectiveCamera, layer: number): void {
    if (!this.overlay?.visible()) return;
    const gl = this.renderer.getContext();
    const auto = this.renderer.autoClear;
    this.renderer.autoClear = false;
    gl.depthRange(0, OVERLAY_DEPTH);
    camera.layers.set(layer);
    this.renderer.render(this.overlay.scene, camera);
    camera.layers.set(0);
    gl.depthRange(0, 1);
    this.renderer.autoClear = auto;
  }

  /** The world, behind where the overlay will go when there is one. */
  private drawWorld(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    const gl = this.renderer.getContext();
    const behind = this.overlay?.visible() ?? false;
    if (behind) gl.depthRange(OVERLAY_DEPTH, 1);
    this.renderer.render(scene, camera);
    if (behind) gl.depthRange(0, 1);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    // Two passes a frame: count both, so the panel and the bench still read the world's cost.
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    if (!this.enabled) {
      this.drawWorld(scene, camera);
      this.drawOverlay(camera, 0);
      this.drawOverlay(camera, CRISP_LAYER);
      return;
    }
    this.material.uniforms.uNear!.value = camera.near;
    this.material.uniforms.uFar!.value = camera.far;
    this.material.uniforms.uTilt!.value = this.tilt;
    this.renderer.setRenderTarget(this.target);
    this.drawWorld(scene, camera);
    this.drawOverlay(camera, 0);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
    this.drawOverlay(camera, CRISP_LAYER);
  }
}
