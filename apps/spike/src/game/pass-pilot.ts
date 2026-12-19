/**
 * A pilot for the tests: flies a talhão in passes the way a player does with
 * the mouse, by moving the aim (yaw and pitch) and the boom switch, and
 * nothing else. The instructor flies the aircraft to the aim as it does for
 * the player: the turns at the ends are real turns, the climbs real climbs,
 * and nothing is put anywhere.
 *
 * Back and forth: pass i runs along the talhão's long side, one guide spacing
 * from the last, the next the other way. At each end a teardrop turn: out
 * and a little away from the next line, round, and onto it with the time to
 * settle before the edge. The boom opens when the product would land inside
 * the talhão with the aircraft on its line, and closes past the far edge.
 * After the last line the talhão's sketch is read: a band left thin is flown
 * again, as a player fills a gap.
 *
 * Pure: no Three, no DOM, no clock.
 */

export interface Point2 {
  x: number;
  z: number;
}

export interface PassPlan {
  /** Along the passes (the talhão's long side) and across them, unit vectors. */
  along: Point2;
  across: Point2;
  /** Where along the field starts and ends, m from `origin` along `along`. */
  a0: number;
  a1: number;
  /** The lines' offsets across, m from `origin`, in the order flown. */
  lines: number[];
  origin: Point2;
  spacing: number;
}

/** Lays out the passes over a talhão (its outline) at `spacing` m, the first one half a swath in from its edge. */
export function planPasses(points: readonly Point2[], spacing: number): PassPlan {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const alongX = maxX - minX >= maxZ - minZ;
  const along = alongX ? { x: 1, z: 0 } : { x: 0, z: 1 };
  const across = alongX ? { x: 0, z: 1 } : { x: 1, z: 0 };
  const origin = { x: minX, z: minZ };
  const length = alongX ? maxX - minX : maxZ - minZ;
  const width = alongX ? maxZ - minZ : maxX - minX;
  const lines: number[] = [];
  for (let d = spacing / 2; d < width + spacing * 0.25; d += spacing) lines.push(Math.min(d, width - spacing * 0.35));
  return { along, across, a0: 0, a1: length, lines, origin, spacing };
}

export interface PilotInput {
  x: number;
  y: number;
  z: number;
  /** The game's heading, atan2(forward.x, forward.z). */
  heading: number;
  onGround: boolean;
  /** Where this frame's product lands. */
  landing: Point2;
  /** The ground's height. */
  groundAt: (x: number, z: number) => number;
  /** Where the wind blows to, m/s, and the airspeed: the pilot crabs into it to hold the track. */
  wind?: { x: number; z: number };
  speed?: number;
}

/**
 * The heading that makes good `track` with this wind: the nose turned into
 * the crosswind by asin(cross / airspeed).
 */
export function crabbed(track: number, wind: { x: number; z: number } | undefined, speed: number | undefined): number {
  if (!wind || !speed || speed < 5) return track;
  // The pilot's left, along the track (headings grow toward +X).
  const cross = wind.x * Math.cos(track) - wind.z * Math.sin(track);
  return track - Math.asin(Math.max(-0.5, Math.min(0.5, cross / speed)));
}

export interface PilotOutput {
  yaw: number;
  pitch: number;
  boom: boolean;
  /** The line being flown, its index in plan.lines, and whether the pilot is on it or turning. */
  line: number;
  phase: 'ferry' | 'turn' | 'line' | 'done';
}

