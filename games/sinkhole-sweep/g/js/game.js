/* Sinkhole Sweep - game logic, rendering, UI */
(function () {
  'use strict';
  var Art = window.Art, Plat = window.Platform, Snd = window.Snd, T = Art.T;
  var W = 1200, GS = 1.5, TAU = Math.PI * 2, MAXO = 280, KGROW = 0.24, RCAP = 150, BASE_R = 26;
  var cv = document.getElementById('c'), cx = cv.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var cw = 1, ch = 1, dpr = 1;

  // ---------- save ----------
  var KEY = 'sinkholesweep_v1';
  var S;
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return { v: 1, coins: 0, lvl: 1, stars: {}, up: { size: 0, speed: 0, time: 0 }, skin: 0, own: [0], mute: 0, plays: 0 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  S = load();

  // ---------- level parameters ----------
  function params(L) {
    var t = Math.min(L, 70) / 70, rv = L < 6 ? 0 : L < 15 ? 1 : L < 36 ? 2 : 3;
    return {
      L: L, d: Math.floor((L - 1) / 3) % 4, layout: (L - 1 + Math.floor((L - 1) / 4)) % 4,
      n: Math.round(115 + t * 85),
      wts: [42 - 14 * t, 30 - 3 * t, 17 + 3 * t, 8 + 8 * t, L < 3 ? 0 : 1 + 8 * t],
      time: 54 + Math.min(L, 30) * 0.2,
      target: Math.max(0.42, Math.min(0.85, 0.5 + Math.min(L, 50) * 0.011) - 0.1 * rv),
      rivals: rv
    };
  }
  var LAYOUTS = [[3, 3], [2, 2], [3, 2], [4, 3]];
  var tcls = [[[], [], [], [], []], [[], [], [], [], []], [[], [], [], [], []], [[], [], [], [], []]];
  (function () { for (var i = 0; i < T.length; i++) { var b = T[i].b, c = b <= 9 ? 0 : b <= 19 ? 1 : b <= 30 ? 2 : b <= 42 ? 3 : 4; tcls[T[i].d][c].push(i); } })();

  // ---------- state ----------
  var O = [], H = [], i0;
  for (i0 = 0; i0 < MAXO; i0++) O.push({ x: 0, y: 0, r: 0, rot: 0, ti: 0, vi: 0, m: 0, state: 0, t: 0, h: 0, sc: 1 });
  for (i0 = 0; i0 < 4; i0++) H.push({ x: 0, y: 0, vx: 0, vy: 0, R: 20, Rt: 20, R0: 20, M: 0, score: 0, alive: false, ai: false, eff: 1, spd: 1, ix: 0, iy: 0, tx: 0, ty: 0, tgt: null, tgtH: null, thinkT: 0, pulse: 0, respT: 0, inv: 0, bi: 0, noise: .5, blink: 1, ex: 0, ey: 0, combo: 0, comboT: 0, sp: null, name: '', flee: 0, spawnX: 0, spawnY: 0 });
  var st = { L: 1, p: null, d: 0, no: 0, nh: 1, t: 0, left: 0, timeMax: 50, total: 1, target: .5, over: false, win: false, mode: 'menu', auto: false, demo: false, coinsF: 0, shake: 0, eaten: 0, hint: 0, hintObj: null, moved: 0, remain: 0, tutT: 0, ts: 0 };
  var blocks = [], roads = [];
  var ground = Art.mk(Math.round(W * GS), Math.round(W * GS));
  var camx = W / 2, camy = W / 2, camV = 480, sc = 1;

  // ---------- fx pools ----------
  var NP = 260, pX = new Float32Array(NP), pY = new Float32Array(NP), pVX = new Float32Array(NP), pVY = new Float32Array(NP), pL = new Float32Array(NP), pM = new Float32Array(NP), pS = new Float32Array(NP), pC = new Uint8Array(NP);
  var PAL = ['#ff5d73', '#ffd23f', '#5ed6a3', '#4da3ff', '#b57bff', '#ff9a3d', '#ffffff'];
  var pn = 0;
  function burst(x, y, n, col, spd, big) {
    for (var i = 0; i < n; i++) {
      var k = pn++ % NP, a = Math.random() * TAU, v = (0.4 + Math.random()) * spd;
      pX[k] = x; pY[k] = y; pVX[k] = Math.cos(a) * v; pVY[k] = Math.sin(a) * v - spd * 0.25; pL[k] = pM[k] = 0.45 + Math.random() * 0.4;
      pS[k] = (big ? 5 : 3) + Math.random() * (big ? 5 : 3); pC[k] = col < 0 ? (Math.random() * 7) | 0 : col;
    }
  }
  var NT = 14, tX = new Float32Array(NT), tY = new Float32Array(NT), tL = new Float32Array(NT), tS = new Float32Array(NT), tTxt = [], tCol = [];
  var tn = 0; for (i0 = 0; i0 < NT; i0++) { tTxt.push(''); tCol.push('#fff'); }
  function ftext(x, y, txt, col, size) { var k = tn++ % NT; tX[k] = x; tY[k] = y; tL[k] = 1; tS[k] = size || 1; tTxt[k] = txt; tCol[k] = col || '#fff'; }
  var NR = 8, rX = new Float32Array(NR), rY = new Float32Array(NR), rL = new Float32Array(NR), rR = new Float32Array(NR), rn = 0;
  function ring(x, y, r) { var k = rn++ % NR; rX[k] = x; rY[k] = y; rL[k] = 1; rR[k] = r; }

  // ---------- level setup ----------
  function setup(L, opt) {
    opt = opt || {};
    var p = params(L), rnd = Art.rng(L * 7919 + 13), i, j, k;
    st.L = L; st.p = p; st.d = p.d; st.auto = !!opt.auto; st.demo = !!opt.demo;
    var lay = LAYOUTS[p.layout], cols = lay[0], rows = lay[1], gap = 84, m = 52;
    var bw = (W - 2 * m - (cols - 1) * gap) / cols, bh = (W - 2 * m - (rows - 1) * gap) / rows;
    blocks.length = 0; roads.length = 0;
    for (i = 0; i < cols; i++) for (j = 0; j < rows; j++) blocks.push({ x: m + i * (bw + gap), y: m + j * (bh + gap), w: bw, h: bh, c: (i + j) % 3 });
    for (i = 0; i < cols - 1; i++) roads.push({ x: m + (i + 1) * bw + i * gap, y: m, w: gap, h: W - 2 * m, hz: false });
    for (j = 0; j < rows - 1; j++) roads.push({ x: m, y: m + (j + 1) * bh + j * gap, w: W - 2 * m, h: gap, hz: true });
    // spawn points
    var sp = [[W / 2, W / 2], [170, 170], [W - 170, W - 170], [W - 170, 170], [170, W - 170]];
    // objects
    var n = 0, tot = 0, tries = 0, area = 0, cum = [];
    for (i = 0; i < blocks.length; i++) { area += blocks[i].w * blocks[i].h; cum.push(area); }
    function weights() { var s = 0, i; for (i = 0; i < 5; i++) s += p.wts[i]; return s; }
    var ws = weights();
    function place(cls, anywhere) {
      var list = tcls[p.d][cls]; while (!list.length && cls > 0) { cls--; list = tcls[p.d][cls]; }
      var ti = list[(rnd() * list.length) | 0], t = T[ti], r = t.a + rnd() * (t.b - t.a), x, y, rot = 0, a, b, q;
      if (anywhere) { a = rnd() * TAU; var dd = 90 + rnd() * 140; x = W / 2 + Math.cos(a) * dd; y = W / 2 + Math.sin(a) * dd; rot = rnd() * TAU; }
      else if (t.road && roads.length) {
        var rd = roads[(rnd() * roads.length) | 0], half = Math.max(0, gap / 2 - r * 0.58 - 3);
        if (rd.hz) { x = rd.x + 80 + rnd() * (rd.w - 160); y = rd.y + gap / 2 + (rnd() - .5) * 2 * half; rot = rnd() < .5 ? 0 : Math.PI; }
        else { y = rd.y + 80 + rnd() * (rd.h - 160); x = rd.x + gap / 2 + (rnd() - .5) * 2 * half; rot = rnd() < .5 ? Math.PI / 2 : -Math.PI / 2; }
      } else {
        var u = rnd() * area, bi = 0; while (cum[bi] < u) bi++; b = blocks[bi];
        var ins = r * 0.95 + 8; if (b.w < 2 * ins + 4 || b.h < 2 * ins + 4) return false;
        x = b.x + ins + rnd() * (b.w - 2 * ins); y = b.y + ins + rnd() * (b.h - 2 * ins); rot = rnd() * TAU;
      }
      for (q = 0; q < sp.length; q++) { var sx = x - sp[q][0], sy = y - sp[q][1]; if (sx * sx + sy * sy < (r + 62) * (r + 62)) return false; }
      for (q = 0; q < n; q++) { var o2 = O[q], ex = x - o2.x, ey = y - o2.y, rr = (r + o2.r) * 0.93; if (ex * ex + ey * ey < rr * rr) return false; }
      var o = O[n++]; o.x = x; o.y = y; o.r = r; o.rot = rot; o.ti = ti; o.vi = (rnd() * t.sp.length) | 0; o.m = r * r; o.state = 0; o.t = 0; o.h = 0; tot += o.m; return true;
    }
    var starters = 0; while (starters < 9 && tries++ < 200) if (place(starters < 5 ? 0 : 1, true)) starters++;
    tries = 0;
    while (n < p.n && tries++ < p.n * 12) {
      var u2 = rnd() * ws, cls = 0; while (cls < 4 && u2 > p.wts[cls]) { u2 -= p.wts[cls]; cls++; }
      place(cls, false);
    }
    st.no = n; st.total = tot; st.remain = n;
    // holes
    var nb = opt.rivals != null ? opt.rivals : p.rivals; st.nh = 1 + nb;
    for (i = 0; i < st.nh; i++) {
      var h = H[i]; h.spawnX = sp[i][0]; h.spawnY = sp[i][1];
      h.M = 0; h.score = 0; h.alive = true; h.vx = h.vy = 0; h.ix = h.iy = 0; h.pulse = 0; h.inv = 0; h.respT = 0; h.combo = 0; h.comboT = 0; h.tgt = null; h.tgtH = null; h.thinkT = 0; h.flee = 0; h.blink = 2 + Math.random() * 2; h.ex = 0; h.ey = 0;
      h.x = h.spawnX; h.y = h.spawnY;
      if (i === 0) {
        var up = opt.noup ? { size: 0, speed: 0, time: 0 } : S.up;
        h.R0 = BASE_R + 2.2 * up.size; h.spd = 1 + 0.06 * up.speed; h.ai = !!(opt.auto || opt.demo); h.eff = opt.eff || 1; h.noise = 0.1; h.sp = Art.skinSprites[opt.demo ? 0 : S.skin]; h.name = 'You'; st.upTime = up.time;
      } else {
        h.R0 = BASE_R + 1.5; h.spd = 1; h.ai = true; h.eff = 0.5 + Math.random() * 0.1; h.noise = 1.2; h.bi = (i - 1) % 4; h.sp = Art.botSprites[h.bi]; h.name = Art.BOTNAMES[h.bi];
      }
      h.R = h.Rt = h.R0;
    }
    st.t = 0; st.timeMax = p.time + 4 * (opt.noup ? 0 : S.up.time); st.left = st.timeMax; st.target = p.target; st.over = false; st.win = false;
    st.coinsF = 0; st.shake = 0; st.eaten = 0; st.hint = 0; st.hintObj = null; st.moved = 0; st.tutT = 0;
    camx = H[0].x; camy = H[0].y; camV = viewFor(H[0].R);
    if (!st.auto) Art.drawGround(ground, W, p.d, blocks, roads, L);
    pn = 0; for (i = 0; i < NP; i++) pL[i] = 0; for (i = 0; i < NT; i++) tL[i] = 0; for (i = 0; i < NR; i++) rL[i] = 0;
    return st;
  }
  function viewFor(R) { return Math.min(W * 0.95, 330 + R * 5.2); }

  // ---------- AI ----------
  function think(h) {
    var i, o, d, dx, dy, s, best = -1, bo = null, g, bh = null, fl = false, fx = 0, fy = 0;
    h.thinkT = 0.45 + Math.random() * 0.4;
    for (i = 0; i < st.nh; i++) {
      g = H[i]; if (g === h || !g.alive) continue;
      dx = g.x - h.x; dy = g.y - h.y; d = Math.sqrt(dx * dx + dy * dy);
      if (g.R > h.R * 1.25 && d < g.R + h.R + 170 && g.inv <= 0) { fl = true; fx -= dx / (d + 1); fy -= dy / (d + 1); }
    }
    if (fl) { h.flee = 1; var fm = Math.sqrt(fx * fx + fy * fy) + 0.001; h.tx = Math.max(60, Math.min(W - 60, h.x + fx / fm * 300)); h.ty = Math.max(60, Math.min(W - 60, h.y + fy / fm * 300)); h.tgt = null; h.tgtH = null; h.thinkT = 0.3; return; }
    h.flee = 0;
    for (i = 0; i < st.no; i++) {
      o = O[i]; if (o.state !== 0 || h.R <= o.r * 1.15 || (h !== H[0] && h.score > st.total * 0.12)) continue;
      dx = o.x - h.x; dy = o.y - h.y; d = Math.sqrt(dx * dx + dy * dy);
      s = o.m / (d + 60) * (1 + h.noise * (Math.random() - 0.5));
      if (s > best) { best = s; bo = o; }
    }
    for (i = 0; i < st.nh; i++) {
      g = H[i]; if (g === h || !g.alive || g.inv > 0 || h.R < g.R * 1.3) continue;
      dx = g.x - h.x; dy = g.y - h.y; d = Math.sqrt(dx * dx + dy * dy);
      if (d < 380) { s = (g.M * 0.3 + g.R * g.R) / (d + 60); if (s > best) { best = s; bh = g; bo = null; } }
    }
    h.tgt = bo; h.tgtH = bh;
    if (bo) { h.tx = bo.x; h.ty = bo.y; } else if (bh) { h.tx = bh.x; h.ty = bh.y; }
    else { h.tx = 100 + Math.random() * (W - 200); h.ty = 100 + Math.random() * (W - 200); }
  }
  function aiControl(h, dt) {
    h.thinkT -= dt;
    if (h.thinkT <= 0 || (h.tgt && h.tgt.state !== 0)) think(h);
    if (h.tgtH) { h.tx = h.tgtH.x; h.ty = h.tgtH.y; if (!h.tgtH.alive) h.thinkT = 0; }
    var dx = h.tx - h.x, dy = h.ty - h.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 4) { h.ix = h.iy = 0; if (!h.tgt && !h.tgtH) h.thinkT = 0; } else { h.ix = dx / d; h.iy = dy / d; }
  }

  // ---------- simulation ----------
  var inp = { on: false, id: -1, ax: 0, ay: 0, px: 0, py: 0, kx: 0, ky: 0 };
  function growR(h) { h.Rt = Math.min(RCAP, h.R0 + KGROW * Math.sqrt(h.M)); }
  function eatObj(h, o, hi) {
    o.state = 1; o.t = 0; o.h = hi; h.M += o.m; h.score += o.m; growR(h); st.remain--;
    if (hi === 0) {
      st.coinsF += o.r / 25; st.eaten++; h.combo++; h.comboT = 1.1; h.pulse = 1;
      if (!st.auto) {
        var big = o.r > 30;
        burst(h.x, h.y, big ? 14 : 5, -1, 150 + o.r * 2, big); if (!st.demo) Snd.eat(h.combo, big);
        if (big) { st.shake = Math.min(1, st.shake + 0.5); ring(h.x, h.y, h.R); }
        if (h.combo === 5 || h.combo === 10 || h.combo === 20 || h.combo === 40) ftext(h.x, h.y - h.R - 14, 'x' + h.combo + '!', '#ffe066', 1.5);
      }
    } else if (!st.auto) { h.pulse = 0.6; }
  }
  function step(dt) {
    var i, j, h, o, g, dx, dy, k, lim, lim2;
    st.t += dt; st.tutT += dt;
    if (!st.over) st.left -= dt;
    if (st.hint > 0) st.hint -= dt;
    for (i = 0; i < st.nh; i++) {
      h = H[i];
      if (!h.alive) { h.respT -= dt; if (h.respT <= 0) respawn(h); continue; }
      if (h.ai) aiControl(h, dt);
      else { var ix = inp.kx, iy = inp.ky; if (inp.on) { ix += (inp.px - inp.ax) / 55; iy += (inp.py - inp.ay) / 55; } var mg = Math.sqrt(ix * ix + iy * iy); if (mg < 0.12) { ix = iy = 0; } else if (mg > 1) { ix /= mg; iy /= mg; } h.ix = ix; h.iy = iy; }
      var sp = (230 + 1.05 * h.R) * h.spd * h.eff;
      k = Math.min(1, dt * 10);
      h.vx += (h.ix * sp - h.vx) * k; h.vy += (h.iy * sp - h.vy) * k;
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (h.x < 40) h.x = 40; else if (h.x > W - 40) h.x = W - 40; if (h.y < 40) h.y = 40; else if (h.y > W - 40) h.y = W - 40;
      h.R += (h.Rt - h.R) * Math.min(1, dt * 7);
      if (h.pulse > 0) h.pulse = Math.max(0, h.pulse - dt * 4);
      if (h.inv > 0) h.inv -= dt;
      if (h.comboT > 0) { h.comboT -= dt; if (h.comboT <= 0) h.combo = 0; }
      if (i === 0 && !st.auto) { st.moved += Math.abs(h.vx * dt) + Math.abs(h.vy * dt); h.blink -= dt; if (h.blink < -0.12) h.blink = 2 + Math.random() * 3; }
      var sv = Math.sqrt(h.vx * h.vx + h.vy * h.vy); if (sv > 20) { h.ex += (h.vx / sv - h.ex) * Math.min(1, dt * 8); h.ey += (h.vy / sv - h.ey) * Math.min(1, dt * 8); }
      // eat
      lim = h.R * 0.78; lim2 = lim * lim;
      for (j = 0; j < st.no; j++) {
        o = O[j]; if (o.state !== 0) continue;
        dx = o.x - h.x; if (dx > lim || dx < -lim) continue; dy = o.y - h.y; if (dy > lim || dy < -lim) continue;
        if (dx * dx + dy * dy < lim2 && h.R > o.r * 1.15 && (i === 0 || h.score < st.total * 0.12)) eatObj(h, o, i);
      }
    }
    // rivals eat each other
    for (i = 0; i < st.nh; i++) {
      h = H[i]; if (!h.alive || h.inv > 0) continue;
      for (j = 0; j < st.nh; j++) {
        if (i === j) continue; g = H[j]; if (!g.alive || g.inv > 0) continue;
        if (h.R > g.R * 1.25) { dx = g.x - h.x; dy = g.y - h.y; if (dx * dx + dy * dy < h.R * h.R * 0.45) holeEaten(h, g, j); }
      }
    }
    // falling objects
    for (j = 0; j < st.no; j++) {
      o = O[j]; if (o.state !== 1) continue;
      g = H[o.h]; o.t += dt / 0.42; k = Math.min(1, dt * 9); o.x += (g.x - o.x) * k; o.y += (g.y - o.y) * k;
      if (o.t >= 1) o.state = 2;
    }
    if (!st.auto) fx(dt);
    // end conditions
    if (!st.over) {
      var pct = H[0].score / st.total;
      if (pct >= st.target) finish(true);
      else if (st.left <= 0) { st.left = 0; finish(false); }
      else if (st.remain <= 0) finish(pct >= st.target * 0.98);
    }
  }
  function holeEaten(h, g, gi) {
    g.alive = false; g.respT = gi === 0 ? 1.1 : 4; h.M += g.M * 0.3 + 120; growR(h); h.pulse = 1;
    g.M *= gi === 0 ? 0.6 : 0.4; growR(g); g.R = g.R * 0.6 + g.R0 * 0.4 > g.Rt ? g.Rt : g.R;
    if (!st.auto) { burst(g.x, g.y, 26, -1, 260, true); ring(g.x, g.y, g.R * 1.5); if (gi === 0) { Snd.bump(); st.shake = 1; ftext(g.x, g.y - 30, 'Ouch!', '#ff8a8a', 1.5); } else { Snd.grow(); ftext(h.x, h.y - h.R - 14, 'Rival gobbled!', '#ffe066', 1.3); } }
  }
  function respawn(h) {
    h.alive = true; h.inv = 1.6; h.x = h.spawnX; h.y = h.spawnY; h.vx = h.vy = 0; h.R = h.Rt; h.tgt = null; h.tgtH = null; h.thinkT = 0;
    if (!st.auto) burst(h.x, h.y, 12, -1, 160, false);
  }
  function fx(dt) {
    var i;
    for (i = 0; i < NP; i++) { if (pL[i] > 0) { pL[i] -= dt; pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt; pVY[i] += 420 * dt; } }
    for (i = 0; i < NT; i++) { if (tL[i] > 0) { tL[i] -= dt * 0.9; tY[i] -= 46 * dt; } }
    for (i = 0; i < NR; i++) { if (rL[i] > 0) { rL[i] -= dt * 2.2; } }
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 2.5);
  }

  // ---------- finish / flow ----------
  var last = { stars: 0, coins: 0, pct: 0 };
  function finish(win) {
    st.over = true; st.win = win;
    if (st.auto || st.demo) return;
    if (st.mode !== 'play') return;
    st.mode = 'end'; Plat.gameplayStop(); inp.on = false; inp.kx = inp.ky = 0;
    var p = H[0].score / st.total; last.pct = p;
    if (win) {
      var tl = st.left / st.timeMax, stars = tl >= 0.4 ? 3 : tl >= 0.15 ? 2 : 1;
      last.stars = stars; last.coins = Math.round(st.coinsF) + stars * 10;
      S.coins += last.coins; if ((S.stars[st.L] || 0) < stars) S.stars[st.L] = stars;
      if (st.L >= S.lvl) S.lvl = st.L + 1; save();
      Snd.win(); burst(H[0].x, H[0].y, 60, -1, 380, true); try { Plat.happyTime(); } catch (e) {}
      setTimeout(showWin, 650);
    } else {
      last.stars = 0; last.coins = Math.round(st.coinsF * 0.5); S.coins += last.coins; save(); Snd.lose();
      setTimeout(showLose, 500);
    }
  }
  function beginPlay(L) {
    setup(L, {});
    st.mode = 'play'; S.plays++;
    hideOv(); $('hud').classList.remove('hide'); hudInit();
    Plat.gameplayStart();
  }
  function startDemo() {
    var L = 7 + ((Math.random() * 8) | 0);
    setup(L, { demo: true, eff: 1, noup: true });
    st.mode = 'menu';
  }

  // ---------- UI ----------
  var ov = $('ov');
  function hideOv() { ov.classList.add('hide'); ov.innerHTML = ''; }
  function showOv(html) { ov.innerHTML = html; ov.classList.remove('hide'); }
  function starSvg(on, cls) { return '<svg viewBox="0 0 24 24" class="' + (cls || '') + '"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="' + (on ? '#ffd23f' : '#6b5fa0') + '" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>'; }
  var ICO = {
    size: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#8b6fd1" stroke="#fff" stroke-width="2.5"/><circle cx="20" cy="20" r="11" fill="#0b0614"/><path d="M28 7l5 0 0 5M33 7l-6 6" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    speed: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#2f86e0" stroke="#fff" stroke-width="2.5"/><path d="M22 6L12 22h7l-2 12 11-17h-7z" fill="#ffd23f" stroke="#7a5a00" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    time: '<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="16" fill="#52e08a" stroke="#fff" stroke-width="2.5"/><path d="M20 11v10l7 4" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="16" y="2" width="8" height="4" rx="2" fill="#fff"/></svg>'
  };
  var UPS = [
    { k: 'size', name: 'Start Size', desc: 'Begin each round with a bigger hole', base: 40, mul: 1.5 },
    { k: 'speed', name: 'Speed', desc: 'Zoom around the city faster', base: 35, mul: 1.45 },
    { k: 'time', name: 'Extra Time', desc: '+4 seconds on every round', base: 30, mul: 1.42 }
  ];
  var UPMAX = 10;
  function upCost(u) { return Math.round(u.base * Math.pow(u.mul, S.up[u.k]) / 5) * 5; }
  function coinBar() { return '<div id="coinBar"><div class="pill"><i class="dot"></i>' + S.coins + '</div></div>'; }

  function showMenu() {
    st.mode = 'menu'; $('hud').classList.add('hide'); Plat.gameplayStop();
    showOv('<div class="card"><h1><b>Sinkhole</b><br><b>Sweep</b></h1><div class="sub">Swallow the city, one tiny thing at a time!</div>' + coinBar() +
      '<button class="btn" id="mPlay">PLAY &nbsp; Level ' + S.lvl + '</button>' +
      '<div class="row" style="margin-top:9px"><button class="btn b s" id="mUp" style="margin:0">Upgrades</button><button class="btn b s" id="mSk" style="margin:0">Themes</button><button class="btn b s" id="mLv" style="margin:0">Levels</button></div></div>');
    $('mPlay').onclick = function () { Snd.click(); beginPlay(S.lvl); };
    $('mUp').onclick = function () { Snd.click(); showShop('menu'); };
    $('mSk').onclick = function () { Snd.click(); showSkins('menu'); };
    $('mLv').onclick = function () { Snd.click(); showLevels(); };
  }
  function showShop(back) {
    var h = '<div class="card"><h2>Upgrades</h2>' + coinBar();
    for (var i = 0; i < UPS.length; i++) {
      var u = UPS[i], lv = S.up[u.k], pips = '';
      for (var p = 0; p < UPMAX; p++) pips += '<i class="' + (p < lv ? 'on' : '') + '"></i>';
      h += '<div class="up">' + ICO[u.k] + '<div class="t">' + u.name + '<small>' + u.desc + '</small><div class="pips">' + pips + '</div></div>' +
        (lv >= UPMAX ? '<button class="btn g s" disabled>MAX</button>' : '<button class="btn o s" data-u="' + i + '"' + (S.coins < upCost(u) ? ' disabled' : '') + '><i class="dot" style="display:inline-block;vertical-align:middle"></i> ' + upCost(u) + '</button>') + '</div>';
    }
    h += '<button class="btn o" id="sAd"><span class="tag">AD</span>Free coins +60</button><button class="btn" id="sBack">' + (back === 'end' ? 'Continue' : 'Back') + '</button></div>';
    showOv(h);
    var bs = ov.querySelectorAll('[data-u]');
    for (var b = 0; b < bs.length; b++) bs[b].onclick = function () { var u = UPS[+this.getAttribute('data-u')], c = upCost(u); if (S.coins >= c && S.up[u.k] < UPMAX) { S.coins -= c; S.up[u.k]++; save(); Snd.grow(); showShop(back); } };
    $('sAd').onclick = function () { Plat.showRewarded(function (ok) { if (ok) { S.coins += 60; save(); Snd.coin(); showShop(back); } }); };
    $('sBack').onclick = function () { Snd.click(); back === 'end' ? (last.stars ? showWin() : showLose()) : showMenu(); };
  }
  function showSkins(back) {
    var h = '<div class="card"><h2>Hole Themes</h2>' + coinBar() + '<div class="grid">';
    for (var i = 0; i < Art.SKINS.length; i++) {
      var s = Art.SKINS[i], own = S.own.indexOf(i) >= 0;
      h += '<div class="sk' + (S.skin === i ? ' sel' : '') + '"><canvas width="84" height="84" data-c="' + i + '"></canvas>' + s.name +
        (own ? '<button class="btn ' + (S.skin === i ? 'g' : '') + ' s" data-s="' + i + '">' + (S.skin === i ? 'Equipped' : 'Equip') + '</button>' : '<button class="btn o s" data-s="' + i + '"' + (S.coins < s.cost ? ' disabled' : '') + '>' + s.cost + '</button>') + '</div>';
    }
    h += '</div><button class="btn" id="kBack">Back</button></div>';
    showOv(h);
    var cs = ov.querySelectorAll('canvas');
    for (var c = 0; c < cs.length; c++) { var g = cs[c].getContext('2d'); g.drawImage(Art.skinSprites[+cs[c].getAttribute('data-c')], 0, 0, 84, 84); }
    var bs = ov.querySelectorAll('[data-s]');
    for (var b = 0; b < bs.length; b++) bs[b].onclick = function () {
      var i = +this.getAttribute('data-s'), s = Art.SKINS[i];
      if (S.own.indexOf(i) < 0) { if (S.coins < s.cost) return; S.coins -= s.cost; S.own.push(i); Snd.grow(); }
      S.skin = i; save(); Snd.click(); showSkins(back);
    };
    $('kBack').onclick = function () { Snd.click(); showMenu(); };
  }
  function showLevels() {
    var top = Math.max(60, S.lvl + 9), h = '<div class="card"><h2>Levels</h2><div class="lv">';
    for (var i = 1; i <= top; i++) {
      var s = S.stars[i] || 0, lk = i > S.lvl;
      h += '<button data-l="' + i + '"' + (lk ? ' disabled' : '') + (i === S.lvl ? ' class="cur"' : '') + '>' + (lk ? '&#128274;' : i) + '<small>' + (s ? '&#9733;'.repeat(s) : '') + '</small></button>';
    }
    h += '</div><button class="btn" id="lBack">Back</button></div>';
    showOv(h);
    var bs = ov.querySelectorAll('[data-l]');
    for (var b = 0; b < bs.length; b++) bs[b].onclick = function () { Snd.click(); beginPlay(+this.getAttribute('data-l')); };
    $('lBack').onclick = function () { Snd.click(); showMenu(); };
    var cur = ov.querySelector('.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
  }
  var wonDouble = false;
  function showWin() {
    wonDouble = false;
    var pc = Math.round(last.pct * 100), nm = Art.DIST[st.d].name;
    showOv('<div class="card"><h2>' + nm + ' cleared!</h2><div class="stars">' + starSvg(last.stars > 0, '') + starSvg(last.stars > 1, '') + starSvg(last.stars > 2, '') + '</div>' +
      '<div class="stat">Swallowed ' + pc + '%</div><div class="stat"><i class="dot" style="display:inline-block;vertical-align:middle"></i> +<span id="wC">' + last.coins + '</span> coins</div>' +
      '<button class="btn" id="wNext">Next level</button><button class="btn o" id="wAd"><span class="tag">AD</span>Double coins</button>' +
      '<div class="row" style="margin-top:9px"><button class="btn b s" id="wUp" style="margin:0">Upgrades</button><button class="btn g s" id="wHome" style="margin:0">Home</button></div></div>');
    var sv = ov.querySelectorAll('.stars svg');
    for (var i = 0; i < last.stars; i++) (function (el, d) { setTimeout(function () { el.setAttribute('class', 'on'); Snd.coin(); }, 250 + d * 300); })(sv[i], i);
    $('wNext').onclick = function () { Snd.click(); var n = st.L + 1; if (n % 3 === 1 && n > 3) { Plat.gameplayStop(); Plat.showMidgame(function () { beginPlay(n); }); } else beginPlay(n); };
    $('wAd').onclick = function () { Plat.showRewarded(function (ok) { if (ok && !wonDouble) { wonDouble = true; S.coins += last.coins; save(); $('wC').textContent = last.coins * 2; Snd.coin(); $('wAd').disabled = true; } }); };
    $('wUp').onclick = function () { Snd.click(); showShop('end'); };
    $('wHome').onclick = function () { Snd.click(); startDemo(); showMenu(); };
  }
  function showLose() {
    var pc = Math.round(last.pct * 100), need = Math.round(st.target * 100);
    showOv('<div class="card"><h2>Time\'s up!</h2><div class="sub">You swallowed ' + pc + '% &mdash; the goal is ' + need + '%</div><div class="stat"><i class="dot" style="display:inline-block;vertical-align:middle"></i> +' + last.coins + ' coins</div>' +
      '<button class="btn" id="lRetry">Try again</button><button class="btn o" id="lAd"><span class="tag">AD</span>+15 seconds</button>' +
      '<div class="row" style="margin-top:9px"><button class="btn b s" id="lUp" style="margin:0">Upgrades</button><button class="btn g s" id="lHome" style="margin:0">Home</button></div></div>');
    $('lRetry').onclick = function () { Snd.click(); beginPlay(st.L); };
    $('lAd').onclick = function () {
      Plat.showRewarded(function (ok) { if (ok) { st.left = 15; st.over = false; st.mode = 'play'; hideOv(); Plat.gameplayStart(); } });
    };
    $('lUp').onclick = function () { Snd.click(); showShop('end'); };
    $('lHome').onclick = function () { Snd.click(); startDemo(); showMenu(); };
  }
  function pause() {
    if (st.mode !== 'play') return;
    st.mode = 'pause'; Plat.gameplayStop(); inp.on = false; inp.kx = inp.ky = 0;
    showOv('<div class="card"><h2>Paused</h2><button class="btn" id="pRes">Resume</button><button class="btn b" id="pRe">Restart level</button><button class="btn g" id="pHome">Home</button></div>');
    $('pRes').onclick = resume;
    $('pRe').onclick = function () { beginPlay(st.L); };
    $('pHome').onclick = function () { startDemo(); showMenu(); };
  }
  function resume() { if (st.mode !== 'pause') return; st.mode = 'play'; hideOv(); Plat.gameplayStart(); }

  // HUD
  var hc = { pct: -1, time: -1, coin: -1, riv: '' };
  var ICO_SND = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9z" fill="#fff"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  var ICO_MUTE = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9z" fill="#fff"/><path d="M16 9l6 6M22 9l-6 6" stroke="#ff8a8a" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function muteIcon() { $('bMute').innerHTML = S.mute ? ICO_MUTE : ICO_SND; }
  function hudInit() {
    hc.pct = hc.time = hc.coin = -1; hc.riv = '';
    $('hLv').textContent = 'Lv ' + st.L; $('hMark').style.left = 'calc(' + (st.target * 100).toFixed(1) + '% - 2px)'; muteIcon();
    // progress bar maps 0..100% of the level; target mark shows goal
    $('bHint').classList.remove('hide');
  }
  function hudUpdate() {
    var p = H[0].score / st.total, pi = Math.round(p * 100);
    if (pi !== hc.pct) { hc.pct = pi; $('hPct').textContent = pi + '%'; $('hFill').style.width = Math.min(100, p * 100).toFixed(1) + '%'; }
    var t = Math.max(0, Math.ceil(st.left));
    if (t !== hc.time) { hc.time = t; var e = $('hTime'); e.textContent = Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60); if (t <= 10) e.classList.add('warn'); else e.classList.remove('warn'); }
    var c = S.coins + Math.round(st.coinsF); if (c !== hc.coin) { hc.coin = c; $('hCoin').textContent = c; }
    if (st.nh > 1) {
      var s = '';
      for (var i = 1; i < st.nh; i++) s += '<span><i style="background:' + Art.BOTSKIN[H[i].bi].rim + '"></i>' + H[i].name + ' ' + Math.round(H[i].score / st.total * 100) + '%</span>';
      if (s !== hc.riv) { hc.riv = s; $('hRiv').innerHTML = s; }
    } else if (hc.riv) { hc.riv = ''; $('hRiv').innerHTML = ''; }
  }

  // ---------- input ----------
  cv.addEventListener('pointerdown', function (e) {
    Snd.unlock();
    if (st.mode !== 'play' || inp.on) return;
    inp.on = true; inp.id = e.pointerId; inp.ax = inp.px = e.clientX; inp.ay = inp.py = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!inp.on || e.pointerId !== inp.id) return;
    inp.px = e.clientX; inp.py = e.clientY;
    var dx = inp.px - inp.ax, dy = inp.py - inp.ay, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 80) { inp.ax = inp.px - dx / d * 80; inp.ay = inp.py - dy / d * 80; }
    e.preventDefault();
  });
  function up(e) { if (e.pointerId === inp.id) { inp.on = false; inp.id = -1; } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  var keys = {};
  function keyUpd() { inp.kx = (keys.ArrowRight || keys.d || keys.D ? 1 : 0) - (keys.ArrowLeft || keys.a || keys.A ? 1 : 0); inp.ky = (keys.ArrowDown || keys.s || keys.S ? 1 : 0) - (keys.ArrowUp || keys.w || keys.W ? 1 : 0); }
  window.addEventListener('keydown', function (e) {
    keys[e.key] = true; keyUpd(); Snd.unlock();
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { st.mode === 'play' ? pause() : resume(); }
    if (e.key === 'm' || e.key === 'M') toggleMute();
    if (e.key.indexOf('Arrow') === 0 && st.mode === 'play') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key] = false; keyUpd(); });
  window.addEventListener('blur', function () { keys = {}; keyUpd(); inp.on = false; if (st.mode === 'play') pause(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && st.mode === 'play') pause(); });
  function toggleMute() { S.mute = S.mute ? 0 : 1; Snd.setMute(S.mute); save(); muteIcon(); Snd.click(); }
  $('bMute').onclick = toggleMute; $('bPause').onclick = function () { Snd.click(); pause(); };
  $('bHint').onclick = function () {
    if (st.mode !== 'play') return;
    Plat.showRewarded(function (ok) { if (ok) { st.hint = 10; st.hintObj = null; toast('Follow the arrow!'); } });
  };
  function toast(msg) { var e = document.createElement('div'); e.id = 'toast'; e.textContent = msg; document.body.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1800); }

  // ---------- render ----------
  var tmpA = 0;
  function render(dt) {
    var h0 = H[0], i, j, o, h, e, f, s;
    // camera
    var tv = viewFor(h0.R); camV += (tv - camV) * Math.min(1, dt * 3);
    sc = Math.min(cw, ch) / camV;
    var vw = cw / sc, vh = ch / sc;
    var fx0 = h0.x, fy0 = h0.y;
    camx += (fx0 - camx) * Math.min(1, dt * 5); camy += (fy0 - camy) * Math.min(1, dt * 5);
    var cxm = camx, cym = camy;
    if (vw < W) cxm = Math.max(vw / 2, Math.min(W - vw / 2, camx)); else cxm = W / 2;
    if (vh < W) cym = Math.max(vh / 2, Math.min(W - vh / 2, camy)); else cym = W / 2;
    if (st.shake > 0) { cxm += (Math.random() - .5) * st.shake * 10; cym += (Math.random() - .5) * st.shake * 10; }
    var ox = cw / 2 - cxm * sc, oy = ch / 2 - cym * sc;
    var x0 = cxm - vw / 2 - 70, x1 = cxm + vw / 2 + 70, y0 = cym - vh / 2 - 70, y1 = cym + vh / 2 + 70;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = Art.DIST[st.d].out; cx.fillRect(0, 0, cw, ch);
    cx.setTransform(sc, 0, 0, sc, ox, oy); cx.drawImage(ground, 0, 0, W, W);
    // holes (ground level)
    for (i = 0; i < st.nh; i++) { h = H[i]; if (h.alive) drawHole(h, ox, oy, i === 0); }
    // shadows
    cx.fillStyle = 'rgba(30,10,60,.22)';
    for (j = 0; j < st.no; j++) {
      o = O[j]; if (o.state !== 0 || o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
      var tt = T[o.ti], c = Math.cos(o.rot), sn = Math.sin(o.rot), r = o.r * sc;
      cx.setTransform(c * r, sn * r, -sn * r, c * r, o.x * sc + ox + o.r * 0.1 * sc, o.y * sc + oy + o.r * 0.16 * sc);
      cx.beginPath(); cx.ellipse(0, 0, tt.sh[0], tt.sh[1], 0, 0, TAU); cx.fill();
    }
    // objects
    for (j = 0; j < st.no; j++) {
      o = O[j]; if (o.state !== 0 || o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
      var c2 = Math.cos(o.rot), s2 = Math.sin(o.rot), r2 = o.r * sc;
      cx.setTransform(c2 * r2, s2 * r2, -s2 * r2, c2 * r2, o.x * sc + ox, o.y * sc + oy);
      cx.drawImage(T[o.ti].sp[o.vi], -1.3, -1.3, 2.6, 2.6);
    }
    // falling objects (clipped to hole)
    for (j = 0; j < st.no; j++) {
      o = O[j]; if (o.state !== 1) continue;
      h = H[o.h]; t = o.t;
      var t = o.t, k = 1 - t * 0.88, rot = o.rot + t * 2.4 * (j & 1 ? 1 : -1), c3 = Math.cos(rot), s3 = Math.sin(rot), r3 = o.r * sc * k, sq = 1 - t * 0.35;
      var clip = t > 0.25;
      if (clip) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.beginPath(); cx.arc(h.x * sc + ox, h.y * sc + oy, h.R * 0.98 * sc, 0, TAU); cx.clip(); }
      cx.globalAlpha = 1 - t * 0.5;
      cx.setTransform(c3 * r3, s3 * r3 * sq, -s3 * r3, c3 * r3 * sq, o.x * sc + ox, (o.y + t * 6) * sc + oy);
      cx.drawImage(T[o.ti].sp[o.vi], -1.3, -1.3, 2.6, 2.6);
      cx.globalAlpha = 1;
      if (clip) cx.restore();
    }
    // eyes of holes (on top, local)
    for (i = 0; i < st.nh; i++) { h = H[i]; if (h.alive) drawEyes(h, ox, oy); }
    // world-space fx
    cx.setTransform(sc, 0, 0, sc, ox, oy);
    for (i = 0; i < NP; i++) {
      if (pL[i] <= 0) continue;
      cx.globalAlpha = Math.min(1, pL[i] / pM[i] * 1.5); cx.fillStyle = PAL[pC[i]];
      f = pS[i]; cx.fillRect(pX[i] - f / 2, pY[i] - f / 2, f, f);
    }
    cx.globalAlpha = 1;
    for (i = 0; i < NR; i++) {
      if (rL[i] <= 0) continue;
      cx.globalAlpha = rL[i] * 0.7; cx.strokeStyle = '#fff'; cx.lineWidth = 5 * rL[i] + 1;
      cx.beginPath(); cx.arc(rX[i], rY[i], rR[i] * (1.1 + (1 - rL[i]) * 1.3), 0, TAU); cx.stroke();
    }
    cx.globalAlpha = 1; cx.textAlign = 'center'; cx.lineJoin = 'round';
    for (i = 0; i < NT; i++) {
      if (tL[i] <= 0) continue;
      s = (18 + 8 * tS[i]) * (1 + (1 - Math.min(1, tL[i] * 3)) * 0) ; cx.font = '900 ' + s + 'px "Trebuchet MS",Arial,sans-serif';
      cx.globalAlpha = Math.min(1, tL[i] * 2); cx.lineWidth = 5; cx.strokeStyle = '#3d2b56'; cx.strokeText(tTxt[i], tX[i], tY[i]); cx.fillStyle = tCol[i]; cx.fillText(tTxt[i], tX[i], tY[i]);
    }
    cx.globalAlpha = 1;
    // hint arrow
    if (st.hint > 0 && st.mode === 'play') drawHint(ox, oy);
    // screen-space overlays
    cx.setTransform(1, 0, 0, 1, 0, 0);
    if (st.mode === 'play') {
      if (inp.on) {
        var ar = 46 * dpr; cx.globalAlpha = .45; cx.strokeStyle = '#fff'; cx.lineWidth = 4 * dpr;
        cx.beginPath(); cx.arc(inp.ax * dpr, inp.ay * dpr, ar, 0, TAU); cx.stroke();
        cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(inp.px * dpr, inp.py * dpr, 15 * dpr, 0, TAU); cx.fill(); cx.globalAlpha = 1;
      }
      if (!S.tutDone && !st.auto && st.moved < 220 && st.L <= 2) {
        var a = Math.sin(st.tutT * 5) * 0.5 + 0.5, fs2 = Math.max(16, Math.min(cw, ch) * 0.05);
        cx.textAlign = 'center'; cx.font = '900 ' + fs2 + 'px "Trebuchet MS",Arial,sans-serif'; cx.lineWidth = fs2 * 0.25; cx.strokeStyle = '#3d2b56'; cx.fillStyle = '#fff';
        var ty = ch * 0.8; cx.strokeText('Drag to move the hole!', cw / 2, ty); cx.fillText('Drag to move the hole!', cw / 2, ty);
        cx.globalAlpha = 0.5 + a * 0.5; cx.font = '900 ' + fs2 * 0.78 + 'px "Trebuchet MS",Arial,sans-serif';
        cx.strokeText('Swallow small things to grow', cw / 2, ty + fs2 * 1.2); cx.fillText('Swallow small things to grow', cw / 2, ty + fs2 * 1.2); cx.globalAlpha = 1;
      } else if (st.moved >= 220) S.tutDone = 1;
    }
  }
  function drawHole(h, ox, oy, me) {
    var R = h.R * (1 + h.pulse * 0.16), r = R * sc;
    cx.globalAlpha = h.inv > 0 && ((st.t * 12) | 0) % 2 ? 0.45 : 1;
    cx.setTransform(r, 0, 0, r, h.x * sc + ox, h.y * sc + oy);
    cx.drawImage(h.sp, -1.3, -1.3, 2.6, 2.6);
    cx.globalAlpha = 1;
  }
  function drawEyes(h, ox, oy) {
    var R = h.R * (1 + h.pulse * 0.16), r = R * sc, bl = h.blink < 0 ? 0.15 : 1;
    cx.globalAlpha = h.inv > 0 && ((st.t * 12) | 0) % 2 ? 0.45 : 1;
    cx.setTransform(r, 0, 0, r, h.x * sc + ox, h.y * sc + oy);
    var ex = h.ex * 0.1, ey = h.ey * 0.07 - 0.1, big = h.pulse > 0.3 ? 1.25 : 1;
    for (var s = -1; s <= 1; s += 2) {
      var X = s * 0.27 + ex, Y = ey - 0.02;
      cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(X, Y, 0.17 * big, 0.2 * bl * big, 0, 0, TAU); cx.fill();
      if (bl > 0.5) { cx.fillStyle = '#2b1b3d'; cx.beginPath(); cx.arc(X + h.ex * 0.06, Y + h.ey * 0.07 + 0.02, 0.085, 0, TAU); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(X + h.ex * 0.06 + 0.03, Y + h.ey * 0.07 - 0.02, 0.028, 0, TAU); cx.fill(); }
    }
    if (h.pulse > 0.25) { cx.fillStyle = '#ff6b8a'; cx.beginPath(); cx.ellipse(0, 0.28 + ey * 0.3, 0.2, 0.12 + h.pulse * 0.12, 0, 0, Math.PI); cx.fill(); }
    cx.globalAlpha = 1;
  }
  var hintT = 0;
  function drawHint(ox, oy) {
    var h = H[0];
    hintT -= 1; if (!st.hintObj || st.hintObj.state !== 0 || hintT < 0) {
      hintT = 20; var best = -1, bo = null, i, o, dx, dy, d, s;
      for (i = 0; i < st.no; i++) { o = O[i]; if (o.state !== 0 || h.R <= o.r * 1.15) continue; dx = o.x - h.x; dy = o.y - h.y; d = Math.sqrt(dx * dx + dy * dy); s = o.m / (d + 60); if (s > best) { best = s; bo = o; } }
      st.hintObj = bo;
    }
    var o2 = st.hintObj; if (!o2) return;
    var pulse = 1 + Math.sin(st.t * 8) * 0.12;
    cx.strokeStyle = '#ffd23f'; cx.lineWidth = 5; cx.beginPath(); cx.arc(o2.x, o2.y, (o2.r + 10) * pulse, 0, TAU); cx.stroke();
    var dx2 = o2.x - h.x, dy2 = o2.y - h.y, dd = Math.sqrt(dx2 * dx2 + dy2 * dy2) + 0.001;
    if (dd > h.R + 40) {
      var ux = dx2 / dd, uy = dy2 / dd, d0 = h.R * 1.25 + 24 + Math.sin(st.t * 8) * 6;
      var px = h.x + ux * d0, py = h.y + uy * d0;
      cx.fillStyle = '#ffd23f'; cx.strokeStyle = '#3d2b56'; cx.lineWidth = 4; cx.beginPath();
      cx.moveTo(px + ux * 22, py + uy * 22); cx.lineTo(px - ux * 10 - uy * 16, py - uy * 10 + ux * 16); cx.lineTo(px - ux * 10 + uy * 16, py - uy * 10 - ux * 16); cx.closePath(); cx.stroke(); cx.fill();
    }
  }

  // ---------- main loop ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(2, Math.round(window.innerWidth * dpr)); ch = Math.max(2, Math.round(window.innerHeight * dpr));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  }
  window.addEventListener('resize', resize);
  var acc = 0, lastT = 0, hudT = 0, paused = false;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    if (Plat.adActive) return;
    if (st.mode === 'play' || st.mode === 'menu') {
      acc += dt; var n = 0;
      while (acc >= 1 / 60 && n < 4) { step(1 / 60); acc -= 1 / 60; n++; } if (acc > 0.1) acc = 0;
      if (st.mode === 'menu' && st.over) startDemo();
    } else if (st.mode === 'end') { fx(dt); }
    render(dt);
    if (st.mode === 'play') { hudT -= dt; if (hudT <= 0) { hudT = 0.1; hudUpdate(); } }
  }

  // ---------- debug / test hooks ----------
  function autoRun(L, eff, rivals) {
    setup(L, { auto: true, eff: eff || 0.85, noup: true, rivals: rivals });
    var n = 0; while (!st.over && n < 30000) { step(1 / 30); n++; }
    return { L: L, win: st.win, pct: +(H[0].score / st.total).toFixed(3), target: +st.target.toFixed(3), t: +st.t.toFixed(1), tmax: +st.timeMax.toFixed(1), R: +H[0].R.toFixed(1), objs: st.no, rivals: st.nh - 1, rivPct: H.slice(1, st.nh).map(function (h) { return +(h.score / st.total).toFixed(2); }) };
  }
  window.G = {
    st: st, S: S, H: H, O: O, autoRun: autoRun, setup: setup, step: step, params: params,
    play: function (L) { beginPlay(L); },
    demoWin: function () { H[0].ai = true; H[0].eff = 1.4; },
    menu: showMenu, shop: function () { showShop('menu'); }, skins: function () { showSkins('menu'); }, levels: showLevels,
    force: function (win) { st.mode = 'play'; if (win) { H[0].score = st.total * st.target * 1.01; } else { st.left = 0.01; } },
    dir: function () { var h = H[0]; think(h); return [h.tx - h.x, h.ty - h.y]; },
    giveCoins: function (n) { S.coins += n; save(); }
  };

  // ---------- boot ----------
  resize();
  Snd.setMute(S.mute);
  Plat.loadingStart && Plat.loadingStart();
  Art.build();
  Plat.init(function () {
    startDemo(); showMenu(); lastT = performance.now(); requestAnimationFrame(frame);
    Plat.loadingStop && Plat.loadingStop();
  });
})();
