/* Kit.loop + Kit.view: fixed 60 Hz update, rAF render, DPR<=2 resize, safe areas, visibility pause.
   Kit.view = {w,h,dpr,portrait,safe:{t,r,b,l},u}  (u = min(w,h)/100)
   Kit.view.area({top,bottom,pad}) -> safe play rect; Kit.view.fit(aspect,rect) -> largest centered rect; Kit.view.pick(portraitVal, landscapeVal) */
(function (g) {
  'use strict';
  var V = Kit.view = { w: 360, h: 640, dpr: 1, portrait: true, safe: { t: 0, r: 0, b: 0, l: 0 }, u: 6 };
  var L = Kit.loop = { STEP: 1 / 60, scale: 1, fps: 60, frames: 0 }, cv, ctx, probe, cfg, last = 0, acc = 0, fa = 0, fc = 0;
  V.pick = function (p, l) { return V.portrait ? p : l; };
  V.area = function (o) {
    o = o || {}; var s = V.safe, pad = o.pad == null ? 8 : o.pad, x = s.l + pad, y = s.t + (o.top || 0) + pad;
    return { x: x, y: y, w: V.w - s.l - s.r - pad * 2, h: V.h - s.t - s.b - (o.top || 0) - (o.bottom || 0) - pad * 2 };
  };
  V.fit = function (aspect, r) { var w = r.w, h = w / aspect; if (h > r.h) { h = r.h; w = h * aspect; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w: w, h: h }; };
  function resize() {
    var w = Math.max(1, g.innerWidth), h = Math.max(1, g.innerHeight), d = Math.min(g.devicePixelRatio || 1, 2);
    V.w = w; V.h = h; V.dpr = d; V.portrait = h >= w * .95; V.u = Math.min(w, h) / 100;
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var cs = g.getComputedStyle(probe); V.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    Kit.emit('resize', w, h);
  }
  L.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d'); L.ctx = ctx; L.canvas = cv;
    probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(probe);
    g.addEventListener('resize', resize); g.addEventListener('orientationchange', function () { setTimeout(resize, 150); }); resize();
  };
  function draw(a) { ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); ctx.clearRect(0, 0, V.w, V.h); cfg.render(ctx, a); L.frames++; }
  L.start = function (c) { cfg = c; requestAnimationFrame(frame); };
  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.hidden || Kit.paused) { last = ts; return; }
    var dt = Math.min((ts - last) / 1000, .25); last = ts; fa += dt; fc++; if (fa >= 1) { L.fps = Math.round(fc / fa); fa = fc = 0; }
    acc += dt * L.scale; var n = 0;
    while (acc >= L.STEP && n < 6) { Kit.time += L.STEP; cfg.update(L.STEP); acc -= L.STEP; n++; }
    if (n === 6) acc = 0; draw(acc / L.STEP);
  };
  /* deterministic stepping for bots/tests: Kit.loop.advance(2.5) (whole 1/60 steps + one partial step for the remainder) */
  L.advance = function (sec) { var n = Math.floor(sec / L.STEP + 1e-6), i; for (i = 0; i < n; i++) { Kit.time += L.STEP; cfg.update(L.STEP); } var r = sec - n * L.STEP; if (r > 1e-5) { Kit.time += r; cfg.update(r); } draw(0); };
})(window);
