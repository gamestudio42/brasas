/**
 * The test pilot's way home to fill: round onto a long final for the strip,
 * down a shallow glide with a flare, a roll to a stop, a taxi to the truck,
 * the fill, a turn on the spot and the take-off back the other way. It flies
 * as a player would, through the aim and the lever alone.
 *
 * Pure: no Three.js, no DOM, no clock.
 */
import { crabbed, type Point2 } from './pass-pilot';

export interface StripPilotInput {
  x: number;
  z: number;
  /** Over the ground, m (to the wheels). */
  height: number;
  heading: number;
  speed: number;
  onGround: boolean;
  stopped: boolean;
  /** The hopper, 0..1: full, the fill is done. */
  calda: number;
  wind?: { x: number; z: number };
}

export interface StripPilotOutput {
  yaw: number;
  pitch: number;
  /** The throttle lever, 0..1. */
  lever: number;
  /** Stopped by the truck: fill now. */
  fill: boolean;
  phase: 'enter' | 'base' | 'final' | 'roll' | 'taxi' | 'stop' | 'fill' | 'turn' | 'takeoff' | 'climb' | 'done';
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class StripPilot {
  phase: StripPilotOutput['phase'] = 'enter';
  /** Down the strip toward its start (where the truck is), and across it. */
  private readonly d: Point2;
  private readonly touch: Point2;
  private readonly fix: Point2;
  private entry: Point2 | null = null;
  /** The U-turn's way after the fill, picked once (toward the centreline): +1 or -1. */
  private uturn = 0;

  constructor(
    private readonly strip: { from: Point2; to: Point2 },
    private readonly stand: Point2,
  ) {
    const dx = strip.from.x - strip.to.x;
    const dz = strip.from.z - strip.to.z;
    const length = Math.hypot(dx, dz);
    this.d = { x: dx / length, z: dz / length };
    this.touch = { x: strip.to.x + this.d.x * 50, z: strip.to.z + this.d.z * 50 };
    this.fix = { x: this.touch.x - this.d.x * 1600, z: this.touch.z - this.d.z * 1600 };
  }

  get done(): boolean {
    return this.phase === 'done';
  }

  step(input: StripPilotInput): StripPilotOutput {
    const { d } = this;
    const landHeading = Math.atan2(d.x, d.z);
    const out = (yaw: number, pitch: number, lever: number, fill = false): StripPilotOutput => ({ yaw, pitch, lever, fill, phase: this.phase });
    const toward = (p: Point2): number => crabbed(Math.atan2(p.x - input.x, p.z - input.z), input.wind, input.speed);
    const hold = (height: number): number => clamp(Math.atan2(height - input.height, 140), -0.12, 0.12);

    if (this.phase === 'enter') {
      // A teardrop's start: beyond the final fix and to the side the aircraft is on.
      if (!this.entry) {
        const side = Math.sign((input.x - this.fix.x) * d.z - (input.z - this.fix.z) * d.x) || 1;
        this.entry = { x: this.fix.x - d.x * 700 + d.z * side * 500, z: this.fix.z - d.z * 700 - d.x * side * 500 };
      }
      if (Math.hypot(this.entry.x - input.x, this.entry.z - input.z) < 250) this.phase = 'base';
      return out(toward(this.entry), hold(60), 0.35);
    }
    // Along the final: how far to the touchdown point, and how far off the line.
    const along = (this.touch.x - input.x) * d.x + (this.touch.z - input.z) * d.z;
    const across = (input.x - this.touch.x) * d.z - (input.z - this.touch.z) * d.x;
    if (this.phase === 'base') {
      if (Math.hypot(this.fix.x - input.x, this.fix.z - input.z) < 300) this.phase = 'final';
      return out(toward(this.fix), hold(60), 0.3);
    }
    if (this.phase === 'final') {
      if (input.onGround) {
        this.phase = 'roll';
        return out(landHeading, 0, 0);
      }
      const ahead = { x: this.touch.x - d.x * (along - Math.min(260, Math.max(80, along))), z: this.touch.z - d.z * (along - Math.min(260, Math.max(80, along))) };
      void across;
      const yaw = toward(ahead);
      const glide = clamp(along * 0.045 - 3, 0, 60);
      // The flare: under 5 m, the sink taken off to almost nothing.
      const pitch = input.height < 3 ? -0.02 : clamp(Math.atan2(glide - input.height, 120), -0.1, 0.06);
      return out(yaw, pitch, along > 1700 ? 0.25 : 0);
    }
    const standDistance = Math.hypot(this.stand.x - input.x, this.stand.z - input.z);
    if (this.phase === 'roll') {
      if (input.speed < 12) this.phase = 'taxi';
      return out(landHeading, 0, 0);
    }
    if (this.phase === 'taxi') {
      // Down the strip to abreast of the truck: stop there (passing it counts).
      const ahead = (this.stand.x - input.x) * d.x + (this.stand.z - input.z) * d.z;
      if (standDistance < 20 || ahead < 2) this.phase = 'stop';
      return out(landHeading, 0, ahead < 60 ? 0.1 : 0.16);
    }
    if (this.phase === 'stop') {
      if (input.stopped) this.phase = 'fill';
      return out(input.heading, 0, 0);
    }
    if (this.phase === 'fill') {
      if (input.calda >= 0.999) this.phase = 'turn';
      return out(input.heading, 0, 0, true);
    }
    const takeoff = wrap(landHeading + Math.PI);
    if (this.phase === 'turn') {
      if (Math.abs(wrap(takeoff - input.heading)) < 0.06) this.phase = 'takeoff';
      // Rolling at a walking pace: stopped, the tailwheel does not turn it (ground.ts, owner 13/12). The U-turn
      // goes toward the centreline, so its circle stays on the strip.
      const off = (input.x - this.strip.to.x) * d.z - (input.z - this.strip.to.z) * d.x;
      const quarter = (s: number): number => {
        const h = input.heading + (s * Math.PI) / 2;
        return -(Math.sin(h) * d.z - Math.cos(h) * d.x) * off;
      };
      if (!this.uturn) this.uturn = quarter(1) > quarter(-1) ? 1 : -1;
      const left = wrap(takeoff - input.heading);
      const aim = Math.abs(left) < 0.6 ? takeoff : input.heading + this.uturn * 0.6;
      return out(aim, 0, input.speed < 4 ? 0.12 : 0);
    }
    if (this.phase === 'takeoff') {
      if (!input.onGround) this.phase = 'climb';
      // Down the centreline: steer at a point on it 150 m ahead.
      const ahead = { x: input.x - d.x * 150, z: input.z - d.z * 150 };
      const off = (input.x - this.stand.x) * d.z - (input.z - this.stand.z) * d.x;
      const line = { x: ahead.x - d.z * off, z: ahead.z + d.x * off };
      return out(Math.atan2(line.x - input.x, line.z - input.z), 0.1, 1);
    }
    if (this.phase === 'climb') {
      if (input.height > 25) this.phase = 'done';
      return out(crabbed(takeoff, input.wind, input.speed), 0.12, 1);
    }
    return out(input.heading, 0.05, 0.5);
  }
}
