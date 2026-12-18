/* audio.js - tiny WebAudio synth (no files). Snd.init() must run inside a user gesture. */
(function () {
  'use strict';
  var S = window.Snd = {}, ac = null, master = null, muted = false;
  S.init = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
    } catch (e) { ac = null; }
  };
  S.suspend = function () { if (ac && ac.state === 'running') ac.suspend(); };
  S.resume = function () { if (ac && ac.state === 'suspended' && !muted) ac.resume(); };
  S.setMute = function (m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.5; };
  function tone(f, d, type, v, f2, delay) {
    if (!ac || muted) return;
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
  }
  var N = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.7, 1318.5];
  S.latch = function (k) { var b = N[Math.min(k || 0, 6)]; tone(b, 0.12, 'triangle', 0.3, b * 1.5); tone(b * 2, 0.1, 'sine', 0.1, 0, 0.04); };
  S.release = function () { tone(700, 0.18, 'sine', 0.18, 260); tone(1200, 0.08, 'triangle', 0.06, 600); };
  S.coin = function (i) { var b = 1318 * Math.pow(1.06, Math.min(i || 0, 8)); tone(b, 0.07, 'square', 0.08); tone(b * 1.33, 0.14, 'square', 0.08, 0, 0.06); };
  S.die = function () { tone(420, 0.35, 'sawtooth', 0.14, 110); tone(160, 0.3, 'square', 0.1, 70, 0.1); };
  S.click = function () { tone(700, 0.05, 'square', 0.1, 520); };
  S.buy = function () { for (var i = 0; i < 5; i++) tone(N[[0, 2, 4, 5, 7][i]], 0.2, 'triangle', 0.28, 0, i * 0.07); };
  S.error = function () { tone(150, 0.14, 'square', 0.12, 110); };
  S.mile = function () { tone(N[4], 0.12, 'triangle', 0.25); tone(N[6], 0.12, 'triangle', 0.25, 0, 0.1); tone(N[8], 0.3, 'triangle', 0.28, 0, 0.2); };
  S.best = function () { for (var i = 0; i < 6; i++) tone(N[[0, 2, 4, 3, 5, 7][i]], 0.25, 'triangle', 0.28, 0, i * 0.09); };
  S.mission = function () { tone(N[3], 0.12, 'sine', 0.3); tone(N[5], 0.12, 'sine', 0.3, 0, 0.09); tone(N[7], 0.25, 'sine', 0.3, 0, 0.18); };
})();
