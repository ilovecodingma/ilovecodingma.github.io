/* meta: onboarding, retention, settings, i18n, idle helpers, premium menu, premium audit. Loaded after boot.js, before game.js.
   Kit.t(key,{vars})  Kit.i18n.add('ko',{PLAY:'...'})  cfg.strings={en:{..},ko:{..}}   (language button appears in settings when 2+ languages)
   Kit.ui.settings()                      settings dialog: sound / music / vibration / language / reset
   Kit.tut.start(id, steps)               steps: {text, target:()=>rect|point, hand:'tap'|'drag', to:()=>point, until:()=>bool, event:'name', wait:s, auto:s, pos:'top'|'bottom', spot:true}; Kit.tut.fire('name'); persists, has Skip
   Kit.daily.popup()                      7-day streak calendar with coin fly (auto on menu from the 2nd visit)
   Kit.ach.banner(text,reward)  Kit.ach.unlock(id,text,reward)   achievement banner queue
   Kit.offline.init({rate:()=>perSec, cap:secs, eff:1, minAway:60}) ; Kit.offline.popup(onCollect) ; Kit.offline.simulate(secs)
   Kit.idle.cost(base,g,owned) .bulk(base,g,owned,n) .maxBuy(base,g,owned,budget)    Kit.dur(secs) -> '2h 5m'   Kit.eco.give(n,x,y) coins fly to the HUD then count up
   cfg.premium=true : animated title menu + strict audit (Kit.test.premium()) in kit_test */
