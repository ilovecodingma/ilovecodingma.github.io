/* core.js - tiny canvas engine shared by all games: layout, input, UI, audio, save, i18n, fx. */
(function () {
  'use strict';
  var G = window.G = { W: 800, H: 450, hits: [], prevHits: [], areas: [], prevAreas: [], scr: {}, fl: [], sp: [], ptr: { x: -99, y: -99, down: false, moved: false } };
  var FONT = '"Trebuchet MS", "Segoe UI", Verdana, Arial, sans-serif';
  G.FONT = FONT;

  /* ---------- i18n (add new languages by adding G.I18N.xx = {...}; set G.lang) ---------- */
  G.I18N = { en: {} }; G.lang = 'en';
  G.t = function (k) {
    var s = (G.I18N[G.lang] && G.I18N[G.lang][k]) || G.I18N.en[k] || k;
    for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
    return s;
  };
  try { var nl = (navigator.language || 'en').slice(0, 2); setTimeout(function () { if (G.I18N[nl]) G.lang = nl; }, 0); } catch (e) {}

  G.fmt = function (n) {
    if (!isFinite(n)) return '0';
    if (n < 1000) return (n < 10 && n % 1 > 0.005) ? n.toFixed(1) : String(Math.floor(n));
    var s = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'], i = 0;
    while (n >= 1000 && i < s.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + s[i];
  };
  G.time = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h > 0 ? h + 'h ' + m + 'm' : m > 0 ? m + ':' + (s < 10 ? '0' : '') + s : s + 's';
  };
  G.ts = 1; G.skew = 0; G.now = function () { return Date.now() + G.skew; };
  G.vibrate = function (ms) { try { if (G.save && G.save.vib !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  G.rnd = function (a, b) { return a + Math.random() * (b - a); };
  G.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- save ---------- */
  var mem = null;
  G.load = function (defaults) {
    var o = {};
    try { var s = localStorage.getItem(G.key); if (s) o = JSON.parse(s) || {}; } catch (e) { o = mem || {}; }
    if (o && Object.keys(o).length && o.ver === undefined) o.ver = 0;
    var d = JSON.parse(JSON.stringify(defaults));
    G.save = Object.assign(d, o);
    return G.save;
  };
  G.saveNow = function () {
    if (!G.save) return;
    G.save.t = Date.now();
    try { localStorage.setItem(G.key, JSON.stringify(G.save)); } catch (e) { mem = JSON.parse(JSON.stringify(G.save)); }
  };

  /* ---------- drawing helpers (always use the current G.ctx) ---------- */
  G.rrPath = function (x, y, w, h, r) {
    var c = G.ctx; r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  G.lg = function (x0, y0, x1, y1, stops) {
    var g = G.ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(i / (stops.length - 1), stops[i]);
    return g;
  };
  G.fillRR = function (x, y, w, h, r, fill, stroke, lw) {
    var c = G.ctx; G.rrPath(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
  };
  G.circle = function (x, y, r, fill, stroke, lw) {
    var c = G.ctx; c.beginPath(); c.arc(x, y, r, 0, 6.2832);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
  };
  G.ellipse = function (x, y, rx, ry, fill, stroke, lw, rot) {
    var c = G.ctx; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
  };
  G.star = function (x, y, r, n, fill, stroke, lw, rot) {
    var c = G.ctx; c.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = (i / (n * 2)) * 6.2832 - 1.5708 + (rot || 0), rr = i % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
  };
  G.poly = function (pts, fill, stroke, lw) {
    var c = G.ctx; c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  };
  G.text = function (s, x, y, o) {
    var c = G.ctx; o = o || {}; var size = o.size || 14;
    function setf() { c.font = (o.bold === false ? '' : 'bold ') + size + 'px ' + FONT; }
    setf();
    if (o.maxW) { while (c.measureText(s).width > o.maxW && size > 7) { size -= 1; setf(); } }
    c.textAlign = o.align || 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (o.stroke) { c.lineWidth = o.sw || Math.max(2, size / 5); c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
    c.fillStyle = o.color || '#fff'; c.fillText(s, x, y);
  };
  G.measure = function (s, size) { G.ctx.font = 'bold ' + size + 'px ' + FONT; return G.ctx.measureText(s).width; };
  /* kawaii face: eyes + blush + mouth. s = size scale */
  G.face = function (x, y, s, mood) {
    var c = G.ctx;
    G.circle(x - s * 0.42, y, s * 0.13, '#2a1a1a'); G.circle(x + s * 0.42, y, s * 0.13, '#2a1a1a');
    G.circle(x - s * 0.46, y - s * 0.05, s * 0.05, '#fff'); G.circle(x + s * 0.38, y - s * 0.05, s * 0.05, '#fff');
    G.ellipse(x - s * 0.7, y + s * 0.2, s * 0.17, s * 0.1, 'rgba(255,90,120,0.35)');
    G.ellipse(x + s * 0.7, y + s * 0.2, s * 0.17, s * 0.1, 'rgba(255,90,120,0.35)');
    c.strokeStyle = '#2a1a1a'; c.lineWidth = Math.max(1, s * 0.07); c.lineCap = 'round'; c.beginPath();
    if (mood === 'o') { c.arc(x, y + s * 0.28, s * 0.09, 0, 6.2832); }
    else if (mood === 'sad') { c.arc(x, y + s * 0.42, s * 0.14, 3.6, 5.8); }
    else { c.arc(x, y + s * 0.15, s * 0.16, 0.25, 2.9); }
    c.stroke();
  };

  /* ---------- hit testing / lists / buttons ---------- */
  G.hit = function (x, y, w, h, fn) {
    var L = G.curList;
    if (L) {
      y -= G.scr[L.id]; var x1 = Math.max(x, L.x), y1 = Math.max(y, L.y), x2 = Math.min(x + w, L.x + L.w), y2 = Math.min(y + h, L.y + L.h);
      if (x2 <= x1 || y2 <= y1) return; x = x1; y = y1; w = x2 - x1; h = y2 - y1;
    }
    G.hits.push({ x: x, y: y, w: w, h: h, fn: fn });
  };
  G.isPressed = function (x, y, w, h) {
    var p = G.ptr; if (!p.down || p.moved) return false;
    if (G.curList) y -= G.scr[G.curList.id];
    return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  };
  G.listBegin = function (id, x, y, w, h, contentH) {
    var c = G.ctx; if (G.scr[id] === undefined) G.scr[id] = 0;
    var max = Math.max(0, contentH - h); G.scr[id] = G.clamp(G.scr[id], 0, max);
    G.areas.push({ id: id, x: x, y: y, w: w, h: h, max: max });
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(0, -G.scr[id]);
    G.curList = { id: id, x: x, y: y, w: w, h: h };
    return G.scr[id];
  };
  G.listEnd = function () {
    var L = G.curList, c = G.ctx; c.restore(); G.curList = null;
    if (!L) return; var a = G.areas[G.areas.length - 1];
    if (a && a.max > 0) { // scrollbar
      var sy = G.scr[L.id] / a.max, bh = Math.max(24, L.h * L.h / (L.h + a.max));
      G.fillRR(L.x + L.w - 5, L.y + 2 + (L.h - 4 - bh) * sy, 4, bh, 2, 'rgba(0,0,0,0.25)');
    }
  };
  G.button = function (x, y, w, h, label, o) {
    var c = G.ctx; o = o || {}; var dis = !!o.disabled, down = !dis && G.isPressed(x, y, w, h), oy = down ? 2 : 0;
    var col = dis ? '#9aa3ad' : (o.color || '#ffb02e'), dark = dis ? '#7b848d' : (o.dark || shade(col, -0.28)), light = dis ? '#b8c0c8' : shade(col, 0.22);
    G.fillRR(x, y + 3, w, h, Math.min(12, h / 2.4), dark);
    G.fillRR(x, y + oy, w, h, Math.min(12, h / 2.4), G.lg(x, y, x, y + h, [light, col]));
    G.fillRR(x + 2, y + oy + 2, w - 4, h * 0.38, Math.min(10, h / 3), 'rgba(255,255,255,0.18)');
    var tc = o.tcolor || '#fff', fs = o.size || Math.min(16, h * 0.42);
    if (o.sub) {
      G.text(label, x + w / 2, y + oy + h * 0.36, { size: fs, color: tc, align: 'center', stroke: 'rgba(0,0,0,0.35)', maxW: w - 10 });
      G.text(o.sub, x + w / 2, y + oy + h * 0.72, { size: fs * 0.78, color: tc, align: 'center', stroke: 'rgba(0,0,0,0.3)', maxW: w - 10 });
    } else G.text(label, x + w / 2, y + oy + h / 2, { size: fs, color: tc, align: 'center', stroke: 'rgba(0,0,0,0.35)', maxW: w - 10 });
    if (o.fn) G.hit(x, y, w, h, dis ? function () { G.sfx('err'); if (o.onDisabled) o.onDisabled(); } : o.fn);
  };
  G.panel = function (x, y, w, h, o) {
    o = o || {}; G.fillRR(x, y + 3, w, h, o.r || 14, 'rgba(0,0,0,0.18)');
    G.fillRR(x, y, w, h, o.r || 14, o.fill || 'rgba(255,255,255,0.92)', o.stroke || 'rgba(0,0,0,0.12)', 2);
  };
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function f(v) { return Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  G.shade = shade;

  /* ---------- fx ---------- */
  G.float = function (txt, x, y, col, size) { G.fl.push({ x: x, y: y, t: 0, txt: txt, col: col || '#fff', size: size || 16 }); if (G.fl.length > 40) G.fl.shift(); };
  G.burst = function (x, y, col, n) {
    for (var i = 0; i < (n || 10); i++) { var a = Math.random() * 6.28, v = G.rnd(40, 140); G.sp.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: G.rnd(0.4, 0.9), col: col, r: G.rnd(2, 4.5) }); }
    if (G.sp.length > 150) G.sp.splice(0, G.sp.length - 150);
  };
  G.toast = function (m) { G.toastMsg = m; G.toastT = 2.2; };
  function updFx(dt) {
    for (var i = G.fl.length - 1; i >= 0; i--) { var f = G.fl[i]; f.t += dt; f.y -= 34 * dt; if (f.t > 1.1) G.fl.splice(i, 1); }
    for (i = G.sp.length - 1; i >= 0; i--) { var s = G.sp[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; if (s.t > s.life) G.sp.splice(i, 1); }
    if (G.toastT > 0) G.toastT -= dt;
  }
  function drawFx() {
    var c = G.ctx, i;
    for (i = 0; i < G.sp.length; i++) { var s = G.sp[i]; c.globalAlpha = 1 - s.t / s.life; G.circle(s.x, s.y, s.r, s.col); }
    c.globalAlpha = 1;
    for (i = 0; i < G.fl.length; i++) { var f = G.fl[i]; c.globalAlpha = Math.min(1, (1.1 - f.t) * 2); G.text(f.txt, f.x, f.y, { size: f.size, color: f.col, align: 'center', stroke: 'rgba(0,0,0,0.55)' }); }
    c.globalAlpha = 1;
    if (G.toastT > 0 && G.toastMsg) {
      var w = Math.min(G.W - 20, G.measure(G.toastMsg, 15) + 30);
      c.globalAlpha = Math.min(1, G.toastT * 2);
      G.fillRR(G.W / 2 - w / 2, G.H - 62, w, 32, 16, 'rgba(30,30,40,0.88)');
      G.text(G.toastMsg, G.W / 2, G.H - 46, { size: 15, align: 'center', maxW: w - 16 }); c.globalAlpha = 1;
    }
  }

  /* ---------- popup (modal card) ---------- */
  G.popups = [];
  G.popup = function (o) { G.popups.push(o); G.sfx('pop'); };
  function drawPopup() {
    var p = G.popups[0]; if (!p) return;
    var c = G.ctx; G.hits.length = 0; G.curList = null;
    c.fillStyle = 'rgba(10,10,30,0.6)'; c.fillRect(0, 0, G.W, G.H);
    G.hit(0, 0, G.W, G.H, function () {});
    var w = Math.min(G.W - 24, 340), lines = p.lines || [], bh = 42, gap = 8, bs = p.buttons || [{ text: 'OK' }];
    var h = 54 + lines.length * 22 + 14 + bs.length * (bh + gap) + 6, x = (G.W - w) / 2, y = Math.max(8, (G.H - h) / 2);
    G.panel(x, y, w, h, { fill: '#fffdf3', r: 18 });
    G.fillRR(x, y, w, 40, 18, G.lg(x, y, x, y + 40, [p.color || '#ffcf3a', G.shade(p.color || '#ffb02e', -0.1)]));
    G.fillRR(x, y + 20, w, 20, 0, G.lg(x, y, x, y + 40, [p.color || '#ffcf3a', G.shade(p.color || '#ffb02e', -0.1)]));
    G.text(p.title || '', x + w / 2, y + 21, { size: 20, align: 'center', stroke: 'rgba(0,0,0,0.35)', maxW: w - 20 });
    for (var i = 0; i < lines.length; i++) G.text(lines[i], x + w / 2, y + 62 + i * 22, { size: 15, color: '#4a3a2a', align: 'center', maxW: w - 24, bold: i === 0 || p.boldAll });
    var by = y + 54 + lines.length * 22 + 14;
    bs.forEach(function (b, k) {
      G.button(x + 18, by + k * (bh + gap), w - 36, bh, b.text, { color: b.color || '#3fbf5f', disabled: b.disabled, fn: function () { G.popups.shift(); if (b.fn) b.fn(); } });
    });
  }

  /* ---------- boost / ads ---------- */
  G.boostMult = function () { return G.save && G.save.boostUntil > G.now() ? 2 : 1; };
  G.watchAd = function (cb, fail) {
    Platform.gameplayStop();
    Platform.showRewarded(function (ok) { Platform.gameplayStart(); if (ok) cb(); else { G.toast('Ad not available'); if (fail) fail(); } });
  };
  G.boostBtn = function (x, y, w, h) {
    var left = (G.save.boostUntil - Date.now()) / 1000;
    if (left > 0) G.button(x, y, w, h, '2x Income', { color: '#e0409a', sub: G.time(left), size: 13 });
    else G.button(x, y, w, h, 'AD: 2x Income', { color: '#e0409a', sub: '2 minutes', size: 13, fn: function () { G.watchAd(function () { G.save.boostUntil = Date.now() + 120000; G.sfx('win'); G.toast('2x income for 2 minutes!'); Platform.happyTime(); }); } });
  };
  /* offline popup helper: amount computed by game; ad doubles it */
  G.offlinePopup = function (away, amount, give, extraLines) {
    if (amount <= 0) return;
    var lines = ['Welcome back!', 'Away for ' + G.time(Math.min(away, 28800)) + (away > 28800 ? ' (max 8h)' : '')].concat(extraLines || []);
    G.popup({ title: 'Offline Earnings', lines: lines.concat(['+' + G.fmt(amount)]), color: '#ffb02e', buttons: [
      { text: 'Collect', fn: function () { give(amount); G.sfx('coin'); } },
      { text: 'AD: Collect x2', color: '#e0409a', fn: function () { G.watchAd(function () { give(amount * 2); G.sfx('win'); }, function () { give(amount); }); } }
    ] });
  };

  /* ---------- audio (pure WebAudio synthesis) ---------- */
  var A = G.audio = { ctx: null, master: null, step: 0, next: 0 };
  function unlock() {
    if (!A.ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        A.ctx = new AC(); A.master = A.ctx.createGain(); A.master.gain.value = 0.7; A.master.connect(A.ctx.destination); A.sfxG = A.ctx.createGain(); A.sfxG.connect(A.master); A.musG = A.ctx.createGain(); A.musG.connect(A.master); G.applyAudio();
        A.next = A.ctx.currentTime + 0.1; setInterval(bgmTick, 120);
      } catch (e) { return; }
    }
    if (A.ctx.state === 'suspended') A.ctx.resume();
  }
  function tone(f, dur, type, vol, when, slide, bus) {
    if (!A.ctx) return; var t = A.ctx.currentTime + (when || 0), o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || A.sfxG || A.master); o.start(t); o.stop(t + dur + 0.05);
  }
  var N = function (semi) { return 261.63 * Math.pow(2, semi / 12); };
  G.tone = tone; G.N = N;
  G.sfx = function (n) {
    if (!A.ctx || (G.save && G.save.snd === false)) return;
    switch (n) {
      case 'click': tone(700, 0.05, 'square', 0.05); break;
      case 'coin': tone(988, 0.08, 'square', 0.06); tone(1319, 0.14, 'square', 0.06, 0.07); break;
      case 'buy': [0, 4, 7, 12].forEach(function (s, i) { tone(N(s + 12), 0.12, 'triangle', 0.12, i * 0.06); }); break;
      case 'err': tone(180, 0.18, 'sawtooth', 0.07, 0, 0.7); break;
      case 'pop': tone(500, 0.1, 'sine', 0.12, 0, 1.8); break;
      case 'plant': tone(220, 0.12, 'sine', 0.15, 0, 1.6); break;
      case 'harvest': tone(600, 0.15, 'triangle', 0.14, 0, 1.8); tone(900, 0.12, 'triangle', 0.1, 0.08); break;
      case 'win': [0, 4, 7, 12, 16, 19].forEach(function (s, i) { tone(N(s + 12), 0.2, 'triangle', 0.12, i * 0.08); }); break;
      case 'tap': tone(420 + Math.random() * 80, 0.06, 'sine', 0.1, 0, 1.5); break;
      case 'whoosh': tone(900, 0.2, 'sine', 0.07, 0, 0.3); break;
    }
  }
  var prog = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
  function bgmTick() {
    if (!A.ctx || A.ctx.state !== 'running' || (G.save && G.save.mus === false) || document.hidden) { if (A.ctx) A.next = Math.max(A.next, A.ctx.currentTime); return; }
    var b = G.bgm || { bpm: 96, root: 0 }, sd = 60 / b.bpm / 2;
    while (A.next < A.ctx.currentTime + 0.3) {
      var st = A.step++, bar = Math.floor(st / 8) % 4, ch = prog[bar], k = st % 8, when = A.next - A.ctx.currentTime;
      var note = ch[[0, 1, 2, 1, 0, 1, 2, 1][k]] + 12 + b.root;
      tone(N(note), sd * 1.8, 'triangle', 0.045, when, 0, A.musG);
      if (k === 0) tone(N(ch[0] - 12 + b.root), sd * 7, 'sine', 0.07, when, 0, A.musG);
      if (k === 4 && st % 16 >= 8) tone(N(ch[2] + 24 + b.root), sd * 2, 'sine', 0.025, when, 0, A.musG);
      if (b.drums) { if (k % 4 === 0) tone(150, 0.12, 'sine', 0.16, when, 0.35, A.musG); if (k % 2 === 1) tone(7000, 0.025, 'square', 0.012, when, 0, A.musG); if (k === 4) tone(220, 0.08, 'triangle', 0.05, when, 0.5, A.musG); }
      A.next += sd;
    }
  }
  G.applyAudio = function () { if (A.sfxG) A.sfxG.gain.value = G.save.snd === false ? 0 : 1; if (A.musG) A.musG.gain.value = G.save.mus === false ? 0 : 1; };
  G.setMute = function (m) { G.save.snd = !m; G.save.mus = !m; G.applyAudio(); G.saveNow(); };
  function drawMute() {
    var c = G.ctx, x = G.W - 22, y = 22, m = G.save.mute;
    G.circle(x, y + 2, 16, 'rgba(0,0,0,0.2)'); G.circle(x, y, 16, G.ptr.down && Math.hypot(G.ptr.x - x, G.ptr.y - y) < 16 ? '#d8dde3' : '#fff', 'rgba(0,0,0,0.2)', 2);
    G.poly([x - 8, y - 3, x - 4, y - 3, x + 1, y - 8, x + 1, y + 8, x - 4, y + 3, x - 8, y + 3], '#5b6575');
    c.strokeStyle = m ? '#e04040' : '#5b6575'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    if (m) { c.moveTo(x + 4, y - 4); c.lineTo(x + 11, y + 4); c.moveTo(x + 11, y - 4); c.lineTo(x + 4, y + 4); }
    else { c.arc(x + 1, y, 6, -0.9, 0.9); c.moveTo(x + 11, y); c.arc(x + 1, y, 10, -0.9, 0.9); }
    c.stroke();
    G.hit(x - 18, y - 18, 36, 36, function () { G.setMute(!G.save.mute); if (!G.save.mute) G.sfx('click'); });
  }

  /* ---------- layout / input / loop ---------- */
  function resize() {
    var cw = window.innerWidth || 800, ch = window.innerHeight || 450, dpr = Math.min(window.devicePixelRatio || 1, 2), asp = cw / ch;
    G.canvas.width = Math.round(cw * dpr); G.canvas.height = Math.round(ch * dpr);
    if (asp < 0.8) { G.portrait = true; G.W = 420; G.H = 420 / asp; }
    else { G.portrait = false; G.W = Math.max(600, 450 * asp); G.H = G.W / asp; }
    G.ctx = G.canvas.getContext('2d'); G.ctx.setTransform(G.canvas.width / G.W, 0, 0, G.canvas.height / G.H, 0, 0);
  }
  function pt(e) { var r = G.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * G.W, y: (e.clientY - r.top) / r.height * G.H }; }
  function click(x, y) {
    for (var i = G.prevHits.length - 1; i >= 0; i--) {
      var h = G.prevHits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { unlock(); h.fn(x, y); return; }
    }
  }
  var hiddenAt = 0;
  G.init = function (o) {
    G.key = o.key; G.canvas = document.getElementById('c'); G.bgm = o.bgm;
    G.load(o.defaults); if (o.migrate) o.migrate(G.save); resize();
    window.addEventListener('resize', resize);
    var cv = G.canvas;
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); var p = pt(e); unlock();
      if (!G.started) { G.started = true; Platform.gameplayStart(); }
      G.ptr = { x: p.x, y: p.y, sx: p.x, sy: p.y, down: true, moved: false, area: null, id: e.pointerId };
      for (var i = G.prevAreas.length - 1; i >= 0; i--) { var a = G.prevAreas[i]; if (p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h) { G.ptr.area = a; break; } }
      if (G.onDown) G.onDown(p.x, p.y);
    });
    cv.addEventListener('pointermove', function (e) {
      var p = pt(e), q = G.ptr; var dy = p.y - q.y; q.x = p.x; q.y = p.y;
      if (q.down) {
        if (!q.moved && Math.hypot(p.x - q.sx, p.y - q.sy) > 9 && q.area) q.moved = true;
        if (q.moved && q.area) G.scr[q.area.id] = G.clamp(G.scr[q.area.id] - dy, 0, q.area.max);
      }
    });
    function up(e) { var q = G.ptr; if (!q.down) return; q.down = false; if (!q.moved && e.type === 'pointerup') { var p = pt(e); click(p.x, p.y); } if (G.onUp) G.onUp(); }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) {
      e.preventDefault(); var p = pt(e);
      for (var i = G.prevAreas.length - 1; i >= 0; i--) { var a = G.prevAreas[i]; if (p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h) { G.scr[a.id] = G.clamp(G.scr[a.id] + e.deltaY * 0.6, 0, a.max); break; } }
    }, { passive: false });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { hiddenAt = Date.now(); G.saveNow(); Platform.gameplayStop(); if (A.ctx) A.ctx.suspend(); }
      else { if (A.ctx) A.ctx.resume(); if (G.started) Platform.gameplayStart(); var away = (Date.now() - hiddenAt) / 1000; if (hiddenAt && away > 20 && o.onResume) o.onResume(away); hiddenAt = 0; }
    });
    window.addEventListener('beforeunload', G.saveNow);
    setInterval(G.saveNow, 4000);
    G.update = o.update; G.draw = o.draw;
    var last = performance.now();
    function loop(t) {
      var rdt = Math.min(0.25, (t - last) / 1000); last = t; var dt = rdt * G.ts; if (G.ts !== 1) G.skew += rdt * (G.ts - 1) * 1000;
      try {
        G.prevHits = G.hits; G.hits = []; G.prevAreas = G.areas; G.areas = []; G.curList = null;
        var c = G.ctx; c.setTransform(G.canvas.width / G.W, 0, 0, G.canvas.height / G.H, 0, 0);
        if (!G.popups.length) G.update(dt); updFx(dt);
        G.draw(dt); drawFx(); if (!G.noMute) drawMute(); drawPopup();
      } catch (err) { console.error(err); }
      requestAnimationFrame(loop);
    }
    Platform.init(function () {
      requestAnimationFrame(loop);
      var away = G.save.t ? (Date.now() - G.save.t) / 1000 : 0;
      if (away > 20 && o.onResume) setTimeout(function () { o.onResume(away); }, 400);
    });
  };

  /* promo art: window.__promo(w,h,kind) -> PNG data URL, drawn by G.promoDraw(kind) */
  window.__promo = function (w, h, kind) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var oc = G.ctx, oW = G.W, oH = G.H, op = G.portrait, oh = G.hits, ol = G.curList;
    G.ctx = cv.getContext('2d'); G.W = w; G.H = h; G.hits = []; G.curList = null;
    try { G.promoDraw(kind, w, h); } finally { G.ctx = oc; G.W = oW; G.H = oH; G.portrait = op; G.hits = oh; G.curList = ol; }
    return cv.toDataURL('image/png');
  };
})();
