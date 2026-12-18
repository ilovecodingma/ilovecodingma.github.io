/* Peg Party - drop balls through the pegs into the multiplier slots. Upgrade, auto-drop, get rich. */
(function () {
  'use strict';
  var G = {}, area = { x: 0, y: 0, w: 300, h: 400 }, lvl, rng, balls, pegs, total, spent, val, auto, autoT, timeLeft, goal, drops, cd, floor = 0, board = { x: 0, y: 0, w: 0, h: 0 }, slotY = 0, rb = 7, laid = '', flashes = [];
  var MULT = [10, 4, 2, 1, 2, 4, 10];
  function autoCost() { return Math.round(14 * Math.pow(1.6, auto)); }
  function valCost() { return Math.round(10 * Math.pow(1.55, val - 1)); }
  function coins() { return total - spent; }
  G.enter = function (run) {
    lvl = run.level; rng = Kit.rng(run.seed); balls = []; total = 0; spent = 0; val = 1; auto = 0; autoT = 0; drops = 0; cd = 0; laid = ''; flashes = [];
    goal = lvl ? Math.round(Kit.level.scale(lvl, 160, 3000)) : 0; timeLeft = lvl ? 40 : 45;
    Kit.tut.start('first', [{ text: 'Tap to drop a ball!', target: function () { return { x: board.x + board.w / 2, y: board.y + 20 }; }, hand: 'tap', until: function () { return drops > 0; }, wait: .5 }, { text: 'Edge slots pay the most!', auto: 2.4 }]);
  };
  G.hud = function () { return [{ k: 'COINS', v: Kit.num(total) }, lvl ? { k: 'GOAL', v: Kit.num(goal) } : { k: 'BANK', v: Kit.num(coins()) }, { k: 'TIME', v: Kit.clock(timeLeft) }]; };
  function layout(a) {
    var key = Math.round(a.x + a.y + a.w * 7 + a.h * 13); if (key === laid && pegs) return; laid = key;
    board.x = a.x + a.w * .04; board.w = a.w * .92; board.y = a.y + a.h * .02; board.h = a.h * .74; slotY = board.y + board.h - Math.min(60, a.h * .09);
    rb = Math.max(6, Math.min(a.w, a.h) * .022); pegs = []; var rows = 9, gx = board.w / 7, gy = (slotY - board.y - 40) / rows;
    for (var r = 0; r < rows; r++) { var n = r % 2 ? 6 : 7, off = r % 2 ? gx : gx / 2; for (var c = 0; c < n; c++) pegs.push({ x: board.x + off + c * gx - (r % 2 ? gx / 2 : 0) + (r % 2 ? 0 : 0), y: board.y + 40 + r * gy, hit: 0 }); }
    for (var i = 0; i < pegs.length; i++) if (pegs[i].x < board.x + 6 || pegs[i].x > board.x + board.w - 6) pegs[i].x = Kit.clamp(pegs[i].x, board.x + 8, board.x + board.w - 8);
  }
  function drop(x, gold) {
    if (!pegs) return; drops++; var g = gold || drops % 10 === 0;
    balls.push({ x: Kit.clamp(x, board.x + rb * 2, board.x + board.w - rb * 2) + (rng.next() - .5) * 3, y: board.y + 8, vx: (rng.next() - .5) * 30, vy: 0, g: g });
    Kit.audio.sfx('blip', .7, 1 + (drops % 6) * .08); Kit.eco.event('drops', 1);
  }
  G.update = function (dt) {
    if (!pegs) return; timeLeft -= dt; cd -= dt; autoT += dt * auto * .9;
    while (autoT >= 1) { autoT -= 1; drop(board.x + board.w * (.15 + rng.next() * .7)); }
    var sub = 3, h = dt / sub, g = 1100 * (Kit.view.u / 8 || 1);
    for (var s = 0; s < sub; s++) for (var i = balls.length - 1; i >= 0; i--) {
      var b = balls[i], R = b.g ? rb * 1.5 : rb; b.vy += g * h; b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < board.x + R) { b.x = board.x + R; b.vx = Math.abs(b.vx) * .6; } if (b.x > board.x + board.w - R) { b.x = board.x + board.w - R; b.vx = -Math.abs(b.vx) * .6; }
      for (var j = 0; j < pegs.length; j++) {
        var p = pegs[j], dx = b.x - p.x, dy = b.y - p.y, rr = R + rb * .6;
        if (Math.abs(dx) < rr && Math.abs(dy) < rr) { var d = Math.sqrt(dx * dx + dy * dy); if (d < rr && d > .01) {
          var nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * rr; b.y = p.y + ny * rr;
          if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; b.vx += (rng.next() - .5) * 20; if (p.hit <= 0) { p.hit = .25; if (Math.abs(vn) > 120) Kit.audio.sfx('tick', .25, 1 + rng.next() * .5); } }
        } }
      }
      if (b.y > slotY + 6) {
        balls.splice(i, 1); var k = Kit.clamp(Math.floor((b.x - board.x) / (board.w / 7)), 0, 6), pay = MULT[k] * val * (b.g ? 5 : 1); total += pay;
        var sx = board.x + (k + .5) * board.w / 7; flashes.push({ k: k, t: .4 }); Kit.fx.text(sx, slotY - 8, '+' + Kit.num(pay), { color: MULT[k] >= 4 ? '#ffd23a' : '#fff' });
        Kit.fx.burst(sx, slotY, { n: 6 + MULT[k], colors: Kit.theme.c.tiles, speed: 160 }); Kit.audio.combo(Math.min(8, MULT[k]));
        if (MULT[k] >= 4 || b.g) { Kit.fx.shake(MULT[k] >= 10 ? 7 : 3, .2); Kit.fx.coinFly(sx, slotY, { n: 4 }); Kit.audio.sfx('cash'); if (MULT[k] >= 10) { Kit.fx.flash('#fff6c0', .25); Kit.fx.confetti && Kit.fx.confetti(sx, slotY); } }
      }
    }
    for (var q = 0; q < pegs.length; q++) pegs[q].hit -= dt; for (q = flashes.length - 1; q >= 0; q--) { flashes[q].t -= dt; if (flashes[q].t <= 0) flashes.splice(q, 1); }
    if (lvl && total >= goal) end(true); else if (timeLeft <= 0) end(!lvl ? total > 40 : false);
  };
  function end(win) { Kit.finish({ win: win, score: total, stars: Kit.level.stars(win, lvl ? Math.min(1, (timeLeft + 12) / 40) : Math.min(1, total / 900)), coins: Math.min(80, Math.round(total / 12)), lines: [['Coins', Kit.num(total)], ['Balls', drops], ['Value', 'x' + val]] }); }
  G.tap = function (x, y) { if (!pegs || y > slotY || cd > 0) return; cd = .1; drop(x); };
  function ball(g, r) { r = Math.round(r); return Kit.sprite.get('bl' + (g ? 'g' : 'n') + r, r * 2 + 8, r * 2 + 8, function (x) { var t = Kit.theme.c; x.translate(r + 4, r + 4); x.lineWidth = Math.max(2.5, r * .25); x.strokeStyle = t.ink; x.fillStyle = g ? '#ffd23a' : '#ff5b8a'; x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.65)'; x.beginPath(); x.ellipse(-r * .35, -r * .4, r * .3, r * .18, -.6, 0, 6.3); x.fill(); }); }
  G.render = function (ctx, a) {
    area = a; layout(a); var t = Kit.theme.c, U = Kit.ui;
    U.panel(ctx, board.x - 4, board.y, board.w + 8, board.h, { fill: 'rgba(30,20,70,.55)', stroke: t.ink });
    for (var i = 0; i < pegs.length; i++) { var p = pegs[i], lit = p.hit > 0; ctx.fillStyle = lit ? '#fff7a0' : '#e8ecf4'; ctx.strokeStyle = t.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, rb * (lit ? .8 : .6), 0, 6.3); ctx.fill(); ctx.stroke(); }
    var sw = board.w / 7; for (i = 0; i < 7; i++) {
      var f = 0; for (var q = 0; q < flashes.length; q++) if (flashes[q].k === i) f = flashes[q].t / .4;
      ctx.fillStyle = MULT[i] >= 10 ? '#ffb020' : MULT[i] >= 4 ? '#ff7a45' : MULT[i] >= 2 ? '#47c46e' : '#4aa3ff'; if (f) { ctx.globalAlpha = .6 + f * .4; }
      U.rr(ctx, board.x + i * sw + 3, slotY + 4 - f * 5, sw - 6, board.y + board.h - slotY - 8 + f * 5, 8); ctx.fill(); ctx.strokeStyle = t.ink; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
      U.text(ctx, 'x' + MULT[i] * val, board.x + (i + .5) * sw, slotY + (board.y + board.h - slotY) / 2 + 2, { size: 16, color: '#fff', align: 'center', base: 'middle', stroke: t.ink, maxW: sw - 8 });
    }
    for (i = 0; i < balls.length; i++) ball(balls[i].g, balls[i].g ? rb * 1.5 : rb).draw(ctx, balls[i].x, balls[i].y);
    var by = a.y + a.h * .79, bh = Math.min(a.h * .17, 74), bw = (a.w - 36) / 2;
    U.button(ctx, { id: 'auto', x: a.x + 12, y: by, w: bw, h: bh, label: 'Auto Drop', sub: Kit.num(autoCost()) + ' coins  Lv' + auto, color: t.good, disabled: coins() < autoCost(), onClick: function () { buy('auto'); } });
    U.button(ctx, { id: 'val', x: a.x + 24 + bw, y: by, w: bw, h: bh, label: 'Ball Value', sub: Kit.num(valCost()) + ' coins  x' + val, color: t.accent, disabled: coins() < valCost(), onClick: function () { buy('val'); } });
  };
  function buy(w) { var c = w === 'auto' ? autoCost() : valCost(); if (coins() < c) { Kit.audio.sfx('error', 1, .5); return; } spent += c; if (w === 'auto') auto++; else val++; Kit.audio.sfx('buy'); Kit.fx.coinFly(board.x + board.w / 2, slotY, { n: 4 }); Kit.fx.sparkle(board.x + board.w / 2, board.y + 40); Kit.eco.event('buys', 1); }
  G.dbg = function () { return { x: board.x, w: board.w, y: board.y }; };
  window.GameDebug = G;
  Kit.boot({
    id: 'g402_pegparty', title: 'Peg Party', tagline: 'Drop. Bounce. Cash in!', palette: 'toon', premium: true, genre: 'idle', music: { song: 'upbeat' }, menuMusic: 'cozy', levels: 12, hint: 'Tap to drop balls. Buy upgrades!',
    shop: [{ id: 'th_toon', name: 'Classic', price: 0, palette: 'toon', def: true }, { id: 'th_ocean', name: 'Ocean', price: 60, palette: 'ocean' }, { id: 'th_night', name: 'Night', price: 100, palette: 'night' }, { id: 'th_candy', name: 'Candy', price: 150, palette: 'candy' }, { id: 'th_forest', name: 'Forest', price: 200, palette: 'forest' }, { id: 'th_sunset', name: 'Sunset', price: 260, palette: 'sunset' }, { id: 'th_mint', name: 'Mint', price: 320, palette: 'mint' }],
    missions: [{ id: 'm1', text: 'Drop 60 balls', event: 'drops', goal: 60, reward: 30 }, { id: 'm2', text: 'Play 3 rounds', event: 'plays', goal: 3, reward: 25 }, { id: 'm3', text: 'Buy 5 upgrades', event: 'buys', goal: 5, reward: 40 }, { id: 'm4', text: 'Drop 250 balls', event: 'drops', goal: 250, reward: 60 }],
    achievements: [{ id: 'a1', text: 'Drop 1000 balls', event: 'drops', goal: 1000, reward: 50 }, { id: 'a2', text: 'Win 10 rounds', event: 'wins', goal: 10, reward: 100 }, { id: 'a3', text: 'Play 25 rounds', event: 'plays', goal: 25, reward: 150 }],
    game: G
  });
  window.KitTest = {
    run: function () {
      Kit.test.go('play', { level: 1 });
      for (var s = 0; s < 1200 && !Kit.run.over; s++) { Kit.loop.advance(.05); Kit.input.emit('tap', board.x + board.w * (.1 + (s * 0.37 % 1) * .8), board.y + 20); if (s % 5 === 0) { Kit.loop.advance(.02); if (coins() >= autoCost()) Kit.ui.press('auto'); else if (coins() >= valCost()) Kit.ui.press('val'); } }
      return { ok: drops > 10 && total > 50, drops: drops, total: total, over: Kit.run.over };
    },
    setup: function () {
      Kit.test.go('play', { level: 12 });
      for (var s = 0; s < 90; s++) { Kit.loop.advance(.05); Kit.input.emit('tap', board.x + board.w * (.1 + (s * 0.37 % 1) * .8), board.y + 20); if (s === 40) { total += 80; Kit.loop.advance(.02); Kit.ui.press('auto'); } }
      return { ok: true };
    }
  };
})();
