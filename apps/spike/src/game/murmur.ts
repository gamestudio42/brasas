/**
 * The characters' speech as a made-up language (owner, 12/12: talk you hear
 * but cannot make out, like the small talk of life-sim games): no words, the
 * line's own syllables in each one's voice, timed with the typing. Pure: the
 * plan of a line (which letter sounds, at what pitch, how) is worked out here;
 * game/audio.ts sings it with three formants.
 *
 * - a syllable is a vowel group with the consonant before it: a burst for
 *   b, p, t, d, k, g; a hiss for s, z, x, f, v, j; a hum for m, n; a roll for l, r;
 *   its formants slide in from the consonant and on into a second vowel ("ou");
 * - a hiss closing a word is its own puff; spaces and punctuation are silence;
 * - the pitch falls along a sentence, some syllables are stressed, and the last
 *   ones before a question mark rise.
 */
export type Voice = {
  /** The voice's middle, Hz. */
  pitch: number;
  /** How long a syllable rings, s. */
  length: number;
  /** The oscillator. */
  wave: OscillatorType;
  /** A nasal voice goes through a narrow band. */
  nasal?: boolean;
  /** A hoarse voice has breath in it. */
  hoarse?: number;
  /** Wobble of pitch between syllables, 0..1. */
  wobble: number;
  /** Brightness: the low-pass over the voice, Hz. */
  bright: number;
};

/** Juvenal low and lazy, Dulce middle and firm, Rosália high and quick, Ozias low and hoarse, Bilé nasal, Haroldo middle and slow, Cida high and soft. */
export const VOICES: Record<string, Voice> = {
  juvenal: { pitch: 112, length: 0.085, wave: 'sawtooth', wobble: 0.1, bright: 900 },
  dulce: { pitch: 185, length: 0.06, wave: 'square', wobble: 0.04, bright: 1500 },
  rosalia: { pitch: 265, length: 0.045, wave: 'triangle', wobble: 0.12, bright: 2200 },
  ozias: { pitch: 96, length: 0.075, wave: 'sawtooth', hoarse: 0.5, wobble: 0.06, bright: 800 },
  bile: { pitch: 170, length: 0.055, wave: 'square', nasal: true, wobble: 0.1, bright: 1300 },
  haroldo: { pitch: 150, length: 0.09, wave: 'triangle', wobble: 0.03, bright: 1200 },
  cida: { pitch: 245, length: 0.055, wave: 'sine', wobble: 0.05, bright: 1700 },
  kaminski: { pitch: 122, length: 0.07, wave: 'sawtooth', wobble: 0.05, bright: 1000 },
  vidal: { pitch: 160, length: 0.06, wave: 'square', wobble: 0.08, bright: 1600 },
  tiao: { pitch: 230, length: 0.05, wave: 'triangle', wobble: 0.1, bright: 2000 },
  nenem: { pitch: 285, length: 0.045, wave: 'triangle', wobble: 0.14, bright: 2300 },
  bar: { pitch: 132, length: 0.07, wave: 'sawtooth', wobble: 0.06, bright: 1000 },
  mulher: { pitch: 225, length: 0.055, wave: 'square', wobble: 0.08, bright: 1700 },
  // The long campaign's clients: Arlindo thin and hoarse, Ingrid firm and slow, Takeda low and soft, Moura deep and loud.
  arlindo: { pitch: 150, length: 0.07, wave: 'sawtooth', hoarse: 0.6, wobble: 0.14, bright: 1100 },
  ingrid: { pitch: 200, length: 0.075, wave: 'square', wobble: 0.02, bright: 1600 },
  takeda: { pitch: 118, length: 0.09, wave: 'sine', wobble: 0.03, bright: 900 },
  moura: { pitch: 98, length: 0.065, wave: 'sawtooth', wobble: 0.09, bright: 1100 },
};

/** Each vowel: a share of the voice's pitch (i above a above u), and its three formants, Hz. */
const VOWELS: Record<string, [number, number, number, number]> = {
  a: [1.0, 760, 1320, 2500],
  e: [1.06, 470, 1900, 2600],
  i: [1.12, 300, 2250, 2950],
  o: [0.96, 500, 900, 2450],
  u: [0.92, 330, 800, 2350],
};
/** The consonant before a vowel, as it sounds: a burst, a hiss, a hum, a roll. */
export type Onset = 'none' | 'stop' | 'hiss' | 'nasal' | 'liquid';
const STOPS = new Set(['b', 'p', 't', 'd', 'k', 'g', 'q', 'c']);
const HISS = new Set(['s', 'z', 'x', 'f', 'v', 'ç', 'j', 'h']);
const NASALS = new Set(['m', 'n']);
const LIQUIDS = new Set(['l', 'r']);
/** Where the second formant starts from after each consonant (its locus), Hz. */
const LOCUS: Record<string, number> = { b: 900, p: 900, m: 900, f: 1000, v: 1000, t: 1700, d: 1700, n: 1700, s: 1700, z: 1700, l: 1400, r: 1300, k: 2000, g: 2000, q: 2000, c: 2000, x: 1900, j: 1900, ç: 1700, h: 1500 };
/** The hiss's band, Hz: s sharp, x and j lower, f soft and high. */
const HISS_BAND: Record<string, number> = { s: 5200, z: 4800, ç: 5200, x: 3000, j: 2800, f: 6500, v: 6000, h: 2000 };

