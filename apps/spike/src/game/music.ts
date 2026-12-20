/**
 * The soundtrack (the owner, 13/12): ten instrumental tracks made in Suno,
 * roots reggae and ska with the viola of sertanejo raiz, five moods in two
 * versions each (public/audio/music/<mood>-a|b.mp3). Which mood the moment
 * asks for, when a track starts and stops, and the silences between them.
 *
 * - canto: on the ground (the hangar, home, the village) on a fair day;
 * - manha: a sunny morning, from the hangar's door until the work starts (or 10:00);
 * - chuva: the ground on a rainy day, and flying inside a shower;
 * - servico: the spraying, once the work is under way, until 40 s after it stops;
 * - entressafra: on the ground in the off-season (the owner, 18/12), in the place of canto;
 * - susto: after a scare (a hard landing, a bounce, off the strip, a crash, the
 *   wheels a hand's breadth off the crop): once.
 *
 * Not wall to wall: after a track there is a silence (1 to 3 min in the air,
 * shorter on the ground), and the two versions take turns. A track runs to its
 * end when nothing else is asked; a different mood crossfades it out, and so
 * does the work's music when the work stops.
 *
 * Pure: no Web Audio, no clock; the randomness comes in. The tests read it.
 * game/audio.ts plays what it says.
 */
export type Mood = 'canto' | 'manha' | 'chuva' | 'servico' | 'susto' | 'entressafra';
export const MOODS: readonly Mood[] = ['canto', 'manha', 'chuva', 'servico', 'susto', 'entressafra'];
export const VERSIONS = ['a', 'b'] as const;

/** Seconds of the work's music after the spraying stops. */
export const WORK_GRACE = 40;
/** Seconds a scare keeps asking for its track: a minute to calm down before the work's music comes back over it. */
export const SCARE_WINDOW = 60;
/** The morning's music ends at this hour (minutes). */
export const MORNING_END = 10 * 60;

export interface MusicFacts {
  /** On the ground in a scene (the hangar, home, the village, the photo-novel). */
  ground: boolean;
  /** The day is rainy (showers, overcast), or it rains on the aircraft now. */
  rainy: boolean;
  raining: boolean;
  /** The clock, minutes, and whether the day is clear. */
  minutes: number;
  clear: boolean;
  /** Seconds since the contract's coverage last grew, and the coverage (0..1). */
  sinceWork: number;
  coverage: number;
  /** Seconds since the last scare (Infinity: none). */
  sinceScare: number;
  /** The work has started today (the morning's music is over). */
  workedToday: boolean;
  /** The off-season (game/campaign.ts, seasonOf): the ground's music is the entressafra's. */
  offSeason?: boolean;
}

/** The mood the moment asks for, or null (silence: the engine and the cerrado). */
export function wantMood(f: MusicFacts): Mood | null {
  if (f.sinceScare < SCARE_WINDOW) return 'susto';
  if (f.ground) return f.rainy ? 'chuva' : f.offSeason ? 'entressafra' : 'canto';
  if (f.coverage >= 0.06 && f.sinceWork < WORK_GRACE) return 'servico';
  if (f.raining) return 'chuva';
  if (f.clear && f.minutes < MORNING_END && !f.workedToday) return 'manha';
  return null;
}

export type MusicCommand = { play: string } | { fade: true } | null;

/**
 * The state of the music: what plays, the silence left, and which version
 * comes next for each mood. `step` once a frame; `ended` when a track ran out.
 */
export class MusicPlan {
  playing: Mood | null = null;
  /** Seconds of silence still owed before a new track (a different mood does not wait). */
  gap = 0;
  private next: Record<Mood, number> = { canto: 0, manha: 0, chuva: 0, servico: 0, susto: 0, entressafra: 0 };
  /** The scare's track played for this scare already. */
  private scared = false;
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    // The first version of each mood is a toss.
    for (const mood of MOODS) this.next[mood] = random() < 0.5 ? 0 : 1;
  }

  /**
   * A frame: `want` the mood asked for, `has(name)` whether a track's file is
   * loaded. Returns what to do now: play a track (crossfading what plays), fade
   * out, or nothing.
   */
  step(dt: number, want: Mood | null, has: (name: string) => boolean): MusicCommand {
    this.gap = Math.max(0, this.gap - dt);
    if (want !== 'susto') this.scared = false;
    if (want === this.playing) return null;
    // The work's music stops with the work; any other track runs to its end when nothing is asked.
    if (want === null) {
      if (this.playing === 'servico') {
        this.playing = null;
        this.gap = 20;
        return { fade: true };
      }
      return null;
    }
    if (want === 'susto' && this.scared) return null;
    // A new mood: no waiting if something else plays (it crossfades); after a silence, the gap first.
    if (this.playing === null && this.gap > 0 && want !== 'susto' && want !== 'servico') return null;
    const name = this.pick(want, has);
    if (!name) return null;
    if (want === 'susto') this.scared = true;
    this.playing = want;
    return { play: name };
  }

  /** The music turned off (the radio): nothing plays, and it comes back at once when turned on. */
  stopped(): void {
    this.playing = null;
    this.gap = 0;
  }

  /** The track ran out: a silence, then the moment decides again. `ground`: the shorter silence. */
  ended(ground: boolean): void {
    this.playing = null;
    this.gap = ground ? 20 + this.random() * 25 : 60 + this.random() * 120;
  }

  /** The next version of `mood` that is loaded, turn about. */
  private pick(mood: Mood, has: (name: string) => boolean): string | null {
    for (let tries = 0; tries < VERSIONS.length; tries += 1) {
      const version = VERSIONS[(this.next[mood] + tries) % VERSIONS.length]!;
      const name = `${mood}-${version}`;
      if (!has(name)) continue;
      this.next[mood] = (this.next[mood] + tries + 1) % VERSIONS.length;
      return name;
    }
    return null;
  }
}