export interface PilotOptions {
  /** The aircraft's height over the ground on the line, m. */
  height: number;
  /** In the turns, at least this high, m: over the power line and the trees. */
  turnHeight?: number;
  /** How far past the edge the teardrop goes out, and how far to the side, m. */
  turnOut?: number;
  turnSide?: number;
  /** The aim's lead on the line, m. */
  lookAhead?: number;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class PassPilot {
  private index = 0;
  private phase: PilotOutput['phase'] = 'ferry';
  /** The teardrop's outbound point, once a turn starts. */
  private turnPoint: Point2 | null = null;
  /** How far out this turn goes: shorter where the ground past the edge rises (a hill behind the talhão). */
  private out = 0;
  /** The lines still to fly, as indexes into plan.lines. */
  private queue: number[];
  private readonly height: number;
  private readonly turnHeight: number;
  private readonly turnOut: number;
  private readonly turnSide: number;
  private readonly lookAhead: number;
  /** Which way each flight of a line goes: +1 along, −1 back; they alternate. */
  private direction = 1;
  /** The boom's runs, a count of the times it opened. */
  runs = 0;
  private boomWas = false;

  constructor(
    readonly plan: PassPlan,
    options: PilotOptions,
  ) {
    this.height = options.height;
    this.turnHeight = Math.max(options.height, options.turnHeight ?? 30);
    this.turnOut = options.turnOut ?? 520;
    this.turnSide = options.turnSide ?? 380;
    this.lookAhead = options.lookAhead ?? 170;
    this.queue = plan.lines.map((_, at) => at);
  }

  /** The lines to fly again (a player filling the gaps seen on the sketch). */
  refly(lines: number[]): void {
    this.queue = [...lines];
    this.index = 0;
    if (this.queue.length > 0) this.phase = 'turn';
    this.turnPoint = null;
  }

  /** Back to work after a fill: the line it was on, flown again from its start. */
  resume(): void {
    if (this.phase === 'done') return;
    this.phase = 'ferry';
    this.turnPoint = null;
  }

  get done(): boolean {
    return this.phase === 'done';
  }

  private point(along: number, across: number): Point2 {
    const { origin, along: u, across: n } = this.plan;
    return { x: origin.x + u.x * along + n.x * across, z: origin.z + u.z * along + n.z * across };
  }

  private local(x: number, z: number): { along: number; across: number } {
    const { origin, along: u, across: n } = this.plan;
    const dx = x - origin.x;
    const dz = z - origin.z;
    return { along: dx * u.x + dz * u.z, across: dx * n.x + dz * n.z };
  }

  step(input: PilotInput): PilotOutput {
    const plan = this.plan;
    if (this.phase === 'done' || this.queue.length === 0) {
      this.phase = 'done';
      return { yaw: input.heading, pitch: 0.05, boom: false, line: -1, phase: 'done' };
    }
    const line = this.queue[this.index]!;
    const offset = plan.lines[line]!;
    const dir = this.direction;
    // The line's start and end edges, in the direction flown.
    const enter = dir > 0 ? plan.a0 : plan.a1;
    const leave = dir > 0 ? plan.a1 : plan.a0;
    const me = this.local(input.x, input.z);
    const progress = (me.along - enter) * dir;
    let target: Point2;
    let height = this.height;

    if (this.phase === 'ferry' || this.phase === 'turn') {
      // The teardrop: out past the entry edge (where the aircraft is coming
      // from the other line), a little to the side away from the new line,
      // then round onto it.
      if (!this.turnPoint) {
        const previous = this.phase === 'ferry' ? offset - this.turnSide : me.across;
        const away = Math.sign(previous - offset) || -1;
        // Out as far as the ground stays low: the turn and its swing (about 250 m more) clear of a rise.
        const edge = this.point(enter, offset);
        const floor = input.groundAt(edge.x, edge.z) + 15;
        const low = (out: number): boolean => {
          for (let d = 0; d <= out + 250; d += 50) {
            for (const side of [0, away * this.turnSide]) {
              const p = this.point(enter - dir * d, offset + side);
              if (input.groundAt(p.x, p.z) > floor) return false;
            }
          }
          return true;
        };
        this.out = this.turnOut;
        while (this.out > 160 && !low(this.out)) this.out -= 60;
        this.turnPoint = this.point(enter - dir * this.out, offset + away * this.turnSide);
      }
      target = this.turnPoint;
      height = this.turnHeight;
      if (Math.hypot(target.x - input.x, target.z - input.z) < 90 || (this.phase === 'turn' && progress < -this.out)) {
        this.phase = 'line';
        this.turnPoint = null;
      }
      if (this.phase === 'ferry' && input.onGround) height = 30;
    }
    if (this.phase === 'line') {
      // Pure pursuit: a point on the line, a lead ahead of the aircraft's foot on it.
      target = this.point(me.along + dir * this.lookAhead, offset);
      // Down to the working height once it is lined up and close to the edge.
      const lineUp = Math.abs(me.across - offset) < 40;
      if (!lineUp) height = this.turnHeight;
      // Past the far edge with the product: on to the next line, the other way.
      if ((me.along - leave) * dir > 60) {
        this.index += 1;
        this.direction = -dir;
        if (this.index >= this.queue.length) {
          this.phase = 'done';
          return { yaw: input.heading, pitch: 0.08, boom: false, line, phase: 'done' };
        }
        this.phase = 'turn';
      }
    }
    target ??= this.point(me.along + dir * this.lookAhead, offset);
    const yaw = crabbed(Math.atan2(target.x - input.x, target.z - input.z), input.wind, input.speed);
    // The ground along the line, here to 120 m on: a wire or a row of trees between is not stepped over (QA 0.3.0).
    let ground = input.groundAt(input.x, input.z);
    for (const step of [30, 60, 90, 120]) {
      const ahead = this.point(me.along + dir * step, offset);
      ground = Math.max(ground, input.groundAt(ahead.x, ahead.z));
    }
    let climb = Math.atan2(ground + height - input.y, 110);
    // The ground ahead where it is going (a turn, a ferry: not along the line), as a player looks
    // ahead: a hill rising in the way is climbed early, at the slope it asks for.
    for (const distance of this.phase === 'line' ? [] : [60, 120, 200, 300, 400]) {
      const x = input.x + Math.sin(input.heading) * distance;
      const z = input.z + Math.cos(input.heading) * distance;
      climb = Math.max(climb, Math.atan2(input.groundAt(x, z) + height - input.y, distance + 60));
    }
    const pitch = Math.max(-0.16, Math.min(0.18, climb));
    // The boom: on the line, lined up and at its height (the card's gauge), the product landing inside the talhão.
    const settled = Math.abs(input.y - input.groundAt(input.x, input.z) - this.height) < 1.5;
    const land = this.local(input.landing.x, input.landing.z);
    const inside = land.along > plan.a0 + 1 && land.along < plan.a1 - 1;
    const aligned = Math.abs(me.across - offset) < 4 && Math.abs(wrap(input.heading - crabbed(Math.atan2(plan.along.x * dir, plan.along.z * dir), input.wind, input.speed))) < 0.12;
    const boom = this.phase === 'line' && inside && aligned && (settled || this.boomWas);
    if (boom && !this.boomWas) this.runs += 1;
    this.boomWas = boom;
    return { yaw, pitch, boom, line, phase: this.phase };
  }
}
