/* Kit.scenes: scene manager + built-in boot / play wrapper / result scenes, Kit.finish(), Kit.boot(cfg).
   The game provides ONE object (cfg.game): { enter(args), update(dt), render(ctx, area), tap(x,y), down, move, up, drag, swipe(dir), dir(dir), hold, key(code), hud() -> [{k:'SCORE',v:12}], pause?() }
   When the round ends call Kit.finish({win:true, score:123, stars:0-3, coins:10, lines:[['Moves',12]]}). */
(function () {
  'use strict';
  Kit.layers = { under: [], over: [] };   /* overlay draw hooks fn(ctx,w,h,dt): under = before modals, over = after modals */
  var S = Kit.scenes = { list: {}, cur: null, name: '', trans: null, args: null }, U = Kit.ui, uiDown = false;
  S.register = function (n, o) { S.list[n] = o; };
  S.go = function (n, args, instant) {
    if (!S.list[n]) return; if (S.trans && !instant) return;
    if (instant) { S.trans = null; sw(n, args); return; }
    S.trans = { to: n, args: args, t: 0, sw: false }; Kit.audio && Kit.audio.sfx('whoosh', 1.2, .35);
  };
  function sw(n, args) {
    if (S.cur && S.cur.leave) S.cur.leave(); U.modals.length = 0; U.down = null; uiDown = false; U.cur = []; U.prev = []; S.name = n; S.cur = S.list[n]; S.args = args;
    if (n !== 'play') Kit.platform.gameplayStop(); if (S.cur.enter) S.cur.enter(args || {});
  }
  function playing() { return S.name === 'play'; }
  function locked() { return !!S.trans; }
  S.update = function (dt) {
    if (Kit.fx.hitT > 0) { Kit.fx.hitT -= dt; Kit.tweenUpdate(dt * .1); return; }   /* hitstop: freeze game, keep UI tweens crawling */
    Kit.fx.update(dt);
    if (S.trans) { var t = S.trans; t.t += dt / .22; if (t.t >= 1 && !t.sw) { t.sw = true; sw(t.to, t.args); } if (t.t >= 2) S.trans = null; }
    if (S.cur && S.cur.update) S.cur.update(dt);
  };
  S.render = function (ctx, a) {
    var w = Kit.view.w, h = Kit.view.h; U.begin(); U.overflow = 0; Kit.theme.bg(ctx, w, h, Kit.time);
    Kit.fx.begin(ctx); U.blocked = U.modals.length > 0 || locked(); if (S.cur && S.cur.render) S.cur.render(ctx, w, h); U.blocked = false;
    Kit.fx.draw(ctx); Kit.fx.end(ctx); Kit.fx.drawFlash(ctx, w, h); Kit.layers.under.forEach(function (f) { f(ctx, w, h, 1 / 60); }); U.drawModals(ctx, w, h, 1 / 60); Kit.layers.over.forEach(function (f) { f(ctx, w, h, 1 / 60); });
    if (S.trans) { var k = S.trans.t < 1 ? S.trans.t : 2 - S.trans.t; ctx.fillStyle = Kit.color.alpha(Kit.theme.c.bg2, Kit.clamp(k, 0, 1)); ctx.fillRect(0, 0, w, h); }
    Kit.overflowNow = U.overflow;
  };
  /* ---- input routing ---- */
  var I = Kit.input;
  function fwd(n) { return function (a, b, c, d, e, f) { if (locked() || U.modals.length || (uiDown && n !== 'dir')) return; var sc = S.cur; if (sc && sc[n]) sc[n](a, b, c, d, e, f); }; }
  I.on('down', function (x, y) { uiDown = false; if (locked()) return; if (U.pointerDown(x, y)) uiDown = true; else if (!U.modals.length && S.cur && S.cur.down) S.cur.down(x, y); });
  I.on('end', function () { uiDown = false; });
  I.on('up', function (x, y) { var u = uiDown; U.pointerUp(); if (!u && !locked() && !U.modals.length && S.cur && S.cur.up) S.cur.up(x, y); });
  I.on('tap', function (x, y) { if (locked()) return; if (U.tap(x, y)) return; if (U.modals.length) { var m = U.modals[U.modals.length - 1], r = m.rect; if (m.closable && r && (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h)) U.closeModal(m); return; } if (S.cur && S.cur.tap) S.cur.tap(x, y); });
  ['move', 'drag', 'swipe', 'hold', 'dir', 'hover'].forEach(function (n) { I.on(n, fwd(n)); });
  I.on('key', function (code, rep) {
    if (locked()) return;
    if (code === 'Escape' || code === 'KeyP') { if (rep) return; if (U.modals.length) { U.closeModal(); return; } if (playing()) S.pause(); else if (S.name !== 'menu' && S.name !== 'boot') S.go('menu'); return; }
    if (!U.modals.length && S.cur && S.cur.key) S.cur.key(code, rep);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing() && !U.modals.length && !locked()) S.pause(); });
  /* ---- helpers ---- */
  Kit.vibrate = function (ms) { if (Kit.save.d.settings && Kit.save.d.settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms || 15); } catch (e) { } };
  S.header = function (ctx, title, w, back) {
    var sf = Kit.view.safe, t = Kit.theme.c; U.button(ctx, { id: 'back', x: sf.l + 12, y: sf.t + 10, w: 48, h: 48, icon: 'left', color: t.accent2, onClick: back || function () { S.go('menu'); } });
    U.text(ctx, title, w / 2, sf.t + 36, { size: Math.min(34, w / 12), color: t.text, maxW: w - 250, shadow: false });
    U.coinBadge(ctx, w - sf.r - 12 - 112, sf.t + 15, 112, 38);
  };
  /* ---- vertical scroll helper: var sc = S.scroller(); sc.begin(ctx,rect,contentH) ... draw items at y - ... sc.off ... sc.end(ctx); route drag via sc.drag(dy) ---- */
  S.scroller = function () {
    var s = { off: 0, max: 0, vel: 0, rect: null };
    s.begin = function (ctx, r, ch) { s.rect = r; s.max = Math.max(0, ch - r.h); s.off = Kit.clamp(s.off, 0, s.max); ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); U.clip = r; return r.y - s.off; };
    s.end = function (ctx) { ctx.restore(); U.clip = null; var r = s.rect; if (s.max > 0) { var bh = Math.max(30, r.h * r.h / (r.h + s.max)), by = r.y + (r.h - bh) * (s.off / s.max); ctx.fillStyle = 'rgba(0,0,0,.25)'; U.rr(ctx, r.x + r.w - 5, by, 4, bh, 2); ctx.fill(); } };
    s.drag = function (x, y, dx, dy) { if (s.rect && x >= s.rect.x && x <= s.rect.x + s.rect.w && y >= s.rect.y && y <= s.rect.y + s.rect.h) s.off = Kit.clamp(s.off - dy, 0, s.max); };
    return s;
  };
  S.pause = function () {
    var t = Kit.theme.c, st = Kit.save.d.settings;
    U.modal({ title: 'Paused', buttons: [{ label: 'Resume', icon: 'play', color: t.good }, { label: 'Restart', icon: 'restart', color: t.accent2, onClick: function () { S.go('play', Kit.run.args); } }, { label: 'Home', icon: 'home', color: '#8b8fa8', onClick: function () { S.go('menu'); } }] });
  };
  /* ---- boot scene ---- */
  S.register('boot', {
    enter: function () { this.t = 0; },
    update: function (dt) { this.t += dt; if (this.t > .5 && Kit.platform.ready) { Kit.platform.loadingStop(); S.go('menu', null, true); } },
    render: function (ctx, w, h) { var t = Kit.theme.c; U.text(ctx, Kit.cfg.title, w / 2, h * .42, { size: Math.min(48, w / 8), color: '#fff', stroke: t.ink, maxW: w - 40 }); U.bar(ctx, w / 2 - 80, h * .55, 160, 12, Math.min(1, this.t / .5), t.accent); }
  });
  /* ---- play wrapper ---- */
  /* cfg.area = {top:56,bottom:0,pad:8} or fn(portrait)->same; bottom reserves space for the game's own bottom bar */
  function playArea() { var a = Kit.cfg.area; if (typeof a === 'function') a = a(Kit.view.portrait); a = a || {}; return { top: a.top == null ? 56 : a.top, bottom: a.bottom || 0, pad: a.pad == null ? 8 : a.pad }; }
  var ph = { hint: 0 };
  S.register('play', {
    enter: function (args) {
      Kit.run = { level: args.level || 0, seed: args.seed != null ? args.seed : (args.level ? Kit.level.seed(args.level) : (Kit.rand.next() * 4294967296) >>> 0), args: args, time: 0, over: false, endless: !args.level };
      ph.hint = 0; ph.moved = false; Kit.fx.shakeT = 0; Kit.platform.gameplayStart(); var g = Kit.cfg.game; g.enter(Kit.run);
      if (Kit.cfg.music) Kit.audio.music(true, Kit.cfg.music);
    },
    leave: function () { Kit.audio.music(false); },
    update: function (dt) {
      if (U.modals.length || Kit.run.over) return; Kit.run.time += dt; ph.hint += dt; Kit.cfg.game.update(dt);
    },
    render: function (ctx, w, h) {
      var g = Kit.cfg.game, sf = Kit.view.safe, area = Kit.view.area(playArea()), t = Kit.theme.c; g.render(ctx, area);
      var hud = g.hud ? g.hud() : [], x = sf.l + 12, pw = Math.min(110, (w - sf.l - sf.r - 90) / Math.max(1, hud.length) - 6);
      if (Kit.run.level) hud = [{ k: 'LEVEL', v: Kit.run.level }].concat(hud);
      pw = Math.min(112, (w - sf.l - sf.r - 100) / Math.max(1, hud.length) - 6);
      for (var i = 0; i < hud.length; i++) { U.pill(ctx, x, sf.t + 8, pw, 44, hud[i].k, hud[i].v, hud[i].icon); x += pw + 6; }
      U.button(ctx, { id: 'pause', x: w - sf.r - 56, y: sf.t + 8, w: 44, h: 44, icon: 'pause', color: t.accent2, onClick: function () { S.pause(); } });
      if (Kit.cfg.hint && ph.hint < 4 && !ph.moved && !U.modals.length && !(Kit.tut && Kit.tut.st)) { var a = Math.min(1, ph.hint * 2, 4 - ph.hint); ctx.globalAlpha = a; var hy = Kit.view.portrait ? h - sf.b - 52 : h - sf.b - 30; U.text(ctx, Kit.cfg.hint, w / 2, hy, { size: 20, color: '#fff', stroke: 'rgba(0,0,0,.45)', maxW: w - 40 }); ctx.globalAlpha = 1; }
    },
    down: function (x, y) { ph.moved = true; var g = Kit.cfg.game; if (g.down) g.down(x, y); },
    tap: function (x, y) { ph.moved = true; var g = Kit.cfg.game; if (g.tap && !Kit.run.over) g.tap(x, y); },
    up: function (x, y) { var g = Kit.cfg.game; if (g.up) g.up(x, y); },
    move: function (x, y) { var g = Kit.cfg.game; if (g.move) g.move(x, y); },
    drag: function (x, y, dx, dy, sx, sy) { var g = Kit.cfg.game; if (g.drag) g.drag(x, y, dx, dy, sx, sy); },
    swipe: function (d, dx, dy) { ph.moved = true; var g = Kit.cfg.game; if (g.swipe) g.swipe(d, dx, dy); },
    hold: function (x, y) { var g = Kit.cfg.game; if (g.hold) g.hold(x, y); },
    dir: function (d) { ph.moved = true; var g = Kit.cfg.game; if (g.dir) g.dir(d); },
    key: function (c, r) { ph.moved = true; var g = Kit.cfg.game; if (g.key) g.key(c, r); }
  });
  /* ---- finish ---- */
  Kit.finish = function (res) {
    if (!Kit.run || Kit.run.over) return; Kit.run.over = true; res = res || {}; var d = Kit.save.d, lv = Kit.run.level, was = lv ? (d.lv[lv] || 0) : 0;
    res.win = res.win !== false; res.score = res.score || 0; res.coins = Math.max(0, Math.round(res.coins == null ? (res.win ? 10 : 3) : res.coins)); res.stars = res.stars == null ? (res.win ? 3 : 0) : res.stars; res.level = lv; res.time = Kit.run.time;
    res.newBest = res.score > d.best; if (res.newBest) d.best = res.score; d.stats.plays++; if (res.win) d.stats.wins++;
    if (lv && res.win) { d.lv[lv] = Math.max(was, res.stars); d.unlocked = Math.max(d.unlocked, lv + 1); }
    res.baseCoins = res.coins; Kit.eco.event('plays', 1); if (res.win) Kit.eco.event('wins', 1); Kit.save.touch(); Kit.platform.gameplayStop();
    Kit.after(res.delay == null ? .5 : res.delay, function () { if (S.name === 'play') S.go('result', res); });
  };
  /* ---- result scene ---- */
  var R = null;
  S.register('result', {
    enter: function (res) {
      R = { r: res, t: 0, pops: [0, 0, 0], shown: 0, score: 0, coins: 0, doubled: false, ad: false };
      Kit.eco.add(res.coins); Kit.audio.sfx(res.win ? 'win' : 'lose'); if (res.win) { Kit.platform.happy(); Kit.fx.confetti(Kit.view.w / 2, Kit.view.h * .3); } Kit.vibrate(30);
    },
    update: function (dt) {
      R.t += dt; var r = R.r; R.score += (r.score - R.score) * Math.min(1, dt * 6); if (Math.abs(r.score - R.score) < 1) R.score = r.score;
      R.coins += (r.coins - R.coins) * Math.min(1, dt * 6); if (Math.abs(r.coins - R.coins) < 1) R.coins = r.coins;
      for (var i = 0; i < 3; i++) if (i < r.stars && R.t > .35 + i * .3 && R.pops[i] === 0) { R.pops[i] = .01; Kit.tween(R.pops, (function (k) { var o = {}; o[k] = 1; return o; })(i), .45, { ease: 'backOut' }); Kit.audio.sfx('pop', 1 + i * .25); Kit.fx.burst(Kit.view.w / 2 + (i - 1) * 56, R.sy || Kit.view.h * .3, { n: 12, color: '#ffd95a', shape: 'star', size: 7 }); }
    },
    render: function (ctx, w, h) {
      var t = Kit.theme.c, r = R.r, sf = Kit.view.safe, land = h < 500, lv = Kit.cfg.levels, k = Kit.ease.backOut(Math.min(1, R.t * 3));
      var pw = land ? Math.min(w - 40, 640) : Math.min(w - 28, 400), ph2 = land ? Math.min(h - 24 - sf.t - sf.b, 300) : Math.min(h - 40 - sf.t - sf.b, 540), px = (w - pw) / 2, py = sf.t + (h - sf.t - sf.b - ph2) / 2;
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2); U.panel(ctx, px, py, pw, ph2, { r: 28 });
      var cx = land ? px + pw * .27 : w / 2, ix = land ? pw * .5 - 30 : pw - 40;
      U.text(ctx, r.title || (r.win ? (r.level ? 'Level Clear!' : 'Great Run!') : 'Game Over'), cx, py + (land ? 40 : 52), { size: land ? 30 : 36, color: r.win ? t.good : t.bad, maxW: ix });
      R.sy = py + (land ? 96 : 120); if (r.level || r.stars) U.stars(ctx, cx, R.sy, land ? 46 : 58, r.stars, 3, R.pops);
      var y = py + (land ? 150 : 192); U.text(ctx, 'SCORE', cx, y, { size: 14, color: t.sub, weight: 800 }); U.text(ctx, Kit.fmt(R.score), cx, y + 28, { size: land ? 40 : 50, color: t.text, maxW: ix });
      y += land ? 62 : 74; if (r.newBest && R.t > .6) { ctx.save(); ctx.translate(cx, y); ctx.rotate(Math.sin(Kit.time * 6) * .05); U.text(ctx, 'NEW BEST!', 0, 0, { size: 22, color: t.accent }); ctx.restore(); y += 28; } else if (!land) { U.text(ctx, 'Best ' + Kit.fmt(Kit.save.d.best), cx, y, { size: 17, color: t.sub, weight: 700 }); y += 28; }
      if (r.lines && !land) for (var i = 0; i < r.lines.length && i < 1; i++) { U.text(ctx, r.lines[i][0] + ': ' + r.lines[i][1], cx, y, { size: 17, color: t.sub, weight: 700, maxW: ix }); y += 24; }
      U.icon(ctx, 'coin', cx - 36, y + 10, 30, t.gold); U.text(ctx, '+' + Kit.fmt(R.coins), cx - 14, y + 10, { size: 28, color: t.text, align: 'left', maxW: ix / 2 });
      var bx = land ? px + pw * .54 : px + 24, bw = land ? pw * .42 : pw - 48, by = land ? py + 30 : py + ph2 - 24 - 3 * 58 - 6, bh = 52, gap = 8, next = r.win && r.level && r.level < lv, main = next ? 'Next' : (r.win && !r.level ? 'Play Again' : 'Retry');
      var nb = (r.coins > 0 && !R.ad ? 1 : 0) + 2; if (!land) by = py + ph2 - 20 - nb * (bh + gap) + gap; var yy = by;
      if (r.coins > 0 && !R.ad) { U.button(ctx, { id: 'double', x: bx, y: yy, w: bw, h: bh, label: 'Coins x2', icon: 'video', color: t.gold, textColor: '#5a3d00', onClick: function () { Kit.platform.rewarded(function (ok) { if (ok) { R.ad = true; Kit.eco.add(r.coins); r.coins *= 2; Kit.audio.sfx('coin'); Kit.fx.burst(w / 2, h / 2, { n: 24, colors: [t.gold, '#fff'], shape: 'star' }); } }); } }); yy += bh + gap; }
      var go = function (n, a) { Kit.platform.midgame(function () { S.go(n, a); }); };
      U.button(ctx, { id: 'again', x: bx, y: yy, w: bw, h: bh, label: main, icon: next ? 'play' : 'restart', color: t.good, pulse: R.t > 1, onClick: function () { go('play', next ? { level: r.level + 1 } : (r.level ? { level: r.level } : {})); } }); yy += bh + gap;
      U.button(ctx, { id: 'home', x: bx, y: yy, w: bw, h: bh, label: 'Menu', icon: 'home', color: '#8b8fa8', onClick: function () { go('menu'); } });
      ctx.restore();
    },
    key: function (c) { if (c === 'Enter' || c === 'Space') U.press('again'); }
  });
})();
