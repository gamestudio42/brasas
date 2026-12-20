import { ENGINE_WORKLET, boxerLift, doppler, engineRpm, groundEcho, missChance } from './engine-voice';
import { MOODS, MusicPlan, VERSIONS, type Mood } from './music';

/** The engine's level while the dash radio plays in flight: −2.5 dB (owner, 13/12: "abafa muito pouco"). */
export const DASH_RADIO_DUCK = 10 ** (-2.5 / 20);
/** The engine over the rest of the mix: +4.4 dB since 13/12 (owner: "o volume do motor achei baixo, o vento gostei"). */
export const ENGINE_LIFT = 10 ** (4.4 / 20);
import { plan, syllableOf, voiceOf, type Syllable } from './murmur';
import { BASE_URL } from '../env';
import { lang } from './lang';
import { clipId, clipKey, lineKey } from './radio-voice';

/**
 * The sound. Made here with WebAudio: the piston engine
 * following the throttle (a six-cylinder boxer made pulse by pulse,
 * game/engine-voice.ts; it misses and pops with the smoke on the old aircraft,
 * runs smooth on the new one, echoes off the ground when low and shifts with
 * Doppler seen from outside; the MENU can switch to the old, plainer voice), the wind growing with speed, the boom's hiss, the AM radio's
 * static (worse on the old aircraft) and its beep when the line changes, the
 * stall horn, the crash, and the clicks of the clipboard and the hangar; the
 * characters' murmur (game/murmur.ts). From recordings (Freesound, CC0, by way of
 * the Prestes project; public/audio, docs/REUSE.md): the Cerrado's ambience by
 * the hour, birds, cattle, a rooster, a dog, the church bell, gusts of wind,
 * and the clipboard's paper.
 *
 * The browser keeps audio off until the first gesture: nothing sounds before
 * the first click or key, then everything fades in.
 */
export interface AudioFrame {
  /** Lever, 0..1. */
  throttle: number;
  /** Airspeed, m/s. */
  speed: number;
  spraying: boolean;
  /** The engine coughing now (the exhaust's burst of smoke). */
  coughing: boolean;
  /** How rough the engine runs, 0 (new) to 1 (stage 0). */
  rough: number;
  /** The radio's static, as the panel draws it (specks per frame). */
  staticLevel: number;
  radioOn: boolean;
  /** In the air below the stall margin. */
  stalling: boolean;
  /** The world's sounds are off (the hangar, a photo-novel). */
  quiet: boolean;
  /** Height over the ground, m: the ambience is near the ground. */
  height?: number;
  /** The ignition key: off, the engine is silent and its rpm runs down (owner, 13/12). */
  engineOn?: boolean;
  /** The hour of the day, 0..24. */
  hour?: number;
  /** What is below: the town, a farm seat, or the open land. */
  place?: 'town' | 'farm' | 'open';
  /** The wind, m/s. */
  wind?: number;
  /** How hard it rains on the plane, 0..1 (world/rain.ts). */
  rain?: number;
  /** On its wheels (idles at a crawl). */
  onGround?: boolean;
  /** The aircraft closing on the camera, m/s (away: negative), and how far, m: the Doppler and the fall-off. */
  closing?: number;
  distance?: number;
  /** The engine's loudness from its parts (game/parts.ts: the new propeller is quieter), 1 by default. */
  loudness?: number;
  /** How near, 0..1: a herd (the strayed cattle), a farmyard (a farm's seat: the pig and the hens), a fire (the queimada). */
  herd?: number;
  yard?: number;
  fire?: number;
}

/**
 * The engine's voice (the MENU's A/B/C): the boxer made pulse by pulse, the
 * first, plainer one, or the boxer softer over a real light aircraft's
 * recording (engine-idle and engine-flight, Freesound CC0).
 */
export type EngineVoice = 'boxer' | 'antigo' | 'gravado';

/** The recordings, under public/audio. */
/** cattle-herd and farmyard: Freesound CC0 (docs: brasas/sons/CREDITOS.md); fire: made in code (scripts, 20/12). */
const BEDS = ['hour-dawn', 'hour-day', 'hour-dusk', 'bed-cerrado', 'bed-pasture', 'cattle-herd', 'farmyard', 'fire'] as const;
const ONESHOTS = ['bird-seriema', 'bird-bem-te-vi', 'bird-maritaca', 'cattle', 'rooster', 'dog-far', 'church-bell', 'gust', 'communique-arrived', 'messenger-arrived', 'messenger-left', 'phone-ring'] as const;
type OneShot = (typeof ONESHOTS)[number];
/**
 * The aircraft's own recordings (Freesound, CC0; public/audio/sfx, docs/REUSE.md).
 * Each one that loads takes its procedural voice's place; one that is missing
 * leaves that voice made in code. `?som=proc` keeps them all in code.
 */
