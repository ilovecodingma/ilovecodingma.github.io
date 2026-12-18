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
  S.pick = function () { tone(620, 0.09, 'triangle', 0.28, 920); };
  S.drop = function () { tone(240, 0.12, 'sine', 0.4, 110); tone(900, 0.04, 'square', 0.06); };
  S.clear = function (combo) {
    var b = Math.min(combo || 0, 4);
    tone(N[b], 0.16, 'triangle', 0.3); tone(N[b + 2], 0.16, 'triangle', 0.3, 0, 0.07); tone(N[b + 4], 0.28, 'triangle', 0.32, 0, 0.14);
    tone(1500, 0.12, 'sine', 0.1, 2400, 0.14);
  };
  S.win = function () { for (var i = 0; i < 6; i++) tone(N[[0, 2, 4, 3, 5, 6][i]], 0.28, 'triangle', 0.3, 0, i * 0.1); tone(1568, 0.5, 'sine', 0.18, 0, 0.6); };
  S.fail = function () { tone(330, 0.25, 'sawtooth', 0.14, 220); tone(247, 0.4, 'sawtooth', 0.14, 150, 0.2); };
  S.error = function () { tone(150, 0.14, 'square', 0.12, 110); };
  S.click = function () { tone(700, 0.05, 'square', 0.1, 520); };
  S.coin = function () { tone(1318, 0.07, 'square', 0.1); tone(1760, 0.14, 'square', 0.1, 0, 0.06); };
  S.shuffle = function () { for (var i = 0; i < 5; i++) tone(300 + i * 90, 0.06, 'triangle', 0.18, 0, i * 0.04); };
  S.star = function (i) { tone(N[2 + i * 2], 0.3, 'sine', 0.3, 0); tone(N[2 + i * 2] * 2, 0.3, 'sine', 0.1); };
})();
