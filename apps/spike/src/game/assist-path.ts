/**
 * The assistance's path (owner, 15/12: the testers missed "indicadores no ar, para mostrar o caminho, a
 * curva"; a button ASSISTÊNCIA in the MENU, on in a new game, for every mission). Where to fly from here,
 * as a line of points in the air: to the next swath, down it at the boom's height, the teardrop turn at
 * its end onto the next one, and, with the work done or nothing to spray, round onto the strip's final.
 *
 * The curves are Dubins paths: the shortest way from one place and heading to another with a turn no
 * tighter than a radius the aircraft makes in a comfortable bank, so the line is one it can fly. Between
 * two swaths 15 m apart that is the teardrop (out, round, and back onto the next line), as the pilots
 * of the time turned.
 *
 * Pure: no Three, no DOM. It runs in the tests. world/assist-trail.ts draws it.
 */

export interface P2 {
  x: number;
  z: number;
}

/** A place and a heading, the game's (atan2(forward.x, forward.z)). */
export interface Pose extends P2 {
  heading: number;
}

/** Each point's part of the path: the take-off roll and climb, to the work, the work, the turn, the lead onto a line, the final. */
export type PathKind = 'roll' | 'climb' | 'ferry' | 'lead' | 'line' | 'turn' | 'final';

export interface PathPoint extends P2 {
  kind: PathKind;
  /** Along its own stretch, 0 at its start and 1 at its end (the heights ramp by it). */
  t: number;
  /** The path's heading here. */
  heading: number;
  /** On a straight stretch, m from its start: fixed in the world (the arches stand on every fourth mark). */
  s?: number;
}

/**
 * The tightest turn drawn, m. The owner (15/12): the curve must be one a beginner flies with the mouse alone.
 * The instructor asks a turn rate of 0.6 × the aim's lead on the nose (game/instructor.ts), so a 230 m curve at
 * 50 m/s wants the aim held about 21° ahead (some 48° of bank): following the balls with the mouse does it.
 * 170 m, the first try, wanted 28°, close to the 60° bank limit.
 */
export const TURN_RADIUS = 230;
/** The take-off: straight on past the strip's end this far, climbing, before any turn, m. */
export const CLIMB_OUT = 600;
/**
 * How far before a swath's edge the line starts, m: the approach the balls show (owner, 15/12: "e se ficar só na
 * aproximação do campo?"), long enough to line up on from wherever the player comes.
 */
export const LEAD = 400;
/** The final's length before the threshold, m. */
export const FINAL = 700;
/** The spacing of the points, m, and how much of the path is shown. */
export const STEP = 15;
export const REACH = 2600;

type Turn = 'L' | 'S' | 'R';
interface Dubins {
  types: [Turn, Turn, Turn];
  /** The three stretches, in turning radii. */
  lengths: [number, number, number];
  start: Pose;
  radius: number;
}

const TAU = Math.PI * 2;
const mod = (a: number): number => ((a % TAU) + TAU) % TAU;

/** The game's heading as a maths angle (x across, z up) and back. */
const toTheta = (heading: number): number => Math.PI / 2 - heading;
const toHeading = (theta: number): number => Math.PI / 2 - theta;

