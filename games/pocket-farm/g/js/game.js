/* Pocket Farm Idle - Patch the scarecrow's patchwork farm. Swipe to plant and pull crops. Identity: see IDENTITY.md
 * game.js: layout, input, world drawing (title, field, HUD, menu). Panels live in ui.js, rules in logic.js, tables in data.js. */
(function () {
  'use strict';
  var A = window.ART, PF = window.PF, FX = PF.fx, CR = PF.CR, AR = PF.AREAS, S, T = 0, L = {}, intro = true, disp = 0, tint = {}, tapped = {}, stroke = 0;
  var O = '#4a2c1a', TM = '#e8493f', DN = '#4f8fd6';
  PF.O = O;
  function ease(t) { return 1 - Math.pow(1 - G.clamp(t, 0, 1), 3); }
  function spring(t) { return t >= 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(15 * t); }
  PF.ease = ease; PF.spring = spring;
  function rr(a, b) { return a + Math.random() * (b - a); }
  function state() { PF.state(); S = G.save; }
  function now() { return G.now(); }
  function ar() { return AR[S.cur]; }

  /* ---------- small drawing helpers (shared with ui.js through PF) ---------- */
  function tinted(n, col) {
    var k = n + col; if (tint[k]) return tint[k]; var im = A.part[n]; if (!im) return null;
    var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 96, 96); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 96, 96); tint[k] = c; return c;
  }
  function txt(s, x, y, size, col, al, o) { o = o || {}; G.text(s, x, y, { size: size, color: col || '#fff', align: al || 'left', stroke: o.stroke === undefined ? O : o.stroke, sw: o.sw || Math.max(3, size / 4), maxW: o.maxW, bold: o.bold }); }
  function plate(x, y, w, h, r, fill, stroke) { G.fillRR(x, y + 4, w, h, r, 'rgba(40,20,8,0.32)'); G.fillRR(x, y, w, h, r, fill, stroke || O, 3); }
  function stitchRR(x, y, w, h, r, col, lw) { var c = G.ctx; c.save(); c.setLineDash([5, 4.5]); c.lineCap = 'round'; G.rrPath(x, y, Math.max(1, w), Math.max(1, h), Math.max(0, r)); c.strokeStyle = col || 'rgba(255,248,220,0.7)'; c.lineWidth = lw || 2; c.stroke(); c.restore(); }
  function glossBtn(x, y, w, h, col, st) {
    var down = st.down ? 3 : 0, c = st.dis ? '#a89c88' : col, dark = G.shade(c, -0.3), light = G.shade(c, 0.35), sx = st.shk ? Math.sin(T * 60) * 4 * st.shk : 0; x += sx;
    var rad = Math.min(13, h / 2.2);
    G.fillRR(x, y + 5, w, h, rad, O); G.fillRR(x, y + 2 + down, w, h, rad, dark, O, 3); G.fillRR(x, y + down, w, h - 2, rad, G.lg(x, y, x, y + h, [light, c]), O, 3); G.fillRR(x + 5, y + down + 4, w - 10, h * 0.34, Math.min(8, h / 3), 'rgba(255,255,255,0.3)');
    stitchRR(x + 4, y + down + 3, w - 8, h - 8, Math.max(2, rad - 4), 'rgba(255,255,255,0.45)', 1.6); return { x: x, y: y + down };
  }
  function btn(r, col, fn, o) {
    o = o || {}; var down = !o.dis && G.isPressed(r.x, r.y, r.w, r.h), glow = !o.dis && o.pulse ? 0.5 + 0.5 * Math.sin(T * 6) : 0;
    if (glow) G.fillRR(r.x - 3 - glow * 2, r.y - 3 - glow * 2, r.w + 6 + glow * 4, r.h + 6 + glow * 4, 16, 'rgba(255,255,160,' + (0.25 + glow * 0.3) + ')');
    var p = glossBtn(r.x, r.y, r.w, r.h, col, { down: down, dis: o.dis, shk: o.shk });
    G.hit(r.x, r.y, r.w, r.h, o.dis ? function () { G.sfx('err'); FX.shk = 0.6; if (o.onDis) o.onDis(); } : function (x, y) { G.sfx('click'); fn(x, y); }); return { x: p.x, y: p.y, w: r.w, h: r.h };
  }
  function icon(n, cx, cy, s) { if (A.icon[n]) G.ctx.drawImage(A.icon[n], cx - s / 2, cy - s / 2, s, s); }
  function itemIcon(id, cx, cy, s) {
    if (PF.GOODS[id]) icon(PF.GOODS[id].icon, cx, cy, s); else if (A.crop[+id]) G.ctx.drawImage(A.crop[+id], cx - s / 2, cy - s / 2, s, s);
  }
  function cropImg(i, cx, bottom, size, o) {
    var c = G.ctx, im = A.crop[i]; if (!im) return; o = o || {};
    c.save(); c.translate(cx, bottom); c.scale(o.sx || 1, o.sy || 1); if (o.rot) c.rotate(o.rot); c.globalAlpha = o.alpha === undefined ? 1 : o.alpha; c.drawImage(im, -size / 2, -size * 0.95, size, size); c.restore();
  }
  function ctxDraw(im, cx, bottom, size, rot) { var c = G.ctx; c.save(); c.translate(cx, bottom); if (rot) c.rotate(rot); c.drawImage(im, -size / 2, -size * 0.95, size, size); c.restore(); }
  function badge(x, y, n) { var r = 9; G.circle(x, y, r, '#ff3b3b', '#fff', 2.5); if (n) G.text(n > 9 ? '9+' : '' + n, x, y + 0.5, { size: 11, align: 'center', color: '#fff', stroke: null }); else G.text('!', x, y + 0.5, { size: 12, align: 'center', color: '#fff', stroke: null }); }
  function fingerDraw(x, y, rot, press) { var c = G.ctx; c.save(); c.translate(x, y); c.rotate(rot || 0); var s = press ? 0.9 : 1; c.scale(s, s); G.fillRR(-18, 18, 36, 30, 12, '#fff', O, 3.5); G.fillRR(-6, -2, 15, 30, 7, '#fff', O, 3.5); c.restore(); }
  PF.txt = txt; PF.plate = plate; PF.stitchRR = stitchRR; PF.btn = btn; PF.icon = icon; PF.itemIcon = itemIcon; PF.cropImg = cropImg; PF.badge = badge; PF.glossBtn = glossBtn;

  /* ---------- layout ---------- */
  function layout() {
    var W = G.W, H = G.H, o = { W: W, H: H }, pad = 8, y, i;
    if (G.portrait) {
      y = 8; o.hud = { x: pad, y: y, w: W - 2 * pad, h: 46 }; y += 50;
      o.evt = { x: pad, y: y, w: W - 2 * pad, h: 24 }; y += 28;
      o.tabs = { x: pad, y: y, w: W - 2 * pad, h: 30 }; y += 34;
      o.quest = { x: pad, y: y, w: W - 2 * pad, h: 46 }; y += 50;
      var below = 8 + 58 + 6 + 40 + 6 + 106 + 6 + 76 + 10, avail = H - y - below, ch = G.clamp(Math.floor(avail / 3), 66, 122), cw = Math.floor((W - 2 * pad - 16) / 4);
      o.cw = cw; o.ch = ch; o.field = { x: pad, y: y, w: cw * 4 + 16, h: ch * 3 + 16 }; y += o.field.h + 8;
      o.chips = { x: pad, y: y, w: W - 2 * pad, h: 58 }; y += 64;
      o.quick = { x: pad, y: y, w: W - 2 * pad, h: 40 }; y += 46;
      o.menu = { x: pad, y: y, w: W - 2 * pad, h: 106, cols: 4, ch: 50 }; y += 112;
      o.barn = { x: pad, y: y, w: W - 2 * pad, h: Math.max(62, Math.min(96, H - y - 8)) };
    } else {
      var ox = Math.max(pad, (W - 800) / 2), tw = Math.min(W, 800);
      var ch2 = Math.min(124, Math.floor((H - 88 - pad - 16) / 3)); ch2 = Math.min(ch2, Math.floor((W - 2 * pad - 8 - 250 - 16) / 4)); o.cw = ch2; o.ch = ch2;
      o.hud = { x: ox, y: 6, w: tw - 2 * pad, h: 46 }; o.tabs = { x: ox, y: 56, w: ch2 * 4 + 16, h: 28 }; o.field = { x: ox, y: 88, w: ch2 * 4 + 16, h: ch2 * 3 + 16 };
      var rx = ox + o.field.w + 8, rw = Math.min(W - rx - pad, 300), ry = 56; o.hud.w = rx + rw - ox;
      o.evt = { x: rx, y: ry, w: rw, h: 24 }; ry += 28; o.quest = { x: rx, y: ry, w: rw, h: 46 }; ry += 50; o.chips = { x: rx, y: ry, w: rw, h: 58 }; ry += 62; o.quick = { x: rx, y: ry, w: rw, h: 38 }; ry += 42;
      o.menu = { x: rx, y: ry, w: rw, h: 102, cols: 4, ch: 48 }; ry += 106; o.barn = { x: rx, y: ry, w: rw, h: Math.max(58, o.field.y + o.field.h - ry) };
    }
    o.pouchX = o.hud.x + 28; o.pouchY = o.hud.y + 24; return o;
  }
  function plotRect(k) { var f = L.field, c = k % 4, r = Math.floor(k / 4); return { x: f.x + 8 + c * L.cw, y: f.y + 8 + r * L.ch, w: L.cw, h: L.ch }; }
  function plotAt(x, y) {
    var f = L.field; var c = Math.floor((x - f.x - 8) / L.cw), r = Math.floor((y - f.y - 8) / L.ch);
    if (c < 0 || c > 3 || r < 0 || r > 2) return -1; return r * 4 + c;
  }
  PF.plotRect = plotRect; PF.L = L;
  var MENU = [['helpers', 'Helpers', 'helper'], ['cart', 'Cart', 'cart'], ['orders', 'Orders', 'orders'], ['kitchen', 'Kitchen', 'kitchen'], ['barn', 'Barn', 'barn'], ['festival', 'Festival', 'sun'], ['trophies', 'Trophies', 'trophy'], ['ripen', 'Ripen', 'grow']];
  function menuRect(i) { var m = L.menu, cw = (m.w - 5 * (m.cols - 1)) / m.cols, col = i % m.cols, row = Math.floor(i / m.cols); return { x: m.x + col * (cw + 5), y: m.y + row * (m.ch + 6), w: cw, h: m.ch }; }
  PF.menuRect = function (id) { for (var i = 0; i < MENU.length; i++) if (MENU[i][0] === id) return menuRect(i); };

  /* ---------- input ---------- */
  function blocking() { return PF.UI && PF.UI.blocking(); }
  function strokeAct(x, y) {
    if (FX.banners.length || intro || blocking()) return; var k = plotAt(x, y), a = PF.cur();
    if (k >= 0 && k < a.np && tapped[k] !== stroke) {
      var p = a.plots[k];
      if (p.c < 0) { tapped[k] = stroke; if (a.sel >= S.cu) { G.toast('Unlock ' + CR[S.cu].n + ' to plant here'); return; } PF.plant(S.cur, k, false); if (S.tut === 0 && S.stats.plants >= 2) S.tut = 1; }
      else if (PF.prog(p) >= 1) { tapped[k] = stroke; PF.harvest(S.cur, k, false); }
    }
  }
  G.onDown = function (x, y) {
    var b = FX.banners[0]; stroke++;
    if (intro) { if (L.introGear && x > L.introGear.x && x < L.introGear.x + 40 && y < L.introGear.y + 40) return; intro = false; G.sfx('pop'); PF.UI.afterTitle(); return; }
    if (b && b.t > 0.7) { b.t = b.dur; return; }
    if (!blocking() && A.done()) strokeAct(x, y);
  };

  /* ---------- update ---------- */
  function update(dt) {
    state(); T += dt; PF.T = T; L = layout(); PF.L = L;
    disp += (S.cash - disp) * Math.min(1, dt * 9); if (Math.abs(S.cash - disp) < 0.5) disp = S.cash;
    updFx(dt);
    if (!A.done() || intro) return;
    var pt = G.ptr; if (pt.down) strokeAct(pt.x, pt.y);
    PF.sim(dt);
    if (PF.UI) PF.UI.update(dt);
  }
  function updFx(dt) {
    var i, P = FX.P;
    for (i = P.length - 1; i >= 0; i--) { var p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; } }
    for (i = FX.coins.length - 1; i >= 0; i--) { var c = FX.coins[i]; c.t += dt; if (c.t >= c.dur) { FX.coins.splice(i, 1); FX.hudBump = 1; var n = performance.now(); if (n - FX.lastCoinSfx > 55) { FX.lastCoinSfx = n; PF.coinSfx(); } } }
    for (i = FX.pulls.length - 1; i >= 0; i--) { FX.pulls[i].t += dt; if (FX.pulls[i].t > FX.pulls[i].dur) FX.pulls.splice(i, 1); }
    FX.shake = Math.max(0, FX.shake - dt * 2.4); FX.hudBump = Math.max(0, FX.hudBump - dt * 5); FX.patchJ = Math.max(0, FX.patchJ - dt * 1.6); FX.shk = Math.max(0, FX.shk - dt * 2); FX.areaFade = Math.max(0, FX.areaFade - dt * 3.2);
    for (i = 0; i < 60; i++) { if (FX.pop[i] !== undefined && FX.pop[i] < 1.5) FX.pop[i] += dt; if (FX.pit[i] !== undefined && FX.pit[i] < 1) FX.pit[i] += dt * 2.4; }
    for (i = FX.banners.length - 1; i >= 0; i--) { FX.banners[i].t += dt; if (FX.banners[i].t > FX.banners[i].dur) FX.banners.splice(i, 1); }
    for (i = FX.achQ.length - 1; i >= 0; i--) { FX.achQ[i].t += dt; if (FX.achQ[i].t > 3.4) FX.achQ.splice(i, 1); }
  }
  function drawFx() {
    var c = G.ctx, i, P = FX.P;
    for (i = 0; i < P.length; i++) {
      var p = P[i], u = p.t / p.life;
      if (p.k === 'ring') { c.globalAlpha = 1 - u; c.lineWidth = 6 * (1 - u) + 1; c.strokeStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (0.2 + ease(u) * 0.9), 0, 6.283); c.stroke(); c.globalAlpha = 1; }
      else if (p.k === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); c.restore(); c.globalAlpha = 1; }
      else if (p.k === 'dirt') { c.globalAlpha = Math.min(1, (1 - u) * 2); G.circle(p.x, p.y, p.size * (1 - u * 0.3), p.col, O, 1.2); c.globalAlpha = 1; }
      else { var im = tinted(p.k, p.col); if (!im) continue; var s = p.size * (1 - u * 0.5); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - u) * 1.6); c.globalCompositeOperation = 'lighter'; c.drawImage(im, -s, -s, s * 2, s * 2); c.restore(); c.globalAlpha = 1; }
    }
    for (i = 0; i < FX.pulls.length; i++) {
      var q = FX.pulls[i], f = q.t / q.dur;
      if (q.toBag) { // a goods item floating up from the barn then into the pouch
        var e0 = f * f * (3 - 2 * f), px0 = q.x + (L.pouchX - q.x) * e0, py0 = q.y + (L.pouchY - q.y) * e0 - Math.sin(f * 3.14) * 30, s0 = q.s * (1 - f * 0.5); c.globalAlpha = Math.min(1, (1 - f) * 2.2); itemIcon(q.item, px0, py0, s0); c.globalAlpha = 1; continue;
      }
      var up = Math.min(1, f / 0.3), sz = q.s * (1.05 - 0.45 * Math.max(0, (f - 0.3) / 0.7)), px, py, sy = 1, sx = 1;
      if (f < 0.3) { px = q.x; py = q.y - ease(up) * q.s * 0.5; sy = 1 + Math.sin(up * 3.14) * 0.34; sx = 1 - Math.sin(up * 3.14) * 0.16; }
      else { var e = (f - 0.3) / 0.7, ee = e * e * (3 - 2 * e); px = q.x + (L.pouchX - q.x) * ee; py = q.y - q.s * 0.5 + (L.pouchY - q.y + q.s * 0.5) * ee - Math.sin(e * 3.14) * 40; }
      if (A.crop[q.c]) { c.save(); c.translate(px, py); c.rotate(f > 0.3 ? (f - 0.3) * 6 : 0); c.scale(sx, sy); c.drawImage(A.crop[q.c], -sz / 2, -sz / 2, sz, sz); c.restore(); }
    }
    for (i = 0; i < FX.coins.length; i++) {
      var k = FX.coins[i]; if (k.t < 0) continue; var f2 = k.t / k.dur, e2 = f2 * f2 * (3 - 2 * f2), k1 = Math.min(1, f2 * 3);
      var bx = k.x + (k.sx - k.x) * ease(k1), by = k.y + (k.sy - k.y) * ease(k1), cx = bx + (L.pouchX - bx) * e2, cy = by + (L.pouchY - by) * e2 - Math.sin(f2 * 3.14) * 22, s2 = 20 * (1 - f2 * 0.35);
      if (A.icon.coin) { c.save(); c.translate(cx, cy); c.rotate(Math.sin(k.ph + T * 12) * 0.3); c.drawImage(A.icon.coin, -s2 / 2, -s2 / 2, s2, s2); c.restore(); }
    }
  }

  /* ---------- logo / title ---------- */
  function logo(cx, cy, size) {
    var c = G.ctx;
    function word(s, y, sz, col1, col2) {
      c.font = '900 ' + sz + 'px "Arial Black","Trebuchet MS",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = sz * 0.3; c.strokeStyle = O; c.strokeText(s, cx, y + sz * 0.08); c.strokeText(s, cx, y);
      var g = c.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); g.addColorStop(0, col1); g.addColorStop(1, col2); c.fillStyle = g; c.fillText(s, cx, y);
      c.save(); c.setLineDash([sz * 0.14, sz * 0.12]); c.lineWidth = Math.max(1.5, sz * 0.035); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.strokeText(s, cx, y); c.restore();
      c.save(); c.globalAlpha = 0.45; c.fillStyle = '#fff'; c.beginPath(); c.rect(cx - 600, y - sz * 0.46, 1200, sz * 0.14); c.clip(); c.fillText(s, cx, y); c.restore();
    }
    word('POCKET', cy - size * 0.5, size * 0.92, '#fff3c0', '#f4c85a'); word('FARM', cy + size * 0.5, size * 1.05, '#9ee07a', '#4aae3a');
    var ry = cy + size * 1.2, rw = size * 3.6, rh = size * 0.5; G.fillRR(cx - rw / 2, ry - rh / 2 + 3, rw, rh, rh / 2, 'rgba(40,20,8,0.35)'); G.fillRR(cx - rw / 2, ry - rh / 2, rw, rh, rh / 2, G.lg(0, ry - rh / 2, 0, ry + rh / 2, ['#f4684e', TM]), O, size * 0.08); stitchRR(cx - rw / 2 + 5, ry - rh / 2 + 4, rw - 10, rh - 8, rh / 2 - 3, 'rgba(255,255,255,0.6)', 1.6);
    G.text('IDLE', cx, ry + 1, { size: size * 0.36, align: 'center', color: '#fff', stroke: O, sw: size * 0.09 });
  }
  PF.logo = logo;
  function drawIntro() {
    var c = G.ctx, W = G.W, H = G.H; c.fillStyle = G.lg(0, 0, 0, H, ['rgba(20,40,90,0.55)', 'rgba(30,20,10,0.6)']); c.fillRect(0, 0, W, H);
    // slow drifting stitched quilt + dandelion puffs so the title is alive
    for (var i = 0; i < 14; i++) { var px = ((i * 97 + T * 12 * (0.4 + (i % 4) * 0.2)) % (W + 40)) - 20, py = (i * 61 % H) + Math.sin(T * 0.8 + i) * 8; c.globalAlpha = 0.28; G.circle(px, py, 2 + (i % 3), '#fff'); }
    c.globalAlpha = 1;
    var ls = Math.min(W * 0.14, H * 0.09, 62), u = Math.min(1, T / 0.5), sc = spring(u * 0.9 + 0.1); c.save(); c.translate(W / 2, H * 0.19); c.scale(sc, sc); logo(0, 0, ls); c.restore();
    var ms = Math.min(W * 0.55, H * 0.34); if (A.patch) { c.save(); c.translate(W / 2, H * 0.4 + ms * 0.9); c.rotate(Math.sin(T * 1.8) * 0.04); c.drawImage(A.patch, -ms / 2, -ms * 0.92, ms, ms); c.restore(); }
    var rs = Math.min(W / 9, 50), rowY = H - 120; for (i = 0; i < 8; i++) cropImg(i * 2 % 15, W / 2 + (i - 3.5) * rs * 1.1, rowY - Math.abs(Math.sin(T * 4 + i * 0.8)) * 7, rs);
    var btnY = H - 92, pu = 0.5 + 0.5 * Math.sin(T * 5), ready = A.done();
    var lab = !ready ? 'LOADING...' : S.total > 0 ? 'CONTINUE' : 'TAP TO PLAY';
    G.fillRR(W / 2 - 110, btnY, 220, 50, 25, '#2fbf5a', O, 4); G.fillRR(W / 2 - 104, btnY + 4, 208, 17, 11, 'rgba(255,255,255,0.3)');
    G.text(lab, W / 2, btnY + 27, { size: 20 + pu * 1.5, align: 'center', stroke: O, sw: 5 });
    if (S.total > 0) G.text('$' + G.fmt(S.cash) + '  -  ' + S.areas.length + ' areas  -  ' + S.sun + ' Sunseeds', W / 2, btnY + 66, { size: 12, align: 'center', color: '#e8f0ff', stroke: O, sw: 3 });
    G.text('v1.3  -  Art: Kenney.nl (CC0) + original', W / 2, H - 9, { size: 10, align: 'center', color: '#c8d4ea', stroke: null, bold: false });
    var gx = W - 52, gy = 12; L.introGear = { x: gx, y: gy }; G.circle(gx + 20, gy + 22, 19, 'rgba(0,0,0,0.3)'); G.circle(gx + 20, gy + 20, 19, '#fff', O, 3); icon('gear', gx + 20, gy + 20, 28);
    G.hit(gx, gy, 40, 40, function () { G.sfx('click'); PF.UI.open('settings'); });
  }

  /* ---------- background ---------- */
  function drawBg() {
    var c = G.ctx, W = G.W, H = G.H, a = ar(); c.fillStyle = G.lg(0, 0, 0, H, a.sky); c.fillRect(0, 0, W, H);
    // big soft scenery per area
    var t = T, ai = S.cur;
    c.save();
    if (ai === 0) { for (var i = 0; i < 4; i++) { var cx = ((i * 260 + t * 8) % (W + 300)) - 150, cy = 40 + i * 70 % 160; c.globalAlpha = 0.2; G.ellipse(cx, cy, 80, 22, '#fff'); G.ellipse(cx + 40, cy - 14, 50, 22, '#fff'); G.ellipse(cx - 40, cy - 8, 44, 18, '#fff'); } }
    else if (ai === 1) { c.globalAlpha = 0.22; c.fillStyle = '#5a2810'; c.beginPath(); c.moveTo(0, H); for (var x = 0; x <= W; x += 20) c.lineTo(x, H * 0.82 - Math.sin(x * 0.012 + 1) * 40 - Math.sin(x * 0.03) * 12); c.lineTo(W, H); c.fill(); c.globalAlpha = 0.16; G.circle(W * 0.8, H * 0.2, 60, '#ffe0a0'); }
    else if (ai === 2) { c.globalAlpha = 0.3; c.translate(W * 0.82, H * 0.16); for (i = 0; i < 12; i++) { c.rotate(0.5236); G.poly([0, 0, -12, -110, 12, -110], 'rgba(255,255,200,0.5)'); } c.rotate(t * 0.05); c.globalAlpha = 0.5; G.circle(0, 0, 44, '#fff6b0'); }
    else if (ai === 3) { c.globalAlpha = 0.25; for (i = 0; i < 5; i++) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (x = 0; x <= W; x += 16) c.lineTo(x, H * (0.62 + i * 0.075) + Math.sin(x * 0.03 + t * 1.4 + i) * 6); c.stroke(); } }
    else { c.globalAlpha = 0.9; for (i = 0; i < 26; i++) { var sx = (i * 137) % W, sy = (i * 71) % (H * 0.5), tw = 0.5 + 0.5 * Math.sin(t * 2 + i); c.globalAlpha = 0.25 + tw * 0.5; G.star(sx, sy, 2 + tw * 2, 4, '#fff'); } c.globalAlpha = 0.9; G.circle(W * 0.84, H * 0.16, 36, '#f4f0d0'); G.circle(W * 0.84 + 12, H * 0.16 - 8, 33, a.sky[0]); }
    c.restore(); c.globalAlpha = 1;
    var sz = 64, ox = (t * 5) % (sz * 2), oy = (t * 3) % (sz * 2);
    c.save(); for (var y = -2; y * sz - oy < H + sz; y++) for (x = -2; x * sz - ox < W + sz; x++) {
      if ((x + y) % 2 === 0) { c.fillStyle = a.quilt; c.fillRect(x * sz - ox, y * sz - oy, sz, sz); }
      c.setLineDash([5, 5]); c.strokeStyle = a.line; c.lineWidth = 1.6; c.strokeRect(x * sz - ox + 3, y * sz - oy + 3, sz - 6, sz - 6);
    } c.restore();
    // ambient drifters
    for (i = 0; i < FX.amb.length; i++) {
      var m = FX.amb[i], mx, my; c.save();
      if (ai === 0) { mx = ((m.x * W + t * 14 * m.sp) % W); my = m.y * H + Math.sin(t * m.sp + m.ph) * 12; c.globalAlpha = 0.45; G.circle(mx, my, 2.2 * m.s, '#fff'); }
      else if (ai === 1) { mx = (m.x * W + Math.sin(t * 0.8 + m.ph) * 30 + t * 6) % W; my = (m.y * H + t * 26 * m.sp) % H; c.translate(mx, my); c.rotate(t * m.sp + m.ph); c.globalAlpha = 0.55; G.ellipse(0, 0, 6 * m.s, 3 * m.s, '#e8602a', O, 1); }
      else if (ai === 2) { mx = (m.x * W + t * 40 * m.sp) % W; my = m.y * H; c.globalAlpha = 0.18 + 0.18 * Math.sin(t * 2 + m.ph); G.ellipse(mx, my, 14 * m.s, 2.2, '#fff6c0'); }
      else if (ai === 3) { mx = m.x * W + Math.sin(t + m.ph) * 8; my = H - ((m.y * H + t * 24 * m.sp) % H); c.globalAlpha = 0.4; G.circle(mx, my, 3.2 * m.s, 'rgba(255,255,255,0.35)', '#fff', 1.4); }
      else { mx = m.x * W + Math.sin(t * 0.7 + m.ph) * 24; my = m.y * H + Math.cos(t * 0.5 + m.ph) * 18; var gl = 0.5 + 0.5 * Math.sin(t * 2.4 + m.ph); c.globalAlpha = 0.25 + gl * 0.5; G.circle(mx, my, 6 * m.s, 'rgba(210,255,120,0.25)'); G.circle(mx, my, 2.2 * m.s, '#e8ffa0'); }
      c.restore();
    }
    var vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, a.vig); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  /* ---------- field ---------- */
  function plotDeco(ai, x, y, w, h, k) {
    var s = Math.min(w, h) * 0.17, bx = x + w * 0.14, by = y + h * 0.9, c = G.ctx; c.save(); c.globalAlpha = 0.9;
    if (ai === 0) { c.strokeStyle = '#4aae3a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - s * 0.3, by - s * 0.8); c.moveTo(bx, by); c.lineTo(bx + s * 0.05, by - s); c.moveTo(bx, by); c.lineTo(bx + s * 0.4, by - s * 0.7); c.stroke(); if (k % 2) { G.circle(bx + s * 0.05, by - s, 2.6, '#fff', O, 1); G.circle(bx + s * 0.05, by - s, 1, '#ffd93a'); } }
    else if (ai === 1) { c.translate(bx + s * 0.3, by - s * 0.3); c.rotate(k * 0.9); G.ellipse(0, 0, s * 0.7, s * 0.38, k % 2 ? '#e8602a' : '#f0a030', O, 1.4); c.strokeStyle = O; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.6, 0); c.lineTo(s * 0.5, 0); c.stroke(); }
    else if (ai === 2) { G.ellipse(bx, by - s * 0.2, s * 0.55, s * 0.34, '#b8a078', O, 1.4); G.ellipse(bx + s * 0.7, by, s * 0.35, s * 0.22, '#cdb48a', O, 1.2); if (k % 2) { G.fillRR(bx + s * 1.1, by - s * 0.9, s * 0.34, s * 0.9, s * 0.17, '#5db84a', O, 1.4); } }
    else if (ai === 3) { if (k % 2) { G.star(bx + s * 0.4, by - s * 0.4, s * 0.62, 5, '#ff8a6a', O, 1.4, 0.3); } else { G.ellipse(bx + s * 0.4, by - s * 0.3, s * 0.65, s * 0.5, '#fff3e0', O, 1.4); c.strokeStyle = '#e8b890'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx + s * 0.4, by - s * 0.7); c.lineTo(bx + s * 0.4, by + s * 0.1); c.stroke(); } }
    else { var gl = 0.5 + 0.5 * Math.sin(T * 2.4 + k); c.globalAlpha = 0.2 + gl * 0.3; G.circle(bx + s * 0.4, by - s * 0.6, s * 1.1, 'rgba(180,255,200,0.4)'); c.globalAlpha = 0.95; G.fillRR(bx + s * 0.25, by - s * 0.6, s * 0.3, s * 0.6, 2, '#f0e8d8', O, 1.2); G.ellipse(bx + s * 0.4, by - s * 0.7, s * 0.65, s * 0.42, k % 2 ? '#a070ff' : '#40d8c8', O, 1.4); G.circle(bx + s * 0.25, by - s * 0.78, 1.6, '#fff'); G.circle(bx + s * 0.6, by - s * 0.7, 1.3, '#fff'); }
    c.restore();
  }
  function drawPlot(k) {
    var c = G.ctx, r = plotRect(k), pd = 4, x = r.x + pd, y = r.y + pd, w = r.w - pd * 2, h = r.h - pd * 2, a = PF.cur(), p = a.plots[k], locked = k >= a.np, ai = S.cur, ad = ar(), pid = ai * PF.NP + k;
    if (locked) {
      G.fillRR(x, y + 3, w, h, 14, 'rgba(30,14,4,0.3)'); G.fillRR(x, y, w, h, 14, G.lg(0, y, 0, y + h, ['#cdb98a', '#b09a68']), O, 3); stitchRR(x + 5, y + 5, w - 10, h - 10, 10, 'rgba(255,255,255,0.5)', 1.8);
      icon('lock', x + w / 2, y + h * 0.42, Math.min(w, h) * 0.34);
      if (k === a.np) { var cost = PF.plotCost(ai, k), can = S.cash >= cost; G.fillRR(x + w * 0.08, y + h * 0.66, w * 0.84, h * 0.24, 10, can ? '#2fbf5a' : '#8a7a5a', O, 2.5); icon('coin', x + w * 0.2, y + h * 0.78, h * 0.18); G.text(G.fmt(cost), x + w * 0.3, y + h * 0.78, { size: Math.min(15, h * 0.15), color: '#fff', stroke: O, sw: 3, maxW: w * 0.56 }); if (can) { var gl = 0.5 + 0.5 * Math.sin(T * 6); G.fillRR(x - 2, y - 2, w + 4, h + 4, 15, null, 'rgba(255,255,160,' + (0.4 + gl * 0.5) + ')', 3); } G.hit(x, y, w, h, function () { PF.buyPlot(k); }); }
      return;
    }
    var pr = PF.prog(p), ripe = pr >= 1;
    G.fillRR(x, y + 4, w, h, 14, 'rgba(30,14,4,0.35)'); G.fillRR(x, y, w, h, 14, G.lg(0, y, 0, y + h, ad.soil), O, 3.5);
    G.fillRR(x + 4, y + 4, w - 8, h * 0.28, 10, 'rgba(255,220,160,0.14)');
    c.save(); c.strokeStyle = 'rgba(40,20,6,0.3)'; c.lineWidth = 3; c.lineCap = 'round'; for (var f = 0; f < 3; f++) { var fy = y + h * (0.55 + f * 0.13); c.beginPath(); c.moveTo(x + w * 0.14, fy); c.lineTo(x + w * 0.86, fy); c.stroke(); } c.restore();
    stitchRR(x + 5, y + 5, w - 10, h - 10, 10, 'rgba(255,248,220,0.55)', 1.7);
    plotDeco(ai, x, y, w, h, k);
    var cx = x + w / 2, by = y + h * 0.86;
    if (FX.pit[pid] !== undefined && FX.pit[pid] < 1) { var pu = Math.sin(FX.pit[pid] * 3.14); G.ellipse(cx, y + h * 0.72, w * 0.2 * (1 + pu * 0.4), h * 0.06 * (1 + pu), '#5a3818'); }
    if (p.c >= 0) {
      var sz = w * 0.8, sp = FX.pop[pid] !== undefined && FX.pop[pid] < 1 ? spring(FX.pop[pid] * 1.5) : 1;
      if (ripe) {
        var bob = Math.sin(T * 5 + k) * 0.03, gl2 = 0.5 + 0.5 * Math.sin(T * 6 + k);
        c.fillStyle = 'rgba(255,240,140,' + (0.28 + gl2 * 0.2) + ')'; c.beginPath(); c.arc(cx, y + h * 0.5, w * 0.46, 0, 6.283); c.fill();
        cropImg(p.c, cx, by, sz, { sx: (1 - bob) * sp, sy: (1 + bob) * sp, rot: Math.sin(T * 4 + k) * 0.05 });
        if (p.g) { G.star(cx + w * 0.3, y + h * 0.22, 9 + gl2 * 3, 4, '#fff6a0', O, 2, T * 2); }
        G.circle(x + w - 14, y + 14, 9, '#ffd93a', O, 2.5); G.text('!', x + w - 14, y + 14.5, { size: 12, align: 'center', color: O, stroke: null });
      } else {
        var s2 = G.clamp(pr, 0, 1);
        if (s2 < 0.3 && A.sprout) { var ss = w * (0.4 + s2 * 1.3) * sp; ctxDraw(A.sprout, cx, by, ss, Math.sin(T * 2 + k) * 0.04); }
        else { var cs = w * (0.28 + 0.5 * (s2 - 0.3) / 0.7) * sp; cropImg(p.c, cx, by, cs, { rot: Math.sin(T * 2 + k) * 0.03, alpha: 0.95 }); }
        if (p.g) G.star(cx + w * 0.3, y + h * 0.24, 6, 4, '#fff6a0', O, 1.5, T * 2);
        var bw = w * 0.62, bh = 7; G.fillRR(cx - bw / 2, y + h - 17, bw, bh + 2, 5, 'rgba(30,14,4,0.55)'); G.fillRR(cx - bw / 2 + 1, y + h - 16, Math.max(5, (bw - 2) * s2), bh, 4, G.lg(0, 0, 1, 0, ['#9ee07a', '#4aae3a']));
      }
    }
  }
  function drawField() {
    var c = G.ctx, f = L.field, ad = ar(); G.fillRR(f.x, f.y + 6, f.w, f.h, 20, 'rgba(30,14,4,0.38)');
    G.fillRR(f.x, f.y, f.w, f.h, 20, G.lg(0, f.y, 0, f.y + f.h, ad.field), O, 4.5);
    c.save(); G.rrPath(f.x + 2, f.y + 2, f.w - 4, f.h - 4, 18); c.clip(); for (var y = 0; y < 8; y++) for (var x = 0; x < 10; x++) if ((x + y) % 2 === 0) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(f.x + x * 70 - 6, f.y + y * 70 - 6, 70, 70); } c.restore();
    stitchRR(f.x + 4, f.y + 4, f.w - 8, f.h - 8, 17, 'rgba(255,255,255,0.55)', 2);
    for (var k = 0; k < PF.NP; k++) drawPlot(k);
    var combo = FX.combo, comboT = FX.comboT;
    if (combo >= 2 && comboT > 0) { var cc = Math.min(combo, 30), sc2 = 1 + Math.min(0.5, comboT > 1.1 ? (comboT - 1.1) * 3 : 0); c.save(); c.translate(f.x + f.w / 2, f.y + f.h / 2); c.scale(sc2, sc2); c.globalAlpha = Math.min(1, comboT * 2); txt('COMBO x' + cc, 0, 0, 22 + Math.min(14, cc), '#ffe14a', 'center', { sw: 6 }); c.restore(); }
  }

  /* ---------- HUD ---------- */
  function drawHud() {
    var c = G.ctx, h = L.hud, x = h.x, y = h.y, bs = 1 + FX.hudBump * 0.16, right = h.x + h.w, gx = right - 18, ix = gx - 40;
    var pw, bx, bw;
    if (G.portrait) { bw = 92; bx = ix - 20 - bw; pw = bx - 6 - (x + 26); } else { pw = 210; bx = x + 26 + pw + 8; bw = 124; }
    plate(x + 26, y + 6, pw, 34, 17, 'rgba(60,34,14,0.9)');
    txt('$' + G.fmt(disp), x + 70, y + 24, G.portrait ? 20 : 22, '#fff', 'left', { maxW: pw - 52 - (G.portrait ? 0 : 0) });
    c.save(); c.translate(x + 28, y + 23); c.scale(bs, bs); if (A.icon.pouch) c.drawImage(A.icon.pouch, -26, -26, 52, 52); c.restore();
    txt('+$' + G.fmt(PF.incPS() * G.boostMult()) + '/s', x + 26 + pw - 8, y + 36, 10.5, '#b8f0a0', 'right', { stroke: 'rgba(40,20,8,0.9)', sw: 3 });
    var left = (S.boostUntil - now()) / 1000, r = { x: bx, y: y + 3, w: bw, h: 38 };
    var b = btn(r, left > 0 ? '#9a7ae8' : '#ff9a1e', function () {
      if (left > 0) return; G.watchAd(function () { S.boostUntil = now() + 120000; S.stats.ads++; G.sfx('win'); G.toast('2x crop value for 2 minutes!'); Platform.happyTime(); });
    }, { pulse: left <= 0 && S.total > 150 });
    icon('bolt', b.x + 18, b.y + 19, 24); txt(left > 0 ? '2x ' + G.time(left) : '2x AD', b.x + b.w / 2 + 10, b.y + 20, 15, '#fff', 'center', { maxW: b.w - 44 });
    if (A.patch && !G.portrait) { // Patch lives in the top bar and cheers whenever something good happens
      var gap0 = bx + bw, gap1 = ix - 22, px = (gap0 + gap1) / 2, ps = 74, act = Math.max(FX.patchJ, FX.helperAct), hop = Math.abs(Math.sin(act * 3.14)) * act * 12, sw = Math.sin(T * 1.8) * 0.03 + (FX.helperAct > 0 ? Math.sin(T * 24) * 0.06 * FX.helperAct : 0);
      c.save(); c.translate(px, y + 49 - hop); c.rotate(sw); c.drawImage(A.patch, -ps / 2, -ps * 0.92, ps, ps); c.restore();
    }
    // gift (daily) + gear
    var ds = PF.dailyState(), pul = ds.can && S.tut >= 3;
    G.circle(ix, y + 25, 17, 'rgba(0,0,0,0.25)'); G.circle(ix, y + 23, 17, pul ? '#ffe9a0' : '#fff', O, 2.5); icon('gift', ix, y + 23, 24); if (pul) badge(ix + 12, y + 9, 0);
    G.hit(ix - 19, y + 4, 38, 38, function () { G.sfx('click'); PF.UI.daily(); });
    G.circle(gx, y + 25, 17, 'rgba(0,0,0,0.25)'); G.circle(gx, y + 23, 17, '#fff', O, 2.5); icon('gear', gx, y + 23, 24);
    G.hit(gx - 19, y + 4, 38, 38, function () { G.sfx('click'); PF.UI.open('settings'); });
  }
  function drawEvent() {
    var r = L.evt, c = G.ctx, ei = PF.evInfo; if (!ei) return; var e = ei.ev, act = ei.active;
    G.fillRR(r.x, r.y + 2, r.w, r.h, r.h / 2, 'rgba(40,20,8,0.3)'); G.fillRR(r.x, r.y, r.w, r.h, r.h / 2, act ? e.col : 'rgba(255,244,214,0.88)', O, 2.5);
    icon(e.icon, r.x + 15, r.y + r.h / 2, 18);
    if (act) G.text(e.n + ' - ' + e.d.split(' ').slice(0, 5).join(' '), r.x + 28, r.y + r.h / 2 + 0.5, { size: 11, color: '#fff', stroke: O, sw: 3, maxW: r.w - 28 - 52 });
    else G.text('Next event: ' + e.n, r.x + 28, r.y + r.h / 2 + 0.5, { size: 11, color: O, stroke: null, maxW: r.w - 28 - 52 });
    G.text(G.time(ei.left), r.x + r.w - 12, r.y + r.h / 2 + 0.5, { size: 12, align: 'right', color: act ? '#fff' : O, stroke: act ? O : null, sw: 3 });
    G.hit(r.x, r.y, r.w, r.h, function () { G.sfx('click'); PF.UI.eventInfo(); });
  }
  function drawTabs() {
    var t = L.tabs, n = 5, gap = 4, w = (t.w - gap * (n - 1)) / n, nm = ['Meadow', 'Hollow', 'Dunes', 'Cove', 'Grove'];
    for (var i = 0; i < n; i++) {
      (function (i) {
        var x = t.x + i * (w + gap), y = t.y, h = t.h, open = i < S.areas.length, nxt = i === S.areas.length, sel = i === S.cur, down = G.isPressed(x, y, w, h);
        var col = open ? AR[i].tab : '#a89c88';
        if (sel) G.fillRR(x - 2, y - 2, w + 4, h + 4, 12, 'rgba(255,255,255,0.9)');
        G.fillRR(x, y + 3, w, h, 10, 'rgba(40,20,8,0.4)'); G.fillRR(x, y + (down ? 2 : 0), w, h, 10, G.lg(0, y, 0, y + h, [G.shade(col, 0.25), col]), O, 2.5);
        if (open) { txt(nm[i], x + w / 2, y + h / 2 + 1 + (down ? 2 : 0), Math.min(13, w * 0.17), '#fff', 'center', { maxW: w - 8, sw: 3 }); if (sel) G.fillRR(x + w * 0.2, y + h - 6, w * 0.6, 3, 1.5, '#fff'); }
        else { icon('lock', x + 13, y + h / 2, 16); if (nxt) { var can = S.cash >= AR[i].cost; txt('$' + G.fmt(AR[i].cost), x + w / 2 + 8, y + h / 2 + 1, 11.5, can ? '#b8ff9a' : '#fff', 'center', { maxW: w - 30, sw: 3 }); if (can) { var gl = 0.5 + 0.5 * Math.sin(T * 6); G.fillRR(x - 2, y - 2, w + 4, h + 4, 12, null, 'rgba(255,255,160,' + (0.4 + gl * 0.5) + ')', 3); } } }
        G.hit(x, y, w, h, function () { if (open) { PF.switchArea(i); } else if (nxt) PF.buyArea(i); else { G.toast('Open ' + AR[i - 1].n + ' first'); G.sfx('err'); } });
      })(i);
    }
  }
  function drawQuest() {
    var c = G.ctx, r = L.quest, q = PF.quest(S.q), done = PF.qDone(), p = Math.min(PF.qProg(q), q.g), g = q.g;
    plate(r.x, r.y, r.w, r.h, 14, 'rgba(255,244,214,0.97)'); stitchRR(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 11, 'rgba(120,80,30,0.3)', 1.5);
    if (A.patch) { c.save(); c.translate(r.x + 26, r.y + r.h - 5 - FX.patchJ * Math.sin(FX.patchJ * 3.14) * 5); c.drawImage(A.patch, -22, -r.h + 4, 44, 44); c.restore(); }
    G.text(PF.qText(q), r.x + 56, r.y + 16, { size: 12.5, color: O, stroke: null, maxW: r.w - 56 - (done ? 98 : 12) });
    var bw = r.w - 56 - (done ? 100 : 14), bx = r.x + 56, by = r.y + r.h - 18;
    G.fillRR(bx, by, bw, 12, 6, '#e0d0a8', O, 2); if (p > 0) G.fillRR(bx + 1, by + 1, Math.max(10, (bw - 2) * p / g), 10, 5, G.lg(0, by, 0, by + 12, ['#9ee07a', '#3fa83a']));
    if (g > 1) G.text(G.fmt(Math.floor(p)) + '/' + G.fmt(g), bx + bw / 2, by + 6.5, { size: 9.5, align: 'center', color: '#fff', stroke: O, sw: 2.5 });
    if (done) { var br = { x: r.x + r.w - 90, y: r.y + 6, w: 82, h: r.h - 12 }; var b = btn(br, '#3fbf5f', PF.claimQuest, { pulse: true }); txt('CLAIM', b.x + b.w / 2, b.y + b.h * 0.34, 13, '#fff', 'center'); G.text('+$' + G.fmt(PF.qReward(S.q)), b.x + b.w / 2, b.y + b.h * 0.72, { size: 11, align: 'center', color: '#fff6a0', stroke: O, sw: 2.5 }); }
  }
  function drawChips() {
    var s = L.chips, a = ar(), cw = (s.w - 6 * 2) / 3;
    for (var j = 0; j < 3; j++) {
      (function (j) {
        var i = a.crops[j], x = s.x + j * (cw + 6), y = s.y, h = s.h, got = i < S.cu, nxt = i === S.cu, sel = got && PF.cur().sel === i, can = nxt && S.cash >= CR[i].c, down = G.isPressed(x, y, cw, h);
        plate(x, y + (down ? 2 : 0), cw, h - 4, 12, got ? (sel ? '#fff8c8' : '#fff4d6') : '#e4d4b0', sel ? '#2fbf5a' : O);
        if (sel) G.fillRR(x + 2, y + 2, cw - 4, h - 8, 10, null, '#2fbf5a', 3);
        var isz = Math.min(h - 10, cw * 0.46), ix = x + 5, iy = y + (h - 4 - isz) / 2 + (down ? 2 : 0);
        if (got && A.crop[i]) G.ctx.drawImage(A.crop[i], ix, iy, isz, isz); else if (A.sil(i)) { G.ctx.globalAlpha = nxt ? 0.7 : 0.35; G.ctx.drawImage(A.sil(i), ix, iy, isz, isz); G.ctx.globalAlpha = 1; }
        var tx = ix + isz + 3, tw = cw - isz - 12;
        if (got) { G.text(CR[i].n, tx, y + 14, { size: 11, color: O, stroke: null, maxW: tw }); G.text('$' + G.fmt(PF.val(i, 0)), tx, y + 28, { size: 12, color: '#2a8a3a', stroke: null, maxW: tw }); G.text(G.time(PF.growMs(i) / 1000), tx, y + 42, { size: 10, color: '#8a6a3a', stroke: null, bold: false, maxW: tw }); }
        else { G.text(nxt ? CR[i].n : '???', tx, y + 14, { size: 11, color: '#8a6a3a', stroke: null, maxW: tw }); if (nxt) { G.fillRR(tx - 2, y + h - 29, tw + 2, 20, 9, can ? '#2fbf5a' : '#a89c88', O, 2); G.text('$' + G.fmt(CR[i].c), tx + tw / 2, y + h - 18.5, { size: 11, align: 'center', color: '#fff', stroke: O, sw: 2.5, maxW: tw - 4 }); if (can) { var gl = 0.5 + 0.5 * Math.sin(T * 6); G.fillRR(x - 2, y - 2, cw + 4, h, 13, null, 'rgba(255,255,160,' + (0.4 + gl * 0.5) + ')', 3); } } else icon('lock', tx + 12, y + h / 2, 18); }
        G.hit(x, y, cw, h, function () { PF.selCrop(i); });
      })(j);
    }
  }
  function quickUp() {
    var best = null, ids = ['helperLv', 'ferLv', 'bskLv']; if (S.total >= 2000) ids.push('luckLv', 'comboLv'); if (PF.animals() > 0) ids.push('henLv');
    PF.UP.forEach(function (u) { if (ids.indexOf(u.id) < 0 || S[u.id] >= u.max) return; var c = PF.upCost(u); if (!best || c < best.c) best = { u: u, c: c }; }); return best;
  }
  function drawQuick() {
    var r = L.quick, q = quickUp();
    if (!PF.unlocked('helpers') || !q) { G.fillRR(r.x, r.y, r.w, r.h, 12, 'rgba(255,244,214,0.55)', 'rgba(74,44,26,0.5)', 2); G.text(q ? 'Earn $100 to unlock upgrades' : 'All quick upgrades maxed!', r.x + r.w / 2, r.y + r.h / 2, { size: 12, align: 'center', color: O, stroke: null, bold: false }); return; }
    var can = S.cash >= q.c, down = G.isPressed(r.x, r.y, r.w, r.h), o = down ? 2 : 0; plate(r.x, r.y + o, r.w, r.h - 4, 12, can ? '#fff8dc' : '#efe4c8');
    if (can) { var gl = 0.5 + 0.5 * Math.sin(T * 5); G.fillRR(r.x + 2, r.y + o + 2, r.w - 4, r.h - 8, 10, null, 'rgba(100,230,130,' + (0.5 + gl * 0.5) + ')', 3); }
    icon(q.u.icon, r.x + 24, r.y + o + (r.h - 4) / 2, 30);
    G.text(q.u.n + '  Lv' + S[q.u.id], r.x + 44, r.y + o + 12, { size: 12, color: O, stroke: null, maxW: r.w - 44 - 90 }); G.text(q.u.sub(S[q.u.id], PF.calcObj), r.x + 44, r.y + o + 26, { size: 10, color: '#8a6a3a', stroke: null, bold: false, maxW: r.w - 44 - 90 });
    var bb = { x: r.x + r.w - 86, y: r.y + o + 5, w: 78, h: r.h - 14 }; G.fillRR(bb.x, bb.y, bb.w, bb.h, 10, can ? '#2fbf5a' : '#b8a888', O, 2); icon('coin', bb.x + 12, bb.y + bb.h / 2, 14); G.text(G.fmt(q.c), bb.x + 22, bb.y + bb.h / 2, { size: 12, color: '#fff', stroke: O, sw: 2.5, maxW: bb.w - 26 });
    G.hit(r.x, r.y, r.w, r.h, function () { if (S.cash < q.c) { G.sfx('err'); FX.shk = 0.6; return; } PF.buyUp(q.u, { x: r.x + r.w / 2, y: r.y + r.h / 2 }); });
  }
  function attention(id) {
    var n = PF.now(), i, k = 0;
    switch (id) {
      case 'helpers': var q = quickUp(); return q && S.cash >= q.c ? -1 : 0;
      case 'cart': return !S.cart.seen ? -1 : 0;
      case 'orders': S.orders.forEach(function (o) { if (PF.orderOk(o)) k++; }); return k;
      case 'kitchen': for (i = 0; i < S.craft.n; i++) if (S.craft.slots[i] && S.craft.slots[i].end <= n) k++; return k;
      case 'barn': S.an.forEach(function (a) { k += Math.floor(a.rdy); }); return k > 0 ? k : 0;
      case 'festival': return PF.canFestival() ? -1 : 0;
      case 'trophies': return PF.achClaimable();
    }
    return 0;
  }
  function drawMenu() {
    for (var i = 0; i < MENU.length; i++) {
      (function (i) {
        var id = MENU[i][0], r = menuRect(i), lock = id !== 'ripen' && !PF.unlocked(id), down = !lock && G.isPressed(r.x, r.y, r.w, r.h), o = down ? 2 : 0, att = lock ? 0 : attention(id);
        var fill = lock ? '#d8ccb0' : id === 'ripen' ? '#ffe0f0' : att ? '#fff8dc' : '#fff4d6';
        plate(r.x, r.y + o, r.w, r.h - 4, 12, fill);
        if (att && !lock) { var gl = 0.5 + 0.5 * Math.sin(T * 5 + i); G.fillRR(r.x + 2, r.y + o + 2, r.w - 4, r.h - 8, 10, null, 'rgba(255,200,60,' + (0.4 + gl * 0.5) + ')', 3); }
        if (lock) { icon('lock', r.x + r.w / 2, r.y + r.h * 0.4, r.h * 0.4); }
        else { icon(MENU[i][2], r.x + r.w / 2, r.y + o + (r.h - 4) * 0.4, r.h * 0.5); }
        G.text(MENU[i][1], r.x + r.w / 2, r.y + o + r.h - 12, { size: 10.5, align: 'center', color: lock ? '#9a8a6a' : O, stroke: null, maxW: r.w - 4 });
        if (id === 'ripen' && !lock) { G.fillRR(r.x + r.w - 22, r.y + o + 3, 20, 13, 6, '#e0409a', O, 1.5); G.text('AD', r.x + r.w - 12, r.y + o + 9.5, { size: 8.5, align: 'center', color: '#fff', stroke: null }); }
        if (att && !lock) badge(r.x + r.w - 9, r.y + 8, att > 0 ? att : 0);
        G.hit(r.x, r.y, r.w, r.h, function () {
          if (lock) { G.toast(PF.unlockHint(id)); G.sfx('err'); return; } G.sfx('click');
          if (id === 'ripen') { G.watchAd(function () { S.stats.ads++; var n = PF.ripenArea(S.cur); G.sfx('win'); G.toast(n ? 'Everything ripened!' : 'Nothing to ripen - plant first'); }); return; }
          PF.UI.open(id === 'helpers' ? 'helpers' : id);
        });
      })(i);
    }
  }
  function drawBarn() {
    var b = L.barn, c = G.ctx; plate(b.x, b.y, b.w, b.h - 4, 14, G.lg(0, b.y, 0, b.y + b.h, ['#9ed86a', '#76bb4e']));
    stitchRR(b.x + 4, b.y + 4, b.w - 8, b.h - 12, 11, 'rgba(255,255,255,0.5)', 1.6);
    // fence
    c.save(); c.strokeStyle = O; c.lineWidth = 2; for (var fx = b.x + 12; fx < b.x + b.w - 8; fx += 16) { G.fillRR(fx, b.y + b.h - 22, 7, 14, 2, '#e6c48a', O, 1.6); } G.fillRR(b.x + 8, b.y + b.h - 18, b.w - 16, 4, 2, '#d8b070', O, 1.4); c.restore();
    var sw = b.w / 5;
    for (var i = 0; i < 5; i++) {
      (function (i) {
        var an = S.an[i], d = PF.AN[i], x = b.x + sw * i, cx = x + sw / 2, rdy = Math.floor(an.rdy), owned = an.n > 0, avail = S.areas.length > d.area, im = A.animal[d.k];
        var sz = Math.min(sw * 0.86, (b.h - 8) * 0.78), bobv = owned ? Math.abs(Math.sin(T * 3 + i * 1.7)) * (rdy ? 5 : 2.4) : 0, walk = owned ? Math.sin(T * 0.8 + i * 2) * sw * 0.08 : 0;
        if (im) {
          c.save(); c.translate(cx + walk, b.y + b.h - 16 - bobv); if (!owned) c.globalAlpha = avail ? 0.5 : 0.22; if (Math.cos(T * 0.8 + i * 2) < 0 && owned) c.scale(-1, 1);
          G.ellipse(0, 6 + bobv, sz * 0.32, sz * 0.06, 'rgba(30,14,4,0.25)'); c.drawImage(im, -sz / 2, -sz * 0.92, sz, sz); c.restore(); c.globalAlpha = 1;
        }
        if (owned) { G.fillRR(x + 4, b.y + 6, 24, 15, 7, 'rgba(60,34,14,0.85)'); G.text('x' + an.n, x + 16, b.y + 13.8, { size: 10.5, align: 'center', color: '#fff', stroke: null }); }
        else { icon(avail ? 'plus' : 'lock', cx, b.y + b.h * 0.42, 22); }
        if (rdy > 0) { var bp = 1 + Math.sin(T * 7 + i) * 0.08; c.save(); c.translate(cx, b.y + 16); c.scale(bp, bp); G.fillRR(-17, -14, 34, 26, 10, '#fff', O, 2.5); G.poly([-4, 11, 4, 11, 0, 17], '#fff', O, 2); G.fillRR(-15, -12, 30, 22, 8, '#fff'); itemIcon(d.out, -5, -1, 20); G.text('' + rdy, 9, 0, { size: 11, align: 'center', color: O, stroke: null }); c.restore(); }
        G.hit(x, b.y, sw, b.h, function () { if (rdy > 0) PF.collectAn(i, false); else { G.sfx('click'); PF.UI.open('barn'); } });
      })(i);
    }
  }
  function drawBird() {
    var b = FX.bird; if (!b) return; var c = G.ctx, s = 58, fl = Math.sin(b.t * 16), dir = b.vx > 0 ? 1 : -1;
    c.save(); c.translate(b.x, b.y); c.scale(dir, 1); G.ellipse(0, 46, 18, 4, 'rgba(30,14,4,0.2)');
    c.globalAlpha = 0.28 + 0.2 * Math.sin(T * 8); G.circle(0, 0, s * 0.7, '#fff6a0'); c.globalAlpha = 1;
    if (A.icon.bird) c.drawImage(A.icon.bird, -s / 2, -s / 2, s, s);
    if (A.icon.wing) { c.save(); c.translate(-2, -4); c.scale(0.8, 0.45 + 0.5 * Math.abs(fl)); c.rotate(-0.2 * fl); c.drawImage(A.icon.wing, -s * 0.3, -s * 0.5, s * 0.6, s * 0.6); c.restore(); }
    c.restore(); G.text('TAP!', b.x, b.y - 38, { size: 12, align: 'center', color: '#fff', stroke: O, sw: 3 });
    G.hit(b.x - 34, b.y - 34, 68, 68, function () { PF.tapBird(); });
  }
  function drawAchToast() {
    var q = FX.achQ[0]; if (!q) return; var c = G.ctx, w = Math.min(G.W - 20, 280), x = (G.W - w) / 2, u = q.t, y = 8 + (u < 0.4 ? -60 * (1 - ease(u / 0.4)) : u > 3 ? -60 * ease((u - 3) / 0.4) : 0);
    plate(x, y, w, 44, 14, '#fff4d6'); stitchRR(x + 4, y + 4, w - 8, 36, 10, 'rgba(120,80,30,0.3)', 1.4); icon('trophy', x + 26, y + 22, 34); G.text('Trophy unlocked!', x + 50, y + 14, { size: 11, color: '#c8801c', stroke: null }); G.text(q.a.n, x + 50, y + 30, { size: 14, color: O, stroke: null, maxW: w - 62 });
    G.hit(x, y, w, 44, function () { PF.UI.open('trophies'); });
  }
  function drawBanners() {
    var c = G.ctx, W = G.W, H = G.H;
    FX.banners.forEach(function (b) {
      var a = Math.min(1, b.t / 0.25) * (b.t > b.dur - 0.4 ? (b.dur - b.t) / 0.4 : 1); c.fillStyle = 'rgba(40,24,10,' + 0.74 * a + ')'; c.fillRect(0, 0, W, H);
      var CY = H * 0.5; c.save(); c.translate(W / 2, CY); c.globalAlpha = a * 0.5; for (var k = 0; k < 14; k++) { c.rotate(6.283 / 14); G.poly([0, 0, -26, -Math.max(W, H), 26, -Math.max(W, H)], k % 2 ? 'rgba(255,236,120,0.5)' : 'rgba(255,255,255,0)'); } c.restore();
      c.globalAlpha = a; var full = Math.min(W * 0.55, H * 0.32);
      if (b.k === 'new') {
        var sz = full * spring(b.t * 1.3); cropImg(b.c, W / 2, CY + sz * 0.45, sz, { sx: 1 + Math.sin(b.t * 5) * 0.02, sy: 1 - Math.sin(b.t * 5) * 0.02 });
        var ry = CY - full * 0.58 - 44, rw = Math.min(W - 30, 280); plate(W / 2 - rw / 2, ry, rw, 44, 14, G.lg(0, ry, 0, ry + 44, ['#f4684e', TM])); txt('NEW CROP!', W / 2, ry + 23, 25, '#fff', 'center');
        txt(CR[b.c].n, W / 2, CY + full * 0.62 + 24, 26, '#ffd93a', 'center', { maxW: W - 30 }); G.text('$' + G.fmt(CR[b.c].v) + ' each  -  ' + G.time(CR[b.c].g) + ' to grow', W / 2, CY + full * 0.62 + 50, { size: 15, align: 'center', color: '#b8f0a0', stroke: O, sw: 3 });
      } else if (b.k === 'area') {
        var ad = AR[b.a], ry2 = CY - full * 0.7, rw2 = Math.min(W - 30, 320); plate(W / 2 - rw2 / 2, ry2, rw2, 44, 14, G.lg(0, ry2, 0, ry2 + 44, [G.shade(ad.tab, 0.2), ad.tab])); txt('NEW AREA!', W / 2, ry2 + 23, 25, '#fff', 'center');
        txt(ad.n, W / 2, CY - full * 0.05, 30 * spring(b.t * 1.4), '#ffd93a', 'center', { maxW: W - 24 }); var cs = Math.min(W / 4.4, full * 0.62);
        ad.crops.forEach(function (ci, j) { var yy = CY + full * 0.52 - Math.abs(Math.sin(b.t * 4 + j)) * 8; cropImg(ci, W / 2 + (j - 1) * cs * 1.05, yy, cs * spring(Math.max(0, b.t - 0.15 * j) * 1.4)); });
        G.text('New crops, new animal, new look!', W / 2, CY + full * 0.52 + 30, { size: 14, align: 'center', color: '#b8f0a0', stroke: O, sw: 3, maxW: W - 24 });
      } else if (b.k === 'fest') {
        txt('HARVEST FESTIVAL!', W / 2, CY - 50, 28 * spring(b.t * 1.3), '#ffd93a', 'center', { maxW: W - 20 }); icon('sun', W / 2, CY + 20, 90 * spring(b.t * 1.2)); txt('+' + b.n + ' Sunseeds', W / 2, CY + 90, 26, '#fff', 'center');
      }
      if (b.t > 0.8) G.text('TAP TO CONTINUE', W / 2, H - 40, { size: 13, align: 'center', color: '#fff', stroke: O, sw: 3 }); c.globalAlpha = 1;
    });
  }
  function drawTut() {
    if (intro || FX.banners.length || G.ptr.down || blocking()) return;
    var a = PF.cur();
    if (S.tut === 0) {
      var r0 = plotRect(0), r1 = plotRect(3), u = (T * 0.55) % 1.7, k = G.clamp((u - 0.25) / 1.1, 0, 1), e = k * k * (3 - 2 * k);
      if (u < 1.5) { var x = r0.x + r0.w / 2 + (r1.x - r0.x) * e, y = r0.y + r0.h * 0.55; fingerDraw(x + 8, y + 6, 0.25, u < 0.25); }
      var gl = 0.5 + 0.5 * Math.sin(T * 8); for (var i = 0; i < 4; i++) { var r = plotRect(i); G.fillRR(r.x + 5, r.y + 5, r.w - 10, r.h - 10, 13, null, 'rgba(255,240,140,' + (0.35 + gl * 0.45) + ')', 3); }
    } else if (S.tut === 1) {
      var ids = []; for (var j = 0; j < a.np; j++) if (PF.prog(a.plots[j]) >= 1) ids.push(j); if (!ids.length) return; var r2 = plotRect(ids[0]), r3 = plotRect(ids[Math.min(ids.length - 1, 3)]), u2 = (T * 0.55) % 1.7, k2 = G.clamp((u2 - 0.25) / 1.1, 0, 1), e2 = k2 * k2 * (3 - 2 * k2);
      if (u2 < 1.5) fingerDraw(r2.x + r2.w / 2 + (r3.x - r2.x) * e2 + 8, r2.y + r2.h * 0.5 + 6, 0.25, u2 < 0.25);
    } else if (S.tut === 2 && PF.qDone()) { var q = L.quest; fingerDraw(q.x + q.w - 40 + Math.sin(T * 8) * 3, q.y + q.h - 6 + Math.sin(T * 8) * 4, 0.1, false); }
  }
  function draw() {
    state(); if (!L.field) { L = layout(); PF.L = L; }
    var c = G.ctx; c.save(); if (FX.shake > 0) c.translate(Math.sin(T * 90) * FX.shake * 9, Math.cos(T * 77) * FX.shake * 7);
    drawBg();
    if (!intro) { drawHud(); drawEvent(); drawTabs(); drawQuest(); if (A.done()) { drawField(); drawBarn(); } drawChips(); drawQuick(); drawMenu(); drawBird(); }
    drawFx(); c.restore();
    if (FX.areaFade > 0) { c.fillStyle = 'rgba(255,255,255,' + (FX.areaFade * 0.55) + ')'; c.fillRect(0, 0, G.W, G.H); }
    drawTut(); drawBanners(); drawAchToast();
    if (intro) { G.hits.length = 0; drawIntro(); }
    if (PF.UI) PF.UI.draw(intro);
  }

  /* ---------- promo / listing art ---------- */
  G.promoDraw = function (kind, w, h) {
    var c = G.ctx, land = w > h; c.fillStyle = G.lg(0, 0, 0, h, ['#6aaaf0', '#4f8fd6', '#3c78c0']); c.fillRect(0, 0, w, h);
    c.save(); var sz = Math.min(w, h) / 9; c.setLineDash([5, 5]); for (var y = 0; y < h / sz + 1; y++) for (var x = 0; x < w / sz + 1; x++) { if ((x + y) % 2 === 0) { c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x * sz, y * sz, sz, sz); } c.strokeStyle = 'rgba(255,248,220,0.22)'; c.lineWidth = 2; c.strokeRect(x * sz + 4, y * sz + 4, sz - 8, sz - 8); } c.restore();
    if (kind === 'icon') {
      c.fillStyle = G.lg(0, 0, 0, h, ['#8ed05e', '#4aae3a']); c.fillRect(0, 0, w, h); stitchRR(w * 0.04, h * 0.04, w * 0.92, h * 0.92, w * 0.08, 'rgba(255,255,255,0.7)', 3);
      if (A.patch) c.drawImage(A.patch, w * 0.2, h * 0.3, w * 0.6, w * 0.6); cropImg(0, w * 0.15, h * 0.95, w * 0.28); cropImg(3, w * 0.86, h * 0.95, w * 0.28); logo(w / 2, h * 0.12, w * 0.11); return;
    }
    var fy = land ? h * 0.56 : h * 0.55, fh = land ? h * 0.36 : h * 0.3; G.fillRR(w * 0.06, fy, w * 0.88, fh, 24, G.lg(0, fy, 0, fy + fh, ['#8ed05e', '#6bb44a']), O, 6);
    var n = 4, pw = w * 0.88 / n; for (var r = 0; r < 2; r++) for (var k = 0; k < n; k++) { var px = w * 0.06 + k * pw + pw * 0.06, py = fy + r * fh * 0.5 + fh * 0.03; G.fillRR(px, py, pw * 0.88, fh * 0.44, 14, G.lg(0, py, 0, py + fh * 0.44, ['#94622f', '#6e4522']), O, 4); cropImg([0, 3, 9, 6, 13, 4, 14, 8][r * 4 + k], px + pw * 0.44, py + fh * 0.4, Math.min(pw * 0.85, fh * 0.46)); }
    var ms = land ? h * 0.34 : w * 0.42; if (A.patch) c.drawImage(A.patch, w / 2 - ms / 2, fy - ms * 0.66, ms, ms);
    var as = land ? h * 0.2 : w * 0.2; ['chicken', 'cow', 'sheep', 'pig'].forEach(function (an, i) { if (A.animal[an]) c.drawImage(A.animal[an], w * (land ? 0.03 + i * 0.1 : 0.03 + i * 0.12), fy - as * 0.72 - (land ? 0 : 0), as, as); });
    logo(w / 2, land ? h * 0.15 : h * 0.12, land ? h * 0.14 : w * 0.15); G.text('Plant. Pull. Prestige!', w / 2, h * (land ? 0.965 : 0.94), { size: land ? h * 0.06 : w * 0.06, align: 'center', color: '#fff', stroke: TM, sw: 8 });
  };

  /* ---------- init ---------- */
  G.noMute = true;
  G.init({
    key: 'pocket_farm_idle_v2', bgm: { bpm: 96, root: 5 }, defaults: PF.defaults(), migrate: PF.migrate,
    update: update, draw: draw, onResume: function (away) { state(); PF.UI.offline(away); }
  });
  state(); L = layout(); PF.L = L; PF.amb(); G.bgm = { bpm: 96 + S.cur * 4, root: AR[S.cur].root, drums: S.cur > 0 };
  // first launch: orders/cart need initial timers
  if (!S.orders[0] || S.orders[0].cd === undefined && !S.orders[0].req) PF.orders();
  PF.dbg = {
    S: function () { return S; }, L: function () { return L; }, intro: function () { return intro; }, skipIntro: function () { intro = false; },
    plotCenter: function (k) { var r = plotRect(k); return [r.x + r.w / 2, r.y + r.h / 2]; }, menuRect: PF.menuRect, setIntro: function (v) { intro = v; },
    tabRect: function (i) { var t = L.tabs, gap = 4, w = (t.w - gap * 4) / 5; return { x: t.x + i * (w + gap), y: t.y, w: w, h: t.h }; },
    chipRect: function (j) { var s = L.chips, cw = (s.w - 12) / 3; return { x: s.x + j * (cw + 6), y: s.y, w: cw, h: s.h }; }, quickRect: function () { return L.quick; }, questRect: function () { return L.quest; },
    barnRect: function () { return L.barn; }, hudRect: function () { return L.hud; }, ts: function (v) { G.ts = v; }, banners: function () { return FX.banners.length; }, bird: function () { return FX.bird; }
  };
  window.G.debug = function () { return { S: S, L: L, intro: intro, tapPts: function () { var a = []; for (var i = 0; i < 4; i++) { var r = plotRect(i); a.push([r.x + r.w / 2, r.y + r.h / 2]); } return a; } }; };
})();
