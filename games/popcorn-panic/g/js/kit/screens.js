/* Built-in screens: menu, levels, shop, quests, settings. Driven by Kit.cfg (see boot.js). */
(function () {
  'use strict';
  var S = Kit.scenes, U = Kit.ui;
  function T() { return Kit.theme.c; }
  function play() { var a = Kit.cfg.levels ? { level: Math.min(Kit.save.d.unlocked, Kit.cfg.levels) } : {}; S.go('play', a); }
  /* ---------- menu ---------- */
  S.register('menu', {
    enter: function () { this.t = 0; Kit.audio.music(false); Kit.platform.gameplayStop(); },
    update: function (dt) { this.t += dt; },
    render: function (ctx, w, h) {
      var t = T(), sf = Kit.view.safe, c = Kit.cfg, land = h < 500, d = Kit.save.d, tt = this.t, ent = Kit.ease.backOut(Math.min(1, tt * 2));
      var sx = d.settings.sound;
      U.coinBadge(ctx, sf.l + 12, sf.t + 12, 112, 38);
      U.button(ctx, { id: 'sound', x: w - sf.r - 60, y: sf.t + 10, w: 48, h: 48, icon: sx ? 'sound' : 'mute', color: t.accent2, onClick: function () { Kit.audio.setSound(!d.settings.sound); Kit.audio.sfx('click'); } });
      var lx = land ? w * .27 : w / 2, ty = land ? h * .34 : h * .2, tw = land ? w * .5 - 30 : w - 40;
      ctx.save(); ctx.translate(lx, ty); ctx.scale(ent, ent); ctx.rotate(Math.sin(tt * 1.6) * .015);
      var lines = U.wrap(ctx, c.title, tw, Math.min(land ? 46 : 54, w / 8), 900), fs = Math.min(land ? 46 : 54, w / 8);
      if (lines.length > 2) lines = [c.title];
      for (var i = 0; i < lines.length; i++) U.text(ctx, lines[i], 0, (i - (lines.length - 1) / 2) * fs * 1.08, { size: fs, color: '#fff', stroke: t.ink, maxW: tw, weight: 900 });
      ctx.restore();
      U.text(ctx, c.tagline || '', lx, ty + (lines.length + 1) * fs * .6 + 10, { size: land ? 17 : 20, color: t.text, maxW: tw, weight: 700 });
      if (c.menuArt) { var ar = land ? { x: w * .04, y: ty + 70, w: w * .46, h: h - ty - 90 } : { x: w * .08, y: ty + fs * 1.6 + 40, w: w * .84, h: h * .6 - ty - fs * 1.6 - 40 }; if (ar.h > 40) c.menuArt(ctx, ar.x, ar.y, ar.w, ar.h, tt); }
      var bx = land ? w * .52 + (w * .44 - Math.min(300, w * .44)) / 2 : (w - Math.min(300, w - 60)) / 2, bw = land ? Math.min(300, w * .44) : Math.min(300, w - 60), by = land ? h * .26 : h * .64, sub = c.levels ? 'Level ' + Math.min(d.unlocked, c.levels) : (d.best ? 'Best ' + Kit.fmt(d.best) : '');
      U.button(ctx, { id: 'play', x: bx, y: by, w: bw, h: 76, label: 'PLAY', sub: sub, icon: 'play', color: t.good, pulse: true, size: 34, onClick: play });
      var btns = []; if (c.levels) btns.push(['levels', 'grid', 'Levels']); if (c.shop && c.shop.length) btns.push(['shop', 'shop', 'Shop']); btns.push(['quests', 'trophy', 'Quests']); btns.push(['settings', 'gear', 'Settings']);
      var n = btns.length, gap = 10, sz = Math.min(64, (bw - gap * (n - 1)) / n), row = bx + (bw - (sz * n + gap * (n - 1))) / 2, ry = by + 76 + 28;
      for (i = 0; i < n; i++) (function (b, x) { U.button(ctx, { id: b[0], x: x, y: ry, w: sz, h: sz, icon: b[1], color: t.accent2, badge: b[0] === 'quests' && Kit.eco.claimable() ? Kit.eco.claimable() : 0, onClick: function () { S.go(b[0]); } }); U.text(ctx, b[2], x + sz / 2, ry + sz + 20, { size: 14, color: t.text, maxW: sz + gap, weight: 800 }); })(btns[i], row + i * (sz + gap));
    },
    key: function (c) { if (c === 'Enter' || c === 'Space') play(); }
  });
  /* ---------- levels ---------- */
  var lvPage = -1;
  S.register('levels', {
    enter: function () { lvPage = -1; },
    render: function (ctx, w, h) {
      var t = T(), n = Kit.cfg.levels, d = Kit.save.d, sf = Kit.view.safe; S.header(ctx, 'Levels', w);
      var top = sf.t + 76, bot = sf.b + 60, aw = w - sf.l - sf.r - 24, ah = h - top - bot, cols = Math.max(3, Math.min(8, Math.floor(aw / 84))), cell = Math.min(96, aw / cols - 10, 100), rows = Math.max(1, Math.floor(ah / (cell + 10)));
      var per = cols * rows, pages = Math.ceil(n / per); if (lvPage < 0) lvPage = Math.min(pages - 1, Math.floor((Math.min(d.unlocked, n) - 1) / per));
      var gw = cols * (cell + 10) - 10, gx = (w - gw) / 2, gy = top + (ah - (rows * (cell + 10) - 10)) / 2;
      for (var i = 0; i < per; i++) {
        var lv = lvPage * per + i + 1; if (lv > n) break; var x = gx + (i % cols) * (cell + 10), y = gy + Math.floor(i / cols) * (cell + 10), ok = lv <= d.unlocked, st = d.lv[lv] || 0;
        (function (lv) { U.button(ctx, { id: 'lv' + lv, x: x, y: y, w: cell, h: cell, label: ok ? String(lv) : '', icon: ok ? null : 'lock', color: ok ? (st ? t.good : t.accent) : '#9aa0b5', size: cell * .36, disabled: !ok, onClick: function () { S.go('play', { level: lv }); } }); })(lv);
        if (ok) for (var s = 0; s < 3; s++) U.icon(ctx, 'star', x + cell / 2 + (s - 1) * cell * .24, y + cell * .8, cell * .2, s < st ? '#ffe066' : 'rgba(0,0,0,.28)');
      }
      if (pages > 1) {
        U.button(ctx, { id: 'prev', x: w / 2 - 110, y: h - sf.b - 56, w: 56, h: 44, icon: 'left', color: t.accent2, disabled: lvPage <= 0, onClick: function () { lvPage--; } });
        U.text(ctx, (lvPage + 1) + ' / ' + pages, w / 2, h - sf.b - 34, { size: 20, color: t.text });
        U.button(ctx, { id: 'next', x: w / 2 + 54, y: h - sf.b - 56, w: 56, h: 44, icon: 'right', color: t.accent2, disabled: lvPage >= pages - 1, onClick: function () { lvPage++; } });
      }
    },
    swipe: function (d) { if (d === 'left') lvPage++; else if (d === 'right') lvPage = Math.max(0, lvPage - 1); }
  });
  /* ---------- shop ---------- */
  var shopSc = S.scroller();
  function owned(it) { return !it.price || Kit.eco.has(it.id); }
  function applyItem(it) { var slot = it.slot || (it.palette ? 'theme' : 'skin'); Kit.eco.equip(slot, it.id); if (it.palette) Kit.theme.set(it.palette); }
  Kit.applyEquipped = function () { var th = Kit.eco.equipped('theme'), it = (Kit.cfg.shop || []).filter(function (x) { return x.id === th; })[0]; Kit.theme.set(it && it.palette ? it.palette : Kit.cfg.palette || 'sunset'); };
  S.register('shop', {
    enter: function () { shopSc.off = 0; },
    render: function (ctx, w, h) {
      var t = T(), sf = Kit.view.safe, items = Kit.cfg.shop, d = Kit.save.d; S.header(ctx, 'Shop', w);
      var top = sf.t + 70, bot = sf.b + 72, r = { x: sf.l + 8, y: top, w: w - sf.l - sf.r - 16, h: h - top - bot }, cols = Math.max(2, Math.min(4, Math.floor(r.w / 170))), cw = (r.w - 16 - (cols - 1) * 12) / cols, ch = 190, rows = Math.ceil(items.length / cols);
      var y0 = shopSc.begin(ctx, r, rows * (ch + 12) + 8);
      for (var i = 0; i < items.length; i++) (function (it) {
        var x = r.x + 8 + (i % cols) * (cw + 12), y = y0 + 4 + Math.floor(i / cols) * (ch + 12); if (y > r.y + r.h || y + ch < r.y) return;
        var own = owned(it), eq = Kit.eco.equipped(it.slot || (it.palette ? 'theme' : 'skin')) === it.id || (!Kit.eco.equipped(it.slot || (it.palette ? 'theme' : 'skin')) && it.def);
        U.panel(ctx, x, y, cw, ch, { r: 20, stroke: eq ? t.good : null });
        var pv = { x: x + 12, y: y + 12, w: cw - 24, h: 76 };
        if (it.palette) { var pal = Kit.theme.palettes[it.palette]; var gg = ctx.createLinearGradient(0, pv.y, 0, pv.y + pv.h); gg.addColorStop(0, pal.bg1); gg.addColorStop(1, pal.bg2); ctx.fillStyle = gg; U.rr(ctx, pv.x, pv.y, pv.w, pv.h, 14); ctx.fill(); for (var k = 0; k < 4; k++) { ctx.fillStyle = pal.tiles[k]; U.rr(ctx, pv.x + 10 + k * (pv.w - 20) / 4, pv.y + pv.h / 2 - 12, (pv.w - 20) / 4 - 6, 24, 7); ctx.fill(); } }
        else { ctx.fillStyle = t.panel2; U.rr(ctx, pv.x, pv.y, pv.w, pv.h, 14); ctx.fill(); if (it.draw) it.draw(ctx, pv.x + pv.w / 2, pv.y + pv.h / 2, Math.min(pv.h - 12, 64)); else { ctx.fillStyle = it.color || t.accent; ctx.beginPath(); ctx.arc(pv.x + pv.w / 2, pv.y + pv.h / 2, 26, 0, 6.3); ctx.fill(); } }
        U.text(ctx, it.name, x + cw / 2, y + 108, { size: 19, color: t.text, maxW: cw - 20 });
        var can = d.eco.coins >= it.price;
        if (own) U.button(ctx, { id: 'item_' + it.id, x: x + 12, y: y + ch - 56, w: cw - 24, h: 44, label: eq ? 'Equipped' : 'Equip', icon: eq ? 'check' : null, color: eq ? '#8b8fa8' : t.good, disabled: eq, onClick: function () { applyItem(it); Kit.audio.sfx('coin'); } });
        else U.button(ctx, { id: 'item_' + it.id, x: x + 12, y: y + ch - 56, w: cw - 24, h: 44, label: Kit.fmt(it.price), icon: 'coin', color: can ? t.accent : '#a9a9b5', onClick: function () { if (Kit.eco.spend(it.price)) { Kit.eco.unlock(it.id); applyItem(it); Kit.audio.sfx('win'); Kit.fx.burst(x + cw / 2, y + 50, { n: 20, colors: t.tiles, shape: 'star' }); } else { Kit.audio.sfx('error'); U.toast('Not enough coins', 'coin'); } } });
      })(items[i]);
      shopSc.end(ctx);
      U.button(ctx, { id: 'freecoins', x: w / 2 - 130, y: h - sf.b - 60, w: 260, h: 50, label: '+50 coins', icon: 'video', color: t.gold, textColor: '#5a3d00', onClick: function () { Kit.platform.rewarded(function (ok) { if (ok) { Kit.eco.add(50); Kit.audio.sfx('coin'); U.toast('+50 coins', 'coin'); } }); } });
    },
    drag: function (x, y, dx, dy) { shopSc.drag(x, y, dx, dy); }
  });
  /* ---------- quests (daily reward, missions, achievements) ---------- */
  var qSc = S.scroller(), qtab = 0;
  S.register('quests', {
    enter: function () { qSc.off = 0; qtab = 0; },
    render: function (ctx, w, h) {
      var t = T(), sf = Kit.view.safe; S.header(ctx, 'Quests', w); var tw = Math.min(150, (w - 40) / 2), ty = sf.t + 68;
      ['Daily', 'Awards'].forEach(function (nm, i) { U.button(ctx, { id: 'tab' + i, x: w / 2 - tw - 4 + i * (tw + 8), y: ty, w: tw, h: 40, label: nm, color: qtab === i ? t.accent : '#9aa0b5', onClick: function () { qtab = i; qSc.off = 0; } }); });
      var top = ty + 52, r = { x: sf.l + 10, y: top, w: w - sf.l - sf.r - 20, h: h - top - sf.b - 10 }, y = qSc.begin(ctx, r, qtab === 0 ? 400 : Kit.eco.achievements().length * 70 + 10) + 4, rw = Math.min(r.w - 8, 520), rx = r.x + (r.w - rw) / 2;
      if (qtab === 0) {
        U.panel(ctx, rx, y, rw, 170, { r: 22 }); U.text(ctx, 'Daily reward', rx + 18, y + 24, { size: 21, align: 'left', color: t.text, maxW: rw * .5 });
        var list = Kit.eco.dailyList(), st = Kit.eco.dailyStreak(), ready = Kit.eco.dailyReady(), cw = (rw - 36 - 6 * 6) / 7;
        for (var i = 0; i < 7; i++) { var cx = rx + 18 + i * (cw + 6), cur = i === st % 7, done = ready ? (st % 7 > i) : (st % 7 > i || (st % 7 === 0 && i < 7 && st > 0)); ctx.fillStyle = cur && ready ? t.accent : done ? t.good : t.panel2; U.rr(ctx, cx, y + 44, cw, 56, 10); ctx.fill(); U.text(ctx, String(list[i % list.length]), cx + cw / 2, y + 80, { size: 15, color: (cur && ready) || done ? '#fff' : t.text, maxW: cw - 4 }); U.icon(ctx, done ? 'check' : 'coin', cx + cw / 2, y + 60, 16, done ? '#fff' : t.gold); }
        U.button(ctx, { id: 'daily', x: rx + 18, y: y + 112, w: rw - 36, h: 44, label: ready ? 'Claim' : 'Come back tomorrow', icon: ready ? 'gift' : null, color: t.good, disabled: !ready, pulse: ready, onClick: function () { var a = Kit.eco.claimDaily(); if (a) { U.toast('+' + a + ' coins', 'gift'); Kit.fx.burst(w / 2, y + 140, { n: 26, colors: t.tiles, shape: 'star' }); } } });
        y += 186; var ms = Kit.eco.missions(); U.text(ctx, 'Today\'s quests', rx + 6, y + 12, { size: 20, align: 'left', color: t.text }); y += 30;
        ms.forEach(function (m) { U.panel(ctx, rx, y, rw, 62, { r: 16 }); U.text(ctx, m.text || '', rx + 16, y + 22, { size: 18, align: 'left', color: t.text, maxW: rw - 150 }); U.bar(ctx, rx + 16, y + 38, rw - 190, 12, m.p / m.goal, t.good); U.text(ctx, m.p + '/' + m.goal, rx + rw - 166, y + 44, { size: 13, color: t.sub, align: 'left', weight: 700, maxW: 50 });
          U.button(ctx, { id: 'claim_' + m.id, x: rx + rw - 108, y: y + 10, w: 96, h: 42, label: m.claimed ? 'Done' : String(m.reward), icon: m.claimed ? null : 'coin', color: m.done && !m.claimed ? t.good : '#a9a9b5', disabled: !m.done || m.claimed, onClick: function () { Kit.eco.claimMission(m.id); } }); y += 70; });
      } else Kit.eco.achievements().forEach(function (a) { U.panel(ctx, rx, y, rw, 62, { r: 16 }); U.icon(ctx, a.done ? 'trophy' : 'lock', rx + 34, y + 31, 30, a.done ? t.gold : '#a9a9b5'); U.text(ctx, a.text, rx + 66, y + 22, { size: 18, align: 'left', color: t.text, maxW: rw - 170 }); U.bar(ctx, rx + 66, y + 38, rw - 170, 12, a.p / a.goal, t.accent2); U.text(ctx, Kit.fmt(a.p) + '/' + Kit.fmt(a.goal), rx + rw - 90, y + 44, { size: 13, color: t.sub, align: 'left', weight: 700, maxW: 80 }); U.icon(ctx, 'coin', rx + rw - 90, y + 20, 20, t.gold); U.text(ctx, String(a.reward), rx + rw - 74, y + 20, { size: 16, color: t.text, align: 'left' }); y += 70; });
      qSc.end(ctx);
    },
    drag: function (x, y, dx, dy) { qSc.drag(x, y, dx, dy); }
  });
  /* ---------- settings ---------- */
  S.register('settings', {
    render: function (ctx, w, h) {
      var t = T(), sf = Kit.view.safe, st = Kit.save.d.settings; S.header(ctx, 'Settings', w); var rw = Math.min(w - 32, 440), rx = (w - rw) / 2, y = sf.t + 78, rh = h < 480 ? 50 : 62;
      var rows = [['Sound effects', 'sound', st.sound, function () { Kit.audio.setSound(!st.sound); }], ['Music', 'music', st.music, function () { Kit.audio.setMusic(!st.music); if (st.music && Kit.cfg.music) { } }], ['Vibration', 'phone', st.vibrate, function () { st.vibrate = !st.vibrate; Kit.save.touch(); Kit.vibrate(40); }]];
      rows.forEach(function (r, i) { var yy = y + i * (rh + 8); U.panel(ctx, rx, yy, rw, rh, { r: 18 }); U.icon(ctx, r[1], rx + 34, yy + rh / 2, 30, t.accent); U.text(ctx, r[0], rx + 66, yy + rh / 2, { size: 21, align: 'left', color: t.text, maxW: rw - 190 });
        U.button(ctx, { id: 'tg_' + r[1], x: rx + rw - 108, y: yy + (rh - 40) / 2, w: 96, h: 40, label: r[2] ? 'ON' : 'OFF', color: r[2] ? t.good : '#a9a9b5', onClick: function () { r[3](); } }); });
      var by = y + 3 * (rh + 8) + 8;
      U.button(ctx, { id: 'reset', x: rx, y: by, w: rw, h: 50, label: 'Reset progress', icon: 'restart', color: t.bad, onClick: function () { U.confirm('Reset progress?', 'All levels, coins and unlocks will be erased.', function () { Kit.save.reset(); Kit.applyEquipped(); Kit.audio.refresh(); U.toast('Progress reset'); }, 'Reset'); } });
      U.text(ctx, Kit.cfg.title + '  v' + (Kit.cfg.version || '1.0'), w / 2, Math.min(h - sf.b - 16, by + 84), { size: 14, color: t.sub, weight: 700, maxW: rw });
    }
  });
})();
