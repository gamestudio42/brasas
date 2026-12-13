import * as THREE from 'three';
import { terrainHeightAt } from '../world/height';

/**
 * The full flight model: lift, drag, thrust, stall and angular inertia. The
 * player does not fly it (docs/DECISAO-voo.md: the instructor in
 * `instructor.ts` does); it stays for aircraft without assistance and for
 * tests, as the decision asks. Nothing in the game wires it today.
 *
 * Numbers are game abstractions of the category (a 2 t taildragger with a
 * 25 m² wing), not documented figures of any real model.
 */

export interface AircraftConfig {
  readonly mass: number;
  readonly wingArea: number;
  readonly maxThrust: number;
  /** Lift slope, per radian. */
  readonly liftSlope: number;
  readonly liftMax: number;
  /** The angle of attack where the wing stalls, radians. */
  readonly stallAlpha: number;
  /** The angle of attack the elevator holds with no input: level flight at cruise. */
  readonly trimAlpha: number;
  readonly dragZero: number;
  readonly dragInduced: number;
  readonly pitchRate: number;
  readonly rollRate: number;
  readonly yawRate: number;
  /** How quickly the surfaces reach the asked rate. */
  readonly response: number;
  readonly gearHeight: number;
}

export const SPRAYER: AircraftConfig = {
  mass: 2000,
  wingArea: 25,
  maxThrust: 4200,
  liftSlope: 4.6,
  liftMax: 1.45,
  stallAlpha: 0.26,
  trimAlpha: 0.09,
  dragZero: 0.032,
  dragInduced: 0.05,
  pitchRate: 0.9,
  rollRate: 1.05,
  yawRate: 0.5,
  response: 2.4,
  gearHeight: 1.4,
};

export interface Controls {
  /** -1 nose down, +1 nose up. */
  pitch: number;
  /** -1 left, +1 right. */
  roll: number;
  /** -1 left, +1 right. */
  yaw: number;
  /** 0 idle, 1 full. */
  throttle: number;
}

export interface FlightReading {
  speed: number;
  alpha: number;
  beta: number;
  bank: number;
  pitch: number;
  climb: number;
  stalled: boolean;
  onGround: boolean;
}

const AIR_DENSITY = 1.2;
const GRAVITY = 9.81;

