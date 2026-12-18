/* audio.js - tiny WebAudio synth, no assets. */
(function () {
  'use strict';
  var Snd = window.Snd = { ctx: null, mute: false, last: {} };
  var master = null;
  Snd.init = function () {
    if (Snd.ctx) { if (Snd.ctx.state === 'suspended' && !Snd.mute) Snd.ctx.resume(); return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      Snd.ctx = new AC(); master = Snd.ctx.createGain(); master.gain.value = Snd.mute ? 0 : 0.33; master.connect(Snd.ctx.destination);
    } catch (e) { Snd.ctx = null; }
  };
  Snd.setMute = function (m) {
    Snd.mute = m; if (master) master.gain.value = m ? 0 : 0.33;
  };
  Snd.suspend = function () { try { if (Snd.ctx) Snd.ctx.suspend(); } catch (e) {} };
  Snd.tone = function (f, d, type, v, slide, delay) {
    var c = Snd.ctx; if (!c || Snd.mute || c.state !== 'running') return;
    var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.3, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
  };
  function gate(k, ms) { var n = performance.now(); if (Snd.last[k] && n - Snd.last[k] < ms) return false; Snd.last[k] = n; return true; }
  Snd.play = function (n) {
    if (!Snd.ctx || Snd.mute) return;
    switch (n) {
      case 'tap': if (gate('tap', 40)) Snd.tone(260 + Math.random() * 120, 0.09, 'triangle', 0.3, 520); Snd.tone(90, 0.07, 'square', 0.08, 50); break;
      case 'break': Snd.tone(120, 0.3, 'sawtooth', 0.2, 40); Snd.tone(660, 0.25, 'triangle', 0.2, 1320, 0.05); Snd.tone(990, 0.3, 'sine', 0.15, 1500, 0.12); break;
      case 'coin': if (gate('coin', 120)) { Snd.tone(1200, 0.08, 'sine', 0.16); Snd.tone(1600, 0.12, 'sine', 0.14, null, 0.06); } break;
      case 'buy': Snd.tone(440, 0.09, 'triangle', 0.25); Snd.tone(554, 0.09, 'triangle', 0.25, null, 0.07); Snd.tone(740, 0.14, 'triangle', 0.25, null, 0.14); break;
      case 'mgr': [523, 659, 784, 1047].forEach(function (f, i) { Snd.tone(f, 0.16, 'square', 0.14, null, i * 0.08); }); break;
      case 'err': Snd.tone(150, 0.16, 'square', 0.2, 100); break;
      case 'ach': [784, 988, 1175, 1568].forEach(function (f, i) { Snd.tone(f, 0.22, 'sine', 0.22, null, i * 0.09); }); break;
      case 'bat': Snd.tone(900, 0.1, 'sine', 0.2, 1800); Snd.tone(1350, 0.2, 'sine', 0.2, 2400, 0.08); break;
      case 'pres': [262, 330, 392, 523, 659, 784, 1047].forEach(function (f, i) { Snd.tone(f, 0.3, 'triangle', 0.22, null, i * 0.1); }); break;
      case 'wake': if (gate('wake', 60)) Snd.tone(500 + Math.random() * 200, 0.05, 'square', 0.1, 300); break;
    }
  };
})();
