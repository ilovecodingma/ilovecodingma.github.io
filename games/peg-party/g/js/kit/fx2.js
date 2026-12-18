/* fx2: sequences, particle presets, coin fly-to-HUD, pre-rendered sprites/sheets.
   Kit.seq(obj).to({x:100},.3,'backOut').wait(.2).call(fn).set({a:1}).loop(-1).play()  -> {stop()}   (chainable; loop(n): n extra repeats, -1 = forever)
   Kit.fx.sparkle(x,y) smoke(x,y) steam(x,y) coinBurst(x,y,n) confetti(x,y)   Kit.fx.preset('sparkle'|'smoke'|'steam'|'coins'|'confetti', x, y)
   Kit.fx.coinFly(x,y,{n:8, give:amount, icon:'coin', to:{x,y}|fn}) : coins arc to the HUD pill; every arrival plays tick (rising pitch), bumps the pill and (give) adds that share to Kit.eco
   Kit.sprite.get(key,w,h,draw(c,w,h),{pad,scale}) -> cached offscreen sprite {draw(ctx,x,y,{sx,sy,rot,alpha,ax,ay})}; call it inside render (cache is rebuilt after a palette change)
   Kit.sprite.sheet(key,frames,w,h,draw(c,i,n,w,h)) -> {draw(ctx,x,y,time,{fps,loop,...})}  : code-drawn animation pre-rendered once */
