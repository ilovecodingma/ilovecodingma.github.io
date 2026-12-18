/* game.js - Gumdrop Jam: scenes, input, rendering, progression. */
(function () {
  'use strict';
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var P = window.Platform, Lv = window.Levels, Snd = window.Snd;
  var FONT = '"Trebuchet MS","Segoe UI",Verdana,Arial,sans-serif';
  var TAU = Math.PI * 2;
  var W = 800, H = 450, DPR = 1;
  var SAVEKEY = 'gumdropjam_v1';
  var save = { lvl: 1, stars: {}, coins: 0, theme: 0, owned: [1, 0, 0, 0], mute: 0 };
  function loadSave() { try { var s = localStorage.getItem(SAVEKEY); if (s) { var o = JSON.parse(s); for (var k in o) save[k] = o[k]; } } catch (e) {} }
  function saveNow() { try { localStorage.setItem(SAVEKEY, JSON.stringify(save)); } catch (e) {} }
  P.loadingStart();

  var COLS = ['#ff5a7a', '#ff9a3d', '#ffd93d', '#9be34a', '#2fc77a', '#25d1c9', '#4db8ff', '#5b73f5', '#a56bff', '#ff7ad9', '#b97a4b', '#d5dde8'];
  var RGB = COLS.map(function (h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; });
  function mix(c, t, a) { return 'rgb(' + ((c[0] + (t - c[0]) * a) | 0) + ',' + ((c[1] + (t - c[1]) * a) | 0) + ',' + ((c[2] + (t - c[2]) * a) | 0) + ')'; }
  var THEMES = [
    { name: 'Candy Shop', cost: 0, top: '#ffe0f0', bot: '#c6e6ff', acc: '#ff5fa2', acc2: '#d63d82', txt: '#7a2d5a', jar: '#ffffff', bub: '255,255,255' },
    { name: 'Mint Lab', cost: 100, top: '#dcfbe9', bot: '#8fd8d4', acc: '#17b394', acc2: '#0c8a72', txt: '#0e5d54', jar: '#ffffff', bub: '255,255,255' },
    { name: 'Sunset Pop', cost: 220, top: '#ffe2b8', bot: '#ff9fb4', acc: '#ff7a45', acc2: '#d9531f', txt: '#8a3418', jar: '#fff7ee', bub: '255,255,255' },
    { name: 'Midnight Glow', cost: 380, top: '#46318f', bot: '#1a1450', acc: '#8f7bff', acc2: '#6a55e0', txt: '#ffffff', jar: '#d9ceff', bub: '190,170,255' }
  ];
  var TH = THEMES[0];

  /* ---------- sprites (gumdrops with faces) ---------- */
  var SPR = [], SS = 112;
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function mkSprite(idx, hidden) {
    var c = document.createElement('canvas'); c.width = c.height = SS; var g = c.getContext('2d');
    var col = hidden ? [112, 96, 160] : RGB[idx], r = SS / 2 - 5, cx = SS / 2, cy = SS / 2 + 1;
    var rg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.38, r * 0.1, cx, cy, r);
    rg.addColorStop(0, mix(col, 255, 0.5)); rg.addColorStop(0.5, mix(col, 255, 0)); rg.addColorStop(1, mix(col, 0, 0.25));
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = mix(col, 0, 0.4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; ell(g, cx - r * 0.4, cy - r * 0.52, r * 0.3, r * 0.15, -0.65); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(cx + r * 0.55, cy - r * 0.2, r * 0.07, 0, TAU); g.fill();
    if (hidden) {
      g.fillStyle = '#fff'; g.font = 'bold ' + (r * 1.15 | 0) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = 'rgba(40,20,80,.5)'; g.lineWidth = 4; g.strokeText('?', cx, cy + r * 0.06); g.fillText('?', cx, cy + r * 0.06);
      return c;
    }
    var ex = r * 0.34, ey = cy + r * 0.04, dark = '#3a2440', eyeV = idx % 3, mouthV = idx % 4;
    g.fillStyle = 'rgba(255,110,140,0.32)'; ell(g, cx - r * 0.6, cy + r * 0.3, r * 0.17, r * 0.1); g.fill(); ell(g, cx + r * 0.6, cy + r * 0.3, r * 0.17, r * 0.1); g.fill();
    if (eyeV === 2) {
      g.strokeStyle = dark; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(cx - ex, ey + 3, r * 0.12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.beginPath(); g.arc(cx + ex, ey + 3, r * 0.12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    } else {
      var rx = eyeV === 0 ? r * 0.11 : r * 0.09, ry = eyeV === 0 ? r * 0.15 : r * 0.12;
      g.fillStyle = dark; ell(g, cx - ex, ey, rx, ry); g.fill(); ell(g, cx + ex, ey, rx, ry); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - ex + rx * 0.35, ey - ry * 0.35, rx * 0.4, 0, TAU); g.fill(); g.beginPath(); g.arc(cx + ex + rx * 0.35, ey - ry * 0.35, rx * 0.4, 0, TAU); g.fill();
    }
    g.strokeStyle = dark; g.fillStyle = dark; g.lineWidth = 3.5; g.lineCap = 'round';
    var my = cy + r * 0.34;
    if (mouthV === 0) { g.beginPath(); g.arc(cx, my - r * 0.1, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    else if (mouthV === 1) { ell(g, cx, my + 1, r * 0.1, r * 0.13); g.fill(); }
    else if (mouthV === 2) { g.beginPath(); g.arc(cx - r * 0.1, my - r * 0.05, r * 0.1, 0.1 * Math.PI, 0.95 * Math.PI); g.arc(cx + r * 0.1, my - r * 0.05, r * 0.1, 0.05 * Math.PI, 0.9 * Math.PI); g.stroke(); }
    else { g.beginPath(); g.arc(cx, my - r * 0.12, r * 0.22, 0.1 * Math.PI, 0.9 * Math.PI); g.closePath(); g.fill(); g.fillStyle = '#ff7a9a'; ell(g, cx, my + r * 0.08, r * 0.1, r * 0.06); g.fill(); }
    return c;
  }
  function buildSprites() { for (var i = 0; i < 12; i++) SPR.push(mkSprite(i, false)); SPR.push(mkSprite(0, true)); }

  /* ---------- state ---------- */
  var scene = 'title', L = null, cap = 4, N = 0, jars = [], rev = [], pend = [], lift = [], bump = [], sealT = [], wasDone = [];
  var sel = -1, undoStack = [], undoLeft = 5, hintLeft = 1, jarAdded = 0, moves = 0, phase = 'play', phT = 0, stars = 0, reward = 0, doubled = false, winCount = 0;
  var clock = 0, idle = 0, hint = null, hintT = 0, toast = '', toastT = 0, shakeT = 0, lvPage = 0, started = false, adBusy = false, firstMove = false;
  var jx = [], jy = [], jW = 60, jH = 200, rowGap = 20, ptr = { x: 0, y: 0 };
  var bgC = null, bgKey = '';
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  /* ---------- pools ---------- */
  var PN = 260, pX = new Float32Array(PN), pY = new Float32Array(PN), pVX = new Float32Array(PN), pVY = new Float32Array(PN), pL = new Float32Array(PN), pM = new Float32Array(PN), pS = new Float32Array(PN), pC = new Uint8Array(PN), pK = new Uint8Array(PN), pNext = 0;
  function burst(x, y, n, spread, size, color, kind) {
    for (var i = 0; i < n; i++) {
      var q = pNext, a = Math.random() * TAU, v = (0.3 + Math.random()) * spread; pNext = (pNext + 1) % PN;
      pX[q] = x; pY[q] = y; pVX[q] = Math.cos(a) * v; pVY[q] = Math.sin(a) * v - spread * 0.4; pL[q] = pM[q] = 0.5 + Math.random() * 0.6;
      pS[q] = size * (0.6 + Math.random() * 0.8); pC[q] = color < 0 ? (Math.random() * 12) | 0 : color; pK[q] = kind === undefined ? (i & 1) : kind;
    }
  }
  var FN = 24, fOn = new Uint8Array(FN), fT = new Float32Array(FN), fX0 = new Float32Array(FN), fY0 = new Float32Array(FN), fX1 = new Float32Array(FN), fY1 = new Float32Array(FN), fC = new Uint8Array(FN), fJ = new Int16Array(FN), fR = new Uint8Array(FN), fK = new Uint8Array(FN), fNext = 0, fLive = 0;
  var TN = 6, tOn = new Uint8Array(TN), tT = new Float32Array(TN), tX = new Float32Array(TN), tY = new Float32Array(TN), tStr = [], tCol = [], tNext = 0;
  function floatText(x, y, s, col) { var q = tNext; tNext = (tNext + 1) % TN; tOn[q] = 1; tT[q] = 0; tX[q] = x; tY[q] = y; tStr[q] = s; tCol[q] = col; }
  var BN = 14, bX = new Float32Array(BN), bY = new Float32Array(BN), bR = new Float32Array(BN), bV = new Float32Array(BN), bPh = new Float32Array(BN);

  /* ---------- layout ---------- */
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(200, window.innerWidth); H = Math.max(200, window.innerHeight);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    bgKey = ''; for (var i = 0; i < BN; i++) { bX[i] = Math.random() * W; bY[i] = Math.random() * H; bR[i] = 14 + Math.random() * 40; bV[i] = 6 + Math.random() * 14; bPh[i] = Math.random() * TAU; }
    if (scene === 'game') layout();
  }
  function topH() { return Math.max(56, Math.min(86, H * 0.105)); }
  function botH() { return Math.max(92, Math.min(122, H * 0.15)); }
  function layout() {
    var ay = topH() + 6, ah = H - topH() - botH() - 14, aw = W - 24, best = 0, bestR = 1, r, cols;
    var k = cap * 0.8 + 0.4;
    for (r = 1; r <= 3; r++) {
      cols = Math.ceil(N / r);
      var w1 = aw / (cols + (cols - 1) * 0.26), h1 = ah / (r * k + (r - 1) * 0.5), jw = Math.min(w1, h1, 118);
      if (jw > best + 0.5) { best = jw; bestR = r; }
    }
    jW = best; jH = k * jW; rowGap = Math.min(0.55 * jW, Math.max(0.3 * jW, (ah - bestR * jH) / Math.max(1, bestR - 1)));
    cols = Math.ceil(N / bestR);
    var gap = cols > 1 ? Math.min((aw - cols * jW) / (cols - 1), 0.7 * jW) : 0;
    var blockH = bestR * jH + (bestR - 1) * rowGap, y0 = ay + Math.max(0, (ah - blockH) / 2);
    for (var i = 0; i < N; i++) {
      var row = Math.floor(i / cols), inRow = Math.min(cols, N - row * cols), idx = i - row * cols;
      var rowW = inRow * jW + (inRow - 1) * gap;
      jx[i] = (W - rowW) / 2 + jW / 2 + idx * (jW + gap); jy[i] = y0 + row * (jH + rowGap);
    }
  }
  function slotPos(i, k, out) { // writes slot center into SX,SY
    var bd = 0.8 * jW; SX = jx[i]; SY = jy[i] + jH - 0.14 * jW - bd * (k + 0.5);
  }
  var SX = 0, SY = 0;

  /* ---------- level control ---------- */
  function startLevel(n) {
    L = Lv.get(n); cap = L.cap; N = L.jars.length; jars = []; rev = []; pend = []; lift = []; bump = []; sealT = []; wasDone = [];
    for (var i = 0; i < N; i++) { jars.push(L.jars[i].slice()); rev.push(L.rev[i].slice()); pend.push(0); lift.push(0); bump.push(0); sealT.push(0); wasDone.push(false); }
    sel = -1; undoStack = []; undoLeft = 5; hintLeft = 1; jarAdded = 0; moves = 0; phase = 'play'; phT = 0; hint = null; idle = 0; doubled = false;
    for (i = 0; i < FN; i++) fOn[i] = 0; fLive = 0;
    scene = 'game'; layout(); toast = ''; firstMove = false;
    P.gameplayStart();
  }
  function isDone(i) { var a = jars[i]; if (a.length !== cap) return false; for (var k = 1; k < cap; k++) if (a[k] !== a[0]) return false; return true; }
  function runOf(i) { var a = jars[i], c = a[a.length - 1], k = 1; while (k < a.length && a[a.length - 1 - k] === c) k++; return k; }
  function canMove(a, b) {
    if (a === b || a < 0 || b < 0 || a >= N || b >= N) return false;
    var A = jars[a], B = jars[b]; if (!A.length || B.length >= cap) return false;
    if (B.length && B[B.length - 1] !== A[A.length - 1]) return false;
    if (!B.length && runOf(a) === A.length) return false;
    return true;
  }
  function anyMove() { for (var a = 0; a < N; a++) for (var b = 0; b < N; b++) if (canMove(a, b)) return true; return false; }
  function snapshot() { undoStack.push({ j: jars.map(function (x) { return x.slice(); }), r: rev.map(function (x) { return x.slice(); }), m: moves }); if (undoStack.length > 60) undoStack.shift(); }
  function doMove(a, b) {
    if (!canMove(a, b)) return false;
    snapshot();
    var A = jars[a], B = jars[b], amt = Math.min(runOf(a), cap - B.length), c = A[A.length - 1], lenA = A.length, lenB = B.length, k;
    for (k = 0; k < amt; k++) {
      var q = fNext; fNext = (fNext + 1) % FN; if (!fOn[q]) fLive++; fOn[q] = 1; fT[q] = -k * 0.075; fC[q] = c; fJ[q] = b; fR[q] = 1; fK[q] = k;
      slotPos(a, lenA - 1 - k, 0); fX0[q] = SX; fY0[q] = SY; slotPos(b, lenB + k, 0); fX1[q] = SX; fY1[q] = SY;
    }
    for (k = 0; k < amt; k++) { A.pop(); rev[a].pop(); B.push(c); rev[b].push(1); }
    if (rev[a].length) rev[a][rev[a].length - 1] = 1;
    pend[b] += amt; moves++; hint = null; idle = 0; firstMove = true;
    Snd.pour(0);
    return true;
  }
  function checkWin() {
    for (var i = 0; i < N; i++) if (jars[i].length && !isDone(i)) return false;
    return fLive === 0;
  }
  function calcStars() { var par = L.par; return moves <= par * 1.4 + 2 ? 3 : moves <= par * 2.2 + 4 ? 2 : 1; }

  function tapJar(i) {
    if (phase !== 'play') return;
    Snd.init(); idle = 0; hint = null;
    if (sel === -1) {
      if (!jars[i].length || isDone(i)) { Snd.error(); bump[i] = 0.3; return; }
      sel = i; Snd.pick(); return;
    }
    if (sel === i) { sel = -1; Snd.drop(); return; }
    var from = sel;
    if (doMove(from, i)) { sel = -1; }
    else if (jars[i].length && !isDone(i)) { sel = i; Snd.pick(); }
    else { Snd.error(); bump[i] = 0.3; sel = -1; }
  }
  function say(s) { toast = s; toastT = 2.4; }
  function doUndo() {
    if (phase !== 'play') return;
    if (!undoStack.length) { Snd.error(); return; }
    if (undoLeft <= 0) { watchAd(function () { undoLeft = 5; say('+5 undos!'); }); return; }
    var s = undoStack.pop(); undoLeft--; jars = s.j; rev = s.r; moves = s.m; sel = -1;
    for (var i = 0; i < FN; i++) fOn[i] = 0; fLive = 0; for (i = 0; i < N; i++) pend[i] = 0;
    Snd.undo(); hint = null;
  }
  function doHint() {
    if (phase !== 'play') return;
    if (hintLeft <= 0) { watchAd(function () { hintLeft = 1; doHint(); }); return; }
    var sol = Lv.solve(Lv.toStr(jars), cap, 30000, 2.5), mv = sol && sol.length ? sol[0] : null;
    if (!mv) {
      if (!sol && anyMove()) { say('Looks stuck - try Undo'); Snd.error(); return; }
      if (!anyMove()) { say('No moves - Undo or add a jar!'); Snd.error(); return; }
    }
    hintLeft--; hint = mv; hintT = 3.2; sel = -1; Snd.click();
  }
  function doAddJar() {
    if (phase !== 'play') return;
    if (jarAdded >= 1) { say('One extra jar per level'); Snd.error(); return; }
    watchAd(function () {
      jars.push([]); rev.push([]); pend.push(0); lift.push(0); bump.push(0); sealT.push(0); wasDone.push(false); N++; jarAdded++; layout();
      bump[N - 1] = 0.5; burst(jx[N - 1], jy[N - 1] + jH * 0.6, 14, 160, 8, -1, 1); Snd.seal(); say('Extra jar added!');
    });
  }
  function watchAd(cb) {
    if (adBusy) return; adBusy = true; P.gameplayStop();
    P.showRewarded(function (ok) { adBusy = false; P.gameplayStart(); if (ok) cb(); else { say('No ad available right now'); Snd.error(); } });
  }
  function restart() { startLevel(L.n); }
  function nextLevel() {
    winCount++;
    var go = function () { startLevel(L.n + 1); };
    if (winCount % 3 === 0) { P.gameplayStop(); P.showMidgame(go); } else go();
  }

  /* ---------- buttons / input ---------- */
  var BM = 40, bx = new Float32Array(BM), by = new Float32Array(BM), bw = new Float32Array(BM), bh = new Float32Array(BM), bid = [], bn = 0, pressId = '';
  function reg(id, x, y, w, h) { bx[bn] = x; by[bn] = y; bw[bn] = w; bh[bn] = h; bid[bn] = id; bn++; }
  function hitBtn(x, y) { for (var i = bn - 1; i >= 0; i--) if (x >= bx[i] && x <= bx[i] + bw[i] && y >= by[i] && y <= by[i] + bh[i]) return bid[i]; return ''; }
  function hitJar(x, y) {
    for (var i = 0; i < N; i++) {
      if (Math.abs(x - jx[i]) < jW * 0.64 && y > jy[i] - 0.6 * jW && y < jy[i] + jH + rowGap * 0.45) return i;
    }
    return -1;
  }
  function modal() { return phase === 'won'; }
  function press(id) {
    Snd.init();
    if (id === 'play') { Snd.click(); startLevel(Math.min(save.lvl, 9999)); }
    else if (id === 'levels') { Snd.click(); scene = 'levels'; lvPage = Math.floor((Math.min(save.lvl, Lv.MAX) - 1) / 20); P.gameplayStop(); }
    else if (id === 'themes') { Snd.click(); scene = 'themes'; P.gameplayStop(); }
    else if (id === 'mute') { save.mute = save.mute ? 0 : 1; Snd.setMute(save.mute); saveNow(); if (!save.mute) Snd.click(); }
    else if (id === 'back') { Snd.click(); scene = 'title'; P.gameplayStop(); }
    else if (id === 'undo') doUndo();
    else if (id === 'hint') doHint();
    else if (id === 'jar') doAddJar();
    else if (id === 'restart') { Snd.click(); restart(); }
    else if (id === 'next') { Snd.click(); nextLevel(); }
    else if (id === 'x2') { if (!doubled) watchAd(function () { doubled = true; save.coins += reward; saveNow(); Snd.coin(); floatText(W / 2, H / 2 + 60, '+' + reward, '#ffd23d'); reward *= 2; }); }
    else if (id === 'pg-') { lvPage = Math.max(0, lvPage - 1); Snd.click(); }
    else if (id === 'pg+') { lvPage = Math.min(Math.ceil(Lv.MAX / 20) - 1, lvPage + 1); Snd.click(); }
    else if (id.charAt(0) === 'L') { var n = +id.substr(1); if (n <= save.lvl) { Snd.click(); startLevel(n); } else Snd.error(); }
    else if (id.charAt(0) === 'T') {
      var t = +id.substr(1);
      if (save.owned[t]) { save.theme = t; TH = THEMES[t]; bgKey = ''; Snd.click(); saveNow(); }
      else if (save.coins >= THEMES[t].cost) { save.coins -= THEMES[t].cost; save.owned[t] = 1; save.theme = t; TH = THEMES[t]; bgKey = ''; Snd.star(2); saveNow(); }
      else { Snd.error(); say('Need ' + (THEMES[t].cost - save.coins) + ' more coins'); }
    }
  }
  function pxy(e) { ptr.x = e.clientX; ptr.y = e.clientY; }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); pxy(e); Snd.init(); pressId = hitBtn(ptr.x, ptr.y);
    if (!pressId && scene === 'game' && !modal()) { var j = hitJar(ptr.x, ptr.y); if (j >= 0) tapJar(j); }
  });
  cv.addEventListener('pointermove', pxy);
  cv.addEventListener('pointerup', function (e) { pxy(e); var id = hitBtn(ptr.x, ptr.y); if (pressId && id === pressId) press(id); pressId = ''; });
  cv.addEventListener('pointercancel', function () { pressId = ''; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { Snd.suspend(); P.gameplayStop(); } else { Snd.resume(); if (scene === 'game' && phase === 'play') P.gameplayStart(); }
  });
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', function (e) {
    if (scene === 'game') { if (e.key === 'z' || e.key === 'u') doUndo(); else if (e.key === 'r') press('restart'); else if (e.key === 'h') doHint(); }
  });

  /* ---------- drawing helpers ---------- */
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function txt(s, x, y, size, fill, stroke, align, sw) {
    ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (stroke) { ctx.lineWidth = sw || size * 0.16; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }
  function star(cx, cy, r, fill, stroke) {
    ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i & 1 ? r * 0.46 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function drawBg() {
    var key = save.theme + ':' + W + 'x' + H;
    if (key !== bgKey) {
      bgKey = key; if (!bgC) bgC = document.createElement('canvas'); bgC.width = Math.round(W * DPR); bgC.height = Math.round(H * DPR);
      var g = bgC.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
      var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, TH.top); gr.addColorStop(1, TH.bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(' + TH.bub + ',0.14)'; var s = Math.max(28, Math.min(W, H) / 11);
      for (var r = 0; r * s < H + s; r++) for (var x = (r & 1) * s / 2; x < W + s; x += s) { g.beginPath(); g.arc(x, r * s, s * 0.17, 0, TAU); g.fill(); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgC, 0, 0); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (var i = 0; i < BN; i++) { ctx.fillStyle = 'rgba(' + TH.bub + ',0.16)'; ctx.beginPath(); ctx.arc(bX[i] + Math.sin(clock * 0.5 + bPh[i]) * 12, bY[i], bR[i], 0, TAU); ctx.fill(); }
  }
  function drawBall(c, hidden, x, y, d, sx, sy) {
    var im = SPR[hidden ? 12 : c]; sx = sx || 1; sy = sy || 1; ctx.drawImage(im, x - d * sx / 2, y - d * sy / 2, d * sx, d * sy);
  }
  // generic jar. arr: colors, n: visible count, rv: revealed flags (or null), seal: color of lid (-1 none), sealP 0..1
  function drawJar(cx, top, jw, arr, n, rv, seal, sealP, glow) {
    var bd = 0.8 * jw, pad = 0.14 * jw, jh = cap * bd + pad + 0.26 * jw, x0 = cx - jw / 2, by0 = top + jh, bodyTop = top + 0.2 * jw, i;
    ctx.beginPath();
    ctx.moveTo(x0 + jw * 0.1, bodyTop); ctx.lineTo(x0 + jw * 0.9, bodyTop); ctx.lineTo(x0 + jw * 0.97, bodyTop + jw * 0.18);
    ctx.lineTo(x0 + jw, by0 - jw * 0.34); ctx.quadraticCurveTo(x0 + jw, by0, x0 + jw * 0.66, by0); ctx.lineTo(x0 + jw * 0.34, by0); ctx.quadraticCurveTo(x0, by0, x0, by0 - jw * 0.34);
    ctx.lineTo(x0 + jw * 0.03, bodyTop + jw * 0.18); ctx.closePath();
    if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 18; ctx.fillStyle = 'rgba(255,255,255,0.01)'; ctx.fill(); ctx.restore(); }
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
    for (i = 0; i < n; i++) { var yy = top + jh - pad - bd * (i + 0.5); drawBall(arr[i], rv && !rv[i], cx, yy, bd * 0.97); }
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, jw * 0.05); ctx.strokeStyle = TH.jar; ctx.globalAlpha = 0.95; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; rr(x0 + jw * 0.12, bodyTop + jw * 0.3, jw * 0.07, jh * 0.46, jw * 0.035); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(x0 + jw * 0.22, bodyTop + jw * 0.3, jw * 0.035, jh * 0.2, jw * 0.02); ctx.fill();
    // rim
    ctx.fillStyle = TH.jar; ctx.globalAlpha = 0.9; rr(x0 + jw * 0.04, top + 0.06 * jw, jw * 0.92, jw * 0.17, jw * 0.08); ctx.fill(); ctx.globalAlpha = 1;
    if (seal >= 0 && sealP > 0) {
      var s = ease(sealP), lw = jw * 1.02, ly = top - (1 - s) * jw * 0.5, col = RGB[seal];
      ctx.globalAlpha = Math.min(1, s * 1.5);
      ctx.fillStyle = mix(col, 0, 0.18); rr(cx - lw / 2, ly - jw * 0.02, lw, jw * 0.3, jw * 0.1); ctx.fill();
      ctx.fillStyle = mix(col, 255, 0.15); rr(cx - lw / 2, ly - jw * 0.02, lw, jw * 0.2, jw * 0.1); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; rr(cx - lw * 0.36, ly + jw * 0.02, lw * 0.3, jw * 0.05, jw * 0.025); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  function btnPress(id) { return pressId === id && hitBtn(ptr.x, ptr.y) === id; }
  function pill(id, x, y, w, h, col, col2, label, size, txtCol) {
    var pr = btnPress(id), off = pr ? 3 : 0;
    ctx.fillStyle = col2; rr(x, y + 5, w, h, h * 0.4); ctx.fill();
    ctx.fillStyle = col; rr(x, y + off, w, h, h * 0.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; rr(x + h * 0.15, y + off + h * 0.08, w - h * 0.3, h * 0.32, h * 0.16); ctx.fill();
    txt(label, x + w / 2, y + off + h / 2 + 1, size, txtCol || '#fff', 'rgba(0,0,0,0.18)', 'center', size * 0.1);
    reg(id, x, y, w, h + 5);
  }
  function icon(kind, cx, cy, s, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'undo' || kind === 'restart') {
      var a0 = kind === 'undo' ? Math.PI * 1.15 : Math.PI * 1.25, a1 = kind === 'undo' ? Math.PI * 2.35 : Math.PI * 3.1;
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.05, s * 0.42, a0, a1); ctx.stroke();
      var ax = cx + Math.cos(a0) * s * 0.42, ay = cy + s * 0.05 + Math.sin(a0) * s * 0.42;
      ctx.beginPath(); ctx.moveTo(ax - s * 0.26, ay + s * 0.02); ctx.lineTo(ax + s * 0.1, ay - s * 0.02); ctx.lineTo(ax + s * 0.0, ay + s * 0.3); ctx.closePath(); ctx.fill();
    } else if (kind === 'hint') {
      ctx.beginPath(); ctx.arc(cx, cy - s * 0.1, s * 0.3, 0, TAU); ctx.fill();
      rr(cx - s * 0.16, cy + s * 0.22, s * 0.32, s * 0.16, s * 0.05); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.08; for (var i = 0; i < 3; i++) { var a = -Math.PI / 2 + (i - 1) * 0.9; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * s * 0.42, cy - s * 0.1 + Math.sin(a) * s * 0.42); ctx.lineTo(cx + Math.cos(a) * s * 0.55, cy - s * 0.1 + Math.sin(a) * s * 0.55); ctx.stroke(); }
    } else if (kind === 'jar') {
      ctx.lineWidth = s * 0.12; rr(cx - s * 0.28, cy - s * 0.38, s * 0.56, s * 0.78, s * 0.16); ctx.stroke();
      ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(cx - s * 0.13, cy + s * 0.02); ctx.lineTo(cx + s * 0.13, cy + s * 0.02); ctx.moveTo(cx, cy - s * 0.11); ctx.lineTo(cx, cy + s * 0.15); ctx.stroke();
    } else if (kind === 'menu') {
      ctx.lineWidth = s * 0.12; for (var j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(cx - s * 0.3, cy + j * s * 0.26); ctx.lineTo(cx + s * 0.3, cy + j * s * 0.26); ctx.stroke(); }
    } else if (kind === 'sound' || kind === 'mute') {
      ctx.beginPath(); ctx.moveTo(cx - s * 0.34, cy - s * 0.14); ctx.lineTo(cx - s * 0.16, cy - s * 0.14); ctx.lineTo(cx + s * 0.06, cy - s * 0.34); ctx.lineTo(cx + s * 0.06, cy + s * 0.34); ctx.lineTo(cx - s * 0.16, cy + s * 0.14); ctx.lineTo(cx - s * 0.34, cy + s * 0.14); ctx.closePath(); ctx.fill();
      ctx.lineWidth = s * 0.1;
      if (kind === 'sound') { ctx.beginPath(); ctx.arc(cx + s * 0.04, cy, s * 0.26, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + s * 0.04, cy, s * 0.42, -0.8, 0.8); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(cx + s * 0.18, cy - s * 0.18); ctx.lineTo(cx + s * 0.44, cy + s * 0.18); ctx.moveTo(cx + s * 0.44, cy - s * 0.18); ctx.lineTo(cx + s * 0.18, cy + s * 0.18); ctx.stroke(); }
    } else if (kind === 'lock') {
      rr(cx - s * 0.28, cy - s * 0.04, s * 0.56, s * 0.42, s * 0.08); ctx.fill(); ctx.lineWidth = s * 0.11; ctx.beginPath(); ctx.arc(cx, cy - s * 0.06, s * 0.17, Math.PI, 0); ctx.stroke();
    } else if (kind === 'back') {
      ctx.lineWidth = s * 0.15; ctx.beginPath(); ctx.moveTo(cx + s * 0.12, cy - s * 0.3); ctx.lineTo(cx - s * 0.18, cy); ctx.lineTo(cx + s * 0.12, cy + s * 0.3); ctx.stroke();
    } else if (kind === 'fwd') {
      ctx.lineWidth = s * 0.15; ctx.beginPath(); ctx.moveTo(cx - s * 0.12, cy - s * 0.3); ctx.lineTo(cx + s * 0.18, cy); ctx.lineTo(cx - s * 0.12, cy + s * 0.3); ctx.stroke();
    }
  }
  function roundBtn(id, kind, cx, cy, r) {
    var pr = btnPress(id), off = pr ? 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.arc(cx, cy + 4, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy + off, r, 0, TAU); ctx.fill();
    icon(kind, cx, cy + off, r * 1.2, TH.acc2); reg(id, cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8);
  }
  function coinPill(x, y, h) {
    var s = '' + save.coins, w = h * 1.3 + s.length * h * 0.42;
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; rr(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#ffc928'; ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h * 0.36, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e09a10'; ctx.lineWidth = 2.5; ctx.stroke();
    txt('$', x + h / 2, y + h / 2 + 1, h * 0.46, '#b87408', null);
    txt(s, x + h * 1.0, y + h / 2 + 1, h * 0.5, TH.acc2, null, 'left');
    return w;
  }

  /* ---------- scenes ---------- */
  function drawTitle() {
    var cx = W / 2, sz = Math.min(W * 0.16, H * 0.115, 100), ty = Math.max(sz * 0.8, H * 0.1);
    var bw0 = Math.min(W * 0.62, 300), bh0 = Math.min(H * 0.085, 64), sh = bh0 * 0.75;
    var jw = Math.min(W * 0.22, 100, (H * 0.92 - sz * 2.35 - bh0 - sh - 70) / 3.7), tot = sz * 2.35 + 3.7 * jw + bh0 + sh + 52;
    ty = Math.max(sz * 1.1, (H - tot) / 2 + sz * 0.6 + 14);
    var wob = Math.sin(clock * 2) * 0.02;
    ctx.save(); ctx.translate(cx, ty); ctx.rotate(wob);
    txt('GUMDROP', 0, 0, sz, '#fff', TH.acc2, 'center', sz * 0.2);
    txt('JAM', 0, sz * 0.95, sz * 1.25, '#ffe14d', TH.acc2, 'center', sz * 0.22);
    ctx.restore();
    var top = ty + sz * 1.75 + 18, gap = jw * 0.4, n = 3, x0 = cx - (n * jw + (n - 1) * gap) / 2 + jw / 2;
    var old = cap; cap = 4;
    for (var i = 0; i < n; i++) {
      var arr = [[0, 6, 0, 6], [2, 2, 2, 2], [8, 8, 9, 9]][i], b = Math.sin(clock * 2.4 + i * 1.7), yy = top + Math.max(0, b) * -jw * 0.12;
      drawJar(x0 + i * (jw + gap), yy, jw, arr, 4, null, i === 1 ? 2 : -1, i === 1 ? 1 : 0);
    }
    cap = old;
    var py = top + 3.7 * jw + 16, pul = 1 + Math.sin(clock * 4) * 0.025;
    ctx.save(); ctx.translate(cx, py + bh0 / 2); ctx.scale(pul, pul); ctx.translate(-cx, -py - bh0 / 2);
    pill('play', cx - bw0 / 2, py, bw0, bh0, TH.acc, TH.acc2, save.lvl > 1 ? 'PLAY  Lv ' + save.lvl : 'PLAY', bh0 * 0.5);
    ctx.restore();
    var sw = bw0 / 2 - 6, sy = py + bh0 + 18;
    pill('levels', cx - bw0 / 2, sy, sw, sh, '#5aa9ff', '#3a7ad0', 'Levels', sh * 0.46);
    pill('themes', cx + 6, sy, sw, sh, '#ffb13d', '#d98a14', 'Themes', sh * 0.46);
    roundBtn('mute', save.mute ? 'mute' : 'sound', W - 36, 36, 22);
    coinPill(14, 14, 38);
  }
  function drawLevels() {
    txt('Levels', W / 2, topH() * 0.5, Math.min(40, W * 0.09), '#fff', TH.acc2);
    roundBtn('back', 'back', 36, topH() * 0.5, 22); coinPill(W - 14 - 100, 16, 34);
    var cols = W > H ? 5 : 4, rows = 4, aw = W - 30, ah = H - topH() - 100, cs = Math.min(aw / cols, ah / rows) * 0.88, gx = (aw - cols * cs) / (cols - 1 || 1);
    gx = Math.min(gx, cs * 0.25); var bw0 = cols * cs + (cols - 1) * gx, x0 = (W - bw0) / 2, y0 = topH() + 14;
    for (var i = 0; i < 20; i++) {
      var n = lvPage * 20 + i + 1; if (n > Lv.MAX) break;
      var r = Math.floor(i / cols), c = i % cols, x = x0 + c * (cs + gx), y = y0 + r * (cs + gx * 0.7), open = n <= save.lvl, st = save.stars[n] || 0, pr = btnPress('L' + n);
      ctx.fillStyle = open ? TH.acc2 : 'rgba(90,80,110,0.4)'; rr(x, y + 4, cs, cs, cs * 0.22); ctx.fill();
      ctx.fillStyle = open ? (st ? '#ffffff' : TH.acc) : 'rgba(200,195,215,0.85)'; rr(x, y + (pr ? 2 : 0), cs, cs, cs * 0.22); ctx.fill();
      if (open) { txt('' + n, x + cs / 2, y + cs * 0.4, cs * 0.34, st ? TH.acc2 : '#fff', null); for (var s = 0; s < 3; s++) star(x + cs * (0.25 + s * 0.25), y + cs * 0.76, cs * 0.11, s < st ? '#ffc928' : (st ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.35)'), null); }
      else icon('lock', x + cs / 2, y + cs / 2, cs * 0.5, 'rgba(110,100,135,0.8)');
      reg('L' + n, x, y, cs, cs + 4);
    }
    var py = H - 62; txt((lvPage + 1) + ' / ' + Math.ceil(Lv.MAX / 20), W / 2, py, 22, '#fff', TH.acc2);
    if (lvPage > 0) roundBtn('pg-', 'back', W / 2 - 80, py, 24); if (lvPage < Math.ceil(Lv.MAX / 20) - 1) roundBtn('pg+', 'fwd', W / 2 + 80, py, 24);
  }
  function drawThemes() {
    txt('Themes', W / 2, topH() * 0.5, Math.min(40, W * 0.09), '#fff', TH.acc2);
    roundBtn('back', 'back', 36, topH() * 0.5, 22); coinPill(W - 14 - 100, 16, 34);
    var land = W > H * 1.2, cols = land ? 2 : 1, cw = Math.min(land ? W * 0.44 : W - 30, 420), chh = Math.min(land ? Math.min(200, (H - topH() - 40) / 2 - 12) : (H - topH() - 30) / 4 - 10, 200);
    for (var i = 0; i < 4; i++) {
      var c = land ? i % 2 : 0, r = land ? Math.floor(i / 2) : i, x = (W - (cols * cw + (cols - 1) * 16)) / 2 + c * (cw + 16), y = topH() + 14 + r * (chh + 12), T = THEMES[i];
      var gr = ctx.createLinearGradient(x, y, x, y + chh); gr.addColorStop(0, T.top); gr.addColorStop(1, T.bot);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; rr(x, y + 4, cw, chh, 20); ctx.fill(); ctx.fillStyle = gr; rr(x, y, cw, chh, 20); ctx.fill();
      if (save.theme === i) { ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; rr(x, y, cw, chh, 20); ctx.stroke(); }
      var jw = chh * 0.235, oldTH = TH, oc = cap; TH = T; cap = 4; var jt = y + chh * 0.06;
      drawJar(x + cw * 0.14, jt, jw, [i, i + 3, i + 6, i + 1], 4, null, -1, 0); drawJar(x + cw * 0.14 + jw * 1.2, jt, jw, [i + 2, i + 2, i + 2, i + 2], 4, null, i + 2, 1); TH = oldTH; cap = oc;
      txt(T.name, x + cw * 0.42, y + chh * 0.25, Math.min(chh * 0.15, cw * 0.075), T.txt, null, 'left');
      var bwid = cw * 0.38, bhei = chh * 0.3, bxx = x + cw - bwid - 12, byy = y + chh - bhei - 12, own = save.owned[i], cur = save.theme === i;
      var lab = cur ? 'Using' : own ? 'Use' : T.cost + ' coins';
      pill('T' + i, bxx, byy, bwid, bhei, cur ? '#9a93b3' : own ? '#2fc77a' : (save.coins >= T.cost ? '#ff9a3d' : '#b7aec8'), cur ? '#7b7496' : own ? '#1e9a5b' : (save.coins >= T.cost ? '#d97613' : '#968da8'), lab, bhei * 0.5);
    }
  }
  function drawGame() {
    var th = topH(), bh0 = botH(), i, k;
    // HUD
    roundBtn('back', 'menu', 34, th * 0.5 + 4, Math.min(22, th * 0.36));
    txt('Level ' + L.n, W / 2, th * 0.4 + 4, Math.min(34, th * 0.5, W * 0.06), '#fff', TH.acc2);
    var parTxt = 'Moves ' + moves; txt(parTxt, W / 2, th * 0.8 + 4, Math.min(18, th * 0.26), TH.txt, null);
    roundBtn('mute', save.mute ? 'mute' : 'sound', W - 34, th * 0.5 + 4, Math.min(22, th * 0.36));
    if (W < 520) coinPill(64, th * 0.5 - 10, 28); else coinPill(72, th * 0.5 - 14, 32);
    // jars
    var shx = shakeT > 0 ? Math.sin(clock * 60) * 3 * shakeT : 0;
    for (i = 0; i < N; i++) {
      var tgtL = sel === i ? 1 : 0; lift[i] += (tgtL - lift[i]) * 0.3;
      var done = isDone(i) && pend[i] === 0;
      if (done && !wasDone[i]) { wasDone[i] = true; sealT[i] = 0.001; bump[i] = 0.4; Snd.seal(); burst(jx[i], jy[i] + jH * 0.4, 22, 220, 9, jars[i][0], 1); floatText(jx[i], jy[i] - 4, 'Yum!', '#fff'); }
      else if (!done) wasDone[i] = false;
      var by1 = bump[i] > 0 ? Math.sin(bump[i] / 0.4 * Math.PI) * 0.07 : 0, lf = lift[i] * 0.5 * 0.8 * jW;
      var glow = hint && (hint[0] === i || hint[1] === i) ? (hint[0] === i ? '#ffe14d' : '#ffffff') : (sel === i ? '#ffffff' : null);
      ctx.save(); ctx.translate(jx[i] + shx, jy[i] + jH - lf); ctx.scale(1 + by1 * 0.6, 1 - by1); ctx.translate(-jx[i], -(jy[i] + jH));
      drawJar(jx[i], jy[i], jW, jars[i], jars[i].length - pend[i], rev[i], sealT[i] > 0 ? jars[i][0] : -1, sealT[i], glow);
      ctx.restore();
      if (hint && hint[0] === i) { var bob = Math.sin(clock * 9) * 5; ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#d98a14'; ctx.lineWidth = 3; ctx.beginPath(); var ax = jx[i], ay = Math.max(jy[i] - 14 + bob - lf, th + 20); ctx.moveTo(ax - 12, ay - 16); ctx.lineTo(ax + 12, ay - 16); ctx.lineTo(ax, ay); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (hint && hint[1] === i) { var bob2 = Math.sin(clock * 9 + 2) * 5; ctx.fillStyle = '#fff'; ctx.strokeStyle = TH.acc2; ctx.lineWidth = 3; ctx.beginPath(); var bx2 = jx[i], by2 = Math.max(jy[i] - 14 + bob2, th + 20); ctx.moveTo(bx2 - 12, by2 - 16); ctx.lineTo(bx2 + 12, by2 - 16); ctx.lineTo(bx2, by2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    // flights
    var d = 0.8 * jW * 0.97;
    for (k = 0; k < FN; k++) {
      if (!fOn[k] || fT[k] < 0) continue; var tt = Math.min(1, fT[k] / 0.3), e = ease(tt);
      var x = fX0[k] + (fX1[k] - fX0[k]) * e, y = fY0[k] + (fY1[k] - fY0[k]) * e - Math.sin(e * Math.PI) * jW * 0.9;
      var stretch = 1 + Math.sin(e * Math.PI) * 0.15; drawBall(fC[k], false, x, y, d, 1 / stretch, stretch);
    }
    // hint text on first levels
    if (L.n <= 2 && !firstMove && phase === 'play') txt(sel >= 0 ? 'Now tap a jar to pour into' : 'Tap a jar, then tap another jar', W / 2, H - bh0 - 14, Math.min(24, W * 0.05), '#fff', TH.acc2);
    // bottom buttons
    var names = ['Undo', 'Hint', '+Jar', 'Retry'], ids = ['undo', 'hint', 'jar', 'restart'], icos = ['undo', 'hint', 'jar', 'restart'], bs = Math.min(66, bh0 * 0.58, (W - 40) / 4.6), gap = Math.min(bs * 0.5, (W - 24 - bs * 4) / 3), tot = bs * 4 + gap * 3, bx0 = (W - tot) / 2, byy = H - bh0 + 4;
    for (i = 0; i < 4; i++) {
      var x0 = bx0 + i * (bs + gap), pr = btnPress(ids[i]), off = pr ? 3 : 0, dim = (i === 2 && jarAdded >= 1) ? 0.45 : 1;
      ctx.globalAlpha = dim; ctx.fillStyle = TH.acc2; rr(x0, byy + 5, bs, bs, bs * 0.3); ctx.fill(); ctx.fillStyle = TH.acc; rr(x0, byy + off, bs, bs, bs * 0.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(x0 + bs * 0.1, byy + off + bs * 0.07, bs * 0.8, bs * 0.3, bs * 0.15); ctx.fill();
      icon(icos[i], x0 + bs / 2, byy + off + bs / 2, bs * 0.62, '#fff'); ctx.globalAlpha = 1;
      txt(names[i], x0 + bs / 2, byy + bs + 18, Math.min(16, bs * 0.27), TH.txt, null);
      reg(ids[i], x0, byy, bs, bs + 24);
      var badge = '', ad = false;
      if (i === 0) { if (undoLeft > 0) badge = '' + undoLeft; else ad = true; } else if (i === 1) { if (hintLeft <= 0) ad = true; } else if (i === 2) { if (jarAdded < 1) ad = true; }
      if (badge || ad) {
        var bxx = x0 + bs - 4, byy2 = byy + off + 4, br = bs * 0.2; ctx.fillStyle = ad ? '#ffc928' : '#fff'; ctx.beginPath(); ctx.arc(bxx, byy2, br, 0, TAU); ctx.fill(); ctx.strokeStyle = ad ? '#d98a14' : TH.acc2; ctx.lineWidth = 2; ctx.stroke();
        if (ad) { ctx.fillStyle = '#9a5a00'; ctx.beginPath(); ctx.moveTo(bxx - br * 0.3, byy2 - br * 0.45); ctx.lineTo(bxx + br * 0.55, byy2); ctx.lineTo(bxx - br * 0.3, byy2 + br * 0.45); ctx.closePath(); ctx.fill(); }
        else txt(badge, bxx, byy2 + 1, br * 1.2, TH.acc2, null);
      }
    }
    // toast
    if (toastT > 0) { var ta = Math.min(1, toastT * 2); ctx.globalAlpha = ta; var tw = Math.min(W - 30, 360); ctx.fillStyle = 'rgba(50,30,70,0.82)'; rr(W / 2 - tw / 2, H * 0.14, tw, 40, 20); ctx.fill(); txt(toast, W / 2, H * 0.14 + 21, Math.min(19, tw / (toast.length * 0.55 + 1)), '#fff', null); ctx.globalAlpha = 1; }
    if (phase === 'won') drawWin();
  }
  function drawWin() {
    var a = ease(phT / 0.35); ctx.fillStyle = 'rgba(30,10,50,' + (0.5 * a) + ')'; ctx.fillRect(0, 0, W, H);
    var pw = Math.min(W - 30, 400), ph = Math.min(H - 30, 420), px = (W - pw) / 2, py = (H - ph) / 2 - (1 - a) * 40 - 10;
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,0.15)'; rr(px, py + 8, pw, ph, 30); ctx.fill(); ctx.fillStyle = '#fff'; rr(px, py, pw, ph, 30); ctx.fill();
    ctx.fillStyle = TH.acc; rr(px, py, pw, ph * 0.22, 30); ctx.fill(); ctx.fillRect(px, py + ph * 0.1, pw, ph * 0.12 - 2);
    txt(stars === 3 ? 'Perfect!' : 'Sweet!', W / 2, py + ph * 0.115, Math.min(44, pw * 0.11), '#fff', TH.acc2);
    for (var s = 0; s < 3; s++) {
      var t = ease((phT - 0.4 - s * 0.35) / 0.35), sx = W / 2 + (s - 1) * pw * 0.26, sy = py + ph * 0.38 - (s === 1 ? 10 : 0), rs = pw * (s === 1 ? 0.15 : 0.12);
      star(sx, sy, rs, 'rgba(0,0,0,0.1)', null);
      if (s < stars && t > 0) { star(sx, sy, rs * (0.4 + 0.6 * t + Math.sin(t * Math.PI) * 0.25), '#ffc928', '#e09a10'); }
    }
    txt('Level ' + L.n + ' cleared in ' + moves + ' moves', W / 2, py + ph * 0.56, Math.min(20, pw * 0.05), TH.txt, null);
    var cr = ease((phT - 1.2) / 0.3); if (cr > 0) { ctx.globalAlpha = a * cr; var cx0 = W / 2 - 40; ctx.fillStyle = '#ffc928'; ctx.beginPath(); ctx.arc(cx0, py + ph * 0.65, 16, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e09a10'; ctx.lineWidth = 3; ctx.stroke(); txt('+' + reward, cx0 + 28, py + ph * 0.65 + 1, 30, '#c27a0a', null, 'left'); }
    ctx.globalAlpha = a;
    var bw0 = pw * 0.8, bh1 = Math.min(56, ph * 0.13), by1 = py + ph * 0.72;
    pill('next', W / 2 - bw0 / 2, by1, bw0, bh1, '#2fc77a', '#1e9a5b', 'Next level', bh1 * 0.46);
    if (!doubled) pill('x2', W / 2 - bw0 / 2, by1 + bh1 + 14, bw0, bh1 * 0.8, '#ffb13d', '#d98a14', 'x2 coins  (watch ad)', bh1 * 0.36);
    ctx.globalAlpha = 1;
  }

  /* ---------- update / loop ---------- */
  function update(dt) {
    clock += dt; if (toastT > 0) toastT -= dt; if (shakeT > 0) shakeT -= dt;
    var i, k;
    for (i = 0; i < BN; i++) { bY[i] -= bV[i] * dt; if (bY[i] < -bR[i]) { bY[i] = H + bR[i]; bX[i] = Math.random() * W; } }
    for (i = 0; i < PN; i++) if (pL[i] > 0) { pL[i] -= dt; pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt; pVY[i] += 520 * dt; }
    for (i = 0; i < TN; i++) if (tOn[i]) { tT[i] += dt; if (tT[i] > 1.1) tOn[i] = 0; }
    if (scene !== 'game') return;
    for (i = 0; i < N; i++) { if (bump[i] > 0) bump[i] = Math.max(0, bump[i] - dt); if (sealT[i] > 0 && sealT[i] < 1) sealT[i] = Math.min(1, sealT[i] + dt * 3); }
    for (k = 0; k < FN; k++) if (fOn[k]) {
      var was = fT[k]; fT[k] += dt;
      if (was < 0 && fT[k] >= 0) Snd.pour(fK[k]);
      if (fT[k] >= 0.3) {
        fOn[k] = 0; fLive--; var j = fJ[k]; if (pend[j] > 0) pend[j]--; bump[j] = Math.max(bump[j], 0.22);
        slotPos(j, jars[j].length - 1 - pend[j], 0); burst(fX1[k], fY1[k] + 8, 4, 70, 5, fC[k], 0); Snd.land(fK[k]);
      }
    }
    if (hint) { hintT -= dt; if (hintT <= 0) hint = null; }
    if (phase === 'play') {
      idle += dt;
      if (idle > 6 && L.n <= 3 && !hint && fLive === 0) { var sol = Lv.solve(Lv.toStr(jars), cap, 8000, 2.5); if (sol && sol.length) { hint = sol[0]; hintT = 3; } idle = 0; }
      if (fLive === 0 && checkWin()) { phase = 'wait'; phT = 0; }
      else if (fLive === 0 && !anyMove() && !toastT) { say('No moves left - Undo or add a jar!'); shakeT = 0.3; }
    } else if (phase === 'wait') {
      phT += dt; if (phT > 0.9) {
        phase = 'won'; phT = 0; stars = calcStars(); reward = 8 + stars * 4 + Math.min(20, Math.floor(L.n / 10) * 2); save.coins += reward;
        if (!save.stars[L.n] || save.stars[L.n] < stars) save.stars[L.n] = stars; if (save.lvl <= L.n) save.lvl = L.n + 1; saveNow();
        P.gameplayStop(); P.happyTime(); Snd.win();
        for (i = 0; i < 40; i++) burst(Math.random() * W, H * 0.2 + Math.random() * H * 0.3, 1, 200, 9, -1, 1);
      }
    } else if (phase === 'won') {
      var before = phT; phT += dt;
      for (var s = 0; s < 3; s++) { var ts = 0.4 + s * 0.35 + 0.35; if (before < ts && phT >= ts && s < stars) { Snd.star(s); burst(W / 2 + (s - 1) * 100, H / 2 - 60, 14, 220, 8, -1, 1); } }
      if (before < 1.2 && phT >= 1.2) Snd.coin();
    }
  }
  function drawParticles() {
    for (var i = 0; i < PN; i++) if (pL[i] > 0) {
      var a = Math.min(1, pL[i] / pM[i] * 1.5); ctx.globalAlpha = a; ctx.fillStyle = COLS[pC[i]];
      if (pK[i] === 1) { star(pX[i], pY[i], pS[i] * 1.3, COLS[pC[i]], null); } else { ctx.beginPath(); ctx.arc(pX[i], pY[i], pS[i] * (0.4 + a * 0.6), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < TN; i++) if (tOn[i]) { var f = tT[i] / 1.1; ctx.globalAlpha = 1 - f * f; txt(tStr[i], tX[i], tY[i] - f * 50, 28, tCol[i], TH.acc2); ctx.globalAlpha = 1; }
  }
  var last = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    update(dt); render(); requestAnimationFrame(frame);
  }
  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); bn = 0; drawBg();
    if (scene === 'title') drawTitle(); else if (scene === 'levels') drawLevels(); else if (scene === 'themes') drawThemes(); else drawGame();
    drawParticles();
    if (scene !== 'game' && toastT > 0) { ctx.globalAlpha = Math.min(1, toastT * 2); var tw = Math.min(W - 30, 320); ctx.fillStyle = 'rgba(50,30,70,0.82)'; rr(W / 2 - tw / 2, H - 80, tw, 40, 20); ctx.fill(); txt(toast, W / 2, H - 59, 19, '#fff', null); ctx.globalAlpha = 1; }
  }

  /* ---------- boot + test hooks ---------- */
  loadSave(); TH = THEMES[save.theme] || THEMES[0]; Snd.setMute(save.mute);
  buildSprites(); resize();
  requestAnimationFrame(frame);
  P.init(function () { P.loadingStop(); });
  window.G = {
    press: press, start: startLevel, solve: function () { return Lv.solve(Lv.toStr(jars), cap, 60000, 2); },
    move: function (a, b) { return doMove(a, b); },
    jar: function (i) { return [jx[i], jy[i] + jH * 0.55]; },
    btn: function (id) { for (var i = 0; i < bn; i++) if (bid[i] === id) return [bx[i] + bw[i] / 2, by[i] + bh[i] / 2]; return null; },
    advance: function (s) { var n = Math.ceil(s / 0.016); for (var i = 0; i < n; i++) update(0.016); },
    auto: function () {
      var sol = Lv.solve(Lv.toStr(jars), cap, 60000, 2); if (!sol) return { ok: false };
      for (var i = 0; i < sol.length; i++) { if (!doMove(sol[i][0], sol[i][1])) return { ok: false, at: i }; G.advance(0.5); }
      G.advance(2); return { ok: phase === 'won', moves: moves, par: L.par, stars: stars };
    },
    state: function () { return { scene: scene, phase: phase, moves: moves, N: N, coins: save.coins, lvl: save.lvl, undoLeft: undoLeft, jarAdded: jarAdded, jars: jars.map(function (a) { return a.join(''); }), sel: sel }; },
    setSave: function (o) { for (var k in o) save[k] = o[k]; saveNow(); TH = THEMES[save.theme]; bgKey = ''; },
    icon: function () { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.fillStyle = '#ffd1e8'; g.fillRect(0, 0, 256, 256); g.drawImage(SPR[0], 20, 60, 120, 120); g.drawImage(SPR[6], 110, 80, 130, 130); g.drawImage(SPR[2], 70, 20, 110, 110); return c.toDataURL('image/png'); },
    sprite: function (i) { return SPR[i].toDataURL('image/png'); }
  };
})();
