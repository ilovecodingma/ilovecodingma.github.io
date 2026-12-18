/* Burrow & Bling - idle mole mine. Vanilla JS + canvas. */
(function () {
  'use strict';
  var P = window.Platform, Art = window.Art, Snd = window.Snd;
  P.loadingStart();
  var KEY = 'burrowbling_v1', NS = 12, SURF = 210, ROWH = 112, EW = 50, BW = 126, GY = SURF - 34, PRB = 1e10, HG = 1.15, ELM = 1.2;
  var cv = document.getElementById('c'), cx = cv.getContext('2d', { alpha: false });
  var W = 0, H = 0, DPR = 1, land = false, HUD = 64, NAVH = 58, u = 1, cw = 390, cx0 = 0;
  var mineR = { x: 0, y: 0, w: 0, h: 0 }, listR = { x: 0, y: 0, w: 0, h: 0 }, tabR = { x: 0, y: 0, w: 0, h: 0 };
  var FONT = '"Trebuchet MS","Segoe UI",Verdana,Arial,sans-serif', fcache = {};
  function F(s, light) { var k = Math.round(s * 4) * 2 + (light ? 1 : 0), f = fcache[k]; if (!f) { f = (light ? '600 ' : '800 ') + s + 'px ' + FONT; fcache[k] = f; } cx.font = f; }
  var SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];
  function fmt(n) {
    if (!(n > 0)) return '0'; if (n < 1000) return n < 1 ? n.toFixed(2) : n < 10 && n % 1 > 0.005 ? n.toFixed(1) : String(Math.floor(n));
    var i = 0; while (n >= 999.5 && i < SUF.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + SUF[i];
  }
  function tm(s) { s = Math.max(0, Math.ceil(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return h > 0 ? h + 'h ' + m + 'm' : m + ':' + (ss < 10 ? '0' : '') + ss; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- data ---------- */
  var NAMES = ['Pebble Pit', 'Copper Tunnel', 'Iron Cavern', 'Silver Seam', 'Gold Gallery', 'Amber Hollow', 'Ruby Rift', 'Sapphire Shaft', 'Emerald Depths', 'Amethyst Grotto', 'Diamond Vault', 'Moonstone Core'];
  var ORENAME = ['Pebbles', 'Copper', 'Iron', 'Silver', 'Gold', 'Amber', 'Rubies', 'Sapphires', 'Emeralds', 'Amethysts', 'Diamonds', 'Moonstones'];
  var OC = [], RR = [];
  (function () { for (var k = 0; k < NS; k++) { OC.push(+(8 * Math.pow(300, k)).toPrecision(2)); RR.push(+(0.5 * Math.pow(14, k)).toPrecision(2)); } })();
  var STR = [['#9a6a46', '#7a5238'], ['#946846', '#74503a'], ['#8a6a50', '#6e5240'], ['#7c6a5c', '#625248'], ['#6f6460', '#574d4c'], ['#665c66', '#4f4756'], ['#5c5470', '#463e5a'], ['#4e4e78', '#3a3a62'], ['#4a4478', '#38325f'], ['#413a74', '#2f2a5c'], ['#35336c', '#26245a'], ['#2c2a62', '#1e1c4c']];
  var MS = [10, 25, 50, 100, 200, 400, 800];
  var TAPN = ['Padded Gloves', 'Steel Pickaxe', 'Power Swing', 'Rock Hammer', 'Jackhammer', 'Thunder Pick'], TAPC = [30, 500, 9e3, 2e5, 5e6, 1.5e8];
  var GLN = ['Lanterns', 'Ventilation', 'Power Grid', 'Mega Drill'], GLM = [1.5, 2, 3, 5], GLC = [1e5, 2e7, 4e9, 1e12];
  var UPS = [], i;
  for (i = 0; i < NS; i++) UPS.push({ k: 'p', s: i, cost: 100 * OC[i], mul: 3, name: NAMES[i] + ': Sharper Picks', desc: 'x3 income from this shaft' });
  for (i = 0; i < NS; i++) UPS.push({ k: 'q', s: i, cost: 5000 * OC[i], mul: 4, name: NAMES[i] + ': Turbo Drills', desc: 'x4 income from this shaft' });
  for (i = 0; i < 6; i++) UPS.push({ k: 't', s: i, cost: TAPC[i], mul: 2, name: TAPN[i], desc: 'Rock tap power x2' });
  for (i = 0; i < 4; i++) UPS.push({ k: 'g', s: i, cost: GLC[i], mul: GLM[i], name: GLN[i], desc: 'All income x' + GLM[i] });
  var UPORDER = []; for (i = 0; i < UPS.length; i++) UPORDER.push(i);
  UPORDER.sort(function (a, b) { return UPS[a].cost - UPS[b].cost; });
  var GU = [
    { n: 'Lucky Strike', d: '+0.5% gem chance per tap', max: 8, c: function (l) { return Math.ceil(8 * Math.pow(1.7, l)); } },
    { n: 'Deep Pockets', d: '+2h offline earnings cap', max: 5, c: function (l) { return Math.ceil(10 * Math.pow(2, l)); } },
    { n: 'Mole Union', d: '+10% income (permanent)', max: 10, c: function (l) { return Math.ceil(6 * Math.pow(1.45, l)); } },
    { n: 'Strong Wrists', d: '+30% tap power', max: 10, c: function (l) { return Math.ceil(5 * Math.pow(1.4, l)); } },
    { n: 'Quick Start', d: 'Next runs start with automated shafts', max: 5, c: function (l) { return Math.ceil(12 * Math.pow(2.2, l)); } },
    { n: 'Bat Whistle', d: 'Lucky bats fly more often', max: 5, c: function (l) { return Math.ceil(8 * Math.pow(1.8, l)); } }
  ];
  var ACH = [
    ['First Dig', 'Tap the rock', function () { return S.taps >= 1; }, 1], ['Tap Happy', 'Tap 100 times', function () { return S.taps >= 100; }, 2],
    ['Tap Master', 'Tap 1,000 times', function () { return S.taps >= 1000; }, 5], ['Rock Breaker', 'Break 5 rocks', function () { return S.rocks >= 5; }, 1],
    ['Rock Crusher', 'Break 100 rocks', function () { return S.rocks >= 100; }, 5], ['Hired Hand', 'Have 10 miners', function () { return tmoles() >= 10; }, 1],
    ['Mole Crew', 'Have 50 miners', function () { return tmoles() >= 50; }, 2], ['Mole Army', 'Have 250 miners', function () { return tmoles() >= 250; }, 5],
    ['Under Management', 'Hire a manager', function () { return nmg() >= 1; }, 1], ['Hands Free', 'Hire 4 managers', function () { return nmg() >= 4; }, 3],
    ['Deep Digger', 'Open 4 shafts', function () { return nown() >= 4; }, 2], ['Halfway Down', 'Open 6 shafts', function () { return nown() >= 6; }, 3],
    ['Bottom Line', 'Open all 12 shafts', function () { return nown() >= 12; }, 10], ['Pocket Change', 'Earn 1K coins', function () { return S.life >= 1e3; }, 1],
    ['Piggy Bank', 'Earn 1M coins', function () { return S.life >= 1e6; }, 2], ['Moneybags', 'Earn 1B coins', function () { return S.life >= 1e9; }, 3],
    ['Tycoon', 'Earn 1T coins', function () { return S.life >= 1e12; }, 5], ['Bling King', 'Earn 1Qa coins', function () { return S.life >= 1e15; }, 8],
    ['Upgrade Fan', 'Buy 10 upgrades', function () { return nup() >= 10; }, 2], ['Upgrade Addict', 'Buy 25 upgrades', function () { return nup() >= 25; }, 4],
    ['Lift Off', 'Elevator level 5', function () { return S.el >= 5; }, 2], ['Rail Baron', 'Cart level 5', function () { return S.ca >= 5; }, 2],
    ['Lucky Bat', 'Catch a bat', function () { return S.bats >= 1; }, 1], ['Bat Hunter', 'Catch 10 bats', function () { return S.bats >= 10; }, 4],
    ['Cave-In!', 'Prestige once', function () { return S.pres >= 1; }, 5], ['Cave-In Pro', 'Prestige 5 times', function () { return S.pres >= 5; }, 10]
  ];
  function tmoles() { var t = 0; for (var k = 0; k < NS; k++) t += S.m[k]; return t; }
  function nmg() { var t = 0; for (var k = 0; k < NS; k++) t += S.mg[k]; return t; }
  function nown() { var k = 0; while (k < NS && S.m[k] > 0) k++; return k; }
  function nup() { var t = 0; for (var k = 0; k < UPS.length; k++) t += S.up[k]; return t; }
  function zeros(n) { var a = []; for (var k = 0; k < n; k++) a.push(0); return a; }
  function upVis(d) { return d.k === 'p' ? S.m[d.s] >= 1 : d.k === 'q' ? S.m[d.s] >= 10 : d.k === 't' ? (d.s === 0 || S.up[24 + d.s - 1] === 1) : S.run >= d.cost / 20; }

  /* ---------- state ---------- */
  var S = null;
  function defState() {
    return { coins: 0, gems: 0, run: 0, life: 0, dia: 0, m: zeros(NS), mg: zeros(NS), en: zeros(NS), up: zeros(UPS.length), el: 0, ca: 0, gu: zeros(6), ach: zeros(ACH.length),
      boost: 0, taps: 0, rocks: 0, bats: 0, pres: 0, t: Date.now(), mute: 0, buy: 0, hp: 25, cargo: 0, cartT: 0 };
  }
  function loadSave() {
    S = defState();
    try { var s = localStorage.getItem(KEY); if (s) { var o = JSON.parse(s); for (var k in o) if (S.hasOwnProperty(k)) S[k] = o[k]; } } catch (e) {}
    while (S.up.length < UPS.length) S.up.push(0); while (S.ach.length < ACH.length) S.ach.push(0);
  }
  function saveNow() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- economy ---------- */
  var gm = 1, rb = zeros(NS), pm = zeros(NS), inc = 0, incAuto = 0, tv = 1, dirty = true;
  function msm(m) { var c = 0; for (var k = 0; k < MS.length; k++) if (m >= MS[k]) c++; return 1 << c; }
  function achN() { var t = 0; for (var k = 0; k < ACH.length; k++) t += S.ach[k]; return t; }
  function recalc() {
    var k, g = 1; for (k = 0; k < 4; k++) if (S.up[30 + k]) g *= GLM[k];
    gm = g * (1 + 0.25 * S.dia) * Math.pow(ELM, S.el + S.ca) * (1 + 0.1 * S.gu[2]) * (1 + 0.02 * achN()) * (S.boost > 0 ? 2 : 1);
    for (k = 0; k < NS; k++) { pm[k] = (S.up[k] ? 3 : 1) * (S.up[12 + k] ? 4 : 1); rb[k] = S.m[k] > 0 ? S.m[k] * RR[k] * msm(S.m[k]) * pm[k] * gm : 0; }
    var t = 1; for (k = 0; k < 6; k++) if (S.up[24 + k]) t *= 2;
    tv = t * (1 + 0.3 * S.gu[3]) * (1 + 0.25 * S.dia); dirty = false;
  }
  function tapVal() { return tv + inc * 0.02; }
  function hireCost(i, k) { var b = OC[i] * Math.pow(HG, S.m[i]); return b * (Math.pow(HG, k) - 1) / (HG - 1); }
  function hireN(i) {
    if (S.buy === 0) return 1; if (S.buy === 1) return 10;
    var k = Math.floor(Math.log(S.coins * (HG - 1) / (OC[i] * Math.pow(HG, S.m[i])) + 1) / Math.log(HG)); return clamp(k, 1, 500);
  }
  function mgrCost(i) { return OC[i] * 12; }
  function elCost() { return 1000 * Math.pow(3.5, S.el); }
  function caCost() { return 1600 * Math.pow(3.5, S.ca); }
  function pgain() { return Math.floor(Math.sqrt(S.run / PRB)); }
  function offCap() { return (2 + 2 * S.gu[1]) * 3600; }
  function earn(x) { S.coins += x; S.run += x; S.life += x; }
  function cartP() { return Math.max(1.1, 3.4 - 0.15 * S.ca); }

  /* ---------- ui state ---------- */
  var tab = 'mine', TABS = [['mine', 'Mine', 'pick'], ['up', 'Upgrades', 'up'], ['boost', 'Boost', 'bolt'], ['prest', 'Cave-In', 'dia'], ['tro', 'Trophies', 'cup']];
  var VW = { mine: { y: 0, max: 0, vy: 0 }, up: { y: 0, max: 0, vy: 0 }, boost: { y: 0, max: 0, vy: 0 }, prest: { y: 0, max: 0, vy: 0 }, tro: { y: 0, max: 0, vy: 0 } };
  var modal = null, animT = 0, noFx = false, shake = 0, toasts = [], started = false, mx = 0, my = 0;
  var elevY = 0, elevDir = 1, elevLoad = 0, vs = zeros(NS), whBump = 0, rockSq = 0, rockX = 0, rockY = 0, shopX = -99, shopY = -99, batT = 30, bat = { on: 0, x: 0, y: 0, vx: 0, ph: 0 };
  var errT = 0, saveT = 0, achT = 0, cloud = [0.1, 0.45, 0.8];

  /* ---------- particles ---------- */
  var PN = 200, pa = [], FN = 24, fa = [];
  for (i = 0; i < PN; i++) pa.push({ on: 0, x: 0, y: 0, vx: 0, vy: 0, l: 0, m: 1, s: 4, c: '#fff', t: 0, r: 0, vr: 0 });
  for (i = 0; i < FN; i++) fa.push({ on: 0, x: 0, y: 0, l: 0, m: 1, s: 16, c: '#fff', tx: '' });
  var pi = 0, fi = 0;
  function part(x, y, vx, vy, l, s, c, t) {
    if (noFx) return; var p = pa[pi]; pi = (pi + 1) % PN;
    p.on = 1; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.l = p.m = l; p.s = s; p.c = c; p.t = t || 0; p.r = Math.random() * 6; p.vr = rnd(-8, 8);
  }
  function pop(x, y, tx, c, s) {
    if (noFx) return; var f = fa[fi]; fi = (fi + 1) % FN; f.on = 1; f.x = x; f.y = y; f.l = f.m = 1.1; f.tx = tx; f.c = c || '#ffe27a'; f.s = s || 18;
  }
  function burst(x, y, n, cols, spd) { for (var k = 0; k < n; k++) { var a = Math.random() * 6.28, v = rnd(0.3, 1) * spd; part(x, y, Math.cos(a) * v, Math.sin(a) * v - spd * 0.4, rnd(0.5, 1), rnd(3, 7), cols[(Math.random() * cols.length) | 0], 1); } }
  function updFx(dt) {
    var k, p;
    for (k = 0; k < PN; k++) { p = pa[k]; if (!p.on) continue; p.l -= dt; if (p.l <= 0) { p.on = 0; continue; } p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
    for (k = 0; k < FN; k++) { p = fa[k]; if (!p.on) continue; p.l -= dt; if (p.l <= 0) { p.on = 0; continue; } p.y -= 46 * dt; }
  }
  function drawFx() {
    var k, p, a;
    for (k = 0; k < PN; k++) {
      p = pa[k]; if (!p.on) continue; a = Math.min(1, p.l / p.m * 1.6); cx.globalAlpha = a; cx.fillStyle = p.c;
      if (p.t === 1) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); cx.restore(); }
      else if (p.t === 2) { ic('coin', p.x, p.y, p.s * 1.8); } else { cx.beginPath(); cx.arc(p.x, p.y, p.s * 0.5, 0, 6.28); cx.fill(); }
    }
    cx.globalAlpha = 1;
    for (k = 0; k < FN; k++) {
      p = fa[k]; if (!p.on) continue; a = Math.min(1, p.l / p.m * 2); cx.globalAlpha = a; var sc = 1 + Math.max(0, p.l / p.m - 0.8) * 2.5;
      T(p.tx, p.x, p.y, p.s * sc, p.c, 'center', '#3a2210');
    }
    cx.globalAlpha = 1;
  }

  /* ---------- drawing helpers ---------- */
  function T(s, x, y, size, fill, al, stroke, light) {
    F(size, light); cx.textAlign = al || 'left'; cx.textBaseline = 'middle';
    if (stroke) { cx.lineWidth = Math.max(2.5, size / 4.5); cx.strokeStyle = stroke; cx.lineJoin = 'round'; cx.strokeText(s, x, y); }
    cx.fillStyle = fill; cx.fillText(s, x, y);
  }
  function TF(s, x, y, maxW, size, fill, al, stroke, light) {
    F(size, light); var w = cx.measureText(s).width; if (w > maxW) size = Math.max(9, size * maxW / w); T(s, x, y, size, fill, al, stroke, light);
  }
  function rrp(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function RR_(x, y, w, h, r, fill, stroke, lw) { rrp(x, y, w, h, r); if (fill) { cx.fillStyle = fill; cx.fill(); } if (stroke) { cx.lineWidth = lw || 2; cx.strokeStyle = stroke; cx.stroke(); } }
  function ic(n, x, y, s, col) {
    var h = s / 2, k; cx.lineJoin = 'round'; cx.lineCap = 'round';
    switch (n) {
      case 'coin': cx.beginPath(); cx.arc(x, y, h, 0, 6.28); cx.fillStyle = '#ffc93a'; cx.fill(); cx.lineWidth = Math.max(1.5, s / 10); cx.strokeStyle = '#a8650f'; cx.stroke();
        cx.beginPath(); cx.arc(x, y, h * 0.58, 0, 6.28); cx.strokeStyle = '#ffeaa0'; cx.stroke(); break;
      case 'gem': cx.beginPath(); cx.moveTo(x - h * 0.5, y - h * 0.8); cx.lineTo(x + h * 0.5, y - h * 0.8); cx.lineTo(x + h, y - h * 0.2); cx.lineTo(x, y + h); cx.lineTo(x - h, y - h * 0.2); cx.closePath();
        cx.fillStyle = '#4fd8ff'; cx.fill(); cx.lineWidth = Math.max(1.5, s / 10); cx.strokeStyle = '#146c9a'; cx.stroke();
        cx.beginPath(); cx.moveTo(x - h * 0.5, y - h * 0.8); cx.lineTo(x - h * 0.15, y - h * 0.2); cx.lineTo(x + h * 0.5, y - h * 0.8); cx.moveTo(x - h, y - h * 0.2); cx.lineTo(x + h, y - h * 0.2); cx.stroke(); break;
      case 'dia': cx.beginPath(); cx.moveTo(x - h * 0.55, y - h * 0.75); cx.lineTo(x + h * 0.55, y - h * 0.75); cx.lineTo(x + h, y - h * 0.1); cx.lineTo(x, y + h); cx.lineTo(x - h, y - h * 0.1); cx.closePath();
        cx.fillStyle = col || '#ff9ad2'; cx.fill(); cx.lineWidth = Math.max(1.5, s / 10); cx.strokeStyle = '#8a2d6a'; cx.stroke();
        cx.beginPath(); cx.moveTo(x - h * 0.55, y - h * 0.75); cx.lineTo(x - h * 0.2, y - h * 0.1); cx.lineTo(x, y + h); cx.moveTo(x + h * 0.55, y - h * 0.75); cx.lineTo(x + h * 0.2, y - h * 0.1); cx.lineTo(x, y + h); cx.moveTo(x - h, y - h * 0.1); cx.lineTo(x + h, y - h * 0.1); cx.stroke(); break;
      case 'pick': cx.strokeStyle = col; cx.lineWidth = s / 7; cx.beginPath(); cx.moveTo(x - h * 0.7, y + h * 0.8); cx.lineTo(x + h * 0.5, y - h * 0.5); cx.stroke();
        cx.beginPath(); cx.arc(x + h * 0.15, y - h * 0.15, h * 0.85, -2.6, -0.4); cx.stroke(); break;
      case 'up': cx.strokeStyle = col; cx.lineWidth = s / 6; cx.beginPath(); cx.moveTo(x - h * 0.7, y + h * 0.1); cx.lineTo(x, y - h * 0.6); cx.lineTo(x + h * 0.7, y + h * 0.1); cx.moveTo(x - h * 0.7, y + h * 0.8); cx.lineTo(x, y + h * 0.1); cx.lineTo(x + h * 0.7, y + h * 0.8); cx.stroke(); break;
      case 'bolt': cx.beginPath(); cx.moveTo(x + h * 0.15, y - h); cx.lineTo(x - h * 0.6, y + h * 0.1); cx.lineTo(x - h * 0.05, y + h * 0.1); cx.lineTo(x - h * 0.2, y + h); cx.lineTo(x + h * 0.65, y - h * 0.25); cx.lineTo(x + h * 0.05, y - h * 0.25); cx.closePath(); cx.fillStyle = col; cx.fill(); break;
      case 'cup': cx.fillStyle = col; cx.beginPath(); cx.moveTo(x - h * 0.6, y - h * 0.8); cx.lineTo(x + h * 0.6, y - h * 0.8); cx.quadraticCurveTo(x + h * 0.6, y + h * 0.3, x, y + h * 0.4); cx.quadraticCurveTo(x - h * 0.6, y + h * 0.3, x - h * 0.6, y - h * 0.8); cx.fill();
        cx.fillRect(x - h * 0.1, y + h * 0.3, h * 0.2, h * 0.4); cx.fillRect(x - h * 0.45, y + h * 0.65, h * 0.9, h * 0.25);
        cx.strokeStyle = col; cx.lineWidth = s / 12; cx.beginPath(); cx.arc(x - h * 0.7, y - h * 0.35, h * 0.3, 1.6, 4.7); cx.stroke(); cx.beginPath(); cx.arc(x + h * 0.7, y - h * 0.35, h * 0.3, 4.7, 1.6); cx.stroke(); break;
      case 'spk': case 'spkoff': cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(x - h * 0.8, y - h * 0.3); cx.lineTo(x - h * 0.35, y - h * 0.3); cx.lineTo(x + h * 0.1, y - h * 0.8); cx.lineTo(x + h * 0.1, y + h * 0.8); cx.lineTo(x - h * 0.35, y + h * 0.3); cx.lineTo(x - h * 0.8, y + h * 0.3); cx.closePath(); cx.fill();
        cx.strokeStyle = '#fff'; cx.lineWidth = s / 10;
        if (n === 'spk') { cx.beginPath(); cx.arc(x + h * 0.1, y, h * 0.5, -0.9, 0.9); cx.stroke(); cx.beginPath(); cx.arc(x + h * 0.1, y, h * 0.9, -0.9, 0.9); cx.stroke(); }
        else { cx.strokeStyle = '#ff8a8a'; cx.beginPath(); cx.moveTo(x + h * 0.35, y - h * 0.4); cx.lineTo(x + h * 0.95, y + h * 0.4); cx.moveTo(x + h * 0.95, y - h * 0.4); cx.lineTo(x + h * 0.35, y + h * 0.4); cx.stroke(); } break;
      case 'lock': cx.fillStyle = col || '#fff'; cx.fillRect(x - h * 0.55, y - h * 0.1, h * 1.1, h * 0.9); cx.strokeStyle = col || '#fff'; cx.lineWidth = s / 8; cx.beginPath(); cx.arc(x, y - h * 0.15, h * 0.4, Math.PI, 0); cx.stroke(); break;
      case 'check': cx.strokeStyle = col || '#fff'; cx.lineWidth = s / 5; cx.beginPath(); cx.moveTo(x - h * 0.6, y); cx.lineTo(x - h * 0.15, y + h * 0.5); cx.lineTo(x + h * 0.65, y - h * 0.5); cx.stroke(); break;
      case 'star': cx.fillStyle = col; cx.beginPath(); for (k = 0; k < 10; k++) { var r = k % 2 ? h * 0.45 : h, a = -1.5708 + k * 0.6283; cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } cx.closePath(); cx.fill(); break;
    }
  }

  /* ---------- hits / input ---------- */
  var HN = 0, hits = [], hitOK = true, CL = { x: 0, y: 0, w: 99999, h: 99999 };
  for (i = 0; i < 160; i++) hits.push({ x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0, cw: 0, ch: 0, k: '', i: 0, d: 0 });
  function clip(r) { CL.x = r.x; CL.y = r.y; CL.w = r.w; CL.h = r.h; cx.save(); cx.beginPath(); cx.rect(r.x, r.y, r.w, r.h); cx.clip(); }
  function unclip() { cx.restore(); CL.x = 0; CL.y = 0; CL.w = 99999; CL.h = 99999; }
  function addHit(x, y, w, h, k, ii, d) {
    if (!hitOK || HN >= hits.length) return; if (x + w < CL.x || x > CL.x + CL.w || y + h < CL.y || y > CL.y + CL.h) return;
    var o = hits[HN++]; o.x = x; o.y = y; o.w = w; o.h = h; o.cx = CL.x; o.cy = CL.y; o.cw = CL.w; o.ch = CL.h; o.k = k; o.i = ii || 0; o.d = d ? 1 : 0;
  }
  function hitAt(px, py, down) {
    var want = down ? 1 : 0;
    for (var k = HN - 1; k >= 0; k--) {
      var o = hits[k]; if (o.d !== want) continue;
      if (px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + o.h && px >= o.cx && px <= o.cx + o.cw && py >= o.cy && py <= o.cy + o.ch) return o;
    }
    return null;
  }
  var ptr = { down: false, id: -1, sx: 0, sy: 0, x: 0, y: 0, moved: false, view: null, lastY: 0, vy: 0, lastT: 0, cons: false, hk: '', hi: 0 };
  function viewAt(x, y) {
    if (modal) return null; if (y < HUD) return null;
    if (land) { if (x < mineR.w) return VW.mine; return y > listR.y ? VW[tab === 'mine' ? 'up' : tab] : null; }
    if (y >= H - NAVH) return null; return VW[tab];
  }
  function onDown(e) {
    Snd.init(); if (!started) { started = true; P.gameplayStart(); }
    if (ptr.down) return; ptr.down = true; ptr.id = e.pointerId; ptr.sx = ptr.x = e.clientX; ptr.sy = ptr.y = e.clientY; ptr.moved = false; ptr.cons = false; ptr.hk = '';
    ptr.view = viewAt(ptr.x, ptr.y); ptr.lastY = ptr.y; ptr.vy = 0; ptr.lastT = performance.now(); if (ptr.view) ptr.view.vy = 0;
    var h = hitAt(ptr.x, ptr.y, true);
    if (h) { ptr.cons = true; act(h.k, h.i, ptr.x, ptr.y); }
    else { var o = hitAt(ptr.x, ptr.y, false); ptr.hk = o ? o.k : ''; ptr.hi = o ? o.i : 0; }
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    e.preventDefault();
  }
  function onMove(e) {
    mx = e.clientX; my = e.clientY; if (!ptr.down || e.pointerId !== ptr.id) return;
    var dy = e.clientY - ptr.lastY; ptr.x = e.clientX; ptr.y = e.clientY;
    if (!ptr.moved && Math.abs(ptr.y - ptr.sy) + Math.abs(ptr.x - ptr.sx) > 10) ptr.moved = true;
    if (ptr.moved && ptr.view) { ptr.view.y = clamp(ptr.view.y - dy, 0, ptr.view.max); var n = performance.now(); ptr.vy = -dy / Math.max(1, n - ptr.lastT) * 1000; ptr.lastT = n; }
    ptr.lastY = ptr.y;
  }
  function onUp(e) {
    if (!ptr.down || e.pointerId !== ptr.id) return; ptr.down = false;
    if (ptr.moved) { if (ptr.view && performance.now() - ptr.lastT < 90) ptr.view.vy = clamp(ptr.vy, -2500, 2500); return; }
    if (ptr.cons) return;
    var h = hitAt(e.clientX, e.clientY, false); if (h) act(h.k, h.i, e.clientX, e.clientY);
  }
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('wheel', function (e) { var v = viewAt(mx, my); if (v) { v.y = clamp(v.y + e.deltaY, 0, v.max); v.vy = 0; } e.preventDefault(); }, { passive: false });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- actions ---------- */
  function toast(t, sub) { toasts.push({ t: t, s: sub || '', l: 3.2 }); }
  function bad() { errT = 0.25; Snd.play('err'); }
  function reward(fn) {
    P.gameplayStop();
    P.showRewarded(function (ok) { P.gameplayStart(); if (ok) fn(); else toast('No ad available', 'Try again later'); });
  }
  function buyHire(i) {
    var k = hireN(i), c = hireCost(i, k);
    if (S.coins < c) { bad(); return false; }
    S.coins -= c; var first = S.m[i] === 0; S.m[i] += k; if (S.en[i] < 15) S.en[i] = 15; dirty = true; Snd.play('buy');
    if (first) { toast(NAMES[i] + ' opened!', ORENAME[i] + ' are now mined'); Snd.play('mgr'); }
    return true;
  }
  function act(k, ii, x, y) {
    var n;
    switch (k) {
      case 'tab': tab = ii === 0 ? 'mine' : TABS[ii][0]; Snd.play('wake'); break;
      case 'tabL': tab = TABS[ii + 1][0]; Snd.play('wake'); break;
      case 'mute': S.mute = S.mute ? 0 : 1; Snd.init(); Snd.setMute(!!S.mute); saveNow(); break;
      case 'buymode': S.buy = (S.buy + 1) % 3; Snd.play('wake'); break;
      case 'rock': tapRock(x, y); break;
      case 'bat': catchBat(); break;
      case 'hire': if (buyHire(ii)) burst(x, y, 10, ['#fff3a0', '#ffc93a', '#7ddc4c'], 260); break;
      case 'mgr': n = mgrCost(ii); if (S.coins < n) { bad(); break; } S.coins -= n; S.mg[ii] = 1; dirty = true; Snd.play('mgr'); burst(x, y, 16, ['#fff3a0', '#ff8a4c', '#4cc2ff', '#ff5c8a'], 300); toast('Manager hired!', NAMES[ii] + ' runs by itself'); break;
      case 'wake': if (!S.mg[ii]) { S.en[ii] = Math.min(25, S.en[ii] + 5); } Snd.play('wake'); burst(x, y, 4, ['#ffe27a', '#fff'], 160); break;
      case 'up': n = UPS[ii]; if (S.coins < n.cost) { bad(); break; } S.coins -= n.cost; S.up[ii] = 1; dirty = true; Snd.play('buy'); burst(x, y, 14, ['#fff3a0', '#ffc93a', '#8ff0ff'], 280); break;
      case 'el': n = elCost(); if (S.coins < n) { bad(); break; } S.coins -= n; S.el++; dirty = true; Snd.play('buy'); burst(x, y, 12, ['#fff3a0', '#ffc93a'], 260); break;
      case 'ca': n = caCost(); if (S.coins < n) { bad(); break; } S.coins -= n; S.ca++; dirty = true; Snd.play('buy'); burst(x, y, 12, ['#fff3a0', '#ffc93a'], 260); break;
      case 'ad0': reward(function () { S.boost = Math.min(S.boost + 300, 1800); dirty = true; toast('2x income!', '+5:00 boost'); Snd.play('ach'); }); break;
      case 'ad1': reward(function () { var r = (incAuto > 0 ? incAuto : inc) * 7200; earn(r); toast('Instant cash!', '+' + fmt(r) + ' coins'); Snd.play('ach'); }); break;
      case 'gb': if (S.gems < 15) { bad(); break; } S.gems -= 15; S.boost = Math.min(S.boost + 300, 1800); dirty = true; toast('2x income!', '+5:00 boost'); Snd.play('buy'); break;
      case 'gu': n = GU[ii]; if (S.gu[ii] >= n.max) break; if (S.gems < n.c(S.gu[ii])) { bad(); break; } S.gems -= n.c(S.gu[ii]); S.gu[ii]++; dirty = true; Snd.play('buy'); break;
      case 'prest': if (pgain() < 1) { bad(); break; } openPrestige(); break;
      case 'reset': modal = { t: 'Reset all progress?', l: ['This deletes your whole save.'], b: [['Cancel', '#8a7a6a', function () { modal = null; }], ['Reset', '#e05050', function () { try { localStorage.removeItem(KEY); } catch (e) {} S = defState(); dirty = true; modal = null; vs = zeros(NS); saveNow(); }]] }; break;
      case 'mb': modal.b[ii][2](); Snd.play('wake'); break;
    }
  }
  function tapRock(x, y) {
    var v = tapVal(); S.taps++; S.hp--; rockSq = 1; Snd.play('tap');
    var big = S.hp <= 0;
    if (big) { v *= 10; S.hp = 25; S.rocks++; shake = 0.3; Snd.play('break'); burst(rockX, rockY, 26, ['#c4b8aa', '#7d6f62', '#ffc928', '#ff3b5c', '#3d7bff', '#26d07c'], 480); if (Math.random() < 0.3) gemGet(1, rockX, rockY - 40); }
    earn(v);
    pop(x + rnd(-14, 14), y - 14, '+' + fmt(v), big ? '#fff27a' : '#ffe27a', big ? 30 : 20);
    part(x, y, rnd(-90, 90), rnd(-380, -220), 0.8, 8, '#fff', 2); burst(x, y, 4, ['#c4b8aa', '#9a8c7c'], 220);
    if (Math.random() < 0.005 + 0.005 * S.gu[0]) gemGet(1, x, y - 30);
  }
  function gemGet(n, x, y) { S.gems += n; pop(x, y - 10, '+' + n + ' gem' + (n > 1 ? 's' : ''), '#7de8ff', 22); Snd.play('ach'); }
  function catchBat() {
    if (!bat.on) return; bat.on = 0; S.bats++; Snd.play('bat'); var r = Math.random(), x = bat.x, y = bat.y;
    burst(x, y, 20, ['#fff27a', '#ffc93a', '#fff'], 360);
    if (r < 0.62) { var c = Math.max((incAuto > 0 ? incAuto : inc) * 150, tapVal() * 60); earn(c); pop(x, y, '+' + fmt(c), '#fff27a', 28); }
    else if (r < 0.87) gemGet(2 + ((Math.random() * 3) | 0), x, y);
    else { S.boost = Math.min(S.boost + 120, 1800); dirty = true; pop(x, y, '2x for 2:00!', '#ff9ad2', 26); }
  }
  function openPrestige() {
    var g = pgain();
    modal = { t: 'Cave-In!', l: ['Collapse the mine and rebuild it better.', 'You get +' + g + ' diamond' + (g > 1 ? 's' : '') + ' (+' + (g * 25) + '% income, forever).', 'Coins, shafts and upgrades reset.', 'Gems, trophies and gem perks stay.'],
      b: [['Not yet', '#8a7a6a', function () { modal = null; }], ['Cave-In!', '#e0507a', function () { doPrestige(); }]] };
  }
  function doPrestige() {
    var g = pgain(), k; S.dia += g; S.pres++; S.coins = 0; S.run = 0; S.m = zeros(NS); S.mg = zeros(NS); S.en = zeros(NS); S.up = zeros(UPS.length); S.el = 0; S.ca = 0; S.cargo = 0; S.cartT = 0; S.hp = 25;
    for (k = 0; k < S.gu[4]; k++) { S.m[k] = 1; S.mg[k] = 1; }
    vs = zeros(NS); VW.mine.y = 0; dirty = true; modal = null; tab = land ? 'up' : 'mine'; shake = 0.5; Snd.play('pres'); P.happyTime(); recalc();
    for (k = 0; k < 24; k++) burst(rnd(40, W - 40), rnd(HUD, H * 0.6), 6, ['#ff9ad2', '#8ff0ff', '#fff27a'], 400);
    toast('Cave-In complete!', '+' + g + ' diamonds'); saveNow();
  }

  /* ---------- simulation ---------- */
  function update(dt) {
    if (dirty) recalc();
    var k, tot = 0, ta = 0;
    for (k = 0; k < NS; k++) {
      if (rb[k] <= 0) continue;
      if (S.mg[k]) { tot += rb[k]; ta += rb[k]; } else if (S.en[k] > 0) { tot += rb[k] * Math.min(1, S.en[k] / dt); S.en[k] = Math.max(0, S.en[k] - dt); }
    }
    inc = tot; incAuto = ta; S.cargo += tot * dt; S.cartT += dt;
    var cp = cartP();
    if (S.cartT >= cp) { S.cartT = S.cartT % cp; if (S.cargo > 0) { var c = S.cargo; S.cargo = 0; earn(c); sold(c); } }
    if (S.boost > 0) { S.boost -= dt; if (S.boost <= 0) { S.boost = 0; dirty = true; } }
    achT += dt; if (achT >= 1) { achT = 0; checkAch(); }
    saveT += dt; if (saveT >= 5) { saveT = 0; saveNow(); }
  }
  function sold(c) {
    Snd.play('coin');
    if (!noFx && (land || tab === 'mine') && shopX > -50 && shopY > HUD) { pop(shopX, shopY - 30, '+' + fmt(c), '#ffe27a', 20); for (var k = 0; k < 3; k++) part(shopX, shopY - 20, rnd(-80, 80), rnd(-340, -200), 0.9, 8, '#ffc93a', 2); }
  }
  function checkAch() {
    for (var k = 0; k < ACH.length; k++) if (!S.ach[k] && ACH[k][2]()) { S.ach[k] = 1; S.gems += ACH[k][3]; dirty = true; if (!noFx) { toast('Trophy: ' + ACH[k][0], '+' + ACH[k][3] + ' gems'); Snd.play('ach'); } }
  }
  function anim(dt) {
    animT += dt; if (shake > 0) shake = Math.max(0, shake - dt); if (errT > 0) errT -= dt; rockSq = Math.max(0, rockSq - dt * 5); whBump = Math.max(0, whBump - dt * 3);
    var n = nown(), k;
    for (k = 0; k < n; k++) if (rb[k] > 0 && (S.mg[k] || S.en[k] > 0)) vs[k] = Math.min(1, vs[k] + dt * 0.35);
    if (n === 0) { elevY = SURF - 40; } else {
      var top = SURF - 40, bot = SURF + ROWH * (n - 1) + ROWH * 0.55, sp = 150 + 22 * S.el, ny = elevY + elevDir * sp * dt;
      if (ny >= bot) { ny = bot; elevDir = -1; } if (ny <= top) { ny = top; elevDir = 1; if (elevLoad > 0) { elevLoad = 0; whBump = 1; } }
      if (elevDir < 0) for (k = 0; k < n; k++) { var c = SURF + ROWH * k + ROWH * 0.55; if (elevY >= c && ny <= c && vs[k] > 0.15) { vs[k] = 0; elevLoad = Math.min(4, elevLoad + 1); } }
      elevY = ny;
    }
    for (k = 0; k < 3; k++) { cloud[k] += dt * (0.012 + k * 0.004); if (cloud[k] > 1.3) cloud[k] = -0.3; }
    batT -= dt; if (batT <= 0 && !bat.on && started) { bat.on = 1; bat.x = -40; bat.y = 0; bat.ph = Math.random() * 6; bat.vx = rnd(110, 150); batT = rnd(55, 95) * (1 - 0.1 * S.gu[5]); }
    if (bat.on) { bat.x += bat.vx * dt; bat.ph += dt * 4; if (bat.x > W + 40) bat.on = 0; }
    for (var key in VW) { var v = VW[key]; if (Math.abs(v.vy) > 5 && !(ptr.down && ptr.view === v)) { v.y = clamp(v.y + v.vy * dt, 0, v.max); v.vy *= Math.pow(0.04, dt); } else if (!ptr.down) v.vy = 0; if (v.y > v.max) v.y = v.max; }
    updFx(dt);
    for (k = toasts.length - 1; k >= 0; k--) { toasts[k].l -= dt; if (toasts[k].l <= 0) toasts.splice(k, 1); }
  }

  /* ---------- layout ---------- */
  var bgc = {}, bgKey = '';
  function layout() {
    land = W >= 640 && W / H > 1.15; HUD = 64;
    if (land) {
      var mw = Math.round(clamp(W * 0.46, 380, 600)); mineR.x = 0; mineR.y = HUD; mineR.w = mw; mineR.h = H - HUD;
      tabR.x = mw; tabR.y = HUD; tabR.w = W - mw; tabR.h = 48; listR.x = mw; listR.y = HUD + 48; listR.w = W - mw; listR.h = H - HUD - 48;
      cw = mw; cx0 = 0; if (tab === 'mine') tab = 'up';
    } else {
      mineR.x = 0; mineR.y = HUD; mineR.w = W; mineR.h = H - HUD - NAVH; listR.x = 0; listR.y = HUD; listR.w = W; listR.h = mineR.h;
      tabR.x = 0; tabR.y = H - NAVH; tabR.w = W; tabR.h = NAVH; cw = Math.min(W, 560); cx0 = (W - cw) / 2;
    }
    u = clamp(cw / 390, 0.85, 1.45);
  }
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.floor(W * DPR); cv.height = Math.floor(H * DPR); layout(); bgc = {}; bgKey = '';
  }
  window.addEventListener('resize', resize);

  /* ---------- row background cache ---------- */
  function seedRand(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function rrp0(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function genBg(i) {
    var wU = cw / u, c = document.createElement('canvas'); c.width = Math.ceil(cw * DPR); c.height = Math.ceil(ROWH * u * DPR);
    var x = c.getContext('2d'); x.scale(DPR * u, DPR * u); var r = seedRand(i * 977 + 13), k;
    var g = x.createLinearGradient(0, 0, 0, ROWH); g.addColorStop(0, STR[i][0]); g.addColorStop(1, STR[i][1]); x.fillStyle = g; x.fillRect(0, 0, wU + 2, ROWH);
    for (k = 0; k < 46; k++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.07)'; x.beginPath(); x.ellipse(r() * wU, r() * ROWH, 2 + r() * 7, 1.5 + r() * 4, 0, 0, 6.28); x.fill(); }
    var t0 = EW, t1 = wU - BW - 4;
    x.fillStyle = 'rgba(0,0,0,.22)'; rrp0(x, t0 - 3, 11, t1 - t0 + 6, ROWH - 20, 18); x.fill();
    var tg = x.createLinearGradient(0, 14, 0, ROWH - 12); tg.addColorStop(0, '#34231a'); tg.addColorStop(1, '#4a3324'); x.fillStyle = tg; rrp0(x, t0, 14, t1 - t0, ROWH - 26, 16); x.fill();
    x.fillStyle = 'rgba(255,214,120,.10)'; x.beginPath(); x.ellipse((t0 + t1) / 2, 20, (t1 - t0) * 0.4, 18, 0, 0, 6.28); x.fill();
    x.fillStyle = '#6b4a30'; x.fillRect(t0 + 4, ROWH - 22, t1 - t0 - 8, 5);
    for (k = t0 + 70; k < t1 - 50; k += 96) { x.fillStyle = '#8a5a30'; x.fillRect(k, 16, 7, ROWH - 38); x.fillRect(k - 8, 16, 23, 6); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(k, 16, 2, ROWH - 38); }
    var oc = Art.ore[i]; x.drawImage(oc, t1 - 26, 30, 26, 26); x.drawImage(oc, t1 - 16, 58, 22, 22); x.drawImage(oc, t1 - 32, 72, 18, 18);
    x.fillStyle = 'rgba(20,12,8,.75)'; x.fillRect(4, 0, EW - 8, ROWH);
    x.fillStyle = '#7b8798'; x.fillRect(9, 0, 3, ROWH); x.fillRect(EW - 12, 0, 3, ROWH);
    for (k = 6; k < ROWH; k += 22) { x.fillStyle = '#5b4a3a'; x.fillRect(9, k, EW - 18, 4); }
    x.fillStyle = 'rgba(30,18,12,.46)'; x.fillRect(wU - BW + 4, 0, BW, ROWH); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(wU - BW + 4, 0, 2, ROWH);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, ROWH - 3, wU, 3); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, 0, wU, 2);
    return c;
  }
  function getBg(i) { var k = cw + '|' + u + '|' + DPR; if (k !== bgKey) { bgc = {}; bgKey = k; } return bgc[i] || (bgc[i] = genBg(i)); }

  /* ---------- buttons ---------- */
  function BTN(x, y, w, h, col, en, k, ii, l1, l2, price) {
    var pr = ptr.down && !ptr.moved && ptr.hk === k && ptr.hi === ii, oy = pr ? 2 : 0, base = en ? col : '#9b8c7c';
    RR_(x, y + 3, w, h, 9, 'rgba(0,0,0,.28)'); RR_(x, y + oy, w, h, 9, base, 'rgba(0,0,0,.45)', 2);
    cx.fillStyle = 'rgba(255,255,255,.22)'; rrp(x + 2, y + oy + 2, w - 4, h * 0.42, 7); cx.fill();
    var cy = y + oy + h / 2;
    if (l2) {
      TF(l1, x + w / 2, cy - h * 0.2, w - 8, Math.min(13, h * 0.38), '#fff', 'center', 'rgba(0,0,0,.5)');
      var fs = Math.min(12.5, h * 0.34);
      if (price) { F(fs); var tw = cx.measureText(l2).width; ic('coin', x + w / 2 - tw / 2 - 8, cy + h * 0.22, fs + 1); T(l2, x + w / 2 - tw / 2 + 2, cy + h * 0.22, fs, '#fff', 'left', 'rgba(0,0,0,.5)'); }
      else TF(l2, x + w / 2, cy + h * 0.22, w - 8, fs, '#fff', 'center', 'rgba(0,0,0,.5)');
    } else TF(l1, x + w / 2, cy, w - 8, Math.min(15, h * 0.42), '#fff', 'center', 'rgba(0,0,0,.5)');
    addHit(x, y, w, h, k, ii);
  }

  /* ---------- scene ---------- */
  function drawSurface(ox, oy) {
    var s = SURF * u, g = cx.createLinearGradient(0, oy, 0, oy + GY * u), k;
    g.addColorStop(0, '#6ccbff'); g.addColorStop(1, '#d9f6ff'); cx.fillStyle = g; cx.fillRect(ox, oy, cw, s);
    cx.fillStyle = 'rgba(255,240,150,.35)'; cx.beginPath(); cx.arc(ox + cw - 60 * u, oy + 50 * u, 40 * u + Math.sin(animT * 2) * 2, 0, 6.28); cx.fill();
    cx.fillStyle = '#fff1a0'; cx.beginPath(); cx.arc(ox + cw - 60 * u, oy + 50 * u, 26 * u, 0, 6.28); cx.fill();
    for (k = 0; k < 3; k++) { var cxp = ox + (cloud[k] * cw), cyp = oy + (40 + k * 26) * u; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.ellipse(cxp, cyp, 30 * u, 11 * u, 0, 0, 6.28); cx.ellipse(cxp + 18 * u, cyp - 7 * u, 20 * u, 11 * u, 0, 0, 6.28); cx.ellipse(cxp - 16 * u, cyp - 4 * u, 16 * u, 9 * u, 0, 0, 6.28); cx.fill(); }
    cx.fillStyle = '#9fe27a'; cx.beginPath(); cx.ellipse(ox + cw * 0.25, oy + GY * u + 6 * u, cw * 0.4, 52 * u, 0, 0, 6.28); cx.fill();
    cx.fillStyle = '#7cd35c'; cx.beginPath(); cx.ellipse(ox + cw * 0.78, oy + GY * u + 8 * u, cw * 0.45, 44 * u, 0, 0, 6.28); cx.fill();
    cx.fillStyle = '#62cf48'; cx.fillRect(ox, oy + GY * u, cw, 12 * u); cx.fillStyle = '#4daf38'; cx.fillRect(ox, oy + GY * u + 10 * u, cw, 3 * u);
    var dg = cx.createLinearGradient(0, oy + GY * u + 13 * u, 0, oy + s); dg.addColorStop(0, '#9a6a46'); dg.addColorStop(1, STR[0][0]); cx.fillStyle = dg; cx.fillRect(ox, oy + GY * u + 13 * u, cw, s - GY * u - 13 * u);
    var tx = ox, ty = oy + (GY - 74) * u; cx.fillStyle = '#8a5a30'; cx.fillRect(tx + 6 * u, ty, 6 * u, 74 * u); cx.fillRect(tx + 38 * u, ty, 6 * u, 74 * u);
    RR_(tx + 2 * u, ty - 6 * u, 46 * u, 14 * u, 4 * u, '#d9544a', '#6a2a22', 2); cx.fillStyle = '#6a4a30'; cx.fillRect(tx + 8 * u, ty + 36 * u, 34 * u, 4 * u);
    cx.strokeStyle = '#444'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(tx + 25 * u, ty + 8 * u); cx.lineTo(tx + 25 * u, oy + (elevY - 10) * u); cx.stroke();
    cx.fillStyle = '#ccd3da'; cx.beginPath(); cx.arc(tx + 25 * u, ty + 12 * u, 7 * u, 0, 6.28); cx.fill(); cx.strokeStyle = '#555'; cx.stroke();
    var rx0 = ox + 52 * u, ry = oy + (GY - 3) * u, sx = ox + cw - 100 * u;
    cx.fillStyle = '#5a4030'; cx.fillRect(rx0, ry + 5 * u, sx - rx0 + 20 * u, 3 * u); for (k = rx0; k < sx + 20 * u; k += 16 * u) cx.fillRect(k, ry + 3 * u, 3 * u, 8 * u);
    var bw = 78 * u, bh = 56 * u, bx = ox + cw - bw - 8 * u, by = oy + GY * u - bh + 6 * u;
    RR_(bx, by + 14 * u, bw, bh - 14 * u, 4, '#f0d0a0', '#7a5230', 2.5); cx.fillStyle = '#e0524a'; cx.beginPath(); cx.moveTo(bx - 6 * u, by + 18 * u); cx.lineTo(bx + bw / 2, by - 4 * u); cx.lineTo(bx + bw + 6 * u, by + 18 * u); cx.closePath(); cx.fill(); cx.strokeStyle = '#7a2a22'; cx.lineWidth = 2.5; cx.stroke();
    RR_(bx + 8 * u, by + 26 * u, bw - 16 * u, 18 * u, 4, '#fff6dc', '#7a5230', 2); ic('coin', bx + 20 * u, by + 35 * u, 13 * u); T('SELL', bx + 28 * u, by + 35 * u, 11 * u, '#7a4a18', 'left');
    cx.fillStyle = '#9fd0ff'; cx.fillRect(bx + bw / 2 - 8 * u, by + 46 * u, 16 * u, 10 * u);
    shopX = bx + bw / 2; shopY = by + 20 * u;
    var p = S.cartT / cartP(), f = p < 0.5 ? 1 - p * 2 : (p - 0.5) * 2, cxp2 = rx0 + 10 * u + f * (bx - rx0 - 50 * u), cyp2 = ry - 14 * u, oi = Math.max(0, nown() - 1);
    RR_(cxp2, cyp2, 34 * u, 18 * u, 4, '#c9743a', '#5a2f12', 2.5);
    if (S.cargo > 0 || p > 0.5) { for (k = 0; k < 3; k++) cx.drawImage(Art.ore[Math.max(0, oi - (k % 2))], cxp2 + (3 + k * 9) * u, cyp2 - 11 * u, 16 * u, 16 * u); }
    cx.fillStyle = '#333'; cx.beginPath(); cx.arc(cxp2 + 8 * u, ry + 3 * u, 5 * u, 0, 6.28); cx.arc(cxp2 + 26 * u, ry + 3 * u, 5 * u, 0, 6.28); cx.fill();
    var rcx = ox + cw * 0.5 - 10 * u, rw = 130 * u, rh = rw * 210 / 260, sq = rockSq * 0.14; rockX = rcx; rockY = oy + (GY - 40) * u;
    cx.save(); cx.translate(rcx, oy + GY * u + 4 * u); cx.scale(1 + sq, 1 - sq * 1.2); cx.drawImage(Art.rock, -rw / 2, -rh + 4 * u, rw, rh);
    var st = Math.floor((1 - S.hp / 25) * 5);
    if (st > 0) {
      cx.strokeStyle = '#3a2a20'; cx.lineWidth = 3 * u; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-8 * u, -rh * 0.85); cx.lineTo(-2 * u, -rh * 0.6); cx.lineTo(-14 * u, -rh * 0.45);
      if (st > 1) { cx.moveTo(-2 * u, -rh * 0.6); cx.lineTo(16 * u, -rh * 0.5); cx.lineTo(10 * u, -rh * 0.3); }
      if (st > 2) { cx.moveTo(-14 * u, -rh * 0.45); cx.lineTo(-30 * u, -rh * 0.35); cx.moveTo(30 * u, -rh * 0.75); cx.lineTo(20 * u, -rh * 0.55); }
      if (st > 3) { cx.moveTo(16 * u, -rh * 0.5); cx.lineTo(38 * u, -rh * 0.4); cx.moveTo(-30 * u, -rh * 0.35); cx.lineTo(-40 * u, -rh * 0.2); cx.moveTo(10 * u, -rh * 0.3); cx.lineTo(6 * u, -rh * 0.1); }
      cx.stroke();
    }
    cx.restore();
    addHit(rcx - rw * 0.55, oy + (GY - 100) * u, rw * 1.1, 108 * u, 'rock', 0, true);
    if (S.taps < 8) {
      var by2 = Math.sin(animT * 6) * 5 * u; T('TAP THE ROCK!', rcx, oy + 22 * u, 17 * u, '#fff', 'center', '#d9544a');
      cx.fillStyle = 'rgba(255,255,255,.95)'; cx.strokeStyle = '#d9544a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(rcx + 4 * u, oy + (GY - 60) * u + by2, 14 * u, 0, 6.28); cx.fill(); cx.stroke();
      cx.beginPath(); cx.arc(rcx + 4 * u, oy + (GY - 60) * u + by2, 14 * u + (animT * 30 % 18), 0, 6.28); cx.globalAlpha = 0.4; cx.stroke(); cx.globalAlpha = 1;
    }
    if (whBump > 0) { var bx2 = ox + 48 * u, by3 = oy + (GY - 12) * u; for (k = 0; k < 3; k++) cx.drawImage(Art.ore[oi], bx2 + k * 7 * u, by3 - whBump * 12 * u, 14 * u, 14 * u); }
  }
  function drawRow(i, ox, oy, locked) {
    var y = oy, h = ROWH * u, w = cw, k;
    cx.drawImage(getBg(i), ox, y, w, h);
    var t0 = ox + EW * u, t1 = ox + w - (BW + 4) * u, can;
    var crx = t0 + 6 * u, cry = y + (ROWH - 46) * u;
    if (!locked) {
      RR_(crx, cry, 38 * u, 26 * u, 4, '#b0773c', '#5a3314', 2.5); cx.fillStyle = 'rgba(0,0,0,.22)'; cx.fillRect(crx + 3 * u, cry + 10 * u, 32 * u, 3 * u);
      var no = Math.ceil(vs[i] * 4); for (k = 0; k < no; k++) cx.drawImage(Art.ore[i], crx + (3 + (k % 2) * 13 + (k > 1 ? 4 : 0)) * u, cry - (4 + Math.floor(k / 2) * 9) * u, 18 * u, 18 * u);
      RR_(crx, cry + 12 * u, 38 * u, 14 * u, 3, '#c98a4c', '#5a3314', 2.5);
    }
    var working = S.mg[i] || S.en[i] > 0, mz = 52 * u, maxShow = Math.max(1, Math.floor((t1 - t0 - 80 * u) / (30 * u))), nsh = Math.min(S.m[i], maxShow);
    if (!locked) {
      for (k = nsh - 1; k >= 0; k--) {
        var mxp = t1 - 52 * u - k * 30 * u, fr = working ? (Math.floor(animT * 4.5 + k * 0.37 + i * 0.21) & 1) : 0, bob = working ? Math.abs(Math.sin(animT * 9 + k)) * 2 * u : 0;
        if (!working) cx.globalAlpha = 0.6; cx.drawImage(Art.mole[i][fr], mxp, y + (ROWH - 20) * u - mz - bob, mz, mz); cx.globalAlpha = 1;
        if (!working && k === 0) T('z', mxp + 40 * u + Math.sin(animT * 2) * 3, y + 34 * u - ((animT * 14) % 12) * u, 15 * u, '#fff', 'center', '#3a2a5a');
      }
      if (S.m[i] > nsh) T('+' + (S.m[i] - nsh), t0 + 56 * u, y + 56 * u, 13 * u, '#ffe27a', 'left', '#3a2210');
      if (working && !noFx && Math.random() < 0.08 + 0.02 * nsh) part(t1 - 12 * u, y + 50 * u, rnd(-60, 20), rnd(-160, -60), 0.5, 4, Art.oreCol[i], 1);
      TF(NAMES[i], t0 + 8 * u, y + 26 * u, t1 - t0 - 16 * u, 13 * u, '#fff', 'left', 'rgba(30,15,5,.85)');
      var nx = 0; for (k = 0; k < MS.length; k++) if (S.m[i] < MS[k]) { nx = MS[k]; break; }
      if (nx) TF('x2 income at ' + nx + ' miners', t0 + 8 * u, y + 41 * u, t1 - t0 - 16 * u, 10.5 * u, 'rgba(255,240,200,.9)', 'left', null, true);
      addHit(t0, y + 8 * u, t1 - t0, h - 16 * u, 'wake', i);
    }
    var px = ox + w - BW * u + 4 * u, pw = (BW - 10) * u;
    if (locked) {
      cx.fillStyle = 'rgba(15,8,20,.62)'; cx.fillRect(ox, y, w, h); ic('lock', ox + 26 * u, y + h / 2, 26 * u, '#d8c8e8');
      T(NAMES[i], t0 + 4 * u, y + 26 * u, 14 * u, '#fff', 'left', 'rgba(0,0,0,.7)'); T('Mines ' + ORENAME[i], t0 + 4 * u, y + 44 * u, 12 * u, '#ffd9a0', 'left', 'rgba(0,0,0,.7)', true);
      can = S.coins >= OC[i]; BTN(t0 + 4 * u, y + 56 * u, w - EW * u - 14 * u, 44 * u, '#3ecf6a', can, 'hire', i, 'Open shaft ' + (i + 1), fmt(OC[i]), true);
    } else {
      T(fmt(rb[i]) + '/s', px + pw / 2, y + 13 * u, 13 * u, '#ffe27a', 'center', 'rgba(30,15,5,.85)');
      var kn = hireN(i), cs = hireCost(i, kn); can = S.coins >= cs;
      BTN(px, y + 24 * u, pw, 44 * u, '#3ecf6a', can, 'hire', i, 'Hire x' + kn, fmt(cs), true);
      T(S.m[i] + ' miner' + (S.m[i] > 1 ? 's' : ''), px + pw / 2, y + 76 * u, 11 * u, '#fff', 'center', null, true);
      if (S.mg[i]) { RR_(px, y + 84 * u, pw, 22 * u, 7, 'rgba(60,200,100,.25)', '#6be08a', 1.5); ic('check', px + 16 * u, y + 95 * u, 12 * u, '#8bf0a8'); T('AUTO', px + pw / 2 + 8 * u, y + 95 * u, 12 * u, '#8bf0a8', 'center'); }
      else BTN(px, y + 80 * u, pw, 28 * u, '#ff9a3c', S.coins >= mgrCost(i), 'mgr', i, 'Manager ' + fmt(mgrCost(i)));
    }
  }
  function drawMine() {
    var R = mineR, v = VW.mine, n = nown(), rows = Math.min(NS, n + 1), ch = (SURF + ROWH * rows + 20) * u;
    v.max = Math.max(0, ch - R.h); if (v.y > v.max) v.y = v.max;
    cx.fillStyle = '#4a3222'; cx.fillRect(R.x, R.y, R.w, R.h);
    clip(R); var sx = shake > 0 ? Math.sin(animT * 70) * shake * 8 : 0, oy = R.y - v.y, ox = R.x + cx0 + sx, k, ry;
    if (cx0 > 0) { cx.fillStyle = '#6ccbff'; cx.fillRect(R.x, oy, R.w, SURF * u); }
    drawSurface(ox, oy);
    for (k = 0; k < rows; k++) { ry = oy + (SURF + ROWH * k) * u; if (ry > R.y + R.h || ry + ROWH * u < R.y) continue; drawRow(k, ox, ry, k >= n); }
    if (n > 0) {
      var ex = ox + 7 * u, ey = oy + elevY * u - 14 * u;
      cx.strokeStyle = '#444'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(ex + 18 * u, oy + (GY - 60) * u); cx.lineTo(ex + 18 * u, ey); cx.stroke();
      RR_(ex, ey, 36 * u, 28 * u, 5, '#e9b84a', '#6a4a10', 2.5); cx.fillStyle = 'rgba(0,0,0,.25)'; cx.fillRect(ex + 3 * u, ey + 14 * u, 30 * u, 3 * u);
      for (k = 0; k < elevLoad; k++) cx.drawImage(Art.ore[Math.min(n - 1, 11)], ex + (2 + (k % 2) * 16) * u, ey - (10 + (k > 1 ? 9 : 0)) * u, 18 * u, 18 * u);
      RR_(ex + 6 * u, ey + 18 * u, 24 * u, 10 * u, 3, '#c9923a', '#6a4a10', 2);
    }
    if (n >= NS) T('You reached the core! Cave-In to dig deeper.', ox + cw / 2, oy + (SURF + ROWH * NS + 10) * u, 12 * u, '#ffe9b8', 'center', null, true);
    unclip();
  }

  /* ---------- panels ---------- */
  var L = { x: 0, w: 0, y0: 0, cur: 0, R: null, v: null };
  function listBegin(v) {
    var R = listR; cx.fillStyle = '#5a3d2b'; cx.fillRect(R.x, R.y, R.w, R.h); clip(R);
    L.R = R; L.y0 = R.y - v.y; L.cur = 8; L.w = Math.min(R.w - 16, 640); L.x = R.x + (R.w - L.w) / 2; L.v = v;
  }
  function listEnd() { L.v.max = Math.max(0, L.cur + 10 - L.R.h); if (L.v.y > L.v.max) L.v.y = L.v.max; unclip(); }
  function header(s) { T(s, L.x + 4, L.y0 + L.cur + 14, 15, '#ffe9b8', 'left', 'rgba(0,0,0,.4)'); L.cur += 30; }
  function onscreen(h) { var y = L.y0 + L.cur; return y + h >= L.R.y && y <= L.R.y + L.R.h; }
  function card(title, desc, bl1, bl2, price, en, k, ii, icfn, bcol, bw) {
    var h = 66, y = L.y0 + L.cur; if (onscreen(h)) {
      RR_(L.x, y, L.w, h, 12, '#fff3dc', '#b88a5a', 2); RR_(L.x + 2, y + 2, L.w - 4, h * 0.4, 10, 'rgba(255,255,255,.5)');
      icfn(L.x + 34, y + h / 2); var bwid = bw || 112, tx = L.x + 66, tw = L.w - 66 - bwid - 22;
      TF(title, tx, y + 22, tw, 15, '#5a3417', 'left'); TF(desc, tx, y + 44, tw, 12.5, '#8a6a4a', 'left', null, true);
      BTN(L.x + L.w - bwid - 10, y + 10, bwid, h - 20, bcol || '#3ecf6a', en, k, ii, bl1, bl2, price);
    }
    L.cur += h + 8;
  }
  function icCircle(col, fn) { return function (x, y) { cx.beginPath(); cx.arc(x, y, 24, 0, 6.28); cx.fillStyle = col; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.stroke(); fn(x, y); }; }
  function oreIcon(s, q2) { return function (x, y) { cx.beginPath(); cx.arc(x, y, 24, 0, 6.28); cx.fillStyle = q2 ? '#3a2a4a' : '#6b4a30'; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.stroke(); cx.drawImage(Art.ore[s], x - 17, y - 17, 34, 34); }; }
  function drawUpTab() {
    var v = VW.up; listBegin(v); var k, shown = 0, hid = 0;
    header('Upgrades  ' + nup() + '/' + UPS.length);
    card('Elevator  Lv ' + S.el, 'All income x1.2 per level, faster lift', 'Upgrade', fmt(elCost()), true, S.coins >= elCost(), 'el', 0, icCircle('#e9b84a', function (x, y) { cx.fillStyle = '#6a4a10'; cx.fillRect(x - 9, y - 10, 18, 20); cx.fillStyle = '#fff3c0'; cx.fillRect(x - 6, y - 7, 12, 10); }));
    card('Ore Cart  Lv ' + S.ca, 'All income x1.2 per level, faster sales', 'Upgrade', fmt(caCost()), true, S.coins >= caCost(), 'ca', 0, icCircle('#c9743a', function (x, y) { cx.fillStyle = '#5a2f12'; cx.fillRect(x - 11, y - 5, 22, 10); cx.beginPath(); cx.arc(x - 6, y + 9, 3.5, 0, 6.28); cx.arc(x + 6, y + 9, 3.5, 0, 6.28); cx.fill(); }));
    for (var q = 0; q < UPORDER.length; q++) {
      k = UPORDER[q]; var d = UPS[k]; if (S.up[k]) continue;
      if (!upVis(d)) { hid++; continue; } if (shown >= 14) continue; shown++;
      var cf = d.k === 'p' || d.k === 'q' ? oreIcon(d.s, d.k === 'q') : d.k === 't' ? icCircle('#8a5c38', function (x, y) { ic('pick', x, y, 28, '#fff'); }) : icCircle('#ff9a3c', function (x, y) { ic('bolt', x, y, 28, '#fff3a0'); });
      card(d.name, d.desc, 'Buy', fmt(d.cost), true, S.coins >= d.cost, 'up', k, cf);
    }
    if (hid > 0) { T(hid + ' more upgrade' + (hid > 1 ? 's' : '') + ' unlock as you dig deeper', L.x + L.w / 2, L.y0 + L.cur + 10, 12.5, '#e8d0b0', 'center', null, true); L.cur += 28; }
    if (shown === 0 && hid === 0) { T('All upgrades bought!', L.x + L.w / 2, L.y0 + L.cur + 14, 15, '#ffe9b8', 'center'); L.cur += 30; }
    listEnd();
  }
  function gemIcon() { return icCircle('#4fd8ff', function (x, y) { ic('gem', x, y, 28); }); }
  var IC_BOLT = icCircle('#ffb02e', function (x, y) { ic('bolt', x, y, 30, '#fff'); }), IC_COIN = icCircle('#3ecf6a', function (x, y) { ic('coin', x, y, 30); }), IC_GEM = gemIcon(), IC_STAR = icCircle('#7a5cd0', function (x, y) { ic('star', x, y, 28, '#ffe27a'); });
  function drawBoostTab() {
    var v = VW.boost; listBegin(v); header('Boosts');
    card('Double Income', S.boost > 0 ? 'Active: ' + tm(S.boost) + ' left (+5:00)' : '2x all income for 5 minutes', 'Watch ad', '', false, true, 'ad0', 0, IC_BOLT, '#ff7a2e', 104);
    card('Instant Cash', '+2 hours of income: ' + fmt((incAuto > 0 ? incAuto : inc) * 7200), 'Watch ad', '', false, true, 'ad1', 0, IC_COIN, '#ff7a2e', 104);
    card('Double Income (gems)', '5 minutes of 2x, no ad', '15 gems', '', false, S.gems >= 15, 'gb', 0, IC_GEM, '#3a9ae0', 104);
    header('Gem Perks (permanent)');
    for (var k = 0; k < GU.length; k++) {
      var g = GU[k], mxd = S.gu[k] >= g.max, cost = mxd ? 0 : g.c(S.gu[k]);
      card(g.n + '  ' + S.gu[k] + '/' + g.max, g.d, mxd ? 'MAX' : cost + ' gems', '', false, !mxd && S.gems >= cost, 'gu', k, IC_STAR, mxd ? '#8a7a6a' : '#3a9ae0', 104);
    }
    listEnd();
  }
  function drawPrestTab() {
    var v = VW.prest; listBegin(v); var g = pgain(), y = L.y0 + L.cur, w = L.w, x = L.x;
    RR_(x, y, w, 330, 16, '#fff3dc', '#b88a5a', 2);
    ic('dia', x + w / 2, y + 52, 60); T('Cave-In', x + w / 2, y + 102, 24, '#5a3417', 'center');
    TF('Collapse your mine and rebuild it stronger.', x + w / 2, y + 128, w - 24, 13, '#8a6a4a', 'center', null, true);
    T('Diamonds: ' + S.dia + '   (income x' + (1 + 0.25 * S.dia).toFixed(2) + ')', x + w / 2, y + 160, 15, '#5a3417', 'center');
    T('Earned this run: ' + fmt(S.run), x + w / 2, y + 186, 13.5, '#8a6a4a', 'center', null, true);
    TF(g > 0 ? 'Cave-In now: +' + g + ' diamond' + (g > 1 ? 's' : '') : 'Earn ' + fmt(PRB) + ' coins for the first diamond', x + w / 2, y + 212, w - 24, 15, g > 0 ? '#d0306a' : '#8a6a4a', 'center');
    if (g > 0) T('Next diamond at ' + fmt(PRB * (g + 1) * (g + 1)) + ' coins', x + w / 2, y + 236, 12.5, '#8a6a4a', 'center', null, true);
    var pr = g > 0 ? 1 : Math.sqrt(S.run / PRB); RR_(x + 24, y + 254, w - 48, 12, 6, '#e0cdb0'); if (pr > 0.02) RR_(x + 24, y + 254, (w - 48) * Math.min(1, pr), 12, 6, '#ff7ab0');
    BTN(x + w / 2 - 110, y + 276, 220, 42, '#e0507a', g > 0, 'prest', 0, 'Cave-In!');
    L.cur += 340; listEnd();
  }
  function drawTroTab() {
    var v = VW.tro; listBegin(v); header('Trophies  ' + achN() + '/' + ACH.length + '   (+' + achN() * 2 + '% income)');
    for (var k = 0; k < ACH.length; k++) {
      var a = ACH[k], y = L.y0 + L.cur, h = 54; if (onscreen(h)) {
        RR_(L.x, y, L.w, h, 10, S.ach[k] ? '#fff3dc' : 'rgba(255,243,220,.55)', '#b88a5a', 2);
        cx.beginPath(); cx.arc(L.x + 30, y + h / 2, 19, 0, 6.28); cx.fillStyle = S.ach[k] ? '#ffc93a' : '#a8978a'; cx.fill();
        if (S.ach[k]) ic('cup', L.x + 30, y + h / 2, 24, '#7a4a10'); else ic('lock', L.x + 30, y + h / 2, 20, '#fff');
        TF(a[0], L.x + 60, y + 19, L.w - 140, 14.5, '#5a3417', 'left'); TF(a[1], L.x + 60, y + 38, L.w - 140, 12, '#8a6a4a', 'left', null, true);
        ic('gem', L.x + L.w - 56, y + h / 2, 16); T('+' + a[3], L.x + L.w - 42, y + h / 2, 14, S.ach[k] ? '#2a8a9a' : '#9a8a7a', 'left');
      }
      L.cur += h + 6;
    }
    BTN(L.x + L.w / 2 - 70, L.y0 + L.cur + 8, 140, 34, '#a08a7a', true, 'reset', 0, 'Reset save'); L.cur += 52; listEnd();
  }

  /* ---------- hud / nav / modal ---------- */
  function drawHud() {
    var g = cx.createLinearGradient(0, 0, 0, HUD); g.addColorStop(0, '#4b3020'); g.addColorStop(1, '#3a2418'); cx.fillStyle = g; cx.fillRect(0, 0, W, HUD);
    cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(0, HUD - 2, W, 2);
    var pw = Math.min(190, W * 0.44); RR_(8, 6, pw, 32, 16, 'rgba(0,0,0,.4)', 'rgba(255,200,100,.5)', 1.5); ic('coin', 26, 22, 24); TF(fmt(S.coins), 44, 23, pw - 50, 21, '#fff2b0', 'left', 'rgba(60,30,0,.6)');
    var gx = 8 + pw + 6; RR_(gx, 6, 70, 32, 16, 'rgba(0,0,0,.4)', 'rgba(120,220,255,.5)', 1.5); ic('gem', gx + 16, 22, 20); TF(fmt(S.gems), gx + 30, 23, 36, 16, '#aef0ff', 'left', 'rgba(0,30,60,.6)');
    if (S.dia > 0) { var dx = gx + 76; RR_(dx, 6, 58, 32, 16, 'rgba(0,0,0,.4)', 'rgba(255,150,210,.5)', 1.5); ic('dia', dx + 15, 22, 20); TF(String(S.dia), dx + 29, 23, 26, 16, '#ffc0e4', 'left', 'rgba(60,0,40,.6)'); }
    RR_(W - 42, 6, 34, 32, 10, 'rgba(0,0,0,.4)', 'rgba(255,255,255,.3)', 1.5); ic(S.mute ? 'spkoff' : 'spk', W - 25, 22, 20); addHit(W - 46, 2, 42, 40, 'mute', 0);
    T('+' + fmt(inc) + ' /s', 12, 51, 14, '#fff', 'left', 'rgba(0,0,0,.6)');
    var bx = W - 10, bl = ['Buy x1', 'Buy x10', 'Buy MAX'][S.buy]; RR_(bx - 74, 41, 74, 20, 10, 'rgba(255,255,255,.18)', 'rgba(255,255,255,.4)', 1.5); T(bl, bx - 37, 51.5, 12, '#fff', 'center'); addHit(bx - 80, 36, 80, 28, 'buymode', 0);
    if (S.boost > 0) { var bwx = bx - 164; RR_(bwx, 41, 82, 20, 10, '#ff7a2e', '#ffd080', 1.5); ic('bolt', bwx + 12, 51, 13, '#fff'); T('2x ' + tm(S.boost), bwx + 24, 51.5, 12, '#fff', 'left'); }
  }
  function badge(x, y) { cx.beginPath(); cx.arc(x, y, 5, 0, 6.28); cx.fillStyle = '#ff4a5a'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#fff'; cx.stroke(); }
  function canUp() {
    for (var q = 0; q < UPORDER.length; q++) { var k = UPORDER[q], d = UPS[k]; if (S.up[k]) continue; if (S.coins < d.cost) return false; if (upVis(d)) return true; }
    return false;
  }
  function drawNav() {
    var R = tabR, n = land ? 4 : 5, off = land ? 1 : 0, tw = R.w / n, k, t, on;
    cx.fillStyle = '#3a2418'; cx.fillRect(R.x, R.y, R.w, R.h); cx.fillStyle = 'rgba(255,255,255,.1)'; cx.fillRect(R.x, land ? R.y + R.h - 2 : R.y, R.w, 2);
    for (k = 0; k < n; k++) {
      t = TABS[k + off]; on = tab === t[0]; var x = R.x + k * tw, cxm = x + tw / 2;
      if (on) RR_(x + 3, R.y + 4, tw - 6, R.h - 8, 10, 'rgba(255,200,100,.22)', 'rgba(255,200,100,.6)', 1.5);
      var col = on ? '#ffe9b8' : '#c9a98a';
      if (land) { ic(t[2], x + 22, R.y + R.h / 2, 22, col); T(t[1], x + 38, R.y + R.h / 2 + 1, 13, col, 'left'); }
      else { ic(t[2], cxm, R.y + 20, 24, col); T(t[1], cxm, R.y + R.h - 13, 11.5, col, 'center'); }
      if ((t[0] === 'up' && canUp()) || (t[0] === 'prest' && pgain() >= 1)) badge(land ? x + 32 : cxm + 12, R.y + (land ? 14 : 9));
      addHit(x, R.y, tw, R.h, land ? 'tabL' : 'tab', k);
    }
  }
  function drawBat() {
    if (!bat.on) return; var y = mineR.y + 70 + Math.sin(bat.ph * 0.7) * 30, x = bat.x, fl = Math.sin(bat.ph * 3) * 0.6; bat.y = y;
    cx.save(); cx.translate(x, y); cx.fillStyle = 'rgba(255,230,100,.35)'; cx.beginPath(); cx.arc(0, 0, 34 + Math.sin(animT * 8) * 3, 0, 6.28); cx.fill();
    cx.fillStyle = '#6a3fb0'; cx.strokeStyle = '#2a1450'; cx.lineWidth = 2.5;
    for (var s = -1; s <= 1; s += 2) { cx.beginPath(); cx.moveTo(s * 6, -2); cx.quadraticCurveTo(s * 30, -26 + fl * 24, s * 38, -2 + fl * 14); cx.quadraticCurveTo(s * 28, 4, s * 22, 8 + fl * 4); cx.quadraticCurveTo(s * 14, 2, s * 6, 8); cx.closePath(); cx.fill(); cx.stroke(); }
    cx.beginPath(); cx.ellipse(0, 4, 12, 14, 0, 0, 6.28); cx.fillStyle = '#8a5ad8'; cx.fill(); cx.stroke();
    cx.beginPath(); cx.moveTo(-9, -8); cx.lineTo(-7, -20); cx.lineTo(-2, -10); cx.moveTo(9, -8); cx.lineTo(7, -20); cx.lineTo(2, -10); cx.fillStyle = '#8a5ad8'; cx.fill(); cx.stroke();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(-5, 0, 4.5, 0, 6.28); cx.arc(5, 0, 4.5, 0, 6.28); cx.fill(); cx.fillStyle = '#222'; cx.beginPath(); cx.arc(-4.5, 0.5, 2, 0, 6.28); cx.arc(5.5, 0.5, 2, 0, 6.28); cx.fill();
    ic('star', 0, 20, 14, '#ffe27a'); cx.restore();
    addHit(x - 40, y - 36, 80, 72, 'bat', 0, true);
  }
  function drawToasts() {
    if (!toasts.length) return; var t = toasts[0], a = Math.min(1, t.l * 3, (3.2 - t.l) * 4), w = Math.min(300, (land ? mineR.w : W) - 24), y = HUD + 8 - (1 - a) * 30, cm = land ? mineR.w / 2 : W / 2;
    cx.globalAlpha = a; RR_(cm - w / 2, y, w, 48, 14, 'rgba(40,24,14,.94)', '#ffc93a', 2); ic('star', cm - w / 2 + 26, y + 24, 24, '#ffc93a');
    TF(t.t, cm - w / 2 + 50, y + 17, w - 62, 15, '#fff', 'left'); TF(t.s, cm - w / 2 + 50, y + 35, w - 62, 12.5, '#ffe9b8', 'left', null, true); cx.globalAlpha = 1;
  }
  function drawModal() {
    if (!modal) return; cx.fillStyle = 'rgba(20,10,5,.62)'; cx.fillRect(0, 0, W, H);
    var w = Math.min(340, W - 28), lines = modal.l.length, h = 96 + lines * 22 + 60, x = (W - w) / 2, y = Math.max(HUD, (H - h) / 2), k;
    RR_(x, y, w, h, 18, '#fff3dc', '#b88a5a', 3); T(modal.t, W / 2, y + 34, 22, '#5a3417', 'center');
    for (k = 0; k < lines; k++) TF(modal.l[k], W / 2, y + 68 + k * 22, w - 28, 13.5, '#7a5a3a', 'center', null, true);
    var nb = modal.b.length, bw = (w - 24 - (nb - 1) * 10) / nb, by = y + h - 56;
    for (k = 0; k < nb; k++) BTN(x + 12 + k * (bw + 10), by, bw, 42, modal.b[k][1], true, 'mb', k, modal.b[k][0]);
  }

  /* ---------- offline ---------- */
  function offline(gap) {
    if (gap < 60 || incAuto <= 0) return; var cap = Math.min(gap, offCap()), r = incAuto * cap;
    modal = { t: 'Welcome back!', l: ['Your miners worked while you were away (' + tm(cap) + ').', 'You earned ' + fmt(r) + ' coins!'],
      b: [['Collect', '#3ecf6a', function () { earn(r); modal = null; Snd.play('coin'); }], ['Collect x2', '#ff7a2e', function () { reward(function () { earn(r * 2); modal = null; Snd.play('ach'); }); }]] };
  }

  /* ---------- frame ---------- */
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
    update(dt); anim(dt); HN = 0; hitOK = !modal;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); CL.x = 0; CL.y = 0; CL.w = 99999; CL.h = 99999;
    cx.fillStyle = '#4a3222'; cx.fillRect(0, 0, W, H);
    if (land || tab === 'mine') drawMine();
    var t = land && tab === 'mine' ? 'up' : tab;
    if (t === 'up') drawUpTab(); else if (t === 'boost') drawBoostTab(); else if (t === 'prest') drawPrestTab(); else if (t === 'tro') drawTroTab();
    drawHud(); drawNav(); drawBat(); drawFx(); drawToasts(); hitOK = true; drawModal();
    if (errT > 0) { cx.fillStyle = 'rgba(255,60,60,' + (errT * 0.5) + ')'; cx.fillRect(0, HUD, W, 3); }
  }

  /* ---------- boot ---------- */
  loadSave(); Snd.mute = !!S.mute; resize(); recalc(); update(0.0001);
  offline((Date.now() - S.t) / 1000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { saveNow(); P.gameplayStop(); Snd.suspend(); } else { var g2 = (Date.now() - S.t) / 1000; if (started) P.gameplayStart(); Snd.init(); if (g2 > 60 && !modal) offline(g2); }
  });
  window.addEventListener('pagehide', saveNow); window.addEventListener('beforeunload', saveNow);
  P.init(function () { P.loadingStop(); });
  requestAnimationFrame(function (t) { last = t; frame(t); });

  /* debug hooks for the headless test bot */
  window.G = {
    state: function () { return S; }, recalc: recalc, pgain: pgain, tapVal: tapVal, income: function () { return [inc, incAuto]; }, nown: nown,
    skip: function (sec) { noFx = true; var n = Math.ceil(sec / 0.25); for (var k = 0; k < n; k++) { update(0.25); if (k % 4 === 0) { for (var j = 0; j < NS; j++) if (!S.mg[j] && S.m[j] > 0) S.en[j] = Math.max(S.en[j], 5); } } noFx = false; },
    find: function (k, ii) { for (var j = HN - 1; j >= 0; j--) { var o = hits[j]; if (o.k === k && o.i === (ii || 0)) { var x1 = Math.max(o.x, o.cx), x2 = Math.min(o.x + o.w, o.cx + o.cw), y1 = Math.max(o.y, o.cy), y2 = Math.min(o.y + o.h, o.cy + o.ch); if (x2 > x1 && y2 > y1) return [(x1 + x2) / 2, (y1 + y2) / 2]; } } return null; },
    scroll: function (view, y) { VW[view].y = clamp(y, 0, VW[view].max); }, view: function (v) { return VW[v]; }, setTab: function (t) { tab = t; }, getTab: function () { return tab; }, modal: function () { return !!modal; },
    hireCost: hireCost, mgrCost: mgrCost, UPS: UPS, saveNow: saveNow, toasts: function () { return toasts.length; }, land: function () { return land; },
    cheat: function (c) { earn(c); }, PRB: PRB, act: act, rb: rb, RR: RR, OC: OC, msm: msm, gmult: function () { return gm; }, upVis: upVis, elCost: elCost, caCost: caCost
  };
})();
