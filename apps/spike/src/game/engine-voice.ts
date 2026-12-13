/**
 * The engine's voice, made in code: a six-cylinder boxer (a Lycoming-type
 * 260 to 300 hp, 2,700 rpm at full), the way the old crop dusters sound.
 *
 * A four-stroke six fires three times a turn: at `rpm / 60 * 3` pulses a
 * second, 135 a second at 2,700 rpm. Each firing is an exhaust pulse that rings
 * the pipe (three resonances), a little different per cylinder; the worn engine
 * (stage 0) misses some, and a cough (the burst of smoke, game/aircraft-wear.ts)
 * misses many and pops. Over it, the two-blade propeller's buzz at `rpm / 60 * 2`.
 *
 * The pulses are made sample by sample in an AudioWorklet (the source below, as
 * a string, loaded from a Blob: no file of its own to serve). The helpers here
 * are pure (no DOM, no WebAudio) and tested.
 */

/** Idle on the ground and full power, rpm. */
export const RPM_IDLE = 750;
export const RPM_MAX = 2700;
/** In the air the propeller is turned by the air too: never below this. */
export const RPM_AIR_MIN = 1900;

/** The rpm the engine goes to: the lever, and whether the wheels hold it on the ground at a crawl. */
export function engineRpm(throttle: number, speed: number, onGround: boolean): number {
  const lever = Math.min(1, Math.max(0, throttle));
  if (onGround && speed < 20) return RPM_IDLE + (RPM_MAX - RPM_IDLE) * Math.max(lever, Math.min(1, speed / 20) * 0.55);
  return RPM_AIR_MIN + (RPM_MAX - RPM_AIR_MIN) * lever;
}

/** The boxer's gain over the lever: its pulses' level falls past half throttle, so the lever lifts it (audio.ts). */
export function boxerLift(throttle: number): number {
  return 0.7 + 0.9 * Math.min(1, Math.max(0, throttle));
}

/** Firing pulses a second: three a turn. */
export function firingRate(rpm: number): number {
  return (rpm / 60) * 3;
}

/** The pitch heard from a source closing on the listener at `closing` m/s (away: negative). */
export function doppler(closing: number): number {
  const c = 343;
  return c / (c - Math.min(150, Math.max(-150, closing)));
}

/** The ground's echo: the delay (the sound down and back) and how much of it, by the height. */
export function groundEcho(height: number): { delay: number; level: number } {
  const h = Math.max(0, height);
  return { delay: Math.min(0.3, Math.max(0.012, (2 * h) / 343)), level: 0.32 * Math.max(0, 1 - h / 45) };
}

/**
 * How often a firing misses: worn engine (`rough` 0..1) and coughing. Kept low:
 * at 0.42 in a cough and 1.2% otherwise the old aircraft sounded broken, not worn
 * (the owner: "o som boxer está falhando").
 */
export function missChance(rough: number, coughing: boolean): number {
  return coughing ? 0.16 : 0.002 * rough * rough;
}

