/* WebAudio synthesized SFX + tiny procedural music. No audio files. */
let ctx = null, master = null, noiseBuf = null, muted = false;
const last = {}; const VIP = { level: 1, hurt: 1, win: 1, lose: 1, warn: 1, click: 1, chest: 1, boom: 1, merge: 1 };
const HP = { rat: [900, 'square', 0], duck: [1000, 'triangle', 0], roly: [320, 'sine', 3], popper: [700, 'sawtooth', 3], snail: [260, 'sine', 1], balloon: [700, 'sine', 1], plane: [800, 'sawtooth', 0], frog: [420, 'square', 0], turtle: [240, 'triangle', 0], pinwheel: [1100, 'triangle', 2], soldier: [400, 'square', 0], top: [1200, 'sawtooth', 2], mole: [200, 'sawtooth', 0], marble: [1300, 'sine', 2], magnet: [500, 'sawtooth', 2], jack: [180, 'square', 3], mimic: [300, 'square', 1], ghost: [900, 'sine', 2], crane: [1000, 'triangle', 1], spider: [350, 'sawtooth', 0], mite: [1500, 'square', 0], bear: [150, 'sawtooth', 3], horse: [220, 'square', 3], piggy: [600, 'triangle', 3], tank: [130, 'sawtooth', 3], king: [110, 'square', 3] };
export const Snd = {
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; },
  get muted() { return muted; },
  tone(f0, f1, dur, type = 'square', vol = .2, delay = 0) {
    if (!ctx || muted) return; const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, vol = .2, f = 2000, q = 1, type = 'lowpass', delay = 0) {
    if (!ctx || muted) return; const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },
  /* mobile: at most `cap` sound events per 100 ms window (each one builds oscillator/filter nodes); VIP sounds always play */
  cap: 99, _w0: 0, _wn: 0,
  play(name, p = 0) {
    if (!ctx || muted) return; const now = ctx.currentTime;
    if (this.cap < 99 && !VIP[name]) { if (now - this._w0 > .1) { this._w0 = now; this._wn = 0; } if (++this._wn > this.cap) return; }
    const gap = { smg: .05, hit: .03, pop: .035, gem: .025, zap: .06, orbit: .1, aura: .15, drone: .08 }[name] || (name[1] === '_' ? (name[0] === 'h' ? .04 : .05) : 0);
    if (gap && last[name] && now - last[name] < gap) return; last[name] = now;
    switch (name) {
      case 'pistol': this.tone(780, 180, .08, 'square', .16); this.noise(.05, .12, 3000); break;
      case 'shotgun': this.noise(.2, .35, 1800); this.tone(140, 50, .16, 'sawtooth', .22); break;
      case 'smg': this.tone(520 + Math.random() * 60, 200, .045, 'square', .1); break;
      case 'rocket': this.noise(.3, .2, 900, 1, 'bandpass'); this.tone(200, 90, .25, 'sawtooth', .1); break;
      case 'boom': this.noise(.55, .5, 500); this.tone(90, 28, .5, 'sine', .45); break;
      case 'laser': this.tone(1500, 260, .28, 'sawtooth', .13); this.tone(760, 130, .28, 'square', .07); break;
      case 'zap': this.tone(1900 + Math.random() * 400, 500, .09, 'square', .1); this.noise(.06, .08, 5000, 1, 'highpass'); break;
      case 'drone': this.tone(1100, 700, .05, 'triangle', .07); break;
      case 'boomerang': this.tone(420, 620, .1, 'triangle', .1); break;
      case 'bounce': this.tone(300, 700, .08, 'sine', .15); break;
      case 'hit': this.tone(900, 700, .02, 'square', .05); break;
      case 'pop': this.tone(460 + Math.random() * 120, 110, .09, 'sine', .22); this.noise(.05, .08, 4000); break;
      case 'gem': this.tone(660 * Math.pow(1.0595, Math.min(12, p)), 900 * Math.pow(1.0595, Math.min(12, p)), .06, 'sine', .1); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.01, .16, 'triangle', .18, i * .07)); break;
      case 'hurt': this.tone(220, 70, .22, 'sawtooth', .25); this.noise(.12, .2, 700); break;
      case 'dash': this.noise(.18, .18, 1800, 2, 'bandpass'); this.tone(300, 900, .15, 'sine', .1); break;
      case 'warn': this.tone(220, 220, .25, 'sawtooth', .22); this.tone(165, 165, .25, 'sawtooth', .22, .3); break;
      case 'chest': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .12, 'square', .1, i * .06)); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .3, 'triangle', .2, i * .12)); break;
      case 'lose': [330, 262, 220, 165].forEach((f, i) => this.tone(f, f * .95, .35, 'sawtooth', .18, i * .18)); break;
      case 'click': this.tone(700, 900, .04, 'square', .08); break;
      case 'merge': this.tone(200, 1600, .7, 'sawtooth', .12); this.noise(.7, .15, 3000, 2, 'bandpass'); break;
      case 'turret': this.tone(900, 400, .04, 'square', .07); break;
      default: if (name[1] === '_') { const id = name.slice(2), dead = name[0] === 'd', P = HP[id] || [600, 'square', 0]; const f = P[0], ty = P[1], k = P[2];
        if (!dead) { this.tone(f * 1.2, f * (k ? 1.5 : .7), .05, ty, .06); }
        else if (k === 1) { this.noise(.2, .14, 3500, 2, 'bandpass'); this.tone(f * 1.5, f * .5, .22, ty, .1); }
        else if (k === 2) { this.tone(f, f * 2, .18, ty, .1); this.tone(f * 1.5, f * 3, .18, ty, .07, .05); }
        else if (k === 3) { this.noise(.3, .22, 800, 1, 'lowpass'); this.tone(f * .5, f * .2, .3, 'sine', .22); }
        else { this.tone(f, f * .3, .16, ty, .12); this.noise(.06, .08, 4000); } }
    }
  },
  // tiny bass + arp loop; intensity 0..1
  music: { on: false, step: 0, next: 0, intensity: 0 },
  musicTick() {
    const m = this.music; if (!ctx || muted || !m.on) return;
    const spb = 60 / (112 + 24 * m.intensity) / 2;
    while (m.next < ctx.currentTime + .15) {
      const t = m.next - ctx.currentTime; const s = m.step % 16;
      const root = [55, 55, 65.4, 49][(m.step >> 4) % 4];
      if (s % 4 === 0) this.tone(root * 2, root * 1.98, spb * 1.6, 'triangle', .12, Math.max(0, t));
      if (s % 2 === 1 || m.intensity > .5) { const sc = [1, 1.19, 1.5, 1.78, 2][(s * 3 + (m.step >> 4)) % 5]; this.tone(root * 8 * sc, root * 8 * sc, spb * .8, 'square', .03 + .02 * m.intensity, Math.max(0, t)); }
      if (s % 8 === 4) this.noise(.05, .06, 6000, 1, 'highpass', Math.max(0, t));
      m.step++; m.next += spb;
    }
  },
  startMusic() { if (!ctx) return; this.music.on = true; this.music.next = ctx.currentTime + .05; },
  stopMusic() { this.music.on = false; }
};