(function () {
  'use strict';
  var X = Kit.fx;
  /* ---- sequences ---- */
  Kit.seq = function (obj) {
    var st = [], i = 0, cur = null, s = { dead: false, rep: 0 };
    function run() {
      if (s.dead) return; if (i >= st.length) { if (s.rep !== 0 && st.some(function (q) { return q.k === 'to' || q.k === 'wait'; })) { if (s.rep > 0) s.rep--; i = 0; return run(); } s.onDone && s.onDone(obj); return; }
      var q = st[i++];
      if (q.k === 'to') cur = Kit.tween(obj, q.p, q.d, { ease: q.e, onDone: run }); else if (q.k === 'wait') cur = Kit.after(q.d, run);
      else if (q.k === 'call') { q.f(obj); run(); } else { for (var k in q.p) obj[k] = q.p[k]; run(); }
    }
    s.to = function (p, d, e) { st.push({ k: 'to', p: p, d: d, e: e }); return s; };
    s.wait = function (d) { st.push({ k: 'wait', d: d }); return s; };
    s.call = function (f) { st.push({ k: 'call', f: f }); return s; };
    s.set = function (p) { st.push({ k: 'set', p: p }); return s; };
    s.loop = function (n) { s.rep = n == null ? -1 : n; return s; };
    s.then = function (f) { s.onDone = f; return s; };
    s.play = function () { s.dead = false; i = 0; run(); return s; };
    s.stop = function () { s.dead = true; if (cur) cur.dead = true; return s; };
    return s;
  };
  /* ---- presets ---- */
  X.sparkle = function (x, y, o) { o = o || {}; X.burst(x, y, { n: o.n || 10, colors: o.colors || ['#ffffff', '#fff3a8', '#ffd95a'], shape: 'star', size: o.size || 5, speed: 110, life: .8, gravity: -40, drag: .95, spread: 360 }); };
  X.smoke = function (x, y, o) { o = o || {}; X.burst(x, y, { n: o.n || 6, color: o.color || '#ffffff', alpha: .38, size: o.size || 9, grow: o.grow || 16, speed: 28, life: 1.2, gravity: -34, drag: .96, angle: -Math.PI / 2, spread: 50, fade: 1.2 }); };
  X.steam = function (x, y, o) { o = o || {}; o.n = o.n || 2; o.size = o.size || 7; o.grow = o.grow || 12; X.smoke(x, y, o); };
  X.coinBurst = function (x, y, n) { X.burst(x, y, { n: n || 12, colors: ['#ffc21a', '#ffd95a', '#ffe99a'], shape: 'coin', size: 7, speed: 330, life: 1.1, gravity: 950, angle: -Math.PI / 2, spread: 130, drag: .99 }); };
  X.preset = function (n, x, y, o) { var f = { sparkle: X.sparkle, smoke: X.smoke, steam: X.steam, coins: function (a, b, c) { X.coinBurst(a, b, c && c.n); }, confetti: X.confetti }[n]; if (f) f(x, y, o); };
  /* ---- coin fly ---- */
  var FL = [];
  X.coinFly = function (x, y, o) {
    o = o || {}; var n = o.n || 8, give = o.give || 0, share = give ? Math.floor(give / n) : 0, left = give - share * n, id = { n: n, got: 0 };
    for (var i = 0; i < n; i++) FL.push({ x0: x + (Math.random() - .5) * 36, y0: y + (Math.random() - .5) * 36, t: -i * (o.stagger || .055) - Math.random() * .04, dur: (o.dur || .65) + Math.random() * .15, side: (Math.random() - .5) * 220, icon: o.icon || 'coin', size: o.size || 24, to: o.to, amt: share + (i === n - 1 ? left : 0), id: id, o: o, i: i });
  };
  function target(f) { var t = typeof f.to === 'function' ? f.to() : f.to; return t || Kit.ui.hudPos[f.icon] || Kit.ui.coinPos || { x: Kit.view.w - 60, y: Kit.view.safe.t + 28 }; }
  X.updaters.push(function (dt) {
    for (var i = FL.length - 1; i >= 0; i--) {
      var f = FL[i]; f.t += dt; if (f.t < f.dur) continue; FL.splice(i, 1); f.id.got++;
      if (f.amt && Kit.eco) Kit.eco.add(f.amt); Kit.ui.bump(f.icon, .35); Kit.audio.sfx('tick', 1 + Math.min(1, f.id.got * .06), .6); f.o.onArrive && f.o.onArrive(f.i);
      if (f.id.got >= f.id.n) f.o.onDone && f.o.onDone();
    }
  });
  X.drawers.push(function (ctx) {
    for (var i = 0; i < FL.length; i++) {
      var f = FL[i]; if (f.t < 0) continue; var k = f.t / f.dur, e = Kit.ease.cubicIn(k), T = target(f), mx = (f.x0 + T.x) / 2 + f.side, my = Math.min(f.y0, T.y) - 60 * (1 - k), u = 1 - e;
      var px = u * u * f.x0 + 2 * u * e * mx + e * e * T.x, py = u * u * f.y0 + 2 * u * e * my + e * e * T.y;
      ctx.globalAlpha = 1; Kit.ui.icon(ctx, f.icon, px, py, f.size * (1 - .3 * k), Kit.theme.c.gold);
    }
  });
  X.flying = function () { return FL.length; };
  /* ---- sprites ---- */
  var SP = Kit.sprite = { cache: {}, count: 0, bytes: 0 };
  function draw1(cv, w, h, pad, sc) {
    return function (ctx, x, y, o) {
      o = o || {}; var sx = o.sx == null ? 1 : o.sx, sy = o.sy == null ? sx : o.sy; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(sx, sy); if (o.alpha != null) ctx.globalAlpha = o.alpha;
      var ax = o.ax == null ? .5 : o.ax, ay = o.ay == null ? .5 : o.ay; ctx.drawImage(cv, -(pad + w * ax), -(pad + h * ay), cv.width / sc, cv.height / sc); ctx.restore();
    };
  }
  SP.make = function (w, h, fn, o) {
    o = o || {}; var pad = o.pad == null ? 4 : o.pad, sc = o.scale || Math.min(2, Math.max(1, Kit.view.dpr)), cv = document.createElement('canvas'); cv.width = Math.ceil((w + pad * 2) * sc); cv.height = Math.ceil((h + pad * 2) * sc);
    var c = cv.getContext('2d'); c.scale(sc, sc); c.translate(pad, pad); fn(c, w, h); SP.count++; SP.bytes += cv.width * cv.height * 4;
    return { cv: cv, w: w, h: h, draw: draw1(cv, w, h, pad, sc) };
  };
  SP.get = function (key, w, h, fn, o) { return SP.cache[key] || (SP.cache[key] = SP.make(w, h, fn, o)); };
  SP.clear = function () { SP.cache = {}; SP.count = 0; SP.bytes = 0; };
  Kit.on('theme', SP.clear);
  SP.sheet = function (key, n, w, h, fn, o) {
    var c = SP.cache[key]; if (c) return c; var fr = []; for (var i = 0; i < n; i++) (function (i) { fr.push(SP.make(w, h, function (cx, ww, hh) { fn(cx, i, n, ww, hh); }, o)); })(i);
    return SP.cache[key] = { frames: fr, n: n, frame: function (t, fps, loop) { var k = Math.floor(t * (fps || 10)); return loop === false ? Math.min(n - 1, k) : k % n; }, draw: function (ctx, x, y, t, o2) { o2 = o2 || {}; fr[this.frame(t, o2.fps, o2.loop)].draw(ctx, x, y, o2); } };
  };
})();