/** The worklet: the processor 'boxer6'. Parameters: rpm, load (0..1), rough (0..1), miss (0..1), pitch (Doppler). */
export const ENGINE_WORKLET = `
class Resonator {
  constructor() { this.y1 = 0; this.y2 = 0; this.x1 = 0; this.x2 = 0; this.a1 = 0; this.a2 = 0; this.g = 0; }
  tune(f, q, sr) {
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr;
    const r = Math.exp(-w / (2 * q));
    this.a1 = 2 * r * Math.cos(w); this.a2 = -r * r; this.g = 1 - r;
  }
  // A band-pass (zeros at DC and Nyquist): the pulse train is all positive, and a plain
  // two-pole rang its DC up a hundredfold, pinning the soft clip (the "falha" at high rpm).
  run(x) {
    const y = this.g * (x - this.x2) + this.a1 * this.y1 + this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}
class Boxer6 extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 750, minValue: 0, maxValue: 4000, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'rough', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'miss', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'pitch', defaultValue: 1, minValue: 0.5, maxValue: 2, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.phase = 0; this.blade = 0; this.cyl = 0;
    this.env = 0; this.noiseEnv = 0; this.pop = 0; this.unburnt = 0;
    // Each cylinder a little different: its pipe's length, how hard it fires.
    this.cylGain = [1, 0.86, 0.95, 0.8, 1.05, 0.9];
    this.cylTone = [1, 1.04, 0.97, 1.07, 0.95, 1.02];
    this.pipe = [new Resonator(), new Resonator(), new Resonator()];
    this.popBody = new Resonator();
    this.lp = 0; this.lp2 = 0; this.bladeLp = 0; this.clatterHp = 0; this.clatterPrev = 0;
    this.port.onmessage = (event) => { if (event.data === 'pop') this.queuePop(1); };
  }
  queuePop(strength) { this.pop = Math.max(this.pop, strength); }
  process(inputs, outputs, parameters) {
    const out = outputs[0][0];
    if (!out) return true;
    const sr = sampleRate;
    const pitch = parameters.pitch[0];
    const rpm = parameters.rpm[0] * pitch;
    const load = parameters.load[0];
    const rough = parameters.rough[0];
    const miss = parameters.miss[0];
    const fire = rpm / 60 * 3;
    const bladeRate = rpm / 60 * 2;
    // The pipe rings low, mid and in the bark; the body of a pop is lower.
    // Tuned for the block, not per cylinder: a coefficient that jumps under a ringing filter clicks.
    this.pipe[0].tune(92 * pitch, 2.2, sr);
    this.pipe[1].tune(310 * pitch, 3.5, sr);
    this.pipe[2].tune(1150 * pitch, 2.5, sr);
    this.popBody.tune(150 * pitch, 1.6, sr);
    const decay = Math.exp(-1 / (sr * (0.0035 + 0.002 * (1 - load))));
    const noiseDecay = Math.exp(-1 / (sr * 0.0016));
    const popDecay = Math.exp(-1 / (sr * 0.05));
    for (let i = 0; i < out.length; i += 1) {
      this.phase += fire / sr;
      if (this.phase >= 1) {
        this.phase -= 1;
        this.cyl = (this.cyl + 1) % 6;
        // The worn engine's firings uneven; a miss leaves fuel in the pipe that may pop later.
        const jitter = (1 + (Math.random() - 0.5) * 0.12 * (0.3 + rough)) * this.cylTone[this.cyl];
        if (Math.random() < miss) {
          // A weak firing, not a hole: the body of the sound carries on.
          this.env += 0.3 * this.cylGain[this.cyl];
          this.unburnt += 1;
        } else {
          this.env += this.cylGain[this.cyl] * jitter * (0.55 + 0.45 * load);
          this.noiseEnv += 0.6 + 0.4 * load;
          if (this.unburnt > 0 && Math.random() < 0.35) { this.queuePop(0.5 + 0.25 * this.unburnt); this.unburnt = 0; }
        }
        // Uneven intervals too: the next firing a hair early or late.
        this.phase += (Math.random() - 0.5) * 0.02 * rough;
      }
      const noise = Math.random() * 2 - 1;
      const pulse = this.env + noise * this.noiseEnv * 0.5;
      this.env *= decay;
      this.noiseEnv *= noiseDecay;
      let s = this.pipe[0].run(pulse) * 2.6 + this.pipe[1].run(pulse) * 1.3 + this.pipe[2].run(pulse) * 0.35;
      // The pop: a bang of noise rung low, a twentieth of a second.
      if (this.pop > 0.001) {
        s += this.popBody.run(noise * this.pop) * 9 + noise * this.pop * 0.5;
        this.pop *= popDecay;
      }
      // The propeller: a buzz at the blades' pass, its whoosh louder with the load.
      this.blade += bladeRate / sr;
      if (this.blade >= 1) this.blade -= 1;
      const swish = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * this.blade), 6);
      this.bladeLp += 0.08 * (noise - this.bladeLp);
      s += swish * (this.bladeLp * 1.4 + 0.25) * (0.25 + 0.55 * load);
      // The valves' tick, high and thin, worse worn.
      const hp = noise - this.clatterPrev;
      this.clatterPrev = noise;
      s += hp * this.env * (0.05 + 0.1 * rough);
      // Through the cowl: a gentle low-pass, then soft clipping.
      this.lp += 0.35 * (s - this.lp);
      this.lp2 += 0.5 * (this.lp - this.lp2);
      out[i] = Math.tanh(this.lp2 * 1.8);
    }
    for (let ch = 1; ch < outputs[0].length; ch += 1) outputs[0][ch].set(out);
    return true;
  }
}
registerProcessor('boxer6', Boxer6);
`;
