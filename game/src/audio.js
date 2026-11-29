// All sound is synthesised with WebAudio at runtime: no audio files, no
// network. The context is created lazily on the first user gesture (browser
// autoplay rules). Music is a tiny step sequencer: a slow ember arpeggio for
// the menus and a driving bass loop for fights.

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Note tables (midi numbers). -1 = rest.
const MENU_BASS = [45, -1, 45, -1, 48, -1, 50, -1, 45, -1, 43, -1, 45, -1, 50, -1];
const MENU_ARP = [69, 72, 76, 79, 76, 72, 69, 72, 69, 72, 76, 79, 81, 79, 76, 72];
const FIGHT_BASS = [33, 33, -1, 33, 36, -1, 33, 33, 31, 31, -1, 31, 38, -1, 36, 33];
const FIGHT_LEAD = [-1, -1, 69, -1, -1, 72, -1, -1, -1, -1, 67, -1, -1, -1, 64, -1];

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.mode = 'none';     // 'none' | 'menu' | 'fight'
    this.step = 0;
    this.nextT = 0;
    this.stepDur = 0.14;
  }

  // Create/resume the context. Call from a user-gesture handler.
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // Shared noise buffer for whooshes, hits and hats.
      const len = this.ctx.sampleRate * 1;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  setMusic(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    if (this.ctx) this.nextT = this.ctx.currentTime + 0.06;
  }

  tone(freq, t, dur, { type = 'sine', gain = 0.2, slide = 0, attack = 0.005 } = {}) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(t, dur, { gain = 0.2, freq = 1200, q = 1, slide = 0 } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---- SFX ----
  hit(heavy = false) {
    if (!this.ctx) return;
    const t = this.t;
    this.noise(t, heavy ? 0.16 : 0.09, { gain: heavy ? 0.5 : 0.32, freq: heavy ? 500 : 900, slide: -400 });
    this.tone(heavy ? 90 : 140, t, heavy ? 0.18 : 0.1, { type: 'sine', gain: heavy ? 0.5 : 0.3, slide: -60 });
  }

  clink() {
    if (!this.ctx) return;
    const t = this.t;
    this.tone(1900, t, 0.07, { type: 'square', gain: 0.08 });
    this.tone(2600, t, 0.05, { type: 'triangle', gain: 0.07 });
    this.noise(t, 0.05, { gain: 0.1, freq: 4000, q: 2 });
  }

  whoosh() {
    if (!this.ctx) return;
    this.noise(this.t, 0.22, { gain: 0.16, freq: 600, slide: 1800, q: 2 });
  }

  jump() {
    if (!this.ctx) return;
    this.noise(this.t, 0.08, { gain: 0.05, freq: 800, slide: 1200 });
  }

  ko() {
    if (!this.ctx) return;
    const t = this.t;
    this.tone(120, t, 0.7, { type: 'sine', gain: 0.7, slide: -90 });
    this.tone(60, t, 0.9, { type: 'triangle', gain: 0.5, slide: -40 });
    this.noise(t, 0.5, { gain: 0.4, freq: 300, slide: -200 });
    this.noise(t + 0.05, 0.3, { gain: 0.2, freq: 2500, slide: -2000, q: 0.8 });
  }

  ui() {
    if (!this.ctx) return;
    this.tone(660, this.t, 0.07, { type: 'triangle', gain: 0.12 });
    this.tone(990, this.t + 0.06, 0.09, { type: 'triangle', gain: 0.1 });
  }

  fightSting() {
    if (!this.ctx) return;
    const t = this.t;
    this.tone(220, t, 0.3, { type: 'sawtooth', gain: 0.14, slide: 220 });
    this.tone(330, t + 0.02, 0.3, { type: 'square', gain: 0.08, slide: 330 });
    this.noise(t, 0.2, { gain: 0.15, freq: 900, slide: 2400 });
  }

  // ---- Music sequencer ----
  update() {
    if (!this.ctx || this.mode === 'none') return;
    const c = this.ctx;
    this.stepDur = this.mode === 'fight' ? 0.115 : 0.16;
    while (this.nextT < c.currentTime + 0.18) {
      this.scheduleStep(this.step, this.nextT);
      this.nextT += this.stepDur;
      this.step = (this.step + 1) % 16;
    }
  }

  scheduleStep(step, t) {
    const bass = this.mode === 'fight' ? FIGHT_BASS : MENU_BASS;
    const lead = this.mode === 'fight' ? FIGHT_LEAD : MENU_ARP;
    const b = bass[step];
    if (b > 0) {
      this.tone(midi(b), t, this.stepDur * 0.9, {
        type: this.mode === 'fight' ? 'sawtooth' : 'triangle',
        gain: this.mode === 'fight' ? 0.16 : 0.12,
      });
      this.tone(midi(b - 12), t, this.stepDur * 0.9, { type: 'sine', gain: 0.14 });
    }
    const l = lead[step];
    if (l > 0) {
      this.tone(midi(l), t, this.stepDur * 0.7, { type: 'square', gain: this.mode === 'fight' ? 0.045 : 0.05 });
    }
    if (this.mode === 'fight' && step % 2 === 1) {
      this.noise(t, 0.03, { gain: 0.05, freq: 6000, q: 1 });
    }
  }
}
