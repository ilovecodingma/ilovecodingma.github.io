/* game.js - Shelf Pop: scenes, input, rendering, progression. */
(function () {
  'use strict';
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var FONT = '"Trebuchet MS","Segoe UI",Verdana,Arial,sans-serif';
  var W = 800, H = 450, DPR = 1, u = 1;
  var SAVEKEY = 'shelfpop_v1';
  var save = { lvl: 1, stars: {}, coins: 0, theme: 0, owned: [1, 0, 0, 0], mute: 0 };
  function loadSave() { try { var s = localStorage.getItem(SAVEKEY); if (s) { var o = JSON.parse(s); for (var k in o) save[k] = o[k]; } } catch (e) {} }
  function saveNow() { try { localStorage.setItem(SAVEKEY, JSON.stringify(save)); } catch (e) {} }
  var P = window.Platform, A = window.Art, Lv = window.Levels, Snd = window.Snd;
  var TAU = Math.PI * 2;
  var COLS = ['#ff6b8b', '#ffcb3d', '#4ad1a5', '#5aa9ff', '#b67cff', '#ff9a4a'];

  /* ---------- state ---------- */
  var scene = 'title', overlay = null, ovT = 0, phase = 'play';
  var L = null, shelves = [], theme = A.themes[0];
  var moves = 0, curLimit = 0, timeLeft = 0, late = false, selected = -1, drag = null, hint = null, idle = 0;
  var freeHint = 1, freeShuf = 1, combo = 0, comboT = 0, winT = 0, failT = 0, stuckT = 0, stars = 0, reward = 0, doubled = false;
  var clock = 0, shakeT = 0, toast = '', toastT = 0, pressId = '', lvPage = 0, adBusy = false, winCount = 0, hintMsg = 0;
  var slX = [], slY = [], shR = [], sSize = 60;
  var ptr = { x: 0, y: 0, down: false };

  /* ---------- pools ---------- */
  var PN = 320, pX = new Float32Array(PN), pY = new Float32Array(PN), pVX = new Float32Array(PN), pVY = new Float32Array(PN),
    pL = new Float32Array(PN), pM = new Float32Array(PN), pS = new Float32Array(PN), pR = new Float32Array(PN), pC = new Uint8Array(PN), pK = new Uint8Array(PN);
  var pNext = 0;
  function burst(x, y, n, spread, size, k) {
    for (var i = 0; i < n; i++) {
      var q = pNext; pNext = (pNext + 1) % PN;
      var a = Math.random() * TAU, v = (0.35 + Math.random()) * spread;
      pX[q] = x; pY[q] = y; pVX[q] = Math.cos(a) * v; pVY[q] = Math.sin(a) * v - spread * 0.35; pL[q] = pM[q] = 0.5 + Math.random() * 0.5;
      pS[q] = size * (0.6 + Math.random() * 0.7); pR[q] = Math.random() * TAU; pC[q] = (Math.random() * COLS.length) | 0; pK[q] = k === undefined ? (i % 3) : k;
    }
  }
  var FN = 10, fT = new Float32Array(FN), fX = new Float32Array(FN), fY = new Float32Array(FN), fV = new Float32Array(FN), fTy = new Int8Array(FN), fS = new Float32Array(FN), fStr = [], fCol = [], fOn = new Uint8Array(FN), fNext = 0;
  function floatText(x, y, str, col, size) {
    var q = fNext; fNext = (fNext + 1) % FN; fOn[q] = 1; fT[q] = 0; fX[q] = x; fY[q] = y; fStr[q] = str; fCol[q] = col; fS[q] = size;
  }
  var DN = 14, dT = new Float32Array(DN), dX = new Float32Array(DN), dY = new Float32Array(DN), dTy = new Int8Array(DN), dR = new Float32Array(DN), dOn = new Uint8Array(DN), dNext = 0;
  var rings = [], rgN = 6, rgT = new Float32Array(rgN), rgX = new Float32Array(rgN), rgY = new Float32Array(rgN), rgNext = 0;

  /* ---------- items ---------- */
  function mkItem(t) { return { t: t, x: 0, y: 0, sc: 0, sq: 0, sqT: 9, sqA: 1, fly: 0, drag: false, dl: 0, rot: 0, wob: 0 }; }
  function tgt(id, idx) { // writes target to tX,tY,tS
    tS = 1; tX = slX[id]; tY = slY[id];
    if (idx >= 1) { tY -= 0.28 * sSize; tS = idx === 1 ? 0.78 : 0.7; }
  }
  var tX = 0, tY = 0, tS = 1;

  function startLevel(n) {
    n = Math.max(1, n | 0);
    L = Lv.get(n);
    shelves = [];
    for (var s = 0; s < L.S; s++) shelves.push({ slots: [[], [], []], clearT: 0, shake: 0, flash: 0 });
    for (var i = 0; i < 3 * L.S; i++) {
      var st = L.stacks[i], dst = shelves[(i / 3) | 0].slots[i % 3];
      for (var k = 0; k < st.length; k++) dst.push(mkItem(st[k]));
    }
    layout();
    for (var id = 0; id < 3 * L.S; id++) {
      var stack = shelves[(id / 3) | 0].slots[id % 3];
      for (var q = 0; q < stack.length; q++) {
        var it = stack[q]; tgt(id, q);
        it.x = tX; it.y = tY - sSize * (q === 0 ? 1.4 : 0.4); it.sc = q < 2 ? 0.01 : tS; it.dl = Math.random() * 0.25;
      }
    }
    moves = 0; curLimit = L.limit; timeLeft = L.time; late = false; selected = -1; drag = null; hint = null; idle = 0;
    freeHint = 1; freeShuf = 1; combo = 0; phase = 'play'; overlay = null; winT = failT = stuckT = 0; doubled = false; hintMsg = 0;
    scene = 'game'; clock0 = clock;
    toast = L.n === 1 ? 'Tap an item, then tap an empty spot. Group 3 alike!' : L.n === 3 ? 'Clear the front items to reveal the ones behind!' :
      (curLimit && L.n === 12) ? 'Careful - moves are limited on this one!' : (L.time && L.n === 20) ? 'Timed level - finish fast for 3 stars!' : '';
    toastT = toast ? 6 : 0;
    P.gameplayStart();
  }
  var clock0 = 0;

  /* ---------- layout ---------- */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth || 800; H = window.innerHeight || 450;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    u = Math.max(0.78, Math.min(1.25, Math.min(W, H * 0.62) / 390));
    bgDirty = true;
    if (L) layout();
  }
  function layout() {
    var hudH = 104 * u, botH = 100 * u, pad = 12 * u;
    var bx = pad, by = hudH, bw = W - pad * 2, bh = H - hudH - botH, S = L.S, best = 0, bc = 1, c;
    for (c = 1; c <= S; c++) {
      var r = Math.ceil(S / c);
      var s = Math.min(bw / (c * 3.55 + (c - 1) * 0.3), bh / (r * 1.6 + (r - 1) * 0.5));
      if (s > best + 0.01) { best = s; bc = c; }
    }
    sSize = Math.min(best, 104 * u);
    var cols = bc, rows = Math.ceil(S / cols), s0 = sSize;
    var gw = cols * 3.55 * s0 + (cols - 1) * 0.3 * s0, gh = rows * 1.6 * s0 + (rows - 1) * 0.5 * s0;
    var ox = bx + (bw - gw) / 2, oy = by + (bh - gh) / 2;
    shR.length = 0;
    for (var i = 0; i < S; i++) {
      var row = (i / cols) | 0, col = i % cols, inRow = row === rows - 1 ? S - (rows - 1) * cols : cols;
      var off = (cols - inRow) * (3.85 * s0) / 2;
      var sx = ox + off + col * 3.85 * s0, sy = oy + row * 2.1 * s0;
      shR.push({ x: sx, y: sy, w: 3.55 * s0, h: 1.6 * s0 });
      for (var j = 0; j < 3; j++) { slX[i * 3 + j] = sx + (0.625 + j * 1.15) * s0; slY[i * 3 + j] = sy + 0.8 * s0; }
    }
  }

  /* ---------- game logic ---------- */
  function canPick(id) { var sh = shelves[(id / 3) | 0]; return phase === 'play' && sh.clearT <= 0 && sh.slots[id % 3].length > 0; }
  function canDrop(id) { var sh = shelves[(id / 3) | 0]; return phase === 'play' && sh.clearT <= 0 && sh.slots[id % 3].length === 0; }
  function stackOf(id) { return shelves[(id / 3) | 0].slots[id % 3]; }
  function checkTriple(si, delay) {
    var sh = shelves[si], a = sh.slots[0], b = sh.slots[1], c = sh.slots[2];
    if (sh.clearT > 0 || !a.length || !b.length || !c.length) return;
    if (a[0].t === b[0].t && b[0].t === c[0].t) sh.clearT = delay;
  }
  function doMove(a, b) {
    if (!canPick(a) || !canDrop(b) || a === b) return false;
    var sa = stackOf(a), it = sa.shift();
    stackOf(b).push(it);
    it.fly = 0.3; it.sqT = 0; it.sqA = 1; it.drag = false;
    moves++; hint = null; idle = 0; selected = -1;
    Snd.drop();
    var si = (b / 3) | 0, sj = (a / 3) | 0;
    checkTriple(si, 0.22);
    if (sj !== si) checkTriple(sj, 0.3);
    else checkTriple(sj, 0.3);
    var nx = sa[0]; if (nx) { nx.sqT = 0; nx.sqA = 0.6; }
    toastT = Math.min(toastT, 0.6);
    return true;
  }
  function doClear(si) {
    var sh = shelves[si], r = shR[si];
    combo = comboT > 0 ? combo + 1 : 1; comboT = 2.2;
    for (var j = 0; j < 3; j++) {
      var it = sh.slots[j].shift();
      var q = dNext; dNext = (dNext + 1) % DN; dOn[q] = 1; dT[q] = 0; dX[q] = it.x; dY[q] = it.y; dTy[q] = it.t; dR[q] = (j - 1) * 0.35;
      burst(it.x, it.y, 9, 220 * u, 6 * u);
      var nx = sh.slots[j][0]; if (nx) { nx.sqT = 0; nx.sqA = 0.8; }
    }
    sh.flash = 1; rgNext = (rgNext + 1) % rgN; rgT[rgNext] = 0; rgX[rgNext] = r.x + r.w / 2; rgY[rgNext] = r.y + r.h * 0.5;
    burst(r.x + r.w / 2, r.y + r.h / 2, 18, 300 * u, 7 * u, 1);
    Snd.clear(combo - 1); shakeT = 0.18;
    var gain = 1 + (combo > 1 ? 1 : 0); save.coins += gain; saveNow();
    var words = ['', 'Nice!', 'Great!', 'Super!', 'Wow!!', 'Amazing!'];
    floatText(r.x + r.w / 2, r.y - 4 * u, combo > 1 ? words[Math.min(combo, 5)] + ' x' + combo : '+' + gain, combo > 1 ? '#ff5e8a' : '#ffb400', (combo > 1 ? 30 : 24) * u);
    checkTriple(si, 0.3);
  }
  function itemsLeft() { var n = 0; for (var s = 0; s < shelves.length; s++) for (var j = 0; j < 3; j++) n += shelves[s].slots[j].length; return n; }
  function pending() { for (var s = 0; s < shelves.length; s++) if (shelves[s].clearT > 0) return true; return false; }
  function hasEmpty() { for (var s = 0; s < shelves.length; s++) for (var j = 0; j < 3; j++) if (!shelves[s].slots[j].length) return true; return false; }
  function snapshot() {
    var st = [];
    for (var s = 0; s < shelves.length; s++) for (var j = 0; j < 3; j++) { var a = [], k = shelves[s].slots[j]; for (var i = 0; i < k.length; i++) a.push(k[i].t); st.push(a); }
    return st;
  }
  function computeStars() {
    var par = Math.max(1, L.par), r = moves / par, s = r <= 1.3 ? 3 : r <= 1.8 ? 2 : 1;
    if (L.time && late) s = Math.min(s, 2);
    return s;
  }
  function win() {
    phase = 'won'; winT = 0.75; Snd.win(); P.gameplayStop(); P.happyTime();
    stars = computeStars(); reward = 10 + stars * 5; doubled = false;
    save.coins += reward; save.stars[L.n] = Math.max(save.stars[L.n] || 0, stars);
    if (L.n >= save.lvl) save.lvl = L.n + 1;
    saveNow(); winCount++;
    burst(W / 2, H * 0.4, 60, 520 * u, 9 * u);
  }
  function fail() { phase = 'failed'; failT = 0.5; Snd.fail(); P.gameplayStop(); }

  function update(dt) {
    clock += dt; if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    if (shakeT > 0) shakeT -= dt;
    if (toastT > 0) toastT -= dt;
    if (scene === 'game') {
      if (phase === 'play') {
        idle += dt;
        if (L.time && moves > 0) { timeLeft -= dt; if (timeLeft < 0) late = true; }
        if (L.n <= 3 && idle > 5 && !hint && selected < 0 && !pending()) getHint(true);
      }
      var s, j, idx;
      for (s = 0; s < shelves.length; s++) {
        var sh = shelves[s];
        if (sh.clearT > 0) { sh.clearT -= dt; if (sh.clearT <= 0) { sh.clearT = 0; doClear(s); } }
        if (sh.flash > 0) sh.flash -= dt * 3; if (sh.shake > 0) sh.shake -= dt * 4;
        for (j = 0; j < 3; j++) {
          var st = sh.slots[j], id = s * 3 + j;
          for (idx = 0; idx < st.length && idx < 3; idx++) {
            var it = st[idx]; if (it.dl > 0) { it.dl -= dt; continue; }
            tgt(id, idx);
            if (idx === 0 && id === selected) { tY -= 0.16 * sSize + Math.sin(clock * 9) * 0.025 * sSize; tS = 1.1; }
            if (it.drag) { it.sc += (1.15 - it.sc) * 0.3; continue; }
            var k = 1 - Math.exp(-dt * (it.fly > 0 ? 20 : 14));
            it.x += (tX - it.x) * k; it.y += (tY - it.y) * k; it.sc += (tS - it.sc) * k;
            if (it.fly > 0) it.fly -= dt;
            if (it.sqT < 1) { it.sqT += dt; it.sq = Math.exp(-it.sqT * 9) * Math.cos(it.sqT * 24) * 0.24 * it.sqA; } else it.sq = 0;
          }
        }
      }
      if (phase === 'play' && !pending()) {
        if (itemsLeft() === 0) win();
        else if (curLimit && moves >= curLimit) fail();
        else if (!hasEmpty()) { stuckT += dt; if (stuckT > 0.35 && overlay !== 'stuck') { overlay = 'stuck'; ovT = 0; Snd.error(); } }
        else stuckT = 0;
      }
      if (phase === 'won' && winT > 0) { winT -= dt; if (winT <= 0) { overlay = 'win'; ovT = 0; } }
      if (phase === 'failed' && failT > 0) { failT -= dt; if (failT <= 0) { overlay = 'fail'; ovT = 0; } }
    }
    if (overlay) ovT += dt;
    var i;
    for (i = 0; i < PN; i++) if (pL[i] > 0) { pL[i] -= dt; pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt; pVY[i] += 700 * u * dt; pVX[i] *= 0.985; pR[i] += dt * 6; }
    for (i = 0; i < FN; i++) if (fOn[i]) { fT[i] += dt; if (fT[i] > 1.1) fOn[i] = 0; }
    for (i = 0; i < DN; i++) if (dOn[i]) { dT[i] += dt; if (dT[i] > 0.3) dOn[i] = 0; }
    for (i = 0; i < rgN; i++) if (rgT[i] < 1) rgT[i] += dt * 2.5;
  }

  /* ---------- hint / shuffle / boosters ---------- */
  function getHint(silent) {
    if (pending()) return;
    var st = snapshot(), sol = Lv.solve(st, L.S, 12000, null);
    if (sol && sol.length) { hint = sol[0]; hintMsg = 0; if (!silent) Snd.click(); }
    else { hint = null; hintMsg = 3; toast = 'No way out from here - try Shuffle!'; toastT = 3; Snd.error(); }
  }
  function doShuffle() {
    if (pending() || phase !== 'play') return false;
    var st = snapshot(), S = L.S, lens = [], types = [], i, j;
    for (i = 0; i < st.length; i++) { lens.push(st[i].length); for (j = 0; j < st[i].length; j++) types.push(st[i][j]); }
    if (!types.length) return false;
    var r = Lv.rng((Date.now() & 0xffff) + moves * 17), ok = null;
    for (var att = 0; att < 160 && !ok; att++) {
      var t2 = types.slice();
      for (i = t2.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); var tmp = t2[i]; t2[i] = t2[j]; t2[j] = tmp; }
      var cand = [], p = 0;
      for (i = 0; i < lens.length; i++) { var a = []; for (j = 0; j < lens[i]; j++) a.push(t2[p++]); cand.push(a); }
      var chk = Lv.clone(cand); if (att < 30 && Lv.resolve(chk, S) > 0) continue;
      var sol = Lv.solve(cand, S, 2500, null);
      if (sol) { ok = cand; if (curLimit) curLimit = Math.max(curLimit, moves + Math.ceil(sol.length * 1.3) + 2); }
    }
    if (!ok) { toast = 'Could not shuffle - try Restart'; toastT = 2; return false; }
    for (i = 0; i < ok.length; i++) {
      var stack = stackOf(i);
      for (j = 0; j < stack.length; j++) { stack[j].t = ok[i][j]; stack[j].sqT = 0; stack[j].sqA = 1.2; }
      if (stack.length) burst(slX[i], slY[i], 4, 160 * u, 5 * u);
    }
    for (i = 0; i < shelves.length; i++) checkTriple(i, 0.3);
    selected = -1; hint = null; idle = 0; Snd.shuffle();
    return true;
  }
  function rewarded(kind) {
    if (adBusy) return; adBusy = true;
    P.showRewarded(function (ok) {
      adBusy = false;
      if (!ok) return;
      if (kind === 'hint') { getHint(); }
      else if (kind === 'shuffle') { doShuffle(); if (overlay === 'stuck') { overlay = null; stuckT = 0; } }
      else if (kind === 'moves') { curLimit += 5; phase = 'play'; overlay = null; P.gameplayStart(); toast = '+5 moves!'; toastT = 1.5; }
      else if (kind === 'double' && !doubled) { doubled = true; save.coins += reward; saveNow(); Snd.coin(); burst(W / 2, H * 0.55, 30, 300 * u, 7 * u); }
    });
  }
  function useHint() { if (phase !== 'play') return; if (freeHint > 0) { freeHint--; getHint(); } else rewarded('hint'); }
  function useShuffle() { if (phase !== 'play') return; if (freeShuf > 0) { if (doShuffle()) freeShuf--; } else rewarded('shuffle'); }

  /* ---------- background cache ---------- */
  var bgC = null, bgDirty = true;
  function buildBg() {
    bgC = bgC || document.createElement('canvas');
    bgC.width = cv.width; bgC.height = cv.height;
    var c = bgC.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, theme.bg[0]); g.addColorStop(1, theme.bg[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = theme.deco;
    var step = 46 * u, rr0 = 3.2 * u;
    for (var y = 0, r = 0; y < H + step; y += step, r++) for (var x = (r % 2) * step / 2; x < W + step; x += step) { c.beginPath(); c.arc(x, y, rr0, 0, TAU); c.fill(); }
    for (var i = 0; i < 4; i++) { c.beginPath(); c.arc(W * (0.1 + 0.28 * i + (i % 2) * 0.1), H * (i % 2 ? 0.92 : 0.12), 90 * u + i * 20, 0, TAU); c.fill(); }
    if (theme.stars) {
      var rn = Lv.rng(7); c.fillStyle = 'rgba(255,255,255,.8)';
      for (i = 0; i < 70; i++) { var sz = 0.8 + rn() * 1.8; c.fillRect(rn() * W, rn() * H, sz * u, sz * u); }
    }
    bgDirty = false;
  }

  /* ---------- drawing helpers ---------- */
  function rrp(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fillRR(x, y, w, h, r, col) { rrp(x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
  function text(str, x, y, size, col, align, stroke) {
    ctx.font = 'bold ' + Math.round(size) + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size * 0.2); ctx.strokeStyle = stroke; ctx.strokeText(str, x, y); }
    ctx.fillStyle = col; ctx.fillText(str, x, y);
  }
  function starPath(cx, cy, R, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
    ctx.closePath();
  }
  function drawStar(cx, cy, R, on, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.lineJoin = 'round';
    starPath(0, 0, R, R * 0.48); ctx.lineWidth = R * 0.26; ctx.strokeStyle = on ? '#d9890b' : 'rgba(0,0,0,.18)'; ctx.stroke();
    ctx.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,.55)'; ctx.fill();
    if (on) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = R * 0.1; ctx.stroke(); }
    ctx.restore();
  }
  var hits = [], hitN = 0, regOn = true;
  function reg(id, x, y, w, h) {
    if (!regOn) return;
    var o = hits[hitN] || (hits[hitN] = { id: '', x: 0, y: 0, w: 0, h: 0 }); hitN++;
    o.id = id; o.x = x; o.y = y; o.w = w; o.h = h;
  }
  function button(id, x, y, w, h, label, col, col2, size, icon) {
    var pr = pressId === id, off = pr ? 3 * u : 0, d = 5 * u;
    fillRR(x, y + d, w, h, h * 0.32, col2);
    fillRR(x, y + off, w, h, h * 0.32, col);
    fillRR(x + 3 * u, y + off + 2 * u, w - 6 * u, h * 0.4, h * 0.22, 'rgba(255,255,255,.25)');
    if (icon) { drawIcon(icon, x + w / 2, y + off + h / 2, Math.min(w, h) * 0.5, '#fff'); }
    if (label) text(label, x + w / 2, y + off + h / 2 + 1 * u, size, '#fff', 'center', col2);
    reg(id, x, y, w, h + d);
  }
  function drawIcon(n, cx, cy, s, col) {
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var h = s / 2;
    if (n === 'menu') { for (var i = 0; i < 4; i++) { rrp((i % 2 ? 0.1 : -0.8) * h, ((i > 1) ? 0.1 : -0.8) * h, 0.7 * h, 0.7 * h, 0.2 * h); ctx.fill(); } }
    else if (n === 'snd') {
      ctx.beginPath(); ctx.moveTo(-h * 0.9, -h * 0.3); ctx.lineTo(-h * 0.4, -h * 0.3); ctx.lineTo(h * 0.1, -h * 0.8); ctx.lineTo(h * 0.1, h * 0.8); ctx.lineTo(-h * 0.4, h * 0.3); ctx.lineTo(-h * 0.9, h * 0.3); ctx.closePath(); ctx.fill();
      if (save.mute) { ctx.beginPath(); ctx.moveTo(h * 0.4, -h * 0.4); ctx.lineTo(h * 1.0, h * 0.4); ctx.moveTo(h * 1.0, -h * 0.4); ctx.lineTo(h * 0.4, h * 0.4); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(h * 0.1, 0, h * 0.6, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(h * 0.1, 0, h * 1.0, -0.8, 0.8); ctx.stroke(); }
    } else if (n === 'bulb') {
      ctx.beginPath(); ctx.arc(0, -h * 0.2, h * 0.65, 0, TAU); ctx.fill(); rrp(-h * 0.35, h * 0.35, h * 0.7, h * 0.5, h * 0.12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(-h * 0.2, -h * 0.35); ctx.lineTo(-h * 0.2, h * 0.05); ctx.stroke();
    } else if (n === 'dice') {
      rrp(-h * 0.85, -h * 0.85, h * 1.7, h * 1.7, h * 0.35); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.35)';
      var p = [[-0.4, -0.4], [0.4, -0.4], [0, 0], [-0.4, 0.4], [0.4, 0.4]];
      for (var q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(p[q][0] * h, p[q][1] * h, h * 0.16, 0, TAU); ctx.fill(); }
    } else if (n === 'redo') {
      ctx.beginPath(); ctx.arc(0, 0, h * 0.7, -2.2, 3.4 - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(h * 0.75, -h * 0.9); ctx.lineTo(h * 0.75, -h * 0.1); ctx.lineTo(-h * 0.05, -h * 0.15); ctx.closePath(); ctx.fill();
    } else if (n === 'play') { ctx.beginPath(); ctx.moveTo(-h * 0.5, -h * 0.8); ctx.lineTo(h * 0.8, 0); ctx.lineTo(-h * 0.5, h * 0.8); ctx.closePath(); ctx.fill(); }
    else if (n === 'left' || n === 'right') { var sg = n === 'left' ? -1 : 1; ctx.beginPath(); ctx.moveTo(-sg * h * 0.4, -h * 0.8); ctx.lineTo(sg * h * 0.5, 0); ctx.lineTo(-sg * h * 0.4, h * 0.8); ctx.stroke(); }
    else if (n === 'brush') {
      var cc = ['#ff6b8b', '#ffd23f', '#4ad1a5', '#5aa9ff'];
      for (var z = 0; z < 4; z++) { ctx.fillStyle = cc[z]; ctx.beginPath(); ctx.arc((z % 2 ? 0.45 : -0.45) * h, (z > 1 ? 0.45 : -0.45) * h, h * 0.42, 0, TAU); ctx.fill(); }
    } else if (n === 'x') { ctx.beginPath(); ctx.moveTo(-h * 0.6, -h * 0.6); ctx.lineTo(h * 0.6, h * 0.6); ctx.moveTo(h * 0.6, -h * 0.6); ctx.lineTo(-h * 0.6, h * 0.6); ctx.stroke(); }
    ctx.restore();
  }
  function coinIcon(x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#ffb400'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, TAU); ctx.fillStyle = '#ffd84a'; ctx.fill();
    starPath(x, y, r * 0.5, r * 0.24); ctx.fillStyle = '#ffb400'; ctx.fill();
  }
  function pill(x, y, w, h) { fillRR(x, y, w, h, h / 2, theme.pill); }

  function drawItem(t, x, y, sc, sq, dim, alpha, rot) {
    var r = sSize * 0.52 * sc;
    ctx.save(); ctx.translate(x, y + r); if (rot) ctx.rotate(rot);
    ctx.scale(1 + sq * 0.8, 1 - sq); if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(dim ? A.dim[t] : A.spr[t], -r, -2 * r, 2 * r, 2 * r);
    ctx.restore();
  }

  /* ---------- scenes: render ---------- */
  var BTN = { w: 0 };
  function drawBoard() {
    var s, j, idx, id, r, st, it;
    for (s = 0; s < shelves.length; s++) {
      r = shR[s]; var sh = shelves[s], sx = sh.shake > 0 ? Math.sin(sh.shake * 40) * 4 * u * sh.shake : 0;
      var x = r.x + sx, y = r.y, w = r.w, h = r.h, f = sSize;
      fillRR(x + 2 * u, y + 6 * u, w, h, f * 0.24, 'rgba(0,0,0,.14)');
      fillRR(x, y, w, h, f * 0.24, theme.frame);
      fillRR(x + f * 0.08, y + f * 0.08, w - f * 0.16, h - f * 0.1, f * 0.18, theme.inner);
      if (sh.flash > 0) fillRR(x + f * 0.08, y + f * 0.08, w - f * 0.16, h - f * 0.1, f * 0.18, 'rgba(255,255,255,' + (sh.flash * 0.7).toFixed(2) + ')');
      // ledge
      fillRR(x - f * 0.07, y + f * 1.3, w + f * 0.14, f * 0.3, f * 0.12, theme.ledge);
      fillRR(x - f * 0.07, y + f * 1.3, w + f * 0.14, f * 0.11, f * 0.06, theme.ledgeTop);
      for (j = 0; j < 3; j++) {
        id = s * 3 + j; st = sh.slots[j];
        if (st.length) { ctx.fillStyle = 'rgba(70,35,50,.17)'; ctx.beginPath(); ctx.ellipse(slX[id] + sx, y + f * 1.34, f * 0.36, f * 0.06, 0, 0, TAU); ctx.fill(); }
        else if (phase === 'play' && selected >= 0) { // drop spot marker
          ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(clock * 6); ctx.fillStyle = theme.frame; ctx.beginPath(); ctx.ellipse(slX[id], slY[id] + f * 0.36, f * 0.34, f * 0.1, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        if (st.length > 2) { for (idx = 2; idx < st.length && idx < 5; idx++) { ctx.fillStyle = 'rgba(90,50,120,.55)'; ctx.beginPath(); ctx.arc(slX[id] + f * 0.42 - (idx - 2) * f * 0.14, y + f * 0.12, f * 0.05, 0, TAU); ctx.fill(); } }
      }
    }
    // items (non-top pass, then top pass)
    for (var pass = 0; pass < 2; pass++) {
      for (s = 0; s < shelves.length; s++) for (j = 0; j < 3; j++) {
        id = s * 3 + j; st = shelves[s].slots[j];
        for (idx = Math.min(1, st.length - 1); idx >= 0; idx--) {
          it = st[idx]; var top = idx === 0 && (it.fly > 0 || it.drag || id === selected);
          if ((pass === 1) !== top) continue;
          if (it.dl > 0) continue;
          drawItem(it.t, it.x, it.y, it.sc, it.sq, idx > 0, 1, 0);
        }
      }
    }
    // hint
    if (hint && phase === 'play') {
      var pu = 0.5 + 0.5 * Math.sin(clock * 7);
      ctx.save(); ctx.lineWidth = 4 * u; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.shadowColor = '#ffb400'; ctx.shadowBlur = 12 * u;
      ctx.beginPath(); ctx.arc(slX[hint[0]], slY[hint[0]] + sSize * 0.02, sSize * (0.55 + 0.06 * pu), 0, TAU); ctx.stroke();
      ctx.setLineDash([8 * u, 6 * u]); ctx.beginPath(); ctx.arc(slX[hint[1]], slY[hint[1]] + sSize * 0.02, sSize * (0.55 + 0.06 * pu), 0, TAU); ctx.stroke();
      ctx.restore();
      var hx = slX[hint[1]] + sSize * 0.2, hy = slY[hint[1]] + sSize * (0.35 + 0.1 * pu);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffb400'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + sSize * 0.17, hy + sSize * 0.3); ctx.lineTo(hx - sSize * 0.03, hy + sSize * 0.26); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // dying items
    for (var d = 0; d < DN; d++) if (dOn[d]) {
      var q = dT[d], sc = q < 0.1 ? 1 + q / 0.1 * 0.4 : 1.4 * Math.max(0, 1 - (q - 0.1) / 0.2);
      drawItem(dTy[d], dX[d], dY[d], sc, 0, false, Math.min(1, (0.3 - q) / 0.15), dR[d] * (q / 0.3) * 2);
      if (q < 0.1) { ctx.globalAlpha = 0.5 * (1 - q / 0.1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dX[d], dY[d] + sSize * 0.5, sSize * 0.5 * sc, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    }
    for (var g = 0; g < rgN; g++) if (rgT[g] < 1) {
      ctx.globalAlpha = 1 - rgT[g]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * u * (1 - rgT[g]); ctx.beginPath(); ctx.arc(rgX[g], rgY[g], sSize * (0.4 + rgT[g] * 2.2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  function drawParticles() {
    for (var i = 0; i < PN; i++) if (pL[i] > 0) {
      var a = Math.min(1, pL[i] / pM[i] * 1.6); ctx.globalAlpha = a; ctx.fillStyle = COLS[pC[i]];
      var s = pS[i] * (0.4 + 0.6 * a);
      if (pK[i] === 0) { ctx.save(); ctx.translate(pX[i], pY[i]); ctx.rotate(pR[i]); ctx.fillRect(-s / 2, -s / 2, s, s * 0.7); ctx.restore(); }
      else if (pK[i] === 1) { starPath(pX[i], pY[i], s * 1.1, s * 0.5); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(pX[i], pY[i], s * 0.55, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < FN; i++) if (fOn[i]) {
      var t = fT[i]; ctx.globalAlpha = Math.min(1, (1.1 - t) * 2.5);
      var sc = t < 0.15 ? 0.6 + t / 0.15 * 0.6 : 1.2 - Math.min(0.2, (t - 0.15));
      text(fStr[i], fX[i], fY[i] - t * 46 * u, fS[i] * sc, fCol[i], 'center', '#fff');
    }
    ctx.globalAlpha = 1;
  }
  function drawHud() {
    var pad = 12 * u, bs = 46 * u, top = 10 * u;
    button('menu', pad, top, bs, bs, '', theme.btn, theme.btn2, 0, 'menu');
    button('snd', W - pad - bs, top, bs, bs, '', theme.btn, theme.btn2, 0, 'snd');
    var title = 'Level ' + L.n;
    text(title, W / 2, top + bs / 2 + 2 * u, 28 * u, theme.tx, 'center');
    var y2 = top + bs + 12 * u, ph = 32 * u;
    // moves pill
    var mt = curLimit ? 'Moves ' + moves + '/' + curLimit : 'Moves ' + moves;
    var mw = Math.max(110 * u, (mt.length * 10 + 24) * u);
    pill(pad, y2, mw, ph);
    text(mt, pad + mw / 2, y2 + ph / 2 + 1, 17 * u, (curLimit && curLimit - moves <= 3) ? '#e23a4e' : theme.tx, 'center');
    // coins
    var ct = String(save.coins), cw = (50 + ct.length * 11) * u;
    pill(W - pad - cw, y2, cw, ph); coinIcon(W - pad - cw + 18 * u, y2 + ph / 2, 10 * u);
    text(ct, W - pad - cw + 34 * u, y2 + ph / 2 + 1, 17 * u, theme.tx, 'left');
    if (L.time) {
      var tl = Math.max(0, Math.ceil(timeLeft)), tw = 92 * u, tx = W / 2 - tw / 2;
      pill(tx, y2, tw, ph); text((late ? 'Late!' : (tl >= 60 ? ((tl / 60) | 0) + ':' + (tl % 60 < 10 ? '0' : '') + tl % 60 : tl + 's')), tx + tw / 2, y2 + ph / 2 + 1, 17 * u, late ? '#e23a4e' : (tl <= 10 && moves > 0 ? '#e23a4e' : theme.tx), 'center');
    } else if (L.n >= 1 && !curLimit) {
      var stt = save.stars[L.n] || 0;
      for (var i = 0; i < 3; i++) drawStar(W / 2 + (i - 1) * 24 * u, y2 + ph / 2, 9 * u, i < stt, 0);
    }
  }
  function drawBottom() {
    var bw = 74 * u, gap = 18 * u, y = H - 94 * u, tot = bw * 3 + gap * 2, x0 = (W - tot) / 2, ids = ['hint', 'redo', 'shuf'], icons = ['bulb', 'redo', 'dice'], labels = ['Hint', 'Restart', 'Shuffle'];
    for (var i = 0; i < 3; i++) {
      var x = x0 + i * (bw + gap), cols = i === 1 ? ['#8e7cf2', '#6a58cc'] : [theme.btn, theme.btn2];
      button(ids[i], x, y, bw, 56 * u, '', cols[0], cols[1], 0, icons[i]);
      text(labels[i], x + bw / 2, y + 74 * u, 13 * u, theme.tx, 'center');
      var free = i === 0 ? freeHint > 0 : i === 2 ? freeShuf > 0 : true;
      if (i !== 1) {
        var bt = free ? 'FREE' : 'AD', bcol = free ? '#2fbf71' : '#ff8a1f';
        fillRR(x + bw - 30 * u, y - 8 * u, 38 * u, 18 * u, 9 * u, bcol); text(bt, x + bw - 11 * u, y + 1.5 * u, 11 * u, '#fff', 'center');
      }
    }
  }
  function ease(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function drawOverlay() {
    ctx.fillStyle = 'rgba(30,10,50,' + Math.min(0.55, ovT * 2).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H);
    var cw = Math.min(W - 24 * u, 360 * u), ch = overlay === 'win' ? 340 * u : 250 * u, t = ease(Math.min(1, ovT * 3.2));
    var cx = W / 2, cy = H / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(t, t);
    fillRR(-cw / 2, -ch / 2 + 7 * u, cw, ch, 26 * u, 'rgba(0,0,0,.25)');
    fillRR(-cw / 2, -ch / 2, cw, ch, 26 * u, '#fff8ee');
    fillRR(-cw / 2, -ch / 2, cw, 62 * u, 26 * u, theme.btn);
    fillRR(-cw / 2, -ch / 2 + 30 * u, cw, 32 * u, 0, theme.btn);
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(t, t); ctx.translate(-cx, -cy);
    var top = cy - ch / 2, bx = cx - cw / 2 + 24 * u, bw = cw - 48 * u;
    if (overlay === 'win') {
      text('Level ' + L.n + ' clear!', cx, top + 32 * u, 28 * u, '#fff', 'center', theme.btn2);
      for (var i = 0; i < 3; i++) {
        var st = clamp01((ovT - 0.25 - i * 0.28) * 4), on = i < stars;
        var sc = on ? (st > 0 ? 0.4 + 0.6 * ease(st) : 0) : 1;
        if (on && st > 0 && st < 0.05) Snd.star(i);
        drawStar(cx + (i - 1) * 70 * u, top + 108 * u - (i === 1 ? 10 * u : 0), 32 * u * sc, on && st > 0, (i - 1) * 0.15);
      }
      coinIcon(cx - 40 * u, top + 178 * u, 13 * u); text('+' + (reward * (doubled ? 2 : 1)), cx - 20 * u, top + 179 * u, 26 * u, '#c77a00', 'left');
      button('next', bx, top + 206 * u, bw, 56 * u, 'Next level', theme.btn, theme.btn2, 24 * u);
      if (!doubled) button('double', bx, top + 272 * u, bw * 0.62, 46 * u, 'x2 coins  AD', '#2fbf71', '#1f9a58', 15 * u);
      else text('Doubled!', bx + bw * 0.31, top + 295 * u, 16 * u, '#1f9a58', 'center');
      button('replay', bx + bw * 0.68, top + 272 * u, bw * 0.32, 46 * u, '', '#8e7cf2', '#6a58cc', 0, 'redo');
    } else if (overlay === 'fail') {
      text('Out of moves!', cx, top + 32 * u, 28 * u, '#fff', 'center', theme.btn2);
      text('Give it another go,', cx, top + 90 * u, 17 * u, '#6b4a3a', 'center'); text('or grab a few extra moves.', cx, top + 112 * u, 17 * u, '#6b4a3a', 'center');
      button('moves', bx, top + 136 * u, bw, 48 * u, '+5 moves  AD', '#2fbf71', '#1f9a58', 20 * u);
      button('retry', bx, top + 192 * u, bw, 44 * u, 'Retry', theme.btn, theme.btn2, 20 * u);
    } else if (overlay === 'stuck') {
      text('No space left!', cx, top + 32 * u, 28 * u, '#fff', 'center', theme.btn2);
      text('Every spot is taken.', cx, top + 90 * u, 17 * u, '#6b4a3a', 'center'); text('Shuffle the items or restart.', cx, top + 112 * u, 17 * u, '#6b4a3a', 'center');
      button('ovshuf', bx, top + 136 * u, bw, 48 * u, freeShuf > 0 ? 'Shuffle  FREE' : 'Shuffle  AD', '#2fbf71', '#1f9a58', 20 * u);
      button('retry', bx, top + 192 * u, bw, 44 * u, 'Restart', theme.btn, theme.btn2, 20 * u);
    }
    ctx.restore();
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function drawTitle() {
    var cx = W / 2, cy = H * 0.3;
    var sz = Math.min(W * 0.2, 86 * u * 1.3, H * 0.14);
    var word = ['SHELF', 'POP'];
    for (var w = 0; w < 2; w++) {
      var s = word[w], font = sz * (w ? 1.15 : 1);
      ctx.font = 'bold ' + font + 'px ' + FONT; var tw = ctx.measureText(s).width, x = cx - tw / 2, y = cy + w * sz * 1.05;
      for (var i = 0; i < s.length; i++) {
        var cw2 = ctx.measureText(s[i]).width, bob = Math.sin(clock * 3 + i * 0.7 + w) * sz * 0.06;
        text(s[i], x + cw2 / 2, y + bob, font, w ? '#ffd23f' : '#fff', 'center', theme.btn2);
        x += cw2;
      }
    }
    text('Sort. Match. Pop!', cx, cy + sz * 2.2, Math.max(16, sz * 0.3), theme.tx, 'center');
    // sample shelf with bouncing items
    var f = Math.min(W * 0.2, 84 * u, H * 0.12), sy = cy + sz * 2.8, sx = cx - 1.775 * f;
    fillRR(sx, sy, 3.55 * f, 1.6 * f, f * 0.24, theme.frame); fillRR(sx + f * 0.08, sy + f * 0.08, 3.55 * f - f * 0.16, 1.5 * f, f * 0.18, theme.inner);
    fillRR(sx - f * 0.07, sy + f * 1.3, 3.55 * f + f * 0.14, f * 0.3, f * 0.12, theme.ledge);
    var old = sSize; sSize = f;
    for (var k = 0; k < 3; k++) { var ph = (clock * 2.2 + k * 0.5) % 3; var hop = Math.max(0, Math.sin(ph * Math.PI)) * f * 0.18; drawItem([8, 4, 3][k], sx + (0.625 + k * 1.15) * f, sy + 0.8 * f - hop, 1, 0, false, 1, 0); }
    sSize = old;
    var by = Math.min(H - 150 * u, sy + 1.9 * f + 14 * u), bw = Math.min(W - 60 * u, 260 * u);
    button('play', cx - bw / 2, by, bw, 62 * u, 'Play  ' + (save.lvl > 1 ? 'Lv ' + save.lvl : ''), theme.btn, theme.btn2, 28 * u);
    var sw = (bw - 12 * u) / 2;
    button('levels', cx - bw / 2, by + 78 * u, sw, 44 * u, 'Levels', '#8e7cf2', '#6a58cc', 17 * u);
    button('themes', cx + 6 * u, by + 78 * u, sw, 44 * u, 'Themes', '#f2a33c', '#c97c14', 17 * u);
    button('snd', W - 12 * u - 46 * u, 10 * u, 46 * u, 46 * u, '', theme.btn, theme.btn2, 0, 'snd');
    pill(12 * u, 14 * u, (50 + String(save.coins).length * 11) * u, 32 * u); coinIcon(30 * u, 30 * u, 10 * u); text(String(save.coins), 46 * u, 31 * u, 17 * u, theme.tx, 'left');
  }
  function drawLevels() {
    text('Levels', W / 2, 42 * u, 32 * u, theme.tx, 'center');
    button('back', 12 * u, 10 * u, 46 * u, 46 * u, '', theme.btn, theme.btn2, 0, 'left');
    var cols = W > H ? 10 : 5, rows = W > H ? 2 : 4, per = cols * rows, pages = 5;
    var gw = Math.min(W - 24 * u, 76 * u * cols), cell = gw / cols, gx = (W - gw) / 2, gy = Math.max(80 * u, (H - (rows * cell * 1.1 + 90 * u)) / 2 + 20 * u);
    for (var i = 0; i < per; i++) {
      var n = lvPage * per + i + 1, r = (i / cols) | 0, c = i % cols, x = gx + c * cell + 4 * u, y = gy + r * cell * 1.1 + 4 * u, w = cell - 8 * u, h = cell * 1.0 - 4 * u;
      var open = n <= save.lvl, st = save.stars[n] || 0;
      if (open) {
        fillRR(x, y + 4 * u, w, h, 12 * u, theme.btn2); fillRR(x, y, w, h, 12 * u, n === save.lvl ? '#2fbf71' : theme.btn);
        text(String(n), x + w / 2, y + h * 0.4, Math.min(24 * u, w * 0.42), '#fff', 'center', 'rgba(0,0,0,.2)');
        for (var s = 0; s < 3; s++) drawStar(x + w / 2 + (s - 1) * w * 0.26, y + h * 0.78, w * 0.1, s < st, 0);
        reg('lv' + n, x, y, w, h + 4 * u);
      } else { fillRR(x, y + 4 * u, w, h, 12 * u, 'rgba(0,0,0,.15)'); fillRR(x, y, w, h, 12 * u, 'rgba(255,255,255,.45)'); text(String(n), x + w / 2, y + h / 2, w * 0.36, 'rgba(0,0,0,.28)', 'center'); }
    }
    var py = gy + rows * cell * 1.1 + 24 * u;
    if (lvPage > 0) button('pg-', W / 2 - 100 * u, py, 60 * u, 44 * u, '', theme.btn, theme.btn2, 0, 'left');
    text((lvPage + 1) + ' / ' + pages, W / 2, py + 24 * u, 18 * u, theme.tx, 'center');
    if (lvPage < pages - 1) button('pg+', W / 2 + 40 * u, py, 60 * u, 44 * u, '', theme.btn, theme.btn2, 0, 'right');
  }
  function drawThemes() {
    text('Themes', W / 2, 42 * u, 32 * u, theme.tx, 'center');
    button('back', 12 * u, 10 * u, 46 * u, 46 * u, '', theme.btn, theme.btn2, 0, 'left');
    pill(W - 12 * u - (50 + String(save.coins).length * 11) * u, 14 * u, (50 + String(save.coins).length * 11) * u, 32 * u);
    coinIcon(W - 12 * u - (50 + String(save.coins).length * 11) * u + 18 * u, 30 * u, 10 * u); text(String(save.coins), W - 12 * u - (50 + String(save.coins).length * 11) * u + 34 * u, 31 * u, 17 * u, theme.tx, 'left');
    var land = W > H * 1.1, cw = land ? Math.min(W / 4 - 16 * u, 230 * u) : Math.min(W / 2 - 18 * u, 190 * u), chh = cw * 1.2;
    var cols = land ? 4 : 2, rows = land ? 1 : 2, gw = cols * cw + (cols - 1) * 14 * u, gx = (W - gw) / 2, gy = Math.max(80 * u, H / 2 - (rows * chh + (rows - 1) * 14 * u) / 2);
    for (var i = 0; i < 4; i++) {
      var T = A.themes[i], x = gx + (i % cols) * (cw + 14 * u), y = gy + ((i / cols) | 0) * (chh + 14 * u), eq = save.theme === i, own = save.owned[i];
      fillRR(x, y + 5 * u, cw, chh, 18 * u, 'rgba(0,0,0,.18)'); fillRR(x, y, cw, chh, 18 * u, '#fff8ee');
      rrp(x + 8 * u, y + 8 * u, cw - 16 * u, chh * 0.52, 12 * u); ctx.save(); ctx.clip();
      var g = ctx.createLinearGradient(0, y, 0, y + chh * 0.5); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]); ctx.fillStyle = g; ctx.fillRect(x, y, cw, chh);
      var f = cw * 0.2, sx = x + cw / 2 - 1.775 * f, sy = y + 8 * u + chh * 0.26 - 0.7 * f;
      fillRR(sx, sy, 3.55 * f, 1.4 * f, f * 0.2, T.frame); fillRR(sx + f * 0.07, sy + f * 0.07, 3.55 * f - f * 0.14, 1.26 * f, f * 0.15, T.inner); fillRR(sx - f * 0.05, sy + 1.12 * f, 3.55 * f + f * 0.1, f * 0.26, f * 0.1, T.ledge);
      var old = sSize; sSize = f * 0.95;
      for (var k = 0; k < 3; k++) drawItem([k * 3 + 1, 7 + k, 2 + k * 3][k] % 12, sx + (0.625 + k * 1.15) * f, sy + 0.62 * f, 1, 0, false, 1, 0);
      sSize = old; ctx.restore();
      text(T.name, x + cw / 2, y + chh * 0.67, Math.min(18 * u, cw * 0.1), '#6b3a3a', 'center');
      var bt = eq ? 'Equipped' : own ? 'Use' : null;
      if (bt) button('th' + i, x + 12 * u, y + chh - 50 * u, cw - 24 * u, 38 * u, bt, eq ? '#2fbf71' : '#8e7cf2', eq ? '#1f9a58' : '#6a58cc', 16 * u);
      else { button('th' + i, x + 12 * u, y + chh - 50 * u, cw - 24 * u, 38 * u, '    ' + T.price, '#f2a33c', '#c97c14', 18 * u); coinIcon(x + cw / 2 - 22 * u, y + chh - 31 * u, 10 * u); }
    }
    if (toastT > 0) text(toast, W / 2, H - 40 * u, 18 * u, '#e23a4e', 'center', '#fff');
  }

  function draw() {
    if (bgDirty) buildBg();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(bgC, 0, 0, W, H);
    hitN = 0; regOn = !overlay;
    if (scene === 'game') {
      ctx.save();
      if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 6 * u * shakeT * 5, (Math.random() - 0.5) * 6 * u * shakeT * 5);
      drawBoard(); ctx.restore();
      drawHud(); drawBottom();
      if (toastT > 0 && toast) {
        ctx.save(); ctx.globalAlpha = Math.min(1, toastT); var tw = Math.min(W - 24 * u, 340 * u);
        fillRR(W / 2 - tw / 2, 106 * u, tw, 40 * u, 20 * u, 'rgba(60,30,80,.82)'); text(toast, W / 2, 126 * u, Math.min(15 * u, tw / toast.length * 1.9), '#fff', 'center'); ctx.restore();
      }
      drawParticles();
      if (overlay) { regOn = true; drawOverlay(); }
    } else if (scene === 'title') { drawTitle(); drawParticles(); }
    else if (scene === 'levels') drawLevels();
    else if (scene === 'themes') drawThemes();
  }

  /* ---------- input ---------- */
  function hitTest(x, y) {
    for (var i = hitN - 1; i >= 0; i--) { var o = hits[i]; if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return o.id; }
    return '';
  }
  function slotAt(x, y) { // pickable item slot id under point or -1
    var best = -1, bd = 1e9;
    for (var id = 0; id < slX.length && id < shelves.length * 3; id++) {
      if (!stackOf(id).length) continue;
      var dx = x - slX[id], dy = y - slY[id];
      if (Math.abs(dx) < sSize * 0.58 && dy > -sSize * 0.62 && dy < sSize * 0.62) { var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = id; } }
    }
    return best;
  }
  function dropSlotAt(x, y, wide) { // nearest empty slot in the shelf under the point
    var sh = -1, bd = 1e9, m = sSize * (wide ? 0.5 : 0.25);
    for (var s = 0; s < shR.length; s++) {
      var r = shR[s]; if (x < r.x - m || x > r.x + r.w + m || y < r.y - m || y > r.y + r.h + m * 1.4) continue;
      var cd = Math.abs(x - (r.x + r.w / 2)); if (cd < bd) { bd = cd; sh = s; }
    }
    if (sh < 0) return -1;
    var best = -1; bd = 1e9;
    for (var j = 0; j < 3; j++) { var id = sh * 3 + j; if (!canDrop(id)) continue; var d = Math.abs(x - slX[id]); if (d < bd) { bd = d; best = id; } }
    if (best < 0 && sh >= 0) { shelves[sh].shake = 1; }
    return best;
  }
  function onDown(x, y) {
    ptr.x = x; ptr.y = y; ptr.down = true;
    Snd.init(); Snd.resume();
    var h = hitTest(x, y); pressId = h;
    if (h) return;
    if (scene === 'game' && !overlay && phase === 'play') {
      var id = slotAt(x, y);
      if (id >= 0 && canPick(id)) { drag = { id: id, x: x, y: y, moved: false }; }
      else drag = { id: -1, x: x, y: y, moved: false };
    }
  }
  function onMove(x, y) {
    ptr.x = x; ptr.y = y;
    if (!drag || drag.id < 0) return;
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) > 9 * u) {
      drag.moved = true; var it = stackOf(drag.id)[0]; if (it) { it.drag = true; selected = drag.id; Snd.pick(); hint = null; }
    }
    if (drag.moved) { var it2 = stackOf(drag.id)[0]; if (it2) { it2.x = x; it2.y = y - sSize * 0.5; } }
  }
  function onUp(x, y) {
    ptr.down = false;
    var h = hitTest(x, y), pr = pressId; pressId = '';
    if (pr) { if (h === pr) press(h); drag = null; return; }
    if (scene !== 'game' || overlay || !drag) { drag = null; return; }
    var d = drag; drag = null; idle = 0;
    if (d.id >= 0 && d.moved) {
      var it = stackOf(d.id)[0]; if (it) it.drag = false;
      var to = dropSlotAt(x, y - sSize * 0.3, true);
      if (to >= 0 && canPick(d.id) && doMove(d.id, to)) return;
      selected = -1; return;
    }
    // tap
    if (d.id >= 0) {
      if (selected === d.id) { selected = -1; }
      else { selected = d.id; Snd.pick(); hint = null; }
      return;
    }
    if (selected >= 0) {
      var to2 = dropSlotAt(x, y, true);
      if (to2 >= 0) { if (!doMove(selected, to2)) selected = -1; }
      else { Snd.error(); }
    }
  }
  function press(id) {
    Snd.click();
    if (id === 'snd') { save.mute = save.mute ? 0 : 1; Snd.setMute(save.mute); saveNow(); }
    else if (id === 'menu') { if (scene === 'game') { P.gameplayStop(); } scene = 'title'; overlay = null; }
    else if (id === 'play') { startLevel(Math.min(save.lvl, 9999)); }
    else if (id === 'levels') { scene = 'levels'; lvPage = Math.min(4, Math.floor((Math.max(1, save.lvl) - 1) / (W > H ? 20 : 20))); }
    else if (id === 'themes') { scene = 'themes'; toastT = 0; }
    else if (id === 'back') { scene = 'title'; }
    else if (id === 'pg-') { lvPage = Math.max(0, lvPage - 1); }
    else if (id === 'pg+') { lvPage = Math.min(4, lvPage + 1); }
    else if (id.slice(0, 2) === 'lv') { startLevel(parseInt(id.slice(2), 10)); }
    else if (id.slice(0, 2) === 'th') {
      var i = parseInt(id.slice(2), 10), T = A.themes[i];
      if (save.owned[i]) { save.theme = i; theme = T; bgDirty = true; saveNow(); }
      else if (save.coins >= T.price) { save.coins -= T.price; save.owned[i] = 1; save.theme = i; theme = T; bgDirty = true; saveNow(); Snd.win(); burst(W / 2, H / 2, 40, 400 * u, 8 * u); }
      else { toast = 'Not enough coins yet - keep popping!'; toastT = 2; Snd.error(); }
    }
    else if (id === 'hint') useHint();
    else if (id === 'shuf') useShuffle();
    else if (id === 'redo') { startLevel(L.n); }
    else if (id === 'retry') { startLevel(L.n); }
    else if (id === 'replay') { startLevel(L.n); }
    else if (id === 'next') {
      var go = function () { startLevel(L.n + 1); };
      if (winCount % 3 === 0) P.showMidgame(go); else go();
    }
    else if (id === 'double') rewarded('double');
    else if (id === 'moves') rewarded('moves');
    else if (id === 'ovshuf') { if (freeShuf > 0) { if (doShuffle()) { freeShuf--; overlay = null; stuckT = 0; } } else rewarded('shuffle'); }
  }
  function ptrXY(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; }
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} var p = ptrXY(e); onDown(p[0], p[1]); });
  cv.addEventListener('pointermove', function (e) { var p = ptrXY(e); onMove(p[0], p[1]); });
  cv.addEventListener('pointerup', function (e) { var p = ptrXY(e); onUp(p[0], p[1]); });
  cv.addEventListener('pointercancel', function () { pressId = ''; if (drag && drag.id >= 0) { var it = stackOf(drag.id)[0]; if (it) it.drag = false; } drag = null; selected = -1; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { Snd.suspend(); if (scene === 'game' && phase === 'play') P.gameplayStop(); }
    else { Snd.resume(); if (scene === 'game' && phase === 'play') P.gameplayStart(); last = 0; }
  });

  /* ---------- main loop ---------- */
  var last = 0;
  function frame(t) {
    if (!last) last = t; var dt = Math.min(0.05, (t - last) / 1000); last = t;
    update(dt); draw(); requestAnimationFrame(frame);
  }

  /* ---------- debug / test hooks ---------- */
  function bestSol() {
    var st = snapshot(), r = Lv.rng(5 + moves), best = null;
    for (var i = 0; i < 8; i++) { var s = Lv.solve(st, L.S, 6000, i ? r : null); if (s && (!best || s.length < best.length)) best = s; }
    return best;
  }
  window.G = {
    state: function () { return { scene: scene, phase: phase, overlay: overlay, lvl: L && L.n, moves: moves, limit: curLimit, time: L && L.time, left: L ? itemsLeft() : 0, S: L && L.S, par: L && L.par, coins: save.coins, stars: stars, save: save, sSize: sSize, W: W, H: H }; },
    start: function (n) { startLevel(n); },
    solve: function () { return Lv.solve(snapshot(), L.S, 20000, null); },
    move: function (a, b) { return doMove(a, b); },
    advance: function (sec) { for (var t = 0; t < sec; t += 1 / 60) update(1 / 60); },
    slot: function (id) { return [slX[id], slY[id]]; },
    stackLen: function (id) { return stackOf(id).length; },
    auto: function () {
      var guard = 0;
      while (phase === 'play' && guard++ < 400) {
        var sol = bestSol(); if (!sol) return { ok: false, why: 'nosol', moves: moves };
        for (var i = 0; i < sol.length && phase === 'play'; i++) { while (pending()) update(1 / 60); if (!doMove(sol[i][0], sol[i][1])) return { ok: false, why: 'illegal', moves: moves }; this.advance(0.5); }
        this.advance(1.0);
        if (itemsLeft() === 0) break;
      }
      this.advance(1.2);
      return { ok: phase === 'won', moves: moves, stars: stars, par: L.par, overlay: overlay };
    },
    shuffle: function () { return doShuffle(); },
    hint: function () { getHint(); return hint; },
    setTheme: function (i) { save.theme = i; theme = A.themes[i]; bgDirty = true; },
    press: press, resize: resize
  };

  /* ---------- boot ---------- */
  loadSave();
  theme = A.themes[save.theme] || A.themes[0];
  Snd.setMute(save.mute);
  P.loadingStart();
  A.build();
  resize();
  P.init(function () {
    P.loadingStop();
    var q = location.search.match(/lvl=(\d+)/);
    if (q) startLevel(parseInt(q[1], 10));
    requestAnimationFrame(frame);
  });
})();