const LOOPS = ['engine-idle', 'engine-flight', 'wind', 'spray', 'static', 'horn'] as const;
const HITS = ['crash', 'thud', 'click'] as const;
type Loop = (typeof LOOPS)[number];
/** Which one-shots belong where. */
const CALLS: Record<'town' | 'farm' | 'open', OneShot[]> = {
  town: ['church-bell', 'dog-far', 'bird-bem-te-vi', 'rooster'],
  farm: ['cattle', 'rooster', 'dog-far', 'bird-bem-te-vi', 'bird-seriema'],
  open: ['bird-seriema', 'bird-maritaca', 'bird-bem-te-vi', 'bird-seriema'],
};

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private radioBus: GainNode | null = null;
  /** The voices' limiter, into the master, and the voices' volume before it. */
  private voiceBus: DynamicsCompressorNode | null = null;
  private voiceGain: GainNode | null = null;
  /** The radio's voices: their volume, then the AM band with a little grit, into the radio. */
  private radioVoice: GainNode | null = null;
  /** The hiss under a radio line while it is spoken. */
  private radioBed: GainNode | null = null;
  /** When the last syllable ends, ctx time: the ambience ducks until then. */
  private lastVoice = -1;
  private engine: { osc: OscillatorNode; sub: OscillatorNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  /** The boxer (game/engine-voice.ts), once its worklet loads; the bus both voices go through, with the ground's echo. */
  private boxer: { node: AudioWorkletNode; gain: GainNode } | null = null;
  private engineBus: { gain: GainNode; delay: DelayNode; echo: GainNode } | null = null;
  /** The ambience's way out: a gain and the low-pass of the engine's noise over it. */
  private outside: { gain: GainNode; muffle: BiquadFilterNode } | null = null;
  private rpm = 750;
  private lastPop = 0;
  private coughWas = false;
  voice: EngineVoice = 'boxer';
  private wind: { filter: BiquadFilterNode; gain: GainNode } | null = null;
  private hiss: GainNode | null = null;
  /** The rain: a hiss of drops and their drumming on the fabric and the tin. */
  private rainVoice: { hiss: GainNode; drum: GainNode; drumFilter: BiquadFilterNode } | null = null;
  private staticGain: GainNode | null = null;
  private horn: { osc: OscillatorNode; gain: GainNode } | null = null;
  private noise: AudioBuffer | null = null;
  private time = 0;
  private volumes = { master: 0.8, radio: 0.7, voices: 1, music: 0.7 };
  /** The soundtrack (game/music.ts): its bus (the MENU's volume), its level (lower in the air, under a voice), what plays. */
  private musicBus: GainNode | null = null;
  private musicLevel: GainNode | null = null;
  /** The music's two ways out: clean (the scenes on the ground) and the dash radio's small speaker (flight). */
  private musicSpeaker: { clean: GainNode; small: GainNode } | null = null;
  /** The engine's level under the dash radio: down 2.5 dB while it plays in the air. */
  private engineDuck: GainNode | null = null;
  /** The engine's loudness from its parts (AudioFrame.loudness). */
  private loudness = 1;
  private readonly musicPlan = new MusicPlan();
  private musicNow: { source: AudioBufferSourceNode; gain: GainNode; name: string } | null = null;
  /** The track ran out by itself this frame (not faded): the plan hears it next frame. */
  private musicEnded = false;
  private readonly buffers = new Map<string, AudioBuffer>();
  private beds: { name: string; gain: GainNode }[] = [];
  private nextCall = 6;
  private nextGust = 20;
  /** The murmur's last syllable, ctx time: syllables closer than the voice allows are skipped. */
  private lastSyllable = 0;
  private speaking: AudioScheduledSourceNode[] = [];
  /**
   * The radio's spoken voice (game/radio-voice.ts, owner 15/12): the clips there for the
   * game's language, id to length, once public/audio/radio/<lang>/index.json loads; null
   * until then, or with `?voz=0`, and the radio murmurs.
   */
  private radioClips: Record<string, number> | null = null;
  private readonly radioClipBuffers = new Map<string, Promise<AudioBuffer | null>>();
  /** Counts the radio's lines asked to be said: a line whose clips come in after a newer one stays quiet. */
  private radioTurn = 0;
  /** A recorded clip's level into the radio's chain: under its grit, about the murmur's. */
  private static readonly CLIP_LEVEL = 0.55;
  /** The voices' glottal buzz, one per oscillator kind (built on first use). */
  private glottal = new Map<OscillatorType, PeriodicWave>();
  private readonly loops = new Map<Loop, { source: AudioBufferSourceNode; gain: GainNode }>();
  /** Every sound made in code, the recordings left out (`?som=proc`). */
  private readonly procedural: boolean;

  constructor(procedural = false) {
    this.procedural = procedural;
    // Every gesture until the sound really runs: a browser counts only some (a Shift, an
    // Alt-Tab or a touch's pointerdown do not), and a context made on one of those stays
    // suspended. So the listeners stay until it runs, each gesture asking it to resume
    // (owner, 13/12: the game stayed silent).
    const events = ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'];
    const start = (): void => {
      this.start();
      const ctx = this.ctx;
      if (!ctx) return;
      if (ctx.state === 'running') {
        for (const name of events) window.removeEventListener(name, start, true);
        return;
      }
      if (!this.held) void ctx.resume().then(() => {
        if (ctx.state === 'running') for (const name of events) window.removeEventListener(name, start, true);
      }).catch(() => undefined);
    };
    for (const name of events) window.addEventListener(name, start, true);
  }

  /** The game's pause holds the sound; a gesture then does not wake it. */
  private held = false;

  /** How many recordings are loaded (the tests). */
  get recordings(): number {
    return this.buffers.size;
  }

  /** The aircraft's voices that sound from a recording (the tests). */
  get recordedVoices(): string[] {
    return [...this.loops.keys(), ...HITS.filter((name) => this.buffers.has(name))];
  }

  get started(): boolean {
    return this.ctx !== null;
  }

  /** 'waiting' until the first gesture, then the context's own state ('running'). */
  get state(): string {
    return this.ctx?.state ?? 'waiting';
  }

  setVolumes(master: number, radio: number, voices = this.volumes.voices, music = this.volumes.music): void {
    this.volumes = { master, radio, voices, music };
    if (!this.ctx) return;
    this.musicBus!.gain.setTargetAtTime(music * 0.5, this.ctx.currentTime, 0.05);
    this.master!.gain.setTargetAtTime(master * 0.6, this.ctx.currentTime, 0.05);
    this.radioBus!.gain.setTargetAtTime(radio, this.ctx.currentTime, 0.05);
    this.voiceGain!.gain.setTargetAtTime(voices, this.ctx.currentTime, 0.05);
    this.radioVoice!.gain.setTargetAtTime(voices, this.ctx.currentTime, 0.05);
  }

  private start(): void {
    if (this.ctx) return;
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    const ctx = new Context();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.setTargetAtTime(this.volumes.master * 0.6, ctx.currentTime, 0.8);
    // A soft limiter at the end, so the louder engine with a crash, the horn and the music on top does not clip.
    const ceiling = ctx.createDynamicsCompressor();
    ceiling.threshold.value = -3;
    ceiling.knee.value = 3;
    ceiling.ratio.value = 12;
    ceiling.attack.value = 0.003;
    ceiling.release.value = 0.25;
    master.connect(ceiling);
    ceiling.connect(ctx.destination);
    this.master = master;
    // The world outside (the beds, the calls): through a low-pass the engine closes in flight.
    const outside = ctx.createGain();
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 18000;
    muffle.Q.value = 0.5;
    outside.connect(muffle);
    muffle.connect(master);
    this.outside = { gain: outside, muffle };
    const musicBus = ctx.createGain();
    musicBus.gain.value = this.volumes.music * 0.5;
    musicBus.connect(master);
    this.musicBus = musicBus;
    const musicLevel = ctx.createGain();
    musicLevel.gain.value = 0;
    this.musicLevel = musicLevel;
    // On the ground the music is clean; in the air it comes from Juvenal's battery radio on the
    // dash (owner, 13/12): a small speaker's band, 300 Hz to 3.5 kHz, and a little grit.
    const clean = ctx.createGain();
    musicLevel.connect(clean);
    clean.connect(musicBus);
    const low = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 300;
    low.Q.value = 0.7;
    const high = ctx.createBiquadFilter();
    high.type = 'lowpass';
    high.frequency.value = 3500;
    high.Q.value = 0.9;
    const speakerGrit = ctx.createWaveShaper();
    const speakerCurve = new Float32Array(1024);
    for (let i = 0; i < speakerCurve.length; i += 1) {
      const x = (i / (speakerCurve.length - 1)) * 2 - 1;
      speakerCurve[i] = Math.tanh(x * 1.8) / Math.tanh(1.8);
    }
    speakerGrit.curve = speakerCurve;
    const small = ctx.createGain();
    small.gain.value = 0;
    musicLevel.connect(low);
    low.connect(high);
    high.connect(speakerGrit);
    speakerGrit.connect(small);
    // The band takes the bass away: a little more level so it reads as loud as it was.
    small.connect(musicBus);
    this.musicSpeaker = { clean, small };
    const radioBus = ctx.createGain();
    radioBus.gain.value = this.volumes.radio;
    radioBus.connect(master);
    this.radioBus = radioBus;
    // The voices: louder than they were (the owner could not hear them), through a
    // limiter so a run of loud syllables never clips.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 4;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.connect(master);
    this.voiceBus = limiter;
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = this.volumes.voices;
    voiceGain.connect(limiter);
    this.voiceGain = voiceGain;
    // The radio's voices: the AM band (500 Hz to 2.5 kHz) and a soft clip, the grit of
    // a cheap speaker turned up, then the same limiter's job done by the radio's own level
    // (owner, 16/12: "um tiquinho" more radio).
    const radioVoice = ctx.createGain();
    radioVoice.gain.value = this.volumes.voices;
    const amLow = ctx.createBiquadFilter();
    amLow.type = 'highpass';
    amLow.frequency.value = 500;
    const amHigh = ctx.createBiquadFilter();
    amHigh.type = 'lowpass';
    amHigh.frequency.value = 2500;
    const grit = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < curve.length; i += 1) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 3) / Math.tanh(3);
    }
    grit.curve = curve;
    const radioLimiter = ctx.createDynamicsCompressor();
    radioLimiter.threshold.value = -12;
    radioLimiter.ratio.value = 10;
    radioLimiter.attack.value = 0.002;
    radioLimiter.release.value = 0.1;
    radioVoice.connect(amLow);
    amLow.connect(grit);
    grit.connect(amHigh);
    amHigh.connect(radioLimiter);
    radioLimiter.connect(radioBus);
    this.radioVoice = radioVoice;

    // White noise, two seconds, looped by every noisy voice.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noise = noise;
    const noiseSource = (): AudioBufferSourceNode => {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.start();
      return source;
    };

    // The engine: a sawtooth and a square an octave down, through a low-pass.
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const sub = ctx.createOscillator();
    sub.type = 'square';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 4;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    // Both engine voices go through one bus: its level falls off with the
    // distance, and a delayed, darker copy is the ground's echo.
    const bus = ctx.createGain();
    const duck = ctx.createGain();
    bus.connect(duck);
    duck.connect(master);
    this.engineDuck = duck;
    const delay = ctx.createDelay(0.5);
    const dark = ctx.createBiquadFilter();
    dark.type = 'lowpass';
    dark.frequency.value = 900;
    const echo = ctx.createGain();
    echo.gain.value = 0;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    bus.connect(delay);
    delay.connect(dark);
    dark.connect(echo);
    echo.connect(master);
    dark.connect(feedback);
    feedback.connect(delay);
    this.engineBus = { gain: bus, delay, echo };
    gain.connect(bus);
    osc.start();
    sub.start();
    this.engine = { osc, sub, filter, gain };
    void this.loadBoxer();

    // The wind: noise through a band that opens with speed.
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.Q.value = 0.7;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    noiseSource().connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    this.wind = { filter: windFilter, gain: windGain };

    // The boom: a high hiss.
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 3500;
    const hiss = ctx.createGain();
    hiss.gain.value = 0;
    noiseSource().connect(hissFilter);
    hissFilter.connect(hiss);
    hiss.connect(master);
    this.hiss = hiss;

    // The rain: a soft broad hiss, and under it the drumming on the wings, a darker
    // noise whose band wanders so it patters instead of roaring.
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2600;
    rainFilter.Q.value = 0.45;
    const rainHiss = ctx.createGain();
    rainHiss.gain.value = 0;
    noiseSource().connect(rainFilter);
    rainFilter.connect(rainHiss);
    rainHiss.connect(master);
    const drumFilter = ctx.createBiquadFilter();
    drumFilter.type = 'lowpass';
    drumFilter.frequency.value = 700;
    drumFilter.Q.value = 2.5;
    const drum = ctx.createGain();
    drum.gain.value = 0;
    noiseSource().connect(drumFilter);
    drumFilter.connect(drum);
    drum.connect(master);
    this.rainVoice = { hiss: rainHiss, drum, drumFilter };

    // The radio's static: a narrow AM band, on the radio's own volume.
    const staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 2400;
    staticFilter.Q.value = 1.5;
    const staticGain = ctx.createGain();
    staticGain.gain.value = 0;
    noiseSource().connect(staticFilter);
    staticFilter.connect(staticGain);
    staticGain.connect(radioBus);
    this.staticGain = staticGain;
    // Under a radio line while it is spoken: a soft hiss, the carrier (speak() raises it).
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'bandpass';
    bedFilter.frequency.value = 2200;
    bedFilter.Q.value = 0.8;
    const radioBed = ctx.createGain();
    radioBed.gain.value = 0;
    noiseSource().connect(bedFilter);
    bedFilter.connect(radioBed);
    radioBed.connect(radioBus);
    this.radioBed = radioBed;

    // The stall horn.
    const hornOsc = ctx.createOscillator();
    hornOsc.type = 'square';
    hornOsc.frequency.value = 420;
    const hornGain = ctx.createGain();
    hornGain.gain.value = 0;
    hornOsc.connect(hornGain);
    hornGain.connect(master);
    hornOsc.start();
    this.horn = { osc: hornOsc, gain: hornGain };

    void this.loadRecordings();
  }

  /** The recordings, fetched once the context runs; a missing one is only silence. */
  /** The boxer's worklet, from a Blob; until it loads (or if it cannot), the old voice sounds. */
  private async loadBoxer(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx?.audioWorklet || !this.engineBus) return;
    const url = URL.createObjectURL(new Blob([ENGINE_WORKLET], { type: 'text/javascript' }));
    try {
      await ctx.audioWorklet.addModule(url);
      const node = new AudioWorkletNode(ctx, 'boxer6', { numberOfInputs: 0, outputChannelCount: [1] });
      const gain = ctx.createGain();
      gain.gain.value = 0;
      node.connect(gain);
      gain.connect(this.engineBus.gain);
      this.boxer = { node, gain };
    } catch {
      // No worklet: the old voice stays.
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** The boxer is loaded and sounding (the tests). */
  get boxerReady(): boolean {
    return this.boxer !== null;
  }

  /** The recorded engine's level now, idle and flight together (voice C; the tests). */
  get tapedLevel(): number {
    let sum = 0;
    for (const name of ['engine-idle', 'engine-flight'] as const) sum += this.loops.get(name)?.gain.gain.value ?? 0;
    return Math.round(sum * 100) / 100;
  }

  /** The engine now, rpm (the tests). */
  get engineRpm(): number {
    return Math.round(this.rpm);
  }

  private async loadRecordings(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return;
    const load = async (path: string, kind = 'mp3'): Promise<AudioBuffer | null> => {
      try {
        const response = await fetch(`${BASE_URL}audio/${path}.${kind}`);
        if (!response.ok) return null;
        return await ctx.decodeAudioData(await response.arrayBuffer());
      } catch {
        return null;
      }
    };
    await Promise.all([
      // The radio's voice: only its index now; each clip comes when it is first said.
      (async () => {
        if (new URLSearchParams(location.search).get('voz') === '0') return;
        try {
          const response = await fetch(`${BASE_URL}audio/radio/${lang()}/index.json`);
          if (response.ok) this.radioClips = (await response.json()) as Record<string, number>;
        } catch {
          // No voice: the radio murmurs.
        }
      })(),
      // The soundtrack, as it comes: a missing track is silence (public/audio/music/<mood>-<a|b>.ogg, from scripts/musica.py).
      ...MOODS.flatMap((mood) => VERSIONS.map((version) => `${mood}-${version}`)).map(async (name) => {
        const buffer = await load(`music/${name}`, 'ogg');
        if (buffer) this.buffers.set(`music:${name}`, buffer);
      }),
      ...BEDS.map(async (name) => {
        const buffer = await load(`beds/${name}`);
        if (!buffer) return;
        this.buffers.set(name, buffer);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(this.outside?.gain ?? this.master!);
        source.start(0, Math.random() * buffer.duration);
        this.beds.push({ name, gain });
      }),
      ...ONESHOTS.map(async (name) => {
        const buffer = await load(`oneshots/${name}`);
        if (buffer) this.buffers.set(name, buffer);
      }),
      ...(this.procedural ? [] : HITS).map(async (name) => {
        const buffer = await load(`sfx/${name}`, 'ogg');
        if (buffer) this.buffers.set(name, buffer);
      }),
      ...(this.procedural ? [] : LOOPS).map(async (name) => {
        const buffer = await load(`sfx/${name}`, 'ogg');
        if (!buffer) return;
        this.buffers.set(name, buffer);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(name === 'static' ? this.radioBus! : this.master!);
        source.start(0, Math.random() * buffer.duration);
        this.loops.set(name, { source, gain });
      }),
    ]);
  }

  /** A recording once, at `level`, panned a little. */
  private play(name: string, level: number, pan = 0, out: GainNode | null = this.master, rate = 1): void {
    const ctx = this.ctx;
    const buffer = this.buffers.get(name);
    if (!ctx || !buffer || !out) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    source.connect(gain);
    gain.connect(panner);
    panner.connect(out);
    source.start();
  }

  /** The clipboard's paper: opened, a page turned, a stamp. */
  paper(kind: 'open' | 'page' | 'stamp'): void {
    const name = kind === 'open' ? 'messenger-arrived' : kind === 'page' ? 'communique-arrived' : 'messenger-left';
    if (this.buffers.has(name)) this.play(name, 0.5);
    else this.click();
  }

  /**
   * One letter of a line being typed, in `who`'s voice (the photo-novel calls it
   * as each letter shows). Over the radio it goes through the AM band.
   */
  murmur(who: string, text: string, index: number, radio = false): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const voice = voiceOf(who);
    const syllable = syllableOf(voice, text, index);
    if (!syllable) return;
    if (ctx.currentTime - this.lastSyllable < voice.length * 1.2) return;
    this.lastSyllable = ctx.currentTime;
    const length = syllable.length * (0.85 + Math.random() * 0.3);
    try {
      this.syllable({ ...syllable, length }, ctx.currentTime + Math.random() * 0.02, voice.wave, voice.bright, voice.nasal ?? false, voice.hoarse ?? 0, radio);
    } catch (error) {
      // A sound is never worth the game: the letter goes on silent.
      console.warn('murmur: a syllable failed', error);
    }
  }

  /** Stops a line still being spoken (a screen came over the radio, a panel skipped). */
  hush(): void {
    this.radioTurn += 1;
    for (const node of this.speaking) node.stop();
    this.speaking = [];
  }

  /**
   * A radio line said in words, from its recorded clip (game/radio-voice.ts): `text` with
   * its key marks still in, `plain` the line as it reads. A line with no clip is murmured
   * at `rate` instead. Cuts what was still speaking.
   */
  sayOnRadio(who: string, text: string, plain: string, rate: number): void {
    const turn = ++this.radioTurn;
    const clips = this.radioClips;
    const id = clipId(lang(), who, clipKey(lang(), text));
    if (!clips || !(id in clips)) {
      this.speak(who, plain, rate);
      return;
    }
    void this.radioClip(id).then((buffer) => {
      if (turn !== this.radioTurn) return;
      if (!buffer) {
        this.speak(who, plain, rate);
        return;
      }
      try {
        this.playClip(buffer);
      } catch (error) {
        console.warn('sayOnRadio: the line\'s sound failed', error);
      }
    });
  }

  /**
   * A photo-novel panel said in words, face to face (no radio): `who`'s clip for the
   * panel's whole `text`, if one was recorded. True when there is one (the panel's
   * murmur then stays quiet); false, the letters murmur as before. Cuts what was speaking.
   */
  sayPanel(who: string, text: string): boolean {
    this.hush();
    const turn = this.radioTurn;
    const clips = this.radioClips;
    const id = clipId(lang(), who, lineKey(text));
    if (!clips || !(id in clips)) return false;
    void this.radioClip(id).then((buffer) => {
      if (turn !== this.radioTurn || !buffer) return;
      try {
        this.playPanelClip(buffer);
      } catch (error) {
        console.warn('sayPanel: the panel\'s sound failed', error);
      }
    });
    return true;
  }

  /** Whether the radio speaks in words now (the index loaded; the tests). */
  get radioSpeaks(): boolean {
    return this.radioClips !== null;
  }

  private radioClip(id: string): Promise<AudioBuffer | null> {
    let loading = this.radioClipBuffers.get(id);
    if (!loading) {
      const ctx = this.ctx;
      loading = (async () => {
        try {
          const response = await fetch(`${BASE_URL}audio/radio/${lang()}/${id}.ogg`);
          if (!response.ok || !ctx) return null;
          return await ctx.decodeAudioData(await response.arrayBuffer());
        } catch {
          return null;
        }
      })();
      this.radioClipBuffers.set(id, loading);
    }
    return loading;
  }

  /** A panel's clip, clean, with the other voices (not through the radio). */
  private playPanelClip(buffer: AudioBuffer): void {
    const ctx = this.ctx;
    if (!ctx || !this.voiceGain) return;
    const level = ctx.createGain();
    level.gain.value = GameAudio.CLIP_LEVEL;
    level.connect(this.voiceGain);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(level);
    source.start(ctx.currentTime + 0.05);
    this.speaking.push(source);
  }

  /** A clip over the radio: the key's squelch, the hiss under it, the squelch again. */
  private playClip(buffer: AudioBuffer): void {
    const ctx = this.ctx;
    if (!ctx || !this.radioVoice) return;
    for (const node of this.speaking) node.stop();
    this.speaking = [];
    const begin = ctx.currentTime + 0.16;
    const level = ctx.createGain();
    level.gain.value = GameAudio.CLIP_LEVEL;
    level.connect(this.radioVoice);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(level);
    source.start(begin);
    this.speaking.push(source);
    const at = begin + buffer.duration;
    if (this.radioBed) {
      this.squelch(ctx.currentTime, 0.14, 0.09);
      const bed = this.radioBed.gain;
      bed.cancelScheduledValues(ctx.currentTime);
      bed.setTargetAtTime(0.034, begin - 0.05, 0.03);
      bed.setTargetAtTime(0, at + 0.05, 0.04);
      this.squelch(at + 0.08, 0.12, 0.07);
    }
  }

  /** A whole line murmured at `rate` letters a second (the radio's lines). Cuts what was still speaking. */
  speak(who: string, text: string, rate: number, radio = true): void {
    try {
      this.speakLine(who, text, rate, radio);
    } catch (error) {
      // A sound is never worth the game: the line shows, silent.
      console.warn('speak: the line\'s sound failed', error);
    }
  }

  private speakLine(who: string, text: string, rate: number, radio: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const node of this.speaking) node.stop();
    this.speaking = [];
    const voice = voiceOf(who);
    // Over the radio: the key's squelch, then the line over a soft hiss, and the squelch again.
    const begin = ctx.currentTime + (radio ? 0.16 : 0.05);
    let last = -1;
    let ends = begin;
    // Speech is never on a metronome: each syllable a little early or late, a little
    // longer or shorter, and now and then a breath of a pause after a word.
    let drift = 0;
    for (const syllable of plan(voice, text, rate)) {
      if (syllable.at - last < voice.length * 1.2) continue;
      last = syllable.at;
      if (Math.random() < 0.12) drift += voice.length * (0.5 + Math.random());
      const at = begin + drift + syllable.at + (Math.random() - 0.5) * voice.length * 0.5;
      const length = syllable.length * (0.85 + Math.random() * 0.3);
      this.syllable({ ...syllable, length }, Math.max(begin, at), voice.wave, voice.bright, voice.nasal ?? false, voice.hoarse ?? 0, radio, true);
      ends = Math.max(ends, at + length);
    }
    if (radio && this.radioBed) {
      this.squelch(ctx.currentTime, 0.14, 0.09);
      const bed = this.radioBed.gain;
      bed.cancelScheduledValues(ctx.currentTime);
      bed.setTargetAtTime(0.024, begin - 0.05, 0.03);
      bed.setTargetAtTime(0, ends + 0.05, 0.04);
      this.squelch(ends + 0.08, 0.12, 0.07);
    }
  }

  /**
   * One syllable sung: a glottal buzz through three formant bands that slide in
   * from the consonant's locus and on into the second vowel, the consonant
   * before it (a burst, a hiss, a hum, a roll), and an envelope that breathes.
   * Over the radio it goes into the radio's chain (AM band, a little grit).
   */
  private syllable(s: Syllable, at: number, wave: OscillatorType, bright: number, nasal: boolean, hoarse: number, radio: boolean, keep = false): void {
    const ctx = this.ctx!;
    const out = radio ? this.radioVoice! : this.voiceGain!;
    const sources: AudioScheduledSourceNode[] = [];
    const noiseBand = (from: number, length: number, band: number, q: number, level: number): void => {
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = band;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, from);
      gain.gain.exponentialRampToValueAtTime(level, from + Math.max(0.01, length / 3));
      gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      source.start(from, Math.random());
      source.stop(from + length + 0.02);
      sources.push(source);
    };
    const level = 0.26 * s.level * (radio ? 1.5 : 1);
    if (s.kind === 'noise') {
      noiseBand(at, s.length, s.formants[0], 1.4, level * 0.7);
      this.lastVoice = at + s.length;
      if (keep) this.speaking.push(...sources);
      return;
    }
    // The consonant before the vowel.
    let start = at;
    if (s.onset === 'hiss') {
      noiseBand(at, s.onsetLength + 0.02, s.onsetBand, 1.6, level * 0.45);
      start = at + s.onsetLength;
    } else if (s.onset === 'stop') {
      // A short closure, then a soft puff of breath where the tongue lets go. It was a sharp
      // burst at 2.2 kHz, and the owner heard a typewriter key in it (12/12): now low, wide and gentle.
      noiseBand(at + 0.012, 0.04, Math.min(s.locus || 1500, 1800), 1.2, level * 0.16);
      start = at + s.onsetLength;
    }
    const end = start + Math.max(0.09, s.length - (start - at));
    this.lastVoice = end;
    // The envelope: in quickly, a breath of swell, out softly; a roll dips once.
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level * (s.onset === 'nasal' ? 0.5 : 1), start + 0.025);
    if (s.onset === 'nasal') gain.gain.exponentialRampToValueAtTime(level, start + s.onsetLength + 0.01);
    if (s.onset === 'liquid') {
      gain.gain.exponentialRampToValueAtTime(level * 0.45, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.06);
    }
    gain.gain.linearRampToValueAtTime(level * 0.95, Math.max(start + 0.07, end - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = radio ? Math.min(bright * 1.6, 2800) : bright * 1.6;
    tone.connect(gain);
    gain.connect(out);
    // The buzz, its pitch sliding and wavering a little.
    // Not a square or a saw: a throat's buzz, its harmonics falling off softly. The pitch
    // scoops up into the vowel and wavers (a slow vibrato, a little shake), never flat.
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.glottalWave(wave));
    const pitch = s.pitch * (1 + (Math.random() - 0.5) * 0.05);
    const pitchEnd = s.pitchEnd * (1 + (Math.random() - 0.5) * 0.05);
    osc.frequency.setValueAtTime(pitch * 0.94, start);
    osc.frequency.linearRampToValueAtTime(pitch, start + Math.min(0.04, (end - start) * 0.3));
    osc.frequency.linearRampToValueAtTime((pitch + pitchEnd) / 2 * (1.01 + Math.random() * 0.03), start + (end - start) * 0.45);
    osc.frequency.linearRampToValueAtTime(pitchEnd, end);
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 4.5 + Math.random() * 2.5;
    const depth = ctx.createGain();
    depth.gain.value = pitch * (0.012 + Math.random() * 0.012);
    vibrato.connect(depth);
    depth.connect(osc.frequency);
    // Started a little before the buzz, but never before the context's clock: a time
    // below zero throws (a context just made, or still suspended, reads 0), and it froze the game (14/12).
    vibrato.start(Math.max(ctx.currentTime, start - Math.random() * 0.2));
    vibrato.stop(end + 0.02);
    osc.start(start);
    osc.stop(end + 0.02);
    sources.push(osc, vibrato);
    // A hum (m, n) first: the mouth closed, only the low band.
    const settle = start + Math.max(0.035, s.onsetLength);
    // The first formant kept well above the voice's own pitch: on a high voice an i or a u
    // put it right on the buzz's loudest harmonic, and those syllables came out four times louder.
    const f1 = (hz: number): number => Math.max(hz, s.pitch * 1.8);
    const formants: [number, number, number, number, number][] = [
      // [start, vowel, glide target, Q, weight]
      [s.onset === 'nasal' ? f1(260) : f1(s.formants[0] * 0.75), f1(s.formants[0]), f1(s.to[0]), nasal ? 7 : 4, 1.1],
      [s.locus || s.formants[1], s.formants[1], s.to[1], nasal ? 9 : 6, 0.85],
      [s.f3, s.f3, s.f3, 8, 0.35],
    ];
    // Every mouth a little different each time: the vowel's bands land a few percent off.
    const mouth = (): number => 1 + (Math.random() - 0.5) * 0.12;
    for (const [from, vowelBase, targetBase, q, weight] of formants) {
      const shift = mouth();
      const vowel = vowelBase * shift;
      const target = targetBase * shift;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = q;
      band.frequency.setValueAtTime(from, start);
      band.frequency.linearRampToValueAtTime(vowel, settle);
      band.frequency.linearRampToValueAtTime(vowel, Math.max(settle, end - (end - settle) * 0.55));
      band.frequency.linearRampToValueAtTime(target, end);
      const w = ctx.createGain();
      w.gain.value = weight;
      osc.connect(band);
      band.connect(w);
      w.connect(tone);
    }
    // Every voice has a little breath in it; a hoarse one has more, all along.
    hoarse = Math.max(hoarse, 0.12);
    {
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = s.formants[1];
      band.Q.value = 1.5;
      const breath = ctx.createGain();
      breath.gain.value = hoarse * 0.5;
      source.connect(band);
      band.connect(breath);
      breath.connect(tone);
      source.start(start, Math.random());
      source.stop(end + 0.02);
      sources.push(source);
    }
    if (keep) this.speaking.push(...sources);
  }

  /**
   * A buzz shaped like a throat's: harmonics falling as 1/n^tilt, a saw voice
   * brighter, a triangle or sine voice softer, a square voice keeping its hollow
   * (odd harmonics stronger). Built once per kind.
   */
  private glottalWave(wave: OscillatorType): PeriodicWave {
    const known = this.glottal.get(wave);
    if (known) return known;
    const tilt = wave === 'sawtooth' ? 1.25 : wave === 'square' ? 1.4 : wave === 'triangle' ? 1.8 : 2.2;
    const count = 40;
    const real = new Float32Array(count);
    const imag = new Float32Array(count);
    for (let n = 1; n < count; n += 1) {
      const hollow = wave === 'square' && n % 2 === 0 ? 0.45 : 1;
      imag[n] = hollow / Math.pow(n, tilt);
    }
    const made = this.ctx!.createPeriodicWave(real, imag);
    this.glottal.set(wave, made);
    return made;
  }

  /** The soundtrack's tracks loaded, by name ("canto-a"). */
  get musicTracks(): string[] {
    return [...this.buffers.keys()].filter((key) => key.startsWith('music:')).map((key) => key.slice(6));
  }

  /** For a test with no music files: every track that is missing becomes `seconds` of silence. */
  silentMusic(seconds: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const mood of MOODS) {
      for (const version of VERSIONS) {
        const key = `music:${mood}-${version}`;
        if (!this.buffers.has(key)) this.buffers.set(key, ctx.createBuffer(2, Math.round(seconds * ctx.sampleRate), ctx.sampleRate));
      }
    }
  }

  /** The soundtrack on (the radio in the hangar turns it off and on). */
  musicOn = true;

  /** What the soundtrack plays now, or null. */
  get musicPlaying(): string | null {
    return this.musicNow?.name ?? null;
  }

  /**
   * A frame of the soundtrack: `want` the mood the moment asks for
   * (game/music.ts, wantMood), `ground` in a scene on the ground (louder, the
   * shorter silences). In the air it sits under the engine, and every voice
   * pushes it down a little more.
   */
  music(dt: number, want: Mood | null, ground: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicLevel) return;
    const now = ctx.currentTime;
    // The radio turned off: what plays fades out in a second, and nothing starts.
    if (!this.musicOn) {
      const old = this.musicNow;
      if (old) {
        old.source.onended = null;
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setValueAtTime(old.gain.gain.value, now);
        old.gain.gain.linearRampToValueAtTime(0, now + 1);
        old.source.stop(now + 1.1);
        this.musicNow = null;
      }
      this.musicEnded = false;
      this.musicPlan.stopped();
      this.engineDuck?.gain.setTargetAtTime(1, now, 0.8);
      return;
    }
    if (this.musicEnded) {
      this.musicEnded = false;
      this.musicPlan.ended(ground);
    }
    const command = this.musicPlan.step(dt, want, (name) => this.buffers.has(`music:${name}`));
    if (command) {
      // What plays fades away over 3 s.
      const old = this.musicNow;
      if (old) {
        old.source.onended = null;
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setValueAtTime(old.gain.gain.value, now);
        old.gain.gain.linearRampToValueAtTime(0, now + 3);
        old.source.stop(now + 3.1);
        this.musicNow = null;
      }
      if ('play' in command) {
        const source = ctx.createBufferSource();
        source.buffer = this.buffers.get(`music:${command.play}`)!;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(1, now + (old ? 3 : 1.5));
        source.connect(gain);
        gain.connect(this.musicLevel);
        const playing = { source, gain, name: command.play };
        source.onended = () => {
          if (this.musicNow === playing) {
            this.musicNow = null;
            this.musicEnded = true;
          }
        };
        source.start(now);
        this.musicNow = playing;
      }
    }
    const spoken = now < this.lastVoice + 0.4;
    const level = (ground ? 0.9 : 0.5) * (spoken ? 0.55 : 1);
    this.musicLevel.gain.setTargetAtTime(level, now, spoken ? 0.12 : 1.2);
    // The scenes clean, the flight through the dash radio; the engine a touch lower while it plays.
    if (this.musicSpeaker) {
      this.musicSpeaker.clean.gain.setTargetAtTime(ground ? 1 : 0, now, 0.3);
      this.musicSpeaker.small.gain.setTargetAtTime(ground ? 0 : 1.6, now, 0.3);
    }
    this.engineDuck?.gain.setTargetAtTime((!ground && this.musicNow ? DASH_RADIO_DUCK : 1) * this.loudness, now, 0.8);
  }

  /** The radio keyed: a burst of hiss (the squelch) at `at`, for `length`. */
  private squelch(at: number, length: number, level: number): void {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1900;
    band.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
    gain.gain.setValueAtTime(level, at + length * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(band);
    band.connect(gain);
    gain.connect(this.radioBus!);
    source.start(at, Math.random());
    source.stop(at + length + 0.02);
    this.speaking.push(source);
  }

  /** The pause: the whole context held (engine, wind, boom), and let go again. */
  pause(on: boolean): void {
    this.held = on;
    if (!this.ctx) return;
    void (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => undefined);
  }

  update(dt: number, frame: AudioFrame): void {
    this.loudness = frame.loudness ?? 1;
    this.time += dt;
    const ctx = this.ctx;
    if (!ctx || !this.engine) return;
    const now = ctx.currentTime;
    const quiet = frame.quiet ? 0 : 1;
    // The key turned off: the engine's voices fall away with the rpm; turned on, they rise with it.
    const run = frame.engineOn === false ? 0 : 1;
    // The engine: 38 Hz idle to 96 Hz full; the old one wavers and coughs.
    const waver = frame.rough * (Math.sin(this.time * 7.3) * 2 + Math.sin(this.time * 17.1) * 1.5);
    const pitch = 38 + 58 * frame.throttle + waver;
    const cough = frame.coughing ? 0.25 + 0.5 * Math.abs(Math.sin(this.time * 31)) : 1;
    this.engine.osc.frequency.setTargetAtTime(pitch, now, 0.08);
    this.engine.sub.frequency.setTargetAtTime(pitch / 2, now, 0.08);
    this.engine.filter.frequency.setTargetAtTime(380 + 900 * frame.throttle, now, 0.1);
    const recorded = (name: Loop): number => (this.loops.has(name) ? 0 : 1);
    // C: the recording under a softer boxer (or under the old voice, if the boxer's worklet failed).
    const taped = this.voice === 'gravado' && this.loops.has('engine-idle') && this.loops.has('engine-flight');
    const engineCode = taped ? 0.5 : 1;
    const boxer = this.voice !== 'antigo' && this.boxer ? 1 : 0;
    this.engine.gain.gain.setTargetAtTime(run * (1 - boxer) * engineCode * quiet * (0.1 + 0.12 * frame.throttle) * ENGINE_LIFT * cough, now, run ? (frame.coughing ? 0.02 : 0.1) : 0.5);
    // The boxer: the rpm follows the lever with the propeller's inertia; a fast
    // chop of the lever pops in the pipe, and the worn engine pops now and then.
    const target = run * engineRpm(frame.throttle, frame.speed, frame.onGround ?? false);
    const before = this.rpm;
    this.rpm += (target - this.rpm) * Math.min(1, dt / (target > this.rpm ? 0.6 : 0.9));
    if (this.boxer) {
      const params = this.boxer.node.parameters;
      const set = (name: string, value: number, tau = 0.05): void => {
        params.get(name)?.setTargetAtTime(value, now, tau);
      };
      const slowing = (before - this.rpm) / Math.max(dt, 1e-3);
      // The cough's first moment is the bang the smoke puffs out with (game/aircraft-wear.ts).
      const coughStarts = frame.coughing && !this.coughWas;
      this.coughWas = frame.coughing;
      if (!frame.quiet && (coughStarts || (this.time - this.lastPop > 0.35 && slowing > 400 && Math.random() < 0.5))) {
        this.boxer.node.port.postMessage('pop');
        this.lastPop = this.time;
      }
      set('rpm', this.rpm + waver * 12);
      set('load', Math.min(1, Math.max(0, 0.25 + 0.75 * frame.throttle - Math.max(0, slowing) / 3000)), 0.1);
      set('rough', frame.rough, 0.3);
      // A cough chokes the idle; at full throttle it only stumbles.
      set('miss', missChance(frame.rough, frame.coughing) * (frame.coughing ? 1 - 0.7 * frame.throttle : 1), 0.02);
      set('pitch', doppler(frame.closing ?? 0), 0.1);
      // Louder with the lever: the pulses' own level saturates and falls ~2 dB from half to full (measured offline,
      // owner 13/12: "acelerado no máximo parece que o barulho do motor é mais baixo"), so this lifts it ~5 dB over
      // the travel: idle on the ground -14 dB, low in the air -6, full -3 (before the master).
      this.boxer.gain.gain.setTargetAtTime(run * boxer * engineCode * quiet * 0.42 * ENGINE_LIFT * boxerLift(frame.throttle), now, run ? 0.1 : 0.5);
    }
    // The bus: falls off past 15 m (the outside camera); the echo when low.
    const bus = this.engineBus!;
    bus.gain.gain.setTargetAtTime(Math.min(1, 15 / Math.max(15, frame.distance ?? 0)), now, 0.1);
    const echo = groundEcho(frame.onGround ? 0 : frame.height ?? 100);
    bus.delay.delayTime.setTargetAtTime(echo.delay, now, 0.15);
    bus.echo.gain.setTargetAtTime(quiet * (frame.onGround ? 0.06 : echo.level), now, 0.2);
    const air = Math.min(1, (frame.speed / 80) ** 2);
    if (this.loops.has('engine-idle') && this.loops.has('engine-flight')) {
      // The recorded engine (voice C only): the idle and the flight crossfaded by the lever,
      // its turn following the lever and a little the air on the propeller.
      const rate = 0.82 + 0.36 * frame.throttle + 0.08 * air + waver * 0.006;
      const flight = Math.min(1, Math.max(0, (frame.throttle - 0.15) / 0.5));
      const level = run * (taped ? 1 : 0) * quiet * (0.55 + 0.35 * frame.throttle) * ENGINE_LIFT * cough * Math.min(1, 15 / Math.max(15, frame.distance ?? 0));
      for (const [name, share] of [['engine-idle', 1 - flight], ['engine-flight', flight]] as const) {
        const loop = this.loops.get(name)!;
        loop.source.playbackRate.setTargetAtTime(name === 'engine-idle' ? rate * 1.05 : rate, now, 0.12);
        loop.gain.gain.setTargetAtTime(level * Math.sqrt(share), now, frame.coughing ? 0.02 : 0.12);
      }
    }
    // The wind, with the square of the speed.
    this.wind!.filter.frequency.setTargetAtTime(300 + 1400 * air, now, 0.2);
    this.wind!.gain.gain.setTargetAtTime(recorded('wind') * quiet * 0.22 * air, now, 0.2);
    const wind = this.loops.get('wind');
    if (wind) {
      wind.source.playbackRate.setTargetAtTime(0.75 + 0.5 * air, now, 0.2);
      wind.gain.gain.setTargetAtTime(quiet * 0.5 * air, now, 0.2);
    }
    this.hiss!.gain.setTargetAtTime(recorded('spray') * quiet * (frame.spraying ? 0.05 : 0), now, 0.08);
    const rain = Math.max(0, Math.min(1, frame.rain ?? 0));
    if (this.rainVoice) {
      this.rainVoice.hiss.gain.setTargetAtTime(quiet * 0.09 * rain, now, 0.4);
      this.rainVoice.drum.gain.setTargetAtTime(quiet * 0.16 * rain * (0.7 + 0.3 * Math.sin(this.time * 7.3) * Math.sin(this.time * 2.9)), now, 0.05);
      this.rainVoice.drumFilter.frequency.setTargetAtTime(500 + 400 * Math.abs(Math.sin(this.time * 5.1)), now, 0.05);
    }
    this.loops.get('spray')?.gain.gain.setTargetAtTime(quiet * (frame.spraying ? 0.3 : 0), now, 0.08);
    const radio = quiet * (frame.radioOn ? 0.004 + 0.0035 * frame.staticLevel : 0);
    this.staticGain!.gain.setTargetAtTime(recorded('static') * radio, now, 0.15);
    this.loops.get('static')?.gain.gain.setTargetAtTime(radio * 9, now, 0.15);
    // The horn: on and off, five times a second (the recorded one sounds as long as the stall).
    const stalling = frame.stalling && !frame.quiet;
    const blare = stalling && Math.sin(this.time * Math.PI * 10) > 0 ? 0.06 : 0;
    this.horn!.gain.gain.setTargetAtTime(recorded('horn') * blare, now, 0.01);
    this.loops.get('horn')?.gain.gain.setTargetAtTime(stalling ? 0.22 : 0, now, 0.02);
    this.ambience(dt, frame);
  }

  /**
   * The Cerrado under the aircraft: the hour's bed (dawn, day, dusk) and the
   * cerrado's or the pasture's, loud near the ground and gone up high; now and
   * then a call of what is below (birds, cattle, the rooster, the bell), and a
   * gust when the wind blows.
   */
  private ambience(dt: number, frame: AudioFrame): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const height = frame.height ?? 0;
    const hour = frame.hour ?? 12;
    // On the scenes (the hangar, home, the menus) as it was: through the door. Out at the
    // aircraft with the engine running, the engine covers it (owner, 13/12): only low (under
    // 40 m, nothing above), much softer, and muffled, the high notes gone.
    const engine = !frame.quiet && frame.engineOn !== false;
    const low = frame.onGround ? 1 : Math.max(0, 1 - height / 40);
    const near = frame.quiet ? 0.35 : engine ? 0.2 * low : Math.max(0.08, 1 - height / 150);
    if (this.outside) this.outside.muffle.frequency.setTargetAtTime(engine ? 650 : 18000, now, 0.4);
    const dawn = hour < 6.5 || hour > 19 ? 0 : hour < 8.5 ? 1 : hour < 9.5 ? 9.5 - hour : 0;
    const dusk = hour < 16 ? 0 : hour < 17 ? hour - 16 : hour < 19 ? 1 : 0;
    const day = Math.max(0, 1 - dawn - dusk);
    const share: Record<string, number> = {
      'hour-dawn': dawn * 0.5,
      'hour-day': day * 0.35,
      'hour-dusk': dusk * 0.5,
      'bed-cerrado': frame.place === 'open' ? 0.4 : 0.15,
      'bed-pasture': frame.place === 'farm' ? 0.4 : 0.12,
    };
    // While someone speaks the ambience steps back (ducking), and comes back slowly.
    const ducked = now < this.lastVoice + 0.25 ? 0.45 : 1;
    // The herd, the yard and the fire carry higher than the beds: heard to 180 m up, softer over the engine.
    const carry = frame.quiet ? 0 : Math.max(0, 1 - height / 180) * (engine ? 0.7 : 1);
    const loud: Record<string, number> = {
      'cattle-herd': Math.max(frame.herd ?? 0, 0.25 * (frame.yard ?? 0)) * 0.9,
      farmyard: (frame.yard ?? 0) * 0.6,
      fire: (frame.fire ?? 0) * 1.1,
    };
    for (const bed of this.beds) {
      const level = bed.name in loud ? loud[bed.name]! * carry : (share[bed.name] ?? 0) * near;
      bed.gain.gain.setTargetAtTime(level * 0.5 * ducked, now, ducked < 1 ? 0.15 : 1.5);
    }
    this.nextCall -= dt;
    if (this.nextCall <= 0) {
      this.nextCall = 7 + Math.random() * 16;
      if (!frame.quiet && height < (engine ? 40 : 90) && near > 0.01) {
        const calls = CALLS[frame.place ?? 'open'];
        const name = calls[Math.floor(Math.random() * calls.length)]!;
        this.play(name, 0.25 * near, Math.random() * 1.4 - 0.7, this.outside?.gain ?? this.master);
      }
    }
    this.nextGust -= dt;
    if (this.nextGust <= 0) {
      this.nextGust = 18 + Math.random() * 30;
      if (!frame.quiet && (frame.wind ?? 0) > 2.5) this.play('gust', 0.2 + 0.03 * (frame.wind ?? 0), Math.random() - 0.5);
    }
  }

  /** The bar's telephone (the calls of screens 13, 23 and 24): two rings of the old bell. */
  phone(): void {
    if (this.buffers.has('phone-ring')) this.play('phone-ring', 0.5);
  }

  /** Two short tones: the radio's line changed. */
  beep(): void {
    this.tone(880, 0.06, 0.05, this.radioBus);
    this.tone(1320, 0.06, 0.05, this.radioBus, 0.08);
  }

  /** A click: the clipboard, the hangar, a button. */
  click(): void {
    if (this.buffers.has('click')) return this.play('click', 0.35);
    this.tone(1800, 0.02, 0.06, this.master, 0, 'square');
  }

  /** The crash: a burst of noise and a low thud. */
  /** The wheels on the ground: a thud, `strength` 0..1 (soft to hard). */
  thump(strength: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const k = Math.max(0.15, Math.min(1, strength));
    if (this.buffers.has('thud')) return this.play('thud', 0.25 + 0.6 * k, 0, this.master, 1.15 - 0.3 * k);
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300 + 500 * k;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35 * k, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25 + 0.2 * k);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start();
    source.stop(ctx.currentTime + 0.5);
    this.tone(70 - 20 * k, 0.18, 0.3 * k, this.master);
  }

  crash(): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    if (this.buffers.has('crash')) {
      this.play('crash', 0.8);
      this.tone(55, 0.5, 0.25, this.master);
      return;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start();
    source.stop(ctx.currentTime + 1.3);
    this.tone(55, 0.5, 0.4, this.master);
  }

  private tone(frequency: number, seconds: number, level: number, out: GainNode | null, delay = 0, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || !out) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain);
    gain.connect(out);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }
}
