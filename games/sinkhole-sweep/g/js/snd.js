/* Tiny WebAudio sound effects. No assets. */
(function () {
  'use strict';
  var open = false, ac = null, master = null, muted = false, hold = false;
  function ctx() {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.45; master.connect(ac.destination);
    }
    if (ac.state === 'suspended' && !hold) { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  function tone(f, d, type, v, f2, delay) {
    if (muted || hold || !open) return;
    var a = ctx(); if (!a) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  var lastEat = 0;
  window.Snd = {
    unlock: function () { open = true; ctx(); },
    setMute: function (m) { muted = !!m; },
    hold: function (b) { hold = !!b; if (ac) { try { b ? ac.suspend() : ac.resume(); } catch (e) {} } },
    eat: function (combo, big) {
      var n = performance.now(); if (n - lastEat < 45) return; lastEat = n;
      var f = 300 + Math.min(combo, 12) * 38 + (big ? -80 : 0);
      tone(f, 0.16, 'sine', 0.28, f * 1.9);
      if (big) tone(110, 0.25, 'triangle', 0.3, 55);
    },
    grow: function () { tone(520, 0.1, 'triangle', 0.25); tone(660, 0.1, 'triangle', 0.25, 0, 0.08); tone(880, 0.16, 'triangle', 0.25, 0, 0.16); },
    win: function () { var n = [523, 659, 784, 1047, 1319]; for (var i = 0; i < n.length; i++) tone(n[i], 0.22, 'triangle', 0.3, 0, i * 0.09); },
    lose: function () { tone(400, 0.5, 'sawtooth', 0.18, 90); },
    click: function () { tone(700, 0.07, 'square', 0.12, 900); },
    bump: function () { tone(180, 0.18, 'sawtooth', 0.2, 60); },
    coin: function () { tone(1200, 0.08, 'square', 0.1, 1600); }
  };
})();
