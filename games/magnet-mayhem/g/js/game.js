/* Magnet Mayhem - drag the magnet, suck up scrap, grow until you swallow the junkyard. */
(function () {
  'use strict';
  var G = {}, area = { x: 0, y: 0, w: 300, h: 400 }, lvl, rng, items, score, goal, timeLeft, mx, my, tx, ty, mp, got, combo, comboT, spawnT, ang = 0, init = false;
  var U0 = 1;
  function ir(s) { return (7 + s * 5) * U0; }
  G.enter = function (run) {
    lvl = run.level; rng = Kit.rng(run.seed); items = []; score = 0; got = 0; combo = 0; comboT = 0; mp = 1; spawnT = 0; init = false;
    goal = lvl ? Math.round(Kit.level.scale(lvl, 260, 3200)) : 0; timeLeft = lvl ? 40 : 45;
    Kit.tut.start('first', [{ text: 'Drag to move the magnet!', target: function () { return { x: mx || 150, y: my || 300 }; }, hand: 'drag', until: function () { return got > 0; }, wait: .5 }, { text: 'Eat small junk to grow big!', auto: 2.4 }]);
  };
  G.hud = function () { return [{ k: 'SCORE', v: Kit.num(score) }, lvl ? { k: 'GOAL', v: Kit.num(goal) } : { k: 'SIZE', v: 'x' + mp.toFixed(1) }, { k: 'TIME', v: Kit.clock(timeLeft) }]; };
  function spawn() {
    var r = rng.next(), s = r < .62 ? 1 : r < .82 ? 2 : r < .94 ? 3 : 4; if (mp > 4 && s < 3 && rng.next() < .5) s++;
    var rad = ir(s), x = area.x + rad + rng.next() * (area.w - rad * 2), y = area.y + rad + rng.next() * (area.h - rad * 2);
    if (init && Kit.dist(x, y, mx, my) < 120 * U0) return;
    items.push({ x: x, y: y, vx: 0, vy: 0, s: s, c: rng.int(0, 7), t: 0, r: rng.next() * 6, pulled: false });
  }
  G.update = function (dt) {
    U0 = (Kit.view.u / 8 || 1) * 1.9; var A = area;
    if (!init) { mx = tx = A.x + A.w / 2; my = ty = A.y + A.h * .7; init = true; for (var k = 0; k < 45; k++) spawn(); }
    timeLeft -= dt; ang += dt * 3; comboT -= dt; if (comboT <= 0) combo = 0;
    mx += (tx - mx) * Math.min(1, dt * 12); my += (ty - my) * Math.min(1, dt * 12);
    var R = (70 + mp * 16) * U0, body = (14 + mp * 2.2) * U0;
    spawnT -= dt; if (spawnT <= 0 && items.length < 55) { spawn(); spawnT = .05; }
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i], d = Kit.dist(it.x, it.y, mx, my); it.t += dt; it.pulled = false;
      if (d < R && it.s <= mp + .6) {
        var f = (1 - d / R) * 1400 * U0 * (1 + mp * .05); it.vx += (mx - it.x) / (d + 1) * f * dt; it.vy += (my - it.y) / (d + 1) * f * dt; it.pulled = true; it.r += dt * 9;
      } else if (d < R * .7 && it.s > mp + .6) { it.vx += (rng.next() - .5) * 200 * dt; it.vy += (rng.next() - .5) * 200 * dt; }
      it.vx *= Math.pow(.02, dt); it.vy *= Math.pow(.02, dt); it.x += it.vx * dt; it.y += it.vy * dt;
      if (d < body + ir(it.s) * .4 && it.s <= mp + .6) {
        items.splice(i, 1); got++; combo++; comboT = 1.1; var pts = it.s * 10 + Math.min(combo, 12) * 2; score += pts; mp += .02 * it.s * (it.s >= 3 ? 1.5 : 1);
        Kit.audio.combo(Math.min(combo, 12)); Kit.fx.burst(mx, my, { n: 8 + it.s * 3, colors: Kit.theme.c.tiles, speed: 160 + it.s * 40 }); Kit.fx.ring(mx, my, '#fff', body * 2);
        Kit.fx.text(mx, my - body - 10, '+' + pts, { color: '#fff' }); Kit.eco.event('junk', 1); Kit.vibrate(6);
        if (it.s >= 3) { Kit.fx.shake(6, .2); Kit.fx.flash('#fff', .2); Kit.fx.hitstop(.05); Kit.audio.sfx('thud'); Kit.fx.coinFly(mx, my, { n: 4 }); }
        if (combo % 6 === 0) { Kit.fx.sparkle(mx, my); Kit.audio.sfx('sparkle'); Kit.fx.coinFly(mx, my, { n: 3 }); }
      }
    }
    if (lvl && score >= goal) end(true); else if (timeLeft <= 0) end(!lvl ? score > 100 : false);
  };
  function end(win) { Kit.finish({ win: win, score: score, stars: Kit.level.stars(win, lvl ? Math.min(1, (timeLeft + 14) / 40) : Math.min(1, score / 1500)), coins: Math.min(80, Math.round(score / 15)), lines: [['Junk eaten', got], ['Magnet', 'x' + mp.toFixed(1)]] }); }
  G.down = function (x, y) { tx = x; ty = y; };
  G.drag = function (x, y) { tx = x; ty = y; };
  G.tap = function (x, y) { tx = x; ty = y; };
  function junk(s, c) {
    var r = Math.round(ir(s)), t = Kit.theme.c;
    return Kit.sprite.get('jk' + s + c + r, r * 2 + 8, r * 2 + 8, function (x) {
      x.translate(r + 4, r + 4); x.lineWidth = Math.max(3, r * .16); x.strokeStyle = t.ink; x.fillStyle = t.tiles[c % t.tiles.length];
      if (s === 1) { x.beginPath(); for (var i = 0; i < 6; i++) { var a = i * 1.0472; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = t.ink; x.beginPath(); x.arc(0, 0, r * .35, 0, 6.3); x.fill(); }
      else if (s === 2) { Kit.ui.rr(x, -r, -r * .8, r * 2, r * 1.6, r * .3); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(-r * .7, -r * .5, r * .3, r); }
      else if (s === 3) { x.beginPath(); for (var j = 0; j < 16; j++) { var b = j * .3927, rr = j % 2 ? r * .78 : r; x.lineTo(Math.cos(b) * rr, Math.sin(b) * rr); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = t.ink; x.beginPath(); x.arc(0, 0, r * .28, 0, 6.3); x.fill(); }
      else { Kit.ui.rr(x, -r, -r * .55, r * 2, r * 1.1, r * .2); x.fill(); x.stroke(); x.fillStyle = t.ink; x.beginPath(); x.arc(-r * .5, r * .55, r * .28, 0, 6.3); x.arc(r * .5, r * .55, r * .28, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.fillRect(-r * .7, -r * .3, r * 1.4, r * .35); }
      if (s !== 1) { x.fillStyle = '#fff'; x.beginPath(); x.arc(-r * .22, -r * .05, r * .13, 0, 6.3); x.arc(r * .22, -r * .05, r * .13, 0, 6.3); x.fill(); x.fillStyle = t.ink; x.beginPath(); x.arc(-r * .22, -r * .03, r * .06, 0, 6.3); x.arc(r * .22, -r * .03, r * .06, 0, 6.3); x.fill(); }
    });
  }
  function magnet(r) {
    r = Math.round(r); return Kit.sprite.get('mg' + r, r * 3, r * 3, function (x) {
      var t = Kit.theme.c; x.translate(r * 1.5, r * 1.5); x.lineCap = 'butt'; x.lineWidth = r * .75; x.strokeStyle = t.ink; x.beginPath(); x.arc(0, 0, r * .8, Math.PI, 0); x.lineTo(r * .8, r * .7); x.moveTo(-r * .8, 0); x.lineTo(-r * .8, r * .7); x.stroke();
      x.lineWidth = r * .55; x.strokeStyle = '#e2392f'; x.beginPath(); x.arc(0, 0, r * .8, Math.PI, 0); x.lineTo(r * .8, r * .5); x.moveTo(-r * .8, 0); x.lineTo(-r * .8, r * .5); x.stroke();
      x.fillStyle = '#e8ecf4'; x.strokeStyle = t.ink; x.lineWidth = 4; x.fillRect(-r * 1.08, r * .45, r * .55, r * .5); x.strokeRect(-r * 1.08, r * .45, r * .55, r * .5); x.fillRect(r * .53, r * .45, r * .55, r * .5); x.strokeRect(r * .53, r * .45, r * .55, r * .5);
    });
  }
  G.render = function (ctx, a) {
    area = a; if (!init) return; var t = Kit.theme.c, R = (70 + mp * 16) * U0, body = (14 + mp * 2.2) * U0;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -ang * 10; ctx.beginPath(); ctx.arc(mx, my, R, 0, 6.3); ctx.stroke(); ctx.restore();
    for (var i = 0; i < items.length; i++) {
      var it = items[i], k = it.t < .25 ? Kit.ease.backOut(it.t / .25) : 1, big = it.s > mp + .6, wob = it.pulled ? Math.sin(it.t * 30) * .08 : 0;
      ctx.save(); if (big) ctx.globalAlpha = .75; junk(it.s, it.c).draw(ctx, it.x, it.y, { sx: k * (1 + wob), sy: k * (1 - wob), rot: it.pulled ? it.r : 0 }); ctx.restore();
    }
    magnet(body).draw(ctx, mx, my, { rot: Math.sin(ang * .5) * .1 });
    if (combo > 2) Kit.ui.text(ctx, 'x' + combo, mx, my + body * 1.6, { size: 22, color: '#ffd23a', align: 'center', stroke: t.ink, maxW: 90 });
  };
  G.dbg = function () { var n = nearest(); return { n: n && { x: n.x, y: n.y }, mx: mx, my: my }; };
  window.GameDebug = G;
  Kit.boot({
    id: 'g401_magnetmayhem', title: 'Magnet Mayhem', tagline: 'Suck up the whole junkyard!', palette: 'toon', premium: true, music: { song: 'upbeat' }, menuMusic: 'cozy', levels: 12, hint: 'Drag to pull in junk',
    shop: [{ id: 'th_toon', name: 'Classic', price: 0, palette: 'toon', def: true }, { id: 'th_ocean', name: 'Ocean', price: 60, palette: 'ocean' }, { id: 'th_night', name: 'Night', price: 100, palette: 'night' }, { id: 'th_candy', name: 'Candy', price: 150, palette: 'candy' }, { id: 'th_forest', name: 'Forest', price: 200, palette: 'forest' }, { id: 'th_sunset', name: 'Sunset', price: 260, palette: 'sunset' }, { id: 'th_mint', name: 'Mint', price: 320, palette: 'mint' }],
    missions: [{ id: 'm1', text: 'Eat 40 junk', event: 'junk', goal: 40, reward: 30 }, { id: 'm2', text: 'Play 3 rounds', event: 'plays', goal: 3, reward: 25 }, { id: 'm3', text: 'Win 2 rounds', event: 'wins', goal: 2, reward: 40 }, { id: 'm4', text: 'Eat 150 junk', event: 'junk', goal: 150, reward: 60 }],
    achievements: [{ id: 'a1', text: 'Eat 500 junk', event: 'junk', goal: 500, reward: 50 }, { id: 'a2', text: 'Win 10 rounds', event: 'wins', goal: 10, reward: 100 }, { id: 'a3', text: 'Play 25 rounds', event: 'plays', goal: 25, reward: 150 }],
    game: G
  });
  function nearest() { var b = null, bd = 1e9; for (var i = 0; i < items.length; i++) { var it = items[i]; if (it.s > mp + .6) continue; var d = Kit.dist(it.x, it.y, mx, my) - it.s * 3; if (d < bd) { bd = d; b = it; } } return b; }
  window.KitTest = {
    run: function () {
      Kit.test.go('play', { level: 1 }); Kit.loop.advance(.1);
      for (var s = 0; s < 1200 && !Kit.run.over; s++) { var n = nearest(); if (n) Kit.input.emit('drag', n.x, n.y, 0, 0, n.x, n.y); Kit.loop.advance(.05); }
      return { ok: got > 5, got: got, score: score, over: Kit.run.over };
    },
    setup: function () {
      Kit.test.go('play', { level: 12 }); Kit.loop.advance(.1);
      for (var s = 0; s < 70; s++) { var n = nearest(); if (n) Kit.input.emit('drag', n.x, n.y, 0, 0, n.x, n.y); Kit.loop.advance(.05); }
      return { ok: true };
    }
  };
})();
