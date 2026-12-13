import * as THREE from 'three';
import { noCloudShadow } from '../world/clouds';
import type { Conservation } from './conservation';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CRISP_LAYER } from '../world/look';
import { BASE_URL } from '../env';

/**
 * The cockpit in 3D, low poly, made here in code: the windscreen's frame with
 * its posts, the glass (dirty, and cracked on the oldest aircraft), the dash
 * whose face is the 2D panel itself (its canvas as a texture, so every
 * needle, lamp and the radio move as they do on the 2D panel), the stick
 * and the gloved hand, the throttle, the pedals, the seat and the sides.
 *
 * It is its own scene, drawn after the world on the same pixel target with
 * the depth cleared (world/look.ts, `overlay`): the world's camera has its
 * near plane at 1 m, so the cockpit is built in metres round the eye and
 * scaled up SCALE times about it. Seen from the eye, a thing twice as big and
 * twice as far looks the same, and nothing of it comes nearer than the near
 * plane.
 *
 * Model frame: +X the pilot's left, +Y up, +Z ahead; the eye at the origin.
 */
export const SCALE = 20;
/** The panel's block, in its art pixels (cockpit.ts). */
const BLOCK = { w: 634, h: 76 };
/** The panel's face on the dash: its width in metres; the height follows the art. */
const PANEL_W = 1.0;
/** The panel face's centre, below the eye. */
const PANEL_Y = -0.2;

/** The paint by stage: rust and dirt on the oldest. */
const PAINT: Record<Conservation, { olive: number; dark: number; floor: number; glassDirt: number; cracked: boolean }> = {
  0: { olive: 0x4e4a2a, dark: 0x2a251a, floor: 0x2b2117, glassDirt: 0.55, cracked: true },
  1: { olive: 0x535430, dark: 0x2b291d, floor: 0x2c251b, glassDirt: 0.38, cracked: false },
  2: { olive: 0x58613a, dark: 0x2c2c21, floor: 0x2d2a20, glassDirt: 0.22, cracked: false },
  3: { olive: 0x5f6c40, dark: 0x2d3024, floor: 0x2f2e25, glassDirt: 0.08, cracked: false },
};
const RUST = 0x7a3f1e;
const LEATHER = 0x6e3f1f;
const LEATHER_DARK = 0x4a2814;
const SLEEVE = 0x5d5a3a;
const METAL = 0x8c877a;
const GRIP = 0x1d1a16;

export interface CabinFrame {
  /** Where the eye is and how the aircraft is turned (the world's). */
  eye: THREE.Vector3;
  quaternion: THREE.Quaternion;
  stickRoll: number;
  stickPitch: number;
  throttle: number;
  /** The panel canvas's width and where its block starts, in its pixels. */
  canvasWidth: number;
  blockX: number;
  /** The battery radio on the dash plays the music (its lamp lit). */
  radio?: boolean;
  /** The engine runs: the key in the lock is turned. */
  engine?: boolean;
  /** The airframe's shaking this frame, metres in the aircraft's frame (vibration.ts): it rattles the keyring. */
  jolt?: { x: number; y: number; z: number };
}

/** Where the ignition lock is on the panel's block, in its pixels (cockpit.ts L.ignition). */
const IGNITION = { x: 273, y: 57 };
/** The keyring's sprites: size in art pixels, `bow` the key's bow and `foot` the pin's foot from the bottom, px. */
const LOCK_ART = { file: 'hud/cabine/fechadura.png', w: 30, h: 31 };
const CYLINDER_ART = { file: 'hud/cabine/cilindro.png', w: 30, h: 31 };
/** The lock's pixel, m: finer than the keyring's, so the key reads (the plate ~3.6 cm, over the panel's drawn lock). */
const LOCK_PX = 0.0012;
/** From the lock's centre to the key's foot, where the keyring hangs, m. */
const KEY_FOOT = 10 * LOCK_PX;
const PIN_ART = { file: 'hud/cabine/pino.png', w: 16, h: 33 };
const RIBBON_ART = { file: 'hud/cabine/fita.png', w: 10, h: 38 };
/** Where each piece hangs from the one above, as a share of that one's height from its top: the pin's ring
 * through the key's bow hole, the ribbon from the pin's ring. */
const PIN_RING = 0.36;
/** One art pixel of a sprite on the panel, m. */
const PX = 0.0019;
/** The pin and its ribbon a little smaller: the ring ~2 cm, clear of the lock's face. */
const RING_PX = 0.0013;

