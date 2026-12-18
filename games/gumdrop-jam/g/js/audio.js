/* audio.js - tiny WebAudio synth (no files). Snd.init() must run inside a user gesture. */
(function () {
  'use strict';
  var S = window.Snd = {}, ac = null, master = null, muted = false;
  S.init = function () {
    if (ac) { if (ac.state === 'suspended' && !muted) ac.resume(); return; }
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
  S.pick = function () { tone(520, 0.1, 'triangle', 0.3, 860); };
  S.drop = function () { tone(700, 0.08, 'sine', 0.3, 420); };
  S.pour = function (i) { tone(420 + i * 70, 0.1, 'sine', 0.3, 640 + i * 70, i * 0.07); };
  S.land = function (i) { tone(300 + i * 40, 0.1, 'sine', 0.35, 150, 0); tone(1100, 0.04, 'square', 0.05); };
  S.seal = function () { tone(N[2], 0.14, 'triangle', 0.3); tone(N[4], 0.14, 'triangle', 0.3, 0, 0.07); tone(N[6], 0.3, 'triangle', 0.3, 0, 0.14); tone(2200, 0.12, 'sine', 0.08, 3000, 0.14); };
  S.win = function () { for (var i = 0; i < 6; i++) tone(N[[0, 2, 4, 3, 5, 6][i]], 0.28, 'triangle', 0.3, 0, i * 0.1); tone(1568, 0.5, 'sine', 0.18, 0, 0.6); };
  S.error = function () { tone(170, 0.14, 'square', 0.12, 110); };
  S.click = function () { tone(700, 0.05, 'square', 0.1, 520); };
  S.undo = function () { tone(600, 0.12, 'triangle', 0.25, 330); };
  S.coin = function () { tone(1318, 0.07, 'square', 0.1); tone(1760, 0.14, 'square', 0.1, 0, 0.06); };
  S.star = function (i) { tone(N[2 + i * 2], 0.3, 'sine', 0.3, 0); tone(N[2 + i * 2] * 2, 0.3, 'sine', 0.1); };
})();
