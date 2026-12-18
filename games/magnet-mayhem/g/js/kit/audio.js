/* Kit.audio: WebAudio synth sfx bank (no files) + generative music loops with crossfade.
   sfx(name, pitch=1, vol=1) names: pop coin click win lose whoosh tick error place levelup combo
     v2: buy cash upgrade sparkle unlock ding chime toggle back thud swoosh powerup sizzle bubble notify blip crit bell stamp
   A.combo(n)            rising pentatonic pop (combo counter)
   A.def(name, fn(p,v))  add your own sfx using A.tone / A.noise helpers
   A.defSong(name,{bpm,root,scale,prog,bars,lead,bass,drums,density,seed,vol}) ; A.play(name, fadeSec=1) crossfades ; A.stop(fade) ; A.duck(sec)
   songs built in: 'cozy' 'upbeat' 'calm' 'tense'.   Legacy A.music(true,{bpm,root,minor}) / A.music(false) still works.
   A.used = {name:count} (audited by Kit.test.premium). Mute flags: Kit.save.d.settings.sound / .music */
(function (g) {
  'use strict';
  var A = Kit.audio = { ctx: null, master: null, sfxGain: null, musGain: null, suspended: false, used: {}, song: null }, PENT = [0, 2, 4, 7, 9], last = {};
  function S() { return (Kit.save.d.settings) || { sound: true, music: true }; }
  A.unlock = function () {
    if (!A.ctx) {
      var C = g.AudioContext || g.webkitAudioContext; if (!C) return; A.ctx = new C(); if (A.suspended) A.ctx.suspend();
      A.master = A.ctx.createGain(); A.master.connect(A.ctx.destination);
      A.sfxGain = A.ctx.createGain(); A.sfxGain.connect(A.master); A.musGain = A.ctx.createGain(); A.musGain.connect(A.master);
      A.refresh();
    }
    if (A.ctx.state === 'suspended' && !A.suspended) A.ctx.resume();
  };
  A.refresh = function () { if (!A.ctx) return; A.sfxGain.gain.value = S().sound ? .8 : 0; A.musGain.gain.value = S().music ? .35 : 0; };
  A.suspend = function (on) { A.suspended = on; if (!A.ctx) return; if (on) A.ctx.suspend(); else A.ctx.resume(); };
  A.duck = function (sec) { if (!A.ctx || !S().music) return; var t = A.ctx.currentTime, gn = A.musGain.gain; gn.cancelScheduledValues(t); gn.setTargetAtTime(.1, t, .05); gn.setTargetAtTime(.35, t + (sec || .8), .25); };
  /* tone(freq, dur, type, vol, freqEnd, delay, dest) */
  function tone(f, dur, type, vol, f2, delay, dest) {
    var c = A.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), gn = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .008); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(gn); gn.connect(dest || A.sfxGain); o.start(t); o.stop(t + dur + .02);
  }
  var nb = null;
  function noise(dur, vol, f1, f2, delay, dest, type) {
    var c = A.ctx, t = c.currentTime + (delay || 0), n = Math.floor(c.sampleRate * dur);
    if (!nb || nb.length < n) { nb = c.createBuffer(1, Math.max(n, c.sampleRate >> 1), c.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); s.buffer = nb; fl.type = type || 'bandpass'; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(gn); gn.connect(dest || A.sfxGain); s.start(t); s.stop(t + dur + .02);
  }
  A.tone = tone; A.noise = noise;
  var B = {
    pop: function (p, v) { tone(420 * p, .09, 'sine', .55 * v, 900 * p); tone(840 * p, .05, 'triangle', .15 * v, 1500 * p, .01); },
    coin: function (p, v) { tone(988 * p, .07, 'square', .16 * v); tone(1319 * p, .16, 'square', .16 * v, 0, .07); },
    click: function (p, v) { tone(640 * p, .05, 'triangle', .35 * v, 420 * p); },
    win: function (p, v) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f * p, .26, 'triangle', .3 * v, 0, i * .09); }); },
    lose: function (p, v) { tone(330 * p, .5, 'sawtooth', .2 * v, 90 * p); tone(247 * p, .6, 'triangle', .25 * v, 70 * p, .12); },
    whoosh: function (p, v) { noise(.25, .5 * v, 500 * p, 3000 * p); },
    tick: function (p, v) { tone(1200 * p, .03, 'square', .1 * v); },
    error: function (p, v) { tone(170 * p, .16, 'square', .2 * v, 120 * p); },
    place: function (p, v) { tone(180 * p, .12, 'sine', .6 * v, 60 * p); noise(.05, .12 * v, 900, 300); },
    levelup: function (p, v) { [392, 523, 659, 784].forEach(function (f, i) { tone(f * p, .18, 'square', .13 * v, 0, i * .07); }); },
    combo: function (p, v) { tone(520 * p, .16, 'sine', .5 * v, 780 * p); tone(1040 * p, .2, 'triangle', .22 * v, 0, .03); },
    /* ---- v2 ---- */
    buy: function (p, v) { tone(1568 * p, .06, 'square', .09 * v); tone(2093 * p, .22, 'sine', .3 * v, 0, .05); noise(.05, .12 * v, 3000, 6000); },
    cash: function (p, v) { [1175, 1480, 1976].forEach(function (f, i) { tone(f * p, .13, 'triangle', .26 * v, 0, i * .055); }); tone(2349 * p, .25, 'sine', .14 * v, 0, .17); },
    upgrade: function (p, v) { [440, 554, 659, 880, 1109].forEach(function (f, i) { tone(f * p, .16, 'triangle', .25 * v, f * 1.02 * p, i * .055); tone(f * 2 * p, .22, 'sine', .08 * v, 0, i * .055 + .02); }); },
    sparkle: function (p, v) { for (var i = 0; i < 5; i++) tone((2200 + i * 430 + Math.random() * 200) * p, .12, 'sine', .1 * v, 0, i * .035); },
    unlock: function (p, v) { [523, 659, 784].forEach(function (f, i) { tone(f * p, .2, 'square', .1 * v, 0, i * .08); }); tone(1568 * p, .5, 'triangle', .25 * v, 0, .26); tone(2093 * p, .5, 'sine', .12 * v, 0, .3); },
    ding: function (p, v) { tone(1319 * p, .45, 'sine', .35 * v); tone(2637 * p, .3, 'sine', .1 * v); tone(3951 * p, .18, 'sine', .04 * v); },
    chime: function (p, v) { [784, 988, 1175].forEach(function (f, i) { tone(f * p, .5, 'sine', .22 * v, 0, i * .11); }); },
    toggle: function (p, v) { tone(900 * p, .04, 'square', .1 * v); tone(1350 * p, .05, 'square', .08 * v, 0, .035); },
    back: function (p, v) { tone(520 * p, .08, 'triangle', .3 * v, 330 * p); },
    thud: function (p, v) { tone(120 * p, .18, 'sine', .8 * v, 45 * p); noise(.06, .2 * v, 400, 120); },
    swoosh: function (p, v) { noise(.3, .45 * v, 2800 * p, 400 * p); },
    powerup: function (p, v) { tone(300 * p, .4, 'square', .12 * v, 1200 * p); tone(600 * p, .4, 'triangle', .2 * v, 2400 * p); },
    sizzle: function (p, v) { noise(.5, .22 * v, 6000, 3500, 0, null, 'highpass'); },
    bubble: function (p, v) { tone(300 * p, .1, 'sine', .4 * v, 800 * p); tone(500 * p, .08, 'sine', .25 * v, 1100 * p, .07); },
    notify: function (p, v) { tone(880 * p, .1, 'sine', .3 * v); tone(1175 * p, .22, 'sine', .3 * v, 0, .1); },
    blip: function (p, v) { tone(760 * p, .05, 'square', .12 * v, 1000 * p); },
    crit: function (p, v) { tone(200 * p, .22, 'sawtooth', .25 * v, 900 * p); tone(1800 * p, .25, 'triangle', .2 * v, 0, .05); noise(.12, .3 * v, 5000, 800); },
    bell: function (p, v) { tone(880 * p, .9, 'sine', .3 * v); tone(1760 * p, .7, 'sine', .12 * v); tone(2490 * p, .4, 'sine', .06 * v); },
    stamp: function (p, v) { tone(140 * p, .1, 'square', .3 * v, 60 * p); noise(.08, .3 * v, 1500, 300); }
  };
  A.def = function (name, fn) { B[name] = fn; };
  A.has = function (name) { return !!B[name]; };
  A.sfx = function (name, pitch, vol) {
    A.used[name] = (A.used[name] || 0) + 1;
    if (!A.ctx || A.suspended || !S().sound || !B[name]) return;
    var now = A.ctx.currentTime; if (now - (last[name] || -1) < .03) return; last[name] = now;   /* same sfx max ~33/s: no ear-piercing stacking */
    try { B[name](pitch || 1, vol == null ? 1 : vol); } catch (e) { }
  };
  A.combo = function (n) { n = Math.max(0, n | 0); A.sfx('combo', Math.pow(2, (PENT[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12)); };
  A.setSound = function (on) { Kit.save.d.settings.sound = !!on; Kit.save.touch(); A.refresh(); };
  A.setMusic = function (on) { Kit.save.d.settings.music = !!on; Kit.save.touch(); A.refresh(); };

  /* ---------------- music: generated loops, lookahead scheduler, crossfade ---------------- */
  var songs = {}, insts = [], tm = 0, F = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  A.defSong = function (name, o) { songs[name] = o; };
  A.defSong('cozy', { bpm: 88, root: 60, scale: PENT, prog: [0, 3, 4, 2], lead: 'triangle', bass: 'sine', drums: 'soft', density: .55, seed: 11, vol: 1 });
  A.defSong('upbeat', { bpm: 118, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], lead: 'square', bass: 'triangle', drums: 'beat', density: .7, seed: 23, vol: .8 });
  A.defSong('calm', { bpm: 72, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, 2, 3, 1], lead: 'sine', bass: 'sine', drums: 'none', density: .4, seed: 5, vol: 1 });
  A.defSong('tense', { bpm: 132, root: 55, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 0, 5, 4], lead: 'sawtooth', bass: 'triangle', drums: 'beat', density: .6, seed: 77, vol: .6 });
  function build(o) {   /* deterministic 8-step-per-bar pattern from seed */
    var r = Kit.rng(o.seed || 1), sc = o.scale || PENT, L = sc.length, bars = o.bars || 4, lead = [], li = L + 2, prog = o.prog || [0, 3, 4, 2];
    for (var b = 0; b < bars; b++) for (var s = 0; s < 8; s++) {
      var deg = prog[b % prog.length] % L, strong = s % 4 === 0;
      if (strong) { var ct = [deg, deg + 2, deg + 4].map(function (d) { return d + L; }); li = ct.reduce(function (a, c) { return Math.abs(c - li) < Math.abs(a - li) ? c : a; }, ct[0]); lead.push(li); }
      else if (r.chance((o.density == null ? .5 : o.density) * (s % 2 ? .7 : 1))) { li = Kit.clamp(li + r.pick([-2, -1, -1, 1, 1, 2]), L, L * 2 + 2); lead.push(li); } else lead.push(-1);
    }
    return lead;
  }
  function note(o, idx) { var sc = o.scale || PENT, L = sc.length; return (o.root || 60) + sc[((idx % L) + L) % L] + 12 * Math.floor(idx / L); }
  function schedule(m, st) {
    var o = m.song, c = A.ctx, d = 60 / (o.bpm || 96) / 2, delay = Math.max(0, m.nextT - c.currentTime), bars = o.bars || 4, prog = o.prog || [0, 3, 4, 2], sc = o.scale || PENT, L = sc.length, bar = Math.floor(st / 8) % bars, s = st % 8, deg = prog[bar % prog.length] % L, vol = (o.vol == null ? 1 : o.vol), bus = m.bus;
    var ln = m.lead[st % m.lead.length]; if (ln >= 0 && s !== 7) tone(F(note(o, ln)), d * (s % 4 === 3 ? 1 : 1.7), o.lead || 'triangle', .1 * vol, 0, delay, bus);
    if (s === 0) { tone(F(note(o, deg) - 12), d * 7.5, o.bass || 'sine', .22 * vol, 0, delay, bus); tone(F(note(o, deg + 2)), d * 7, 'sine', .035 * vol, 0, delay, bus); tone(F(note(o, deg + 4)), d * 7, 'sine', .03 * vol, 0, delay, bus); }
    else if (s === 4) tone(F(note(o, deg + 4) - 12), d * 2.5, o.bass || 'sine', .12 * vol, 0, delay, bus);
    if (o.drums === 'beat') { if (s === 0 || s === 4) tone(110, .12, 'sine', .3 * vol, 45, delay, bus); if (s === 2 || s === 6) noise(.07, .06 * vol, 4500, 3000, delay, bus); if (s % 2 === 1) noise(.03, .025 * vol, 7000, 6000, delay, bus, 'highpass'); }
    else if (o.drums === 'soft') { if (s === 0) tone(90, .14, 'sine', .16 * vol, 45, delay, bus); if (s === 4) noise(.05, .035 * vol, 3500, 2500, delay, bus); }
  }
  function pump() {
    if (!A.ctx || A.suspended) return; var c = A.ctx, i, off = !S().music || document.hidden;
    for (i = insts.length - 1; i >= 0; i--) {
      var m = insts[i]; if (m.dead) { if (c.currentTime > m.killAt) { try { m.bus.disconnect(); } catch (e) { } insts.splice(i, 1); } continue; }
      if (m.nextT < c.currentTime - .1) m.nextT = c.currentTime + .05;
      while (m.nextT < c.currentTime + .25) { if (!off) schedule(m, m.step); m.step++; m.nextT += 60 / (m.song.bpm || 96) / 2; }
    }
    if (!insts.length) { clearInterval(tm); tm = 0; }
  }
  A.play = function (name, fade) {
    var o = typeof name === 'string' ? songs[name] : name; if (!o) return; if (typeof name !== 'string') { name = 'adhoc'; }
    if (A.song === name && insts.length && !insts[insts.length - 1].dead) return;
    A.unlock(); if (!A.ctx) { A.song = null; return; } var c = A.ctx, t = c.currentTime, f = fade == null ? 1 : fade; A.stop(f);
    var bus = c.createGain(); bus.gain.setValueAtTime(.0001, t); bus.gain.linearRampToValueAtTime(1, t + Math.max(.02, f)); bus.connect(A.musGain);
    insts.push({ song: o, name: name, bus: bus, lead: build(o), step: 0, nextT: t + .05, dead: false }); A.song = name; A.songDef = o;
    if (!tm) tm = setInterval(pump, 90); pump();
  };
  A.stop = function (fade) {
    var c = A.ctx; if (!c) { A.song = null; return; } var t = c.currentTime, f = fade == null ? .6 : fade;
    insts.forEach(function (m) { if (m.dead) return; m.dead = true; m.killAt = t + f + .6; m.bus.gain.cancelScheduledValues(t); m.bus.gain.setValueAtTime(m.bus.gain.value, t); m.bus.gain.linearRampToValueAtTime(.0001, t + Math.max(.02, f)); });
    A.song = null;
  };
  /* legacy API: A.music(true,{bpm,root,minor}) / A.music(false) */
  A.music = function (on, o) {
    if (!on) { A.stop(.3); return; } if (typeof o === 'string') o = { song: o }; o = o || {}; var n = 'legacy:' + (o.bpm || 96) + ':' + (o.root || 57) + ':' + !!o.minor + ':' + (o.song || '');
    if (o.song && songs[o.song]) { A.play(o.song, o.fade); return; }
    if (!songs[n]) A.defSong(n, { bpm: o.bpm || 96, root: o.root || 57, scale: o.minor ? [0, 3, 5, 7, 10] : PENT, prog: [0, 3, 4, 2], lead: 'triangle', bass: 'sine', drums: 'soft', density: .55, seed: 11 });
    A.play(n, o.fade);
  };
})(window);
