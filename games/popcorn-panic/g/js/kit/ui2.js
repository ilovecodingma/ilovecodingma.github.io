/* ui2: premium UI parts on top of Kit.ui (loaded after ui.js; Kit.ui.button is wrapped, old call signatures keep working).
   U.panel9(ctx,x,y,w,h,{r,fill})        shadowed, outlined, bevelled card      U.ribbon(ctx,cx,y,w,h,text,color)   title ribbon
   U.button(...)  now also: hover (mouse) brighten+grow, press shrink, release spring, disabled look
   U.tabs(ctx,{id:'tab',x,y,w,h,items:['A','B'],sel,badges:[0,3],onSelect(i)})
   var L = U.list('key'); L.draw(ctx, rect, count, rowH, gap, function(ctx,i,x,y,w,h){...})   momentum scroll list, drag handled by itself, buttons inside rows work
   U.bar2(ctx,x,y,w,h,t,{key,color,label})  smoothed progress bar with shine         U.dot(ctx,x,y,n|true)  notification dot/badge
   U.toggle(ctx,{id,x,y,w,h,on,onChange})    U.dialog({title,text,draw,drawH,buttons,closable:true,w})  (modals stack; closable = X button + tap outside) */
(function () {
  'use strict';
  var U = Kit.ui;
  function T() { return Kit.theme.c; }
  U.panel9 = function (ctx, x, y, w, h, o) {
    o = o || {}; var t = T(), r = o.r == null ? Math.min(24, h / 4) : o.r, f = o.fill || t.panel, L = Kit.theme.line + 1;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; U.rr(ctx, x + 1, y + 8, w, h, r + 2); ctx.fill();
    ctx.fillStyle = t.ink; U.rr(ctx, x - L, y - L, w + L * 2, h + L * 2, r + L); ctx.fill();
    var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, Kit.color.shade(f, .22)); g.addColorStop(.5, f); g.addColorStop(1, Kit.color.shade(f, -.12));
    ctx.fillStyle = g; U.rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; U.rr(ctx, x + 3, y + 3, w - 6, h - 6, Math.max(2, r - 3)); ctx.stroke();
    if (o.stroke) { ctx.lineWidth = 3; ctx.strokeStyle = o.stroke; U.rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r); ctx.stroke(); }
  };
  U.ribbon = function (ctx, cx, y, w, h, text, color) {
    var t = T(), c = color || t.accent, x = cx - w / 2, L = Kit.theme.line, tail = h * .42;
    ctx.fillStyle = t.ink; ctx.beginPath(); ctx.moveTo(x - tail - L, y + h * .22 - L); ctx.lineTo(x + tail, y + h * .22 - L); ctx.lineTo(x + tail, y + h + L); ctx.lineTo(x - tail - L, y + h + L); ctx.lineTo(x - tail * .3, y + h * .6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + w + tail + L, y + h * .22 - L); ctx.lineTo(x + w - tail, y + h * .22 - L); ctx.lineTo(x + w - tail, y + h + L); ctx.lineTo(x + w + tail + L, y + h + L); ctx.lineTo(x + w + tail * .3, y + h * .6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Kit.color.shade(c, -.3); ctx.fillRect(x - tail, y + h * .24, tail * 1.6, h * .72); ctx.fillRect(x + w - tail * .6, y + h * .24, tail * 1.6, h * .72);
    ctx.fillStyle = t.ink; U.rr(ctx, x - L, y - L, w + L * 2, h + L * 2, 10); ctx.fill();
    var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, Kit.color.shade(c, .2)); g.addColorStop(1, c); ctx.fillStyle = g; U.rr(ctx, x, y, w, h, 8); ctx.fill();
    U.text(ctx, text, cx, y + h / 2, { size: Math.min(h * .55, 26), color: '#fff', stroke: t.ink, maxW: w - 20 });
  };
  /* ---- button states ---- */
  var base = U.button, wasDown = {}, rel = {};
  U.button = function (ctx, o) {
    var down = U.down === o.id && !o.disabled; if (wasDown[o.id] && !down) rel[o.id] = Kit.time; wasDown[o.id] = down;
    var s = 1, hv = false, p = Kit.input.p;
    if (!o.disabled && !U.blocked && !Kit.input.touch && !p.down && p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h) { hv = true; s = 1.035; }
    if (down) s = .95; else if (rel[o.id] != null) { var d = Kit.time - rel[o.id]; if (d < .5) s = 1 - .05 * Math.exp(-9 * d) * Math.cos(24 * d); else delete rel[o.id]; }
    if (hv && o.color) { o = Object.create(o); o.color = Kit.color.shade(o.color, .1); }
    if (s === 1) { base(ctx, o); return; }
    var cx = o.x + o.w / 2, cy = o.y + o.h / 2; ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); base(ctx, o); ctx.restore();
  };
  U.tabs = function (ctx, o) {
    var t = T(), n = o.items.length, gap = 6, bw = (o.w - gap * (n - 1)) / n;
    for (var i = 0; i < n; i++) (function (i) { U.button(ctx, { id: o.id + i, x: o.x + i * (bw + gap), y: o.y, w: bw, h: o.h, label: o.items[i], color: o.sel === i ? t.accent : '#9aa0b5', badge: o.badges && o.badges[i] || 0, size: Math.min(o.h * .42, 22), onClick: function () { o.onSelect && o.onSelect(i); } }); })(i);
  };
  /* ---- momentum scroll list ---- */
  var LS = {}, act = null;
  U.list = function (key) {
    var L = LS[key]; if (L) return L;
    L = LS[key] = { off: 0, vel: 0, max: 0, rect: null, seen: -9, t: 0, dragging: false, pad: 6 };
    L.draw = function (ctx, r, n, rh, gap, fn) {
      var dt = Kit.clamp(Kit.time - L.t, 0, .05); L.t = Kit.time; L.rect = r; L.seen = Kit.loop.frames; var ch = n * (rh + gap) - gap + L.pad * 2; L.max = Math.max(0, ch - r.h);
      if (!L.dragging && L.vel) { L.off += L.vel * dt; L.vel *= Math.exp(-5 * dt); if (Math.abs(L.vel) < 6) L.vel = 0; }
      if (L.off < 0 || L.off > L.max) { L.off = Kit.clamp(L.off, 0, L.max); L.vel = 0; }
      ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); var pc = U.clip; U.clip = r;
      for (var i = Math.max(0, Math.floor((L.off - L.pad) / (rh + gap))); i < n; i++) { var y = r.y + L.pad - L.off + i * (rh + gap); if (y > r.y + r.h) break; fn(ctx, i, r.x, y, r.w, rh); }
      ctx.restore(); U.clip = pc;
      if (L.max > 0) { var bh = Math.max(30, r.h * r.h / (r.h + L.max)), by = r.y + (r.h - bh) * (L.off / L.max); ctx.fillStyle = 'rgba(0,0,0,.28)'; U.rr(ctx, r.x + r.w - 5, by, 4, bh, 2); ctx.fill(); }
    };
    L.scrollTo = function (px) { L.off = Kit.clamp(px, 0, L.max); L.vel = 0; };
    return L;
  };
  function inList(x, y) { for (var k in LS) { var L = LS[k], r = L.rect; if (r && Kit.loop.frames - L.seen < 3 && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return L; } return null; }
  Kit.input.on('down', function (x, y) { act = U.modals.length ? null : inList(x, y); if (act) { act.vel = 0; act.dragging = false; act.lt = performance.now(); } });
  Kit.input.on('drag', function (x, y, dx, dy) {
    if (!act) return; var now = performance.now(), dt = Math.max(8, now - act.lt) / 1000; act.lt = now;
    if (!act.dragging && Kit.dist(x, y, Kit.input.p.sx, Kit.input.p.sy) < 8) return; act.dragging = true; act.off = Kit.clamp(act.off - dy, 0, act.max); act.vel = act.vel * .5 + (-dy / dt) * .5;
  });
  Kit.input.on('end', function () { if (act) { if (!act.dragging) act.vel = 0; else if (Math.abs(act.vel) > 1500) act.vel = Math.sign(act.vel) * 1500; act.dragging = false; act = null; } });
  /* ---- bars, dots, toggle, dialog ---- */
  U.bar2 = function (ctx, x, y, w, h, t, o) {
    o = o || {}; var v = U.roll(o.key || ('bar' + (x | 0) + ',' + (y | 0)), Kit.clamp(t, 0, 1), o.rate || 8); U.bar(ctx, x, y, w, h, v, o.color);
    if (v > .03) { ctx.save(); U.rr(ctx, x, y, Math.max(h, w * v), h, h / 2); ctx.clip(); var sx = x + ((Kit.time * .6) % 1.6 - .3) * w; ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(sx, y + h); ctx.lineTo(sx + h * .9, y); ctx.lineTo(sx + h * 1.5, y); ctx.lineTo(sx + h * .6, y + h); ctx.fill(); ctx.restore(); }
    if (o.label) U.text(ctx, o.label, x + w / 2, y + h / 2 + 1, { size: h * .62, color: '#fff', stroke: T().ink, maxW: w - 12 });
  };
  U.dot = function (ctx, x, y, n, o) {
    if (!n) return; o = o || {}; var r = o.r || 10, s = 1 + Math.sin(Kit.time * 6) * .08; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    if (n !== true && n !== 1 || o.text) U.text(ctx, o.text || String(n), x, y + .5, { size: r * 1.2, color: '#fff', maxW: r * 1.7 });
  };
  U.toggle = function (ctx, o) {
    var t = T(), k = U.roll('tg_' + o.id, o.on ? 1 : 0, 16), h = o.h, w = o.w;
    if (!U.blocked) U.cur.push({ id: o.id, x: o.x, y: o.y, w: w, h: h, fn: function () { o.onChange(!o.on); }, sound: 'toggle' });
    ctx.fillStyle = t.ink; U.rr(ctx, o.x - 3, o.y - 3, w + 6, h + 6, h / 2 + 3); ctx.fill(); ctx.fillStyle = Kit.color.mix('#a9a9b5', t.good, k); U.rr(ctx, o.x, o.y, w, h, h / 2); ctx.fill();
    var kx = o.x + h / 2 + (w - h) * k; ctx.fillStyle = t.ink; ctx.beginPath(); ctx.arc(kx, o.y + h / 2 + 1.5, h * .4, 0, 6.3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx, o.y + h / 2, h * .37, 0, 6.3); ctx.fill();
  };
  U.dialog = function (o) { if (o.closable == null) o.closable = true; return U.modal(o); };
})();
