/* Popcorn Panic - tap to pop, buy auto-poppers, fill the bin. */
(function () {
  'use strict';
  var G = {}, area = { x: 0, y: 0, w: 300, h: 400 }, lvl, rng, total, spent, pw, auto, autoT, pieces, pile, timeLeft, goal, gold, goldT, taps, sq, bin = { x: 0, y: 0, w: 0, h: 0 }, kx = 150, ky = 100, kr = 50;
  function autoCost() { return Math.round(12 * Math.pow(1.55, auto)); }
  function bigCost() { return Math.round(8 * Math.pow(1.5, pw - 1)); }
  function coins() { return total - spent; }
  G.enter = function (run) {
    lvl = run.level; rng = Kit.rng(run.seed); total = 0; spent = 0; pw = 1; auto = 0; autoT = 0; pieces = []; pile = []; gold = null; goldT = 6; taps = 0; sq = 0;
    goal = lvl ? Math.round(Kit.level.scale(lvl, 120, 1400)) : 0; timeLeft = lvl ? 40 : 45;
    Kit.tut.start('first', [{ text: 'Tap to pop the corn!', target: function () { return { x: kx, y: ky }; }, hand: 'tap', until: function () { return taps > 0; }, wait: .5 }, { text: 'Buy Auto Pop for hands-free corn!', auto: 2.6 }]);
  };
  G.hud = function () { return [{ k: 'POPCORN', v: Kit.num(total) }, lvl ? { k: 'GOAL', v: Kit.num(goal) } : { k: 'BANK', v: Kit.num(coins()) }, { k: 'TIME', v: Kit.clock(timeLeft) }]; };
  function popAt(n, x, y, big) {
    var vis = Math.min(n, big ? 28 : 9);
    for (var i = 0; i < vis && pieces.length < 260; i++) pieces.push({ x: x + (rng.next() - .5) * 30, y: y, vx: (rng.next() - .5) * 320 * (big ? 1.4 : 1), vy: -(280 + rng.next() * 380), r: 0, vr: (rng.next() - .5) * 14, c: rng.int(0, 3), w: big ? 2 : 1 });
    total += n;
  }
  function addPile(c) {
    if (pile.length > 300) return;
    var f = Math.min(1, (pile.length + 8) / 300), bh = bin.h - 24;
    pile.push({ x: bin.x + 16 + rng.next() * (bin.w - 32), y: bin.y + bin.h - 14 - rng.next() * bh * f, c: c, r: 5 + rng.next() * 3 });
  }
  G.update = function (dt) {
    timeLeft -= dt; sq = Math.max(0, sq - dt * 5); goldT -= dt;
    autoT += dt * auto * 1.0;
    while (autoT >= 1) { autoT -= 1; popAt(pw, kx, ky - kr * .4, false); Kit.audio.sfx('blip', .5, 1.4); }
    if (!gold && goldT <= 0) { gold = { x: area.x + area.w * (.2 + rng.next() * .6), y: area.y + area.h * (.12 + rng.next() * .2), age: 0 }; goldT = 7 + rng.next() * 3; Kit.audio.sfx('chime'); }
    if (gold) { gold.age += dt; if (gold.age > 3.2) gold = null; }
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i]; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.x < area.x + 8 || p.x > area.x + area.w - 8) p.vx *= -1;
      if (p.vy > 0 && p.y > bin.y + 8) { addPile(p.c); pieces.splice(i, 1); }
    }
    if (lvl && total >= goal) end(true); else if (timeLeft <= 0) end(!lvl ? total > 40 : false);
  };
  function end(win) {
    Kit.finish({ win: win, score: total, stars: Kit.level.stars(win, lvl ? Math.min(1, (timeLeft + 12) / 40) : Math.min(1, total / 900)), coins: Math.min(80, Math.round(total / 12)), lines: [['Popcorn', Kit.num(total)], ['Auto', auto], ['Big pop', 'x' + pw]] });
  }
  G.tap = function (x, y) {
    if (gold && Kit.dist(x, y, gold.x, gold.y) < 46) {
      popAt(30 * pw, gold.x, gold.y, true); Kit.fx.confetti && Kit.fx.confetti(gold.x, gold.y); Kit.fx.shake(7, .3); Kit.fx.flash('#fff6c0', .3); Kit.fx.hitstop(.06); Kit.fx.text(gold.x, gold.y - 30, '+' + 30 * pw, { color: '#ffd23a' }); Kit.audio.sfx('powerup'); Kit.fx.coinFly(gold.x, gold.y, { n: 6 }); Kit.eco.event('gold', 1); gold = null; return;
    }
    if (y < bin.y - 4) {
      taps++; sq = 1; var n = pw; popAt(n, kx, ky - kr * .4, false); Kit.audio.combo(taps % 8); Kit.audio.sfx('blip', .8, 1 + (taps % 5) * .1);
      Kit.fx.burst(kx, ky - kr * .5, { n: 8, colors: ['#fff6d8', '#ffe27a', '#ffffff'], speed: 200 }); Kit.fx.text(kx + (rng.next() - .5) * 60, ky - kr * 1.2, '+' + n, { color: '#fff' });
      Kit.eco.event('pops', n); if (taps % 10 === 0) Kit.fx.coinFly(kx, ky, { n: 3 }); if (taps % 25 === 0) { Kit.fx.shake(5, .2); Kit.audio.sfx('sparkle'); }
    }
  };
  function corn(c, r) {
    r = Math.round(r); return Kit.sprite.get('pcn' + c + r, r * 2 + 6, r * 2 + 6, function (x) {
      var t = Kit.theme.c; x.translate(r + 3, r + 3); x.lineWidth = Math.max(2, r * .22); x.strokeStyle = t.ink; x.fillStyle = '#fff7de';
      var o = [[-.45, .15, .6], [.45, .15, .6], [0, -.4, .65], [0, .35, .5]];
      for (var i = 0; i < o.length; i++) { x.beginPath(); x.arc(o[i][0] * r, o[i][1] * r, o[i][2] * r, 0, 6.3); x.fill(); x.stroke(); }
      x.fillStyle = ['#ffd23a', '#ffb43a', '#ffe27a', '#f6a'][c % 4]; x.beginPath(); x.arc(0, r * .1, r * .26, 0, 6.3); x.fill();
    });
  }
  function kettle(r) {
    r = Math.round(r); return Kit.sprite.get('ket' + r, r * 3, r * 3, function (x) {
      var t = Kit.theme.c; x.translate(r * 1.5, r * 1.6); x.lineWidth = 5; x.strokeStyle = t.ink;
      x.fillStyle = '#d9493a'; x.beginPath(); x.moveTo(-r * 1.05, r * .1); x.lineTo(-r * .8, r * 1.1); x.quadraticCurveTo(0, r * 1.35, r * .8, r * 1.1); x.lineTo(r * 1.05, r * .1); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#fff'; for (var i = -2; i <= 2; i += 2) { x.beginPath(); x.moveTo(i * r * .22 - r * .13, r * .15); x.lineTo(i * r * .22 + r * .13, r * .15); x.lineTo(i * r * .2 + r * .1, r * 1.2); x.lineTo(i * r * .2 - r * .1, r * 1.2); x.fill(); }
      x.fillStyle = '#f0c040'; x.beginPath(); x.ellipse(0, r * .1, r * 1.1, r * .3, 0, 0, 6.3); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(-r * .35, r * .55, r * .13, 0, 6.3); x.arc(r * .35, r * .55, r * .13, 0, 6.3); x.fill(); x.fillStyle = t.ink; x.beginPath(); x.arc(-r * .35, r * .57, r * .06, 0, 6.3); x.arc(r * .35, r * .57, r * .06, 0, 6.3); x.fill();
      x.lineWidth = 4; x.beginPath(); x.arc(0, r * .66, r * .2, .2, 2.9); x.stroke();
    });
  }
  G.render = function (ctx, a) {
    area = a; var t = Kit.theme.c, U = Kit.ui;
    bin.x = a.x + a.w * .06; bin.w = a.w * .88; bin.y = a.y + a.h * .52; bin.h = a.h * .24;
    kr = Math.min(a.w * .17, a.h * .13); kx = a.x + a.w / 2; ky = a.y + a.h * .33;
    U.panel(ctx, bin.x, bin.y, bin.w, bin.h, { fill: 'rgba(255,246,214,.6)', stroke: t.ink });
    for (var i = 0; i < pile.length; i++) { var q = pile[i]; corn(q.c, q.r).draw(ctx, q.x, q.y); }
    var s = sq * .12; kettle(kr).draw(ctx, kx, ky, { sx: 1 + s, sy: 1 - s });
    for (i = 0; i < pieces.length; i++) { var p = pieces[i]; corn(p.c, p.w > 1 ? 11 : 8).draw(ctx, p.x, p.y, { rot: p.r }); }
    if (gold) { var k = 1 + Math.sin(gold.age * 10) * .1; ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(gold.x, gold.y, 40 * k, 0, 6.3); ctx.fill(); ctx.restore(); corn(2, 22).draw(ctx, gold.x, gold.y, { sx: k, sy: k }); U.text(ctx, 'GOLD!', gold.x, gold.y - 46, { size: 16, color: '#ffd23a', align: 'center', stroke: t.ink, maxW: 80 }); }
    var by = a.y + a.h * .79, bh = Math.min(a.h * .17, 74), bw = (a.w - 36) / 2;
    U.button(ctx, { id: 'auto', x: a.x + 12, y: by, w: bw, h: bh, label: 'Auto Pop', sub: Kit.num(autoCost()) + ' corn  Lv' + auto, color: t.good, disabled: coins() < autoCost(), onClick: function () { buy('auto'); } });
    U.button(ctx, { id: 'big', x: a.x + 24 + bw, y: by, w: bw, h: bh, label: 'Big Pop', sub: Kit.num(bigCost()) + ' corn  x' + pw, color: t.accent, disabled: coins() < bigCost(), onClick: function () { buy('big'); } });
  };
  function buy(w) {
    var c = w === 'auto' ? autoCost() : bigCost(); if (coins() < c) { Kit.audio.sfx('error', 1, .5); return; }
    spent += c; if (w === 'auto') auto++; else pw++; Kit.audio.sfx('buy'); Kit.fx.coinFly(kx, ky, { n: 4 }); Kit.fx.ring(kx, ky, '#fff', kr * 2); Kit.fx.sparkle(kx, ky); Kit.eco.event('buys', 1);
  }
  G.dbg = function () { return { kx: kx, ky: ky, gold: gold }; };
  window.GameDebug = G;
  Kit.boot({
    id: 'g400_popcornpanic', title: 'Popcorn Panic', tagline: 'Pop it till it overflows!', palette: 'toon', premium: true, genre: 'idle', music: { song: 'upbeat' }, menuMusic: 'cozy', levels: 12, hint: 'Tap to pop. Buy upgrades!',
    shop: [{ id: 'th_toon', name: 'Classic', price: 0, palette: 'toon', def: true }, { id: 'th_ocean', name: 'Ocean', price: 60, palette: 'ocean' }, { id: 'th_night', name: 'Night', price: 100, palette: 'night' }, { id: 'th_candy', name: 'Candy', price: 150, palette: 'candy' }, { id: 'th_forest', name: 'Forest', price: 200, palette: 'forest' }, { id: 'th_sunset', name: 'Sunset', price: 260, palette: 'sunset' }, { id: 'th_mint', name: 'Mint', price: 320, palette: 'mint' }],
    missions: [{ id: 'm1', text: 'Pop 300 corn', event: 'pops', goal: 300, reward: 30 }, { id: 'm2', text: 'Play 3 rounds', event: 'plays', goal: 3, reward: 25 }, { id: 'm3', text: 'Buy 5 upgrades', event: 'buys', goal: 5, reward: 40 }, { id: 'm4', text: 'Catch 3 golds', event: 'gold', goal: 3, reward: 60 }],
    achievements: [{ id: 'a1', text: 'Pop 2000 corn', event: 'pops', goal: 2000, reward: 50 }, { id: 'a2', text: 'Win 10 rounds', event: 'wins', goal: 10, reward: 100 }, { id: 'a3', text: 'Play 25 rounds', event: 'plays', goal: 25, reward: 150 }],
    game: G
  });
  window.KitTest = {
    run: function () {
      Kit.test.go('play', { level: 1 });
      for (var s = 0; s < 1200 && !Kit.run.over; s++) { Kit.loop.advance(.05); Kit.input.emit('tap', kx, ky); if (s % 4 === 0) { Kit.loop.advance(.02); if (coins() >= autoCost()) Kit.ui.press('auto'); else if (coins() >= bigCost()) Kit.ui.press('big'); } if (gold) Kit.input.emit('tap', gold.x, gold.y); }
      return { ok: total > 100 && taps > 5, total: total, taps: taps, auto: auto, over: Kit.run.over };
    },
    setup: function () {
      Kit.test.go('play', { level: 12 });
      for (var s = 0; s < 80; s++) { Kit.loop.advance(.05); Kit.input.emit('tap', kx, ky); if (s === 30) { total += 60; Kit.loop.advance(.02); Kit.ui.press('auto'); } }
      Kit.loop.advance(.3); return { ok: true };
    }
  };
})();
