/* game.js - Sway Away: one-touch swinging arcade. Hold = grab nearest bloom, release = fly. */
(function () {
  'use strict';
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var FONT = '"Trebuchet MS","Segoe UI",Verdana,Arial,sans-serif';
  var P = window.Platform, A = window.Art, Snd = window.Snd;
  var TAU = Math.PI * 2;
  var SAVEKEY = 'swayaway_v1';
  var save = { best: 0, coins: 0, owned: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0], skin: 0, mute: 0, runs: 0, m: { day: '', list: [] } };
  function loadSave() { try { var s = localStorage.getItem(SAVEKEY); if (s) { var o = JSON.parse(s); for (var k in o) save[k] = o[k]; } } catch (e) {} }
  function saveNow() { try { localStorage.setItem(SAVEKEY, JSON.stringify(save)); } catch (e) {} }

  /* ---------- tuning ---------- */
  var GRAV = 950, RANGE = 320, HITR = 17, GROUND = 462, MINL = 90, UNIT = 40;
  var W = 800, H = 450, DPR = 1, S = 1, u = 1, viewW = 800;

  /* ---------- state ---------- */
  var scene = 'title', t = 0, clock = 0, last = 0, manual = false;
  var px, py, vx, vy, att, rope, held, dead, deadT, camX, camMin, dist, coinsRun, bankedRun, swings, flyT, invuln, runT, started, usedCont, doubled, isNewBest, overT, mileNext, coinCombo, comboT, shake, shakeX, shakeY, introHint, rot, sq;
  var anchors = [], coins = [], hazards = [], nextX = 0, prevY = 140, genCount = 0;
  var lastWhy = '', toast = '', toastT = 0, pressId = '', pressT = 0, deaths = 0, adBusy = false, flashT = 0;
  var trX = new Float32Array(16), trY = new Float32Array(16), trN = 0;

  /* ---------- pools ---------- */
  var PN = 220, pX = new Float32Array(PN), pY = new Float32Array(PN), pVX = new Float32Array(PN), pVY = new Float32Array(PN), pL = new Float32Array(PN), pM = new Float32Array(PN), pS = new Float32Array(PN), pR = new Float32Array(PN), pC = new Uint8Array(PN), pK = new Uint8Array(PN), pNext = 0;
  var PCOL = ['#ff8fb8', '#ffd23a', '#7be0ff', '#a47bff', '#8aef8a', '#ffffff'];
  function burst(x, y, n, spread, size, kind, c0) {
    for (var i = 0; i < n; i++) {
      var q = pNext, a = Math.random() * TAU, v = (0.3 + Math.random()) * spread; pNext = (pNext + 1) % PN;
      pX[q] = x; pY[q] = y; pVX[q] = Math.cos(a) * v; pVY[q] = Math.sin(a) * v - spread * 0.25; pL[q] = pM[q] = 0.45 + Math.random() * 0.5;
      pS[q] = size * (0.6 + Math.random() * 0.7); pR[q] = Math.random() * TAU; pC[q] = c0 === undefined ? (Math.random() * 5) | 0 : c0; pK[q] = kind || 0;
    }
  }
  var FN = 8, fT = new Float32Array(FN), fX = new Float32Array(FN), fY = new Float32Array(FN), fS = new Float32Array(FN), fStr = [], fCol = [], fOn = new Uint8Array(FN), fNext = 0;
  function floatText(x, y, str, col, size) { var q = fNext; fNext = (fNext + 1) % FN; fOn[q] = 1; fT[q] = 0; fX[q] = x; fY[q] = y; fStr[q] = str; fCol[q] = col; fS[q] = size || 22; }

  /* ---------- rng / missions ---------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
  var MIS = {
    dist: { txt: function (n) { return 'Reach ' + n + 'm in one run'; }, tg: [100, 160, 240], rw: [30, 45, 70], max: true },
    coins: { txt: function (n) { return 'Collect ' + n + ' coins'; }, tg: [30, 50, 80], rw: [30, 45, 65] },
    swings: { txt: function (n) { return 'Grab ' + n + ' blooms'; }, tg: [30, 50, 80], rw: [30, 45, 65] },
    runs: { txt: function (n) { return 'Play ' + n + ' runs'; }, tg: [3, 5, 8], rw: [25, 40, 60] }
  };
  var MK = ['dist', 'coins', 'swings', 'runs'];
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function ensureMissions() {
    var day = dayKey(); if (save.m && save.m.day === day && save.m.list.length === 3) return;
    var r = rng(hash(day)), keys = MK.slice(), list = [];
    for (var i = 0; i < 3; i++) { var k = keys.splice((r() * keys.length) | 0, 1)[0], tier = Math.min(2, (r() * 3) | 0); list.push({ k: k, tg: MIS[k].tg[tier], rw: MIS[k].rw[tier], p: 0, done: 0 }); }
    save.m = { day: day, list: list }; saveNow();
  }
  function mEvent(k, n) {
    ensureMissions();
    for (var i = 0; i < 3; i++) {
      var m = save.m.list[i]; if (m.k !== k || m.done) continue;
      if (MIS[k].max) m.p = Math.max(m.p, n); else m.p += n;
      if (m.p >= m.tg) { m.p = m.tg; m.done = 1; save.coins += m.rw; toast = 'Mission done! +' + m.rw + ' coins'; toastT = 2.6; Snd.mission(); }
    }
  }

  /* ---------- world generation ---------- */
  function resetWorld() {
    anchors.length = 0; coins.length = 0; hazards.length = 0; genCount = 0; prevY = 140;
    anchors.push({ x: 0, y: 140, ph: 0, hot: 0 }); nextX = 0;
    px = -105; py = 252; vx = 0; vy = 0; att = anchors[0]; rope = Math.sqrt(105 * 105 + 112 * 112); held = false; dead = false; deadT = 0;
    camX = px - 0.34 * viewW; camMin = camX; dist = 0; coinsRun = 0; bankedRun = 0; swings = 0; flyT = 0; invuln = 0; runT = 0; started = false; usedCont = false; doubled = false; isNewBest = false;
    mileNext = 100; coinCombo = 0; comboT = 0; shake = 0; introHint = 1; rot = 0; sq = 1; trN = 0; flashT = 0;
    for (var i = 0; i < PN; i++) pL[i] = 0; for (i = 0; i < FN; i++) fOn[i] = 0;
    gen();
  }
  function gen() {
    var lim = camX + viewW + 500, a, b, i, r = Math.random;
    while (nextX < lim) {
      var dm = Math.max(0, nextX) / UNIT, gap = 150 + Math.min(dm * 1.1, 62) + r() * 55;
      var ny = prevY + (r() - 0.5) * (80 + Math.min(dm, 60)); ny = Math.max(90, Math.min(235, ny));
      a = anchors[anchors.length - 1]; b = { x: a.x + gap, y: ny, ph: r() * 6, hot: 0 }; anchors.push(b); genCount++;
      // coin arc between a and b
      var cr = r();
      if (cr < 0.75) {
        var n = 3 + ((r() * 3) | 0), base = (a.y + b.y) / 2 + 85, amp = 34 + r() * 30;
        for (i = 0; i < n; i++) { var f = (i + 1) / (n + 1); coins.push({ x: a.x + gap * f, y: a.y + (b.y - a.y) * f + 78 - Math.sin(f * Math.PI) * amp, got: 0, ph: r() * 6 }); }
      } else if (cr < 0.9) { coins.push({ x: b.x, y: b.y + 60 + r() * 40, got: 0, ph: 0 }); coins.push({ x: b.x + 24, y: b.y + 84 + r() * 30, got: 0, ph: 1 }); }
      // hazards
      var hp = dm < 20 ? 0 : Math.min(0.35, 0.08 + (dm - 20) * 0.0025);
      if (r() < hp) {
        if (dm > 90 && r() < 0.35) hazards.push({ k: 1, x: a.x + gap * 0.5, y: 150 + r() * 80, bx: a.x + gap * 0.5, by: 150 + r() * 80, r: 17, ph: r() * 6, sp: 1.3 + r(), amp: 60 });
        else { var hy = 372 + r() * 50; hazards.push({ k: 0, x: a.x + gap * (0.4 + r() * 0.2), y: hy, bx: a.x + gap * 0.5, by: hy, r: 18, ph: r() * 6, sp: 1.6 + r(), amp: 16 }); }
      }
      nextX = b.x; prevY = ny;
    }
    // cull
    var cut = camX - 320;
    while (anchors.length > 2 && anchors[0].x < cut && anchors[0] !== att) anchors.shift();
    while (coins.length && coins[0].x < cut) coins.shift();
    while (hazards.length && hazards[0].x < cut - 200) hazards.shift();
  }
  function pick() {
    var best = null, bd = 1e9;
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i], dx = a.x - px, dy = a.y - py;
      if (dx < -8 || dy > -30 || dx > RANGE) continue;
      var d = Math.sqrt(dx * dx + dy * dy); if (d > RANGE) continue;
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }

  /* ---------- game flow ---------- */
  function startRun() {
    Snd.init(); resetWorld(); scene = 'play'; ensureMissions(); mEvent('runs', 1); save.runs++; saveNow();
  }
  function pressDown() {
    if (scene !== 'play' || dead) return;
    held = true;
    if (!started) { started = true; P.gameplayStart(); }
    if (!att) tryLatch();
  }
  function pressUp() {
    if (!held) return;
    held = false;
    if (scene !== 'play' || dead) return;
    if (att) {
      att = null; introHint = 0; Snd.release(); flyT = 0; burst(px, py, 6, 90, 5, 2, 5); sq = 1.35;
    }
  }
  function tryLatch() {
    var a = pick(); if (!a) return;
    att = a; var dx = px - a.x, dy = py - a.y; rope = Math.max(MINL, Math.sqrt(dx * dx + dy * dy));
    swings++; mEvent('swings', 1); Snd.latch(Math.min(6, swings >> 2)); a.hot = 0.35; burst(a.x, a.y, 8, 120, 6, 1, 1); sq = 0.8;
  }
  function bank() { var d = coinsRun - bankedRun; if (d > 0) { save.coins += d; bankedRun = coinsRun; } }
  function die(why) {
    if (dead) return; dead = true; lastWhy = why; deadT = 0; att = null; held = false; shake = 0.5; Snd.die(); P.gameplayStop();
    burst(px, py, 22, 280, 8, 0, undefined); flashT = 0.25; deaths++;
    vy = -420; vx = Math.max(60, vx * 0.3);
    bank(); mEvent('coins', 0); var d = (dist / UNIT) | 0;
    isNewBest = d > save.best; if (isNewBest) save.best = d; saveNow();
  }
  function showOver() { scene = 'over'; overT = 0; if (isNewBest) Snd.best(); }
  function revive() {
    var a = null, i; for (i = 0; i < anchors.length; i++) if (anchors[i].x > camX + 0.3 * viewW) { a = anchors[i]; break; }
    if (!a) a = anchors[anchors.length - 1];
    px = a.x - 100; py = a.y + 115; vx = 160; vy = 0; att = a; rope = Math.sqrt(100 * 100 + 115 * 115); dead = false; deadT = 0; invuln = 1.6; held = false; scene = 'play'; usedCont = true;
    camX = Math.min(camX, px - 0.34 * viewW); camMin = camX; for (i = hazards.length - 1; i >= 0; i--) if (Math.abs(hazards[i].x - a.x) < 260) hazards.splice(i, 1);
    P.gameplayStart(); burst(px, py, 14, 160, 6, 1, 5); introHint = 0;
  }

  function step(dt) {
    var i, n = dt > 0.02 ? 3 : 2, h = dt / n;
    for (i = 0; i < PN; i++) if (pL[i] > 0) { pL[i] -= dt; pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt; pVY[i] += (pK[i] === 1 ? 0 : 400) * dt; pR[i] += dt * 4; }
    for (i = 0; i < FN; i++) if (fOn[i]) { fT[i] += dt; if (fT[i] > 0.9) fOn[i] = 0; }
    if (shake > 0) shake = Math.max(0, shake - dt * 1.6); if (flashT > 0) flashT -= dt; if (toastT > 0) toastT -= dt; if (comboT > 0) comboT -= dt; else coinCombo = 0;
    for (i = 0; i < anchors.length; i++) if (anchors[i].hot > 0) anchors[i].hot -= dt;
    if (pressT > 0) pressT -= dt;
    if (scene === 'over') { overT += dt; }
    if (scene !== 'play' && scene !== 'over') return;
    if (invuln > 0) invuln -= dt;
    if (dead) {
      deadT += dt; vy += GRAV * dt; px += vx * dt; py += vy * dt; rot += dt * 9; if (deadT > 1.05 && scene === 'play') showOver();
      return;
    }
    runT += dt;
    // physics
    for (var s = 0; s < n; s++) {
      vy += GRAV * h;
      if (att) {
        if (held && rope > MINL) rope = Math.max(MINL, rope - 28 * h);
        px += vx * h; py += vy * h;
        var dx = px - att.x, dy = py - att.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > rope) {
          var nx = dx / d, ny = dy / d; px = att.x + nx * rope; py = att.y + ny * rope;
          var vn = vx * nx + vy * ny; if (vn > 0) { vx -= nx * vn; vy -= ny * vn; }
        }
        var sp2 = vx * vx + vy * vy; if (sp2 < 560 * 560 && vx > -20) { var k = 1 + 0.32 * h; vx *= k; vy *= k; }
      } else { px += vx * h; py += vy * h; flyT += h; }
    }
    if (!att && held) tryLatch();
    if (py < -110) { py = -110; if (vy < 0) vy *= -0.2; }
    if (dist < px) dist = px;
    // camera
    if (started) camMin += (runT > 2.5 ? 52 + Math.max(0, dist) * 0.0075 : 0) * dt;
    var tx = px - 0.34 * viewW; if (tx > camX) camX += (tx - camX) * Math.min(1, dt * 6);
    if (camX < camMin) camX = camMin;
    gen();
    var dm = (dist / UNIT) | 0;
    if (dm >= mileNext) { mileNext += 100; Snd.mile(); floatText(px, py - 50, dm + 'm!', '#fff6a8', 30); burst(px, py, 14, 200, 6, 1, 1); }
    if (started) mEvent('dist', dm);
    // collisions: coins
    for (i = 0; i < coins.length; i++) {
      var c = coins[i]; if (c.got || c.x < px - 60 || c.x > px + 60) continue;
      var ddx = c.x - px, ddy = c.y - py; if (ddx * ddx + ddy * ddy < 44 * 44) {
        c.got = 1; coinsRun++; coinCombo++; comboT = 0.8; Snd.coin(coinCombo); burst(c.x, c.y, 6, 120, 5, 1, 1); floatText(c.x, c.y - 20, '+1', '#fff0a0', 20); mEvent('coins', 1);
      }
    }
    for (i = 0; i < hazards.length; i++) {
      var hz = hazards[i]; hz.ph += dt * hz.sp;
      if (hz.k === 0) hz.y = hz.by + Math.sin(hz.ph) * hz.amp; else { hz.x = hz.bx + Math.sin(hz.ph) * hz.amp * 1.4; hz.y = hz.by + Math.cos(hz.ph * 0.7) * 22; }
      if (invuln <= 0 && hz.x > px - 70 && hz.x < px + 70) { var hx = hz.x - px, hy = hz.y - py; if (hx * hx + hy * hy < (hz.r + HITR) * (hz.r + HITR)) { die('hazard'); return; } }
    }
    if (invuln <= 0 && py + HITR > GROUND) { die('thorns'); return; }
    if (invuln <= 0 && px < camX + 10) { die('fog'); return; }
    if (py + HITR > GROUND && invuln > 0) { py = GROUND - HITR; if (vy > 0) vy = -500; }
    // visuals
    if (sq !== 1) sq += (1 - sq) * Math.min(1, dt * 10);
    if (trN < 16) trN++; for (i = 15; i > 0; i--) { trX[i] = trX[i - 1]; trY[i] = trY[i - 1]; } trX[0] = px; trY[0] = py;
  }

  /* ---------- layout / UI helpers ---------- */
  var hits = [], hN = 0; for (var hi = 0; hi < 24; hi++) hits.push({ x: 0, y: 0, w: 0, h: 0, id: '' });
  function addHit(id, x, y, w, h) { var q = hits[hN++ % 24]; q.x = x; q.y = y; q.w = w; q.h = h; q.id = id; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
  function txt(s, x, y, size, fill, stroke, align, lw) {
    ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (stroke) { ctx.lineWidth = lw || size * 0.2; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }
  function button(id, x, y, w, h, label, col, dark, size) {
    var down = pressId === id && pressT > 0, off = down ? 3 * u : 0;
    addHit(id, x, y, w, h);
    rr(x, y + 5 * u, w, h, h * 0.3); ctx.fillStyle = dark; ctx.fill();
    rr(x, y + off, w, h, h * 0.3); ctx.fillStyle = col; ctx.fill();
    rr(x + 4 * u, y + off + 3 * u, w - 8 * u, h * 0.42, h * 0.25); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    if (label) txt(label, x + w / 2, y + off + h / 2 + 1, size || h * 0.42, '#fff', dark, 'center', (size || h * 0.42) * 0.16);
  }
  function drawSpeaker(x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.22); ctx.lineTo(-r * 0.22, -r * 0.22); ctx.lineTo(r * 0.12, -r * 0.5); ctx.lineTo(r * 0.12, r * 0.5); ctx.lineTo(-r * 0.22, r * 0.22); ctx.lineTo(-r * 0.5, r * 0.22); ctx.closePath(); ctx.fill();
    if (!save.mute) { ctx.beginPath(); ctx.arc(r * 0.1, 0, r * 0.35, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(r * 0.1, 0, r * 0.6, -0.8, 0.8); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.3); ctx.lineTo(r * 0.7, r * 0.3); ctx.moveTo(r * 0.7, -r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.stroke(); }
    ctx.restore();
  }
  function muteBtn(x, y, r) {
    addHit('mute', x - r, y - r, r * 2, r * 2); ctx.beginPath(); ctx.arc(x, y + 3 * u, r, 0, TAU); ctx.fillStyle = 'rgba(70,40,110,0.55)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = save.mute ? '#9a8fb8' : '#7a5cd6'; ctx.fill(); drawSpeaker(x, y, r);
  }
  function coinPill(x, y, h) {
    var s = '' + save.coins; ctx.font = 'bold ' + h * 0.6 + 'px ' + FONT; var tw = ctx.measureText(s).width, w = tw + h * 1.5;
    rr(x - w, y, w, h, h / 2); ctx.fillStyle = 'rgba(70,40,110,0.55)'; ctx.fill();
    ctx.drawImage(A.coin, x - w + h * 0.1, y + h * 0.08, h * 0.84, h * 0.84); txt(s, x - w + h * 1.05, y + h / 2 + 1, h * 0.6, '#fff', null, 'left');
  }

  /* ---------- background ---------- */
  var PAL = [
    [[110, 205, 255], [226, 249, 255], [160, 228, 176], [112, 202, 146], [255, 244, 170]],
    [[255, 140, 150], [255, 230, 176], [255, 176, 170], [222, 130, 160], [255, 250, 210]],
    [[44, 40, 118], [140, 112, 196], [100, 96, 176], [66, 64, 142], [255, 250, 230]]
  ], cur = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], curS = ['', '', '', '', ''], palKey = -1, night = 0;
  function palette() {
    var ph = ((Math.max(0, dist) / UNIT) / 260) % 3, i0 = Math.floor(ph), f = ph - i0, i1 = (i0 + 1) % 3, e = f < 0.6 ? 0 : (f - 0.6) / 0.4; e = e * e * (3 - 2 * e);
    var key = (i0 * 50 + e * 50) | 0; night = i0 === 2 ? 1 - e : (i0 === 1 ? e : 0); night = i0 === 2 ? 1 - e : (i0 === 1 ? e : 0);
    if (key === palKey) return; palKey = key;
    for (var k = 0; k < 5; k++) { for (var c = 0; c < 3; c++) cur[k][c] = (PAL[i0][k][c] + (PAL[i1][k][c] - PAL[i0][k][c]) * e) | 0; curS[k] = 'rgb(' + cur[k][0] + ',' + cur[k][1] + ',' + cur[k][2] + ')'; }
  }
  function drawBack(cam) {
    palette();
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, curS[0]); g.addColorStop(1, curS[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var i;
    if (night > 0.05) { ctx.fillStyle = 'rgba(255,255,255,' + (night * 0.9).toFixed(2) + ')'; for (i = 0; i < 28; i++) { var sx = ((i * 137 + 40 - cam * 0.02 * S) % W + W) % W, sy = (i * 71 % 100) / 100 * H * 0.6, sr = (1 + (i % 3)) * u; ctx.fillRect(sx, sy, sr, sr); } }
    ctx.fillStyle = curS[4]; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(W * 0.78 - ((cam * 0.01) % 40), H * 0.2 + night * H * 0.1, 38 * u + 10, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (i = 0; i < 7; i++) {
      var span = W + 300 * u, cx = (((i * 331 * u - cam * 0.12 * S) % span) + span) % span - 150 * u, cy = H * (0.1 + (i * 37 % 60) / 220) + 20, r = (24 + (i % 3) * 8) * u;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.arc(cx + r * 1.1, cy + r * 0.2, r * 0.8, 0, TAU); ctx.arc(cx - r * 1.1, cy + r * 0.25, r * 0.7, 0, TAU); ctx.fill();
    }
    for (var L = 0; L < 2; L++) {
      var par = L ? 0.38 : 0.2, base = H * (L ? 0.78 : 0.7), amp = (L ? 30 : 46) * u, fr = L ? 0.006 : 0.004;
      ctx.fillStyle = curS[2 + L]; ctx.beginPath(); ctx.moveTo(0, H);
      for (var x = 0; x <= W + 24; x += 24) { var wx = x + cam * par * S; ctx.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(wx * fr / u * 1.5 + L * 2) * 0.7 + 0.3 * Math.sin(wx * fr * 2.7 / u + L))); }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    }
  }

  /* ---------- drawing the world ---------- */
  function skin() { return A.skins[save.skin] || A.skins[0]; }
  function drawCritter(x, y, ang, sc, sprite, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, 2 - sc); ctx.drawImage(sprite, -r, -r, r * 2, r * 2); ctx.restore();
  }
  function drawWorld() {
    var i, cx0 = camX, vh = H / S, yTop = 260 - vh / 2, yBot = 260 + vh / 2;
    var shx = shake > 0 ? (Math.random() - 0.5) * shake * 16 : 0, shy = shake > 0 ? (Math.random() - 0.5) * shake * 16 : 0;
    drawBack(cx0);
    ctx.save(); ctx.translate(-cx0 * S + shx, H / 2 - 260 * S + shy); ctx.scale(S, S);
    var x0 = cx0 - 40, x1 = cx0 + viewW + 40;
    // ground
    ctx.fillStyle = curS[3]; ctx.fillRect(x0, GROUND + 22, x1 - x0, yBot - GROUND);
    ctx.fillStyle = 'rgba(40,20,70,0.22)'; ctx.fillRect(x0, GROUND + 22, x1 - x0, yBot - GROUND);
    ctx.fillStyle = '#6a46b8'; ctx.beginPath(); var sx = Math.floor(x0 / 34) * 34;
    for (; sx < x1; sx += 34) { ctx.moveTo(sx, GROUND + 26); ctx.lineTo(sx + 17, GROUND - 22 - ((sx / 34) & 1) * 8); ctx.lineTo(sx + 34, GROUND + 26); }
    ctx.fill(); ctx.fillStyle = '#9a76f0'; ctx.beginPath(); sx = Math.floor(x0 / 34) * 34;
    for (; sx < x1; sx += 34) { ctx.moveTo(sx + 6, GROUND + 14); ctx.lineTo(sx + 17, GROUND - 14 - ((sx / 34) & 1) * 8); ctx.lineTo(sx + 17, GROUND + 14); }
    ctx.fill();
    ctx.fillStyle = '#7a4fd6'; ctx.fillRect(x0, GROUND + 22, x1 - x0, 10);
    // coins
    var spinT = clock * 4;
    for (i = 0; i < coins.length; i++) { var c = coins[i]; if (c.got || c.x < x0 - 20 || c.x > x1) continue; var w = 15 * Math.abs(Math.cos(spinT + c.ph)) + 3; ctx.drawImage(A.coin, c.x - w, c.y - 15 + Math.sin(clock * 3 + c.ph) * 3, w * 2, 30); }
    // hazards
    for (i = 0; i < hazards.length; i++) {
      var hz = hazards[i]; if (hz.x < x0 - 40 || hz.x > x1 + 40) continue;
      if (hz.k === 0) { ctx.save(); ctx.translate(hz.x, hz.y); ctx.rotate(hz.ph * 0.6); ctx.drawImage(A.urchin, -34, -34, 68, 68); ctx.restore(); }
      else { ctx.drawImage(A.bee, hz.x - 28, hz.y - 28 + Math.sin(clock * 20) * 2, 56, 56); }
    }
    // anchors
    var cand = (!dead && !att && scene === 'play') ? pick() : null;
    for (i = 0; i < anchors.length; i++) {
      var a = anchors[i]; if (a.x < x0 - 60 || a.x > x1 + 60) continue;
      var bob = Math.sin(clock * 1.6 + a.ph) * 3, sc = 1 + (a.hot > 0 ? a.hot * 0.9 : 0), r = 26 * sc;
      ctx.strokeStyle = '#7bbf63'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y - 30); ctx.quadraticCurveTo(a.x + 10, (a.y + yTop) / 2, a.x, yTop - 20); ctx.stroke();
      ctx.save(); ctx.translate(a.x, a.y + bob); ctx.rotate(Math.sin(clock + a.ph) * 0.1 + (a.hot > 0 ? a.hot * 2 : 0)); ctx.drawImage(a === cand || a === att ? A.bloomOn : A.bloom, -r, -r, r * 2, r * 2); ctx.restore();
      if (a === cand) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -clock * 30; ctx.beginPath(); ctx.arc(a.x, a.y + bob, 40 + Math.sin(clock * 8) * 3, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    }
    // trail
    if (!att && !dead && started) { for (i = 2; i < trN; i += 2) { ctx.globalAlpha = (1 - i / 16) * 0.35; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(trX[i], trY[i], 13 * (1 - i / 20), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    // rope + critter
    var sp = skin(), ang, blink = invuln > 0 && ((clock * 14) | 0) % 2 === 0 && !dead;
    if (att && !dead) {
      var dx = att.x - px, dy = att.y - py, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      var hx = px + ux * 24, hy = py + uy * 24, ay = att.y + Math.sin(clock * 1.6 + att.ph) * 3;
      ctx.strokeStyle = '#6b3f5a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(att.x, ay); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = '#c99a6b'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(att.x, ay); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = '#e8c79a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(att.x - 1, ay - 1); ctx.lineTo(hx - 1, hy - 1); ctx.stroke();
      ang = Math.atan2(ux, -uy);
      if (!blink) drawCritter(px, py, ang, sq, sp, 29);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#6b3f5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx - uy * 11, hy + ux * 11, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(hx + uy * 11, hy - ux * 11, 7, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (!blink) {
      ang = dead ? rot : Math.max(-0.6, Math.min(0.6, Math.atan2(vy, Math.max(60, vx)) * 0.55));
      drawCritter(px, py, ang, dead ? 1 : sq, sp, 29);
    }
    // particles
    for (i = 0; i < PN; i++) if (pL[i] > 0) {
      var al = Math.min(1, pL[i] / pM[i] * 1.5); ctx.globalAlpha = al; ctx.fillStyle = PCOL[pC[i]];
      if (pK[i] === 1) { ctx.save(); ctx.translate(pX[i], pY[i]); ctx.rotate(pR[i]); var q = pS[i] * al; ctx.fillRect(-q, -q * 0.3, q * 2, q * 0.6); ctx.fillRect(-q * 0.3, -q, q * 0.6, q * 2); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(pX[i], pY[i], pS[i] * (0.4 + 0.6 * al), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < FN; i++) if (fOn[i]) { var ft = fT[i]; ctx.globalAlpha = Math.min(1, (0.9 - ft) * 3); txt(fStr[i], fX[i], fY[i] - ft * 50, fS[i], fCol[i], '#6b3f5a'); }
    ctx.globalAlpha = 1;
    ctx.restore();
    // fog wall on the left (screen space)
    var fogX = (camX + 10 - cx0) * S, fw = 90 * S, fg = ctx.createLinearGradient(fogX - 20, 0, fogX + fw, 0);
    fg.addColorStop(0, 'rgba(60,30,110,0.95)'); fg.addColorStop(0.55, 'rgba(90,50,150,0.6)'); fg.addColorStop(1, 'rgba(120,80,190,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, 0, Math.max(10, fogX + fw), H);
    ctx.fillStyle = 'rgba(70,40,120,0.85)'; for (i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(fogX + 6 * S + Math.sin(clock * 1.5 + i) * 10 * S, (i + 0.5) / 8 * H, 34 * S + Math.sin(clock + i * 2) * 6, 0, TAU); ctx.fill(); }
    var near = (px - camX) / (0.34 * viewW); if (!dead && near < 0.6 && scene === 'play') { ctx.fillStyle = 'rgba(255,60,90,' + ((0.6 - near) * 0.5 * (0.6 + 0.4 * Math.sin(clock * 12))).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
    if (flashT > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (flashT * 2).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function drawHUD() {
    var m = (dist / UNIT) | 0;
    txt(m + 'm', 18 * u, 38 * u, 40 * u, '#fff', '#6b3f5a', 'left');
    txt('BEST ' + save.best + 'm', 20 * u, 70 * u, 15 * u, '#fff', '#6b3f5a', 'left');
    var cs = 'x' + coinsRun, cy = 100 * u; ctx.drawImage(A.coin, 16 * u, cy - 14 * u, 28 * u, 28 * u); txt(cs, 50 * u, cy + 1, 22 * u, '#fff3a0', '#6b3f5a', 'left');
    muteBtn(W - 30 * u, 32 * u, 20 * u);
    if (introHint && scene === 'play' && !dead) {
      var al = 0.7 + 0.3 * Math.sin(clock * 5);
      ctx.globalAlpha = al; txt(held ? 'Now RELEASE to fly!' : 'Hold to grab - release to fly', W / 2, H * 0.3, Math.min(30 * u, W / 14), '#fff', '#6b3f5a'); ctx.globalAlpha = 1;
    }
    if (toastT > 0) { ctx.globalAlpha = Math.min(1, toastT * 2); rr(W / 2 - 150 * u, H - 90 * u, 300 * u, 40 * u, 20 * u); ctx.fillStyle = 'rgba(70,40,110,0.8)'; ctx.fill(); txt(toast, W / 2, H - 70 * u, 18 * u, '#fff', null); ctx.globalAlpha = 1; }
  }

  function drawOver() {
    ctx.fillStyle = 'rgba(40,20,80,' + Math.min(0.55, overT * 1.5).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H);
    var k = Math.min(1, overT * 3.2), e = 1 - Math.pow(1 - k, 3);
    var pw = Math.min(W - 24 * u, 400 * u), ph = Math.min(H - 20, 470 * u), x = (W - pw) / 2, y = (H - ph) / 2 + (1 - e) * 60;
    ctx.globalAlpha = e;
    rr(x, y + 6 * u, pw, ph, 30 * u); ctx.fillStyle = 'rgba(60,30,110,0.5)'; ctx.fill();
    rr(x, y, pw, ph, 30 * u); ctx.fillStyle = '#fff7ee'; ctx.fill();
    rr(x, y, pw, 70 * u, 30 * u); ctx.fillStyle = '#ff9ec0'; ctx.fill(); ctx.fillRect(x, y + 40 * u, pw, 30 * u);
    txt(isNewBest ? 'NEW BEST!' : 'Oops!', x + pw / 2, y + 36 * u, 38 * u, '#fff', '#c4577f');
    var m = (dist / UNIT) | 0, cy = y + 120 * u;
    txt(m + 'm', x + pw / 2, cy, 64 * u, '#6b3f5a', null);
    txt('Best ' + save.best + 'm', x + pw / 2, cy + 44 * u, 20 * u, '#a58aa0', null);
    var cs = '+' + (doubled ? coinsRun * 2 : coinsRun); ctx.font = 'bold ' + 26 * u + 'px ' + FONT; var cw2 = ctx.measureText(cs).width + 36 * u; ctx.drawImage(A.coin, x + pw / 2 - cw2 / 2, cy + 66 * u, 30 * u, 30 * u); txt(cs, x + pw / 2 - cw2 / 2 + 36 * u, cy + 82 * u, 26 * u, '#e29a14', null, 'left');
    var by = y + 250 * u, bw = pw - 40 * u, bh = 54 * u, gap = 12 * u;
    if (!usedCont && m >= 15 && !adBusy) { button('cont', x + 20 * u, by, bw, bh, 'Continue  ▶ AD', '#7a5cd6', '#4d3a9a', 22 * u); by += bh + gap; }
    if (!doubled && coinsRun > 0 && !adBusy) { button('dbl', x + 20 * u, by, bw, bh, '2x Coins  ▶ AD', '#ffa63a', '#c46d12', 22 * u); by += bh + gap; }
    button('retry', x + 20 * u, by, bw * 0.62, bh * 1.1, 'Play again', '#3fcf8e', '#1f9a63', 24 * u);
    button('menu', x + 20 * u + bw * 0.62 + gap, by, bw * 0.38 - gap, bh * 1.1, 'Menu', '#5aa9ff', '#2f74c8', 22 * u);
    ctx.globalAlpha = 1;
  }

  /* ---------- title / shop / missions ---------- */
  function drawTitle() {
    var cam = clock * 90; dist = 0; drawBack(cam);
    var cx = W / 2, top = H * 0.2, ang = Math.sin(clock * 2.1) * 0.55, rl = Math.min(H * 0.26, 170 * u) + 20 * u;
    var ax = cx, ay = H * 0.34 - rl * 0.55;
    var hx = ax + Math.sin(ang) * rl, hy = ay + Math.cos(ang) * rl;
    ctx.strokeStyle = '#7bbf63'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, -10); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.strokeStyle = '#6b3f5a'; ctx.lineWidth = 8 * u; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke(); ctx.strokeStyle = '#c99a6b'; ctx.lineWidth = 4.5 * u; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.drawImage(A.bloom, ax - 28 * u, ay - 28 * u, 56 * u, 56 * u);
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(-ang); ctx.drawImage(skin(), -42 * u, -26 * u, 84 * u, 84 * u); ctx.restore();
    var ts = Math.min(78 * u, W / 5.2), ty = H * 0.5;
    txt('SWAY', cx, ty, ts, '#fff', '#e0568a', 'center', ts * 0.18); txt('AWAY', cx, ty + ts * 0.92, ts * 1.12, '#ffd23a', '#e0568a', 'center', ts * 0.2);
    var bw = Math.min(280 * u, W - 60 * u), bh = 64 * u, by = H * 0.5 + ts * 1.95;
    if (by + bh + 90 * u > H) by = H - bh - 100 * u;
    var pulse = 1 + Math.sin(clock * 4) * 0.025; ctx.save(); ctx.translate(cx, by + bh / 2); ctx.scale(pulse, pulse); ctx.translate(-cx, -(by + bh / 2));
    button('play', cx - bw / 2, by, bw, bh, 'PLAY', '#3fcf8e', '#1f9a63', 34 * u); ctx.restore();
    var sw = bw / 2 - 6 * u, sy = by + bh + 22 * u, sh = 50 * u;
    button('shop', cx - bw / 2, sy, sw, sh, 'Critters', '#ff8fb8', '#d04f84', 19 * u);
    button('mis', cx + 6 * u, sy, sw, sh, 'Missions', '#5aa9ff', '#2f74c8', 19 * u);
    ensureMissions(); var pend = 0; for (var i = 0; i < 3; i++) if (!save.m.list[i].done) pend++;
    if (pend) { ctx.beginPath(); ctx.arc(cx + 6 * u + sw - 6 * u, sy + 2 * u, 12 * u, 0, TAU); ctx.fillStyle = '#ff5470'; ctx.fill(); txt('' + pend, cx + 6 * u + sw - 6 * u, sy + 3 * u, 15 * u, '#fff', null); }
    coinPill(W - 70 * u, 16 * u, 36 * u); muteBtn(W - 36 * u, 34 * u, 20 * u);
    txt('BEST ' + save.best + 'm', 18 * u, 34 * u, 20 * u, '#fff', '#6b3f5a', 'left');
    if (toastT > 0) { ctx.globalAlpha = Math.min(1, toastT * 2); txt(toast, W / 2, H - 28 * u, 18 * u, '#fff', '#6b3f5a'); ctx.globalAlpha = 1; }
  }
  function panelBG(title) {
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe3f0'); g.addColorStop(1, '#d8ecff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (var i = 0; i < 30; i++) { var q = (i * 97 % 100) / 100, r = (i * 53 % 100) / 100; ctx.beginPath(); ctx.arc(q * W, r * H, 3 * u + (i % 3) * 2 * u, 0, TAU); ctx.fill(); }
    button('back', 12 * u, 12 * u, 84 * u, 42 * u, 'Back', '#5aa9ff', '#2f74c8', 18 * u);
    txt(title, W / 2, 34 * u, 30 * u, '#fff', '#e0568a'); coinPill(W - 12 * u, 14 * u, 36 * u);
  }
  function drawShop() {
    panelBG('Critters');
    var landscape = W > H * 1.1, cols = landscape ? 5 : 3, rows = landscape ? 2 : 4, top = 70 * u, mx = 14 * u, gap = 10 * u;
    var cw = (W - mx * 2 - gap * (cols - 1)) / cols, ch = Math.min((H - top - 14 * u - gap * (rows - 1)) / rows, cw * 1.25);
    for (var i = 0; i < 10; i++) {
      var c = i % cols, r = (i / cols) | 0, x = mx + c * (cw + gap), y = top + r * (ch + gap), owned = save.owned[i], sel = save.skin === i;
      addHit('sk' + i, x, y, cw, ch);
      var down = pressId === 'sk' + i && pressT > 0; if (down) y += 3 * u;
      rr(x, y + 4 * u, cw, ch, 18 * u); ctx.fillStyle = sel ? '#d6a21c' : 'rgba(110,80,150,0.35)'; ctx.fill();
      rr(x, y, cw, ch, 18 * u); ctx.fillStyle = sel ? '#fff3b0' : '#fff'; ctx.fill();
      var ss = Math.min(cw * 0.72, ch * 0.52); ctx.globalAlpha = owned ? 1 : 0.55; ctx.drawImage(A.skins[i], x + (cw - ss) / 2, y + 8 * u, ss, ss); ctx.globalAlpha = 1;
      txt(A.names[i], x + cw / 2, y + ch * 0.66, Math.min(18 * u, cw * 0.17), '#6b3f5a', null);
      var ly = y + ch * 0.84, lw = cw * 0.78, lh = Math.min(26 * u, ch * 0.2);
      rr(x + (cw - lw) / 2, ly - lh / 2, lw, lh, lh / 2); ctx.fillStyle = sel ? '#3fcf8e' : owned ? '#5aa9ff' : (save.coins >= A.prices[i] ? '#ffa63a' : '#b8a8c8'); ctx.fill();
      if (!owned) { ctx.drawImage(A.coin, x + cw / 2 - lw * 0.38, ly - lh * 0.42, lh * 0.84, lh * 0.84); txt('' + A.prices[i], x + cw / 2 - lw * 0.38 + lh * 0.95, ly + 1, lh * 0.6, '#fff', null, 'left'); }
      else txt(sel ? 'Equipped' : 'Use', x + cw / 2, ly + 1, lh * 0.6, '#fff', null);
    }
    if (toastT > 0) { ctx.globalAlpha = Math.min(1, toastT * 2); rr(W / 2 - 150 * u, H - 54 * u, 300 * u, 38 * u, 19 * u); ctx.fillStyle = 'rgba(70,40,110,0.85)'; ctx.fill(); txt(toast, W / 2, H - 34 * u, 17 * u, '#fff', null); ctx.globalAlpha = 1; }
  }
  function drawMissions() {
    panelBG('Daily Missions'); ensureMissions();
    var pw = Math.min(W - 24 * u, 480 * u), x = (W - pw) / 2, y = 80 * u, h = Math.min(100 * u, (H - 160 * u) / 3);
    for (var i = 0; i < 3; i++) {
      var m = save.m.list[i], yy = y + i * (h + 12 * u);
      rr(x, yy + 4 * u, pw, h, 20 * u); ctx.fillStyle = 'rgba(110,80,150,0.3)'; ctx.fill(); rr(x, yy, pw, h, 20 * u); ctx.fillStyle = m.done ? '#e5ffe9' : '#fff'; ctx.fill();
      txt(MIS[m.k].txt(m.tg), x + 18 * u, yy + h * 0.32, Math.min(21 * u, pw / 17), '#6b3f5a', null, 'left');
      var bx = x + 18 * u, bw = pw - 140 * u, by = yy + h * 0.62, bh = 16 * u;
      rr(bx, by, bw, bh, bh / 2); ctx.fillStyle = '#e3d6ef'; ctx.fill(); var f = Math.min(1, m.p / m.tg); if (f > 0.02) { rr(bx, by, Math.max(bh, bw * f), bh, bh / 2); ctx.fillStyle = m.done ? '#3fcf8e' : '#ffa63a'; ctx.fill(); }
      txt(m.p + '/' + m.tg, bx + bw / 2, by + bh / 2 + 1, 12 * u, '#fff', '#6b3f5a', 'center', 2.5 * u);
      ctx.drawImage(A.coin, x + pw - 100 * u, yy + h / 2 - 16 * u, 32 * u, 32 * u); txt(m.done ? 'Done!' : '+' + m.rw, x + pw - 62 * u, yy + h / 2 + 1, 20 * u, m.done ? '#2f9a5f' : '#e29a14', null, 'left');
    }
    txt('New missions every day', W / 2, y + 3 * (h + 12 * u) + 22 * u, 16 * u, '#8a6f9a', null);
  }

  /* ---------- main draw / loop ---------- */
  function draw() {
    hN = 0; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (scene === 'title') drawTitle();
    else if (scene === 'shop') drawShop();
    else if (scene === 'mis') drawMissions();
    else { drawWorld(); drawHUD(); if (scene === 'over') drawOver(); }
  }
  function resize() {
    var w = window.innerWidth || 800, h = window.innerHeight || 450; DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); W = w; H = h;
    S = Math.min(W / 540, H / 520); u = Math.max(0.6, Math.min(W / 400, H / 560, 1.5)); viewW = W / S; palKey = -1;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    if (manual) return;
    clock += dt; step(dt); draw();
  }

  /* ---------- input ---------- */
  function doAction(id) {
    pressId = id; pressT = 0.12;
    if (id === 'mute') { save.mute = save.mute ? 0 : 1; Snd.setMute(save.mute); saveNow(); if (!save.mute) Snd.click(); return true; }
    Snd.init(); Snd.click();
    if (id === 'play' || id === 'retry') {
      var go = function () { startRun(); };
      if (id === 'retry' && deaths % 3 === 0) { P.showMidgame(go); } else go();
    }
    else if (id === 'shop') scene = 'shop';
    else if (id === 'mis') scene = 'mis';
    else if (id === 'back' || id === 'menu') scene = 'title';
    else if (id === 'cont' || id === 'dbl') {
      if (adBusy) return true; adBusy = true; P.gameplayStop();
      P.showRewarded(function (ok) {
        adBusy = false; if (!ok) return;
        if (id === 'cont') revive(); else { doubled = true; save.coins += coinsRun; bankedRun = coinsRun; mEvent('coins', 0); saveNow(); Snd.buy(); }
      });
    }
    else if (id.indexOf('sk') === 0) {
      var i = +id.slice(2);
      if (save.owned[i]) { save.skin = i; saveNow(); }
      else if (save.coins >= A.prices[i]) { save.coins -= A.prices[i]; save.owned[i] = 1; save.skin = i; saveNow(); Snd.buy(); toast = A.names[i] + ' unlocked!'; toastT = 2; }
      else { Snd.error(); toast = 'Need ' + (A.prices[i] - save.coins) + ' more coins'; toastT = 2; }
    }
    return true;
  }
  function ptrXY(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function hitTest(x, y) { for (var i = 0; i < 24; i++) { var q = hits[i]; if (q.id && x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return q.id; } return ''; }
  function onDown(x, y) {
    Snd.init();
    if (scene === 'play') { if (hitTest(x, y) === 'mute') { doAction('mute'); return; } pressDown(); return; }
    if (scene === 'over' && overT < 0.5) return;
    var id = hitTest(x, y); if (id) doAction(id);
  }
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} var p = ptrXY(e); onDown(p[0], p[1]); });
  cv.addEventListener('pointerup', function (e) { e.preventDefault(); pressUp(); });
  cv.addEventListener('pointercancel', function () { pressUp(); });
  window.addEventListener('keydown', function (e) {
    var k = e.key; if (e.repeat) return;
    if (k === ' ' || k === 'ArrowUp' || k === 'Enter' || k === 'w' || k === 'W') {
      e.preventDefault(); Snd.init();
      if (scene === 'play') pressDown(); else if (scene === 'title') doAction('play'); else if (scene === 'over' && overT > 0.6) doAction('retry');
    } else if (k === 'm' || k === 'M') doAction('mute');
    else if (k === 'Escape' && (scene === 'shop' || scene === 'mis')) scene = 'title';
  });
  window.addEventListener('keyup', function (e) { var k = e.key; if (k === ' ' || k === 'ArrowUp' || k === 'Enter' || k === 'w' || k === 'W') pressUp(); });
  window.addEventListener('blur', function () { pressUp(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { Snd.suspend(); if (scene === 'play' && !dead && started) { P.gameplayStop(); pressUp(); } }
    else { Snd.resume(); if (scene === 'play' && !dead && started) P.gameplayStart(); last = 0; }
  });

  /* ---------- test hooks ---------- */
  window.G = {
    state: function () { return { scene: scene, px: px, py: py, vx: vx, vy: vy, att: !!att, ax: att ? att.x : 0, ay: att ? att.y : 0, rope: rope, dead: dead, dist: (dist / UNIT) | 0, coinsRun: coinsRun, swings: swings, runT: runT, camX: camX, held: held, save: save, usedCont: usedCont, doubled: doubled, overT: overT, W: W, H: H, deaths: deaths, why: lastWhy }; },
    anchors: function () { return anchors; }, hazards: function () { return hazards; }, coins: function () { return coins; },
    pick: function () { var a = pick(); return a ? { x: a.x, y: a.y } : null; },
    manual: function (b) { manual = !!b; }, advance: function (dt) { clock += dt; step(dt); draw(); },
    rects: function () { var o = {}; for (var i = 0; i < 24; i++) if (hits[i].id) o[hits[i].id] = { x: hits[i].x + hits[i].w / 2, y: hits[i].y + hits[i].h / 2 }; return o; },
    scene: function (s) { scene = s; }, start: startRun, missions: function () { return save.m; },
    reset: function () { try { localStorage.removeItem(SAVEKEY); } catch (e) {} }
  };

  loadSave(); Snd.setMute(save.mute); ensureMissions();
  P.loadingStart(); resize(); resetWorld(); scene = 'title';
  P.init(function () { P.loadingStop(); });
  requestAnimationFrame(frame);
})();
