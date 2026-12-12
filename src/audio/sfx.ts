// Small synthesized sounds (no files): clicks, a turn chime, coins, an error thud, dice (a clack when picked up, a
// rattle while shaken, felt thumps and wood knocks as they land), and a soft fireplace hum as music.
// Volumes follow settings; nothing plays until the first user gesture (browsers require it).

type Sound = 'click' | 'turn' | 'coin' | 'error' | 'card' | 'win' | 'ping';
export type DiceSound = 'pickup' | 'rattle' | 'felt' | 'wood' | 'die';

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private vol = 0.8;
  private musicVol = 0.5;
  private musicOn = false;
  private noise: AudioBuffer | null = null;
  private lastDice = 0;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.vol;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.12;
      this.musicGain.connect(this.master);
      return this.ctx;
    } catch {
      return null;
    }
  }

  setVolumes(master: number, music: number): void {
    this.vol = master;
    this.musicVol = music;
    if (this.master) this.master.gain.value = master;
    if (this.musicGain) this.musicGain.gain.value = music * 0.12;
  }

  /** call from a user gesture */
  unlock(): void {
    const c = this.ensure();
    if (c && c.state === 'suspended') void c.resume();
    if (c && !this.musicOn) this.startMusic(c);
  }

  /** a low warm drone with slow movement: a hearth in the next room */
  private startMusic(c: AudioContext): void {
    if (!this.musicGain) return;
    this.musicOn = true;
    for (const [f, d] of [[55, 0.07], [82.4, 0.05], [110, 0.035]] as const) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.value = d;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.05 + f / 4000;
      const lg = c.createGain();
      lg.gain.value = d * 0.6;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(this.musicGain);
      o.start();
      lfo.start();
    }
  }

  /** A short burst of filtered noise: the body of every dice sound. */
  private burst(c: AudioContext, at: number, freq: number, q: number, dur: number, gain: number): void {
    if (!this.noise) {
      this.noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.25), c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(at, Math.random() * 0.15, dur + 0.02);
  }

  /** Dice: pickup clack, a rattle tick (strength = how hard they are shaken), and contacts as they land. */
  dice(kind: DiceSound, strength = 1): void {
    const c = this.ctx;
    if (!c || !this.master || this.vol <= 0 || c.state !== 'running') return;
    const t = c.currentTime;
    // never more than ~40 dice sounds a second (three dice bouncing at once stay readable)
    if (t - this.lastDice < 0.025) return;
    this.lastDice = t;
    const s = Math.min(1.5, Math.max(0.05, strength));
    const r = 0.85 + Math.random() * 0.3;
    switch (kind) {
      case 'pickup': this.burst(c, t, 2400 * r, 6, 0.05, 0.22); this.burst(c, t + 0.035, 3100 * r, 7, 0.04, 0.16); this.burst(c, t + 0.06, 2000 * r, 6, 0.04, 0.12); break;
      case 'rattle': this.burst(c, t, (2600 + Math.random() * 1600), 9, 0.025 + Math.random() * 0.02, 0.05 + s * 0.13); break;
      case 'die': this.burst(c, t, 3000 * r, 8, 0.04, 0.08 + s * 0.12); break;
      case 'felt': this.burst(c, t, 420 * r, 1.6, 0.07, 0.07 + s * 0.16); this.burst(c, t, 2200 * r, 5, 0.025, 0.02 + s * 0.05); break;
      case 'wood': this.burst(c, t, 900 * r, 4, 0.08, 0.1 + s * 0.18); this.burst(c, t, 1900 * r, 8, 0.05, 0.05 + s * 0.08); break;
    }
  }

  play(s: Sound): void {
    const c = this.ensure();
    if (!c || !this.master || this.vol <= 0) return;
    const t = c.currentTime;
    const tone = (freq: number, at: number, dur: number, type: OscillatorType = 'triangle', gain = 0.2): void => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t + at);
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.exponentialRampToValueAtTime(gain, t + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
      o.connect(g).connect(this.master!);
      o.start(t + at);
      o.stop(t + at + dur + 0.02);
    };
    switch (s) {
      case 'click': tone(660, 0, 0.06, 'triangle', 0.08); break;
      case 'card': tone(330, 0, 0.12, 'sine', 0.1); tone(495, 0.05, 0.12, 'sine', 0.06); break;
      case 'turn': tone(523, 0, 0.35, 'sine', 0.15); tone(784, 0.12, 0.45, 'sine', 0.12); break;
      case 'coin': tone(1320, 0, 0.08, 'square', 0.05); tone(1760, 0.06, 0.12, 'square', 0.05); break;
      case 'error': tone(140, 0, 0.18, 'sawtooth', 0.08); break;
      case 'ping': tone(988, 0, 0.16, 'sine', 0.1); tone(1319, 0.09, 0.22, 'sine', 0.08); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.5, 'triangle', 0.12)); break;
    }
  }
}

export const sfx = new Sfx();
