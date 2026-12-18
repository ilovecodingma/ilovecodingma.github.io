/* logic.js - economy, actions, per-frame simulation, fx spawners. No drawing here (see game.js / ui.js). */
(function () {
  'use strict';
  var PF = window.PF, CR = PF.CR, AR = PF.AREAS, A = window.ART, S;
  var FX = PF.fx = { P: [], coins: [], pulls: [], banners: [], pop: [], pit: [], shake: 0, hudBump: 0, patchJ: 0, shk: 0, helperAct: 0, combo: 0, comboT: 0, lastCoinSfx: 0, areaFade: 0, achQ: [], bird: null, birdT: 45, helperT: 0, herdT: 0 };
  PF.EV = ''; PF.T = 0;
  function rr(a, b) { return a + Math.random() * (b - a); }
  PF.rr = rr;
  PF.state = function () { S = G.save; PF.S = S; return S; };
  PF.now = function () { return G.now(); };
  var now = PF.now;
  PF.perk = function (i) { return S.perks[i] || 0; };
  PF.cur = function () { return S.areas[S.cur]; };

  /* ---------- economy ---------- */
  PF.growMs = function (i) {
    var m = Math.pow(0.9, S.ferLv) * (1 - 0.05 * PF.perk(1));
    if (S.buff.fast > now()) m *= 0.5; if (PF.EV === 'rush') m *= 0.667;
    return CR[i].g * 1000 * m;
  };
  PF.prog = function (p) { return p.c < 0 ? -1 : (now() - p.p) / PF.growMs(p.c); };
  PF.incMult = function () { return (1 + 0.25 * S.bskLv) * (1 + 0.25 * PF.perk(0)) * (1 + 0.05 * S.prestiges) * (PF.EV === 'rain' ? 1.5 : 1); };
  PF.val = function (i, gold) { return CR[i].v * PF.incMult() * G.boostMult() * (gold ? 5 : 1); };
  PF.goldChance = function () {
    var c = 0.06 + 0.01 * S.luckLv + 0.02 * PF.perk(4); if (PF.EV === 'golden') c *= 4; if (S.buff.clover > now()) c *= 3; return Math.min(0.7, c);
  };
  PF.helperInt = function () { if (S.helperLv <= 0) return 0; var v = Math.max(0.35, 3.2 * Math.pow(0.8, S.helperLv - 1)); return S.buff.tonic > now() ? v * 0.5 : v; };
  PF.herdInt = function () { return S.herdLv > 0 ? Math.max(0.8, 7 * Math.pow(0.78, S.herdLv - 1)) : 0; };
  PF.anCap = function () { return 8; };
  PF.anSpeed = function () { return (1 + 0.12 * S.henLv) * (PF.EV === 'parade' ? 2 : 1); };
  PF.cookSec = function (r) { return r.t * Math.pow(0.92, S.chefLv); };
  PF.cartInterval = function () { return PF.CART_BASE * 1000 * (1 - 0.12 * PF.perk(7)); };
  PF.incPS = function () {
    var t = 0; for (var a = 0; a < S.areas.length; a++) { var ar = S.areas[a]; if (ar.sel >= 0 && ar.sel < S.cu) t += ar.np * PF.val(ar.sel, 0) / (PF.growMs(ar.sel) / 1000 + 1.2); } return t;
  };
  PF.gain = function (v) { S.cash += v; S.total += v; S.run += v; };
  PF.animals = function () { var n = 0; S.an.forEach(function (x) { n += x.n; }); return n; };
  PF.inv = function (id) { return S.inv[id] || 0; };
  PF.addInv = function (id, n) { S.inv[id] = Math.min(9999, (S.inv[id] || 0) + n); };
  PF.upLv = function (u) { return S[u.id]; };
  PF.upCost = function (u) { return u.cost(S[u.id]); };
  PF.calcObj = { helperInt: PF.helperInt, herdInt: PF.herdInt };
  PF.offlineCap = function () { return (8 + 2 * PF.perk(6)) * 3600; };
  PF.offlineEff = function () { return 0.5 + 0.1 * S.cotLv; };

  /* ---------- unlock rules for the menu ---------- */
  PF.unlocked = function (id) {
    switch (id) {
      case 'helpers': return S.total >= 100 || S.helperLv > 0;
      case 'cart': return S.total >= 400 || S.cu >= 3;
      case 'orders': return S.cu >= 2 && S.stats.harv >= 40;
      case 'barn': return S.total >= 1200 || PF.animals() > 0;
      case 'kitchen': return S.cu >= 3 && S.stats.harv >= 60;
      case 'festival': return S.run >= 1e5 || S.prestiges > 0;
      default: return true;
    }
  };
  PF.unlockHint = function (id) {
    return { helpers: 'Earn $100 to unlock', cart: 'Earn $400 to unlock', orders: 'Unlock Tomato + pull 40 crops', barn: 'Earn $1.2K to unlock', kitchen: 'Unlock Corn + pull 60 crops', festival: 'Earn $100K in one season' }[id] || '';
  };

  /* ---------- fx spawners ---------- */
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  PF.coinSfx = function () { G.tone(1319, 0.06, 'square', 0.035); G.tone(1760, 0.12, 'square', 0.03, 0.045); };
  PF.pullSfx = function (n) { G.tone(180, 0.1, 'sine', 0.18, 0, 3.2); G.tone(G.N(PENTA[Math.min(n, 12)] + 5), 0.18, 'triangle', 0.12, 0.05); G.tone(G.N(PENTA[Math.min(n, 12)] + 17), 0.12, 'sine', 0.06, 0.1); };
  PF.plantSfx = function () { G.tone(160, 0.1, 'sine', 0.14, 0, 0.6); G.tone(420, 0.05, 'triangle', 0.05, 0.02); };
  PF.newSfx = function () { [0, 2, 4, 7, 9, 12, 16, 19].forEach(function (s, i) { G.tone(G.N(s + 12), 0.24, 'triangle', 0.12, i * 0.075); }); G.tone(G.N(7), 0.9, 'sine', 0.1, 0.5); };
  PF.cluckSfx = function () { G.tone(520, 0.07, 'square', 0.04, 0, 1.4); G.tone(660, 0.06, 'square', 0.035, 0.08, 0.8); };
  PF.burstAt = function (x, y, n, col, big) {
    for (var i = 0; i < n; i++) { var a = rr(0, 6.28), v = rr(70, big ? 330 : 220); FX.P.push({ k: Math.random() < 0.5 ? 'star_04' : 'spark_06', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 380, t: 0, life: rr(0.5, 0.95), size: rr(10, big ? 30 : 22), col: col || '#fff', rot: rr(0, 6), vr: rr(-6, 6) }); }
    if (FX.P.length > 420) FX.P.splice(0, FX.P.length - 420);
  };
  PF.dirtAt = function (x, y, n) { for (var i = 0; i < n; i++) { var a = rr(-2.9, -0.2), v = rr(80, 230); FX.P.push({ k: 'dirt', x: x + rr(-14, 14), y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, t: 0, life: rr(0.45, 0.8), size: rr(3, 6.5), col: Math.random() < 0.5 ? '#7a4e26' : '#a8723a', rot: 0, vr: 0 }); } };
  PF.ringAt = function (x, y, col, r) { FX.P.push({ k: 'ring', x: x, y: y, t: 0, life: 0.45, size: r || 60, col: col || '#fff' }); };
  PF.confetti = function (x, y, n) {
    var cs = ['#e8493f', '#ffd93a', '#4f8fd6', '#7ae08a', '#ff9ac8', '#fff'];
    for (var i = 0; i < n; i++) { var a = rr(-3.6, -0.6), v = rr(160, 520); FX.P.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, t: 0, life: rr(1.0, 1.8), size: rr(5, 9), col: cs[i % cs.length], rot: rr(0, 6), vr: rr(-12, 12) }); }
  };
  PF.spawnCoins = function (x, y, n) {
    for (var i = 0; i < n; i++) FX.coins.push({ x: x, y: y, sx: x + rr(-26, 26), sy: y + rr(-26, 8), t: -i * 0.045, dur: rr(0.55, 0.8), ph: rr(0, 6) });
    if (FX.coins.length > 90) FX.coins.splice(0, FX.coins.length - 90);
  };
  PF.floatItem = function (id, n, x, y) { FX.pulls.push({ x: x, y: y, item: id, t: 0, dur: 0.9, s: 46, n: n, toBag: true }); };

  /* ---------- quests ---------- */
  PF.qProg = function (q) {
    switch (q.k) {
      case 'plant': case 'harv': return S.qp; case 'earn': return S.total - S.qBase; case 'plot': return S.areas[0].np; case 'crop': return S.cu; case 'helper': return S.helperLv;
      case 'area': return S.areas.length; case 'animal': return PF.animals(); case 'order': return S.stats.orders; case 'craft': return S.stats.crafts; case 'sun': return S.sunAll; default: return S.bestCombo;
    }
  };
  PF.qText = function (q) {
    switch (q.k) {
      case 'plant': return 'Swipe over soil to plant ' + q.g + ' seeds'; case 'harv': return 'Pull ' + q.g + ' ripe crops'; case 'earn': return 'Earn $' + G.fmt(q.g);
      case 'plot': return 'Own ' + q.g + ' meadow plots'; case 'crop': return 'Unlock ' + CR[Math.min(14, q.g - 1)].n; case 'helper': return 'Patch Helper level ' + q.g;
      case 'area': return 'Open area ' + q.g + ': ' + AR[Math.min(4, q.g - 1)].n; case 'animal': return 'Own ' + q.g + ' farm animals'; case 'order': return 'Finish ' + q.g + ' orders (total)';
      case 'craft': return 'Cook ' + q.g + ' dish'; case 'sun': return 'Earn ' + q.g + ' Sunseed (Festival)'; default: return 'Pull ' + q.g + ' crops in a combo';
    }
  };
  PF.qDone = function () { var q = PF.quest(S.q); return PF.qProg(q) >= q.g; };
  PF.qReward = function (n) { return Math.round(Math.max(25, PF.incPS() * 25 / G.boostMult()) + 20 * (n + 1)); };
  PF.claimQuest = function () {
    if (!PF.qDone()) return; var n = S.q, r = PF.qReward(n); PF.gain(r); S.q++; S.qp = 0; S.qBase = S.total; S.bestCombo = 0; G.sfx('win');
    PF.spawnCoins(L().quest.x + 90, L().quest.y + L().quest.h / 2, 10); G.float('+$' + G.fmt(r), L().quest.x + L().quest.w * 0.6, L().quest.y, '#ffd93a', 20); PF.burstAt(L().quest.x + L().quest.w - 40, L().quest.y + L().quest.h / 2, 8, '#fff'); if (S.tut === 2) S.tut = 3; FX.patchJ = 1; G.vibrate(20);
  };
  function L() { return PF.L; }

  /* ---------- plots / crops ---------- */
  PF.plant = function (ai, k, auto) {
    var ar = S.areas[ai], p = ar.plots[k]; if (!p || p.c >= 0 || k >= ar.np || ar.sel >= S.cu) return false;
    p.c = ar.sel; p.p = now(); var g = 0; if (S.buff.gold > 0) { g = 1; S.buff.gold--; } else g = Math.random() < PF.goldChance() ? 1 : 0; p.g = g;
    var id = ai * PF.NP + k; FX.pop[id] = 0; FX.pit[id] = 0; S.stats.plants++; if (PF.quest(S.q).k === 'plant') S.qp++;
    if (ai === S.cur && !PF.blind) { var r = PF.plotRect(k); PF.dirtAt(r.x + r.w / 2, r.y + r.h * 0.6, 4); if (!auto) PF.plantSfx(); }
    return true;
  };
  PF.harvest = function (ai, k, auto) {
    var ar = S.areas[ai], p = ar.plots[k]; if (!p || p.c < 0 || PF.prog(p) < 1) return false;
    var c = p.c, gold = p.g, vis = ai === S.cur && !PF.blind, id = ai * PF.NP + k;
    if (!auto) { FX.combo = FX.comboT > 0 ? FX.combo + 1 : 1; FX.comboT = 1.3 + 0.1 * S.comboLv; if (FX.combo > S.bestCombo) S.bestCombo = FX.combo; if (FX.combo > S.stats.maxCombo) S.stats.maxCombo = FX.combo; }
    var cm = auto ? 1 : 1 + (0.06 + 0.015 * S.comboLv) * Math.min(FX.combo - 1, 20), v = PF.val(c, gold) * cm; PF.gain(v); S.stats.harv++; PF.addInv('' + c, 1); if (gold) S.stats.golds++;
    if (PF.quest(S.q).k === 'harv') S.qp++;
    p.c = -1; FX.pit[id] = 0; FX.pop[id] = 2;
    if (vis) {
      var r = PF.plotRect(k), cx = r.x + r.w / 2, cy = r.y + r.h * 0.55;
      FX.pulls.push({ x: cx, y: cy, c: c, t: 0, dur: 0.85, s: PF.L.cw * 0.78 });
      PF.dirtAt(cx, r.y + r.h * 0.66, 9); PF.burstAt(cx, cy, gold ? 14 : 4, gold ? '#ffe14a' : '#fff'); PF.ringAt(cx, cy, gold ? '#ffe14a' : '#fff6c0', r.w * 0.7);
      G.float('+$' + G.fmt(v), cx, r.y + 8, gold ? '#ffe14a' : '#fff', gold ? 20 : 15); PF.spawnCoins(cx, cy, gold ? 6 : 2);
      if (gold) { G.float('GOLDEN!', cx, r.y - 8, '#ffe14a', 16); G.sfx('win'); Platform.happyTime(); G.vibrate(30); }
      PF.pullSfx(auto ? 3 : FX.combo - 1); if (!auto) { FX.patchJ = Math.max(FX.patchJ, 0.3); if (FX.combo > 1 && FX.combo % 5 === 0) { FX.shake = Math.max(FX.shake, 0.25); G.vibrate(15); } }
    }
    if (S.tut === 1) S.tut = 2; return true;
  };
  PF.buyPlot = function (k) {
    var ar = PF.cur(); if (k !== ar.np) { G.toast('Unlock the previous plot first'); G.sfx('err'); return; } var c = PF.plotCost(S.cur, k);
    if (S.cash < c) { G.sfx('err'); FX.shk = 0.6; return; } S.cash -= c; ar.np++; FX.pop[S.cur * PF.NP + k] = 0; G.sfx('buy'); G.vibrate(15); var r = PF.plotRect(k); PF.burstAt(r.x + r.w / 2, r.y + r.h / 2, 12, '#ffd93a'); PF.ringAt(r.x + r.w / 2, r.y + r.h / 2, '#ffd93a', 80); FX.patchJ = 0.8;
  };
  PF.selCrop = function (i) {
    var ar = PF.cur();
    if (i < S.cu) { ar.sel = i; G.sfx('click'); return; }
    if (i > S.cu) { G.toast('Unlock ' + CR[S.cu].n + ' first'); G.sfx('err'); return; }
    if (S.cash < CR[i].c) { G.sfx('err'); FX.shk = 0.6; return; } S.cash -= CR[i].c; S.cu++; S.cuMax = Math.max(S.cuMax, S.cu); ar.sel = i; G.sfx('buy');
    FX.banners.push({ k: 'new', t: 0, dur: 3.4, c: i }); PF.newSfx(); PF.confetti(G.W / 2, G.H * 0.5, 50); Platform.happyTime(); FX.patchJ = 1; G.vibrate([20, 30, 20]);
  };
  PF.buyUp = function (u, where) {
    var c = PF.upCost(u); if (S[u.id] >= u.max) return false; if (S.cash < c) { G.sfx('err'); FX.shk = 0.6; return false; }
    S.cash -= c; S[u.id]++; G.sfx('buy'); G.vibrate(15); FX.patchJ = 0.8; if (where) { PF.burstAt(where.x, where.y, 12, '#ffd93a'); PF.ringAt(where.x, where.y, '#ffd93a', 70); } return true;
  };
  PF.switchArea = function (a) {
    if (a === S.cur || a >= S.areas.length) return; S.cur = a; FX.areaFade = 1; G.sfx('whoosh'); G.bgm = { bpm: 96 + a * 4, root: AR[a].root, drums: a > 0 }; PF.amb(); G.vibrate(10);
  };
  PF.buyArea = function (a) {
    if (a !== S.areas.length) { G.toast('Open the previous area first'); G.sfx('err'); return; }
    if (S.cash < AR[a].cost) { G.sfx('err'); FX.shk = 0.6; G.toast('Need $' + G.fmt(AR[a].cost)); return; }
    S.cash -= AR[a].cost; var na = PF.newArea(4); na.sel = AR[a].crops[0]; S.areas.push(na); PF.switchArea(a);
    FX.banners.push({ k: 'area', t: 0, dur: 3.6, a: a }); PF.newSfx(); PF.confetti(G.W / 2, G.H * 0.45, 70); Platform.happyTime(); FX.patchJ = 1; G.vibrate([30, 40, 30]);
  };
  PF.ripenArea = function (ai) {
    var ar = S.areas[ai], n = 0; for (var k = 0; k < ar.np; k++) { var p = ar.plots[k]; if (p.c >= 0 && PF.prog(p) < 1) { p.p = now() - PF.growMs(p.c) - 1; n++; } }
    if (n && ai === S.cur) for (k = 0; k < ar.np; k++) { var r = PF.plotRect(k); PF.burstAt(r.x + r.w / 2, r.y + r.h / 2, 3, '#9ee07a'); }
    return n;
  };

  /* ---------- animals ---------- */
  PF.buyAnimal = function (i) {
    var an = S.an[i]; if (an.n >= PF.ANMAX) return; var c = PF.anCost(i, an.n);
    if (S.areas.length <= PF.AN[i].area) { G.toast('Open ' + AR[PF.AN[i].area].n + ' first'); G.sfx('err'); return; }
    if (S.cash < c) { G.sfx('err'); FX.shk = 0.6; return; } S.cash -= c; an.n++; G.sfx('buy'); PF.cluckSfx(); G.vibrate(15);
  };
  PF.collectAn = function (i, auto) {
    var an = S.an[i], n = Math.floor(an.rdy); if (n <= 0) return 0; an.rdy -= n; var g = PF.AN[i].out; PF.addInv(g, n); S.stats.collects += n;
    if (!auto) { PF.cluckSfx(); G.vibrate(10); }
    if (PF.L.barn && !PF.blind) { var b = PF.L.barn, sw = b.w / 5, x = b.x + sw * i + sw / 2, y = b.y + b.h * 0.4; G.float('+' + n + ' ' + PF.GOODS[g].n, x, y - 10, '#fff', 13); PF.floatItem(g, n, x, y); PF.burstAt(x, y, 3, PF.AN[i].col); }
    return n;
  };
  PF.sellGoods = function (id, all) {
    var n = PF.inv(id), v = PF.GOODS[id] && PF.GOODS[id].v; if (!n || !v) return 0; var tot = n * v * PF.incMultSell(); S.inv[id] = 0; PF.gain(tot); return tot;
  };
  PF.incMultSell = function () { return (1 + 0.25 * S.bskLv) * (1 + 0.25 * PF.perk(0)) * (1 + 0.05 * S.prestiges) * G.boostMult(); };

  /* ---------- kitchen ---------- */
  PF.canCook = function (ri) { var r = PF.REC[ri]; return r.inp.every(function (i) { return PF.inv(i[0]) >= i[1]; }); };
  PF.freeSlot = function () { for (var j = 0; j < S.craft.n; j++) if (!S.craft.slots[j]) return j; return -1; };
  PF.startCook = function (ri, slot) {
    var j = slot === undefined ? PF.freeSlot() : slot; if (j < 0) { G.toast('All stoves are busy'); G.sfx('err'); return false; }
    if (!PF.canCook(ri)) { G.sfx('err'); G.toast('Not enough ingredients'); return false; }
    var r = PF.REC[ri]; r.inp.forEach(function (i) { S.inv[i[0]] -= i[1]; }); S.craft.slots[j] = { r: ri, end: now() + PF.cookSec(r) * 1000 }; S.craft.rep[j] = ri; G.sfx('click'); return true;
  };
  PF.collectCook = function (j, auto) {
    var s = S.craft.slots[j]; if (!s || s.end > now()) return false; var r = PF.REC[s.r]; PF.addInv(r.out, 1); S.stats.crafts++; S.craft.slots[j] = null; if (!auto) { G.sfx('buy'); G.vibrate(15); }
    return true;
  };
  PF.finishCook = function (j) { var s = S.craft.slots[j]; if (s) s.end = now() - 1; };

  /* ---------- orders ---------- */
  PF.obtainable = function () {
    var set = {}, i; for (i = 0; i < S.cu; i++) set['' + i] = 1; PF.AN.forEach(function (a, k) { if (S.an[k].n > 0) set[a.out] = 1; });
    var ch = true; while (ch) { ch = false; PF.REC.forEach(function (r) { if (!set[r.out] && r.inp.every(function (x) { return set[x[0]]; })) { set[r.out] = 1; ch = true; } }); }
    return Object.keys(set);
  };
  PF.genOrder = function () {
    var items = PF.obtainable(); if (!items.length) return null;
    var nl = 1 + (Math.random() < 0.45 && items.length > 2 ? 1 : 0) + (Math.random() < 0.15 && items.length > 4 ? 1 : 0), req = [], used = {}, rew = 0, tries = 0;
    while (req.length < nl && tries++ < 30) {
      var pool = []; items.forEach(function (id) { var w = PF.itemIsCrop(id) ? 2 : 1.4; if (parseInt(id, 10) >= S.cu - 3 && PF.itemIsCrop(id)) w += 1; for (var q = 0; q < w * 2; q++) pool.push(id); });
      var id = pool[Math.floor(Math.random() * pool.length)]; if (used[id]) continue; used[id] = 1; var qty;
      if (PF.itemIsCrop(id)) qty = Math.max(2, Math.min(18, Math.round(rr(6, 12) * Math.max(0.35, 1 / Math.sqrt(CR[+id].g / 10))))); else if (PF.GOODS[id].v > 0 && PF.REC.some(function (r) { return r.out === id; })) qty = Math.round(rr(1, 3)); else qty = Math.round(rr(2, 5));
      if (nl > 1) qty = Math.max(1, Math.round(qty * 0.7));
      req.push([id, qty]); rew += qty * PF.itemVal(id) * (PF.itemIsCrop(id) ? 2.2 : 1.8);
    }
    if (!req.length) return null;
    return { req: req, rew: Math.round(rew * PF.incMultSell() / G.boostMult()), sun: (S.prestiges > 0 || S.run > 5e6) && Math.random() < 0.08 ? 1 : 0 };
  };
  PF.orderOk = function (o) { return o && o.req && o.req.every(function (r) { return PF.inv(r[0]) >= r[1]; }); };
  PF.deliver = function (i) {
    var o = S.orders[i]; if (!PF.orderOk(o)) { G.sfx('err'); return false; }
    o.req.forEach(function (r) { S.inv[r[0]] -= r[1]; }); var rew = o.rew * (PF.EV === 'market' ? 2 : 1); PF.gain(rew); if (o.sun) { S.sun += o.sun; S.sunAll += o.sun; }
    S.stats.orders++; S.orders[i] = { cd: now() + rr(6000, 14000) }; G.sfx('win'); G.vibrate([15, 20, 15]); FX.patchJ = 1; return { rew: rew, sun: o.sun };
  };
  PF.skipOrder = function (i) { S.orders[i] = { cd: now() + 2000 }; };

  /* ---------- seed cart ---------- */
  PF.restock = function () {
    var pool = PF.CART.filter(function (c) { return !c.rare; }), pick = [];
    while (pick.length < 3) { var c = pool[Math.floor(Math.random() * pool.length)]; if (pick.indexOf(c) < 0) pick.push(c); }
    var rare = PF.CART.filter(function (c) { return c.rare; })[0], fourth = (S.cart.n % 4 === 3 || Math.random() < 0.25) ? rare : null;
    if (!fourth) { do { c = pool[Math.floor(Math.random() * pool.length)]; } while (pick.indexOf(c) >= 0); fourth = c; } pick.push(fourth);
    S.cart = { at: now() + PF.cartInterval(), items: pick.map(function (c) { return { id: c.id, stock: c.stock }; }), seen: false, n: S.cart.n + 1 };
  };
  PF.cartDef = function (id) { for (var i = 0; i < PF.CART.length; i++) if (PF.CART[i].id === id) return PF.CART[i]; };
  PF.cartPrice = function (it) { var d = PF.cartDef(it.id); return Math.max(d.rare ? 5000 : 60, Math.round(PF.incPS() * 60 * d.mins)); };
  PF.randomGoods = function (n) {
    var ids = PF.obtainable().filter(function (x) { return !PF.itemIsCrop(x); }); if (!ids.length) ids = PF.obtainable().slice(-3);
    for (var i = 0; i < n; i++) { var id = ids[Math.floor(Math.random() * ids.length)]; PF.addInv(id, 1); }
  };
  PF.buyCart = function (idx) {
    var it = S.cart.items[idx]; if (!it || it.stock <= 0) { G.sfx('err'); return false; } var d = PF.cartDef(it.id), pr = PF.cartPrice(it);
    if (S.cash < pr) { G.sfx('err'); FX.shk = 0.6; return false; } S.cash -= pr; it.stock--; PF.applyCart(it.id); G.sfx('buy'); G.vibrate(15); return true;
  };
  PF.applyCart = function (id) {
    var n = now();
    if (id === 'gold') S.buff.gold += 12; else if (id === 'sprinkler') PF.ripenArea(S.cur); else if (id === 'fert') S.buff.fast = Math.max(S.buff.fast, n) + 180000;
    else if (id === 'sack') { var v = PF.incPS() * 360; PF.gain(v); PF.spawnCoins(G.W / 2, G.H / 2, 12); G.float('+$' + G.fmt(v), G.W / 2, G.H / 2, '#ffd93a', 22); } else if (id === 'clover') S.buff.clover = Math.max(S.buff.clover, n) + 300000;
    else if (id === 'crate') PF.randomGoods(8 + Math.floor(Math.random() * 5)); else if (id === 'tonic') S.buff.tonic = Math.max(S.buff.tonic, n) + 300000; else if (id === 'sunpouch') { S.sun++; S.sunAll++; }
  };

  /* ---------- prestige (Harvest Festival) ---------- */
  PF.FEST_MIN = 2e5;
  PF.festSeeds = function () { return Math.floor(Math.sqrt(S.run / PF.FEST_MIN)); };
  PF.canFestival = function () { return S.run >= PF.FEST_MIN && PF.festSeeds() >= 1; };
  PF.festival = function () {
    var gainS = PF.festSeeds(); if (gainS < 1) return false;
    var keep = { sun: S.sun + gainS, sunAll: S.sunAll + gainS, perks: S.perks, prestiges: S.prestiges + 1, bestRun: Math.max(S.bestRun, S.run), ach: S.ach, achClaimed: S.achClaimed, stats: S.stats, daily: S.daily, snd: S.snd, mus: S.mus, vib: S.vib, firstT: S.firstT, cuMax: S.cuMax,
      q: S.q, qp: S.qp, qBase: 0, bestCombo: 0, tut: 3, total: S.total, boostUntil: S.boostUntil, ver: S.ver };
    var d = PF.defaults(); for (var k in d) S[k] = d[k]; for (k in keep) S[k] = keep[k];
    S.cash = PF.startCash(PF.perk(2)); S.run = 0; S.qBase = S.total; var na = 1 + PF.perk(3);
    for (var i = 1; i < na && i < PF.NA; i++) { var ar = PF.newArea(4); ar.sel = AR[i].crops[0]; S.areas.push(ar); }
    S.helperLv = PF.perk(5) * 2; S.cart.at = 0; S.cur = 0; S.stats.prestiges = S.prestiges; FX.pulls.length = 0; FX.coins.length = 0; FX.combo = 0;
    PF.orders(); G.bgm = { bpm: 96, root: AR[0].root, drums: false }; PF.amb(); G.saveNow(); return gainS;
  };
  PF.orders = function () { for (var i = 0; i < S.orders.length; i++) S.orders[i] = { cd: 0 }; };

  /* ---------- achievements ---------- */
  PF.stat = function (st) {
    switch (st) {
      case 'total': return S.total; case 'nA': return S.areas.length; case 'animals': return PF.animals(); case 'maxCombo': return S.stats.maxCombo; case 'cuMax': return Math.max(S.cuMax, S.cu); case 'prestiges': return S.prestiges;
      default: return S.stats[st] || 0;
    }
  };
  PF.achReward = function (a) { return { coins: Math.max(200, Math.round(PF.incPS() * 60 * a.r)), sun: a.r >= 20 ? 2 : a.r >= 8 ? 1 : 0 }; };
  PF.claimAch = function (a) {
    if (!S.ach[a.id] || S.achClaimed[a.id]) return false; S.achClaimed[a.id] = 1; var r = PF.achReward(a); PF.gain(r.coins); S.sun += r.sun; S.sunAll += r.sun; G.sfx('win'); G.vibrate(20); return r;
  };
  PF.achCount = function () { var n = 0; PF.ACH.forEach(function (a) { if (S.achClaimed[a.id]) n++; }); return n; };
  PF.achClaimable = function () { var n = 0; PF.ACH.forEach(function (a) { if (S.ach[a.id] && !S.achClaimed[a.id]) n++; }); return n; };
  function scanAch() {
    PF.ACH.forEach(function (a) { if (!S.ach[a.id] && PF.stat(a.st) >= a.g) { S.ach[a.id] = 1; FX.achQ.push({ a: a, t: 0 }); G.sfx('pop'); } });
  }

  /* ---------- daily ---------- */
  PF.dailyState = function () {
    var today = PF.dayKey(Date.now()), d = S.daily; if (d.last === today) return { can: false, day: d.streak };
    var y = PF.dayKey(Date.now() - 86400000), streak = d.last === y ? d.streak + 1 : 1; return { can: true, day: streak, today: today };
  };
  PF.claimDaily = function (dbl) {
    var st = PF.dailyState(); if (!st.can) return null; var idx = (st.day - 1) % 7, r = PF.DAILY[idx], m = dbl ? 2 : 1, out = { txt: r.txt };
    S.daily = { last: st.today, streak: st.day, claimed: true }; S.stats.dailies++;
    if (r.t === 'coins') { var v = Math.max(100, PF.incPS() * 60 * r.m) * m; PF.gain(v); out.coins = v; } else if (r.t === 'cart') { PF.restock(); } else if (r.t === 'boost') S.boostUntil = Math.max(S.boostUntil, now()) + r.min * 60000 * m;
    else if (r.t === 'crate') PF.randomGoods(14 * m); else if (r.t === 'sun') { S.sun += r.n * m; S.sunAll += r.n * m; var v2 = Math.max(500, PF.incPS() * 60 * r.m) * m; PF.gain(v2); out.coins = v2; }
    G.sfx('win'); return out;
  };

  /* ---------- offline ---------- */
  PF.offlineCalc = function (away) {
    state2(); var secs = Math.min(away, PF.offlineCap()), coins = 0, items = 0;
    if (S.helperLv > 0) coins = PF.incPS() * PF.offlineEff() * secs;
    S.an.forEach(function (an, i) { if (an.n > 0) { var add = secs * an.n * PF.anSpeed() / PF.AN[i].t, room = Math.max(0, PF.anCap() - an.rdy); var got = Math.min(room, add); an.rdy += got; items += Math.floor(got); } });
    return { coins: coins, items: items, secs: secs, away: away };
  };
  function state2() { S = G.save; PF.S = S; }

  /* ---------- ambient particles per area ---------- */
  PF.amb = function () {
    FX.amb = []; for (var i = 0; i < 18; i++) FX.amb.push({ x: Math.random(), y: Math.random(), s: rr(0.5, 1.4), ph: rr(0, 6.28), sp: rr(0.4, 1) });
  };
  PF.amb();

  /* ---------- the big per-frame simulation ---------- */
  var secT = 0;
  PF.sim = function (dt) {
    var n = now(), i, j;
    PF.T += dt; FX.comboT = Math.max(0, FX.comboT - dt); if (FX.comboT === 0) FX.combo = 0;
    var ev = PF.event(Date.now()); PF.EV = ev.active ? ev.ev.id : ''; PF.evInfo = ev;
    // animals
    for (i = 0; i < 5; i++) { var an = S.an[i]; if (an.n > 0) { an.rdy = Math.min(PF.anCap(), an.rdy + dt * an.n * PF.anSpeed() / PF.AN[i].t); } }
    // helper (Patch)
    var hi = PF.helperInt();
    if (hi > 0) {
      FX.helperT += dt;
      if (FX.helperT >= hi) {
        FX.helperT = 0; var did = false, order = [S.cur], a;
        for (a = 0; a < S.areas.length; a++) if (a !== S.cur) order.push(a);
        for (a = 0; a < order.length && !did; a++) { var ar = S.areas[order[a]]; for (j = 0; j < ar.np && !did; j++) if (PF.prog(ar.plots[j]) >= 1) { PF.harvest(order[a], j, true); did = true; } }
        for (a = 0; a < order.length && !did; a++) { ar = S.areas[order[a]]; if (ar.sel >= S.cu) continue; for (j = 0; j < ar.np && !did; j++) if (ar.plots[j].c < 0) { PF.plant(order[a], j, true); did = true; } }
        if (did) FX.helperAct = 1;
      }
    }
    FX.helperAct = Math.max(0, FX.helperAct - dt * 2.5);
    // herder
    var hr = PF.herdInt(); if (hr > 0) { FX.herdT += dt; if (FX.herdT >= hr) { FX.herdT = 0; for (i = 0; i < 5; i++) if (S.an[i].rdy >= 1) { PF.collectAn(i, true); break; } } }
    // kitchen
    for (j = 0; j < S.craft.n; j++) {
      var sl = S.craft.slots[j]; if (sl && sl.end <= n && S.chefLv > 0) { var rep = S.craft.rep[j]; PF.collectCook(j, true); if (rep >= 0 && PF.canCook(rep)) PF.startCook(rep, j); }
    }
    secT += dt;
    if (secT >= 0.5) {
      secT = 0;
      if (n >= S.cart.at) PF.restock();
      for (i = 0; i < S.orders.length; i++) { var o = S.orders[i]; if (!o || (o.cd !== undefined && o.cd <= n && PF.unlocked('orders'))) { var no = PF.genOrder(); S.orders[i] = no || { cd: n + 5000 }; } }
      scanAch();
    }
    // lucky bird
    if (S.tut >= 3 && !FX.bird) { FX.birdT -= dt; if (FX.birdT <= 0) { FX.birdT = rr(55, 95); var fy = L().field.y + rr(0.15, 0.85) * L().field.h, left = Math.random() < 0.5; FX.bird = { x: left ? -40 : G.W + 40, y: fy, vx: (left ? 1 : -1) * rr(90, 130), t: 0, base: fy }; G.sfx('whoosh'); } }
    if (FX.bird) { var b = FX.bird; b.t += dt; b.x += b.vx * dt; b.y = b.base + Math.sin(b.t * 2.2) * 26; if (b.x < -80 || b.x > G.W + 80) FX.bird = null; }
  };
  PF.tapBird = function () {
    var b = FX.bird; if (!b) return; var v = Math.max(30, PF.incPS() * 45); PF.gain(v); S.stats.birds++; PF.spawnCoins(b.x, b.y, 10); PF.burstAt(b.x, b.y, 12, '#ffe14a', true); G.float('+$' + G.fmt(v), b.x, b.y - 20, '#ffe14a', 20); G.sfx('win'); G.vibrate(25); FX.bird = null; FX.patchJ = 1;
  };
})();