/** The shortest Dubins path from `a` to `b` (Shkel and Lumelsky's six words). */
export function dubins(a: Pose, b: Pose, radius = TURN_RADIUS): Dubins {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz) / radius;
  const theta = mod(Math.atan2(dz, dx));
  const al = mod(toTheta(a.heading) - theta);
  const be = mod(toTheta(b.heading) - theta);
  const sa = Math.sin(al);
  const sb = Math.sin(be);
  const ca = Math.cos(al);
  const cb = Math.cos(be);
  const cab = Math.cos(al - be);
  const words: { types: [Turn, Turn, Turn]; lengths: [number, number, number] }[] = [];
  // LSL
  {
    const p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
    if (p2 >= 0) {
      const t1 = Math.atan2(cb - ca, d + sa - sb);
      words.push({ types: ['L', 'S', 'L'], lengths: [mod(-al + t1), Math.sqrt(p2), mod(be - t1)] });
    }
  }
  // RSR
  {
    const p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
    if (p2 >= 0) {
      const t1 = Math.atan2(ca - cb, d - sa + sb);
      words.push({ types: ['R', 'S', 'R'], lengths: [mod(al - t1), Math.sqrt(p2), mod(-be + t1)] });
    }
  }
  // LSR
  {
    const p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb);
    if (p2 >= 0) {
      const p = Math.sqrt(p2);
      const t2 = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
      words.push({ types: ['L', 'S', 'R'], lengths: [mod(-al + t2), p, mod(-be + t2)] });
    }
  }
  // RSL
  {
    const p2 = -2 + d * d + 2 * cab - 2 * d * (sa + sb);
    if (p2 >= 0) {
      const p = Math.sqrt(p2);
      const t2 = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
      words.push({ types: ['R', 'S', 'L'], lengths: [mod(al - t2), p, mod(be - t2)] });
    }
  }
  // RLR
  {
    const c = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
    if (Math.abs(c) <= 1) {
      const p = mod(TAU - Math.acos(c));
      const t = mod(al - Math.atan2(ca - cb, d - sa + sb) + p / 2);
      words.push({ types: ['R', 'L', 'R'], lengths: [t, p, mod(al - be - t + p)] });
    }
  }
  // LRL
  {
    const c = (6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8;
    if (Math.abs(c) <= 1) {
      const p = mod(TAU - Math.acos(c));
      const t = mod(-al - Math.atan2(ca - cb, d + sa - sb) + p / 2);
      words.push({ types: ['L', 'R', 'L'], lengths: [t, p, mod(be - al - t + p)] });
    }
  }
  let best = words[0]!;
  const total = (w: (typeof words)[number]): number => w.lengths[0] + w.lengths[1] + w.lengths[2];
  for (const word of words) if (total(word) < total(best)) best = word;
  return { ...best, start: a, radius };
}

export function dubinsLength(path: Dubins): number {
  return (path.lengths[0] + path.lengths[1] + path.lengths[2]) * path.radius;
}

/** The place and heading `s` metres along a Dubins path. */
export function dubinsAt(path: Dubins, s: number): Pose {
  let x = 0;
  let y = 0;
  let theta = toTheta(path.start.heading);
  let left = Math.max(0, s / path.radius);
  for (let i = 0; i < 3; i += 1) {
    const u = Math.min(left, path.lengths[i]!);
    const type = path.types[i]!;
    if (type === 'S') {
      x += Math.cos(theta) * u;
      y += Math.sin(theta) * u;
    } else if (type === 'L') {
      x += Math.sin(theta + u) - Math.sin(theta);
      y += -Math.cos(theta + u) + Math.cos(theta);
      theta += u;
    } else {
      x += -Math.sin(theta - u) + Math.sin(theta);
      y += Math.cos(theta - u) - Math.cos(theta);
      theta -= u;
    }
    left -= u;
    if (left <= 0) break;
  }
  return { x: path.start.x + x * path.radius, z: path.start.z + y * path.radius, heading: toHeading(theta) };
}

/**
 * Which straight line of the way a mark is on: its heading and its offset across, rounded. The approach and the
 * swath after it share one (the same heading, the same line), so an arch passed on the approach holds for both.
 */
export function lineKey(p: { x: number; z: number; heading: number }): string {
  const across = p.x * Math.cos(p.heading) - p.z * Math.sin(p.heading);
  return `${Math.round(wrapHeading(p.heading) * 100)}:${Math.round(across)}`;
}
const wrapHeading = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** A swath as the cockpit gives it: its two ends on the centre line, and the way the next one lies. */
export interface SwathGuide {
  ends: readonly [P2, P2];
  /** Across the swaths, toward the next one (unit). */
  normal: P2;
  /** The swaths' spacing, m. */
  spacing: number;
}

export interface Strip {
  from: P2;
  to: P2;
}

export interface AssistInput {
  me: Pose;
  /** On the wheels, and the height over the ground, m: on a strip, lined up, the way starts with the take-off. */
  onGround?: boolean;
  height?: number;
  /** The next swath to fly, or null: no work left. */
  swath: SwathGuide | null;
  /** Go and land: the work is done, the tank is dry, or there is nothing to spray. */
  land: boolean;
  strips: readonly Strip[];
}

const sub = (a: P2, b: P2): P2 => ({ x: a.x - b.x, z: a.z - b.z });
const dot = (a: P2, b: P2): number => a.x * b.x + a.z * b.z;
const headingOf = (v: P2): number => Math.atan2(v.x, v.z);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

interface Pass {
  from: P2;
  to: P2;
  normal: P2;
  spacing: number;
}

/** How far the planned route goes, m: the shown part (REACH) is cut from it. */
const PLAN = 4500;
/** Off the planned route by more than this (m, or rad of heading), it is planned again from here. */
const OFF_ROUTE = 45;
const OFF_HEADING = 0.9;