export interface Syllable {
  /** Seconds from the line's start. */
  at: number;
  /** A sung vowel (with its consonant before it), or a hiss alone at a word's end. */
  kind: 'voiced' | 'noise';
  /** Hz, at the vowel's start; it slides to `pitchEnd`. */
  pitch: number;
  pitchEnd: number;
  /** The vowel's first two formants, Hz (for a hiss, its band and its top). */
  formants: [number, number];
  /** The third formant, Hz. */
  f3: number;
  /** A second vowel it glides into (a diphthong: "ou", "ei"), or the same. */
  to: [number, number];
  /** The consonant before, how long, its band (a hiss) and the second formant's start. */
  onset: Onset;
  onsetLength: number;
  onsetBand: number;
  locus: number;
  /** Seconds, the whole syllable. */
  length: number;
  /** 0..1. */
  level: number;
}

/** A letter's base form: lower case, no accent (ç kept). */
function bare(letter: string): string {
  if (letter === 'ç' || letter === 'Ç') return 'ç';
  return letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const isVowel = (letter: string): boolean => letter in VOWELS;
const isLetter = (letter: string): boolean => /[a-zç]/.test(letter);

/** A small deterministic hash, 0..1. */
const hash = (n: number): number => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * What the letter at `index` of `text` sounds like, or null for silence. The talk
 * is made of syllables, not letters (a made-up language, like the small talk of
 * life-sim games): only a vowel that starts a vowel group sounds, carrying the
 * consonant before it and gliding into the vowel after it; a hiss at a word's
 * end (the s of "mas") is a puff of its own; every other letter is silent.
 * The pitch falls along the sentence, rises before a question mark, and
 * some syllables, picked by the text itself, are stressed.
 * `at` is left 0: the caller places it (the typing's own clock, or `plan`).
 */
export function syllableOf(voice: Voice, text: string, index: number): Syllable | null {
  const letter = bare(text[index] ?? '');
  if (!isLetter(letter)) return null;
  const prev = bare(text[index - 1] ?? '');
  const next = bare(text[index + 1] ?? '');
  const length = voice.length * 2.4;
  const base = { at: 0, pitchEnd: 0, f3: 2600, to: [0, 0] as [number, number], onset: 'none' as Onset, onsetLength: 0, onsetBand: 0, locus: 0 };
  if (!isVowel(letter)) {
    // A hiss closing a word (no vowel after it): its own short puff.
    if (HISS.has(letter) && !isVowel(next) && (!isLetter(next) || !isLetter(bare(text[index + 2] ?? '')))) {
      const band = HISS_BAND[letter] ?? 4000;
      return { ...base, kind: 'noise', pitch: 0, pitchEnd: 0, formants: [band, band * 1.4], length: length * 0.45, level: 0.35 };
    }
    return null;
  }
  // Inside a vowel group the first vowel already sang this one.
  if (isVowel(prev)) return null;
  const vowel = VOWELS[letter]!;
  const glide = isVowel(next) ? VOWELS[next]! : vowel;
  // The consonant just before, if any.
  let onset: Onset = 'none';
  if (STOPS.has(prev)) onset = 'stop';
  else if (HISS.has(prev)) onset = 'hiss';
  else if (NASALS.has(prev)) onset = 'nasal';
  else if (LIQUIDS.has(prev)) onset = 'liquid';
  // Where in its sentence: the pitch drifts down from its start to its end.
  const before = text.slice(0, index);
  const from = Math.max(before.lastIndexOf('.'), before.lastIndexOf('!'), before.lastIndexOf('?')) + 1;
  const rest = text.slice(index).search(/[.!?]/);
  const to = rest < 0 ? text.length : index + rest;
  const place = (index - from) / Math.max(1, to - from);
  const fall = 1.06 - 0.12 * place;
  // A question: the last letters before its '?' climb.
  let rise = 1;
  const ahead = text.slice(index, index + 8);
  const mark = ahead.search(/[?.!]/);
  if (mark >= 0 && ahead[mark] === '?') rise = 1 + 0.07 * (8 - mark);
  const jitter = 1 + (hash(index * 7.1 + text.length) - 0.5) * 2 * voice.wobble;
  const stressed = hash(index * 3.7 + text.length * 0.31) > 0.66;
  const pitch = voice.pitch * vowel[0] * jitter * rise * fall * (stressed ? 1.08 : 1);
  return {
    ...base,
    kind: 'voiced',
    pitch,
    // A statement's syllables sag a little; a question's climb.
    pitchEnd: pitch * (rise > 1 ? 1.06 : 0.93),
    formants: [vowel[1], vowel[2]],
    f3: vowel[3],
    to: [glide[1], glide[2]],
    onset,
    onsetLength: onset === 'stop' ? 0.03 : onset === 'hiss' ? 0.07 : onset === 'nasal' ? 0.05 : onset === 'liquid' ? 0.03 : 0,
    onsetBand: onset === 'hiss' ? (HISS_BAND[prev] ?? 4000) : onset === 'stop' ? 2200 : 0,
    locus: LOCUS[prev] ?? vowel[2],
    length: length * (stressed ? 1.25 : 1) * (glide === vowel ? 1 : 1.2),
    level: stressed ? 1 : 0.8,
  };
}

/** The whole line, a syllable per sounding letter, at `rate` letters a second. */
export function plan(voice: Voice, text: string, rate: number): Syllable[] {
  const out: Syllable[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const syllable = syllableOf(voice, text, index);
    if (syllable) out.push({ ...syllable, at: index / rate });
  }
  return out;
}

export function voiceOf(who: string): Voice {
  return VOICES[who] ?? VOICES.dulce!;
}