/**
 * A flat sprite of `art` (NearestFilter, alpha cut out, no mipmaps), its pivot at its top middle:
 * the placeholder drawn first, the art swapped in when it loads.
 */
function sprite(art: { file: string; w: number; h: number }, placeholder: (c: CanvasRenderingContext2D) => void, pixel = PX, centred = false): { mesh: THREE.Mesh } {
  const canvas = document.createElement('canvas');
  canvas.width = art.w;
  canvas.height = art.h;
  placeholder(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  const settle = (t: THREE.Texture): void => {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
  };
  settle(texture);
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(art.w * pixel, art.h * pixel).translate(0, centred ? 0 : (-art.h * pixel) / 2, 0), material);
  const image = new Image();
  image.onload = () => {
    const loaded = new THREE.Texture(image);
    settle(loaded);
    loaded.needsUpdate = true;
    material.map = loaded;
    material.needsUpdate = true;
  };
  image.src = `${BASE_URL}${art.file}`;
  return { mesh };
}

function px(c: CanvasRenderingContext2D, colour: string, x: number, y: number, w = 1, h = 1): void {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
}

/** The lock until its art loads: a brass disc in a dark ring. */
function drawLockPlaceholder(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#2a1d14';
  c.beginPath();
  c.arc(15, 15.5, 15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#b89a52';
  c.beginPath();
  c.arc(15, 15.5, 13, 0, Math.PI * 2);
  c.fill();
}

/** The extinguisher's pin and its pull ring: the ring on top, the pin straight down. */
function drawPinPlaceholder(c: CanvasRenderingContext2D): void {
  px(c, '#2a1d14', 3, 0, 10, 12);
  px(c, '#cfd3d6', 4, 1, 8, 10);
  px(c, '#2a1d14', 6, 3, 4, 6);
  px(c, '#ffffff', 5, 1, 3, 1);
  px(c, '#2a1d14', 7, 11, 3, 21);
  px(c, '#b9bec2', 8, 11, 1, 20);
}

/** The red ribbon with its white band (REMOVER ANTES DO VOO, too small to read here). */
function drawRibbonPlaceholder(c: CanvasRenderingContext2D): void {
  px(c, '#2a1d14', 1, 0, 8, 36);
  px(c, '#c8281e', 2, 1, 6, 34);
  px(c, '#f3e6c4', 2, 12, 6, 10);
  px(c, '#9a1d16', 2, 33, 6, 2);
}

/** A small seeded random, so the dirt is the same every visit. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class Cabin3D {
  readonly scene = new THREE.Scene();
  readonly group = new THREE.Group();
  private readonly panelTexture: THREE.CanvasTexture;
  private readonly panelMesh: THREE.Mesh;
  private readonly stick = new THREE.Group();
  private readonly lever = new THREE.Group();
  private readonly olive: THREE.MeshLambertMaterial;
  private readonly dark: THREE.MeshLambertMaterial;
  private readonly floor: THREE.MeshLambertMaterial;
  private readonly rusty: THREE.MeshLambertMaterial;
  private readonly glass: THREE.MeshBasicMaterial;
  private readonly glassCanvas = document.createElement('canvas');
  private readonly glassTexture: THREE.CanvasTexture;
  private stage: Conservation | -1 = -1;
  private roll = 0;
  private pitch = 0;
  private readonly sunLight: THREE.DirectionalLight;
  private clockTexture: THREE.CanvasTexture | null = null;
  /**
   * The keyring on the ignition key (owner, 13/12: "a chave que balança"): a ring, a short chain
   * and a wooden tag burnt with AERO BRASA, hanging free. Its direction is a damped spring toward
   * where the felt gravity pulls it, so it swings with the turns, the climbs, the bumps and the
   * engine's tremble, and never through the panel.
   */
  private readonly keyring = new THREE.Group();
  private readonly hang = new THREE.Vector3(0, -1, 0);
  private readonly swing = new THREE.Vector3();
  private readonly lastEye = new THREE.Vector3();
  private readonly lastVelocity = new THREE.Vector3();
  private readonly felt = new THREE.Vector3(0, -1, 0);
  private keyringReady = false;
  private cylinder: THREE.Mesh | null = null;
  private turned = 0;
  private readonly ribbonPivot = new THREE.Group();
  private ribbonAngle = 0;
  private ribbonSwing = 0;
  /** Juvenal's battery radio, strapped on the dash's left end (owner, 13/12): a click turns the music on and off. */
  private readonly radio = new THREE.Group();
  private readonly radioLamp = new THREE.MeshBasicMaterial({ color: 0x2b3a22 });

  constructor(panelCanvas: HTMLCanvasElement, sunDirection: THREE.Vector3) {
    // The cabin is lit mostly by the sky through the glass: a strong ambient, so
    // the inside never goes black, and the sun for the shape.
    const lights = [new THREE.AmbientLight(0xfff1dc, 1.1), new THREE.HemisphereLight(0xb9d3ea, 0x6a5238, 1.0), new THREE.DirectionalLight(0xffe7c2, 1.4)];
    lights[2]!.position.copy(sunDirection).multiplyScalar(100);
    for (const light of lights) {
      light.layers.enableAll();
      this.scene.add(light);
    }
    this.scene.add(this.group);
    this.group.scale.setScalar(SCALE);
    this.group.visible = false;

    const lambert = (color: number): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ color, flatShading: true });
    this.olive = lambert(PAINT[0].olive);
    this.dark = lambert(PAINT[0].dark);
    this.floor = lambert(PAINT[0].floor);
    this.rusty = lambert(RUST);

    // The glass: one texture of dirt, streaks and (stage 0) a crack, on every pane.
    this.glassCanvas.width = 256;
    this.glassCanvas.height = 170;
    this.glassTexture = new THREE.CanvasTexture(this.glassCanvas);
    this.glassTexture.magFilter = THREE.NearestFilter;
    this.glassTexture.minFilter = THREE.NearestFilter;
    this.glassTexture.colorSpace = THREE.SRGBColorSpace;
    this.glass = new THREE.MeshBasicMaterial({ map: this.glassTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide });

    // The panel's face: the 2D panel's canvas, its block cropped by the texture's offset.
    this.panelTexture = new THREE.CanvasTexture(panelCanvas);
    this.panelTexture.magFilter = THREE.NearestFilter;
    this.panelTexture.minFilter = THREE.NearestFilter;
    this.panelTexture.colorSpace = THREE.SRGBColorSpace;
    this.panelTexture.generateMipmaps = false;
    const panelH = (PANEL_W * BLOCK.h) / BLOCK.w;
    this.panelMesh = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, panelH), new THREE.MeshBasicMaterial({ map: this.panelTexture, color: 0xe8e8e8 }));
    this.panelMesh.name = 'painel';
    this.panelMesh.position.set(0, PANEL_Y, 0.6);
    this.panelMesh.lookAt(0, 0, 0);
    this.group.add(this.panelMesh);

    this.build(panelH);
    this.merge();
    this.buildKeyring(panelH);
    this.buildRadio(panelH);
    this.setStage(0);
    // The cabin has its own scene and frame: the world's cloud shadows would land in the wrong place.
    noCloudShadow(this.scene);
    this.sunLight = lights[2] as THREE.DirectionalLight;
  }

  /**
   * The needle clock (game/cockpit.ts draws it) on the dash, screwed on the panel's
   * top edge over the speed dial, as the 2D panel has it.
   */
  setClock(canvas: HTMLCanvasElement): void {
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    const px = PANEL_W / BLOCK.w;
    const w = canvas.width * px;
    const h = canvas.height * px;
    const panelH = (PANEL_W * BLOCK.h) / BLOCK.w;
    const clock = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, color: 0xe8e8e8, alphaTest: 0.5 }));
    clock.name = 'relogio';
    // The panel's face looks at the eye: on it, x across and y up; a hair in front of the glare shield's lip.
    clock.position.set((44 / BLOCK.w - 0.5) * PANEL_W, panelH / 2 + h / 2 - 3 * px, 0.012);
    clock.layers.set(CRISP_LAYER);
    this.panelMesh.add(clock);
    this.clockTexture = texture;
  }

  /** The day passing: the sun through the glass comes from where the world's does. */
  setSun(sunDirection: THREE.Vector3): void {
    this.sunLight.position.copy(sunDirection).multiplyScalar(100);
  }

  /** Under a cloud the sun through the glass is weaker: `light` is 1 in the open. */
  setLight(light: number): void {
    this.sunLight.intensity = 1.4 * light;
  }

  private box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material, parent: THREE.Object3D = this.group, rx = 0): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    parent.add(mesh);
    return mesh;
  }

  /** A round bar from `a` to `b`, six sides. */
  private bar(a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material, parent: THREE.Object3D = this.group): THREE.Mesh {
    const length = a.distanceTo(b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, 6), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(mesh);
    return mesh;
  }

  /** A flat four-sided piece through four corners (in order round it). */
  private quad(points: THREE.Vector3[], material: THREE.Material, u = [0, 1, 1, 0], v = [0, 0, 1, 1]): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap((p) => [p.x, p.y, p.z]), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([u[0]!, v[0]!, u[1]!, v[1]!, u[2]!, v[2]!, u[3]!, v[3]!], 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    this.group.add(mesh);
    return mesh;
  }

  private build(panelH: number): void {
    const P = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
    const doubleOlive = this.olive.clone();
    doubleOlive.side = THREE.DoubleSide;
    this.olive.userData.double = doubleOlive;
    const doubleDark = this.dark.clone();
    doubleDark.side = THREE.DoubleSide;
    this.dark.userData.double = doubleDark;

    // The windscreen: two panes either side of a centre post, under a low roof bow.
    const sill = -0.16;
    const roof = 0.25;
    const bottomL = P(0.5, sill, 0.7);
    const bottomC = P(0, sill, 0.74);
    const topL = P(0.42, roof, 0.46);
    const topC = P(0, roof + 0.01, 0.5);
    const mirror = (p: THREE.Vector3): THREE.Vector3 => P(-p.x, p.y, p.z);
    this.quad([bottomC, bottomL, topL, topC], this.glass, [0.5, 0, 0, 0.5], [0, 0, 1, 1]);
    this.quad([mirror(bottomL), bottomC, topC, mirror(topL)], this.glass, [1, 0.5, 0.5, 1], [0, 0, 1, 1]);
    const post = 0.018;
    this.bar(bottomC, topC, post, this.olive);
    this.bar(bottomL, topL, post * 1.3, this.olive);
    this.bar(mirror(bottomL), mirror(topL), post * 1.3, this.olive);
    this.bar(topL, topC, post * 1.2, this.olive);
    this.bar(mirror(topL), topC, post * 1.2, this.olive);
    this.bar(bottomL, mirror(bottomL), post, this.olive);

    // The sides: a window over each sill, a door post, the wall below.
    const rear = -0.58;
    for (const side of [1, -1]) {
      const s = (p: THREE.Vector3): THREE.Vector3 => P(p.x * side, p.y, p.z);
      const sillFront = s(P(0.52, sill, 0.7));
      const sillRear = s(P(0.52, sill, rear));
      const roofRear = s(P(0.42, roof, rear));
      const roofFront = s(P(0.42, roof, 0.46));
      const glassPoints = side > 0 ? [sillRear, sillFront, roofFront, roofRear] : [sillFront, sillRear, roofRear, roofFront];
      this.quad(glassPoints, this.glass, [0, 1, 1, 0], [0, 0, 1, 1]);
      this.bar(sillFront, sillRear, post * 1.4, this.olive);
      this.bar(roofFront, roofRear, post * 1.2, this.olive);
      this.bar(s(P(0.52, sill, -0.05)), s(P(0.43, roof, -0.05)), post * 1.3, this.olive);
      this.bar(sillRear, roofRear, post * 1.3, this.olive);
      // The wall under the sill, and an armrest along it.
      const wall = [s(P(0.52, sill, 0.7)), s(P(0.52, sill, rear)), s(P(0.5, -0.98, rear)), s(P(0.5, -0.98, 0.7))];
      this.quad(side > 0 ? wall : [wall[1]!, wall[0]!, wall[3]!, wall[2]!], doubleOlive);
      this.box(0.06, 0.04, 0.6, 0.48 * side, -0.33, 0.0, this.dark);
      // A rust streak under the window.
      this.box(0.005, 0.12, 0.05, 0.515 * side, -0.24, 0.32, this.rusty);
    }
    // The roof, the floor and the bulkhead behind the seat.
    this.quad([P(0.42, roof, 0.46), P(-0.42, roof, 0.46), P(-0.42, roof, rear), P(0.42, roof, rear)], doubleDark);
    this.box(1.04, 0.04, 1.4, 0, -0.98, 0.06, this.floor);
    this.box(1.04, 1.24, 0.04, 0, -0.36, rear - 0.02, this.dark);

    // The dash: the glare shield over the panel, the body behind it, the lower part.
    const top = PANEL_Y + panelH / 2;
    this.box(1.04, 0.03, 0.2, 0, top + 0.012, 0.64, this.dark, this.group, 0.18);
    this.box(1.04, 0.2, 0.36, 0, PANEL_Y - 0.015, 0.84, this.olive);
    this.box(1.04, 0.66, 0.08, 0, PANEL_Y - 0.4, 0.7, this.dark);
    // The panel's frame: four thin bars round the face.
    const face = this.panelMesh;
    face.updateMatrix();
    const placed = [P(-PANEL_W / 2, panelH / 2, 0), P(PANEL_W / 2, panelH / 2, 0), P(PANEL_W / 2, -panelH / 2, 0), P(-PANEL_W / 2, -panelH / 2, 0)].map((p) => p.applyMatrix4(face.matrix));
    for (let i = 0; i < 4; i += 1) this.bar(placed[i]!, placed[(i + 1) % 4]!, 0.006, this.olive);

    // The stick: from its pivot on the floor up to the grip, with the gloved hand round it.
    this.stick.position.set(-0.1, -0.9, 0.42);
    this.group.add(this.stick);
    const metal = new THREE.MeshLambertMaterial({ color: METAL, flatShading: true });
    const grip = new THREE.MeshLambertMaterial({ color: GRIP, flatShading: true });
    const leather = new THREE.MeshLambertMaterial({ color: LEATHER, flatShading: true });
    const leatherDark = new THREE.MeshLambertMaterial({ color: LEATHER_DARK, flatShading: true });
    const sleeve = new THREE.MeshLambertMaterial({ color: SLEEVE, flatShading: true });
    const gripTop = P(0, 0.66, 0.12);
    this.bar(P(0, 0, 0), gripTop, 0.012, metal, this.stick);
    this.bar(gripTop.clone().add(P(0, -0.07, -0.01)), gripTop.clone().add(P(0, 0.03, 0.005)), 0.02, grip, this.stick);
    // The boot at the pivot.
    this.box(0.12, 0.05, 0.12, 0, 0.02, 0, leatherDark, this.stick);
    // The glove: a fist round the grip, the thumb over it, the cuff and the sleeve going down and back.
    const fist = this.box(0.085, 0.085, 0.08, 0.005, gripTop.y - 0.035, gripTop.z - 0.01, leather, this.stick);
    fist.rotation.set(0.15, 0.2, -0.1);
    const knuckles = this.box(0.075, 0.03, 0.03, 0.0, gripTop.y - 0.01, gripTop.z + 0.03, leatherDark, this.stick);
    knuckles.rotation.set(0.1, 0.2, -0.1);
    this.box(0.03, 0.025, 0.05, 0.03, gripTop.y + 0.012, gripTop.z - 0.005, leather, this.stick).rotation.set(0, 0.3, 0.5);
    const cuff = P(-0.03, gripTop.y - 0.1, gripTop.z - 0.06);
    this.bar(P(0, gripTop.y - 0.07, gripTop.z - 0.02), cuff, 0.045, leatherDark, this.stick);
    this.bar(cuff, P(-0.18, gripTop.y - 0.42, gripTop.z - 0.4), 0.05, sleeve, this.stick);

    // The throttle on the left wall: a quadrant and a lever with a knob.
    this.box(0.05, 0.05, 0.2, 0.46, -0.42, 0.36, this.dark);
    this.lever.position.set(0.44, -0.42, 0.36);
    this.group.add(this.lever);
    this.bar(P(0, 0, 0), P(0, 0.13, 0), 0.008, metal, this.lever);
    this.box(0.035, 0.03, 0.035, 0, 0.14, 0, grip, this.lever);

    // The panel, the stick and the hand are drawn crisp, over the pixel picture (world/look.ts).
    this.panelMesh.layers.set(CRISP_LAYER);
    this.stick.traverse((part) => part.layers.set(CRISP_LAYER));

    // The pedals, the seat.
    for (const x of [0.16, -0.16]) this.box(0.08, 0.14, 0.02, x, -0.86, 0.78, metal, this.group, -0.4);
    this.box(0.5, 0.1, 0.48, 0, -0.62, -0.18, leatherDark);
    this.box(0.5, 0.66, 0.08, 0, -0.26, -0.44, leatherDark, this.group, -0.12);
    this.box(0.04, 0.04, 0.5, 0.27, -0.55, -0.18, this.dark);
    this.box(0.04, 0.04, 0.5, -0.27, -0.55, -0.18, this.dark);
  }

  /**
   * The fixed parts, one mesh per material: some ninety boxes and bars drawn
   * one by one cost about 7 ms a frame on an Intel iGPU (ANGLE), merged a few
   * draws. The panel, the stick and the lever move or are picked: they stay.
   */
  private merge(): void {
    const keep = new Set<THREE.Object3D>([this.panelMesh, this.stick, this.lever]);
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const parts = this.group.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !keep.has(child));
    for (const mesh of parts) {
      mesh.updateMatrix();
      const geometry = (mesh.geometry.index ? mesh.geometry : mesh.geometry).clone().applyMatrix4(mesh.matrix);
      const material = mesh.material as THREE.Material;
      if (!byMaterial.has(material)) byMaterial.set(material, []);
      byMaterial.get(material)!.push(geometry);
      this.group.remove(mesh);
      mesh.geometry.dispose();
    }
    for (const [material, geometries] of byMaterial) {
      const merged = mergeGeometries(geometries, false);
      for (const geometry of geometries) geometry.dispose();
      if (merged) this.group.add(new THREE.Mesh(merged, material));
    }
  }

  /** The stage of conservation: the paint, the rust and the glass. */
  setStage(stage: Conservation): void {
    if (stage === this.stage) return;
    this.stage = stage;
    const paint = PAINT[stage];
    for (const [material, colour] of [
      [this.olive, paint.olive],
      [this.dark, paint.dark],
    ] as const) {
      material.color.setHex(colour);
      (material.userData.double as THREE.MeshLambertMaterial | undefined)?.color.setHex(colour);
    }
    this.floor.color.setHex(paint.floor);
    this.rusty.visible = stage < 2;
    this.rusty.needsUpdate = true;
    this.drawGlass(paint.glassDirt, paint.cracked);
  }

  private drawGlass(dirt: number, cracked: boolean): void {
    const c = this.glassCanvas.getContext('2d')!;
    const { width: w, height: h } = this.glassCanvas;
    c.clearRect(0, 0, w, h);
    const random = seeded(4271);
    // The clear glass: a faint tint, thicker towards the bottom where the dust sits.
    for (let y = 0; y < h; y += 1) {
      const a = 0.04 + dirt * 0.18 * (1 - y / h) ** 2;
      c.fillStyle = `rgba(190, 170, 130, ${a.toFixed(3)})`;
      c.fillRect(0, y, w, 1);
    }
    // Splats of dust and bugs, more of them on the oldest.
    const spots = Math.round(dirt * 260);
    for (let i = 0; i < spots; i += 1) {
      const x = Math.floor(random() * w);
      const y = Math.floor(random() * h);
      const size = random() < 0.15 ? 2 : 1;
      c.fillStyle = `rgba(${90 + Math.floor(random() * 50)}, ${70 + Math.floor(random() * 30)}, 40, ${(0.25 + random() * 0.3).toFixed(2)})`;
      c.fillRect(x, y, size, size);
    }
    // Streaks the wiperless rain left, slanting.
    const streaks = Math.round(dirt * 18);
    c.fillStyle = `rgba(220, 210, 190, ${(0.08 + dirt * 0.12).toFixed(2)})`;
    for (let i = 0; i < streaks; i += 1) {
      let x = Math.floor(random() * w);
      const y0 = Math.floor(random() * h * 0.6);
      for (let y = y0; y < y0 + 14 + random() * 22; y += 1) {
        c.fillRect(x, Math.floor(y), 1, 1);
        if (random() < 0.4) x += 1;
      }
    }
    // The crack, on the old aircraft: a star low on the left pane.
    if (cracked) {
      c.fillStyle = 'rgba(235, 235, 225, 0.6)';
      const cx = 46;
      const cy = 124;
      for (let arm = 0; arm < 7; arm += 1) {
        let x = cx;
        let y = cy;
        let angle = (arm / 7) * Math.PI * 2 + random() * 0.4;
        const length = 10 + random() * 26;
        for (let step = 0; step < length; step += 1) {
          c.fillRect(Math.round(x), Math.round(y), 1, 1);
          angle += (random() - 0.5) * 0.5;
          x += Math.cos(angle);
          y += Math.sin(angle);
        }
      }
    }
    this.glassTexture.needsUpdate = true;
  }

  /**
   * The key and its keyring, as flat pixel sprites on the panel's face (owner, 13/12: the low poly
   * one hid behind the panel and its key was ugly; "algo como um pino de extintor"): the brass key
   * fixed in the lock, a pin with its pull ring swinging from the key's bow, and a red REMOVER
   * ANTES DO VOO ribbon swinging from the pin, a looser second pendulum. On the crisp layer with
   * the panel, drawn after it, so they are always in front. The art is public/hud/cabine/
   * (scripts/hud-chaveiro.py); until it is there, a placeholder drawn here.
   */
  private buildKeyring(panelH: number): void {
    const x = (IGNITION.x / BLOCK.w - 0.5) * PANEL_W;
    const y = (0.5 - IGNITION.y / BLOCK.h) * panelH;
    // The lock seen from the front (the owner's art, scripts/hud-geradas.py lock()): the plate fixed over the
    // panel's drawn one, the cylinder with the key turning a quarter right with the engine on.
    const plate = sprite(LOCK_ART, drawLockPlaceholder, LOCK_PX, true);
    const cylinder = sprite(CYLINDER_ART, () => undefined, LOCK_PX, true);
    this.cylinder = cylinder.mesh;
    this.cylinder.position.z = 0.0004;
    // The pin hangs from the key's bow, the ribbon from the pin's foot.
    const pin = sprite(PIN_ART, drawPinPlaceholder, RING_PX);
    const ribbon = sprite(RIBBON_ART, drawRibbonPlaceholder, RING_PX);
    // The ribbon behind the pin, hung from its ring.
    this.ribbonPivot.position.set(0, -PIN_ART.h * RING_PX * PIN_RING, -0.0005);
    this.ribbonPivot.add(ribbon.mesh);
    this.keyring.add(pin.mesh, this.ribbonPivot);
    this.keyring.position.set(0, -KEY_FOOT, 0.001);
    const lock = new THREE.Group();
    lock.position.set(x, y, 0.004);
    lock.add(plate.mesh, this.cylinder, this.keyring);
    lock.traverse((part) => {
      part.layers.set(CRISP_LAYER);
      part.renderOrder = 2;
    });
    this.panelMesh.add(lock);
  }

  /** The battery radio: a red plastic box with its grille, dial, lamp and a raised antenna. */
  private buildRadio(panelH: number): void {
    const lambert = (color: number): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ color, flatShading: true });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.085, 0.045), lambert(0x8a2c1c));
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.004), lambert(0x2a2420));
    grille.position.set(-0.025, 0, 0.024);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10).rotateX(Math.PI / 2), lambert(0xd8cfb4));
    dial.position.set(0.035, 0.01, 0.025);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.004), this.radioLamp);
    lamp.position.set(0.035, -0.025, 0.024);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.008, 0.01), lambert(0x2a2420));
    handle.position.set(0, 0.05, 0);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.2, 5), lambert(0xd8d2bf));
    antenna.position.set(0.055, 0.13, -0.01);
    antenna.rotation.z = -0.35;
    this.radio.add(body, grille, dial, lamp, handle, antenna);
    this.radio.name = 'radinho';
    // On the glare shield's left end (the cabin's +x), turned to the eye.
    this.radio.position.set(0.4, PANEL_Y + panelH / 2 + 0.06, 0.6);
    this.radio.lookAt(0, 0, 0);
    this.group.add(this.radio);
  }

  /** True when a ray meets the battery radio. */
  pickRadio(ray: THREE.Raycaster): boolean {
    if (!this.group.visible) return false;
    return ray.intersectObject(this.radio, true).length > 0;
  }

  /**
   * The keyring's swing: the felt gravity (gravity less the aircraft's acceleration, from the eye's
   * path) in the panel's frame is where it wants to hang; a spring with a little damping gets it
   * there, the shaking kicks it, and it stays on the cabin's side of the panel.
   */
  private swingKeyring(dt: number, frame: CabinFrame): void {
    if (dt <= 0) return;
    const step = Math.min(dt, 1 / 30);
    const velocity = new THREE.Vector3().subVectors(frame.eye, this.lastEye).divideScalar(dt);
    if (!this.keyringReady) {
      this.keyringReady = true;
      velocity.setScalar(0);
      this.lastVelocity.setScalar(0);
    }
    const acceleration = new THREE.Vector3().subVectors(velocity, this.lastVelocity).divideScalar(dt);
    if (acceleration.length() > 60) acceleration.setLength(60);
    this.lastEye.copy(frame.eye);
    this.lastVelocity.copy(velocity);
    // Gravity less the acceleration, in the aircraft's frame, then in the panel's.
    const toLocal = frame.quaternion.clone().invert().premultiply(this.panelMesh.quaternion.clone().invert());
    const felt = new THREE.Vector3(0, -9.8, 0).sub(acceleration).applyQuaternion(toLocal);
    this.felt.lerp(felt.normalize(), 1 - Math.exp(-step * 12));
    const target = this.felt;
    // A pendulum of a few centimetres: quick, lightly damped.
    const k = 140;
    const damping = 2.2;
    const jolt = frame.jolt;
    const kick = jolt ? new THREE.Vector3(jolt.x, jolt.y, jolt.z).multiplyScalar(-900 * step) : null;
    this.swing.addScaledVector(new THREE.Vector3().subVectors(target, this.hang), k * step).multiplyScalar(Math.exp(-damping * step));
    if (kick) this.swing.add(kick.applyQuaternion(this.panelMesh.quaternion.clone().invert()));
    this.hang.addScaledVector(this.swing, step).normalize();
    // Never into the panel: at most flat against it.
    if (this.hang.z < 0.05) {
      this.hang.z = 0.05;
      this.hang.normalize();
      if (this.swing.z < 0) this.swing.z *= -0.3;
    }
    // The sprites swing in the panel's plane: the sideways part of the hang turns them; the
    // ribbon follows the pin a little later and further, a looser pendulum.
    const angle = Math.atan2(this.hang.x, -this.hang.y);
    this.keyring.rotation.z = angle;
    this.ribbonSwing += (angle - this.ribbonAngle) * 60 * step - this.ribbonSwing * 3 * step;
    this.ribbonAngle += this.ribbonSwing * step;
    this.ribbonPivot.rotation.z = Math.max(-1.2, Math.min(1.2, (this.ribbonAngle - angle) * 1.6));
  }

  /** Where the keyring hangs now, in the panel's frame (the tests' and the captures' look). */
  get keyringHang(): { x: number; y: number; z: number } {
    return { x: this.hang.x, y: this.hang.y, z: this.hang.z };
  }

  /** Where it is and what it shows this frame; hidden when not `visible`. */
  update(dt: number, visible: boolean, frame: CabinFrame): void {
    this.group.visible = visible;
    if (!visible) {
      // Back in the cabin, the keyring starts from where the eye is then, not with a leap.
      this.keyringReady = false;
      return;
    }
    this.group.position.copy(frame.eye);
    this.group.quaternion.copy(frame.quaternion);
    const ease = 1 - Math.exp(-dt * 10);
    this.roll += (Math.max(-1, Math.min(1, frame.stickRoll)) - this.roll) * ease;
    this.pitch += (Math.max(-1, Math.min(1, frame.stickPitch)) - this.pitch) * ease;
    this.stick.rotation.set(-this.pitch * 0.2, 0, this.roll * 0.22);
    this.lever.rotation.x = (frame.throttle - 0.5) * 0.9;
    // The key turns a quarter right with the engine on (quickly, as a hand does), and the keyring
    // hangs from its foot wherever that is.
    const turn = frame.engine ? -Math.PI / 2 : 0;
    this.turned += (turn - this.turned) * Math.min(1, dt * 14);
    if (this.cylinder) this.cylinder.rotation.z = this.turned;
    this.keyring.position.x = Math.sin(this.turned) * KEY_FOOT;
    this.keyring.position.y = -Math.cos(this.turned) * KEY_FOOT;
    this.swingKeyring(dt, frame);
    this.radioLamp.color.setHex(frame.radio ? 0x8fe04a : 0x2b3a22);
    this.panelTexture.repeat.set(BLOCK.w / frame.canvasWidth, 1);
    this.panelTexture.offset.set(frame.blockX / frame.canvasWidth, 0);
    this.panelTexture.needsUpdate = true;
    if (this.clockTexture) this.clockTexture.needsUpdate = true;
    this.group.updateMatrixWorld(true);
  }

  /** Where a ray meets the panel's face, in the block's pixels; null if it misses. */
  pick(ray: THREE.Raycaster): { x: number; y: number } | null {
    if (!this.group.visible) return null;
    ray.layers.enable(CRISP_LAYER);
    const hit = ray.intersectObject(this.panelMesh, false)[0];
    if (!hit?.uv) return null;
    return { x: hit.uv.x * BLOCK.w, y: (1 - hit.uv.y) * BLOCK.h };
  }
}