/**
 * The path from the aircraft on, kept between frames. It is planned once and stays put in the world, so
 * the aircraft flies past its marks; it is planned again only when the aircraft leaves it, the target
 * changes or its end is near. The pass being flown stays the pass until its far edge (the cockpit's next
 * swath moves on once a band is more than half done), and the end chosen to enter a swath does not
 * flicker between two near-equal ways.
 */
export class AssistPath {
  private pass: Pass | null = null;
  /** The take-off being flown: the strip's run from where the roll starts, and its end. */
  private takeoff: { from: P2; to: P2 } | null = null;
  private entry: { key: string; end: number } | null = null;
  private route: PathPoint[] = [];
  private routeKey = '';
  private at = 0;
  /** The part ahead of the aircraft, at most REACH long. */
  points: PathPoint[] = [];
  /** How many times the route was planned (the tests read it). */
  plans = 0;

  reset(): void {
    this.pass = null;
    this.takeoff = null;
    this.entry = null;
    this.route = [];
    this.routeKey = '';
    this.at = 0;
    this.points = [];
  }

  update(input: AssistInput): PathPoint[] {
    const me = input.me;
    const key = this.target(input);
    let replan = key !== this.routeKey || this.route.length === 0;
    if (!replan) {
      // The nearest mark from the last one on (the aircraft only goes forward along it).
      let best = this.at;
      let bestD = Infinity;
      for (let i = this.at; i < Math.min(this.route.length, this.at + 40); i += 1) {
        const d = Math.hypot(this.route[i]!.x - me.x, this.route[i]!.z - me.z);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      this.at = best;
      const mark = this.route[best]!;
      const lastStretch = this.route.length - best < 6 && this.route[this.route.length - 1]!.kind !== 'line' && this.route[this.route.length - 1]!.kind !== 'final';
      if (bestD > OFF_ROUTE || Math.abs(wrap(mark.heading - me.heading)) > OFF_HEADING || lastStretch) replan = true;
    }
    if (replan) {
      this.route = this.plan(input);
      this.routeKey = key;
      this.at = 0;
      this.plans += 1;
    }
    const shown = Math.ceil(REACH / STEP);
    this.points = this.route.slice(this.at, this.at + shown);
    return this.points;
  }

  /**
   * Where the hand on the aim points (main.ts): the line of the arches (the approach and the swath, or the final),
   * `ahead` m past the aircraft's foot on it, pure pursuit, as a pilot lines up by eye. Null when the aircraft is
   * far off that line or heading away from it (more than 75°): then the way there is the player's.
   */
  lineCarrot(me: Pose, ahead: number, near: number, shown: ReadonlySet<PathKind>): PathPoint | null {
    const first = this.points.findIndex((p) => shown.has(p.kind));
    if (first < 0) return null;
    let last = first;
    while (last + 1 < this.points.length && shown.has(this.points[last + 1]!.kind) && Math.abs(wrap(this.points[last + 1]!.heading - this.points[first]!.heading)) < 0.01) last += 1;
    const a = this.points[first]!;
    const u = { x: Math.sin(a.heading), z: Math.cos(a.heading) };
    const rel = sub(me, a);
    const along = dot(rel, u);
    const across = rel.x * u.z - rel.z * u.x;
    if (Math.abs(across) > near || along < -near || Math.abs(wrap(me.heading - a.heading)) > 1.3) return null;
    const at = along + ahead;
    // The mark nearest that point, for its height and kind.
    const index = Math.min(last, first + Math.max(0, Math.round(at / STEP)));
    const mark = this.points[index]!;
    return { ...mark, x: a.x + u.x * at, z: a.z + u.z * at };
  }

  /** Which target the route goes to now; the pass is found or let go here. */
  private target(input: AssistInput): string {
    const me = input.me;
    const rest = this.workTarget(input);
    // The take-off (owner, 15/12: the balls "não consideram a decolagem"): on a strip, lined up, the way runs
    // down the strip and climbs straight out before it turns. It holds until the climb-out's end or 40 m up.
    if (this.takeoff) {
      const { from, to } = this.takeoff;
      const along = sub(to, from);
      const length = Math.hypot(along.x, along.z);
      const u = { x: along.x / length, z: along.z / length };
      const s = dot(sub(me, from), u);
      if (s > length + CLIMB_OUT - 2 * STEP || (!input.onGround && (input.height ?? 0) > 40) || Math.abs(wrap(me.heading - headingOf(u))) > 0.8) this.takeoff = null;
    }
    if (!this.takeoff && input.onGround && !input.land) {
      for (const strip of input.strips) {
        for (const [a, b] of [[strip.from, strip.to], [strip.to, strip.from]] as const) {
          const along = sub(b, a);
          const length = Math.hypot(along.x, along.z);
          const u = { x: along.x / length, z: along.z / length };
          const rel = sub(me, a);
          const s = dot(rel, u);
          const across = Math.abs(rel.x * u.z - rel.z * u.x);
          if (across < 25 && s > -60 && s < length - 100 && Math.abs(wrap(me.heading - headingOf(u))) < 0.5) this.takeoff = { from: a, to: b };
        }
      }
    }
    if (this.takeoff) return `takeoff:${Math.round(this.takeoff.to.x)},${Math.round(this.takeoff.to.z)}|${rest}`;
    return rest;
  }

  /** The target past the take-off: the strip to land on, the pass being flown or the swath to fly. */
  private workTarget(input: AssistInput): string {
    const me = input.me;
    if (input.land || !input.swath) {
      this.pass = null;
      return 'land';
    }
    const swath = input.swath;
    const round = (p: P2): string => `${Math.round(p.x)},${Math.round(p.z)}`;
    const swathKey = `${round(swath.ends[0])}:${round(swath.ends[1])}`;
    if (this.pass) {
      const pass = this.pass;
      const along = sub(pass.to, pass.from);
      const length = Math.hypot(along.x, along.z);
      const u = { x: along.x / length, z: along.z / length };
      const rel = sub(me, pass.from);
      const s = dot(rel, u);
      const across = Math.abs(rel.x * u.z - rel.z * u.x);
      if (s > length + 40 || across > 60 || Math.abs(wrap(me.heading - headingOf(u))) > 1.4) this.pass = null;
    }
    if (!this.pass) {
      // On a pass: lined up with the swath, near its line and between its ends (or just short of them).
      const [a, b] = swath.ends;
      for (const [from, to] of [[a, b], [b, a]] as const) {
        const along = sub(to, from);
        const length = Math.hypot(along.x, along.z);
        const u = { x: along.x / length, z: along.z / length };
        const rel = sub(me, from);
        const s = dot(rel, u);
        const across = Math.abs(rel.x * u.z - rel.z * u.x);
        const aligned = Math.abs(wrap(me.heading - headingOf(u))) < 0.5;
        if (aligned && across < 30 && s > -LEAD - 30 && s < length) {
          this.pass = { from, to, normal: swath.normal, spacing: swath.spacing };
          break;
        }
      }
    }
    // While on a pass the cockpit's swath moving on to the next one does not change the route.
    return this.pass ? `pass:${round(this.pass.from)}:${round(this.pass.to)}` : `swath:${swathKey}`;
  }

  private plan(input: AssistInput): PathPoint[] {
    const out: PathPoint[] = [];
    let budget = PLAN;
    let me = input.me;
    // The line from a to b, from `from` m on: `kind` marks every STEP from a (so they stay put in the world).
    const straight = (a: P2, b: P2, kind: PathKind, from = 0): void => {
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 1 || budget <= 0) return;
      const heading = Math.atan2(b.x - a.x, b.z - a.z);
      const first = Math.ceil(Math.max(0, from) / STEP) * STEP;
      const end = Math.min(length, first + budget);
      for (let s = first; s <= end; s += STEP) {
        const k = s / length;
        out.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, kind, t: k, heading, s });
      }
      budget -= end - first;
    };
    const curve = (path: Dubins, kind: PathKind): void => {
      if (dubinsLength(path) < 1) return;
      const length = dubinsLength(path);
      if (budget <= 0) return;
      const end = Math.min(length, budget);
      for (let s = 0; s < end; s += STEP) {
        const at = dubinsAt(path, s);
        out.push({ x: at.x, z: at.z, kind, t: length > 0 ? s / length : 1, heading: at.heading });
      }
      budget -= end;
    };

    if (this.takeoff) {
      // Down the strip from the aircraft, then straight out, climbing; the rest of the way from there.
      const { from, to } = this.takeoff;
      const along = sub(to, from);
      const length = Math.hypot(along.x, along.z);
      const u = { x: along.x / length, z: along.z / length };
      const s = dot(sub(me, from), u);
      straight(from, to, 'roll', Math.max(0, s));
      const out0 = { x: to.x + u.x * CLIMB_OUT, z: to.z + u.z * CLIMB_OUT };
      straight(to, out0, 'climb', STEP);
      me = { x: out0.x, z: out0.z, heading: headingOf(u) };
    }

    if (input.land || !input.swath) {
      // Round onto the final of the strip's end that is nearest to fly to.
      let best: { path: Dubins; final: Pose; threshold: P2; length: number } | null = null;
      for (const strip of input.strips) {
        for (const [a, b] of [[strip.from, strip.to], [strip.to, strip.from]] as const) {
          const along = sub(b, a);
          const length = Math.hypot(along.x, along.z);
          const u = { x: along.x / length, z: along.z / length };
          // Touch down a little past the threshold.
          const threshold = { x: a.x + u.x * 40, z: a.z + u.z * 40 };
          const final = { x: threshold.x - u.x * FINAL, z: threshold.z - u.z * FINAL, heading: headingOf(u) };
          const path = dubins(me, final);
          const total = dubinsLength(path);
          if (!best || total < best.length) best = { path, final, threshold, length: total };
        }
      }
      if (best) {
        curve(best.path, 'ferry');
        straight(best.final, best.threshold, 'final');
      }
      return out;
    }

    const swath = input.swath;
    const nextLine = (entry: P2, exit: P2, from: Pose, kind: PathKind): void => {
      const along = sub(exit, entry);
      const length = Math.hypot(along.x, along.z);
      if (length < 1) return;
      const u = { x: along.x / length, z: along.z / length };
      const lead = { x: entry.x - u.x * LEAD, z: entry.z - u.z * LEAD, heading: headingOf(u) };
      curve(dubins(from, lead), kind);
      straight(lead, entry, 'lead');
      straight(entry, exit, 'line');
    };
    if (this.pass) {
      const pass = this.pass;
      const along = sub(pass.to, pass.from);
      const length = Math.hypot(along.x, along.z);
      const u = { x: along.x / length, z: along.z / length };
      const s = dot(sub(me, pass.from), u);
      // The rest of this pass, at the boom's height (from a lead's length before its edge).
      if (s < 0) straight({ x: pass.from.x - u.x * LEAD, z: pass.from.z - u.z * LEAD }, pass.from, 'lead', s + LEAD);
      straight(pass.from, pass.to, 'line', Math.max(0, s));
      // The next line: the cockpit's, or, while it still shows this one, the neighbour.
      const mid = (p: P2, q: P2): P2 => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 });
      const same = Math.hypot(mid(swath.ends[0], swath.ends[1]).x - mid(pass.from, pass.to).x, mid(swath.ends[0], swath.ends[1]).z - mid(pass.from, pass.to).z) < pass.spacing / 2;
      const shift = same ? { x: pass.normal.x * pass.spacing, z: pass.normal.z * pass.spacing } : { x: 0, z: 0 };
      const n0 = { x: swath.ends[0].x + shift.x, z: swath.ends[0].z + shift.z };
      const n1 = { x: swath.ends[1].x + shift.x, z: swath.ends[1].z + shift.z };
      // Entered from the end nearer this pass' far end, the other way.
      const [entry, exit] = Math.hypot(n0.x - pass.to.x, n0.z - pass.to.z) <= Math.hypot(n1.x - pass.to.x, n1.z - pass.to.z) ? [n0, n1] : [n1, n0];
      nextLine(entry, exit, { x: pass.to.x, z: pass.to.z, heading: headingOf(u) }, 'turn');
      return out;
    }

    // To the work: whichever end is the shorter way in.
    const [a, b] = swath.ends;
    const key = `${Math.round(a.x)},${Math.round(a.z)},${Math.round(b.x)},${Math.round(b.z)}`;
    const leadPose = (from: P2, to: P2): Pose => {
      const along = sub(to, from);
      const length = Math.hypot(along.x, along.z);
      const u = { x: along.x / length, z: along.z / length };
      return { x: from.x - u.x * LEAD, z: from.z - u.z * LEAD, heading: headingOf(u) };
    };
    const lengths = [dubinsLength(dubins(me, leadPose(a, b))), dubinsLength(dubins(me, leadPose(b, a)))];
    let end = lengths[0]! <= lengths[1]! ? 0 : 1;
    // Keep the end chosen unless the other is clearly shorter.
    if (this.entry?.key === key && end !== this.entry.end && lengths[end]! > lengths[this.entry.end]! * 0.8) end = this.entry.end;
    this.entry = { key, end };
    const [entry, exit] = end === 0 ? [a, b] : [b, a];
    nextLine(entry, exit, me, 'ferry');
    return out;
  }
}
