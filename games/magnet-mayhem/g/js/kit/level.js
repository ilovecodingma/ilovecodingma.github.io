/* Kit.level: grid helper, per-level seeds, difficulty curve, star rating. */
(function () {
  'use strict';
  var Lv = Kit.level = {};
  /* grid(w,h,fill) -> {w,h,a,get(x,y),set(x,y,v),inb(x,y),each(fn),nb(x,y,diag),clone()} */
  Lv.grid = function (w, h, fill) {
    var g = { w: w, h: h, a: new Array(w * h) }, f = typeof fill === 'function' ? fill : function () { return fill; };
    for (var i = 0; i < w * h; i++) g.a[i] = f(i % w, (i / w) | 0);
    g.inb = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h; };
    g.get = function (x, y) { return g.inb(x, y) ? g.a[y * w + x] : undefined; };
    g.set = function (x, y, v) { if (g.inb(x, y)) g.a[y * w + x] = v; };
    g.each = function (fn) { for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) fn(x, y, g.a[y * w + x]); };
    g.nb = function (x, y, diag) { var r = [], dx, dy; for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; if (!diag && dx && dy) continue; if (g.inb(x + dx, y + dy)) r.push([x + dx, y + dy]); } return r; };
    g.clone = function () { var c = Lv.grid(w, h, 0); c.a = g.a.slice(); return c; };
    return g;
  };
  Lv.seed = function (level, salt) { return Kit.hash((Kit.cfg ? Kit.cfg.id : 'g') + ':' + (salt || '') + ':' + level); };
  /* difficulty 0..1: smooth ramp, every 5th level a breather, every 10th a spike */
  Lv.diff = function (level) { var d = 1 - Math.exp(-(level - 1) / 28); if (level % 10 === 0) d += .12; else if (level % 5 === 0) d -= .1; return Kit.clamp(d, 0, 1); };
  Lv.scale = function (level, a, b) { return a + (b - a) * Lv.diff(level); };   /* e.g. Lv.scale(n, 4, 9) = size */
  /* ratio: 1 = perfect. returns 1..3 stars (0 when lost) */
  Lv.stars = function (win, ratio) { if (!win) return 0; return ratio >= .85 ? 3 : ratio >= .55 ? 2 : 1; };
})();
