/* Lemon Stand Tycoon - Capy the capybara grows a lemonade stand into a moon-rocket empire. Identity: see IDENTITY.md */
(function () {
  'use strict';
  var A = window.ART, S, T = 0, L = {}, P = [], coins = [], drops = [], banners = [], cust = [], clouds = [], shake = 0, hudBump = 0, intro = true, tab = 0, ptr = G.ptr;
  var O = '#0b4a5c', CR = '#fff6d8', LE = '#ffd93b', CO = '#ff6b57', SK = '#5ec8f2';
  var weather = { k: 0, t: 70 }, ev = null, evGap = 130, golds = [], goldT = 55, fz = { t: 0, k: 0 }, achQ = [], achT = 0, dailyT = 18, lastMid = 0, locFade = 0, shown = 0, vipFx = [], bounce = 0, playT = 0;
  var squash = 0, capyJ = 0, pitchV = 0, pitchShow = 0, fullFx = 0, lastCoinSfx = 0, disp = 0, tint = {}, bz = [], pulse = [], tipT = 0, shk = 0;
  /* name, base cost, cost growth, cycle sec, base revenue, manager cost */
  var BZ = [
    { n: 'Lemonade Stand', c: 4, k: 1.07, t: 1, r: 1, m: 60 },
    { n: 'Lemon Grove', c: 60, k: 1.15, t: 3, r: 60, m: 600 },
    { n: 'Squeezer Shop', c: 720, k: 1.14, t: 6, r: 540, m: 6500 },
    { n: 'Ice Cart', c: 8640, k: 1.13, t: 12, r: 4320, m: 70000 },
    { n: 'Delivery Van', c: 103680, k: 1.12, t: 24, r: 51840, m: 800000 },
    { n: 'Lemon Factory', c: 1244160, k: 1.11, t: 48, r: 622080, m: 9e6 },
    { n: 'Soda Tower', c: 14929920, k: 1.10, t: 96, r: 7464960, m: 1e8 },
    { n: 'Moon Rocket', c: 179159040, k: 1.09, t: 192, r: 89579520, m: 1.2e9 }
  ];
  var MILES = [10, 25, 50, 100, 200, 400];
  var PREST = 4e6;
  /* locations unlock as you open businesses; each has its own look */
  var LOCS = [{ n: 'Sunny Meadow', b: 0 }, { n: 'Palm Beach', b: 2 }, { n: 'Downtown', b: 3 }, { n: 'Snowy Peak', b: 4 }, { n: 'Neon Night', b: 5 }, { n: 'Moon Base', b: 7 }];
  var TH = [
    { sky: ['#7fd6ff', '#cdf1ff', '#f4fbff'], g: ['#84d86a', '#5cc050'], gr: '#f6dca0', gr2: '#e8c680' },
    { sky: ['#4fc3f7', '#b3ecff', '#fff7dc'], g: ['#4cc9e0', '#2aa6c8'], gr: '#ffe3a1', gr2: '#f2c978' },
    { sky: ['#9ec9e8', '#dbe9f5', '#f1f5f9'], g: ['#aab6c2', '#8794a2'], gr: '#c9d2da', gr2: '#aab4be' },
    { sky: ['#a8d8f5', '#e3f3ff', '#ffffff'], g: ['#e4f3fb', '#c4e2f2'], gr: '#f7fcff', gr2: '#d3e8f4' },
    { sky: ['#1b1346', '#3b2175', '#7a3a96'], g: ['#3a2a6b', '#2a1f55'], gr: '#463a7c', gr2: '#5f4f9c' },
    { sky: ['#05051a', '#0d1038', '#1b2060'], g: ['#8d8da6', '#74748f'], gr: '#b5b5c9', gr2: '#9a9ab2' }
  ];
  var WX = [{ n: 'Sunny', c: '#ffd93b' }, { n: 'Heatwave', c: '#ff8a3a' }, { n: 'Rainy', c: '#5ec8f2' }];
  var EVS = [{ n: 'Happy Hour', d: 'Profit x1.5', c: '#ff6b57' }, { n: 'Lemon Rush', d: 'Squeeze power x4', c: '#ffb02e' }, { n: 'Golden Shower', d: 'Tap the golden lemons!', c: '#e8b800' }];
  var RC = [{ n: 'Sugar', b: 300, k: 3.0, c: '#ffffff' }, { n: 'Ice', b: 3000, k: 3.3, c: '#aee4ff' }, { n: 'Mint', b: 30000, k: 3.6, c: '#6fdc8c' }];
  var PERKS = [[1, 'Head Start', 'Every run starts with $500'], [3, 'Free Manager', 'Lemonade Stand manager from the start'], [6, 'Night Owl', 'Managers earn 75% while you are away'], [12, 'Power Squeeze', 'Squeeze power x3'], [25, 'Quick Start', 'Start with 10 Stands and a Grove'], [50, 'Lemon Legend', 'All profit x2']];
  var ACH = [
    ['Squeezer', 'Squeeze the lemon 100 times', 100, function () { return S.taps; }],
    ['Lemon Crusher', 'Squeeze 2,000 times', 2000, function () { return S.taps; }],
    ['Open for Business', 'Own 10 Lemonade Stands', 10, function () { return S.b[0]; }],
    ['The Boss', 'Hire your first manager', 1, function () { return mgrCount(); }],
    ['Full Menu', 'Open all 8 businesses', 8, function () { var n = 0; for (var i = 0; i < 8; i++) if (S.b[i] > 0) n++; return n; }],
    ['Millionaire', 'Earn $1M in total', 1e6, function () { return S.total; }],
    ['Billionaire', 'Earn $1B in total', 1e9, function () { return S.total; }],
    ['Trillionaire', 'Earn $1T in total', 1e12, function () { return S.total; }],
    ['Fresh Start', 'Squeeze it all once', 1, function () { return S.resets; }],
    ['Seasoned', 'Squeeze it all 5 times', 5, function () { return S.resets; }],
    ['Globetrotter', 'Reach 3 locations', 3, function () { return S.locMax + 1; }],
    ['World Tour', 'Reach all 6 locations', 6, function () { return S.locMax + 1; }],
    ['Golden Touch', 'Catch 10 golden lemons', 10, function () { return S.gold; }],
    ['VIP Host', 'Serve 15 VIP customers', 15, function () { return S.vips; }],
    ['Daily Habit', 'Reach a 7 day streak', 7, function () { return S.streakMax; }],
    ['Master Chef', 'Recipe levels total 15', 15, function () { return rcSum(); }],
    ['Management', 'Hire 8 managers', 8, function () { return mgrCount(); }],
    ['Combo King', 'Squeeze 25 times in a row', 25, function () { return S.bestCombo; }],
    ['Seed Bank', 'Hold 25 Golden Seeds', 25, function () { return S.seeds; }]
  ];
  var U = [];
  BZ.forEach(function (b, i) { U.push({ n: 'Better ' + b.n, d: b.n + ' profit x3', c: b.c * 40, need: [i, 10], k: 'b', b: i }); });
  U.push({ n: 'Secret Recipe', d: 'All profit x2', c: 25000, k: 'g', m: 2 });
  U.push({ n: 'Golden Sign', d: 'All profit x2', c: 900000, k: 'g', m: 2 });
  U.push({ n: 'Mega Marketing', d: 'All profit x3', c: 4e8, k: 'g', m: 3 });
  U.push({ n: 'Golden Squeezer', d: 'Squeeze power x5', c: 500, k: 't', m: 5 });

  /* ---------- helpers ---------- */
  function state() { S = G.save; }
  function rr(a, b) { return a + Math.random() * (b - a); }
  function ease(t) { return 1 - Math.pow(1 - G.clamp(t, 0, 1), 3); }
  function spring(t) { return t >= 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(15 * t); }
  function cost1(i) { return BZ[i].c * Math.pow(BZ[i].k, S.b[i]); }
  function costN(i, n) { return cost1(i) * (Math.pow(BZ[i].k, n) - 1) / (BZ[i].k - 1); }
  function maxN(i) { var x = S.cash * (BZ[i].k - 1) / cost1(i) + 1; return x < BZ[i].k ? 0 : Math.floor(Math.log(x) / Math.log(BZ[i].k)); }
  function buyCount(i) { var m = S.mode; if (m === 0) return 1; if (m === 1) return 10; return Math.max(1, maxN(i)); }
  function mult(i) { var m = 1; if (S.u[i]) m *= 3; for (var k = 0; k < MILES.length; k++) if (S.b[i] >= MILES[k]) m *= 2; return m; }
  function rcSum() { return (S.rc[0] || 0) + (S.rc[1] || 0) + (S.rc[2] || 0); }
  function perk(n) { return S.seeds >= PERKS[n][0]; }
  function achCount() { var n = 0; for (var k = 0; k < ACH.length; k++) if (S.ach[k]) n++; return n; }
  function wmult() { return weather.k === 1 ? 1.25 : 1; }
  function emult() { return ev && ev.k === 0 ? 1.5 : 1; }
  function fzm() { return fz.t > 0 && fz.k === 1 ? 7 : 1; }
  function tapx() { return (weather.k === 2 ? 2 : 1) * (ev && ev.k === 1 ? 4 : 1) * (fz.t > 0 && fz.k === 2 ? 7 : 1) * (perk(3) ? 3 : 1); }
  function gmult() { var m = (1 + 0.1 * S.seeds) * (1 + 0.02 * achCount()) * (1 + 0.08 * rcSum()) * wmult() * emult() * fzm() * (perk(5) ? 2 : 1); for (var k = 0; k < U.length; k++) if (S.u[k] && U[k].k === 'g') m *= U[k].m; return m; }
  function boost() { return G.boostMult(); }
  function payout(i) { return BZ[i].r * S.b[i] * mult(i) * gmult() * boost(); }
  function income() { var s = 0; for (var i = 0; i < 8; i++) if (S.b[i] > 0) s += payout(i) / BZ[i].t; return s; }
  function tapVal() { var m = 1; for (var k = 0; k < U.length; k++) if (S.u[k] && U[k].k === 't') m *= U[k].m; return (1 + income() * 0.025) * m * (1 + 0.08 * rcSum()) * tapx(); }
  function gain(v) { S.cash += v; S.run += v; S.total += v; }
  function seedGain() { return Math.floor(Math.sqrt(S.run / PREST)); }
  function nextMile(i) { for (var k = 0; k < MILES.length; k++) if (S.b[i] < MILES[k]) return MILES[k]; return 0; }
  function hiBiz() { var h = 0; for (var i = 0; i < 8; i++) if (S.b[i] > 0) h = i + 1; return h; }
  function mgrCount() { var n = 0; for (var i = 0; i < 8; i++) if (S.mg[i]) n++; return n; }

  /* ---------- quests ---------- */
  var QL = [['tap', 5], ['buy', 3], ['have', 1, 1], ['tap', 25], ['mgr', 1], ['have', 0, 10], ['earn', 600], ['have', 2, 1], ['mgr', 2], ['earn', 25000], ['have', 3, 1], ['have', 4, 1], ['mgr', 4]];
  function quest(n) {
    if (n < QL.length) { var q = QL[n]; return { k: q[0], g: q[1], b: q[2] }; }
    var m = n - QL.length, c = m % 3;
    if (c === 0) return { k: 'buy', g: 30 + m * 10 };
    if (c === 1) return { k: 'earn', g: Math.floor(1e6 * Math.pow(3.2, m)) };
    return { k: 'have', g: 20 + m * 5, b: Math.min(7, 3 + Math.floor(m / 3)) };
  }
  function qText(q) {
    return q.k === 'tap' ? 'Squeeze the lemon ' + q.g + ' times!' : q.k === 'buy' ? 'Buy ' + q.g + ' businesses' : q.k === 'mgr' ? 'Hire ' + q.g + ' manager' + (q.g > 1 ? 's' : '') :
      q.k === 'earn' ? 'Earn $' + G.fmt(q.g) : q.k === 'have' ? (q.g === 1 ? 'Open a ' + BZ[q.b || 0].n : 'Own ' + q.g + ' ' + BZ[q.b || 0].n + 's') : '';
  }
  function qProg(q) { return q.k === 'tap' || q.k === 'buy' ? S.qp : q.k === 'mgr' ? mgrCount() : q.k === 'earn' ? S.total - S.qBase : S.b[q.b || 0]; }
  function qDone() { var q = quest(S.q); return qProg(q) >= q.g; }
  function qReward(n) { return Math.round(Math.max(40, income() * 40 / boost()) + 25 * (n + 1)); }
  function claimQuest() {
    if (!qDone()) return; var n = S.q, r = qReward(n);
    gain(r); S.q++; S.qp = 0; S.qBase = S.total; G.sfx('win'); spawnCoins(L.quest.x + 90, L.quest.y + L.quest.h / 2, 10); G.float('+$' + G.fmt(r), L.quest.x + L.quest.w * 0.6, L.quest.y, LE, 20);
    burstAt(L.quest.x + L.quest.w - 40, L.quest.y + L.quest.h / 2, 8, '#fff'); if (S.tut === 3) S.tut = 4;
  }

  /* ---------- fx ---------- */
  function tinted(n, col) {
    var k = n + col; if (tint[k]) return tint[k]; var im = A.part[n]; if (!im) return null;
    var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 96, 96); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 96, 96); tint[k] = c; return c;
  }
  function burstAt(x, y, n, col, big) {
    for (var i = 0; i < n; i++) { var a = rr(0, 6.28), v = rr(70, big ? 330 : 220); P.push({ k: Math.random() < 0.5 ? 'star_04' : 'spark_06', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 380, t: 0, life: rr(0.5, 0.95), size: rr(10, big ? 30 : 22), col: col || '#fff', rot: rr(0, 6), vr: rr(-6, 6) }); }
  }
  function ringAt(x, y, col, r) { P.push({ k: 'ring', x: x, y: y, t: 0, life: 0.45, size: r || 60, col: col || '#fff' }); }
  function confetti(x, y, n) {
    var cs = [CO, LE, SK, '#7ae08a', '#ff9ac8', '#fff'];
    for (var i = 0; i < n; i++) { var a = rr(-3.6, -0.6), v = rr(160, 520); P.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, t: 0, life: rr(1.0, 1.8), size: rr(5, 9), col: cs[i % cs.length], rot: rr(0, 6), vr: rr(-12, 12) }); }
  }
  function spawnCoins(x, y, n) {
    for (var i = 0; i < n; i++) coins.push({ x: x, y: y, sx: x + rr(-26, 26), sy: y + rr(-26, 8), t: -i * 0.045, dur: rr(0.55, 0.8), ph: rr(0, 6) });
    if (coins.length > 90) coins.splice(0, coins.length - 90);
  }
  function updFx(dt) {
    var i;
    for (i = P.length - 1; i >= 0; i--) { var p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; } }
    for (i = coins.length - 1; i >= 0; i--) { var c = coins[i]; c.t += dt; if (c.t >= c.dur) { coins.splice(i, 1); hudBump = 1; var n = performance.now(); if (n - lastCoinSfx > 55) { lastCoinSfx = n; coinSfx(); } } }
    for (i = drops.length - 1; i >= 0; i--) { var d = drops[i]; d.t += dt; if (d.t >= d.dur) { drops.splice(i, 1); P.push({ k: 'ring', x: d.x1, y: d.y1, t: 0, life: 0.3, size: 16, col: '#fff7a0' }); pitchShow = Math.min(1.05, pitchShow + 0.01); } }
    shake = Math.max(0, shake - dt * 2.4); hudBump = Math.max(0, hudBump - dt * 5); squash = Math.max(0, squash - dt * 4.2); capyJ = Math.max(0, capyJ - dt * 1.7); fullFx = Math.max(0, fullFx - dt * 1.3); shk = Math.max(0, shk - dt * 2);
    for (i = 0; i < 8; i++) { if (bz[i] > 0) bz[i] = Math.max(0, bz[i] - dt * 3); }
    for (i = banners.length - 1; i >= 0; i--) { banners[i].t += dt; if (banners[i].t > banners[i].dur) banners.splice(i, 1); }
  }
  function drawFx() {
    var c = G.ctx, i;
    for (i = 0; i < P.length; i++) {
      var p = P[i], u = p.t / p.life;
      if (p.k === 'ring') { c.globalAlpha = 1 - u; c.lineWidth = 6 * (1 - u) + 1; c.strokeStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (0.2 + ease(u) * 0.9), 0, 6.283); c.stroke(); c.globalAlpha = 1; }
      else if (p.k === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); c.restore(); c.globalAlpha = 1; }
      else { var im = tinted(p.k, p.col); if (!im) continue; var s = p.size * (1 - u * 0.5); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - u) * 1.6); c.globalCompositeOperation = 'lighter'; c.drawImage(im, -s, -s, s * 2, s * 2); c.restore(); c.globalAlpha = 1; }
    }
    for (i = 0; i < drops.length; i++) { // juice droplets arcing into the pitcher
      var d = drops[i]; if (d.t < 0) continue; var f = d.t / d.dur, x = d.x0 + (d.x1 - d.x0) * f, y = d.y0 + (d.y1 - d.y0) * f - Math.sin(f * 3.14) * d.h;
      c.save(); c.translate(x, y); c.rotate(Math.atan2((d.y1 - d.y0) - Math.cos(f * 3.14) * d.h * 3.14, d.x1 - d.x0) - 1.57);
      G.ellipse(0, 0, 3.4 * d.s, 5.6 * d.s, '#ffe85a', O, 1.6); G.ellipse(-0.8, -1.4, 1, 1.8, '#fff'); c.restore();
    }
    for (i = 0; i < coins.length; i++) {
      var q = coins[i]; if (q.t < 0) continue; var f2 = q.t / q.dur, e = f2 * f2 * (3 - 2 * f2), k1 = Math.min(1, f2 * 3);
      var bx = q.x + (q.sx - q.x) * ease(k1), by = q.y + (q.sy - q.y) * ease(k1), cx = bx + (L.jarX - bx) * e, cy = by + (L.jarY - by) * e - Math.sin(f2 * 3.14) * 22, s2 = 20 * (1 - f2 * 0.35);
      if (A.icon.coin) { c.save(); c.translate(cx, cy); c.rotate(Math.sin(q.ph + T * 12) * 0.3); c.drawImage(A.icon.coin, -s2 / 2, -s2 / 2, s2, s2); c.restore(); }
    }
  }

  /* ---------- audio ---------- */
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  function coinSfx() { G.tone(1319, 0.06, 'square', 0.035); G.tone(1760, 0.12, 'square', 0.03, 0.045); }
  function squishSfx(n) { G.tone(340, 0.09, 'sine', 0.2, 0, 0.35); G.tone(G.N(PENTA[Math.min(n, 12)] + 7), 0.14, 'triangle', 0.1, 0.03); G.tone(2200, 0.03, 'square', 0.025, 0.02); }
  function fullSfx() { [0, 4, 7, 12, 16].forEach(function (s, i) { G.tone(G.N(s + 12), 0.2, 'triangle', 0.13, i * 0.06); }); G.tone(2600, 0.05, 'square', 0.04, 0.3); }
  function dingSfx(t) { var b = PENTA[Math.min(t, 12)]; G.tone(G.N(b + 12), 0.2, 'triangle', 0.1); G.tone(G.N(b + 19), 0.26, 'sine', 0.08, 0.06); }
  function newSfx() { [0, 2, 4, 7, 9, 12, 16, 19].forEach(function (s, i) { G.tone(G.N(s + 12), 0.24, 'triangle', 0.12, i * 0.075); }); G.tone(G.N(7), 0.9, 'sine', 0.1, 0.5); }
  function mileSfx() { [0, 7, 12, 19].forEach(function (s, i) { G.tone(G.N(s + 12), 0.2, 'triangle', 0.12, i * 0.07); }); }

  /* ---------- layout ---------- */
  function layout() {
    var W = G.W, H = G.H, o = { W: W, H: H }, pad = 8;
    if (G.portrait) {
      o.hud = { x: pad, y: 8, w: W - 2 * pad, h: 46 }; o.quest = { x: pad, y: 58, w: W - 2 * pad, h: 46 };
      var sh = Math.max(240, Math.min(300, H * 0.36)); o.sc = { x: pad, y: 108, w: W - 2 * pad, h: sh };
      var py = 108 + sh + 8; o.panel = { x: pad, y: py, w: W - 2 * pad, h: H - py - pad };
    } else {
      var sw = Math.floor(W * 0.445); o.hud = { x: pad, y: 6, w: W - 2 * pad - 36, h: 46 }; o.sc = { x: pad, y: 56, w: sw, h: H - 56 - pad };
      var px = pad + sw + 8; o.quest = { x: px, y: 56, w: W - px - pad, h: 46 }; o.panel = { x: px, y: 108, w: W - px - pad, h: H - 108 - pad };
    }
    o.jarX = o.hud.x + 28; o.jarY = o.hud.y + 24;
    var s = o.sc, cx = s.x + s.w / 2; o.cx = cx; o.ctop = s.y + s.h * 0.62; o.hw = s.w * 0.4; o.lemonX = cx - o.hw * 0.62; o.pitX = cx + o.hw * 0.62; o.lemonS = Math.min(s.h * 0.2, s.w * 0.2); o.capyS = s.h * 0.4;
    return o;
  }
  function slot(i) { var s = L.sc, d = Math.min(s.w / 7.2, s.h * 0.2); return { x: s.x + s.w * (0.075 + 0.85 * (i - 1) / 6), y: s.y + s.h * 0.335, d: d }; }

  /* ---------- actions ---------- */
  function startCycle(i) {
    if (S.b[i] <= 0 || S.on[i]) return; S.on[i] = 1; S.ph[i] = 0; G.sfx('click'); if (S.tut === 1) S.tut = 2; pulse[i] = 1;
  }
  function paid(i, v) {
    gain(v); bz[i] = 1; var sl = i === 0 ? { x: L.cx, y: L.ctop - L.sc.h * 0.12, d: L.sc.h * 0.22 } : slot(i);
    if (T - (flT[i] || 0) > 0.7) { flT[i] = T; G.float('+$' + G.fmt(v), sl.x, sl.y - sl.d * 0.4, '#fff7c0', 14); } spawnCoins(sl.x, sl.y, Math.min(5, 1 + i)); dingSfxQ(i); if (i === 0) capyJ = 0.6;
  }
  var lastDing = 0, flT = [];
  function dingSfxQ(i) { var n = performance.now(); if (n - lastDing > 90) { lastDing = n; dingSfx(i + 2); } }
  function buy(i) {
    var n = buyCount(i), c = costN(i, n);
    if (S.cash < c) { G.sfx('err'); shk = 0.6; return; }
    var was = S.b[i]; S.cash -= c; S.b[i] += n; S.buys++; if (quest(S.q).k === 'buy') S.qp += 1; G.sfx('buy');
    var r = rowRect(i); if (r) { burstAt(r.bx + r.bw / 2, r.by + r.bh / 2, 10, LE); ringAt(r.bx + r.bw / 2, r.by + r.bh / 2, LE, 60); }
    if (S.tut === 2) S.tut = 3; bz[i] = 1;
    if (was === 0 && i > 0) { banners.push({ k: 'new', t: 0, dur: 3.4, i: i }); newSfx(); confetti(G.W / 2, G.H * 0.5, 50); Platform.happyTime(); }
    for (var k = 0; k < MILES.length; k++) if (was < MILES[k] && S.b[i] >= MILES[k] && !(was === 0 && i > 0 && false)) { banners.push({ k: 'mile', t: 0, dur: 2.2, i: i, n: MILES[k] }); mileSfx(); confetti(G.W / 2, 90, 22); break; }
    if (was === 0 && !S.on[i]) { /* first purchase: start running right away */ if (i === 0 || true) { S.on[i] = 1; S.ph[i] = 0; } }
  }
  function hire(i) {
    var c = BZ[i].m; if (S.mg[i] || S.b[i] < 1) return; if (S.cash < c) { G.sfx('err'); shk = 0.6; return; }
    S.cash -= c; S.mg[i] = 1; if (!S.on[i]) { S.on[i] = 1; S.ph[i] = 0; } G.sfx('win'); var r = rowRect(i); if (r) { burstAt(r.hx + r.hw / 2, r.hy + r.hh / 2, 12, '#fff'); ringAt(r.hx + r.hw / 2, r.hy + r.hh / 2, CO, 70); } G.toast(BZ[i].n + ' manager hired!');
  }
  function buyUp(k) { var u = U[k]; if (S.u[k] || S.cash < u.c) { G.sfx('err'); shk = 0.6; return; } S.cash -= u.c; S.u[k] = 1; G.sfx('win'); G.toast(u.n + '!'); confetti(G.W / 2, G.H * 0.4, 14); }
  function midgame() { var n = Date.now(); if (n - lastMid < 150000) return; lastMid = n; Platform.gameplayStop(); Platform.showMidgame(function () { Platform.gameplayStart(); }); }
  function doPrestige(ms) {
    var g = Math.floor(seedGain() * (ms || 1)), before = S.seeds; S.seeds += g;
    S.cash = perk(0) ? 500 : 0; S.run = 0; S.b = [1, 0, 0, 0, 0, 0, 0, 0]; S.on = [1, 0, 0, 0, 0, 0, 0, 0]; S.ph = [0, 0, 0, 0, 0, 0, 0, 0]; S.mg = []; S.u = []; S.resets++;
    if (perk(1)) S.mg[0] = 1; if (perk(4)) { S.b[0] = 10; S.b[1] = 1; S.on[1] = 1; } disp = S.cash; S.qBase = S.total;
    var np = []; PERKS.forEach(function (p) { if (before < p[0] && S.seeds >= p[0]) np.push('NEW PERK: ' + p[1]); });
    G.sfx('win'); G.vib(60); Platform.happyTime(); confetti(G.W / 2, G.H * 0.4, 70); G.saveNow();
    G.popup({ title: 'Fresh Squeeze!', color: '#e0409a', lines: ['+' + g + ' Golden Seeds', 'Total ' + S.seeds + ' seeds = +' + (S.seeds * 10) + '% profit'].concat(np), buttons: [{ text: "Let's grow again!", fn: midgame }] });
  }
  function squeeze() {
    var v = tapVal() * boost(); gain(v); S.taps++; if (quest(S.q).k === 'tap') S.qp++; if (S.tut === 0) S.tut = 1;
    squash = 1; capyJ = Math.max(capyJ, 0.25); pitchV += 0.1; squeezeFx(v); bounce = 1;
    var n = 4; for (var i = 0; i < n; i++) drops.push({ t: -i * 0.04, dur: rr(0.34, 0.5), x0: L.lemonX + rr(-8, 8), y0: L.ctop - L.lemonS * 0.7, x1: L.pitX + rr(-6, 6), y1: L.ctop - L.sc.h * 0.14, h: rr(30, 60), s: rr(0.9, 1.3) });
    if (pitchV >= 0.999) { pitchV = 0; fullFx = 1; var bonus = v * 8; gain(bonus); fullSfx(); confetti(L.pitX, L.ctop - L.sc.h * 0.2, 18); spawnCoins(L.pitX, L.ctop - L.sc.h * 0.2, 10); G.float('FULL! +$' + G.fmt(bonus), L.pitX, L.ctop - L.sc.h * 0.36, CO, 18); ringAt(L.pitX, L.ctop - L.sc.h * 0.14, LE, 80); capyJ = 1; shake = 0.3; G.vib(25); }
  }
  var combo = 0, comboT = 0;
  function squeezeFx(v) {
    combo = comboT > 0 ? combo + 1 : 1; comboT = 0.8; if (combo > S.bestCombo) S.bestCombo = combo; squishSfx(combo % 10);
    G.float('+$' + G.fmt(v), L.lemonX + rr(-12, 12), L.ctop - L.lemonS * 1.3, '#fff7c0', 16); burstAt(L.lemonX, L.ctop - L.lemonS * 0.6, 5, '#fff8a0'); spawnCoins(L.lemonX, L.ctop - L.lemonS * 0.6, 1);
  }

  /* ---------- systems: locations, weather, events, golden lemons, daily, achievements ---------- */
  function dstr(off) { var d = new Date(Date.now() - (off || 0) * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dailyReady() { return S.day !== dstr(0); }
  function dailyNext() { return S.day === dstr(1) ? S.streak + 1 : 1; }
  function dailyReward(n) { var d = ((n - 1) % 7) + 1, base = income() / boost(); return { d: d, cash: Math.round(Math.max(120 * d, base * 150 * d) * (d === 7 ? 3 : 1)) }; }
  function claimDaily(n, m) {
    var r = dailyReward(n); S.day = dstr(0); S.streak = n; S.streakMax = Math.max(S.streakMax, n); gain(r.cash * m); if (r.d === 7) fz = { t: 30, k: 1 };
    G.sfx('win'); G.vib(30); spawnCoins(G.W / 2, G.H * 0.4, 14); confetti(G.W / 2, G.H * 0.4, 30); G.float('+$' + G.fmt(r.cash * m), G.W / 2, G.H * 0.36, LE, 24);
  }
  function showDaily() {
    var n = dailyNext(), r = dailyReward(n); dailyT = 1e9;
    G.popup({ title: 'Daily Reward', color: '#ff9a1e', lines: ['Day ' + r.d + ' of 7  -  streak ' + n, '+$' + G.fmt(r.cash) + (r.d === 7 ? '  + Frenzy!' : ''), 'Come back tomorrow for more!'], buttons: [{ text: 'Claim', fn: function () { claimDaily(n, 1); } }, { text: 'AD: Claim x2', color: '#e0409a', fn: function () { G.watchAd(function () { claimDaily(n, 2); }, function () { claimDaily(n, 1); }); } }] });
  }
  function settings() {
    G.popup({ title: 'Settings', color: '#5ec8f2', lines: [], buttons: [
      { text: 'Sound: ' + (S.mute ? 'OFF' : 'ON'), color: S.mute ? '#8a96a4' : '#3fbf5f', fn: function () { G.setMute(!S.mute); settings(); } },
      { text: 'Music: ' + (S.nomusic ? 'OFF' : 'ON'), color: S.nomusic ? '#8a96a4' : '#3fbf5f', fn: function () { S.nomusic = !S.nomusic; settings(); } },
      { text: 'Vibration: ' + (S.vib === false ? 'OFF' : 'ON'), color: S.vib === false ? '#8a96a4' : '#3fbf5f', fn: function () { S.vib = S.vib === false; settings(); } },
      { text: 'About', color: '#ffb02e', fn: function () { G.popup({ title: 'Lemon Stand Tycoon', color: '#ffb02e', lines: ['Squeeze the lemon, buy stands, hire managers!', 'Art: Kenney.nl (CC0) particles', 'Illustrations & code: original'], buttons: [{ text: 'OK', fn: settings }] }); } },
      { text: 'Close', color: '#8a96a4' }] });
  }
  function tapCust(cu, x, y) {
    if (cu.tip) return; cu.tip = true;
    if (cu.vip) { var v = Math.max(tapVal() * 40, income() * 25); gain(v); S.vips++; burstAt(x, y - 20, 20, LE, true); spawnCoins(x, y - 30, 12); G.float('VIP! +$' + G.fmt(v), x, y - 60, LE, 20); ringAt(x, y - 30, LE, 70); G.sfx('win'); G.vib(20); }
    else { var t = tapVal() * 1.5; gain(t); spawnCoins(x, y - 30, 2); G.float('+$' + G.fmt(t), x, y - 56, '#fff7c0', 13); G.sfx('click'); }
    capyJ = Math.max(capyJ, 0.5);
  }
  function tapGold(g, x, y) {
    var i = golds.indexOf(g); if (i >= 0) golds.splice(i, 1); S.gold++; burstAt(x, y, 22, LE, true); ringAt(x, y, '#fff', 80); G.vib(25);
    if (g.small) { var v = Math.max(tapVal() * 15, income() * 5); gain(v); spawnCoins(x, y, 6); G.float('+$' + G.fmt(v), x, y - 30, LE, 18); G.sfx('coin'); return; }
    var r = Math.floor(rr(0, 3)); G.sfx('win'); confetti(x, y, 24);
    if (r === 0) { var c = Math.max(income() * 120, 100); gain(c); spawnCoins(x, y, 12); G.float('+$' + G.fmt(c), x, y - 30, LE, 22); G.toast('Golden lemon: cash!'); }
    else if (r === 1) { fz = { t: 30, k: 1 }; G.toast('Profit frenzy! x7 for 30s'); } else { fz = { t: 15, k: 2 }; G.toast('Squeeze frenzy! x7 for 15s'); }
  }
  function sys(dt) {
    var i, m = 0; for (i = 0; i < LOCS.length; i++) if (hiBiz() > LOCS[i].b) m = i;
    if (m > S.locMax) { S.locMax = m; S.loc = m; locFade = 1; banners.push({ k: 'loc', t: 0, dur: 3.6, i: m }); confetti(G.W / 2, G.H * 0.3, 40); G.sfx('win'); G.vib(30); midgameSoon = 4; }
    if (midgameSoon > 0) { midgameSoon -= dt; if (midgameSoon <= 0 && !G.popups.length) midgame(); }
    locFade = Math.max(0, locFade - dt * 1.6);
    weather.t -= dt; if (weather.t <= 0) { weather.k = weather.k === 0 ? (Math.random() < 0.5 ? 1 : 2) : 0; weather.t = weather.k === 0 ? rr(60, 100) : rr(40, 70); if (weather.k === 1) G.toast('Heatwave! Profit +25%'); else if (weather.k === 2) G.toast('Rain! Squeeze power x2'); }
    if (ev) {
      ev.t -= dt; if (ev.k === 2 && ev.t > 4) { ev.sp -= dt; if (ev.sp <= 0) { ev.sp = 0.5; golds.push({ x: rr(0.08, 0.92), y: -0.06, vy: rr(0.28, 0.42), t: 0, life: 6, s: 0.6, small: true }); } }
      if (ev.t <= 0) { ev = null; evGap = rr(150, 210); }
    } else { evGap -= dt; if (evGap <= 0 && S.total > 3000 && !banners.length) { ev = { k: Math.floor(rr(0, 3)), t: 60, dur: 60, sp: 0 }; banners.push({ k: 'ev', t: 0, dur: 3.2, e: ev.k }); G.sfx('win'); } }
    if (fz.t > 0) fz.t -= dt;
    goldT -= dt; if (goldT <= 0 && S.total > 500) { goldT = rr(70, 110); golds.push({ x: -0.08, y: rr(0.14, 0.36), t: 0, life: 14, s: 1, big: true }); }
    for (i = golds.length - 1; i >= 0; i--) { var g = golds[i]; g.t += dt; if (g.big) g.x += 0.09 * dt; else g.y += g.vy * dt; if (g.t > g.life || g.x > 1.08 || g.y > 1.02) golds.splice(i, 1); }
    achT0 -= dt; if (achT0 <= 0) { achT0 = 0.5; for (i = 0; i < ACH.length; i++) if (!S.ach[i] && ACH[i][3]() >= ACH[i][2]) { S.ach[i] = 1; achQ.push(i); } }
    if (achQ.length) { if (achT === 0) { G.sfx('win'); G.vib(20); } achT += dt; if (achT > 3.4) { achQ.shift(); achT = 0; } }
    if (dailyT < 1e8 && (S.total >= 2000 || S.resets > 0) && !banners.length && !G.popups.length) { dailyT -= dt; if (dailyT <= 0) { if (dailyReady()) showDaily(); else dailyT = 1e9; } }
    bounce = Math.max(0, bounce - dt * 6);
  }
  var achT0 = 2, midgameSoon = 0;

  /* ---------- update ---------- */
  var spawnT = 0;
  function update(dt) {
    state(); T += dt; L = layout(); disp += (S.cash - disp) * Math.min(1, dt * 9); if (Math.abs(S.cash - disp) < 0.5) disp = S.cash;
    updFx(dt); comboT = Math.max(0, comboT - dt); if (comboT === 0) combo = 0; pulse.forEach(function (v, i) { pulse[i] = Math.max(0, v - dt * 4); });
    if (!A.done() || intro) return;
    var i; sys(dt); S.ps += dt;
    for (i = 0; i < 8; i++) {
      if (S.b[i] > 0 && S.on[i]) {
        S.ph[i] += dt; var t = BZ[i].t, guard = 0;
        while (S.ph[i] >= t && guard++ < 50) { paid(i, payout(i)); if (S.mg[i]) S.ph[i] -= t; else { S.ph[i] = 0; S.on[i] = 0; break; } }
        if (S.mg[i] && guard >= 50) S.ph[i] = 0;
      }
    }
    pitchShow += (pitchV - pitchShow) * Math.min(1, dt * 7); if (pitchV > 0) pitchV = Math.max(0, pitchV - dt * 0.012);
    spawnT -= dt; var lane = Math.min(0.6 + Math.log10(income() + 10) * 0.4, 2.4);
    if (spawnT <= 0 && cust.length < 7) { spawnT = 1.6 / lane; var vp = S.total > 200 && Math.random() < (weather.k === 2 ? 0.09 : 0.05); cust.push({ x: -0.05, v: rr(0.07, 0.1) * (vp ? 0.8 : 1), k: Math.floor(rr(0, 4)), ph: rr(0, 6), did: false, w: rr(0.8, 1.05), vip: vp }); }
    for (i = cust.length - 1; i >= 0; i--) {
      var cu = cust[i]; cu.x += cu.v * dt;
      if (!cu.did && cu.x > 0.5) { cu.did = true; var cx = L.sc.x + L.sc.w * cu.x, cy = L.sc.y + L.sc.h * 0.9; P.push({ k: 'ring', x: cx, y: cy - 24, t: 0, life: 0.35, size: 20, col: LE }); coins.push({ x: cx, y: cy - 30, sx: cx, sy: cy - 50, t: 0, dur: 0.7, ph: 0 }); capyJ = Math.max(capyJ, 0.4); }
      if (cu.x > 1.08) cust.splice(i, 1);
    }
    if (clouds.length < 4) clouds.push({ x: rr(0, 1), y: rr(0.04, 0.2), s: rr(0.7, 1.1), v: rr(0.004, 0.009) });
    clouds.forEach(function (c) { c.x += c.v * dt; if (c.x > 1.2) c.x = -0.2; });
    tipT += dt;
  }

  /* ---------- input ---------- */
  G.onDown = function (x, y) {
    var b = banners[0];
    if (intro) { intro = false; G.sfx('pop'); return; }
    if (b && b.k === 'new' && b.t > 0.7) { b.t = b.dur; return; }
  };

  /* ---------- draw helpers ---------- */
  function txt(s, x, y, size, col, al, o) { o = o || {}; G.text(s, x, y, { size: size, color: col || '#fff', align: al || 'left', stroke: o.stroke || O, sw: o.sw || Math.max(3, size / 4), maxW: o.maxW }); }
  function plate(x, y, w, h, r, fill, stroke) { G.fillRR(x, y + 4, w, h, r, 'rgba(8,52,66,0.28)'); G.fillRR(x, y, w, h, r, fill, stroke || O, 3); }
  function glossBtn(x, y, w, h, col, st) {
    var down = st.down ? 3 : 0, c = st.dis ? '#9bb0b8' : col, dark = G.shade(c, -0.3), light = G.shade(c, 0.35), sx = st.shk ? Math.sin(T * 60) * 4 * st.shk : 0; x += sx;
    G.fillRR(x, y + 5, w, h, 13, O); G.fillRR(x, y + 2 + down, w, h, 13, dark, O, 3); G.fillRR(x, y + down, w, h - 2, 13, G.lg(x, y, x, y + h, [light, c]), O, 3); G.fillRR(x + 5, y + down + 4, w - 10, h * 0.34, 8, 'rgba(255,255,255,0.3)');
    return { x: x, y: y + down };
  }
  function btn(r, col, fn, o) {
    o = o || {}; var down = !o.dis && G.isPressed(r.x, r.y, r.w, r.h), glow = !o.dis && o.pulse ? 0.5 + 0.5 * Math.sin(T * 6) : 0;
    if (glow) G.fillRR(r.x - 3 - glow * 2, r.y - 3 - glow * 2, r.w + 6 + glow * 4, r.h + 6 + glow * 4, 16, 'rgba(255,255,160,' + (0.25 + glow * 0.3) + ')');
    var p = glossBtn(r.x, r.y, r.w, r.h, col, { down: down, dis: o.dis, shk: o.shk });
    G.hit(r.x, r.y, r.w, r.h, o.dis ? function () { G.sfx('err'); shk = 0.6; } : fn); return { x: p.x, y: p.y, w: r.w, h: r.h };
  }
  function icon(n, cx, cy, s) { if (A.icon[n]) G.ctx.drawImage(A.icon[n], cx - s / 2, cy - s / 2, s, s); }
  function bizImg(i, cx, bottom, size, o) {
    var c = G.ctx, im = A.biz[i]; if (!im) return; o = o || {};
    c.save(); c.translate(cx, bottom); if (o.shadow !== false) G.ellipse(0, -size * 0.02, size * 0.4, size * 0.06, 'rgba(8,52,66,0.25)');
    c.scale(o.sx || 1, o.sy || 1); c.globalAlpha = o.alpha === undefined ? 1 : o.alpha; c.drawImage(im, -size / 2, -size * 0.95, size, size); c.restore();
  }

  /* ---------- logo ---------- */
  function logo(cx, cy, size) {
    var c = G.ctx, F = '900 ' + size + 'px "Arial Black","Trebuchet MS",Impact,sans-serif';
    c.font = F; var wL = c.measureText('LEM').width, wN = c.measureText('N').width, ws = size * 0.92, tot = wL + ws + wN + 4, x0 = cx - tot / 2;
    function word(s, x, y, col1, col2) {
      c.font = F; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.28; c.strokeStyle = O; c.strokeText(s, x, y + size * 0.08); c.strokeText(s, x, y);
      var g = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, col1); g.addColorStop(1, col2); c.fillStyle = g; c.fillText(s, x, y);
      c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.rect(x - 4, y - size * 0.46, c.measureText(s).width + 8, size * 0.16); c.clip(); c.fillText(s, x, y); c.restore();
    }
    word('LEM', x0, cy, '#fff6a0', LE); word('N', x0 + wL + ws + 4, cy, '#fff6a0', LE);
    if (A.icon.wheel) { c.save(); c.translate(x0 + wL + ws / 2 + 2, cy + size * 0.02); c.rotate(Math.sin(T * 1.5) * 0.12); c.drawImage(A.icon.wheel, -ws * 0.56, -ws * 0.56, ws * 1.12, ws * 1.12); c.restore(); }
    var ry = cy + size * 0.78, rw = size * 4.1, rh = size * 0.62; G.fillRR(cx - rw / 2, ry - rh / 2 + 3, rw, rh, rh / 2, 'rgba(8,52,66,0.35)'); G.fillRR(cx - rw / 2, ry - rh / 2, rw, rh, rh / 2, G.lg(0, ry - rh / 2, 0, ry + rh / 2, ['#ff8f7a', CO]), O, size * 0.09);
    G.text('STAND TYCOON', cx, ry + 1, { size: size * 0.4, align: 'center', color: '#fff', stroke: O, sw: size * 0.1 });
  }
  function finger(x, y, rot, press) {
    var c = G.ctx; c.save(); c.translate(x, y); c.rotate(rot || 0); var s = press ? 0.9 : 1; c.scale(s, s);
    G.fillRR(-18, 18, 36, 30, 12, '#fff', O, 3.5); G.fillRR(-6, -2, 15, 30, 7, '#fff', O, 3.5); c.restore();
  }

  /* ---------- scene ---------- */
  function cloud(x, y, r) {
    var c = G.ctx; c.save(); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(11,74,92,0.55)'; c.lineWidth = 2.5; c.beginPath();
    c.arc(x, y, r, Math.PI * 0.5, Math.PI * 1.5); c.arc(x + r * 1.1, y - r * 0.5, r * 1.2, Math.PI, Math.PI * 1.9); c.arc(x + r * 2.4, y, r, Math.PI * 1.4, Math.PI * 0.5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function drawPitcher(x, bottom, h, fill, full) {
    var c = G.ctx, w = h * 0.62; c.save(); c.translate(x, bottom);
    G.ellipse(0, 0, w * 0.6, h * 0.05, 'rgba(8,52,66,0.25)');
    c.beginPath(); c.moveTo(-w * 0.5, -h); c.lineTo(w * 0.5, -h); c.lineTo(w * 0.42, -h * 0.04); c.quadraticCurveTo(0, h * 0.02, -w * 0.42, -h * 0.04); c.closePath();
    c.fillStyle = 'rgba(232,251,255,0.9)'; c.fill();
    c.save(); c.clip(); var fy = -h * 0.04 - (h * 0.92) * G.clamp(fill, 0, 1.05); c.fillStyle = G.lg(0, fy, 0, 0, ['#fff08a', '#ffc81c']); c.fillRect(-w, fy, w * 2, h);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); for (var k = 0; k <= 10; k++) { var xx = -w * 0.5 + k * w / 10, yy = fy + Math.sin(T * 6 + k * 0.9) * 2.2; if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.lineTo(w * 0.5, fy + 6); c.lineTo(-w * 0.5, fy + 6); c.fill();
    if (fill > 0.12 && A.icon.wheel) { c.globalAlpha = 0.9; c.drawImage(A.icon.wheel, -w * 0.18, fy - w * 0.12 + Math.sin(T * 3) * 1.5, w * 0.36, w * 0.36); c.globalAlpha = 1; }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-w * 0.36, -h * 0.9, w * 0.07, h * 0.7);
    c.lineWidth = 4; c.strokeStyle = O; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-w * 0.5, -h); c.lineTo(w * 0.5, -h); c.lineTo(w * 0.42, -h * 0.04); c.quadraticCurveTo(0, h * 0.02, -w * 0.42, -h * 0.04); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(w * 0.48, -h * 0.82); c.quadraticCurveTo(w * 0.92, -h * 0.8, w * 0.84, -h * 0.5); c.quadraticCurveTo(w * 0.78, -h * 0.28, w * 0.44, -h * 0.26); c.lineWidth = 5; c.stroke();
    c.beginPath(); c.moveTo(-w * 0.5, -h); c.lineTo(-w * 0.62, -h * 1.04); c.stroke();
    if (full > 0) { c.globalAlpha = full; G.star(0, -h * 1.2, h * 0.2 * (1 + (1 - full)), 5, '#fff', LE, 3); c.globalAlpha = 1; }
    c.restore();
  }
  function palm(x, y, h, lean) {
    var c = G.ctx; c.save(); c.translate(x, y); c.lineCap = 'round'; c.strokeStyle = O; c.lineWidth = h * 0.17; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * h * 0.25, -h * 0.5, lean * h * 0.45, -h); c.stroke();
    c.strokeStyle = '#b9803a'; c.lineWidth = h * 0.09; c.stroke(); c.translate(lean * h * 0.45, -h);
    for (var i = 0; i < 6; i++) { var a = -3.0 + i * 0.5 + Math.sin(T * 1.6 + i) * 0.05; c.save(); c.rotate(a); G.ellipse(h * 0.3, 0, h * 0.32, h * 0.085, '#43b95c', O, 2); c.restore(); }
    G.circle(0, 0, h * 0.06, '#7a4a1a', O, 1.5); c.restore();
  }
  function pine(x, y, h) { var w = h * 0.5; G.fillRR(x - w * 0.09, y - h * 0.2, w * 0.18, h * 0.2, 2, '#8a5a2c', O, 2); for (var i = 0; i < 3; i++) { var yy = y - h * 0.12 - i * h * 0.26, ww = w * (1 - i * 0.22); G.poly([x - ww / 2, yy, x + ww / 2, yy, x, yy - h * 0.42], i % 2 ? '#2f9a62' : '#37ad6e', O, 2.5); } }
  function drawBackdrop(s) {
    var c = G.ctx, L0 = Math.min(S.loc || 0, 5), th = TH[L0], x0 = s.x, w = s.w, h = s.h, y0 = s.y, hz = y0 + h * 0.34, i, sr = Math.min(w, h) * 0.11, sx = x0 + w * 0.84, sy = y0 + h * 0.15;
    c.fillStyle = G.lg(0, y0, 0, y0 + h * 0.5, th.sky); c.fillRect(x0, y0, w, h);
    if (L0 >= 4) { c.fillStyle = '#fff'; for (i = 0; i < 30; i++) { c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(T * 1.7 + i * 1.9)); c.fillRect(x0 + ((i * 73) % 100) / 100 * w, y0 + ((i * 41) % 52) / 100 * h * 0.62, 2, 2); } c.globalAlpha = 1; }
    if (L0 < 4) {
      c.fillStyle = 'rgba(255,240,150,0.35)'; c.beginPath(); c.arc(sx, sy, sr * 1.55, 0, 6.283); c.fill();
      if (A.icon.wheel) { c.save(); c.translate(sx, sy); c.rotate(T * 0.12); c.drawImage(A.icon.wheel, -sr, -sr, sr * 2, sr * 2); c.restore(); }
      clouds.forEach(function (cl) { cloud(x0 + cl.x * w, y0 + h * (0.07 + cl.y * 0.6), 9 * cl.s * (w / 360 + 0.4)); });
    } else if (L0 === 4) { G.circle(sx, sy, sr * 0.8, '#fff6c8', '#c9b8ff', 3); G.circle(sx + sr * 0.3, sy - sr * 0.1, sr * 0.7, th.sky[1]); }
    else { G.circle(x0 + w * 0.2, y0 + h * 0.17, sr * 1.1, '#3f8fe0', '#bfe0ff', 3); G.ellipse(x0 + w * 0.2 - sr * 0.3, y0 + h * 0.17 - sr * 0.2, sr * 0.45, sr * 0.32, '#4fc46a'); G.ellipse(x0 + w * 0.2 + sr * 0.4, y0 + h * 0.17 + sr * 0.4, sr * 0.3, sr * 0.2, '#4fc46a'); G.circle(sx, sy - sr * 0.3, sr * 0.28, '#e8e8f4', '#9a9ab8', 2); }
    if (L0 === 0) { c.fillStyle = '#b6ec9a'; c.beginPath(); c.ellipse(x0 + w * 0.15, y0 + h * 0.4, w * 0.6, h * 0.1, 0, 0, 6.283); c.fill(); c.fillStyle = '#9ee28a'; c.beginPath(); c.ellipse(x0 + w * 0.9, y0 + h * 0.41, w * 0.6, h * 0.09, 0, 0, 6.283); c.fill(); }
    else if (L0 === 1) {
      var sy2 = y0 + h * 0.27; c.fillStyle = G.lg(0, sy2, 0, hz + h * 0.02, ['#45c4ee', '#1f9bd0']); c.fillRect(x0, sy2, w, hz + h * 0.02 - sy2); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; c.beginPath();
      for (i = 0; i <= 24; i++) { var wx = x0 + i * w / 24, wy = sy2 + h * 0.035 + Math.sin(T * 2 + i * 0.9) * 2.2; if (i) c.lineTo(wx, wy); else c.moveTo(wx, wy); } c.stroke();
      var bx = x0 + ((T * 6) % (w + 80)) - 40, by = sy2 + h * 0.02 + Math.sin(T * 2) * 1.5; G.poly([bx - 10, by, bx + 10, by, bx + 14, by - 3, bx - 14, by - 3], '#fff', O, 2); G.poly([bx, by - 4, bx, by - 22, bx + 12, by - 4], CO, O, 2);
    }
    else if (L0 === 2) { for (i = 0; i < 9; i++) { var bw = w / 9, bh = h * (0.14 + ((i * 37) % 5) * 0.035), bxx = x0 + i * bw; G.fillRR(bxx + 1, hz - bh, bw - 2, bh + 2, 3, i % 2 ? '#8ea4ba' : '#a5b8cb', O, 2); c.fillStyle = 'rgba(235,246,255,0.85)'; for (var r = 0; r < Math.floor(bh / 14); r++) for (var cc = 0; cc < 3; cc++) if ((i * 7 + r * 3 + cc * 5) % 4) c.fillRect(bxx + 6 + cc * (bw - 12) / 3, hz - bh + 7 + r * 14, 5, 7); } }
    else if (L0 === 3) { [[0.2, 0.42, '#9db6d2'], [0.55, 0.52, '#8ca7c6'], [0.85, 0.38, '#a9c0da']].forEach(function (m) { var mw = w * m[1], mh = h * m[1] * 0.62, mx = x0 + w * m[0]; G.poly([mx - mw / 2, hz, mx, hz - mh, mx + mw / 2, hz], m[2], O, 2.5); G.poly([mx - mw * 0.16, hz - mh * 0.68, mx, hz - mh, mx + mw * 0.16, hz - mh * 0.68, mx + mw * 0.06, hz - mh * 0.6, mx - mw * 0.02, hz - mh * 0.7, mx - mw * 0.08, hz - mh * 0.6], '#fff', O, 2); }); }
    else if (L0 === 4) { for (i = 0; i < 9; i++) { var bw2 = w / 9, bh2 = h * (0.12 + ((i * 53) % 5) * 0.04), bx2 = x0 + i * bw2; G.fillRR(bx2 + 1, hz - bh2, bw2 - 2, bh2 + 2, 3, '#2a1a5e', '#0f0a30', 2); for (var r2 = 0; r2 < Math.floor(bh2 / 12); r2++) for (var c2 = 0; c2 < 3; c2++) { var lit = (i * 7 + r2 * 3 + c2 * 5) % 3; if (lit) { c.fillStyle = lit === 1 ? '#ffe27a' : '#5ee8ff'; c.fillRect(bx2 + 6 + c2 * (bw2 - 12) / 3, hz - bh2 + 6 + r2 * 12, 4, 6); } } }
      var np = 0.55 + 0.45 * Math.sin(T * 3); G.fillRR(x0 + w * 0.3, hz - h * 0.2, w * 0.14, h * 0.045, 6, 'rgba(255,62,165,' + (0.25 + np * 0.2) + ')'); G.fillRR(x0 + w * 0.31, hz - h * 0.2 + 3, w * 0.12, h * 0.035, 5, '#ff3ea5'); G.fillRR(x0 + w * 0.62, hz - h * 0.14, w * 0.14, h * 0.04, 6, '#35e0ff'); }
    else { G.poly([x0 + w * 0.0, hz, x0 + w * 0.12, hz - h * 0.07, x0 + w * 0.3, hz], '#6d6d8a', O, 2); G.poly([x0 + w * 0.55, hz, x0 + w * 0.72, hz - h * 0.1, x0 + w * 0.95, hz], '#7a7a98', O, 2); G.fillRR(x0 + w * 0.46, hz - h * 0.13, 3, h * 0.13, 1, '#ddd', O, 1.5); G.poly([x0 + w * 0.46 + 3, hz - h * 0.13, x0 + w * 0.46 + 3 + 16, hz - h * 0.115, x0 + w * 0.46 + 3, hz - h * 0.1], CO, O, 1.5); }
    c.fillStyle = G.lg(0, y0 + h * 0.34, 0, y0 + h * 0.62, th.g); c.fillRect(x0, y0 + h * 0.34, w, h * 0.32);
    c.fillStyle = th.gr; c.fillRect(x0, y0 + h * 0.64, w, h * 0.36); c.fillStyle = th.gr2; c.fillRect(x0, y0 + h * 0.64, w, 4);
    if (L0 === 0) { c.fillStyle = 'rgba(255,255,255,0.35)'; for (i = 0; i < 6; i++) c.fillRect(x0 + ((i * 97 + 20) % w), y0 + h * 0.97, 26, 4); [[0.06, 0.8, CO], [0.31, 0.9, '#fff'], [0.58, 0.84, CO], [0.92, 0.88, '#fff'], [0.77, 0.93, LE]].forEach(function (f) { G.circle(x0 + w * f[0], y0 + h * f[1], 3.2, f[2], O, 1.4); }); }
    else if (L0 === 1) { palm(x0 + w * 0.03, y0 + h * 0.62, h * 0.3, 0.5); palm(x0 + w * 0.97, y0 + h * 0.62, h * 0.27, -0.5); G.ellipse(x0 + w * 0.5, y0 + h * 0.86, w * 0.3, h * 0.02, 'rgba(255,255,255,0.35)'); }
    else if (L0 === 2) { c.fillStyle = '#7d8996'; c.fillRect(x0, y0 + h * 0.8, w, h * 0.1); c.fillStyle = '#fff'; for (i = 0; i < 9; i++) c.fillRect(x0 + ((i * 60 + 10) % w), y0 + h * 0.845, 30, 4); }
    else if (L0 === 3) { pine(x0 + w * 0.04, y0 + h * 0.64, h * 0.28); pine(x0 + w * 0.97, y0 + h * 0.64, h * 0.24); c.fillStyle = '#fff'; for (i = 0; i < 26; i++) { c.globalAlpha = 0.85; c.beginPath(); c.arc(x0 + (i * 53 + Math.sin(T + i) * 10 + T * 8) % w, y0 + (i * 37 + T * 36) % h, 2, 0, 6.283); c.fill(); } c.globalAlpha = 1; }
    else if (L0 === 4) { for (i = 0; i < 3; i++) { var lx = x0 + w * (0.22 + i * 0.28); c.fillStyle = 'rgba(94,232,255,0.16)'; c.beginPath(); c.ellipse(lx, y0 + h * 0.9, w * 0.1, h * 0.03, 0, 0, 6.283); c.fill(); G.fillRR(lx - 2, y0 + h * 0.64, 4, h * 0.26, 2, '#14103a'); G.circle(lx, y0 + h * 0.64, 5, '#ffe27a', O, 2); } }
    else { [[0.2, 0.8, 0.07], [0.6, 0.9, 0.09], [0.85, 0.77, 0.05], [0.4, 0.74, 0.04]].forEach(function (cr) { G.ellipse(x0 + w * cr[0], y0 + h * cr[1], w * cr[2], h * cr[2] * 0.4, '#9d9db6', '#8484a0', 2); }); }
  }
  function drawScene() {
    var c = G.ctx, s = L.sc; c.save(); if (bounce > 0) { var bs0 = 1 + Math.sin(bounce * 3.14) * 0.006; c.translate(s.x + s.w / 2, s.y + s.h / 2); c.scale(bs0, bs0); c.translate(-s.x - s.w / 2, -s.y - s.h / 2); } G.rrPath(s.x, s.y, s.w, s.h, 18); c.clip();
    var k; drawBackdrop(s);
    // skyline slots
    for (var i = 1; i < 8; i++) {
      var sl = slot(i), n = S.b[i], d = sl.d;
      if (n > 0) {
        var b = bz[i] || 0, sq = 1 + Math.sin(b * 3.14) * 0.14; bizImg(i, sl.x, sl.y + d * 0.2, d * 1.15, { sx: 1 / sq * (1 + b * 0.06), sy: sq });
        var lbl = String(n), bw = Math.max(18, G.measure(lbl, 10.5) + 10); G.fillRR(sl.x - bw / 2, sl.y + d * 0.27, bw, 15, 7.5, O); G.text(lbl, sl.x, sl.y + d * 0.27 + 8, { size: 10.5, align: 'center', stroke: null });
        if (S.mg[i]) { icon('hat', sl.x + d * 0.38, sl.y - d * 0.78, d * 0.3); }
      } else if (A.sil(i)) { c.globalAlpha = 0.18; c.drawImage(A.sil(i), sl.x - d * 0.5, sl.y - d * 0.75, d, d); c.globalAlpha = 1; if (i === hiBiz() + 1) G.text('?', sl.x, sl.y - d * 0.25, { size: d * 0.5, align: 'center', color: '#fff', stroke: O, sw: 3 }); }
    }
    // Capy behind the counter
    var capy = A.capy, cs = L.capyS, hop = Math.abs(Math.sin(capyJ * 3.14)) * capyJ * 14, bob = Math.sin(T * 2.4) * 1.2;
    if (capy) { c.save(); c.translate(L.cx, L.ctop + cs * 0.22 - hop + bob); var csq = 1 + Math.sin(capyJ * 6) * 0.03 * capyJ; c.scale(1 / csq, csq); c.drawImage(capy, -cs / 2, -cs, cs, cs); c.restore(); }
    // counter
    var hw = L.hw, cx = L.cx, ct = L.ctop, ch = s.h * 0.2; G.fillRR(cx - hw, ct + 4, hw * 2, ch, 10, 'rgba(8,52,66,0.25)');
    G.fillRR(cx - hw, ct, hw * 2, ch, 10, G.lg(0, ct, 0, ct + ch, ['#f0b86a', '#c88436']), O, 4); c.save(); c.strokeStyle = 'rgba(120,70,20,0.4)'; c.lineWidth = 2; [0.35, 0.68].forEach(function (f) { c.beginPath(); c.moveTo(cx - hw + 8, ct + ch * f); c.lineTo(cx + hw - 8, ct + ch * f); c.stroke(); }); c.restore();
    if (A.icon.wheel) { var wd = ch * 0.56; c.drawImage(A.icon.wheel, cx - wd / 2, ct + ch * 0.66 - wd / 2, wd, wd); }
    var nst = 8, sw2 = hw * 2 / nst, vh = s.h * 0.055; // awning valance on counter front-top
    for (k = 0; k < nst; k++) { var vx = cx - hw + k * sw2; c.beginPath(); c.moveTo(vx, ct - 2); c.lineTo(vx + sw2, ct - 2); c.lineTo(vx + sw2, ct + vh); c.arc(vx + sw2 / 2, ct + vh, sw2 / 2, 0, Math.PI); c.closePath(); c.fillStyle = k % 2 ? CR : CO; c.fill(); c.lineWidth = 3; c.strokeStyle = O; c.stroke(); }
    // lemon + pitcher on counter
    var ls = L.lemonS * 1.25, sq2 = squash, sxx = 1 + Math.sin(sq2 * 3.14) * 0.26, syy = 1 - Math.sin(sq2 * 3.14) * 0.3;
    if (A.lemon) { c.save(); c.translate(L.lemonX, ct + 4); G.ellipse(0, -2, ls * 0.5, ls * 0.07, 'rgba(8,52,66,0.25)'); c.scale(sxx, syy); c.rotate(-0.32 + Math.sin(T * 2) * 0.02); c.drawImage(A.lemon, -ls / 2, -ls * 0.92, ls, ls); c.restore(); }
    drawPitcher(L.pitX, ct + 6, s.h * 0.2, pitchShow, fullFx);
    G.hit(L.lemonX - ls * 0.8, ct - ls * 1.2, ls * 1.6, ls * 1.6, function () { if (!intro) squeeze(); });
    if (S.tut > 0 || S.taps > 3) { } else G.text('TAP!', L.lemonX, ct - ls * 1.35 + Math.sin(T * 6) * 3, { size: 18, align: 'center', color: '#fff', stroke: CO, sw: 5 });
    if (combo >= 3) G.text('x' + combo, L.lemonX + ls * 0.55, ct - ls * 0.95, { size: 14 + Math.min(10, combo * 0.4), align: 'center', color: '#fff', stroke: CO, sw: 4 });
    // customers walk the street in front
    cust.forEach(function (cu) {
      var im = A.crit[cu.k]; if (!im) return; var x = s.x + s.w * cu.x, y = s.y + s.h * 0.97, sz = s.h * 0.13 * cu.w * (cu.vip ? 1.2 : 1), hp = Math.abs(Math.sin(T * 7 + cu.ph)) * 4;
      if (cu.vip && !cu.tip) { c.fillStyle = 'rgba(255,230,90,' + (0.3 + 0.2 * Math.sin(T * 6)) + ')'; c.beginPath(); c.arc(x, y - sz * 0.5 - hp, sz * 0.7, 0, 6.283); c.fill(); }
      c.save(); c.translate(x, y - hp); c.drawImage(im, -sz / 2, -sz * 0.95, sz, sz); c.restore();
      if (cu.vip && !cu.tip) { G.star(x, y - sz * 1.12 - hp, sz * 0.2, 5, LE, O, 2, T * 2); G.text('TAP!', x, y - sz * 1.45 - hp, { size: 10, align: 'center', color: '#fff', stroke: CO, sw: 3 }); }
      if (!cu.tip && cu.x > 0.02 && cu.x < 0.98) (function (cu, x, y) { G.hit(x - sz * 0.6, y - sz * 1.2, sz * 1.2, sz * 1.3, function () { tapCust(cu, x, y); }); })(cu, x, y);
      if (cu.did && cu.x < 0.72) { icon('coin', x + sz * 0.38, y - sz * 0.95 - hp, 11); }
    });
    if (weather.k === 1) { c.fillStyle = 'rgba(255,150,40,' + (0.1 + 0.04 * Math.sin(T * 2)) + ')'; c.fillRect(s.x, s.y, s.w, s.h); }
    else if (weather.k === 2) { c.fillStyle = 'rgba(40,70,110,0.16)'; c.fillRect(s.x, s.y, s.w, s.h); c.strokeStyle = 'rgba(220,240,255,0.8)'; c.lineWidth = 1.6; c.beginPath(); for (k = 0; k < 46; k++) { var rx = s.x + (k * 41 + T * 50) % s.w, ry = s.y + (k * 67 + T * 420) % s.h; c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 11); } c.stroke(); }
    golds.forEach(function (g) {
      var px = s.x + s.w * g.x, py = s.y + s.h * (g.big ? g.y + Math.sin(g.t * 2) * 0.03 : g.y), r = s.h * 0.075 * g.s * (1 + Math.sin(T * 8) * 0.06); c.globalAlpha = Math.min(1, (g.life - g.t) / 1.5);
      c.fillStyle = 'rgba(255,235,90,0.35)'; c.beginPath(); c.arc(px, py, r * 1.7, 0, 6.283); c.fill(); if (A.lemon) c.drawImage(A.lemon, px - r, py - r, r * 2, r * 2); G.circle(px, py, r * 0.95, null, '#fff3a0', 3); G.star(px + r * 0.55, py - r * 0.55, r * 0.4, 4, '#fff', null, 0, T * 3); c.globalAlpha = 1;
    });
    c.restore(); G.rrPath(s.x, s.y, s.w, s.h, 18); c.lineWidth = 4; c.strokeStyle = O; c.stroke();
    if (locFade > 0) { G.rrPath(s.x, s.y, s.w, s.h, 18); c.fillStyle = 'rgba(255,255,255,' + locFade * 0.85 + ')'; c.fill(); }
    // location picker + status chips
    var px0 = s.x + 8, py0 = s.y + 8, pw0 = Math.min(190, s.w * 0.5); plate(px0, py0, pw0, 24, 12, 'rgba(8,52,66,0.82)', 'rgba(8,52,66,0.9)');
    G.text(LOCS[S.loc].n, px0 + pw0 / 2, py0 + 13, { size: 12.5, align: 'center', stroke: null, maxW: pw0 - 56 });
    if (S.locMax > 0) { [[0, -1, '<'], [pw0 - 26, 1, '>']].forEach(function (a) { G.text(a[2], px0 + a[0] + 13, py0 + 13, { size: 15, align: 'center', color: LE, stroke: null }); G.hit(px0 + a[0], py0, 26, 24, function () { S.loc = (S.loc + a[1] + S.locMax + 1) % (S.locMax + 1); locFade = 0.7; G.sfx('click'); }); }); }
    var cy0 = py0 + 30, cx0 = px0, chip = function (txt2, col) { var wd = Math.ceil(G.measure(txt2, 11)) + 28; G.fillRR(cx0, cy0, wd, 20, 10, 'rgba(8,52,66,0.82)'); G.circle(cx0 + 10, cy0 + 10, 5, col, '#fff', 1.5); G.text(txt2, cx0 + 19, cy0 + 11, { size: 11, stroke: null, maxW: wd - 24 }); cx0 += wd + 5; };
    chip(WX[weather.k].n + (weather.k === 1 ? ' +25%' : weather.k === 2 ? ' tap x2' : ''), WX[weather.k].c);
    if (ev) { chip(EVS[ev.k].n + ' ' + G.time(ev.t), EVS[ev.k].c); } if (fz.t > 0) chip('Frenzy x7 ' + Math.ceil(fz.t) + 's', '#e0409a');
    // slot labels (touch feedback) - tapping a skyline building starts its cycle
    for (i = 1; i < 8; i++) if (S.b[i] > 0 && !S.mg[i]) { (function (i) { var sl = slot(i); G.hit(sl.x - sl.d / 2, sl.y - sl.d * 0.8, sl.d, sl.d * 1.1, function () { startCycle(i); }); })(i); }
    golds.forEach(function (g) { var gx = s.x + s.w * g.x, gy = s.y + s.h * (g.big ? g.y + Math.sin(g.t * 2) * 0.03 : g.y), gr = s.h * 0.1 * g.s; G.hit(gx - gr, gy - gr, gr * 2, gr * 2, function () { tapGold(g, gx, gy); }); });
  }

  /* ---------- HUD / quest ---------- */
  function drawHud() {
    var c = G.ctx, h = L.hud, x = h.x, y = h.y, pw = G.portrait ? 196 : 232, bs = 1 + hudBump * 0.16;
    plate(x + 26, y + 6, pw, 34, 17, 'rgba(8,52,66,0.88)');
    txt('$' + G.fmt(disp), x + 70, y + 24, 22, '#fff', 'left', { maxW: pw - 52 });
    c.save(); c.translate(x + 28, y + 23); c.scale(bs, bs); if (A.icon.jar) c.drawImage(A.icon.jar, -26, -27, 52, 52); c.restore();
    txt('+$' + G.fmt(income()) + '/s', x + 26 + pw - 8, y + 23, 12.5, '#9ef0c8', 'right', { stroke: 'rgba(8,52,66,0.9)', sw: 3 });
    var bx = x + pw + 40, bw = G.portrait ? h.w - pw - 40 - 76 : 128;
    if (bw > 56) {
      var left = (S.boostUntil - Date.now()) / 1000, r = { x: bx, y: y + 3, w: bw, h: 38 };
      var b = btn(r, left > 0 ? '#9a7ae8' : '#ff9a1e', function () { if (left > 0) return; G.watchAd(function () { S.boostUntil = Date.now() + 120000; G.sfx('win'); G.toast('2x profit for 2 minutes!'); Platform.happyTime(); }); }, { pulse: left <= 0 && S.total > 300 });
      icon('bolt', b.x + 18, b.y + 19, 24); txt(left > 0 ? '2x ' + G.time(left) : '2x AD', b.x + b.w / 2 + 10, b.y + 20, 15, '#fff', 'center', { maxW: b.w - 44 });
    }
    if (!G.portrait) { txt('LEMON STAND TYCOON', G.W - 84, 24, 17, LE, 'right'); }
    var ix = G.W - 60, iy = 22; G.circle(ix, iy + 2, 16, 'rgba(0,0,0,0.25)'); G.circle(ix, iy, 16, G.ptr.down && Math.hypot(G.ptr.x - ix, G.ptr.y - iy) < 16 ? '#d8dde3' : '#fff', 'rgba(0,0,0,0.2)', 2);
    c.save(); c.translate(ix, iy); c.rotate(T * 0.15); c.fillStyle = '#5b6575'; for (var gk = 0; gk < 8; gk++) { c.rotate(0.7854); c.fillRect(-2, -10, 4, 5); } c.beginPath(); c.arc(0, 0, 7.5, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3, 0, 6.283); c.fill(); c.restore();
    G.hit(ix - 18, iy - 18, 36, 36, function () { G.sfx('click'); settings(); });
  }
  function drawQuest() {
    var c = G.ctx, r = L.quest, q = quest(S.q), done = qDone(), p = Math.min(qProg(q), q.g), g = q.g;
    plate(r.x, r.y, r.w, r.h, 14, 'rgba(255,246,216,0.97)');
    if (A.capy) { c.save(); c.translate(r.x + 26, r.y + r.h - 5 - capyJ * Math.sin(capyJ * 3.14) * 5); c.drawImage(A.capy, -22, -r.h + 4, 44, 44); c.restore(); }
    G.text(qText(q), r.x + 56, r.y + 16, { size: 13, color: O, stroke: null, maxW: r.w - 56 - (done ? 98 : 12) });
    var bw = r.w - 56 - (done ? 100 : 14), bx = r.x + 56, by = r.y + r.h - 18;
    G.fillRR(bx, by, bw, 12, 6, '#cdebf0', O, 2); if (p > 0) G.fillRR(bx + 1, by + 1, Math.max(10, (bw - 2) * p / g), 10, 5, G.lg(0, by, 0, by + 12, ['#8aff9a', '#2fbf5a']));
    if (g > 1) G.text(G.fmt(Math.floor(p)) + '/' + G.fmt(g), bx + bw / 2, by + 6.5, { size: 9.5, align: 'center', color: '#fff', stroke: O, sw: 2.5 });
    if (done) { var br = { x: r.x + r.w - 90, y: r.y + 7, w: 82, h: r.h - 14 }; var b = btn(br, '#3fbf5f', claimQuest, { pulse: true }); txt('CLAIM', b.x + b.w / 2, b.y + b.h * 0.34, 13, '#fff', 'center'); G.text('+$' + G.fmt(qReward(S.q)), b.x + b.w / 2, b.y + b.h * 0.72, { size: 11, align: 'center', color: '#fff6a0', stroke: O, sw: 2.5 }); }
  }

  /* ---------- panel ---------- */
  var rowRects = [];
  function rowRect(i) { return rowRects[i]; }
  function drawPanel() {
    var p = L.panel, x = p.x, y = p.y, w = p.w, h = p.h;
    plate(x, y, w, h, 16, 'rgba(255,248,222,0.97)');
    var tw = (w - 20 - 18) / 4, names = ['Shop', 'Boost', 'Goals', 'Seeds'], ty = y + 8;
    for (var k = 0; k < 4; k++) {
      (function (k) {
        var sel = tab === k, r = { x: x + 10 + k * (tw + 6), y: ty, w: tw, h: 30 }, b = btn(r, sel ? '#f0a020' : '#8fb7c4', function () { tab = k; G.sfx('click'); G.scr.list = 0; }, {});
        txt(names[k], b.x + b.w / 2, b.y + 15, 13, '#fff', 'center', { maxW: b.w - 6 });
        if (!sel && ((k === 1 && S.cash >= nextUpCost() && nextUpCost() > 0) || (k === 2 && dailyReady() && (S.total >= 2000 || S.resets > 0)) || (k === 3 && seedGain() >= 1))) G.circle(r.x + r.w - 8, r.y + 6, 5.5, CO, '#fff', 2);
      })(k);
    }
    var ly = ty + 40, lh = y + h - ly - 8;
    if (tab === 0) drawShop(x + 6, ly, w - 12, lh); else if (tab === 1) drawBoost(x + 6, ly, w - 12, lh); else if (tab === 2) drawGoals(x + 6, ly, w - 12, lh); else drawSeeds(x + 6, ly, w - 12, lh);
  }
  function nextUpCost() { var m = 0; for (var k = 0; k < U.length; k++) if (!S.u[k] && !(U[k].need && S.b[U[k].need[0]] < U[k].need[1])) { if (!m || U[k].c < m) m = U[k].c; } return m; }
  function drawShop(x, y, w, h) {
    var modes = ['x1', 'x10', 'MAX'], mw = 54, c = G.ctx;
    for (var m = 0; m < 3; m++) { var on = S.mode === m, r = { x: x + 4 + m * (mw + 4), y: y, w: mw, h: 24 }; var b = btn(r, on ? '#3fa0ff' : '#9bb8c8', (function (m) { return function () { S.mode = m; G.sfx('click'); }; })(m), {}); txt('Buy ' + modes[m], b.x + b.w / 2, b.y + 12.5, 11, '#fff', 'center', { sw: 2.5, maxW: mw - 4 }); }
    y += 32; h -= 32;
    var rh = 68, hi = hiBiz(), vis = Math.min(8, hi + 1); G.listBegin('list', x, y, w, h, vis * rh + 4);
    for (var i = 0; i < vis; i++) {
      var ry = y + i * rh + 2, n = buyCount(i), cst = costN(i, n), can = S.cash >= cst, own = S.b[i] > 0, run = S.on[i], rw = w - 10;
      G.fillRR(x + 2, ry, rw, rh - 5, 13, own ? '#fff' : '#eaf6f2', O, 2.5);
      G.fillRR(x + 8, ry + 6, 52, 52, 11, own ? '#d4f0fb' : '#c8dde0', 'rgba(11,74,92,0.5)', 2); if (A.biz[i]) { G.ctx.globalAlpha = own ? 1 : 0.8; G.ctx.drawImage(A.biz[i], x + 10, ry + 8, 48, 48); G.ctx.globalAlpha = 1; }
      var pu = pulse[i] || 0; G.text(BZ[i].n, x + 68, ry + 13, { size: 14, color: O, stroke: null, maxW: rw - 68 - 108 });
      var bx = x + 68, bw = rw - 68 - 112, by = ry + 24, f = own ? (S.mg[i] ? (S.ph[i] % BZ[i].t) / BZ[i].t : run ? S.ph[i] / BZ[i].t : 0) : 0;
      if (own && S.mg[i] && BZ[i].t < 1.2) f = 1;
      G.fillRR(bx, by, bw, 20, 10, '#cdebf0', O, 2.5); if (f > 0.01) { G.fillRR(bx + 1.5, by + 1.5, Math.max(14, (bw - 3) * f), 17, 8.5, G.lg(0, by, 0, by + 20, ['#fff08a', '#ffc81c'])); G.fillRR(bx + 5, by + 3.5, Math.max(8, (bw - 10) * f), 5, 3, 'rgba(255,255,255,0.5)'); }
      G.text(own ? '$' + G.fmt(payout(i)) : '$' + G.fmt(BZ[i].r * mult(i) * gmult()) + ' / cycle', bx + bw / 2, by + 10.5, { size: 12, align: 'center', color: '#fff', stroke: O, sw: 3, maxW: bw - 40 });
      if (own) G.text(G.time(BZ[i].t), bx + bw - 6, by + 10.5, { size: 10, align: 'right', color: O, stroke: null, bold: true });
      var nm = nextMile(i); G.text(own ? 'Owned ' + S.b[i] + (nm ? '  -  x2 at ' + nm : '  -  max') : 'Locked - buy to open!', bx, ry + 49, { size: 11, color: own && nm ? '#d97a00' : '#5a8a98', stroke: null, maxW: bw + 100 });
      if (own && !S.mg[i] && !run) { G.hit(x + 2, ry, rw - 118, rh - 6, (function (i) { return function () { startCycle(i); }; })(i)); }
      var br = { x: x + rw - 104, y: ry + 5, w: 104, h: 33 }, bb = btn(br, can ? '#2fbf5a' : '#9bb0b8', (function (i) { return function () { buy(i); }; })(i), { dis: !can, pulse: can && (S.tut === 2 && i === 0) });
      G.text(own ? 'Buy ' + modes[S.mode] : 'OPEN', bb.x + 52, bb.y + 10, { size: 11, align: 'center', color: '#fff', stroke: O, sw: 2.5 }); icon('coin', bb.x + 14, bb.y + 24, 13); G.text(G.fmt(cst), bb.x + 24, bb.y + 24, { size: 12, color: can ? '#fff6a0' : '#e8f4f6', stroke: O, sw: 2.5, maxW: 76 });
      if (own) {
        var hr = { x: x + rw - 104, y: ry + 41, w: 104, h: 20 };
        if (S.mg[i]) { G.fillRR(hr.x, hr.y, hr.w, hr.h, 10, '#d8f6e4', '#2f9a5a', 2); icon('hat', hr.x + 12, hr.y + 10, 16); G.text('AUTO', hr.x + 60, hr.y + 10.5, { size: 11, align: 'center', color: '#1f8a4a', stroke: null }); }
        else { var hcan = S.cash >= BZ[i].m, hb = btn(hr, hcan ? CO : '#b0bec4', (function (i) { return function () { hire(i); }; })(i), { dis: !hcan, pulse: hcan && i === 0 && S.tut >= 3 && mgrCount() === 0 }); icon('hat', hb.x + 12, hb.y + 10, 16); G.text('HIRE $' + G.fmt(BZ[i].m), hb.x + 62, hb.y + 10.5, { size: 10.5, align: 'center', color: '#fff', stroke: O, sw: 2.5, maxW: 80 }); }
      }
      rowRects[i] = { bx: x + rw - 104, by: ry + 5 - G.scr.list, bw: 104, bh: 33, hx: x + rw - 104, hy: ry + 41 - G.scr.list, hw: 104, hh: 20, ry: ry - G.scr.list, rx: x, rw: rw };
    }
    G.listEnd();
  }
  function drawBoost(x, y, w, h) {
    var rh = 62, list = []; for (var k = 0; k < U.length; k++) if (!S.u[k]) list.push(k);
    list.sort(function (a, b) { return U[a].c - U[b].c; });
    G.listBegin('list', x, y, w, h, (list.length + 4) * rh + 8);
    var ry = y + 2, rw = w - 10; G.fillRR(x + 2, ry, rw, rh - 4, 13, '#ffe6f2', O, 2.5); icon('play', x + 32, ry + 29, 40);
    G.text('Time Skip', x + 62, ry + 18, { size: 14, color: O, stroke: null }); G.text('Watch an ad: 10 minutes of income at once', x + 62, ry + 40, { size: 11, color: '#7a5a6a', stroke: null, bold: false, maxW: rw - 190 });
    var bb = btn({ x: x + rw - 98, y: ry + 10, w: 96, h: 38 }, '#e0409a', function () { var v = Math.max(50, income() * 600); G.watchAd(function () { gain(v); spawnCoins(L.sc.x + L.sc.w / 2, L.sc.y + L.sc.h * 0.5, 14); G.float('+$' + G.fmt(v), L.sc.x + L.sc.w / 2, L.sc.y + L.sc.h * 0.4, LE, 22); G.sfx('win'); Platform.happyTime(); }); }, {});
    txt('+$' + G.fmt(Math.max(50, income() * 600)), bb.x + bb.w / 2, bb.y + 19, 12.5, '#fff', 'center', { maxW: bb.w - 8 });
    RC.forEach(function (r, j) {
      var yy = y + (j + 1) * rh + 2, lv = S.rc[j] || 0, mx = lv >= 10, cst = r.b * Math.pow(r.k, lv), can = !mx && S.cash >= cst;
      G.fillRR(x + 2, yy, rw, rh - 4, 13, can ? '#fff' : '#eaf6f2', O, 2.5); G.fillRR(x + 8, yy + 6, 46, 46, 10, '#fff1b0');
      G.fillRR(x + 17, yy + 15, 28, 28, 7, r.c, O, 2.5); if (j === 1) { G.fillRR(x + 21, yy + 19, 8, 8, 2, 'rgba(255,255,255,0.8)'); } if (j === 2) G.ellipse(x + 31, yy + 29, 8, 12, '#3fbf62', O, 2, 0.6); if (j === 0) { G.fillRR(x + 23, yy + 21, 10, 10, 2, '#e8e8f0'); G.fillRR(x + 30, yy + 28, 10, 10, 2, '#f4f4fa'); }
      G.text('Recipe: ' + r.n + '  Lv ' + lv + '/10', x + 62, yy + 18, { size: 14, color: O, stroke: null, maxW: rw - 190 }); G.text('+8% all profit and squeeze per level', x + 62, yy + 40, { size: 11.5, color: '#5a8a98', stroke: null, bold: false, maxW: rw - 190 });
      for (var q = 0; q < 10; q++) G.circle(x + 62 + q * 7 + 3, yy + 52, 2.4, q < lv ? LE : '#cfe3e8', q < lv ? O : null, 1);
      if (mx) { G.fillRR(x + rw - 98, yy + 10, 96, 36, 12, '#d8f6e4', '#2f9a5a', 2); G.text('MAX', x + rw - 50, yy + 29, { size: 14, align: 'center', color: '#1f8a4a', stroke: null }); }
      else { var rb = btn({ x: x + rw - 98, y: yy + 10, w: 96, h: 36 }, can ? '#2fbf5a' : '#9bb0b8', function () { if (S.cash < cst) { G.sfx('err'); shk = 0.6; return; } S.cash -= cst; S.rc[j] = lv + 1; G.sfx('buy'); confetti(G.W / 2, G.H * 0.5, 12); G.toast(r.n + ' upgraded! Lemonade tastes better'); }, { dis: !can }); txt('$' + G.fmt(cst), rb.x + rb.w / 2, rb.y + 18, 13, '#fff', 'center', { maxW: rb.w - 8 }); }
    });
    list.forEach(function (k, j) {
      var u = U[k], yy = y + (j + 4) * rh + 2, locked = u.need && S.b[u.need[0]] < u.need[1], can = !locked && S.cash >= u.c;
      G.fillRR(x + 2, yy, rw, rh - 4, 13, can ? '#fff' : '#eaf6f2', O, 2.5);
      if (u.k === 'b') { G.fillRR(x + 8, yy + 6, 46, 46, 10, '#d4f0fb'); if (A.biz[u.b]) G.ctx.drawImage(A.biz[u.b], x + 9, yy + 7, 44, 44); } else { G.fillRR(x + 8, yy + 6, 46, 46, 10, '#fff1b0'); icon('star', x + 31, yy + 29, 32); }
      G.text(u.n, x + 62, yy + 18, { size: 14, color: O, stroke: null, maxW: rw - 190 }); G.text(locked ? 'Need ' + u.need[1] + ' ' + BZ[u.need[0]].n : u.d, x + 62, yy + 40, { size: 11.5, color: locked ? '#c0503a' : '#5a8a98', stroke: null, bold: false, maxW: rw - 190 });
      var ub = btn({ x: x + rw - 98, y: yy + 10, w: 96, h: 36 }, can ? '#2fbf5a' : '#9bb0b8', function () { buyUp(k); }, { dis: !can }); txt('$' + G.fmt(u.c), ub.x + ub.w / 2, ub.y + 18, 13, '#fff', 'center', { maxW: ub.w - 8 });
    });
    G.listEnd();
  }
  function drawGoals(x, y, w, h) {
    var rh = 56, rw = w - 10, n = achCount(); G.listBegin('list', x, y, w, h, 2 * 62 + 34 + ACH.length * rh + 10);
    var ry = y + 2, ready = dailyReady(), nx = dailyNext(), rd = dailyReward(nx);
    G.fillRR(x + 2, ry, rw, 58, 13, '#fff1d6', O, 2.5); G.fillRR(x + 8, ry + 7, 44, 44, 10, '#ffd36a', O, 2); G.text(String(ready ? rd.d : ((S.streak - 1) % 7) + 1), x + 30, ry + 30, { size: 22, align: 'center', color: '#fff', stroke: O, sw: 4 });
    G.text('Daily reward  -  streak ' + S.streak, x + 62, ry + 17, { size: 14, color: O, stroke: null, maxW: rw - 180 }); G.text(ready ? '+$' + G.fmt(rd.cash) + (rd.d === 7 ? ' + Frenzy' : '') : 'Claimed! Come back tomorrow', x + 62, ry + 39, { size: 11.5, color: ready ? '#d97a00' : '#5a8a98', stroke: null, bold: false, maxW: rw - 180 });
    var db = btn({ x: x + rw - 98, y: ry + 10, w: 96, h: 38 }, ready ? '#ff9a1e' : '#9bb0b8', showDaily, { dis: !ready, pulse: ready }); txt(ready ? 'CLAIM' : 'DONE', db.x + db.w / 2, db.y + 19, 14, '#fff', 'center');
    ry += 62; G.fillRR(x + 2, ry, rw, 58, 13, '#e6f6ff', O, 2.5); G.fillRR(x + 8, ry + 7, 44, 44, 10, ev ? EVS[ev.k].c : '#bcd4de', O, 2); G.star(x + 30, ry + 29, 17, 5, '#fff', O, 2, T * 0.5);
    G.text(ev ? 'Event: ' + EVS[ev.k].n : 'Next event in ' + G.time(evGap), x + 62, ry + 17, { size: 14, color: O, stroke: null, maxW: rw - 70 }); G.text(ev ? EVS[ev.k].d + '  -  ' + G.time(ev.t) + ' left' : 'Events rotate every few minutes: Happy Hour, Lemon Rush, Golden Shower', x + 62, ry + 39, { size: 11.5, color: '#5a8a98', stroke: null, bold: false, maxW: rw - 70 });
    ry += 62; G.text('Achievements ' + n + '/' + ACH.length + '   +' + (n * 2) + '% profit', x + 8, ry + 14, { size: 14, color: O, stroke: null }); ry += 30;
    ACH.forEach(function (a, k) {
      var done = S.ach[k], yy = ry + k * rh, pr = Math.min(a[3](), a[2]);
      G.fillRR(x + 2, yy, rw, rh - 4, 13, done ? '#fffbe0' : '#eaf6f2', done ? '#e0a800' : O, 2.5); G.circle(x + 28, yy + 26, 18, done ? LE : '#cfe0e4', O, 2.5); if (done) G.star(x + 28, yy + 26, 12, 5, '#fff', O, 2); else G.text(String(k + 1), x + 28, yy + 27, { size: 13, align: 'center', color: '#7a9aa6', stroke: null });
      G.text(a[0], x + 56, yy + 14, { size: 13.5, color: O, stroke: null, maxW: rw - 130 }); G.text(a[1], x + 56, yy + 31, { size: 11, color: '#5a8a98', stroke: null, bold: false, maxW: rw - 70 });
      if (!done) { var bw = rw - 70; G.fillRR(x + 56, yy + 40, bw, 6, 3, '#cdebf0'); if (pr > 0) G.fillRR(x + 56, yy + 40, Math.max(6, bw * pr / a[2]), 6, 3, '#2fbf5a'); G.text(G.fmt(Math.floor(pr)) + '/' + G.fmt(a[2]), x + rw - 10, yy + 14, { size: 11, align: 'right', color: '#5a8a98', stroke: null }); }
      else G.text('+2%', x + rw - 12, yy + 14, { size: 13, align: 'right', color: '#2a9a4a', stroke: null });
    });
    G.listEnd();
  }
  function drawSeeds(x, y, w, h) {
    var g = seedGain(), cx = x + w / 2, yy = y + 4; var bh0 = g >= 1 ? 252 : 196; G.listBegin('list', x, y, w, h, bh0 + 14 + PERKS.length * 40 + 24);
    G.fillRR(x + 4, y, w - 14, bh0, 14, '#fff', O, 2.5);
    icon('seed', cx, yy + 38, 56); G.text('Golden Seeds: ' + S.seeds, cx, yy + 82, { size: 19, color: O, align: 'center', stroke: null });
    G.text('Bonus: +' + Math.round(S.seeds * 10) + '% profit', cx, yy + 104, { size: 14, color: '#2a9a4a', align: 'center', stroke: null });
    G.text('Squeeze it all back to one stand, keep the seeds and perks.', cx, yy + 124, { size: 11.5, color: '#5a8a98', align: 'center', stroke: null, bold: false, maxW: w - 30 });
    G.text('Earned this run: $' + G.fmt(S.run), cx, yy + 144, { size: 13, color: '#5a8a98', align: 'center', stroke: null, maxW: w - 30 });
    if (g >= 1) {
      G.text('Reset now for +' + g + ' seeds', cx, yy + 170, { size: 15, color: '#d98a00', align: 'center', stroke: null, maxW: w - 30 });
      var b = btn({ x: x + 16, y: yy + 188, w: w - 38, h: 46 }, '#e0409a', function () { G.popup({ title: 'Squeeze it all?', lines: ['You lose cash, stands and upgrades.', 'You keep seeds (+' + seedGain() + ' now), perks,', 'recipes, locations and achievements.'], color: '#e0409a', buttons: [{ text: 'Yes, squeeze!', color: '#e0409a', fn: function () { doPrestige(1); } }, { text: 'AD: Squeeze +50% seeds', color: '#ff9a1e', fn: function () { G.watchAd(function () { doPrestige(1.5); }, function () { doPrestige(1); }); } }, { text: 'Cancel', color: '#8a96a4' }] }); }, { pulse: true });
      txt('SQUEEZE!', b.x + b.w / 2, b.y + 23, 18, '#fff', 'center');
    } else G.text('Earn $' + G.fmt(PREST) + ' this run for your first seed', cx, yy + 172, { size: 13, color: '#7a9aa6', align: 'center', stroke: null, maxW: w - 40 });
    var py = y + bh0 + 14; G.text('Permanent perks', x + 10, py, { size: 14, color: O, stroke: null });
    PERKS.forEach(function (p, k) { var on = S.seeds >= p[0], ry = py + 12 + k * 40; G.fillRR(x + 2, ry, w - 10, 36, 11, on ? '#e4f8e8' : '#eaf0f2', on ? '#2f9a5a' : 'rgba(11,74,92,0.35)', 2);
      G.circle(x + 22, ry + 18, 12, on ? '#3fbf62' : '#cfe0e4', O, 2); G.text(on ? 'OK' : String(p[0]), x + 22, ry + 19, { size: on ? 9 : 10, align: 'center', color: on ? '#fff' : '#6a8a96', stroke: null });
      G.text(p[1], x + 42, ry + 12, { size: 12.5, color: O, stroke: null, maxW: w - 90 }); G.text(p[2], x + 42, ry + 27, { size: 10.5, color: on ? '#1f8a4a' : '#6a8a96', stroke: null, bold: false, maxW: w - 60 }); });
    G.listEnd();
  }

  /* ---------- banners / tutorial / intro ---------- */
  function drawBanners() {
    var c = G.ctx, W = G.W, H = G.H;
    banners.forEach(function (b) {
      if (b.k === 'loc' || b.k === 'ev') {
        var y3 = -70 + ease(Math.min(1, b.t / 0.35)) * 130 - (b.t > b.dur - 0.4 ? (b.t - (b.dur - 0.4)) / 0.4 * 140 : 0), w3 = Math.min(W - 30, 320), isL = b.k === 'loc';
        plate(W / 2 - w3 / 2, y3, w3, 56, 18, G.lg(0, y3, 0, y3 + 56, isL ? ['#8fe0ff', '#3fb0e8'] : [EVS[b.e].c, G.shade(EVS[b.e].c, -0.2)])); txt(isL ? 'NEW LOCATION!' : 'EVENT: ' + EVS[b.e].n, W / 2, y3 + 20, 19, '#fff', 'center', { maxW: w3 - 20 }); G.text(isL ? LOCS[b.i].n : EVS[b.e].d, W / 2, y3 + 42, { size: 15, align: 'center', color: '#fff', stroke: O, sw: 3, maxW: w3 - 20 });
      } else if (b.k === 'mile') {
        var yy = -70 + ease(Math.min(1, b.t / 0.35)) * 130 - (b.t > b.dur - 0.4 ? (b.t - (b.dur - 0.4)) / 0.4 * 140 : 0), w = Math.min(W - 30, 310);
        plate(W / 2 - w / 2, yy, w, 56, 18, G.lg(0, yy, 0, yy + 56, ['#ffe27a', '#ffb62e'])); txt(BZ[b.i].n + ' x' + b.n + '!', W / 2, yy + 20, 20, '#fff', 'center', { maxW: w - 20 }); G.text('Profit x2', W / 2, yy + 42, { size: 14, align: 'center', color: O, stroke: null });
      } else if (b.k === 'new') {
        var a = Math.min(1, b.t / 0.25) * (b.t > b.dur - 0.4 ? (b.dur - b.t) / 0.4 : 1); c.fillStyle = 'rgba(6,46,60,' + 0.74 * a + ')'; c.fillRect(0, 0, W, H);
        var CY = H * 0.5; c.save(); c.translate(W / 2, CY); c.globalAlpha = a * 0.5; for (var k = 0; k < 14; k++) { c.rotate(6.283 / 14); G.poly([0, 0, -26, -Math.max(W, H), 26, -Math.max(W, H)], k % 2 ? 'rgba(255,236,120,0.5)' : 'rgba(255,255,255,0)'); } c.restore();
        c.globalAlpha = a; var sz = Math.min(W * 0.6, H * 0.34) * spring(b.t * 1.3); bizImg(b.i, W / 2, CY + sz * 0.45, sz, { sx: 1 + Math.sin(b.t * 5) * 0.02, sy: 1 - Math.sin(b.t * 5) * 0.02 });
        var full = Math.min(W * 0.6, H * 0.34), ry = CY - full * 0.58 - 44, rw = Math.min(W - 30, 290); plate(W / 2 - rw / 2, ry, rw, 44, 14, G.lg(0, ry, 0, ry + 44, ['#ff8f7a', CO])); txt('NEW BUSINESS!', W / 2, ry + 23, 24, '#fff', 'center');
        txt(BZ[b.i].n, W / 2, CY + full * 0.62 + 24, 26, LE, 'center', { maxW: W - 30 }); G.text('$' + G.fmt(BZ[b.i].r) + ' every ' + G.time(BZ[b.i].t), W / 2, CY + full * 0.62 + 50, { size: 15, align: 'center', color: '#9ef0c8', stroke: O, sw: 3 });
        if (b.t > 0.8) G.text('TAP TO CONTINUE', W / 2, CY + full * 0.62 + 76, { size: 13, align: 'center', color: '#fff', stroke: O, sw: 3 }); c.globalAlpha = 1;
      }
    });
  }
  function drawAch() {
    if (!achQ.length) return; var W = G.W, k = achQ[0], y3 = -70 + ease(Math.min(1, achT / 0.35)) * 190 - (achT > 3 ? (achT - 3) / 0.4 * 170 : 0), w3 = Math.min(W - 30, 320);
    plate(W / 2 - w3 / 2, y3, w3, 56, 18, G.lg(0, y3, 0, y3 + 56, ['#fff1a0', '#ffc83a'])); G.circle(W / 2 - w3 / 2 + 30, y3 + 28, 18, LE, O, 3); G.star(W / 2 - w3 / 2 + 30, y3 + 28, 12, 5, '#fff', O, 2, achT * 3);
    txt('ACHIEVEMENT  +2% profit', W / 2 + 18, y3 + 19, 13, '#fff', 'center', { maxW: w3 - 90 }); G.text(ACH[k][0], W / 2 + 18, y3 + 40, { size: 17, align: 'center', color: O, stroke: null, maxW: w3 - 90 });
  }
  function drawTut() {
    if (intro || banners.length) return;
    if (S.tut === 0) { var x = L.lemonX + 6 + Math.sin(T * 7) * 2, y = L.ctop - L.lemonS * 0.3 + Math.abs(Math.sin(T * 7)) * 6; finger(x + 8, y + 12, 0.25, Math.sin(T * 7) > 0.4); var gl = 0.5 + 0.5 * Math.sin(T * 8); G.ctx.strokeStyle = 'rgba(255,255,160,' + (0.4 + gl * 0.5) + ')'; G.ctx.lineWidth = 4; G.ctx.beginPath(); G.ctx.arc(L.lemonX, L.ctop - L.lemonS * 0.5, L.lemonS * 0.75, 0, 6.283); G.ctx.stroke(); }
    else if (S.tut === 1 && tab === 0 && rowRects[0]) { var r = rowRects[0]; var py = L.panel.y + 88 + 30; finger(r.rx + 120 + Math.sin(T * 6) * 3, r.ry + 48 + Math.sin(T * 8) * 4, 0.1, false); }
    else if (S.tut === 2 && rowRects[0] && S.cash >= cost1(0)) { var r2 = rowRects[0]; finger(r2.bx + r2.bw * 0.5, r2.by + r2.bh - 4 + Math.sin(T * 8) * 4, 0.1, false); }
    else if (S.tut === 3 && qDone()) { var q = L.quest; finger(q.x + q.w - 40 + Math.sin(T * 8) * 3, q.y + q.h - 6 + Math.sin(T * 8) * 4, 0.1, false); }
  }
  function drawIntro() {
    var c = G.ctx, W = G.W, H = G.H; c.fillStyle = G.lg(0, 0, 0, H, ['rgba(8,60,78,0.96)', 'rgba(12,92,108,0.96)']); c.fillRect(0, 0, W, H);
    for (var k = 0; k < 8; k++) { c.save(); c.translate(((k * 191) % W), H * 0.15 + ((k * 137 + T * 20) % (H * 0.8))); c.rotate(T * 0.2 + k); c.globalAlpha = 0.12; if (A.icon.wheel) c.drawImage(A.icon.wheel, -26, -26, 52, 52); c.restore(); }
    var ls = Math.min(W * 0.15, H * 0.1, 66), u = Math.min(1, T / 0.5), sc = spring(u * 0.9 + 0.1); c.save(); c.translate(W / 2, H * 0.22); c.scale(sc, sc); logo(0, 0, ls); c.restore();
    var ms = Math.min(W * 0.55, H * 0.36); if (A.capy) c.drawImage(A.capy, W / 2 - ms / 2, H * 0.4 - Math.abs(Math.sin(T * 2.4)) * 7, ms, ms);
    var btnY = H - 78, pu = 0.5 + 0.5 * Math.sin(T * 5), k; G.fillRR(W / 2 - 104, btnY, 208, 50, 25, '#2fbf5a', O, 4); G.fillRR(W / 2 - 98, btnY + 4, 196, 18, 12, 'rgba(255,255,255,0.3)');
    if (S.total > 0) G.text('$' + G.fmt(S.cash) + '   -   ' + LOCS[S.loc].n + (S.seeds ? '   -   ' + S.seeds + ' seeds' : '') + (S.streak > 1 ? '   -   ' + S.streak + ' day streak' : ''), W / 2, btnY - 16, { size: 12.5, align: 'center', color: '#fff6a0', stroke: O, sw: 3, maxW: W - 20 });
    for (k = 0; k < 14; k++) { var tw2 = 0.5 + 0.5 * Math.sin(T * 2.2 + k * 1.7); G.star(((k * 137) % 100) / 100 * W, ((k * 61) % 90) / 100 * H * 0.9 + 10, 3 + tw2 * 4, 4, 'rgba(255,246,160,' + (0.2 + tw2 * 0.6) + ')', null, 0, T * 0.5); }
    G.text(A.done() ? (S.total > 0 ? 'CONTINUE' : 'TAP TO PLAY') : 'LOADING...', W / 2, btnY + 26, { size: 20 + pu * 1.5, align: 'center', stroke: O, sw: 5 });
    G.text('Art: Kenney.nl (CC0) + original', W / 2, H - 12, { size: 10, align: 'center', color: '#9ad0dc', stroke: null, bold: false });
  }
  function draw() {
    state(); if (!L.sc) L = layout();
    var c = G.ctx, W = G.W, H = G.H; c.save(); if (shake > 0) c.translate(Math.sin(T * 90) * shake * 9, Math.cos(T * 77) * shake * 7);
    c.fillStyle = G.lg(0, 0, 0, H, ['#ffe86a', '#ffc83a', '#ffb02e']); c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.14; c.fillStyle = '#fff'; var sz = 48; for (var y = -sz; y < H + sz; y += sz) for (var x = ((Math.floor(y / sz) % 2) * sz / 2) - sz + (T * 6 % sz); x < W + sz; x += sz) { c.beginPath(); c.arc(x, y + (T * 4 % sz), 5, 0, 6.283); c.fill(); } c.restore();
    if (A.done()) { drawScene(); }
    drawHud(); drawQuest(); if (A.done()) drawPanel(); drawFx(); c.restore();
    drawTut(); drawBanners(); drawAch(); if (intro) { G.hits.length = 0; drawIntro(); }
  }

  function offline(away) {
    state(); var inc2 = 0; for (var i = 0; i < 8; i++) if (S.mg[i] && S.b[i] > 0) inc2 += payout(i) / BZ[i].t; inc2 *= (perk(2) ? 0.75 : 0.5) / boost(); var a = Math.min(away, 28800) * inc2; if (inc2 <= 0) return;
    G.offlinePopup(away, a, function (v) { gain(v); }, ['(managers earned ' + (perk(2) ? 75 : 50) + '% while away)']);
  }

  /* ---------- promo ---------- */
  G.promoDraw = function (kind, w, h) {
    var c = G.ctx, land = w > h;
    var sv = S.loc; S.loc = land ? 1 : 0; drawBackdrop({ x: 0, y: 0, w: w, h: h * 1.04 }); S.loc = sv;
    if (kind === 'icon') {
      c.fillStyle = G.lg(0, 0, 0, h, ['#ffe96a', '#ffb02e']); c.fillRect(0, 0, w, h); if (A.icon.wheel) { c.globalAlpha = 0.35; c.drawImage(A.icon.wheel, w * 0.1, h * 0.1, w * 0.8, w * 0.8); c.globalAlpha = 1; }
      if (A.capy) c.drawImage(A.capy, w * 0.17, h * 0.27, w * 0.66, w * 0.66); logo(w / 2, h * 0.12, w * 0.12); return;
    }
    var sz = land ? h * 0.2 : w * 0.24, n = 7;
    for (var i = 1; i < 8; i++) bizImg(i, land ? w * (0.1 + 0.8 * (i - 1) / 6) : w * (0.12 + 0.76 * (i - 1) / 6), land ? h * 0.6 : h * 0.5, sz * (land ? 1.1 : 0.9));
    var cs = land ? h * 0.55 : w * 0.6; if (A.capy) c.drawImage(A.capy, w / 2 - cs / 2, land ? h * 0.38 : h * 0.4, cs, cs);
    var ch = cs * 0.22, ct = (land ? h * 0.38 : h * 0.4) + cs * 0.78; G.fillRR(w / 2 - cs * 0.62, ct, cs * 1.24, ch * 1.6, 12, G.lg(0, ct, 0, ct + ch, ['#f0b86a', '#c88436']), O, 5); 
    if (A.lemon) c.drawImage(A.lemon, w / 2 - cs * 0.62, ct - cs * 0.22, cs * 0.32, cs * 0.32);
    logo(w / 2, land ? h * 0.2 : h * 0.17, land ? h * 0.17 : w * 0.16);
    G.text('Squeeze. Hire. Grow!', w / 2, h * (land ? 0.94 : 0.93), { size: land ? h * 0.06 : w * 0.06, align: 'center', color: '#fff', stroke: CO, sw: 8 });
  };
  G.shotPrep = function () {
    state(); intro = false; S.b = [24, 14, 9, 5, 2, 1, 0, 0]; S.on = [1, 1, 1, 1, 1, 1, 0, 0]; S.mg = [1, 1, 1, 0, 0, 0, 0, 0]; S.cash = 41200; disp = S.cash; S.run = 41200; S.total = 90000; S.tut = 4; S.q = 7; S.qp = 0; S.qBase = S.total - 300; S.taps = 40; S.mode = 0; S.boostUntil = 0; banners.length = 0; S.day = dstr(0); S.locMax = 4; S.loc = 1; S.rc = [3, 2, 1]; weather = { k: 1, t: 60 }; ev = { k: 0, t: 38, dur: 60, sp: 0 }; pitchV = 0.6; pitchShow = 0.6; tab = 0; G.scr.list = 0;
    for (var i = 0; i < 6; i++) S.ph[i] = BZ[i].t * (0.15 + 0.15 * i);
  };
  G.init({
    key: 'lemon_stand_tycoon_v2', bgm: { bpm: 108, root: 0 },
    defaults: { cash: 0, run: 0, total: 0, b: [1, 0, 0, 0, 0, 0, 0, 0], on: [0, 0, 0, 0, 0, 0, 0, 0], ph: [0, 0, 0, 0, 0, 0, 0, 0], mg: [], u: [], seeds: 0, resets: 0, taps: 0, buys: 0, mode: 0, q: 0, qp: 0, qBase: 0, tut: 0, boostUntil: 0, mute: false, t: 0, v: 2, loc: 0, locMax: 0, rc: [0, 0, 0], ach: {}, gold: 0, vips: 0, bestCombo: 0, day: '', streak: 0, streakMax: 0, vib: true, nomusic: false, ps: 0 },
    update: update, draw: draw, onResume: offline
  });
  state(); L = layout(); if (S.tut > 0 || S.total > 0) intro = true;
  /* save migration: v2 (original) -> v3. Old saves keep everything; new fields get defaults. */
  (function migrate() {
    var i; if (!Array.isArray(S.b)) S.b = [1, 0, 0, 0, 0, 0, 0, 0]; while (S.b.length < 8) S.b.push(0); if (!Array.isArray(S.on)) S.on = []; if (!Array.isArray(S.ph)) S.ph = []; for (i = 0; i < 8; i++) { S.on[i] = S.on[i] || 0; S.ph[i] = S.ph[i] || 0; }
    if (!Array.isArray(S.mg)) S.mg = []; if (!Array.isArray(S.u)) S.u = []; if (!Array.isArray(S.rc)) S.rc = [0, 0, 0]; if (!S.ach || typeof S.ach !== 'object') S.ach = {};
    ['cash', 'run', 'total', 'seeds', 'resets', 'taps', 'gold', 'vips', 'bestCombo', 'streak', 'streakMax', 'ps'].forEach(function (k) { if (!isFinite(S[k])) S[k] = 0; });
    if ((S.v || 2) < 3) { S.v = 3; var m = 0; for (i = 0; i < LOCS.length; i++) if (hiBiz() > LOCS[i].b) m = i; S.locMax = m; S.loc = m; for (i = 0; i < ACH.length; i++) if (ACH[i][3]() >= ACH[i][2]) S.ach[i] = 1; }
    S.loc = G.clamp(S.loc | 0, 0, S.locMax | 0);
  })();
  window.G.debug = function () { return { S: S, L: L, intro: intro, tab: tab, rr: rowRects, weather: weather, ev: ev, golds: golds, banners: banners, seedGain: seedGain, income: income, tapPts: function () { var a = []; for (var i = 0; i < 4; i++) a.push([L.lemonX, L.ctop - L.lemonS * 0.5]); return a; } }; };
})();





