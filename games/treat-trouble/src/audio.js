// Every sound is synthesized with Web Audio: no files to download.
import { store } from './util.js';

const KEY_MUTED = 'treat-trouble:muted';
const KEY_MUSIC = 'treat-trouble:music';
const BPM = 108;

// a small, cheerful loop: C - Am - F - G, eighth-note steps
const BASS = [[130.81, 196.0], [110.0, 164.81], [87.31, 130.81], [98.0, 146.83]];
const CHORDS = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
const MELODY = [
  659.25, 0, 783.99, 0, 880.0, 783.99, 659.25, 0,
  523.25, 0, 659.25, 0, 587.33, 523.25, 440.0, 0,
  440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
  587.33, 0, 392.0, 0, 493.88, 0, 587.33, 0,
];

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = !!store.get(KEY_MUTED, false);
    this.musicOn = store.get(KEY_MUSIC, true) !== false;
    this.wantMusic = false;
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
  }

  /** Must run inside a user gesture (click / key press). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 4;
      this.master.connect(comp);
      comp.connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.gain.value = 0.85;
      this.sfx.connect(this.master);
      this.music = c.createGain();
      this.music.gain.value = 0;
      this.music.connect(this.master);
      const len = c.sampleRate;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    store.set(KEY_MUTED, m);
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  setMusic(on) {
    this.musicOn = on;
    store.set(KEY_MUSIC, on);
    if (!on) this.haltMusic();
    else if (this.wantMusic) this.startMusic();
  }

  tone(freq, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = o.at ?? c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.end) osc.frequency.exponentialRampToValueAtTime(o.end, t + dur);
    const peak = o.gain ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(o.dest || this.sfx);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.end) f.frequency.exponentialRampToValueAtTime(o.end, t + dur);
    f.Q.value = o.q ?? 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  }

  // ---- effects ----
  pickup() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, 0.17, { type: 'triangle', gain: 0.2, delay: i * 0.055 }));
    this.tone(2637, 0.3, { gain: 0.04, delay: 0.17 });
  }
  chomp() {
    this.noise(0.06, { gain: 0.22, freq: 900, q: 1.3, delay: 0.02 });
    this.noise(0.07, { gain: 0.2, freq: 700, q: 1.3, delay: 0.13 });
  }
  jump() { this.tone(330, 0.15, { gain: 0.1, end: 640 }); }
  land(strength) { this.tone(120, 0.09, { gain: Math.min(0.16, 0.025 * strength), end: 60 }); }
  hurt() {
    this.tone(180, 0.28, { gain: 0.38, end: 55 });
    this.noise(0.14, { gain: 0.28, type: 'lowpass', freq: 700 });
    this.tone(980, 0.2, { type: 'sawtooth', gain: 0.07, end: 600, delay: 0.03, lp: 2600 });
  }
  drop() { this.tone(560, 0.08, { gain: 0.09, end: 260 }); }
  warn() {
    this.tone(1568, 0.08, { type: 'square', gain: 0.05, lp: 4000 });
    this.tone(1568, 0.08, { type: 'square', gain: 0.05, delay: 0.13, lp: 4000 });
  }
  clink() {
    [2600, 3900, 5300].forEach((f, i) => this.tone(f, 0.38 - i * 0.08, { gain: 0.07 - i * 0.015 }));
    this.noise(0.03, { gain: 0.07, type: 'highpass', freq: 4000 });
  }
  tick() { this.noise(0.03, { gain: 0.12, freq: 2400, q: 3 }); }
  thud() { this.tone(160, 0.09, { gain: 0.09, end: 90 }); }
  poof() { this.noise(0.2, { gain: 0.05, type: 'lowpass', freq: 1600, end: 300 }); }
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.15, { type: 'triangle', gain: 0.14, delay: i * 0.07 })); }
  click() { this.tone(880, 0.05, { type: 'triangle', gain: 0.07 }); }
  gameOver(knife) {
    let base = 0.1;
    if (knife) {
      for (let i = 0; i < 3; i++) {
        this.tone(880, 0.15, { type: 'square', gain: 0.06, delay: i * 0.32, lp: 3000 });
        this.tone(660, 0.15, { type: 'square', gain: 0.06, delay: i * 0.32 + 0.16, lp: 3000 });
      }
      base = 1.0;
    }
    [392, 370, 349].forEach((f, i) => this.tone(f, 0.3, { type: 'sawtooth', gain: 0.08, delay: base + i * 0.32, end: f * 0.97, lp: 1400 }));
    this.tone(330, 0.95, { type: 'sawtooth', gain: 0.08, delay: base + 0.98, end: 290, lp: 1200 });
  }

  // ---- music ----
  startMusic() {
    this.wantMusic = true;
    if (!this.ctx || !this.musicOn || this.timer) return;
    const c = this.ctx;
    this.music.gain.cancelScheduledValues(c.currentTime);
    this.music.gain.setTargetAtTime(0.5, c.currentTime, 0.4);
    this.nextTime = c.currentTime + 0.08;
    this.timer = setInterval(() => this.schedule(), 40);
  }

  /** Stop and forget (game over, back to menu). */
  stopMusic() {
    this.wantMusic = false;
    this.haltMusic();
  }

  haltMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
  }

  schedule() {
    const c = this.ctx;
    const stepDur = 60 / BPM / 2;
    while (this.nextTime < c.currentTime + 0.16) {
      this.playStep(this.step, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % 32;
    }
  }

  playStep(s, t, len) {
    const bar = Math.floor(s / 8), i = s % 8;
    const dest = this.music;
    if (i === 0 || i === 4) this.tone(BASS[bar][i === 0 ? 0 : 1], len * 1.8, { type: 'triangle', gain: 0.16, at: t, dest });
    if (i === 2 || i === 6) for (const f of CHORDS[bar]) this.tone(f, len * 0.9, { type: 'square', gain: 0.018, at: t, dest, lp: 1800 });
    const m = MELODY[s];
    if (m) this.tone(m, len * 1.4, { type: 'triangle', gain: 0.07, at: t, dest, attack: 0.01 });
    if (i % 2 === 1) this.noiseAt(t, 0.03, 0.02);
  }

  noiseAt(t, dur, gain) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.music);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }
}