const damp = (current: number, target: number, rate: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

export class PhysicsBody {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  readonly quaternion = new THREE.Quaternion();
  /** Body rates: x nose down, y nose right, z right wing up. */
  private readonly angular = new THREE.Vector3();
  readonly reading: FlightReading = { speed: 0, alpha: 0, beta: 0, bank: 0, pitch: 0, climb: 0, stalled: false, onGround: false };

  private readonly forwardVector = new THREE.Vector3();
  private readonly upVector = new THREE.Vector3();
  private readonly rightVector = new THREE.Vector3();
  private readonly inverse = new THREE.Quaternion();
  private readonly bodyVelocity = new THREE.Vector3();
  private readonly force = new THREE.Vector3();
  private readonly spin = new THREE.Quaternion();

  constructor(private readonly config: AircraftConfig = SPRAYER) {}

  forward(out: THREE.Vector3 = this.forwardVector): THREE.Vector3 {
    return out.set(0, 0, 1).applyQuaternion(this.quaternion);
  }

  up(out: THREE.Vector3 = this.upVector): THREE.Vector3 {
    return out.set(0, 1, 0).applyQuaternion(this.quaternion);
  }

  /** With +Y up and +Z forward, +X is the pilot's LEFT, so right is -X. */
  right(out: THREE.Vector3 = this.rightVector): THREE.Vector3 {
    return out.set(-1, 0, 0).applyQuaternion(this.quaternion);
  }

  /** One step of the model under the given surface commands. A hard arrival on the ground is a crash. */
  step(dt: number, controls: Controls): { crashed: boolean } {
    const config = this.config;

    // Body axes.
    const inverse = this.inverse.copy(this.quaternion).invert();
    const body = this.bodyVelocity.copy(this.velocity).applyQuaternion(inverse);
    const speed = body.length();
    const alpha = speed > 1 ? Math.atan2(-body.y, Math.max(body.z, 0.1)) : 0;
    const beta = speed > 1 ? Math.asin(Math.max(-1, Math.min(1, body.x / speed))) : 0;

    const q = 0.5 * AIR_DENSITY * speed * speed;
    const stalled = Math.abs(alpha) > config.stallAlpha;
    let liftCoefficient = config.liftSlope * alpha;
    if (stalled) {
      const over = Math.abs(alpha) - config.stallAlpha;
      liftCoefficient = Math.sign(liftCoefficient || 1) * Math.max(0.25, config.liftMax * (1 - over * 2.4));
    }
    liftCoefficient = Math.max(-config.liftMax, Math.min(config.liftMax, liftCoefficient));
    const lift = q * config.wingArea * liftCoefficient;
    const drag = q * config.wingArea * (config.dragZero + config.dragInduced * liftCoefficient * liftCoefficient);
    const thrust = controls.throttle * config.maxThrust;

    // Forces in the body frame, then in the world.
    this.force.set(0, lift, 0);
    if (speed > 0.1) {
      this.force.addScaledVector(body.normalize(), -drag);
    }
    this.force.z += thrust;
    this.force.applyQuaternion(this.quaternion);
    this.force.y -= config.mass * GRAVITY;

    // Angular: the surfaces reach the asked rate, and the nose holds its trim
    // angle of attack by itself. Past the stall the wing drops the nose.
    const authority = Math.min(1, speed / 32);
    // Body rates: x nose down, y nose left, z left wing up (right wing down).
    const targetX = -controls.pitch * config.pitchRate * authority + (alpha - config.trimAlpha) * 1.8 * authority;
    const targetY = -controls.yaw * config.yawRate * authority + beta * 0.9 * authority;
    const targetZ = controls.roll * config.rollRate * authority;
    this.angular.x = damp(this.angular.x, targetX, config.response, dt);
    this.angular.y = damp(this.angular.y, targetY, config.response, dt);
    this.angular.z = damp(this.angular.z, targetZ, config.response, dt);

    // Integrate.
    this.velocity.addScaledVector(this.force, dt / config.mass);
    this.position.addScaledVector(this.velocity, dt);

    const spin = this.spin.set(this.angular.x, this.angular.y, this.angular.z, 0).multiply(this.quaternion);
    this.quaternion.x += 0.5 * spin.x * dt;
    this.quaternion.y += 0.5 * spin.y * dt;
    this.quaternion.z += 0.5 * spin.z * dt;
    this.quaternion.w += 0.5 * spin.w * dt;
    this.quaternion.normalize();

    // The ground: the gear takes it, the wheels take the rest. A hard arrival
    // is a crash — the aircraft goes back to the circuit.
    const ground = terrainHeightAt(this.position.x, this.position.z) + config.gearHeight;
    const onGround = this.position.y <= ground;
    const impact = onGround ? this.velocity.y : 0;
    if (onGround) {
      this.position.y = ground;
      if (this.velocity.y < 0) this.velocity.y *= 0.2;
      this.velocity.x *= 1 - Math.min(1, dt * 1.2);
      this.velocity.z *= 1 - Math.min(1, dt * 0.6);
      this.angular.multiplyScalar(1 - Math.min(1, dt * 6));
    }
    if (impact < -6) return { crashed: true };

    // The reading the HUD and the controls use.
    const forward = this.forward(this.forwardVector);
    const up = this.up(this.upVector);
    this.reading.speed = speed;
    this.reading.alpha = alpha;
    this.reading.beta = beta;
    this.reading.pitch = Math.asin(Math.max(-1, Math.min(1, forward.y)));
    this.reading.climb = speed > 1 ? this.velocity.y / speed : 0;
    // Positive bank is the right wing down: the right wing's height against the
    // aircraft's own up axis. (A cross product with the nose reads the wrong
    // sign once the aircraft is rolled, and the autopilot then spirals.)
    const right = this.right(this.rightVector);
    this.reading.bank = Math.atan2(-right.y, up.y);
    this.reading.stalled = stalled;
    this.reading.onGround = onGround;
    return { crashed: false };
  }
}