(function () {
  'use strict';
  var U = Kit.ui, S = Kit.scenes, X = Kit.fx;
  function T() { return Kit.theme.c; }
  function M() { return Kit.save.d.meta; }
  /* ---------- i18n ---------- */
  var L = Kit.i18n = { lang: 'en', dict: { en: { 'PLAY': 'PLAY', 'Settings': 'Settings', 'Sound': 'Sound', 'Music': 'Music', 'Vibration': 'Vibration', 'Language': 'Language', 'Done': 'Done', 'Reset progress': 'Reset progress', 'Claim': 'Claim', 'Collect': 'Collect', 'Skip': 'Skip' } } };
  L.add = function (lang, d) { var o = L.dict[lang] = L.dict[lang] || {}; for (var k in d) o[k] = d[k]; };
  L.langs = function () { return Object.keys(L.dict); };
  L.set = function (lang) { if (!L.dict[lang]) lang = 'en'; L.lang = lang; Kit.save.d.settings.lang = lang; Kit.save.touch(); Kit.emit('lang', lang); };
  Kit.t = function (k, v) { var s = (L.dict[L.lang] && L.dict[L.lang][k]); if (s == null) s = (L.dict.en && L.dict.en[k]); if (s == null) s = k; if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; }); return s; };
  Kit.dur = function (s) { s = Math.max(0, Math.floor(s)); var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m ? m + 'm ' + (s % 60) + 's' : s + 's'; };
  /* ---------- idle helpers ---------- */
  Kit.idle = {
    cost: function (b, g, o) { return b * Math.pow(g, o); },
    bulk: function (b, g, o, n) { return g === 1 ? b * n : b * Math.pow(g, o) * (Math.pow(g, n) - 1) / (g - 1); },
    maxBuy: function (b, g, o, budget) { var c = b * Math.pow(g, o); if (budget < c) return 0; return g === 1 ? Math.floor(budget / b) : Math.max(0, Math.floor(Math.log(budget * (g - 1) / c + 1) / Math.log(g) + 1e-9)); }
  };
  Kit.eco.give = function (n, x, y, o) { o = o || {}; o.give = n; o.n = o.n || Math.min(14, Math.max(4, Math.ceil(Math.log10(n + 1) * 3))); X.coinFly(x == null ? Kit.view.w / 2 : x, y == null ? Kit.view.h / 2 : y, o); };
  var ob = X.burst, ofly = X.coinFly; X.nBurst = 0; X.nFly = 0; X.burst = function () { if (S.name === 'play') X.nBurst++; return ob.apply(X, arguments); }; X.coinFly = function () { X.nFly++; return ofly.apply(X, arguments); };
  /* ---------- settings dialog ---------- */
  U.settings = function () {
    var st = Kit.save.d.settings, rows = [['Sound', 'sound', function () { return st.sound; }, function (v) { Kit.audio.setSound(v); }], ['Music', 'music', function () { return st.music; }, function (v) { Kit.audio.setMusic(v); }], ['Vibration', 'phone', function () { return st.vibrate; }, function (v) { st.vibrate = v; Kit.save.touch(); Kit.vibrate(40); }]], rh = 50, multi = L.langs().length > 1;
    U.dialog({ title: Kit.t('Settings'), drawH: (rows.length + (multi ? 1 : 0)) * (rh + 8) + 56, idp: 'set',
      draw: function (ctx, x, y, w) {
        var t = T(); rows.forEach(function (r, i) { var yy = y + i * (rh + 8); U.icon(ctx, r[1], x + 20, yy + rh / 2, 30, t.accent); U.text(ctx, Kit.t(r[0]), x + 48, yy + rh / 2, { size: 21, align: 'left', color: t.text, maxW: w - 150 }); U.toggle(ctx, { id: 'tg_' + r[1], x: x + w - 78, y: yy + (rh - 34) / 2, w: 70, h: 34, on: r[2](), onChange: r[3] }); });
        var yy = y + rows.length * (rh + 8);
        if (multi) { U.text(ctx, Kit.t('Language'), x + 6, yy + rh / 2, { size: 21, align: 'left', color: t.text, maxW: w * .45 }); U.button(ctx, { id: 'lang', x: x + w - 130, y: yy + 5, w: 130, h: 40, label: L.lang.toUpperCase(), color: t.accent2, onClick: function () { var l = L.langs(); L.set(l[(l.indexOf(L.lang) + 1) % l.length]); } }); yy += rh + 8; }
        U.button(ctx, { id: 'reset', x: x, y: yy + 4, w: w, h: 44, label: Kit.t('Reset progress'), icon: 'restart', color: t.bad, onClick: function () { U.confirm('Reset progress?', 'All progress and unlocks will be erased.', function () { Kit.save.reset(); Kit.applyEquipped(); Kit.audio.refresh(); U.toast('Progress reset'); S.go('menu'); }, 'Reset'); } });
      }, buttons: [{ label: Kit.t('Done'), color: T().good }] });
  };
  /* ---------- tutorial / hand pointer ---------- */
  var TU = Kit.tut = { id: null, steps: null, i: -1, t: 0, st: null, ran: 0 };
  function hand(ctx, x, y, s, press) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.3); ctx.scale(s / 60 * (press ? .9 : 1), s / 60 * (press ? .9 : 1)); ctx.fillStyle = '#fff'; ctx.strokeStyle = T().ink; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    U.rr(ctx, -17, 24, 38, 34, 13); ctx.fill(); ctx.stroke(); U.rr(ctx, -24, 34, 14, 17, 7); ctx.fill(); ctx.stroke(); U.rr(ctx, -7.5, 0, 15, 40, 7.5); ctx.fill(); ctx.stroke(); U.rr(ctx, -9, 26, 20, 12, 6); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
  }
  function pt(f) { var r = typeof f === 'function' ? f() : f; if (!r) return null; return r.w != null ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r } : { x: r.x, y: r.y }; }
  TU.start = function (id, steps, o) { if (M().tut[id] && !(o && o.force)) return false; TU.id = id; TU.steps = steps; TU.i = -1; TU.ran++; next(); return true; };
  TU.active = function () { return !!TU.st; };
  function next() { TU.i++; TU.t = 0; TU.st = TU.steps && TU.steps[TU.i] || null; if (!TU.st) finish(); }
  function finish() { if (TU.id) { M().tut[TU.id] = 1; Kit.save.touch(); } TU.st = null; TU.steps = null; TU.id = null; }
  TU.fire = function (n) { if (TU.st && TU.st.event === n) next(); };
  TU.skip = function () { if (TU.st) finish(); };
  Kit.layers.under.push(function (ctx, w, h, dt) {
    var s = TU.st; if (!s || S.name !== 'play' && !s.anyScene) return; TU.t += dt; if (TU.t < (s.wait || 0)) return;
    if (s.until && s.until()) { next(); return; } if (s.auto && TU.t > (s.wait || 0) + s.auto) { next(); return; }
    var t = T(), k = Kit.ease.backOut(Math.min(1, (TU.t - (s.wait || 0)) * 3)), p = pt(s.target), tm = Kit.time;
    if (p && p.r && s.spot !== false) { var r = p.r, pad = 8; ctx.fillStyle = 'rgba(8,8,24,' + .5 * k + ')'; ctx.beginPath(); ctx.rect(0, 0, w, h); U.rr(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 16); ctx.fill('evenodd'); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .6 + Math.sin(tm * 6) * .3; ctx.lineWidth = 3; U.rr(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 16); ctx.stroke(); ctx.globalAlpha = 1; }
    if (p && s.hand) {
      var ph = tm * 1.5 % 1, hx = p.x, hy = p.y, q = s.to && pt(s.to);
      if (s.hand === 'drag' && q) { var e = Kit.ease.sineInOut(Math.min(1, ph * 1.4)); hx = p.x + (q.x - p.x) * e; hy = p.y + (q.y - p.y) * e; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.setLineDash([]); }
      else { var bob = Math.abs(Math.sin(tm * 4)) * 10; hy += bob; if (ph > .5) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - (ph - .5) * 2) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 10 + (ph - .5) * 60, 0, 6.3); ctx.stroke(); } }
      hand(ctx, hx + 4, hy + 2, 64 * k, ph < .5);
    }
    if (s.text) {
      var bw = Math.min(w - 36, 340), lines = U.wrap(ctx, s.text, bw - 36, 19, 800), bh = 24 + lines.length * 25 + 14, top = s.pos ? s.pos === 'top' : !(p && p.y < h * .5), by = top ? Kit.view.safe.t + 64 : h - Kit.view.safe.b - bh - 70;
      if (p && !s.pos) { by = p.y < h * .5 ? Math.min(h - bh - 30, p.y + 90) : Math.max(Kit.view.safe.t + 64, p.y - 100 - bh); }
      ctx.save(); ctx.translate(w / 2, by + bh / 2); ctx.scale(k, k); ctx.translate(-w / 2, -by - bh / 2); U.panel9(ctx, (w - bw) / 2, by, bw, bh, { r: 18 });
      for (var i = 0; i < lines.length; i++) U.text(ctx, lines[i], w / 2, by + 26 + i * 25, { size: 19, color: t.text, weight: 800 }); ctx.restore();
    }
    U.button(ctx, { id: 'tutskip', x: w - Kit.view.safe.r - 84, y: h - Kit.view.safe.b - 48, w: 72, h: 36, label: Kit.t('Skip'), color: '#8b8fa8', size: 16, onClick: function () { TU.skip(); } });
  });
  /* ---------- achievements banner ---------- */
  var AC = Kit.ach = { q: [], cur: null };
  AC.banner = function (text, reward) { AC.q.push({ text: text, reward: reward || 0, t: 0 }); };
  AC.unlock = function (id, text, reward) { var d = Kit.save.d.eco; if (d.ach[id]) return false; d.ach[id] = 1; if (reward) Kit.eco.add(reward); AC.banner(text, reward); Kit.save.touch(); return true; };
  Kit.layers.over.push(function (ctx, w, h, dt) {
    if (!AC.cur && AC.q.length) { AC.cur = AC.q.shift(); Kit.audio.sfx('unlock'); }
    var a = AC.cur; if (!a) return; a.t += dt; if (a.t > 3.2) { AC.cur = null; return; }
    var bw = Math.min(w - 30, 360), bh = 62, k = a.t < .4 ? Kit.ease.backOut(a.t / .4) : a.t > 2.8 ? 1 - (a.t - 2.8) / .4 : 1, x = (w - bw) / 2, y = Kit.view.safe.t + 8 - (1 - k) * (bh + 20), t = T();
    U.panel9(ctx, x, y, bw, bh, { r: 18, fill: t.panel2 }); U.icon(ctx, 'trophy', x + 36, y + bh / 2, 38, t.gold); U.text(ctx, 'ACHIEVEMENT', x + 66, y + 18, { size: 12, color: t.sub, align: 'left', weight: 900, maxW: bw - 80 }); U.text(ctx, a.text, x + 66, y + 40, { size: 19, color: t.text, align: 'left', maxW: bw - 150 - (a.reward ? 40 : 0), ellipsis: true });
    if (a.reward) { U.icon(ctx, 'coin', x + bw - 52, y + bh / 2, 24, t.gold); U.text(ctx, '+' + Kit.num(a.reward), x + bw - 36, y + bh / 2, { size: 16, color: t.text, align: 'left', maxW: 40 }); }
    if (a.t < .1 && !a.fx) { a.fx = 1; X.sparkle(w / 2, y + bh / 2, { n: 14 }); }
  });
  /* ---------- daily reward popup ---------- */
  var DY = Kit.daily = {};
  DY.claim = function (mult, bx, by) { var E = Kit.eco; if (!E.dailyReady()) return 0; var d = Kit.save.d.eco, list = E.dailyList(), s = E.dailyStreak(), amt = list[s % list.length] * (mult || 1); d.dstreak = s + 1; d.dlast = Kit.today(); Kit.save.touch(); E.give(amt, bx, by); Kit.audio.sfx('cash'); return amt; };
  DY.popup = function () {
    var E = Kit.eco; if (!E.dailyReady()) return false; var list = E.dailyList(), st = E.dailyStreak() % 7, claimed = false, t = T();
    var m = U.dialog({ title: 'Daily Reward', closable: true, drawH: 2 * 66 + 56, idp: 'daily',
      draw: function (ctx, x, y, w) {
        var cols = 4, cw = (w - 3 * 8) / cols, ch = 58, tm = Kit.time;
        for (var i = 0; i < 7; i++) {
          var cx = x + (i % cols) * (cw + 8), cy = y + Math.floor(i / cols) * (ch + 8), cur = i === st, done = i < st || (claimed && i === st);
          ctx.save(); if (cur && !claimed) { var s = 1 + Math.sin(tm * 6) * .045; ctx.translate(cx + cw / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-cx - cw / 2, -cy - ch / 2); }
          ctx.fillStyle = t.ink; U.rr(ctx, cx - 2, cy - 2, cw + 4, ch + 4, 12); ctx.fill(); ctx.fillStyle = done ? t.good : cur ? t.accent2 : t.panel2; U.rr(ctx, cx, cy, cw, ch, 10); ctx.fill();
          U.text(ctx, 'Day ' + (i + 1), cx + cw / 2, cy + 12, { size: 12, color: done || cur ? '#fff' : t.sub, weight: 900, maxW: cw - 6 });
          if (done) U.icon(ctx, 'check', cx + cw / 2, cy + 36, 26, '#fff'); else { U.icon(ctx, i === 6 ? 'gift' : 'coin', cx + 17, cy + 37, 22, i === 6 ? t.accent : t.gold); U.text(ctx, Kit.num(list[i % list.length]), cx + 32, cy + 38, { size: 16, color: cur ? '#fff' : t.text, align: 'left', maxW: cw - 38 }); }
          ctx.restore();
        }
        U.button(ctx, { id: 'dclaim', x: x, y: y + 2 * (ch + 8) + 2, w: w, h: 48, label: claimed ? 'Claimed' : Kit.t('Claim'), icon: claimed ? 'check' : 'gift', color: claimed ? '#8b8fa8' : t.good, disabled: claimed, pulse: !claimed,
          onClick: function () { var rc = U.rect('dclaim'); if (DY.claim(1, rc && rc.cx, rc && rc.cy)) { claimed = true; setTimeout(function () { U.closeModal(m); }, 1100); } } });
      }, buttons: [] });
    return true;
  };
  /* ---------- offline earnings ---------- */
  var O = Kit.offline = { o: null, pending: null };
  O.init = function (o) {
    O.o = o; var d = M(), now = Date.now();
    if (d.offAt && now > d.offAt) { var secs = Math.min(o.cap || 4 * 3600, (now - d.offAt) / 1000); if (secs >= (o.minAway == null ? 60 : o.minAway)) O.simulate(secs); }
    function stamp() { M().offAt = Date.now(); Kit.save.touch(); } stamp(); setInterval(stamp, 5000); document.addEventListener('visibilitychange', function () { if (document.hidden) stamp(); });
  };
  O.simulate = function (secs) { var amt = Math.floor(O.o.rate() * secs * (O.o.eff == null ? 1 : O.o.eff)); O.pending = amt > 0 ? { secs: secs, amt: amt } : null; return O.pending; };
  O.popup = function (onCollect) {
    var p = O.pending; if (!p) return false; O.pending = null; var done = false;
    function collect(mult) { if (done) return; done = true; var a = p.amt * mult; if (onCollect) onCollect(a, mult); else Kit.eco.give(a, Kit.view.w / 2, Kit.view.h * .55); Kit.audio.sfx('cash'); }
    U.dialog({ title: 'Welcome back!', closable: false, idp: 'off', text: 'While you were away (' + Kit.dur(p.secs) + ') you earned', drawH: 60,
      draw: function (ctx, x, y, w) { var t = T(), s = 1 + Math.sin(Kit.time * 5) * .03; ctx.save(); ctx.translate(x + w / 2, y + 30); ctx.scale(s, s); U.icon(ctx, 'coin', -60 - Math.min(40, String(Kit.num(p.amt)).length * 6), 0, 40, t.gold); U.text(ctx, '+' + Kit.num(p.amt), 8, 0, { size: 44, color: t.text, stroke: '#fff', maxW: w - 90 }); ctx.restore(); },
      buttons: [{ label: Kit.t('Collect'), icon: 'coin', color: T().good, onClick: function () { collect(1); } }, { label: 'x2', icon: 'video', color: T().gold, onClick: function () { Kit.platform.rewarded(function (ok) { collect(ok ? 2 : 1); }); } }] });
    return true;
  };
  /* ---------- premium title menu ---------- */
  function logo(ctx, text, cx, cy, size, maxW, tm, ent) {
    var t = T(), lines = U.wrap(ctx, text, maxW, size, 900); if (lines.length > 2) lines = [text];
    ctx.font = U.font(size, 900); var wmax = 0; lines.forEach(function (l) { wmax = Math.max(wmax, ctx.measureText(l).width); }); if (wmax > maxW) { size *= maxW / wmax; }
    var lh = size * 1.08, y0 = cy - (lines.length - 1) * lh / 2, gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxW * .6); gl.addColorStop(0, 'rgba(255,255,255,' + (.35 + Math.sin(tm * 2) * .08) * ent + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - maxW, cy - size * 2, maxW * 2, size * 4);
    ctx.font = U.font(size, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; var n = 0;
    lines.forEach(function (l, li) {
      var w = ctx.measureText(l).width, x = cx - w / 2, y = y0 + li * lh;
      for (var pass = 0; pass < 2; pass++) { var xx = x; for (var i = 0; i < l.length; i++) { var ch = l[i], cw = ctx.measureText(ch).width, k = Kit.ease.backOut(Kit.clamp(ent * 2.2 - (n + i) * .06, 0, 1)), oy = Math.sin(tm * 2.6 + (n + i) * .6) * size * .045, rot = Math.sin(tm * 1.7 + (n + i) * .8) * .05;
        ctx.save(); ctx.translate(xx + cw / 2, y + oy + (1 - k) * -size); ctx.rotate(rot); ctx.scale(k, k);
        if (pass === 0) { ctx.lineWidth = size * .26; ctx.strokeStyle = t.ink; ctx.strokeText(ch, 0, size * .07); ctx.fillStyle = Kit.color.shade(t.accent, -.35); ctx.fillText(ch, 0, size * .07); }
        else { ctx.lineWidth = size * .2; ctx.strokeStyle = t.ink; ctx.strokeText(ch, 0, 0); var g = ctx.createLinearGradient(0, -size * .5, 0, size * .5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, Kit.color.mix('#ffffff', t.accent2, .7)); ctx.fillStyle = g; ctx.fillText(ch, 0, 0); }
        ctx.restore(); xx += cw; } }
      n += l.length;
    });
    return lines.length * lh;
  }
  var mt = 0;
  S.premiumMenu = {
    enter: function () { mt = 0; Kit.platform.gameplayStop(); var c = Kit.cfg; if (c.menuMusic !== false) Kit.audio.play(c.menuMusic || (c.music && c.music.song) || 'cozy', 1.2); else Kit.audio.music(false);
      if (!this.shown) { this.shown = 1; var m = M(); setTimeout(function () { if (S.name !== 'menu' || U.modals.length) return; if (Kit.offline.pending) Kit.offline.popup(c.onOffline); else if (m.visits > 1 && Kit.eco.dailyReady() && c.dailyPopup !== false) Kit.daily.popup(); }, 700); } },
    update: function (dt) { mt += dt; if (Math.random() < dt * 3) X.sparkle(Math.random() * Kit.view.w, Kit.view.h * (.15 + Math.random() * .5), { n: 3, size: 4 }); },
    render: function (ctx, w, h) {
      var t = T(), sf = Kit.view.safe, c = Kit.cfg, land = h < 500, d = Kit.save.d, ent = Math.min(1, mt / 1.1), e2 = function (o) { return Kit.ease.backOut(Kit.clamp((mt - o) * 2.2, 0, 1)); };
      U.coinBadge(ctx, sf.l + 12, sf.t + 12, 120, 38);
      U.button(ctx, { id: 'sound', x: w - sf.r - 60, y: sf.t + 10, w: 48, h: 48, icon: d.settings.sound ? 'sound' : 'mute', color: t.accent2, onClick: function () { Kit.audio.setSound(!d.settings.sound); Kit.audio.sfx('toggle'); } });
      var lx = land ? w * .27 : w / 2, ty = land ? h * .3 : h * .19, tw = land ? w * .5 - 30 : w - 36, fs = Math.min(land ? 52 : 62, w / 7.5), lhh = logo(ctx, c.title, lx, ty, fs, tw, mt, ent);
      var tg = U.text(ctx, c.tagline || '', lx, ty + lhh / 2 + (land ? 22 : 30), { size: land ? 17 : 20, color: t.text, maxW: tw, weight: 800 });
      if (c.menuArt) { var ar = land ? { x: w * .04, y: ty + lhh / 2 + 44, w: w * .46, h: h - ty - lhh / 2 - 60 } : { x: w * .06, y: ty + lhh / 2 + 56, w: w * .88, h: h * .62 - ty - lhh / 2 - 56 }; if (ar.h > 40) { ctx.save(); ctx.globalAlpha = e2(.3); c.menuArt(ctx, ar.x, ar.y, ar.w, ar.h, mt); ctx.restore(); } }
      var bw = land ? Math.min(300, w * .44) : Math.min(320, w - 60), bx = land ? w * .52 + (w * .44 - bw) / 2 : (w - bw) / 2, by = land ? h * .26 : h * .66, sub = c.playSub ? c.playSub() : (c.levels ? 'Level ' + Math.min(d.unlocked, c.levels) : (d.best ? 'Best ' + Kit.num(d.best) : '')), k = e2(.45);
      ctx.save(); ctx.translate(bx + bw / 2, by + 38); ctx.scale(k, k); ctx.translate(-bx - bw / 2, -by - 38);
      U.button(ctx, { id: 'play', x: bx, y: by, w: bw, h: 78, label: Kit.t('PLAY'), sub: sub, icon: 'play', color: t.good, pulse: true, size: 36, onClick: function () { Kit.audio.sfx('powerup', 1, .6); S.go('play', c.levels ? { level: Math.min(d.unlocked, c.levels) } : {}); } }); ctx.restore();
      var btns = []; if (c.levels) btns.push(['levels', 'grid', 'Levels']); if (c.shop && c.shop.length) btns.push(['shop', 'shop', 'Shop']); btns.push(['quests', 'trophy', 'Quests']); btns.push(['settings', 'gear', 'Settings']);
      var n = btns.length, gap = 12, sz = Math.min(66, (bw - gap * (n - 1)) / n), row = bx + (bw - (sz * n + gap * (n - 1))) / 2, ry = by + 78 + 30;
      btns.forEach(function (b, i) { var x = row + i * (sz + gap), kk = e2(.6 + i * .08), cl = Kit.eco.claimable();
        ctx.save(); ctx.translate(x + sz / 2, ry + sz / 2); ctx.scale(kk, kk); ctx.translate(-x - sz / 2, -ry - sz / 2);
        U.button(ctx, { id: b[0], x: x, y: ry, w: sz, h: sz, icon: b[1], color: t.accent2, badge: b[0] === 'quests' && cl ? cl : 0, onClick: function () { if (b[0] === 'settings') U.settings(); else S.go(b[0]); } });
        U.text(ctx, Kit.t(b[2]), x + sz / 2, ry + sz + 20, { size: 14, color: t.text, maxW: sz + gap, weight: 800 }); ctx.restore(); });
    },
    key: function (c) { if (c === 'Enter' || c === 'Space') U.press('play'); }
  };
  /* ---------- premium audit ---------- */
  function installTest() { Kit.test.premium = function () {
    var c = Kit.cfg, A = Kit.audio, pal = (c.shop || []).filter(function (s) { return s.palette; }).length, items = [];
    function chk(id, ok, msg) { items.push({ id: id, ok: !!ok, msg: msg }); }
    chk('kit2', parseFloat(Kit.v) >= 2, 'Kit v2 (' + Kit.v + ')'); chk('first-click', !!U.rect('play') || S.name !== 'menu', 'PLAY visible on first screen (1 click to gameplay)');
    chk('palettes', pal >= 4 || (c.shop || []).length >= 8, 'shop >= 8 items or >= 4 palettes (' + (c.shop || []).length + '/' + pal + ')'); chk('quests', (c.missions || []).length >= 4 && (c.achievements || []).length >= 3, 'missions >= 4 and achievements >= 3');
    chk('tutorial', TU.ran > 0 || c.tutorial === false, 'onboarding ran in play (Kit.tut.start)'); chk('music', !!(A.song || c.music || c.menuMusic !== false), 'music loop defined');
    chk('sfx', Object.keys(A.used).length >= 6, 'distinct sfx used >= 6 (' + Object.keys(A.used).length + ')'); chk('particles', X.nBurst > 0, 'particles used'); chk('sprites', Kit.sprite.count > 0 || Kit.sprite.bytes > 0 || c.sprites === false, 'art pre-rendered via Kit.sprite');
    chk('juice', X.nFly > 0 || c.genre !== 'idle', 'coin fly to HUD used (idle/tycoon)'); chk('overflow', !(Kit.overflowNow || U.overflowLog.length), 'no text overflow'); chk('errors', !Kit.errors.length, 'no runtime errors');
    chk('numfmt', c.numfmt !== false, 'big numbers use Kit.num'); var ok = items.filter(function (i) { return i.ok; }).length; return { ok: ok, total: items.length, items: items, failed: items.filter(function (i) { return !i.ok; }).map(function (i) { return i.id + ': ' + i.msg; }) };
  }; }
  /* ---------- boot wrapper ---------- */
  var base = Kit.boot;
  Kit.boot = function (cfg) {
    if (cfg.strings) for (var l in cfg.strings) L.add(l, cfg.strings[l]);
    base(cfg); installTest(); var m = M(); m.visits++; Kit.save.touch();
    var want = Kit.save.d.settings.lang || ((navigator.language || 'en').slice(0, 2)); L.lang = L.dict[want] ? want : 'en';
    if (cfg.premium) S.register('menu', S.premiumMenu);
    if (cfg.offline) Kit.offline.init(cfg.offline);
  };
})();
