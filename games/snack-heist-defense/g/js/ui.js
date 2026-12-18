/* ui.js - title, stage map, prep panel, research tree, trophies, settings; main loop dispatch. */
(function () {
  'use strict';
  var A = window.ART, SH = window.SH, TY = SH.TY, U = SH.u, API = SH.api;
  var O = '#3b1f4a', CR = '#fff3d6', TO = '#ff5a4e', SU = '#ffc83d', MI = '#4fd1a5';
  var txt = U.txt, icon = U.icon, plate = U.plate, sfx = SH.sfx;
  var S = null, mapWorld = 0, resTab = 0, prep = null, shownLoad = true;
  function T() { return API.T(); }
  function go(s) { SH.scr = s; G.toastT = 0; sfx('click'); }
  function gem(x, y, s) { icon('gem', x, y, s); }

  /* ---------- shared chrome ---------- */
  function header(title, back, col) {
    var W = G.W; txt(title, W / 2 - (G.portrait ? 6 : 0), 26, G.portrait ? 19 : 24, col || SU, 'center', { maxW: W - (G.portrait ? 190 : 220) });
    G.button(8, 8, 64, 34, 'BACK', { color: '#6a58c8', size: 14, fn: function () { go(back || 'title'); } });
    var s = String(S.spr), w = G.measure(s, 18) + 34, x = W - 52 - w;
    plate(x, 8, w, 32, 12, '#2e1a5e'); gem(x + 17, 24, 24); txt(s, x + 31, 25, 18, '#fff', 'left');
  }
  function toggle(x, y, on, fn, label, sub, w) {
    var c = G.ctx, h = 46; plate(x, y, w, h, 12, '#fff3d6');
    G.text(label, x + 14, y + (sub ? 16 : h / 2), { size: 15, color: O, maxW: w - 100 }); if (sub) G.text(sub, x + 14, y + 33, { size: 11, color: '#6a4a7a', bold: false, maxW: w - 100 });
    var bx = x + w - 64, by = y + 11, bw = 50, bh = 24; G.fillRR(bx, by, bw, bh, 12, on ? '#3fbf5f' : '#9a8ab8', O, 2.5);
    var k = on ? 1 : 0; G.circle(bx + 12 + k * 26, by + 12, 9, '#fff', O, 2);
    G.hit(x, y, w, h, function () { fn(); sfx('click'); G.saveNow(); });
  }

  /* ---------- title ---------- */
  function logo(cx, cy, size) {
    var c = G.ctx;
    function word(s, y, sz, col1, col2) {
      c.font = '900 ' + sz + 'px "Arial Black","Trebuchet MS",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = sz * 0.3; c.strokeStyle = O; c.strokeText(s, cx, y + sz * 0.1); c.strokeText(s, cx, y);
      var g = c.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); g.addColorStop(0, col1); g.addColorStop(1, col2); c.fillStyle = g; c.fillText(s, cx, y);
      c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.rect(cx - 900, y - sz * 0.46, 1800, sz * 0.16); c.clip(); c.fillText(s, cx, y); c.restore();
    }
    word('SNACK HEIST', cy - size * 0.55, size * 0.82, '#fff3a0', SU);
    word('DEFENSE', cy + size * 0.42, size * 1.0, '#9af5d8', '#2fbf9a');
    var sz = size * 0.82; c.font = '900 ' + sz + 'px "Arial Black","Trebuchet MS",Impact,sans-serif';
    var wAll = c.measureText('SNACK HEIST').width, wPre = c.measureText('SNACK HE').width, wI = c.measureText('I').width, ix = cx - wAll / 2 + wPre + wI / 2, iy = cy - size * 0.55 - sz * 0.46;
    [-1, 1].forEach(function (d) { c.save(); c.translate(ix + d * sz * 0.2, iy + sz * 0.1); c.rotate(d * 0.3); G.poly([-sz * 0.17, 0, 0, -sz * 0.4, sz * 0.17, 0], '#9a8ac8', O, sz * 0.07); G.poly([-sz * 0.07, -sz * 0.01, 0, -sz * 0.22, sz * 0.07, -sz * 0.01], '#ffb0c8'); c.restore(); });
  }
  SH.logo = logo;
  function badge(x, y, s) { var c = G.ctx; c.save(); c.translate(x, y); c.rotate(-0.2); G.fillRR(-s, -8, s * 2, 16, 8, '#e8463c', '#fff', 2); txt('NEW', 0, 1, 10, '#fff', 'center', { sw: 2 }); c.restore(); }
  function canBuyAny() { for (var i = 0; i < SH.RES.length; i++) for (var j = 0; j < SH.RES[i].nodes.length; j++) { var n = SH.RES[i].nodes[j], l = SH.resLv(S, n.k); if (l < n.max && S.spr >= n.cost(l) && (!n.need || SH.resLv(S, n.need[0]) >= n.need[1])) return true; } return false; }
  function drawTitle() {
    var c = G.ctx, W = G.W, H = G.H, land = !G.portrait, t = T(); SH.drawBG(0);
    var ls = land ? Math.min(60, H * 0.14) : W * 0.15; logo(land ? W * 0.3 : W / 2, land ? H * 0.26 : H * 0.15, ls);
    var ms = land ? H * 0.48 : W * 0.5, mx = land ? W * 0.3 : W / 2, my = land ? H * 0.42 : H * 0.25;
    if (A.mascot) { G.ellipse(mx, my + ms * 0.88, ms * 0.3, ms * 0.06, 'rgba(30,8,50,0.35)'); c.drawImage(A.mascot, mx - ms / 2, my + Math.sin(t * 2.2) * 4, ms, ms); }
    var bw = Math.min(290, W - 50), px = land ? W * 0.72 : W / 2, py = land ? H * 0.2 : H * 0.5, hw = (bw - 8) / 2;
    G.button(px - bw / 2, py, bw, 58, 'PLAY', { color: '#3fbf5f', size: 30, fn: function () { mapWorld = Math.min(2, Math.floor(Math.min(SH.unlockedLimit() - 1, 29) / 10)); go('map'); sfx('summon'); } });
    var y2 = py + 66; G.button(px - bw / 2, y2, hw, 42, 'ENDLESS', { color: '#a04ad8', size: 15, fn: function () { openPrep(-1); } });
    var dk = SH.dateKey(), dnew = S.daily.won !== dk;
    G.button(px + 4, y2, hw, 42, 'DAILY', { color: '#e0409a', size: 15, fn: function () { openPrep(-2); } }); if (dnew) badge(px + 4 + hw - 12, y2 + 4, 16);
    var y3 = y2 + 50; G.button(px - bw / 2, y3, hw, 42, 'RESEARCH', { color: '#ffb02e', size: 14, fn: function () { go('research'); } }); if (canBuyAny()) badge(px - bw / 2 + hw - 12, y3 + 4, 16);
    var na = 0; SH.ACH.forEach(function (a) { if (S.ach[a.id]) na++; });
    G.button(px + 4, y3, hw, 42, 'TROPHIES', { color: '#4aa8e8', size: 14, sub: na + '/' + SH.ACH.length, fn: function () { go('ach'); } });
    G.button(px - bw / 2, y3 + 50, bw, 34, 'SETTINGS', { color: '#6a58c8', size: 13, fn: function () { go('settings'); } });
    var tot = SH.totalStars(S); txt(tot ? tot + ' / 90 stars   -   Endless best: ' + (S.best || '-') : 'Defend the pantry!', px, y3 + 102, 13, '#ffe14a', 'center', { maxW: bw + 20 });
    var yy = land ? H * 0.9 : H * 0.93, i;
    for (i = 0; i < 6; i++) { var im = A.snack[TY[i].art], sx = ((i * 0.17 + t * 0.04) % 1) * (W + 80) - 40, sz = land ? 50 : 46; if (im) c.drawImage(im, sx - sz / 2, yy - sz + Math.abs(Math.sin(t * 5 + i)) * -8, sz, sz); }
    for (i = 0; i < 6; i++) { var em = A.enemy[[0, 1, 2, 3, 7, 8][i]], ex = W - (((i * 0.19 + t * 0.03) % 1) * (W + 80) - 40), sz2 = 38; if (em) { c.save(); c.translate(ex, yy - 18 + Math.sin(t * 6 + i) * 3); c.scale(-1, 1); c.drawImage(em, -sz2 / 2, -sz2 / 2, sz2, sz2); c.restore(); } }
  }

  /* ---------- stage map ---------- */
  function worldOpen(w) { return SH.totalStars(S) >= SH.worldStarsNeeded[w] && (w === 0 || true); }
  function stageOpen(g) { return g === 0 || S.rs[g - 1] > 0 || S.rs[g] > 0; }
  function drawStars(x, y, n, s) { for (var i = 0; i < 3; i++) { var cx = x + (i - 1) * s * 1.05, cy = y + (i === 1 ? -s * 0.12 : 0); if (i < n) icon('star', cx, cy, s); else G.star(cx, cy, s * 0.4, 5, '#4a3a7a', O, 1.5); } }
  function drawMap() {
    var c = G.ctx, W = G.W, H = G.H, Wd = SH.WORLDS[mapWorld], land = !G.portrait, t = T(); SH.drawBG(mapWorld);
    header(G.portrait ? Wd.n.toUpperCase() : 'WORLD ' + (mapWorld + 1) + ': ' + Wd.n.toUpperCase(), 'title', Wd.col);
    var open = worldOpen(mapWorld), x0 = 20, x1 = W - 20, y0 = 74, y1 = H - 74, cols = land ? 5 : 3, rows = Math.ceil(10 / cols);
    var gw = (x1 - x0) / cols, gh = Math.min(land ? 150 : 120, (y1 - y0) / rows), pts = [];
    var oy = y0 + ((y1 - y0) - gh * rows) / 2;
    for (var i = 0; i < 10; i++) { var r = Math.floor(i / cols), k = i % cols; if (r % 2) k = cols - 1 - k; pts.push({ x: x0 + gw * (k + 0.5), y: oy + gh * (r + 0.5) + (k % 2 ? 10 : -10) }); }
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = O; c.lineWidth = 24; c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke();
    c.strokeStyle = Wd.pMid; c.lineWidth = 16; c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke();
    c.setLineDash([6, 12]); c.lineDashOffset = -t * 10; c.strokeStyle = Wd.pDash; c.lineWidth = 3; c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke(); c.setLineDash([]);
    var cur = SH.unlockedLimit() - 1;
    pts.forEach(function (p, i) {
      var g = mapWorld * 10 + i, st = S.rs[g] | 0, ok = open && stageOpen(g), boss = i === 4 || i === 9, r = Math.min(boss ? 32 : 26, gw * 0.4), isCur = g === cur && open, down = G.isPressed(p.x - r, p.y - r, r * 2, r * 2) ? 2 : 0;
      var pul = isCur ? 1 + 0.06 * Math.sin(t * 5) : 1;
      c.save(); c.translate(p.x, p.y + down); c.scale(pul, pul);
      G.ellipse(0, r * 0.95, r * 0.8, r * 0.2, 'rgba(30,8,50,0.35)');
      G.circle(0, 0, r, ok ? (st ? Wd.col : '#fff3d6') : '#7a6aa8', O, 4);
      if (ok && boss) { var bi = A.enemy[4 + (i === 9 ? 1 : 0) + (Math.floor(g / 5) % 3 === 2 ? 1 : 0) + (mapWorld === 1 ? 5 : mapWorld === 2 ? 8 : 0)]; var bk = Math.floor(g / 5) % 3; bi = A.enemy[4 + bk + (mapWorld === 1 ? 5 : mapWorld === 2 ? 8 : 0)]; if (bi) c.drawImage(bi, -r * 0.9, -r * 0.95, r * 1.8, r * 1.8); }
      else if (ok) txt(String(i + 1), 0, 1, r * 0.95, st ? '#fff' : O, 'center', { stroke: st ? O : 'rgba(0,0,0,0)', sw: st ? 4 : 0 });
      else { G.fillRR(-r * 0.32, -r * 0.1, r * 0.64, r * 0.5, 4, '#cfc6e8', O, 2.5); c.strokeStyle = '#cfc6e8'; c.lineWidth = 3.5; c.beginPath(); c.arc(0, -r * 0.1, r * 0.2, 3.14, 0); c.stroke(); }
      c.restore();
      if (ok) drawStars(p.x, p.y + r + 12, st, 13);
      if (ok && !G.portrait) G.text(Wd.stages[i], p.x, p.y - r - 12, { size: 11, color: '#fff', align: 'center', maxW: gw - 6 });
      if (ok) G.hit(p.x - r, p.y - r, r * 2, r * 2, function () { openPrep(g); });
      else G.hit(p.x - r, p.y - r, r * 2, r * 2, function () { sfx('err'); G.toast(open ? 'Clear the previous stage first' : 'Earn ' + SH.worldStarsNeeded[mapWorld] + ' stars to unlock this world'); });
    });
    // world switch
    var by = H - 58, bw = Math.min(118, (W - 140) / 3);
    for (var w = 0; w < 3; w++) (function (w) {
      var wx = W / 2 - (bw * 3 + 16) / 2 + w * (bw + 8), on = w === mapWorld, lk = !worldOpen(w);
      G.button(wx, by, bw, 40, SH.WORLDS[w].n, { color: on ? SH.WORLDS[w].col : '#5a4a98', tcolor: on ? O : '#fff', size: 11, sub: lk ? SH.worldStarsNeeded[w] + ' stars' : SH.starsOf(w) + '/30', fn: function () { mapWorld = w; sfx('click'); } });
      if (lk) { G.fillRR(wx, by, bw, 40, 10, 'rgba(20,10,40,0.4)'); }
    })(w);
    if (!open) { var need = SH.worldStarsNeeded[mapWorld], have = SH.totalStars(S); G.fillRR(W / 2 - 150, H / 2 - 34, 300, 68, 16, 'rgba(30,8,50,0.88)', O, 3); txt('WORLD LOCKED', W / 2, H / 2 - 14, 18, SU, 'center'); txt('Earn ' + need + ' stars  (' + have + '/' + need + ')', W / 2, H / 2 + 12, 14, '#fff', 'center'); }
  }
  SH.starsOf = function (w) { var s = 0; for (var i = 0; i < 10; i++) s += S.rs[w * 10 + i] | 0; return s; };

  /* ---------- prep (stage / endless / daily preview) ---------- */
  function openPrep(g) {
    sfx('click'); var cfg = g === -1 ? SH.endlessCfg() : g === -2 ? SH.dailyCfg(SH.dateKey()) : SH.stageCfg(g);
    prep = { cfg: cfg, gold: false, g: g }; SH.scr = 'prep';
  }
  SH.openPrep = openPrep;
  function enemyList(cfg) {
    var tier = cfg.tier, out = ['ant']; if (cfg.mode === 'endless') return ['ant', 'pig', 'rat', 'fly', 'arm', 'spl', 'b0', 'b1', 'b2'];
    if (tier >= 1) out.push('pig'); if (tier >= 3) out.push('rat'); if (tier >= 5) out.push('fly'); if (tier >= 7) out.push('arm'); if (tier >= 10) out.push('spl');
    (cfg.mods || []).forEach(function (m) { if (m === 'armor' && out.indexOf('arm') < 0) out.push('arm'); if (m === 'air' && out.indexOf('fly') < 0) out.push('fly'); if (m === 'split' && out.indexOf('spl') < 0) out.push('spl'); });
    if (cfg.boss) out.push(cfg.bossKey); return out;
  }
  function drawPrep() {
    var c = G.ctx, W = G.W, H = G.H, cfg = prep.cfg, Wd = SH.WORLDS[cfg.world]; SH.drawBG(cfg.world);
    G.button(8, 8, 64, 34, 'BACK', { color: '#6a58c8', size: 14, fn: function () { go(prep.g >= 0 ? 'map' : 'title'); } });
    var pw = Math.min(W - 20, 420), ph = Math.min(H - 20, 400), x = (W - pw) / 2, y = Math.max(8, (H - ph) / 2);
    plate(x, y, pw, ph, 20, '#fffdf3'); G.fillRR(x, y, pw, 50, 20, Wd.col); G.fillRR(x, y + 26, pw, 24, 0, Wd.col);
    var title = cfg.mode === 'endless' ? 'ENDLESS MODE' : cfg.mode === 'daily' ? 'DAILY CHALLENGE' : 'STAGE ' + (cfg.g + 1) + ': ' + cfg.name.toUpperCase();
    txt(title, W / 2, y + 26, 20, '#fff', 'center', { maxW: pw - 20 });
    var cy = y + 66;
    var sub = cfg.mode === 'endless' ? 'Survive as long as you can. Bosses every 5 waves.' : cfg.mode === 'daily' ? Wd.n + ' - ' + cfg.waves + ' waves, boss at the end' : Wd.n + ' - ' + cfg.waves + ' waves' + (cfg.boss ? ', boss at the end' : '');
    G.text(sub, W / 2, cy, { size: 13, color: '#6a4a7a', align: 'center', maxW: pw - 24 }); cy += 24;
    if (cfg.mode === 'stage') { drawStars(W / 2, cy + 8, S.rs[cfg.g] | 0, 22); cy += 32; G.text('3 stars: no hearts lost. 2 stars: keep half your hearts.', W / 2, cy, { size: 11, color: '#8a6a9a', bold: false, align: 'center', maxW: pw - 24 }); cy += 22; }
    if (cfg.mode === 'stage' && (S.fails[cfg.g] | 0) > 0) { G.text('Assist on: raiders have ' + Math.min(3, S.fails[cfg.g]) * 10 + '% less health', W / 2, cy - 4, { size: 11, color: '#2a9a46', align: 'center' }); cy += 14; }
    if (cfg.mode === 'daily') {
      cfg.mods.forEach(function (m) { var md = SH.MODS[m]; G.fillRR(x + 16, cy, pw - 32, 40, 10, '#efe6ff', O, 2); icon(md.ic, x + 38, cy + 20, 28); G.text(md.n, x + 60, cy + 13, { size: 14, color: O, maxW: pw - 90 }); G.text(md.d, x + 60, cy + 29, { size: 11, color: '#6a4a7a', bold: false, maxW: pw - 90 }); cy += 46; });
      var dk = SH.dateKey(); G.text(S.daily.won === dk ? 'Won today - replay for practice (no reward)' : 'First win today: bonus sprinkles!   Streak: ' + S.daily.streak, W / 2, cy + 2, { size: 12, color: '#e0409a', align: 'center', maxW: pw - 24 }); cy += 22;
    }
    var el = enemyList(cfg); G.text('Raiders you will meet:', x + 16, cy + 4, { size: 12, color: '#6a4a7a' }); cy += 16;
    var n = el.length, isz = Math.min(40, (pw - 32) / n - 4);
    el.forEach(function (k, i) { var d = SH.EN[k], ex = x + 16 + (isz + 4) * i, art = d.art; if (d.boss) art += Wd.tint === 1 ? 5 : Wd.tint === 2 ? 8 : 0; var im = A.enemy[art]; if (im) c.drawImage(im, ex, cy, isz, isz); if (!S.seen[k]) { badge(ex + isz - 6, cy + 4, 14); } U.tipFor(ex, cy, isz, isz, d.name, U.wrapText(d.info, 230, 12)); });
    cy += isz + 8;
    if (cfg.mode !== 'endless') { var rw = cfg.mode === 'daily' ? Math.round(SH.stageReward(cfg.g, 3, true) * 1.5) : SH.stageReward(cfg.g, 3, true); gem(x + pw / 2 - 66, cy + 10, 22); G.text('Reward up to ' + rw + ' sprinkles', x + pw / 2 - 50, cy + 11, { size: 14, color: '#c0307a', maxW: pw / 2 }); }
    else G.text('Best: wave ' + (S.best || '-'), x + pw / 2, cy + 11, { size: 14, color: '#c0307a', align: 'center' });
    var by = y + ph - 100;
    if (!prep.gold) G.button(x + 16, by, pw - 32, 34, 'AD: +60 STARTING COINS', { color: '#e0409a', size: 13, fn: function () { G.watchAd(function () { prep.gold = true; sfx('win'); }); } });
    else G.button(x + 16, by, pw - 32, 34, 'STARTING COINS +60 ACTIVE', { disabled: true, size: 13 });
    G.button(x + 16, by + 42, pw - 32, 50, 'START', { color: '#3fbf5f', size: 26, fn: function () { API.newRun(cfg, { gold: prep.gold }); sfx('summon'); Platform.gameplayStart(); } });
  }

  /* ---------- research ---------- */
  function drawResearch() {
    var c = G.ctx, W = G.W, H = G.H; SH.drawBG(0); header('RESEARCH', 'title');
    var tw = Math.min(110, (W - 60) / 3), ty = 50;
    for (var i = 0; i < 3; i++) (function (i) { var tr = SH.RES[i]; G.button(W / 2 - (tw * 3 + 16) / 2 + i * (tw + 8), ty, tw, 34, tr.n, { color: resTab === i ? tr.col : '#5a4a98', tcolor: resTab === i ? O : '#fff', size: 14, fn: function () { resTab = i; sfx('click'); G.scr.res = 0; } }); })(i);
    var tr = SH.RES[resTab], lw = Math.min(W - 24, 520), lx = (W - lw) / 2, ly = ty + 44, lh = H - ly - 8, rh = 64, gap = 14, content = tr.nodes.length * (rh + gap) + 6;
    G.listBegin('res', lx, ly, lw, lh, content);
    tr.nodes.forEach(function (n, i) {
      var yy = ly + 4 + i * (rh + gap), lv = SH.resLv(S, n.k), mx = lv >= n.max, cost = mx ? 0 : n.cost(lv), locked = n.need && SH.resLv(S, n.need[0]) < n.need[1], nd = n.need ? SH.resNode(n.need[0]) : null;
      if (i > 0) { var cx0 = lx + 36; G.fillRR(cx0 - 3, yy - gap - 2, 6, gap + 4, 2, locked ? '#5a4a98' : tr.col, O, 1.5); }
      plate(lx, yy, lw - 8, rh, 14, locked ? '#cfc6e8' : '#fff3d6');
      G.circle(lx + 36, yy + rh / 2, 24, locked ? '#8a7ab8' : tr.col, O, 3); c.globalAlpha = locked ? 0.4 : 1; icon(n.ic, lx + 36, yy + rh / 2, 30); c.globalAlpha = 1;
      G.text(n.t, lx + 68, yy + 16, { size: 15, color: O, maxW: lw - 230 });
      if (n.max > 1) for (var p = 0; p < n.max; p++) { var pxx = lx + 68 + p * 9; if (pxx + 8 > lx + lw - 150) break; G.fillRR(pxx, yy + 28, 7, 7, 3, p < lv ? tr.col : '#d8d0e8', O, 1.2); }
      var desc = locked ? 'Needs ' + nd.t + ' Lv ' + n.need[1] : (mx ? n.d(lv) + '  (MAX)' : (lv ? n.d(lv) + '  >  ' : '') + n.d(lv + 1));
      G.text(desc, lx + 68, yy + 48, { size: 11, color: locked ? '#8a2a4a' : '#6a4a7a', bold: false, maxW: lw - 230 });
      var bx = lx + lw - 8 - 112;
      if (mx) G.button(bx, yy + 12, 100, 40, 'MAX', { disabled: true, size: 14 });
      else { G.button(bx, yy + 12, 100, 40, cost + '', { color: '#3fbf5f', size: 17, disabled: locked || S.spr < cost, fn: function () { if (SH.resBuy(S, n.k)) { sfx('win'); sfx('branch'); G.saveNow(); SH.checkAch(); } } }); if (!locked) gem(bx + 14, yy + 32, 18); }
    });
    G.listEnd();
  }

  /* ---------- trophies ---------- */
  function drawAch() {
    var W = G.W, H = G.H; SH.drawBG(1); var na = 0; SH.ACH.forEach(function (a) { if (S.ach[a.id]) na++; });
    header('TROPHIES  ' + na + '/' + SH.ACH.length, 'title');
    var lw = Math.min(W - 24, 520), lx = (W - lw) / 2, ly = 52, lh = H - ly - 8, rh = 58, gap = 8;
    G.listBegin('ach', lx, ly, lw, lh, SH.ACH.length * (rh + gap) + 4);
    SH.ACH.forEach(function (a, i) {
      var yy = ly + 2 + i * (rh + gap), done = !!S.ach[a.id]; plate(lx, yy, lw - 8, rh, 14, done ? '#fff3d6' : '#cfc6e8');
      G.circle(lx + 32, yy + rh / 2, 22, done ? '#ffd23c' : '#8a7ab8', O, 3); G.ctx.globalAlpha = done ? 1 : 0.45; icon('ach', lx + 32, yy + rh / 2, 30); G.ctx.globalAlpha = 1;
      G.text(a.t, lx + 64, yy + 17, { size: 15, color: O, maxW: lw - 190 }); G.text(a.d, lx + 64, yy + 36, { size: 11, color: '#6a4a7a', bold: false, maxW: lw - 190 });
      if (a.p && !done) { var pr = a.p(S), f = Math.min(1, pr[0] / pr[1]); G.fillRR(lx + 64, yy + 45, lw - 190, 7, 3.5, '#e8e0f4', O, 1.2); if (f > 0) G.fillRR(lx + 65, yy + 46, (lw - 192) * f, 5, 2.5, MI); }
      gem(lx + lw - 56, yy + rh / 2 - 6, 20); G.text('+' + a.r, lx + lw - 42, yy + rh / 2 - 5, { size: 14, color: done ? '#9a8aa8' : '#c0307a' });
      if (done) G.text('DONE', lx + lw - 50, yy + rh / 2 + 14, { size: 10, color: '#2a9a46' });
    });
    G.listEnd();
  }

  /* ---------- settings ---------- */
  function drawSettings() {
    var W = G.W, H = G.H; SH.drawBG(0); header('SETTINGS', 'title');
    var w = Math.min(W - 24, 420), x = (W - w) / 2, y = 62, st = 54;
    toggle(x, y, !S.mute, function () { G.setMute(!S.mute); }, 'Sound effects', 'Taps, hits and fanfares', w);
    toggle(x, y + st, S.set.music !== 0, function () { S.set.music = S.set.music === 0 ? 1 : 0; }, 'Music', 'Background tunes', w);
    toggle(x, y + st * 2, S.set.shake !== 0, function () { S.set.shake = S.set.shake === 0 ? 1 : 0; }, 'Screen shake', 'Off if you get dizzy', w);
    toggle(x, y + st * 3, S.set.nums !== 0, function () { S.set.nums = S.set.nums === 0 ? 1 : 0; }, 'Damage numbers', 'Floating hit numbers', w);
    G.button(x, y + st * 4 + 6, w, 40, 'REPLAY TUTORIAL', { color: '#4aa8e8', size: 14, fn: function () { S.tut = 0; G.saveNow(); G.toast('Tutorial will show in your next run'); } });
    G.button(x, y + st * 4 + 54, w, 40, 'RESET ALL PROGRESS', { color: '#e8463c', size: 14, fn: function () { G.popup({ title: 'RESET PROGRESS?', lines: ['This erases stars, research and trophies.', 'It cannot be undone.'], color: '#e8463c', buttons: [{ text: 'Keep my progress', color: '#3fbf5f' }, { text: 'Yes, erase everything', color: '#e8463c', fn: function () { resetAll(); } }] }); } });
    txt('Snack Heist Defense   v2.0', W / 2, y + st * 4 + 118, 12, '#d8c8ff', 'center');
    txt('Keys: 1/2/3 abilities, Space summon, X speed, Esc pause', W / 2, y + st * 4 + 138, 11, '#d8c8ff', 'center', { maxW: W - 20 });
  }
  function resetAll() {
    var keep = { mute: S.mute, set: S.set }; var d = SH.defaults(); Object.keys(S).forEach(function (k) { delete S[k]; }); Object.assign(S, d, keep); SH.migrate(S); G.saveNow(); sfx('click'); G.toast('Progress erased');
  }

  /* ---------- achievement banner + tooltip ---------- */
  function drawOverlays() {
    var c = G.ctx, W = G.W, q = SH.achQ[0];
    if (q) {
      var u = q.age, a = u < 0.3 ? u / 0.3 : u > 3 ? (3.4 - u) / 0.4 : 1, w = Math.min(W - 80, 300), x = W / 2 - w / 2, y = 6 + (1 - U.ease(Math.min(1, u * 3))) * -50;
      c.globalAlpha = G.clamp(a, 0, 1); plate(x, y, w, 46, 14, '#2e1a5e', SU); icon('ach', x + 26, y + 23, 32); G.text('Trophy unlocked!', x + 50, y + 14, { size: 11, color: SU }); G.text(q.t + '   +' + q.r + ' sprinkles', x + 50, y + 31, { size: 14, color: '#fff', maxW: w - 60 }); c.globalAlpha = 1;
    }
    var tp = SH.tipReq; SH.tipReq = null;
    if (tp && !G.popups.length) {
      var lines = tp.lines || [], pw = Math.min(250, W - 16), tl = [];
      lines.forEach(function (l) { U.wrapText(l, pw - 20, 12).forEach(function (s) { tl.push(s); }); });
      var ph = 30 + tl.length * 16, tx = G.clamp(tp.x + 14, 6, W - pw - 6), ty = tp.y - ph - 10; if (ty < 6) ty = tp.y + 20; ty = Math.min(ty, G.H - ph - 6);
      G.fillRR(tx, ty + 3, pw, ph, 10, 'rgba(0,0,0,0.3)'); G.fillRR(tx, ty, pw, ph, 10, 'rgba(34,18,70,0.96)', SU, 2);
      G.text(tp.title, tx + 10, ty + 14, { size: 13, color: SU, maxW: pw - 20 }); tl.forEach(function (s, i) { G.text(s, tx + 10, ty + 32 + i * 16, { size: 12, color: '#fff', bold: false, maxW: pw - 16 }); });
    }
  }

  /* ---------- main ---------- */
  function update(dt) { API.update(dt); }
  function draw() {
    S = G.save; API.state(); if (A.ensureVariants) A.ensureVariants();
    if (!A.done || !A.done() || !A.variantsReady) { SH.drawBG(0); txt('Loading...', G.W / 2, G.H / 2, 22, '#fff', 'center'); return; }
    var s = SH.scr; if (s !== 'play') { G.fl.length = 0; G.sp.length = 0; }
    if (s === 'play') { API.layoutSet(); API.drawPlay(); }
    else if (s === 'title') drawTitle(); else if (s === 'map') drawMap(); else if (s === 'prep') drawPrep();
    else if (s === 'research') drawResearch(); else if (s === 'ach') drawAch(); else if (s === 'settings') drawSettings();
    drawOverlays();
  }

  /* promo art (listing images) */
  function sprite(im, x, y, s, flip) { var c = G.ctx; if (!im) return; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); }
  G.promoDraw = function (kind, w, h) {
    var c = G.ctx; c.fillStyle = G.lg(0, 0, 0, h, ['#4a2f93', '#6a43b8', '#c0509e']); c.fillRect(0, 0, w, h);
    for (var q = 0; q < 24; q++) G.circle((q * 193) % w, (q * 131) % h, 20 + (q % 4) * 20, 'rgba(255,200,255,0.06)');
    var i;
    if (kind === 'icon') {
      if (A.mascot) c.drawImage(A.mascot, w * 0.2, h * 0.1, w * 0.6, w * 0.6);
      sprite(A.snack[0], w * 0.18, h * 0.8, w * 0.3); sprite(A.snack[2], w * 0.82, h * 0.8, w * 0.3); sprite(A.enemy[0], w * 0.5, h * 0.84, w * 0.22);
      logo(w / 2, h * 0.76, w * 0.1); return;
    }
    var land = w > h;
    logo(land ? w * 0.3 : w / 2, land ? h * 0.3 : h * 0.17, land ? h * 0.14 : w * 0.15);
    var ms = land ? h * 0.5 : w * 0.5; if (A.mascot) c.drawImage(A.mascot, land ? w * 0.3 - ms / 2 : w / 2 - ms / 2, land ? h * 0.42 : h * 0.3, ms, ms);
    for (i = 0; i < 6; i++) { var px = land ? w * (0.58 + (i % 3) * 0.11) : w * (0.15 + (i % 3) * 0.17), py = land ? h * (0.36 + Math.floor(i / 3) * 0.2) : h * (0.62 + Math.floor(i / 3) * 0.12), sz = land ? h * 0.2 : w * 0.2; G.ellipse(px, py + sz * 0.38, sz * 0.4, sz * 0.09, 'rgba(30,8,50,0.35)'); sprite(A.snack[[0, 1, 2, 3, 4, 5][i]], px, py, sz); }
    var es = land ? h * 0.2 : w * 0.17; var ek = [0, 7, 2, 8, 4]; for (i = 0; i < 5; i++) sprite(A.enemy[ek[i]], land ? w * (0.58 + i * 0.09) : w * (0.14 + i * 0.18), land ? h * 0.82 : h * 0.9, i === 4 ? es * 1.4 : es, true);
    G.text('Merge. Defend. Heist!', land ? w * 0.3 : w / 2, h * (land ? 0.92 : 0.8), { size: land ? h * 0.06 : w * 0.06, align: 'center', color: '#ffe14a', stroke: O, sw: 6 });
  };

  G.init({
    key: SH.SAVE_KEY, bgm: { bpm: 112, root: 0, drums: true }, defaults: SH.defaults(), update: update, draw: draw
  });
  SH.migrate(G.save); S = G.save; API.state(); SH.hookHover(); G.bgm = { bpm: 112, root: 0, drums: true };
  window.G_SH = SH;
})();
