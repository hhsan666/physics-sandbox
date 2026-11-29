// Every sound is synthesised with Web Audio, no sample files: timber creaks under load, splintering
// wood, ringing steel, twanging rope, heavy landings, the engine's hum, the gale, placement
// knocks and the guild's little fanfare. Audio starts on the first key or click.

export class SoundBoard {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.enabled = true;
    this.motor = null;
    this.wind = null;
    this.lastCreak = 0;
  }

  /** Create the audio graph on a user gesture (browsers refuse before one). */
  wake() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let s = 12345;
      for (let i = 0; i < len; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        data[i] = (s / 4294967296) * 2 - 1;
      }
    } catch {
      this.ctx = null;
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.55 : 0;
    return this.enabled;
  }

  ready() {
    return this.ctx && this.enabled;
  }

  noiseBurst(t, dur, filterType, freq, gain, q = 1) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    // Start each burst at a different point of the noise loop so repeats do not sound identical.
    this.noiseOffset = ((this.noiseOffset ?? 0) + 0.137) % 0.5;
    src.start(t, this.noiseOffset, dur + 0.05);
    return f;
  }

  tone(t, type, f0, f1, dur, gain) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** A strained timber groan; intensity 0..1 from the hottest member's stress. */
  creak(intensity) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    if (t - this.lastCreak < 0.35) return;
    this.lastCreak = t;
    const f = this.noiseBurst(t, 0.45, 'bandpass', 380 + intensity * 260, 0.08 + intensity * 0.18, 9);
    f.frequency.setValueAtTime(320, t);
    f.frequency.linearRampToValueAtTime(520 + intensity * 400, t + 0.2);
    f.frequency.linearRampToValueAtTime(300, t + 0.45);
    this.tone(t, 'sawtooth', 90 + intensity * 40, 70, 0.4, 0.03 + intensity * 0.04);
  }

  snap(materialId, chain = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const loud = Math.min(1, 0.55 + chain * 0.08);
    if (materialId === 'steel' || materialId === 'ironroad' || materialId === 'thruster') {
      this.tone(t, 'square', 1250, 880, 0.35, 0.09 * loud);
      this.tone(t, 'sine', 2350, 1900, 0.6, 0.07 * loud);
      this.noiseBurst(t, 0.12, 'highpass', 3000, 0.35 * loud);
    } else if (materialId === 'rope' || materialId === 'rubber') {
      this.tone(t, 'triangle', 420, 90, 0.35, 0.22 * loud);
      this.noiseBurst(t, 0.08, 'bandpass', 1800, 0.25 * loud, 3);
    } else {
      this.noiseBurst(t, 0.22, 'highpass', 1400, 0.55 * loud);
      this.noiseBurst(t + 0.02, 0.3, 'bandpass', 600, 0.35 * loud, 2);
      this.tone(t, 'sine', 160, 60, 0.18, 0.25 * loud);
    }
  }

  thud(weight = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    this.tone(t, 'sine', 95, 38, 0.35, Math.min(0.5, 0.2 * weight));
    this.noiseBurst(t, 0.25, 'lowpass', 400, Math.min(0.5, 0.25 * weight));
  }

  place() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    this.tone(t, 'triangle', 330, 200, 0.09, 0.18);
    this.noiseBurst(t, 0.05, 'bandpass', 2000, 0.12, 4);
  }

  click() {
    if (!this.ready()) return;
    this.tone(this.ctx.currentTime, 'sine', 900, 700, 0.05, 0.08);
  }

  refuse() {
    if (!this.ready()) return;
    this.tone(this.ctx.currentTime, 'square', 160, 120, 0.15, 0.06);
  }

  fanfare(won) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const notes = won ? [523, 659, 784, 1047] : [392, 330, 262];
    notes.forEach((f, i) => this.tone(t + i * 0.12, 'triangle', f, f * 0.99, 0.32, 0.16));
  }

  /** A blast charge: a deep thump under a crackling burst. */
  boom() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    this.tone(t, 'sine', 110, 30, 0.8, 0.6);
    this.noiseBurst(t, 0.9, 'lowpass', 900, 0.8);
    this.noiseBurst(t + 0.05, 0.5, 'highpass', 2500, 0.25);
  }

  /** Steam pistons moving. */
  hiss() {
    if (!this.ready()) return;
    this.noiseBurst(this.ctx.currentTime, 0.6, 'highpass', 4000, 0.18);
  }

  crisis() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) this.tone(t + i * 0.16, 'square', 740, 700, 0.1, 0.07);
  }

  /** The vehicle's engine: a low saw whose pitch follows its speed. */
  setMotor(on, speed = 0) {
    if (!this.ctx) return;
    if (on && !this.motor) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      const g = this.ctx.createGain();
      g.gain.value = 0.0;
      o.connect(f).connect(g).connect(this.master);
      o.start();
      this.motor = { o, g };
    }
    if (this.motor) {
      const t = this.ctx.currentTime;
      this.motor.o.frequency.setTargetAtTime(48 + speed * 9, t, 0.1);
      this.motor.g.gain.setTargetAtTime(on && this.enabled ? 0.05 : 0, t, 0.15);
    }
  }

  /** The gale: looping filtered noise whose level follows the gust factor. */
  setWind(level) {
    if (!this.ctx) return;
    if (level > 0 && !this.wind) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 500;
      f.Q.value = 0.7;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.master);
      src.start();
      this.wind = { src, f, g };
    }
    if (this.wind) {
      const t = this.ctx.currentTime;
      this.wind.g.gain.setTargetAtTime(this.enabled ? level * 0.12 : 0, t, 0.3);
      this.wind.f.frequency.setTargetAtTime(350 + level * 500, t, 0.3);
    }
  }
}
