/* Kit.ease, Kit.tween, Kit.after, Kit.fx (particles pool, rings, floating text, shake, flash, squash). */
(function () {
  'use strict';
  var E = Kit.ease = {
    linear: function (t) { return t; }, quadIn: function (t) { return t * t; }, quadOut: function (t) { return t * (2 - t); },
    quadInOut: function (t) { return t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }, cubicOut: function (t) { t--; return t * t * t + 1; },
    sineInOut: function (t) { return .5 - Math.cos(Math.PI * t) / 2; },
    backOut: function (t) { var c = 1.70158; t--; return t * t * ((c + 1) * t + c) + 1; },
    elasticOut: function (t) { return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t - .075) * 6.283 / .3) + 1; },
    cubicIn: function (t) { return t * t * t; }, cubicInOut: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, quartOut: function (t) { return 1 - Math.pow(1 - t, 4); },
    expoOut: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }, backIn: function (t) { var c = 1.70158; return t * t * ((c + 1) * t - c); },
    backInOut: function (t) { var c = 1.70158 * 1.525; return t < .5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; },
    elasticIn: function (t) { return 1 - E.elasticOut(1 - t); }, bounceIn: function (t) { return 1 - E.bounceOut(1 - t); }, smooth: function (t) { return t * t * (3 - 2 * t); },
    bounceOut: function (t) { var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
  };
  var tw = [];
  /* Kit.tween(obj,{x:100,alpha:0}, .4, {ease:'backOut'|fn, delay, onDone, onUpdate}) */
  Kit.tween = function (obj, to, dur, o) {
    o = o || {}; var t = { obj: obj, to: to, from: null, dur: Math.max(.001, dur), t: -(o.delay || 0), ease: typeof o.ease === 'function' ? o.ease : (E[o.ease] || E.quadOut), done: o.onDone, upd: o.onUpdate, dead: false };
    tw.push(t); return t;
  };
  Kit.after = function (sec, fn) { return Kit.tween({}, {}, 0.001, { delay: sec, onDone: fn }); };
  Kit.killTweens = function (obj) { for (var i = 0; i < tw.length; i++) if (!obj || tw[i].obj === obj) tw[i].dead = true; };
  Kit.tweenUpdate = function (dt) {
    for (var i = tw.length - 1; i >= 0; i--) {
      var t = tw[i]; if (t.dead) { tw.splice(i, 1); continue; } t.t += dt; if (t.t < 0) continue;
      if (!t.from) { t.from = {}; for (var k in t.to) t.from[k] = t.obj[k]; }
      var p = Math.min(1, t.t / t.dur), e = t.ease(p); for (var k2 in t.to) t.obj[k2] = t.from[k2] + (t.to[k2] - t.from[k2]) * e;
      t.upd && t.upd(p); if (p >= 1) { tw.splice(i, 1); t.done && t.done(); }
    }
  };
  var X = Kit.fx = { shakeT: 0, shakeM: 0, flashA: 0, flashC: '#fff' }, P = [], N = 500, R = [], TX = [];
  for (var i = 0; i < N; i++) P.push({ on: false });
  /* burst(x,y,{n,color|colors,speed,life,size,gravity,shape:'circle'|'square'|'star'|'spark',spread:360,angle}) */
  X.burst = function (x, y, o) {
    o = o || {}; var n = o.n || 14, cols = o.colors || [o.color || Kit.theme.c.accent], k = 0;
    for (var i = 0; i < N && k < n; i++) {
      var p = P[i]; if (p.on) continue; k++; var a = (o.angle || 0) + (Math.random() - .5) * (o.spread == null ? 360 : o.spread) * Math.PI / 180, sp = (o.speed || 160) * (.4 + Math.random() * .8);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (o.up || 0); p.life = p.max = (o.life || .6) * (.7 + Math.random() * .6);
      p.size = (o.size || 6) * (.6 + Math.random() * .8); p.g = o.gravity == null ? 380 : o.gravity; p.c = cols[(Math.random() * cols.length) | 0]; p.shape = o.shape || 'circle'; p.rot = Math.random() * 6; p.vr = (Math.random() - .5) * 10; p.grow = o.grow || 0; p.drag = o.drag == null ? .985 : o.drag; p.alpha = o.alpha == null ? 1 : o.alpha; p.fade = o.fade || 1.6;
    }
  };
  X.confetti = function (x, y) { X.burst(x, y, { n: 60, colors: Kit.theme.c.tiles, speed: 420, life: 1.6, size: 8, shape: 'square', angle: -Math.PI / 2, spread: 140, gravity: 700 }); };
  X.ring = function (x, y, color, r) { R.push({ x: x, y: y, c: color || '#fff', r: r || 60, t: 0 }); };
  /* text(x,y,'+10',{color,size,rise,life}) floating score text */
  X.text = function (x, y, s, o) { o = o || {}; TX.push({ x: x, y: y, s: String(s), c: o.color || '#fff', size: o.size || 26, rise: o.rise || 60, life: o.life || .9, t: 0 }); };
  X.hitstop = function (sec) { X.hitT = Math.max(X.hitT || 0, Math.min(.25, sec || .06)); };   /* freeze game update briefly on big hits */
  X.shake = function (mag, dur) { X.shakeM = Math.max(X.shakeM, mag || 8); X.shakeT = X.shakeD = dur || .3; };
  X.flash = function (color, a) { X.flashC = color || '#fff'; X.flashA = a == null ? .5 : a; };
  /* squash(obj, amount): sets obj.sx/obj.sy then springs back to 1. Draw with ctx.scale(obj.sx||1,obj.sy||1). */
  X.squash = function (o, a) { a = a == null ? .3 : a; o.sx = 1 + a; o.sy = 1 - a; Kit.tween(o, { sx: 1, sy: 1 }, .45, { ease: 'elasticOut' }); };
  X.pop = function (o, a) { o.sx = o.sy = 1 + (a == null ? .25 : a); Kit.tween(o, { sx: 1, sy: 1 }, .35, { ease: 'backOut' }); };
  X.update = function (dt) {
    Kit.tweenUpdate(dt);
    for (var i = 0; i < N; i++) { var p = P[i]; if (!p.on) continue; p.life -= dt; if (p.life <= 0) { p.on = false; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= p.drag; p.rot += p.vr * dt; }
    for (i = 0; i < X.updaters.length; i++) X.updaters[i](dt);
    for (i = R.length - 1; i >= 0; i--) { R[i].t += dt * 2.2; if (R[i].t >= 1) R.splice(i, 1); }
    for (i = TX.length - 1; i >= 0; i--) { TX[i].t += dt / TX[i].life; if (TX[i].t >= 1) TX.splice(i, 1); }
    if (X.shakeT > 0) X.shakeT -= dt; if (X.flashA > 0) X.flashA = Math.max(0, X.flashA - dt * 2.5);
  };
  X.begin = function (ctx) { ctx.save(); if (X.shakeT > 0) { var m = X.shakeM * (X.shakeT / X.shakeD); ctx.translate((Math.random() - .5) * m * 2, (Math.random() - .5) * m * 2); } else X.shakeM = 0; };
  X.end = function (ctx) { ctx.restore(); };
  function star(ctx, r) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fill(); }
  X.draw = function (ctx) {
    var i; ctx.lineWidth = 3;
    for (i = 0; i < R.length; i++) { var r = R[i], e = Kit.ease.cubicOut(r.t); ctx.globalAlpha = (1 - r.t) * .8; ctx.strokeStyle = r.c; ctx.lineWidth = 2 + (1 - r.t) * 6; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * e, 0, 6.283); ctx.stroke(); }
    for (i = 0; i < N; i++) {
      var p = P[i]; if (!p.on) continue; var k = p.life / p.max; ctx.globalAlpha = Math.min(1, k * p.fade) * p.alpha; ctx.fillStyle = p.c;
      if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (.4 + k * .6) + p.grow * (1 - k), 0, 6.283); ctx.fill(); }
      else if (p.shape === 'coin') { var cw = Math.abs(Math.cos(p.rot * 2)); ctx.fillStyle = '#c98a00'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, p.size * .9 * cw + .6, p.size * .9, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * .8 * cw + .5, p.size * .8, 0, 0, 6.283); ctx.fill(); }
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); if (p.shape === 'star') star(ctx, p.size * 1.2); else if (p.shape === 'spark') ctx.fillRect(-p.size * 1.2, -1.5, p.size * 2.4, 3); else ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .6); ctx.restore(); }
    }
    for (i = 0; i < X.drawers.length; i++) X.drawers[i](ctx);
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = 0; i < TX.length; i++) {
      var t = TX[i], sc = t.t < .15 ? Kit.ease.backOut(t.t / .15) : 1; ctx.globalAlpha = t.t > .7 ? (1 - t.t) / .3 : 1; ctx.font = '900 ' + Math.round(t.size * sc) + 'px ' + Kit.theme.font;
      var y = t.y - t.rise * Kit.ease.cubicOut(t.t); ctx.lineWidth = Math.max(3, t.size / 6); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineJoin = 'round'; ctx.strokeText(t.s, t.x, y); ctx.fillStyle = t.c; ctx.fillText(t.s, t.x, y);
    }
    ctx.globalAlpha = 1;
  };
  X.updaters = []; X.drawers = [];   /* extension hooks used by fx2.js */
  X.drawFlash = function (ctx, w, h) { if (X.flashA > 0) { ctx.globalAlpha = X.flashA; ctx.fillStyle = X.flashC; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; } };
})();
