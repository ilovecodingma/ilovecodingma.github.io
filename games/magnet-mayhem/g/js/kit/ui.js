/* Kit.ui: immediate-mode canvas UI. Call in render each frame.
   ui.text(ctx,str,x,y,{size,color,align,base,maxW,stroke,weight})   auto-shrinks to maxW; counts Kit.ui.overflow if it still does not fit
   ui.panel(ctx,x,y,w,h,{r,fill,stroke})   ui.button(ctx,{id,x,y,w,h,label,icon,color,onClick,disabled,badge,sub})   ui.icon(ctx,name,cx,cy,size,color)
   ui.stars(ctx,cx,cy,size,n,max)  ui.bar(ctx,x,y,w,h,t,color)  ui.pill(ctx,x,y,w,h,label,value,icon)  ui.modal({...}) ui.confirm(...) ui.toast(text)
   Taps are routed by Kit.scenes: registered button regions get first chance, then the scene's tap(). */
(function () {
  'use strict';
  var U = Kit.ui = { clip: null, overflow: 0, down: null, blocked: false, modals: [], toasts: [], tq: [], cur: [], prev: [], overflowLog: [], hudPos: {}, coinPos: null };
  function T() { return Kit.theme.c; }
  U.begin = function () { U.prev = U.cur; U.cur = []; };
  U.rect = function (id) { for (var i = U.prev.length - 1; i >= 0; i--) if (U.prev[i].id === id) { var r = U.prev[i]; return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2, cy: r.y + r.h / 2 }; } return null; };
  U.ids = function () { return U.prev.map(function (r) { return r.id; }); };
  function hit(x, y) {
    for (var i = U.prev.length - 1; i >= 0; i--) { var r = U.prev[i], ex = Math.max(0, (44 - r.w) / 2), ey = Math.max(0, (44 - r.h) / 2); if (x >= r.x - ex && x <= r.x + r.w + ex && y >= r.y - ey && y <= r.y + r.h + ey) return r; }
    return null;
  }
  U.pointerDown = function (x, y) { var r = hit(x, y); U.down = r ? r.id : null; return !!r; };
  U.pointerUp = function () { U.down = null; };
  U.tap = function (x, y) { var r = hit(x, y); U.down = null; if (r && !r.disabled) { Kit.audio && Kit.audio.sfx(r.sound || 'click'); if (r.fn) r.fn(); return true; } return !!r; };
  U.press = function (id) { for (var i = U.prev.length - 1; i >= 0; i--) if (U.prev[i].id === id && U.prev[i].fn) { U.prev[i].fn(); return true; } return false; };

  /* ---- shapes ---- */
  U.rr = function (ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  U.panel = function (ctx, x, y, w, h, o) {
    o = o || {}; var r = o.r == null ? Math.min(22, h / 4) : o.r, f = o.fill || T().panel, d = o.depth == null ? Math.min(6, h / 10) : o.depth;
    var L = Kit.theme.line + 1; ctx.fillStyle = T().ink; U.rr(ctx, x - L, y - L, w + L * 2, h + (o.flat ? 0 : d) + L * 2, r + L); ctx.fill();
    if (!o.flat) { ctx.fillStyle = Kit.color.shade(f, -.18); U.rr(ctx, x, y + d, w, h, r); ctx.fill(); }
    ctx.fillStyle = f; U.rr(ctx, x, y, w, h, r); ctx.fill();
    if (o.stroke) { ctx.lineWidth = 3; ctx.strokeStyle = o.stroke; U.rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r); ctx.stroke(); }
  };
  /* ---- text ---- */
  U.font = function (size, weight) { return (weight || 800) + ' ' + Math.round(size) + 'px ' + Kit.theme.font; };
  U.text = function (ctx, s, x, y, o) {
    o = o || {}; s = String(s); var size = o.size || 20; ctx.font = U.font(size, o.weight); var w = ctx.measureText(s).width;
    if (o.maxW && w > o.maxW) {   /* shrink in whole px steps (font size is rounded) down to 55%, then ellipsis (o.ellipsis) or count as overflow */
      var lim = size * .55, n = 0;
      while (w > o.maxW && size > lim && n++ < 14) { size = Math.max(Math.round(lim), Math.min(size - 1, Math.floor(size * o.maxW / w))); ctx.font = U.font(size, o.weight); w = ctx.measureText(s).width; }
      if (w > o.maxW && o.ellipsis) { while (s.length > 1 && w > o.maxW) { s = s.slice(0, -1); w = ctx.measureText(s + '\u2026').width; } s += '\u2026'; }
      if (w > o.maxW + 1) { U.overflow++; if (U.overflowLog.length < 8) U.overflowLog.push(s); }
    }
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle'; ctx.lineJoin = 'round';
    if (o.shadow) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillText(s, x, y + Math.max(2, size / 12)); }
    if (o.stroke) { ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || T().text; ctx.fillText(s, x, y); return w;
  };
  U.wrap = function (ctx, s, maxW, size, weight) {
    ctx.font = U.font(size, weight || 700); var words = String(s).split(' '), lines = [], line = '';
    for (var i = 0; i < words.length; i++) { var t = line ? line + ' ' + words[i] : words[i]; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; } else line = t; }
    if (line) lines.push(line); return lines;
  };
  /* ---- icons (drawn in code, centered at cx,cy, box = size) ---- */
  var IC = {
    play: function (c, s) { c.beginPath(); c.moveTo(-s * .28, -s * .4); c.lineTo(s * .42, 0); c.lineTo(-s * .28, s * .4); c.closePath(); c.fill(); },
    pause: function (c, s) { c.fillRect(-s * .32, -s * .36, s * .22, s * .72); c.fillRect(s * .1, -s * .36, s * .22, s * .72); },
    home: function (c, s) { c.beginPath(); c.moveTo(0, -s * .44); c.lineTo(s * .46, 0); c.lineTo(s * .32, 0); c.lineTo(s * .32, s * .4); c.lineTo(-s * .32, s * .4); c.lineTo(-s * .32, 0); c.lineTo(-s * .46, 0); c.closePath(); c.fill(); },
    restart: function (c, s) { c.lineWidth = s * .13; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, s * .32, -1.2, 4.3); c.stroke(); c.beginPath(); c.moveTo(s * .08, -s * .52); c.lineTo(s * .08, -s * .14); c.lineTo(s * .42, -s * .34); c.closePath(); c.fill(); },
    sound: function (c, s) { c.beginPath(); c.moveTo(-s * .44, -s * .16); c.lineTo(-s * .2, -s * .16); c.lineTo(s * .06, -s * .4); c.lineTo(s * .06, s * .4); c.lineTo(-s * .2, s * .16); c.lineTo(-s * .44, s * .16); c.closePath(); c.fill(); c.lineWidth = s * .09; c.lineCap = 'round'; c.beginPath(); c.arc(s * .06, 0, s * .22, -.9, .9); c.stroke(); c.beginPath(); c.arc(s * .06, 0, s * .4, -.9, .9); c.stroke(); },
    mute: function (c, s) { c.beginPath(); c.moveTo(-s * .44, -s * .16); c.lineTo(-s * .2, -s * .16); c.lineTo(s * .06, -s * .4); c.lineTo(s * .06, s * .4); c.lineTo(-s * .2, s * .16); c.lineTo(-s * .44, s * .16); c.closePath(); c.fill(); c.lineWidth = s * .12; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * .2, -s * .2); c.lineTo(s * .46, s * .2); c.moveTo(s * .46, -s * .2); c.lineTo(s * .2, s * .2); c.stroke(); },
    music: function (c, s) { c.beginPath(); c.ellipse(-s * .2, s * .28, s * .17, s * .13, -.3, 0, 6.3); c.fill(); c.ellipse(s * .26, s * .18, s * .17, s * .13, -.3, 0, 6.3); c.fill(); c.fillRect(-s * .06, -s * .36, s * .09, s * .66); c.fillRect(s * .4, -s * .46, s * .09, s * .64); c.beginPath(); c.moveTo(-s * .06, -s * .36); c.lineTo(s * .49, -s * .46); c.lineTo(s * .49, -s * .28); c.lineTo(-s * .06, -s * .18); c.fill(); },
    gear: function (c, s) { for (var i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillRect(-s * .08, -s * .46, s * .16, s * .22); c.restore(); } c.beginPath(); c.arc(0, 0, s * .32, 0, 6.3); c.moveTo(s * .14, 0); c.arc(0, 0, s * .14, 0, 6.3, true); c.fill('evenodd'); },
    coin: function (c, s, col) { c.fillStyle = Kit.color.shade(col || '#ffc83d', -.25); c.beginPath(); c.arc(0, s * .03, s * .44, 0, 6.3); c.fill(); c.fillStyle = col || '#ffc83d'; c.beginPath(); c.arc(0, 0, s * .42, 0, 6.3); c.fill(); c.strokeStyle = Kit.color.shade(col || '#ffc83d', -.22); c.lineWidth = s * .07; c.beginPath(); c.arc(0, 0, s * .28, 0, 6.3); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-s * .14, -s * .18, s * .09, s * .05, -.7, 0, 6.3); c.fill(); },
    star: function (c, s) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? s * .22 : s * .5; c.lineTo(Math.cos(a) * d, Math.sin(a) * d + s * .03); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = s * .08; c.stroke(); c.fill(); },
    heart: function (c, s) { c.beginPath(); c.moveTo(0, s * .4); c.bezierCurveTo(-s * .62, -s * .02, -s * .34, -s * .5, 0, -s * .16); c.bezierCurveTo(s * .34, -s * .5, s * .62, -s * .02, 0, s * .4); c.fill(); },
    lock: function (c, s) { c.lineWidth = s * .11; c.beginPath(); c.arc(0, -s * .1, s * .2, Math.PI, 0); c.stroke(); U.rr(c, -s * .32, -s * .08, s * .64, s * .5, s * .1); c.fill(); },
    check: function (c, s) { c.lineWidth = s * .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .34, 0); c.lineTo(-s * .08, s * .26); c.lineTo(s * .36, -s * .26); c.stroke(); },
    close: function (c, s) { c.lineWidth = s * .16; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .28, -s * .28); c.lineTo(s * .28, s * .28); c.moveTo(s * .28, -s * .28); c.lineTo(-s * .28, s * .28); c.stroke(); },
    shop: function (c, s) { U.rr(c, -s * .38, -s * .14, s * .76, s * .56, s * .1); c.fill(); c.lineWidth = s * .1; c.lineCap = 'round'; c.beginPath(); c.arc(0, -s * .14, s * .2, Math.PI, 0); c.stroke(); },
    trophy: function (c, s) { c.beginPath(); c.moveTo(-s * .28, -s * .4); c.lineTo(s * .28, -s * .4); c.lineTo(s * .22, s * .05); c.quadraticCurveTo(0, s * .3, -s * .22, s * .05); c.closePath(); c.fill(); c.fillRect(-s * .06, s * .1, s * .12, s * .16); c.fillRect(-s * .22, s * .26, s * .44, s * .1); c.lineWidth = s * .08; c.beginPath(); c.arc(-s * .3, -s * .22, s * .13, 1.57, 4.7); c.stroke(); c.beginPath(); c.arc(s * .3, -s * .22, s * .13, -1.57, 1.57); c.stroke(); },
    gift: function (c, s) { c.fillRect(-s * .36, -s * .1, s * .72, s * .46); c.fillRect(-s * .42, -s * .26, s * .84, s * .18); c.save(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-s * .05, -s * .26, s * .1, s * .62); c.restore(); c.lineWidth = s * .08; c.beginPath(); c.arc(-s * .13, -s * .34, s * .12, 0, 6.3); c.stroke(); c.beginPath(); c.arc(s * .13, -s * .34, s * .12, 0, 6.3); c.stroke(); },
    left: function (c, s) { c.lineWidth = s * .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(s * .14, -s * .34); c.lineTo(-s * .2, 0); c.lineTo(s * .14, s * .34); c.stroke(); },
    right: function (c, s) { c.lineWidth = s * .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .14, -s * .34); c.lineTo(s * .2, 0); c.lineTo(-s * .14, s * .34); c.stroke(); },
    video: function (c, s) { U.rr(c, -s * .44, -s * .28, s * .88, s * .56, s * .1); c.moveTo(-s * .1, -s * .14); c.lineTo(s * .16, 0); c.lineTo(-s * .1, s * .14); c.closePath(); c.fill('evenodd'); },
    bulb: function (c, s) { c.beginPath(); c.arc(0, -s * .1, s * .28, 0, 6.3); c.fill(); c.fillRect(-s * .13, s * .14, s * .26, s * .16); c.fillRect(-s * .09, s * .32, s * .18, s * .08); },
    list: function (c, s) { U.rr(c, -s * .34, -s * .42, s * .68, s * .84, s * .1); for (var i = 0; i < 3; i++) c.rect(-s * .2, -s * .24 + i * s * .22, s * .4, s * .08); c.fill('evenodd'); },
    grid: function (c, s) { for (var i = 0; i < 4; i++) U.rr(c, (i % 2 ? .04 : -.4) * s, (i < 2 ? -.4 : .04) * s, s * .36, s * .36, s * .08), c.fill(); },
    phone: function (c, s) { U.rr(c, -s * .24, -s * .42, s * .48, s * .84, s * .09); c.rect(-s * .16, -s * .3, s * .32, s * .52); c.fill('evenodd'); },
    undo: function (c, s) { c.lineWidth = s * .13; c.lineCap = 'round'; c.beginPath(); c.arc(0, s * .04, s * .3, 3.5, 6.9); c.stroke(); c.beginPath(); c.moveTo(-s * .5, -s * .1); c.lineTo(-s * .12, -s * .34); c.lineTo(-s * .12, s * .06); c.closePath(); c.fill(); },
    flag: function (c, s) { c.fillRect(-s * .3, -s * .42, s * .1, s * .84); c.beginPath(); c.moveTo(-s * .2, -s * .42); c.lineTo(s * .4, -s * .2); c.lineTo(-s * .2, s * .04); c.closePath(); c.fill(); },
    bomb: function (c, s) { c.beginPath(); c.arc(0, s * .08, s * .32, 0, 6.3); c.fill(); c.lineWidth = s * .08; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * .16, -s * .16); c.quadraticCurveTo(s * .3, -s * .4, s * .44, -s * .36); c.stroke(); }
  };
  U.icon = function (ctx, name, cx, cy, size, color) { var f = IC[name]; if (!f) return; ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = color || '#fff'; ctx.strokeStyle = color || '#fff'; f(ctx, size, color); ctx.restore(); };
  U.icons = IC;
  /* ---- widgets ---- */
  U.button = function (ctx, o) {
    var t = T(), x = o.x, y = o.y, w = o.w, h = o.h, col = o.disabled ? '#a9a9b5' : (o.color || t.accent), pr = U.down === o.id && !o.disabled, dep = Math.max(3, Math.min(8, h * .12)), off = pr ? dep * .7 : 0, r = Math.min(h * .32, 26);
    if (!U.blocked) { var rx = x, ry = y, rw = w, rh = h, c = U.clip; if (c) { rx = Math.max(x, c.x); ry = Math.max(y, c.y); rw = Math.min(x + w, c.x + c.w) - rx; rh = Math.min(y + h, c.y + c.h) - ry; } if (rw > 0 && rh > 0) U.cur.push({ id: o.id, x: rx, y: ry, w: rw, h: rh, fn: o.onClick, disabled: o.disabled, sound: o.sound }); }
    ctx.save(); if (o.pulse && !o.disabled) { var s = 1 + Math.sin(Kit.time * 4) * .03; ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-x - w / 2, -y - h / 2); }
    var OL = Kit.theme.line; ctx.fillStyle = t.ink; U.rr(ctx, x - OL, y - OL, w + OL * 2, h + dep + OL * 2, r + OL); ctx.fill();
    ctx.fillStyle = Kit.color.shade(col, -.32); U.rr(ctx, x, y + dep, w, h, r); ctx.fill();
    var g = ctx.createLinearGradient(0, y + off, 0, y + off + h); g.addColorStop(0, Kit.color.shade(col, .16)); g.addColorStop(1, col);
    ctx.fillStyle = g; U.rr(ctx, x, y + off + (pr ? dep - dep * .7 : 0) * 0, w, h, r); ctx.fill();
    ctx.save(); U.rr(ctx, x, y + off, w, h, r); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x, y + off, w, h * .42); ctx.restore();
    var cy = y + off + h / 2, ic = o.icon, hs = Math.min(h * .52, 34), tc = o.textColor || '#ffffff', sub = o.sub;
    if (o.label != null && o.label !== '') {
      var fs = o.size || Math.min(h * .42, 30), tw = w - 24 - (ic ? hs + 8 : 0), lx = x + w / 2 + (ic ? (hs + 8) / 2 : 0), ly = sub ? cy - h * .12 : cy;
      U.text(ctx, o.label, lx, ly, { size: fs, color: tc, maxW: tw, stroke: tc === '#ffffff' ? t.ink : null, shadow: tc !== '#ffffff' ? false : false });
      if (sub) U.text(ctx, sub, lx, cy + h * .22, { size: Math.min(fs * .55, 15), color: tc, maxW: tw, weight: 700 });
      if (ic) { ctx.font = U.font(fs); var lw = Math.min(ctx.measureText(o.label).width, tw); U.icon(ctx, ic, lx - lw / 2 - hs / 2 - 6, cy, hs, ic === 'coin' ? t.gold : tc); }
    } else if (ic) U.icon(ctx, ic, x + w / 2, cy, hs, ic === 'coin' ? t.gold : tc);
    if (o.badge) { ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(x + w - 6, y + 6 + off, 11, 0, 6.3); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke(); U.text(ctx, o.badge === true ? '!' : o.badge, x + w - 6, y + 6.5 + off, { size: 14, color: '#fff' }); }
    ctx.restore();
  };
  U.stars = function (ctx, cx, cy, size, n, max, pops) {   /* pops[i] = 0..1.x scale for earned stars (animation) */
    max = max || 3;
    for (var i = 0; i < max; i++) {
      var on = i < n, x = cx + (i - (max - 1) / 2) * size * 1.1, k = on && pops ? (pops[i] == null ? 1 : pops[i]) : 1;
      ctx.save(); ctx.translate(x, cy); ctx.scale(k, k); U.icon(ctx, 'star', 0, 0, size, on ? '#ffc83d' : 'rgba(0,0,0,.2)'); ctx.restore();
    }
  };
  U.bar = function (ctx, x, y, w, h, t, col) { ctx.fillStyle = T().ink; U.rr(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill(); ctx.fillStyle = Kit.color.mix(T().ink, '#ffffff', .22); U.rr(ctx, x, y, w, h, h / 2); ctx.fill(); if (t > 0) { ctx.fillStyle = col || T().accent; U.rr(ctx, x, y, Math.max(h, w * Kit.clamp(t, 0, 1)), h, h / 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; U.rr(ctx, x + 3, y + 2, Math.max(h - 6, w * Kit.clamp(t, 0, 1) - 6), h * .35, h / 4); ctx.fill(); } };
  /* small HUD capsule: [icon] LABEL value */
  U.pill = function (ctx, x, y, w, h, label, value, icon) {
    ctx.fillStyle = T().ink; U.rr(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill(); ctx.fillStyle = Kit.color.mix(T().ink, '#ffffff', .12); U.rr(ctx, x, y, w, h, h / 2); ctx.fill(); var px = x + 12;
    if (icon) { U.hudPos[icon] = { x: x + h / 2, y: y + h / 2 }; U.icon(ctx, icon, x + h / 2, y + h / 2, h * .62 * (1 + U.bumpv(icon)), icon === 'heart' ? '#ff3b4e' : '#ffc83d'); px = x + h; }
    if (label) U.text(ctx, label, px, y + h * .33, { size: h * .27, color: 'rgba(255,255,255,.75)', align: 'left', maxW: w - (px - x) - 8, weight: 700 });
    U.text(ctx, value, px, y + (label ? h * .69 : h / 2), { size: h * (label ? .44 : .5), color: '#fff', align: 'left', maxW: w - (px - x) - 10 });
  };
  U.coinBadge = function (ctx, x, y, w, h) { U.pill(ctx, x, y, w || 112, h || 38, '', Kit.num(U.roll('coins', Kit.eco ? Kit.eco.coins() : 0)), 'coin'); };
  /* rolling number: U.roll('key', target[, rate]) -> smoothed value; U.bump('coin', .3) pops an icon, U.bumpv('coin') = current pop 0..amt */
  var RL = {}, BM = {};
  U.roll = function (key, target, rate) { var r = RL[key], dt = Kit.clamp(Kit.time - (r ? r.t : Kit.time), 0, .1); if (!r) r = RL[key] = { v: target, t: Kit.time }; r.t = Kit.time; var d = target - r.v; r.v = Math.abs(d) < .5 ? target : r.v + d * (1 - Math.exp(-(rate || 9) * dt)); return r.v; };
  U.bump = function (key, a) { BM[key] = { v: a == null ? .3 : a, t: Kit.time }; };
  U.bumpv = function (key) { var b = BM[key]; return b ? Math.max(0, b.v * (1 - (Kit.time - b.t) / .3)) : 0; };
  /* ---- modal & toast ---- */
  /* ui.modal({title,text,buttons:[{label,onClick,color,icon}],draw(ctx,x,y,w) , drawH, onClose}) ; buttons close the modal unless onClick returns false */
  U.modal = function (o) { o.t = 0; U.modals.push(o); Kit.audio && Kit.audio.sfx('whoosh', 1.4, .5); return o; };
  U.closeModal = function (m) { var i = U.modals.indexOf(m || U.modals[U.modals.length - 1]); if (i >= 0) { var mm = U.modals.splice(i, 1)[0]; mm.onClose && mm.onClose(); } };
  U.confirm = function (title, text, onYes, yesLabel) {
    U.modal({ title: title, text: text, buttons: [{ label: 'Cancel', color: '#8b8fa8' }, { label: yesLabel || 'OK', color: T().good, onClick: onYes }] });
  };
  /* toast(text, icon, {color,dur}): max 2 on screen, the rest queue in order */
  U.toast = function (text, icon, o) { o = o || {}; var q = { text: text, icon: icon, color: o.color, t: 0, dur: o.dur || 2.4 }; if (U.toasts.length < 2) U.toasts.push(q); else { U.tq.push(q); if (U.tq.length > 6) U.tq.shift(); } };
  function drawModal(ctx, m, w, h, dt, top) {
    m.t = Math.min(1, m.t + dt * 5); var t = T(), k = Kit.ease.backOut(m.t), pw = Math.min(w - 32, m.w || 400), pad = 22, tl = m.text ? U.wrap(ctx, m.text, pw - pad * 2, 19, 700) : [], th = tl.length * 25, bh = 54, btns = m.buttons || [], stack = btns.length > 2, bn = btns.length ? (stack ? btns.length : 1) : 0;
    var ph = pad + 44 + (m.text ? th + 12 : 0) + (m.drawH || 0) + (bn ? 16 + bn * (bh + 10) - 10 : 0) + pad, px = (w - pw) / 2, py = (h - ph) / 2; m.rect = { x: px, y: py, w: pw, h: ph };
    ctx.fillStyle = 'rgba(10,10,30,' + (.55 * k) + ')'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2); (U.panel9 || U.panel)(ctx, px, py, pw, ph, { r: 26 });
    U.text(ctx, m.title || '', w / 2, py + pad + 20, { size: 30, color: t.text, maxW: pw - pad * 2 - (m.closable ? 40 : 0) }); var y = py + pad + 52;
    for (var i = 0; i < tl.length; i++) U.text(ctx, tl[i], w / 2, y + 12 + i * 25, { size: 19, color: t.sub, weight: 700 }); if (m.text) y += th + 12;
    if (m.draw) { m.draw(ctx, px + pad, y, pw - pad * 2, dt); y += m.drawH || 0; } y += 16;
    var bw = stack ? pw - pad * 2 : (pw - pad * 2 - 12 * (btns.length - 1)) / btns.length;
    for (var j = 0; j < btns.length; j++) (function (b, j) {
      U.button(ctx, { id: (m.idp || 'modal') + j, x: px + pad + (stack ? 0 : j * (bw + 12)), y: y + (stack ? j * (bh + 10) : 0), w: bw, h: bh, label: b.label, icon: b.icon, color: b.color || t.accent, disabled: b.disabled, pulse: b.pulse,
        onClick: function () { if (!b.onClick || b.onClick() !== false) U.closeModal(m); } });
    })(btns[j], j);
    if (m.closable) U.button(ctx, { id: 'modalx', x: px + pw - 44, y: py + 8, w: 36, h: 36, icon: 'close', color: '#8b8fa8', onClick: function () { U.closeModal(m); } });
    ctx.restore();
  }
  U.drawModals = function (ctx, w, h, dt) {
    var ms = U.modals, i, q;
    for (i = 0; i < ms.length; i++) { U.blocked = i < ms.length - 1; drawModal(ctx, ms[i], w, h, dt, i === ms.length - 1); } U.blocked = false;
    for (q = U.toasts.length - 1; q >= 0; q--) { var ts = U.toasts[q]; ts.t += dt; if (ts.t > ts.dur) U.toasts.splice(q, 1); }
    while (U.toasts.length < 2 && U.tq.length) U.toasts.push(U.tq.shift());
    for (q = 0; q < U.toasts.length; q++) {
      var t2 = U.toasts[q], a = Math.min(1, t2.t / .25, (t2.dur - t2.t) / .3), tw = Math.min(w - 40, 340), ty = Kit.view.safe.t + 66 + q * 52 - (1 - Kit.ease.backOut(Math.min(1, t2.t / .3))) * 60;
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(20,20,40,.9)'; U.rr(ctx, (w - tw) / 2, ty, tw, 44, 22); ctx.fill();
      if (t2.color) { ctx.strokeStyle = t2.color; ctx.lineWidth = 2.5; U.rr(ctx, (w - tw) / 2, ty, tw, 44, 22); ctx.stroke(); }
      if (t2.icon) U.icon(ctx, t2.icon, (w - tw) / 2 + 26, ty + 22, 26, t2.color || '#ffc83d'); U.text(ctx, t2.text, w / 2 + (t2.icon ? 14 : 0), ty + 22, { size: 18, color: '#fff', maxW: tw - 76 - (t2.icon ? 8 : 0), ellipsis: true }); ctx.globalAlpha = 1;
    }
  };
})();
