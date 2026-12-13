import * as THREE from 'three';

/**
 * The aircraft's shadow on the ground, without a shadow map: a soft top-down
 * silhouette laid on the terrain where the sun projects the aircraft. It lies
 * flat on the slope, narrows with the bank, grows and fades with the height,
 * and is gone above `FADE_HEIGHT`. It writes no depth and is pulled toward the
 * camera by a polygon offset, so it never flickers against the ground. Trees
 * taller than `LIFT` still stand over it.
 */
const FADE_HEIGHT = 70;
/**
 * How far above the ground the decal lies, metres, where nothing grows: the
 * strip, the soil, the grass. Over a crop it lies on the crop's tops (`liftAt`),
 * so it darkens them instead of hiding under them; never above the wheels.
 */
const LIFT = 0.06;
/** The decal's size at the ground, metres: the span, and nose to tail. */
const SPAN = 13.5;
const LENGTH = 10;

function silhouetteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.filter = 'blur(3px)';
  context.fillStyle = '#fff';
  // In canvas pixels: x across the span, y from the nose (top) to the tail.
  const px = (metres: number): number => (metres / SPAN) * size;
  const py = (metres: number): number => (metres / LENGTH) * size;
  const box = (x: number, y: number, width: number, height: number): void => {
    context.fillRect(size / 2 + px(x - width / 2), py(y), px(width), py(height));
  };
  box(0, 0.6, 1.1, 8.2); // fuselage
  box(0, 3.0, 12.5, 1.7); // wing
  box(0, 7.6, 4.0, 1.0); // tailplane
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export class AircraftShadow {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly normal = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  constructor(
    private readonly groundAt: (x: number, z: number) => number,
    private readonly liftAt: (x: number, z: number) => number = () => LIFT,
  ) {
    const geometry = new THREE.PlaneGeometry(SPAN, LENGTH);
    // Lay it flat: the plane's +Y (texture top, the nose) becomes +Z.
    geometry.rotateX(-Math.PI / 2);
    geometry.rotateY(Math.PI);
    this.material = new THREE.MeshBasicMaterial({
      color: 0x1d2418,
      alphaMap: silhouetteTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = 1;
  }

  /**
   * `sun` points toward the sun. `forward` is the aircraft's nose; `bank`,
   * radians, narrows the silhouette.
   */
  /** `light`: how much of the sun reaches the ground there, 1 in the open, less under a cloud. */
  update(position: THREE.Vector3, forward: THREE.Vector3, bank: number, sun: THREE.Vector3, light = 1): void {
    // Where the sun ray through the aircraft meets the ground: two refinements
    // are enough over this terrain.
    // The surface it falls on: the ground, or the crop's tops, never over the wheels.
    const height = position.y - this.groundAt(position.x, position.z);
    const surface = (px: number, pz: number): number =>
      this.groundAt(px, pz) + Math.min(Math.max(LIFT, this.liftAt(px, pz)), Math.max(LIFT, height - 1.2));
    let x = position.x;
    let z = position.z;
    let ground = surface(x, z);
    for (let pass = 0; pass < 3; pass += 1) {
      const drop = Math.max(0, position.y - ground) / Math.max(sun.y, 0.2);
      x = position.x - sun.x * drop;
      z = position.z - sun.z * drop;
      ground = surface(x, z);
    }
    const fade = 1 - THREE.MathUtils.clamp(height / FADE_HEIGHT, 0, 1);
    this.mesh.visible = fade > 0;
    if (!this.mesh.visible) return;
    // Sharp and dark on the wheels; paler as it climbs, gone by FADE_HEIGHT.
    // Under a cloud the sun is weaker, and so is the shadow.
    this.material.opacity = 0.62 * fade ** 1.3 * light;

    // Flat on the slope, nose along the aircraft's heading.
    const step = 3;
    this.normal
      .set(this.groundAt(x - step, z) - this.groundAt(x + step, z), 2 * step, this.groundAt(x, z - step) - this.groundAt(x, z + step))
      .normalize();
    this.ahead.set(forward.x, 0, forward.z);
    if (this.ahead.lengthSq() < 1e-6) this.ahead.set(0, 0, 1);
    this.ahead.addScaledVector(this.normal, -this.ahead.dot(this.normal)).normalize();
    this.side.crossVectors(this.normal, this.ahead).normalize();
    // Higher, the shadow is bigger and softer; banked, it is narrower.
    const grow = 1 + Math.max(0, height - 2) / 90;
    const narrow = Math.max(Math.abs(Math.cos(bank)), 0.25);
    this.basis.makeBasis(
      this.side.multiplyScalar(grow * narrow),
      this.normal,
      this.ahead.multiplyScalar(grow),
    );
    this.basis.setPosition(x, ground, z);
    this.mesh.matrix.copy(this.basis);
    this.mesh.matrixWorldNeedsUpdate = true;
  }
}
