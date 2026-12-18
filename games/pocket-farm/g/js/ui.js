/* ui.js - panels (cart, orders, kitchen, barn, helpers, festival, trophies, settings) and dialogs (daily, offline, confirm). */
(function () {
  'use strict';
  var PF = window.PF, FX = PF.fx, A = window.ART, CR = PF.CR, AR = PF.AREAS, UI = PF.UI = {}, S, O = '#4a2c1a';
  var BTN = [], panel = null, dialogs = [], queue = [], CH = {}, dailyShown = false, sessionStart = Date.now();
  var txt, plate, stitchRR, btn, icon, itemIcon, ease, spring;
  function bind() { txt = PF.txt; plate = PF.plate; stitchRR = PF.stitchRR; btn = PF.btn; icon = PF.icon; itemIcon = PF.itemIcon; ease = PF.ease; spring = PF.spring; }
  function now() { return G.now(); }
  var COL = { helpers: '#ff9a1e', cart: '#2fbf5a', orders: '#a070e0', kitchen: '#e8708a', barn: '#e8883a', festival: '#f0a81c', trophies: '#4fa0e8', settings: '#7b8794' };
  var TITLE = { helpers: 'Helpers & Upgrades', cart: 'Seed Cart', orders: 'Order Board', kitchen: 'Kitchen', barn: 'Barn & Pantry', festival: 'Harvest Festival', trophies: 'Trophies', settings: 'Settings' };
  var ICON = { helpers: 'helper', cart: 'cart', orders: 'orders', kitchen: 'kitchen', barn: 'barn', festival: 'sun', trophies: 'trophy', settings: 'gear' };

  UI.blocking = function () { return !!(panel || dialogs.length); };
  UI.open = function (id) { bind(); S = G.save; if (panel && panel.id === id) return; panel = { id: id, t: 0 }; G.scr['s_' + id] = 0; CH[id] = 0; if (id === 'cart') S.cart.seen = true; G.sfx('pop'); };
  UI.close = function () { panel = null; G.sfx('click'); };
  UI.dialog = function (o) { o.t = 0; if (UI._intro) queue.push(o); else { dialogs.push(o); G.sfx('pop'); } };
  UI.closeDialog = function () { dialogs.shift(); };
  UI.afterTitle = function () { UI._intro = false; var q = queue.splice(0); q.forEach(function (o) { o.t = 0; dialogs.push(o); }); if (q.length) G.sfx('pop'); };
  UI._intro = true;
  UI.update = function (dt) {
    S = G.save; if (panel) panel.t += dt; if (dialogs[0]) dialogs[0].t += dt;
    if (!dailyShown && !UI._intro && S.tut >= 3 && !dialogs.length && !panel && !FX.banners.length && PF.dailyState().can) { dailyShown = true; UI.daily(); }
  };

  /* ---------- row helpers ---------- */
  function card(x, y, w, h, fill) { plate(x, y, w, h, 12, fill || '#fff8e8'); stitchRR(x + 4, y + 4, w - 8, h - 8, 9, 'rgba(120,80,30,0.22)', 1.3); }
  function logB(label, r, dis) { var oy = G.curList ? G.scr[G.curList.id] : 0; BTN.push({ label: label, x: r.x, y: r.y - oy, w: r.w, h: r.h, dis: !!dis }); }
  function priceBtn(r, cost, can, fn, cur) {
    logB('$' + cost, r, !can);
    var b = btn(r, can ? '#2fbf5a' : '#b8a888', fn, { onDis: null }); icon(cur === 'sun' ? 'sun' : 'coin', b.x + 14, b.y + b.h / 2, 16);
    G.text(cur === 'sun' ? '' + cost : G.fmt(cost), b.x + 24, b.y + b.h / 2, { size: Math.min(14, r.h * 0.4), color: '#fff', stroke: O, sw: 3, maxW: r.w - 30 }); return b;
  }
  function labelBtn(r, col, label, fn, o) { o = o || {}; logB(label, r, o.dis); var b = btn(r, col, fn, o); txt(label, b.x + b.w / 2, b.y + b.h / 2 + 1, o.size || 13, '#fff', 'center', { maxW: b.w - 8 }); return b; }
  function sheetRect() { var W = G.W, H = G.H; if (G.portrait) return { x: 8, y: 30, w: W - 16, h: H - 44 }; var w = Math.min(W - 24, 660); return { x: (W - w) / 2, y: 8, w: w, h: H - 16 }; }
  function scrollList(id, r, fn) {
    var ch = CH[id] || r.h; G.listBegin('s_' + id, r.x, r.y, r.w, r.h, ch); var h = fn(r.x + 4, r.y + 4, r.w - 12); G.listEnd(); CH[id] = h + 10;
  }
  function section(x, y, w, label) { txt(label, x + 4, y + 10, 14, '#fff8e0', 'left', { sw: 3 }); return 24; }
  function bar(x, y, w, h, p, col) { G.fillRR(x, y, w, h, h / 2, '#e0d0a8', O, 2); if (p > 0) G.fillRR(x + 1, y + 1, Math.max(h - 2, (w - 2) * Math.min(1, p)), h - 2, (h - 2) / 2, G.lg(0, y, 0, y + h, [G.shade(col || '#6bbf4a', 0.3), col || '#3fa83a'])); }
  function chipItem(id, x, y, have, need, s) {
    var ok = have >= need; G.fillRR(x, y, s, s + 14, 8, ok ? 'rgba(120,220,120,0.25)' : 'rgba(255,255,255,0.5)', ok ? '#2fbf5a' : 'rgba(74,44,26,0.4)', 2); itemIcon(id, x + s / 2, y + s * 0.48, s * 0.74);
    G.text(G.fmt(Math.min(have, 99999)) + '/' + need, x + s / 2, y + s + 6, { size: 9.5, align: 'center', color: ok ? '#1f8a3a' : '#b8402a', stroke: null, maxW: s });
  }

  /* ---------- panel contents ---------- */
  function drawHelpers(r) {
    scrollList('helpers', r, function (x, y, w) {
      var y0 = y;
      PF.UP.forEach(function (u) {
        var lv = S[u.id], max = lv >= u.max, cost = PF.upCost(u), can = !max && S.cash >= cost, h = 64; card(x, y, w, h, can ? '#fff8dc' : '#f4ead0');
        icon(u.icon, x + 32, y + h / 2, 42); G.text(u.n, x + 62, y + 20, { size: 14, color: O, stroke: null, maxW: w - 62 - 130 }); G.text('Lv ' + lv + (u.max ? '/' + u.max : ''), x + 62, y + 38, { size: 11, color: '#c8801c', stroke: null });
        G.text(u.sub(lv, PF.calcObj), x + 62, y + 53, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 62 - 130 });
        var br = { x: x + w - 118, y: y + 12, w: 106, h: h - 24 };
        if (max) { labelBtn(br, '#a89c88', 'MAX', function () {}, { dis: true }); } else priceBtn(br, cost, can, function () { PF.buyUp(u, { x: br.x + 50, y: br.y + 10 }); });
        y += h + 6;
      });
      return y - y0;
    });
  }
  function drawCart(r) {
    var n = now(), left = Math.max(0, (S.cart.at - n) / 1000);
    G.text('Restocks in ' + G.time(left), r.x + 10, r.y + 14, { size: 14, color: '#fff8e0', stroke: O, sw: 3 }); icon('clock', r.x + r.w - 150, r.y + 14, 20);
    labelBtn({ x: r.x + r.w - 130, y: r.y + 2, w: 126, h: 28 }, '#e0409a', 'AD: Restock', function () { G.watchAd(function () { S.stats.ads++; PF.restock(); S.cart.seen = true; G.sfx('win'); G.toast('Fresh stock!'); }); }, { size: 12 });
    var rr = { x: r.x, y: r.y + 36, w: r.w, h: r.h - 36 };
    scrollList('cart', rr, function (x, y, w) {
      var y0 = y; S.cart.items.forEach(function (it, i) {
        var d = PF.cartDef(it.id), pr = PF.cartPrice(it), sold = it.stock <= 0, sun = it.id === 'sunpouch', can = !sold && S.cash >= pr, h = 70; card(x, y, w, h, sold ? '#e8dcc0' : sun ? '#fff0c0' : '#fff8e8'); if (sold) G.ctx.globalAlpha = 0.55;
        icon(d.icon, x + 32, y + h / 2, 42); G.text(d.n, x + 62, y + 20, { size: 14, color: O, stroke: null, maxW: w - 62 - 130 }); G.text(d.d, x + 62, y + 38, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 62 - 126 });
        G.text(sold ? 'Sold out' : 'x' + it.stock + ' in stock', x + 62, y + 54, { size: 10.5, color: sold ? '#b8402a' : '#2a8a3a', stroke: null }); G.ctx.globalAlpha = 1;
        var br = { x: x + w - 118, y: y + 14, w: 106, h: h - 28 };
        if (sold) labelBtn(br, '#a89c88', 'SOLD', function () {}, { dis: true }); else priceBtn(br, pr, can, function () { if (PF.buyCart(i)) { PF.burstAt(br.x + 50, br.y + 10, 8, '#ffd93a'); G.toast(d.n + '!'); } });
        y += h + 6;
      });
      G.text('The cart brings new goods every ' + G.time(PF.cartInterval() / 1000) + '. Come back for the deals!', x + w / 2, y + 12, { size: 11, align: 'center', color: '#fff8e0', stroke: O, sw: 3, bold: false, maxW: w }); y += 26;
      return y - y0;
    });
  }
  function drawOrders(r) {
    G.text(PF.EV === 'market' ? 'MARKET DAY: rewards x2!' : 'Pull crops and collect goods, then deliver here.', r.x + 6, r.y + 12, { size: 12, color: PF.EV === 'market' ? '#ffe14a' : '#fff8e0', stroke: O, sw: 3, maxW: r.w - 12 });
    var rr = { x: r.x, y: r.y + 28, w: r.w, h: r.h - 28 };
    scrollList('orders', rr, function (x, y, w) {
      var y0 = y; S.orders.forEach(function (o, i) {
        var h = 98;
        if (!o || !o.req) { card(x, y, w, 58, '#efe4c8'); icon('clock', x + 28, y + 29, 28); G.text('A new order is on its way...', x + 52, y + 29, { size: 13, color: '#8a6a3a', stroke: null }); y += 64; return; }
        var ok = PF.orderOk(o), rew = o.rew * (PF.EV === 'market' ? 2 : 1); card(x, y, w, h, ok ? '#f0ffe0' : '#fff8e8'); if (ok) G.fillRR(x + 2, y + 2, w - 4, h - 4, 11, null, 'rgba(60,200,90,' + (0.5 + 0.4 * Math.sin(PF.T * 5)) + ')', 3);
        var cx = x + 10; o.req.forEach(function (rq) { chipItem(rq[0], cx, y + 8, PF.inv(rq[0]), rq[1], 44); cx += 50; });
        var rx = x + 14; icon('coin', rx + 8, y + 84, 18); G.text('Reward ' + G.fmt(rew), rx + 22, y + 84, { size: 14, color: '#2a8a3a', stroke: null, maxW: w - 190 }); if (o.sun) { icon('sun', x + w - 150, y + 84, 18); G.text('+' + o.sun + ' Sunseed', x + w - 138, y + 84, { size: 11, color: '#c8801c', stroke: null }); }
        var br = { x: x + w - 116, y: y + 14, w: 104, h: 42 }; if (ok) labelBtn(br, '#2fbf5a', 'DELIVER', function () { var res = PF.deliver(i); if (res) { PF.spawnCoins(br.x + 50, br.y + 20, 8); G.toast('Order done! +$' + G.fmt(res.rew)); } }, { pulse: true }); else labelBtn(br, '#a89c88', 'DELIVER', function () {}, { dis: true, onDis: function () { G.toast('Not enough goods yet'); } });
        labelBtn({ x: x + w - 116, y: y + 64, w: 104, h: 26 }, '#b8a888', 'Skip', function () { PF.skipOrder(i); }, { size: 11 });
        y += h + 6;
      });
      G.text('Crops you pull are stored automatically. Animals and the kitchen make more goods.', x + w / 2, y + 12, { size: 10.5, align: 'center', color: '#fff8e0', stroke: O, sw: 3, bold: false, maxW: w }); y += 26;
      return y - y0;
    });
  }
  function drawKitchen(r) {
    scrollList('kitchen', r, function (x, y, w) {
      var y0 = y, n = now(), obt = {}; PF.obtainable().forEach(function (k) { obt[k] = 1; });
      y += section(x, y, w, 'Stoves');
      for (var j = 0; j < 4; j++) {
        (function (j) {
          var h = 58;
          if (j >= S.craft.n) { if (j === S.craft.n) { var c = PF.SLOTCOST[j + 1], can = S.cash >= c; card(x, y, w, h, '#efe4c8'); icon('kitchen', x + 28, y + h / 2, 30); G.text('Stove ' + (j + 1), x + 54, y + 22, { size: 13, color: O, stroke: null }); G.text('Cook one more dish at a time', x + 54, y + 40, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 54 - 126 }); priceBtn({ x: x + w - 118, y: y + 11, w: 106, h: h - 22 }, c, can, function () { if (S.cash >= c) { S.cash -= c; S.craft.n++; G.sfx('buy'); } else G.sfx('err'); }); y += h + 6; } return; }
          var s = S.craft.slots[j]; card(x, y, w, h, s && s.end <= n ? '#f0ffe0' : '#fff8e8');
          if (!s) { icon('kitchen', x + 28, y + h / 2, 30); G.text('Stove ' + (j + 1) + ' is free', x + 54, y + h / 2, { size: 13, color: '#8a6a3a', stroke: null }); }
          else { var rc = PF.REC[s.r], tot = PF.cookSec(rc) * 1000, p = 1 - Math.max(0, s.end - n) / tot, done = s.end <= n; itemIcon(rc.out, x + 30, y + h / 2 - 2, 38); G.text(PF.GOODS[rc.out].n, x + 58, y + 18, { size: 13, color: O, stroke: null, maxW: w - 58 - 130 });
            bar(x + 58, y + 30, w - 58 - 136, 10, done ? 1 : p, done ? '#2fbf5a' : '#e8883a'); G.text(done ? 'Ready!' : G.time((s.end - n) / 1000), x + 58, y + 49, { size: 10.5, color: '#8a6a3a', stroke: null });
            var br = { x: x + w - 118, y: y + 8, w: 106, h: 28 };
            if (done) labelBtn({ x: br.x, y: y + 8, w: 106, h: h - 16 }, '#2fbf5a', 'COLLECT', function () { PF.collectCook(j, false); PF.burstAt(br.x + 50, br.y + 14, 8, '#fff'); }, { pulse: true });
            else { labelBtn(br, '#e0409a', 'AD: Finish', function () { G.watchAd(function () { S.stats.ads++; PF.finishCook(j); G.sfx('win'); }); }, { size: 11 }); if (S.chefLv > 0) labelBtn({ x: br.x, y: y + 40, w: 106, h: 14 }, S.craft.rep[j] >= 0 ? '#4fa0e8' : '#a89c88', S.craft.rep[j] >= 0 ? 'Auto: ON' : 'Auto: OFF', function () { S.craft.rep[j] = S.craft.rep[j] >= 0 ? -1 : s.r; }, { size: 9 }); }
          }
          y += h + 6;
        })(j);
      }
      y += 4; y += section(x, y, w, 'Recipes');
      PF.REC.forEach(function (rc, ri) {
        var h = 70, can = PF.canCook(ri), ok = obt[rc.out]; card(x, y, w, h, ok ? '#fff8e8' : '#e8dcc0'); if (!ok) G.ctx.globalAlpha = 0.6;
        itemIcon(rc.out, x + 30, y + 28, 38); G.text(PF.GOODS[rc.out].n, x + 56, y + 14, { size: 13, color: O, stroke: null, maxW: 120 }); icon('coin', x + 62, y + 30, 13); G.text(G.fmt(PF.GOODS[rc.out].v * PF.incMultSell()), x + 71, y + 30, { size: 11, color: '#2a8a3a', stroke: null, maxW: 80 }); G.text(G.time(PF.cookSec(rc)), x + 56, y + 48, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false });
        var cx = x + 150; rc.inp.forEach(function (i) { if (cx + 46 < x + w - 118) { chipItem(i[0], cx, y + 8, PF.inv(i[0]), i[1], 36); cx += 42; } }); G.ctx.globalAlpha = 1;
        var br = { x: x + w - 118, y: y + 16, w: 106, h: h - 32 }; labelBtn(br, can ? '#2fbf5a' : '#a89c88', ok ? 'COOK' : 'LOCKED', function () { if (ok) { if (PF.startCook(ri)) PF.burstAt(br.x + 50, br.y + 10, 6, '#fff'); } }, { dis: !can || !ok, onDis: function () { G.toast(ok ? 'Missing ingredients' : 'Unlock more crops / animals first'); } });
        y += h + 6;
      });
      return y - y0;
    });
  }
  function drawBarn(r) {
    scrollList('barn', r, function (x, y, w) {
      var y0 = y; y += section(x, y, w, 'Animals');
      PF.AN.forEach(function (d, i) {
        var an = S.an[i], max = an.n >= PF.ANMAX, cost = PF.anCost(i, an.n), open = S.areas.length > d.area, can = open && !max && S.cash >= cost, h = 74, rdy = Math.floor(an.rdy); card(x, y, w, h, open ? '#fff8e8' : '#e8dcc0');
        if (A.animal[d.k]) { G.ctx.globalAlpha = open ? 1 : 0.4; G.ctx.drawImage(A.animal[d.k], x + 6, y + 8, 56, 56); G.ctx.globalAlpha = 1; }
        G.text(d.n + '  ' + an.n + '/' + PF.ANMAX, x + 68, y + 17, { size: 14, color: O, stroke: null, maxW: w - 68 - 130 });
        G.text(open ? 'makes 1 ' + PF.GOODS[d.out].n + ' / ' + (d.t / PF.anSpeed()).toFixed(0) + 's each' : 'Open ' + AR[d.area].n + ' first', x + 68, y + 34, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 68 - 126 });
        itemIcon(d.out, x + 76, y + 54, 18); G.text('worth ' + G.fmt(PF.GOODS[d.out].v * PF.incMultSell()) + ' each', x + 90, y + 54, { size: 10.5, color: '#2a8a3a', stroke: null, maxW: 90 });
        var br = { x: x + w - 118, y: y + 8, w: 106, h: 28 };
        if (max) labelBtn(br, '#a89c88', 'FULL', function () {}, { dis: true }); else priceBtn(br, cost, can, function () { PF.buyAnimal(i); });
        if (rdy > 0) labelBtn({ x: br.x, y: y + 40, w: 106, h: 28 }, '#4fa0e8', 'Collect x' + rdy, function () { PF.collectAn(i, false); }, { size: 11, pulse: true });
        y += h + 6;
      });
      y += 4; y += section(x, y, w, 'Pantry');
      var tot = 0, any = false; PF.GOODLIST.forEach(function (id) { var n = PF.inv(id); if (n > 0) { any = true; tot += n * PF.GOODS[id].v * PF.incMultSell(); } });
      labelBtn({ x: x, y: y, w: w, h: 38 }, any ? '#ff9a1e' : '#a89c88', any ? 'SELL ALL GOODS  +$' + G.fmt(tot) : 'No goods to sell yet', function () { var t2 = 0; PF.GOODLIST.forEach(function (id) { if (PF.GOODS[id].v) t2 += PF.sellGoods(id); }); PF.spawnCoins(G.W / 2, G.H / 2, 10); G.sfx('win'); G.toast('Sold for $' + G.fmt(t2)); }, { dis: !any, size: 14 }); y += 46;
      var cropsLine = []; for (var c = 0; c < S.cu; c++) if (PF.inv('' + c) > 0) cropsLine.push(c);
      PF.GOODLIST.forEach(function (id) {
        var n = PF.inv(id); if (n <= 0) return; var h = 48; card(x, y, w, h, '#fff8e8'); itemIcon(id, x + 28, y + h / 2, 34); G.text(PF.GOODS[id].n + '  x' + G.fmt(n), x + 54, y + 18, { size: 13, color: O, stroke: null, maxW: w - 54 - 120 }); G.text('$' + G.fmt(PF.GOODS[id].v * PF.incMultSell()) + ' each', x + 54, y + 36, { size: 10.5, color: '#2a8a3a', stroke: null });
        labelBtn({ x: x + w - 104, y: y + 9, w: 92, h: h - 18 }, '#ff9a1e', 'Sell', function () { var v = PF.sellGoods(id); G.toast('+$' + G.fmt(v)); PF.coinSfx(); }, { size: 12 }); y += h + 5;
      });
      if (cropsLine.length) {
        y += 4; y += section(x, y, w, 'Crop storage (for orders & cooking)'); var cx = x + 2, cy = y, per = Math.max(1, Math.floor((w - 4) / 50));
        cropsLine.forEach(function (ci, k) { var col = k % per, row = Math.floor(k / per); chipItem('' + ci, x + 2 + col * 50, cy + row * 66, PF.inv('' + ci), PF.inv('' + ci), 40); });
        y += Math.ceil(cropsLine.length / per) * 66;
      }
      return y - y0;
    });
  }
  function drawFestival(r) {
    var seeds = PF.festSeeds(), can = PF.canFestival(), nextAt = Math.pow(seeds + 1, 2) * PF.FEST_MIN;
    var topH = 112; card(r.x, r.y, r.w, topH, '#fff0c0'); icon('sun', r.x + 44, r.y + 40, 56);
    G.text('Season earnings: $' + G.fmt(S.run), r.x + 84, r.y + 18, { size: 13, color: O, stroke: null, maxW: r.w - 90 });
    G.text(can ? 'Festival gives +' + seeds + ' Sunseeds!' : 'Earn $' + G.fmt(PF.FEST_MIN) + ' in a season to unlock', r.x + 84, r.y + 38, { size: 15, color: can ? '#2a8a3a' : '#b8402a', stroke: null, maxW: r.w - 90 });
    G.text(can ? 'Next Sunseed at $' + G.fmt(nextAt) : 'Sunseeds buy permanent perks. Each Festival also adds +5% income.', r.x + 84, r.y + 56, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: r.w - 90 });
    labelBtn({ x: r.x + 10, y: r.y + 70, w: r.w - 20, h: 34 }, can ? '#f0a81c' : '#a89c88', can ? 'HOLD THE FESTIVAL  (+' + seeds + ')' : 'FESTIVAL LOCKED', function () { UI.confirmFestival(); }, { dis: !can, pulse: can, size: 15 });
    G.fillRR(r.x, r.y + topH + 6, r.w, 26, 13, 'rgba(60,34,14,0.85)'); icon('sun', r.x + 18, r.y + topH + 19, 20); G.text('Sunseeds: ' + S.sun + '   (' + S.prestiges + ' festivals held)', r.x + 34, r.y + topH + 19.5, { size: 13, color: '#fff', stroke: null });
    var rr = { x: r.x, y: r.y + topH + 38, w: r.w, h: r.h - topH - 38 };
    scrollList('festival', rr, function (x, y, w) {
      var y0 = y; PF.PERKS.forEach(function (pk, i) {
        var lv = S.perks[i] || 0, max = lv >= pk.max, cost = max ? 0 : pk.cost(lv), can2 = !max && S.sun >= cost, h = 62; card(x, y, w, h, can2 ? '#fff8dc' : '#f4ead0');
        icon(pk.icon, x + 30, y + h / 2, 38); G.text(pk.n + '  Lv ' + lv + '/' + pk.max, x + 58, y + 19, { size: 13, color: O, stroke: null, maxW: w - 58 - 130 }); G.text(pk.d(lv), x + 58, y + 37, { size: 10.5, color: '#2a8a3a', stroke: null, bold: false, maxW: w - 58 - 126 }); if (!max) G.text('next: ' + pk.d(lv + 1), x + 58, y + 51, { size: 9.5, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 58 - 126 });
        var br = { x: x + w - 118, y: y + 11, w: 106, h: h - 22 }; if (max) labelBtn(br, '#a89c88', 'MAX', function () {}, { dis: true }); else priceBtn(br, cost, can2, function () { S.sun -= cost; S.perks[i] = lv + 1; G.sfx('buy'); PF.burstAt(br.x + 50, br.y + 10, 10, '#ffd93a'); if (i === 1 || i === 4) {} }, 'sun');
        y += h + 6;
      }); return y - y0;
    });
  }
  function drawTrophies(r) {
    G.text(PF.achCount() + ' / ' + PF.ACH.length + ' trophies claimed', r.x + 6, r.y + 12, { size: 13, color: '#fff8e0', stroke: O, sw: 3 });
    var cl = PF.achClaimable(); if (cl > 0) labelBtn({ x: r.x + r.w - 130, y: r.y + 1, w: 126, h: 24 }, '#2fbf5a', 'Claim all (' + cl + ')', function () { var c = 0, su = 0; PF.ACH.forEach(function (a) { var x = PF.claimAch(a); if (x) { c += x.coins; su += x.sun; } }); G.toast('+$' + G.fmt(c) + (su ? '  +' + su + ' Sunseeds' : '')); }, { size: 11 });
    var rr = { x: r.x, y: r.y + 28, w: r.w, h: r.h - 28 };
    scrollList('trophies', rr, function (x, y, w) {
      var y0 = y, list = PF.ACH.slice().sort(function (a, b) { var sa = S.ach[a.id] && !S.achClaimed[a.id] ? 0 : S.achClaimed[a.id] ? 2 : 1, sb = S.ach[b.id] && !S.achClaimed[b.id] ? 0 : S.achClaimed[b.id] ? 2 : 1; return sa - sb; });
      list.forEach(function (a) {
        var got = !!S.ach[a.id], cl2 = !!S.achClaimed[a.id], v = PF.stat(a.st), h = 58, rw = PF.achReward(a); card(x, y, w, h, got && !cl2 ? '#f0ffe0' : cl2 ? '#eee4cc' : '#fff8e8');
        if (!got) G.ctx.globalAlpha = 0.5; icon('trophy', x + 28, y + h / 2, 34); G.ctx.globalAlpha = 1; G.text(a.n, x + 54, y + 16, { size: 13, color: O, stroke: null, maxW: w - 54 - 120 }); G.text(a.d, x + 54, y + 31, { size: 10, color: '#8a6a3a', stroke: null, bold: false, maxW: w - 54 - 120 });
        bar(x + 54, y + 40, w - 54 - 190, 9, v / a.g, '#4fa0e8'); G.text(G.fmt(Math.min(v, a.g)) + '/' + G.fmt(a.g), x + 54 + (w - 54 - 190) + 6, y + 44.5, { size: 9.5, color: '#8a6a3a', stroke: null, bold: false });
        var br = { x: x + w - 104, y: y + 10, w: 92, h: h - 20 };
        if (cl2) icon('check', br.x + 46, br.y + br.h / 2, 28); else if (got) labelBtn(br, '#2fbf5a', 'CLAIM', function () { var rr2 = PF.claimAch(a); if (rr2) { PF.spawnCoins(br.x, br.y, 6); G.toast('+$' + G.fmt(rr2.coins) + (rr2.sun ? '  +' + rr2.sun + ' Sunseed' : '')); } }, { pulse: true, size: 12 });
        else { icon('coin', br.x + 14, br.y + br.h / 2, 14); G.text(G.fmt(rw.coins), br.x + 24, br.y + br.h / 2, { size: 11, color: '#8a6a3a', stroke: null, maxW: 64 }); }
        y += h + 5;
      }); return y - y0;
    });
  }
  function toggle(x, y, label, key, sub) {
    var w = 290, on = S[key] !== false; var cw = Math.min(w, 9999);
    return function (px, py, pw) {
      card(px, py, pw, 52, '#fff8e8'); G.text(label, px + 16, py + 20, { size: 14, color: O, stroke: null }); G.text(sub, px + 16, py + 38, { size: 10.5, color: '#8a6a3a', stroke: null, bold: false, maxW: pw - 110 });
      var tx = px + pw - 70, ty = py + 11, tw = 56, th = 30, u = on ? 1 : 0; G.fillRR(tx, ty, tw, th, th / 2, on ? '#2fbf5a' : '#b8a888', O, 3); G.circle(tx + th / 2 + (tw - th) * u, ty + th / 2, th / 2 - 3, '#fff', O, 2.5); G.text(on ? 'ON' : 'OFF', tx + (on ? 14 : 42), ty + th / 2 + 0.5, { size: 10, align: 'center', color: '#fff', stroke: O, sw: 2.5 });
      G.hit(px, py, pw, 52, function () { S[key] = !on; G.applyAudio(); G.sfx('click'); if (key === 'vib' && S.vib) G.vibrate(30); G.saveNow(); });
      return 58;
    };
  }
  function drawSettings(r) {
    scrollList('settings', r, function (x, y, w) {
      var y0 = y; y += toggle(x, y, 'Sound effects', 'snd', 'Pops, coins and clucks')(x, y, w); y += toggle(x, y, 'Music', 'mus', 'Cozy farm tunes')(x, y, w); y += toggle(x, y, 'Vibration', 'vib', 'Haptic taps on phones')(x, y, w);
      var mins = Math.floor((Date.now() - (S.firstT || Date.now())) / 60000);
      card(x, y, w, 118, '#fff8e8'); G.text('Your farm', x + 16, y + 18, { size: 14, color: O, stroke: null });
      var st = ['Lifetime earnings: $' + G.fmt(S.total), 'Crops pulled: ' + G.fmt(S.stats.harv) + '   Orders done: ' + S.stats.orders, 'Festivals: ' + S.prestiges + '   Trophies: ' + PF.achCount() + '/' + PF.ACH.length, 'Daily streak: ' + S.daily.streak + ' days   Farming for ' + (mins < 120 ? mins + ' min' : Math.floor(mins / 60) + ' h')];
      st.forEach(function (s, i) { G.text(s, x + 16, y + 40 + i * 19, { size: 11.5, color: '#6a4a2a', stroke: null, bold: false, maxW: w - 30 }); }); y += 124;
      labelBtn({ x: x, y: y, w: w, h: 40 }, '#e8493f', 'Reset all progress', function () { UI.dialog({ title: 'Reset farm?', color: '#e8493f', lines: ['This deletes your whole farm,', 'Sunseeds and trophies.', 'It cannot be undone.'], buttons: [{ text: 'Keep my farm', color: '#2fbf5a' }, { text: 'Delete everything', color: '#e8493f', fn: function () { try { localStorage.removeItem(G.key); localStorage.removeItem(G.key + '_v2bak'); } catch (e) {} window.onbeforeunload = null; G.save = null; G.saveNow = function () {}; window.removeEventListener('beforeunload', G.saveNow); location.reload(); } }] }); }, { size: 14 }); y += 50;
      G.text('Pocket Farm Idle v1.3', x + w / 2, y + 8, { size: 11, align: 'center', color: '#fff8e0', stroke: O, sw: 3 }); G.text('Art: original illustrations + Kenney.nl (CC0) particles', x + w / 2, y + 24, { size: 10, align: 'center', color: '#fff8e0', stroke: O, sw: 3, bold: false }); y += 36;
      return y - y0;
    });
  }
  var DRAW = { helpers: drawHelpers, cart: drawCart, orders: drawOrders, kitchen: drawKitchen, barn: drawBarn, festival: drawFestival, trophies: drawTrophies, settings: drawSettings };

  /* ---------- panel shell ---------- */
  function drawPanel() {
    var c = G.ctx; if (!panel) return; BTN.length = 0; var e = ease(panel.t * 4), col = COL[panel.id], sr = sheetRect(), dy = (1 - e) * 44; G.hits.length = 0; G.curList = null;
    c.fillStyle = 'rgba(20,10,30,' + (0.62 * e) + ')'; c.fillRect(0, 0, G.W, G.H); G.hit(0, 0, G.W, G.H, function () { UI.close(); });
    var x = sr.x, y = sr.y + dy, w = sr.w, h = sr.h; c.globalAlpha = Math.min(1, panel.t * 6);
    G.hit(x, y, w, h, function () {});
    G.fillRR(x, y + 6, w, h, 20, 'rgba(0,0,0,0.35)'); G.fillRR(x, y, w, h, 20, G.lg(0, y, 0, y + h, ['#7a5230', '#5e3c20']), O, 4);
    G.fillRR(x + 5, y + 5, w - 10, 46, 16, G.lg(0, y, 0, y + 46, [G.shade(col, 0.2), col]), O, 3); stitchRR(x + 9, y + 9, w - 18, 38, 12, 'rgba(255,255,255,0.45)', 1.5);
    icon(ICON[panel.id], x + 34, y + 29, 36); txt(TITLE[panel.id], x + 58, y + 29, 20, '#fff', 'left', { maxW: w - 58 - 70 });
    // close button
    var cx = x + w - 34, cy = y + 29, down = G.isPressed(cx - 17, cy - 17, 34, 34); G.circle(cx, cy + 3, 17, O); G.circle(cx, cy + (down ? 2 : 0), 17, '#e8493f', O, 3); G.text('X', cx, cy + 1 + (down ? 2 : 0), { size: 17, align: 'center', color: '#fff', stroke: O, sw: 3 }); G.hit(cx - 19, cy - 19, 38, 38, function () { UI.close(); });
    var cr = { x: x + 12, y: y + 58, w: w - 24, h: h - 70 };
    // paper-ish inner panel
    G.fillRR(cr.x - 4, cr.y - 4, cr.w + 8, cr.h + 8, 14, 'rgba(60,34,14,0.5)');
    DRAW[panel.id](cr); c.globalAlpha = 1;
  }

  /* ---------- dialogs ---------- */
  function drawDialog() {
    var d = dialogs[0]; if (!d) return; BTN.length = 0; var c = G.ctx, e = spring(Math.min(1, d.t * 2.4)); G.hits.length = 0; G.curList = null;
    c.fillStyle = 'rgba(20,10,30,' + (0.66 * Math.min(1, d.t * 5)) + ')'; c.fillRect(0, 0, G.W, G.H); G.hit(0, 0, G.W, G.H, function () {});
    var lines = d.lines || [], bs = d.buttons || [{ text: 'OK' }], bh = 44, w = Math.min(G.W - 24, d.wide || 340), bodyH = d.body ? d.body.h : 0, hh = 52 + (d.icon ? 64 : 0) + lines.length * 21 + bodyH + 14 + bs.length * (bh + 8) + 10;
    var x = (G.W - w) / 2, y = Math.max(8, (G.H - hh) / 2) + (1 - Math.min(1, e)) * 30, col = d.color || '#f0a81c'; c.globalAlpha = Math.min(1, d.t * 6);
    G.fillRR(x, y + 6, w, hh, 20, 'rgba(0,0,0,0.35)'); G.fillRR(x, y, w, hh, 20, '#fff4d6', O, 4);
    G.fillRR(x + 4, y + 4, w - 8, 42, 16, G.lg(0, y, 0, y + 46, [G.shade(col, 0.2), col]), O, 3); txt(d.title || '', x + w / 2, y + 26, 21, '#fff', 'center', { maxW: w - 24 });
    var yy = y + 54; if (d.icon) { if (d.icon === 'patch') { if (A.patch) c.drawImage(A.patch, x + w / 2 - 34, yy - 4, 68, 68); } else icon(d.icon, x + w / 2, yy + 30, 58); yy += 64; }
    lines.forEach(function (l, i) { G.text(l, x + w / 2, yy + 10 + i * 21, { size: i === 0 ? 15 : 13.5, align: 'center', color: i === 0 ? O : '#6a4a2a', stroke: null, maxW: w - 24, bold: i === 0 || d.boldAll }); }); yy += lines.length * 21 + 4;
    if (d.body) { d.body.draw(x + 14, yy, w - 28); yy += d.body.h; }
    yy += 10; bs.forEach(function (b) {
      var r = { x: x + 18, y: yy, w: w - 36, h: bh }; BTN.push({ label: b.text, x: r.x, y: r.y, w: r.w, h: r.h, dis: !!b.disabled }); btn(r, b.color || '#3fbf5f', function () { UI.closeDialog(); if (b.fn) b.fn(); }, { pulse: b.pulse, dis: b.disabled }); G.text(b.text, r.x + r.w / 2, r.y + r.h / 2 + 1, { size: 15, align: 'center', color: '#fff', stroke: O, sw: 4, maxW: r.w - 16 }); yy += bh + 8;
    }); c.globalAlpha = 1;
  }
  UI.confirmFestival = function () {
    var s = PF.festSeeds(); UI.dialog({ title: 'Hold the Festival?', color: '#f0a81c', icon: 'sun', lines: ['You will gain ' + s + ' Sunseeds', 'Resets: coins, plots, areas, crops, animals,', 'helpers and upgrades.', 'Keeps: Sunseeds, perks, trophies, daily streak.'],
      buttons: [{ text: 'Hold the Festival!', color: '#f0a81c', pulse: true, fn: function () { var g = PF.festival(); if (g) { panel = null; FX.banners.push({ k: 'fest', t: 0, dur: 3.2, n: g }); PF.confetti(G.W / 2, G.H * 0.5, 80); PF.newSfx(); Platform.happyTime(); G.vibrate([30, 40, 30]); } } }, { text: 'Not yet', color: '#a89c88' }] });
  };
  UI.eventInfo = function () {
    var ei = PF.evInfo; if (!ei) return; var lines = [ei.active ? ei.ev.n + ' is on!' : 'Next up: ' + ei.ev.n, ei.ev.d, (ei.active ? 'Ends in ' : 'Starts in ') + G.time(ei.left), 'A new event rolls in every 12 minutes.'];
    UI.dialog({ title: 'Farm Events', color: ei.ev.col, icon: ei.ev.icon, lines: lines, buttons: [{ text: 'Got it' }] });
  };
  UI.daily = function () {
    S = G.save; var st = PF.dailyState(), day = st.can ? st.day : S.daily.streak, idx = (day - 1) % 7;
    var body = { h: 128, draw: function (x, y, w) {
      var cw = (w - 6 * 3) / 4;
      for (var i = 0; i < 7; i++) {
        var col = i % 4, row = Math.floor(i / 4), cx = x + col * (cw + 6) + (row ? (cw + 6) * 0.5 * 2 / 2 : 0) + (row ? cw * 0.0 : 0), cy = y + row * 62, cur = i === idx, past = i < idx || (!st.can && i <= idx);
        G.fillRR(cx, cy, cw, 56, 10, cur && st.can ? '#fff0b0' : past ? '#d8ecc8' : '#fff', cur ? '#f0a81c' : O, cur ? 3.5 : 2);
        G.text('Day ' + (i + 1), cx + cw / 2, cy + 10, { size: 10, align: 'center', color: '#8a6a3a', stroke: null });
        var r = PF.DAILY[i], ic = r.t === 'coins' ? 'pouch' : r.t === 'cart' ? 'cart' : r.t === 'boost' ? 'bolt' : r.t === 'crate' ? 'basket' : 'sun'; icon(ic, cx + cw / 2, cy + 31, 26); if (past) icon('check', cx + cw - 11, cy + 11, 16);
        G.text(r.t === 'sun' ? 'JACKPOT' : r.t === 'coins' ? '$$$' : r.t === 'cart' ? 'Restock' : r.t === 'boost' ? '2x' : 'Goods', cx + cw / 2, cy + 49, { size: 9, align: 'center', color: O, stroke: null });
      }
    } };
    var r = PF.DAILY[idx], lines = st.can ? ['Day ' + st.day + ' of your streak!', 'Today: ' + r.txt] : ['Come back tomorrow!', 'Streak: ' + S.daily.streak + ' days'];
    var bts = []; if (st.can) { bts.push({ text: 'CLAIM', color: '#2fbf5a', pulse: true, fn: function () { var o = PF.claimDaily(false); G.toast(o ? 'Claimed: ' + o.txt : ''); PF.confetti(G.W / 2, G.H * 0.5, 30); } }); bts.push({ text: 'AD: Claim x2', color: '#e0409a', fn: function () { G.watchAd(function () { S.stats.ads++; var o = PF.claimDaily(true); G.toast(o ? 'Doubled! ' + o.txt : ''); PF.confetti(G.W / 2, G.H * 0.5, 40); }, function () { }); } }); } else bts.push({ text: 'See you soon!', color: '#a89c88' });
    UI.dialog({ title: 'Daily Gift', color: '#e8493f', lines: lines, body: body, buttons: bts, wide: 380 });
  };
  UI.offline = function (away) {
    S = G.save; var o = PF.offlineCalc(away); if (o.coins <= 0 && o.items <= 0) return;
    var lines = ['Welcome back!', 'Away for ' + G.time(o.away) + (o.away > o.secs ? ' (max ' + Math.round(PF.offlineCap() / 3600) + 'h counted)' : '')];
    if (o.coins > 0) lines.push('Patch kept working: +$' + G.fmt(o.coins)); if (o.items > 0) lines.push('Animals made ' + o.items + ' goods - collect them in the barn');
    var b = [];
    if (o.coins > 0) { b.push({ text: 'Collect  $' + G.fmt(o.coins), color: '#2fbf5a', fn: function () { PF.gain(o.coins); PF.spawnCoins(G.W / 2, G.H / 2, 12); G.sfx('coin'); } }); b.push({ text: 'AD: Collect x2  $' + G.fmt(o.coins * 2), color: '#e0409a', fn: function () { G.watchAd(function () { S.stats.ads++; PF.gain(o.coins * 2); PF.spawnCoins(G.W / 2, G.H / 2, 20); G.sfx('win'); }, function () { PF.gain(o.coins); }); } }); } else b.push({ text: 'OK', color: '#2fbf5a' });
    UI.dialog({ title: 'Offline Earnings', color: '#ffb02e', icon: 'patch', lines: lines, buttons: b });
  };
  UI.draw = function (introOn) {
    bind(); S = G.save; if (!introOn && UI._intro) UI.afterTitle();
    if (panel) drawPanel(); if (dialogs.length) drawDialog();
  };
  PF.dbgUI = { buttons: function () { return BTN.slice(); }, sheet: sheetRect, panel: function () { return panel && panel.id; }, dialogs: function () { return dialogs.length; }, close: function () { panel = null; dialogs.length = 0; } };
})();
