/* 엔진판 ↔ 원래 규칙(core.js) 다리.
   규칙은 목업과 같은 파일(../core.js, ../data/*.js)을 그대로 쓴다. 여기에는 규칙을 적지 않는다(부르기만 한다).
   엔진(GDScript)은 window.GB 의 함수를 부르고, 답은 전부 JSON 글로 받는다.
   저장은 엔진판만의 자리(majo_eng_v1)에 한다. 목업의 저장(majo_mock_v2)은 건드리지 않는다. */
(function () {
  var C = window.Core, GD = window.GD, S = null, KEY = 'majo_eng_v1';
  if (!C || !GD || !C.newGame) { window.GB = null; console.warn('규칙 파일을 읽지 못했습니다'); return; }
  var HP = {}, HH = {};
  GD.heroines.forEach(function (h) { HP[h.id] = h.portrait || ''; HH[h.id] = h; });
  /* 보낸 곳 → 그 장면의 그림 갈래(목업 화면의 SENDCG 와 같은 짝. 규칙이 아니라 보여 주기) */
  var SENDCG = { rent: ['bug_service', 'bugs', 'egg', 'farm_pest', 'fertilizer', 'water_tank', 'latrine', 'fishing'], cook: ['goblin_cook', 'cook_misc', 'roast', 'skewer'],
    ext: ['water_tank', 'liquor'], meat: ['butcher', 'prep'], trib: ['gift', 'trunk_sale', 'auction'], feed: ['monster_feed', 'bugs', 'feeding'], bm: ['trunk_sale', 'auction', 'onahole'] };
  var EXROOM = { cook: 'rm11', meat: 'rm12', ext: 'rm14', rent: 'rm16' };
  function cgSeq(id, key, salt, max) {
    var h = HH[id], L = SENDCG[key] || [], A = L.filter(function (g) { return h && h.cg && h.cg[g] && h.cg[g].length; });
    if (!A.length) return [];
    var g = A[(salt || 0) % A.length], seen = {}, o = [];
    h.cg[g].forEach(function (c) { var k = c.replace(/_\d+$/, '').replace(/_[b-d]$/, ''); if (!seen[k]) { seen[k] = 1; o.push('cg/' + id + '/' + c + '.webp'); } });
    return o.slice(0, max || 6);
  }
  function r2(v) { return Math.round((v || 0) * 100) / 100; }
  function slotOf(u) { var D = C.deckOf(S); return D.f.indexOf(u.u) >= 0 ? 'f' : D.b.indexOf(u.u) >= 0 ? 'b' : D.r.indexOf(u.u) >= 0 ? 'r' : ''; }
  function U(u) {
    var p = 0;
    try { p = C.bmSellQuote(S, u) || 0; } catch (e) { p = 0; }
    return { u: u.u, id: u.id, nm: u.nm, t: u.t, k: u.kind || '', pt: HP[u.id] || '', p: Math.round(p), dur: Math.round(u.dur || 0), dm: u.durMax || 0 };
  }
  function DU(u) {
    var pw = 0;
    try { pw = C.heroPw(u) || 0; } catch (e) { pw = 0; }
    return { u: u.u, id: u.id, nm: u.nm, t: u.t, k: u.kind || '', pt: HP[u.id] || '', dur: Math.round(u.dur || 0), dm: u.durMax || 0, ty: u.ty || '',
      aff: Math.round(u.aff || 0), obe: Math.round(u.obe || 0), fear: Math.round(u.fear || 0), pw: pw, sl: slotOf(u),
      busy: Math.max(0, Math.round((u.busyT || 0) - C.now(S))), rt: u.rtD === S.day ? 1 : 0, lm: u.limbless || u.empty ? 1 : 0 };
  }
  function troops() { var n = 0; for (var k in S.troops) n += S.troops[k] || 0; return Math.round(n); }
  /* 우리(가축 우리): 등급의 화면 이름, 가장 나쁜 건강, 병영이 바라는 고기 */
  var YN = { o: '소모품', r1: '범용 일반', r2: '범용 중급', r3: '범용 고급' }, YS = { o: '소모품', r1: '일반', r2: '중급', r3: '고급' }, GENT = ['r1', 'r2', 'r3'];
  function penGen() { var n = 0; GENT.forEach(function (t) { n += C.penN(S, t); }); return n; }
  function penMin() { var m = 100; C.BULKT.forEach(function (t) { if (C.penN(S, t) > 0) m = Math.min(m, C.penCond(S, t)); }); return Math.round(m); }
  function lard() { var W = C.bulkWants(S).army; return [Math.round(W.need - W.lack), Math.round(W.need)]; }
  function face(id, t) { var h = HH[id] || {}; return { u: 0, id: id, nm: h.name || id, t: t, pt: HP[id] || '' }; }
  function why() { return S.over ? 'over' : S.B ? 'battle' : (C.duelOn && C.duelOn(S)) ? 'duel' : S.pending ? 'raid' : ''; }
  function odds() {
    try {
      var O = C.warOdds(S), r0 = Math.min(O.r, O.rd), ra = r0 * C.AUTOV.pen;
      return { pw: O.o.pw, fpw: O.f.pw, dw: O.o.dw, fdw: O.f.dw, r: r2(O.r), rd: r2(O.rd), band: O.band, ap: ra >= 1.15 ? 1 : ra < .95 ? 0 : r2((ra - .95) / .2), foe: O.f.nm, nd: O.o.nd };
    } catch (e) { return { pw: 0, fpw: 0, dw: 0, fdw: 0, r: 0, rd: 0, band: '', ap: 0, foe: '', nd: 0 }; }
  }
  function jobs() {
    var now = C.now(S);
    return S.jobs.map(function (j) { var E = C.CFG.exits[j.ex] || {}, tot = (E.days || 1) * 1440; return { ex: j.ex, rm: EXROOM[j.ex] || '', nm: j.u ? j.u.nm : '', left: Math.max(0, Math.round((j.end != null ? j.end : (j.done - 1) * 1440) - now)), tot: tot }; });
  }
  function outs() { return S.out.filter(function (o) { return !o.dorm; }).map(function (o) { return { ex: o.ex, rm: EXROOM[o.ex] || (o.ex === 'teach' ? 'assoc' : ''), nm: o.u.nm, d: Math.max(0, o.back - S.day) }; }); }
  function snap() {
    var up = 0;
    try { up = C.upkeep(S); } catch (e) { up = 0; }
    return {
      day: S.day, hm: S.hm, gold: Math.round(S.gold), title: S.title, tn: C.CFG.titles[S.title] || '',
      karma: Math.round(S.karma), aggr: Math.round(S.aggr), raidD: S.raidD, stage: S.stage || 0, pend: S.pending ? 1 : 0,
      jail: S.jail.map(U), dorm: S.dorm.map(DU), pen: C.penAll(S), po: C.penN(S, 'o'), pg: penGen(), pc: penMin(), lard: lard(), troops: troops(),
      jc: C.jailCap(S), dc: C.dormCap(S), st: Math.max(0, (S.sortieT || 0) - C.now(S)),
      night: C.isNight && C.isNight(S) ? 1 : 0, stop: why(), up: typeof up === 'number' ? Math.round(up) : 0,
      q: [S.quota.done || 0, C.quotaNeed(S), 30 - (S.day - 1) % 30], od: odds(), jobs: jobs(), outs: outs(),
      items: S.items.length, caps: { cook: C.slotsOf(S, 'cook'), ext: C.slotsOf(S, 'ext') }, pact: S.pact ? 1 : 0, lv: (S.me && S.me.lv) || 1, over: S.over ? String(S.over) : ''
    };
  }
  function J(o) { return JSON.stringify(o); }
  function R(r, more) { var o = { ok: r && r.ok ? 1 : 0, msg: (r && r.msg) || '' }; if (more) for (var k in more) o[k] = more[k]; o.s = snap(); return J(o); }
  function unit(u) { for (var i = 0; i < S.jail.length; i++) if (S.jail[i].u === u) return S.jail[i]; for (i = 0; i < S.pen.length; i++) if (S.pen[i].u === u) return S.pen[i]; return null; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return 1; } catch (e) { return 0; } }
  /* 이미 본 그림 컷(히로인×보낸 곳). 규칙의 값이 아니라 보여 주기 쪽의 기억이라 따로 적는다 */
  var SEEN = null;
  function seenAll() { if (!SEEN) { try { SEEN = JSON.parse(localStorage.getItem(KEY + '_seen') || '{}') || {}; } catch (e) { SEEN = {}; } } return SEEN; }
  window.GB = {
    /* 목업은 첫 화면을 그릴 때 「우리에 묶어 두는 방식」(bulkStart)을 켠다. 엔진판도 같은 규칙으로 돈다 */
    init: function (seed) { S = C.newGame(GD, seed); C.bulkStart(S); window.__S = S; return J(snap()); },
    snap: function () { return J(snap()); },
    /* 기어든 소모품은 알림 글이 아니라 우리 방 위의 숫자로 보인다(fly) */
    tick: function (m) {
      var o0 = C.penN(S, 'o'), d0 = S.day, r = C.tick(S, GD, m), d = S.day === d0 ? C.penN(S, 'o') - o0 : 0;
      return J({ ev: (r.ev || []).filter(function (e) { return String(e).indexOf('기어들어') < 0; }).slice(0, 4), fly: d > 0 ? d : 0, s: snap() });
    },
    regions: function () {
      var o = [];
      for (var k in C.REGION) {
        var q = C.sortieQuote(S, k);
        o.push({ k: k, nm: C.REGION[k].nm, n: q.n || 0, cap: q.cap0 || 0, loss: Math.round((q.loss || 0) * 100), r: Math.round((q.r || 0) * 100) / 100, sn: q.sn || '' });
      }
      return J(o);
    },
    /* 잡아 온 소모품·범용은 우리에 수로 쌓인다(bulk, 그중 범용 gen). got 은 따로 끌고 온 네임드. faces = 이번에 늘어난 범용의 얼굴 */
    sortie: function (k) {
      var m0 = {}, faces = [];
      GENT.forEach(function (t) { var M = C.penMix(S, GD, t); m0[t] = {}; for (var id in M) m0[t][id] = M[id]; });
      var r = C.sortie(S, GD, k);
      if (r.ok && r.gen) ['r3', 'r2', 'r1'].forEach(function (t) { var M = C.penMix(S, GD, t); for (var id in M) { var d = M[id] - (m0[t][id] || 0); while (d-- > 0 && faces.length < 6) faces.push(face(id, t)); } });
      return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', nm: r.nm || '', lost: r.lost || 0, bulk: r.bulk || 0, gen: r.gen || 0, used: r.used || 0, faces: faces,
        got: (r.got || []).map(function (u) { var x = U(u); x.to = u.pen ? 'pen' : 'jail'; return x; }), s: snap() });
    },
    sell: function (u) { var x = unit(u), cg = x ? cgSeq(x.id, 'bm', u, 3) : [], r = C.bmSell(S, u); return R(r, { g: r.g || 0, cg: cg }); },
    dorm: function (u) { return R(C.toDorm(S, u)); },
    pen: function (u) { return R(C.bulkPut(S, u) || {}); },
    /* 고른 포로를 보낼 수 있는 곳과 그 값. 보여 줄 순서대로 */
    exits: function (u) {
      var x = unit(u), o = [];
      if (!x) return J(o);
      ['cook', 'meat', 'ext', 'rent'].forEach(function (k) {
        var E = C.CFG.exits[k], lock = k === 'rent' ? C.aLock(S, 'rent') : '', full = E.slots && C.slotsUsed(S, k) >= C.slotsOf(S, k);
        o.push({ k: k, rm: EXROOM[k], nm: E.nm, g: C.price(S, x, k), d: E.days || E.back || 0, lock: lock, full: full ? 1 : 0, keep: E.keep ? 1 : 0 });
      });
      o.push({ k: 'trib', rm: 'trib', nm: '상납', g: 0, d: 0, lock: x.t === 'o' ? '소모품' : '', full: 0, keep: 0 });
      return J(o);
    },
    send: function (u, ex) {
      var x = unit(u), E = C.CFG.exits[ex] || {}, cg = x ? cgSeq(x.id, ex, u) : [], g0 = S.gold, r = C.send(S, u, ex);
      return R(r, { g: Math.round(S.gold - g0), cg: r && r.ok ? cg : [], to: E.to || '', nm: E.nm || '', d: E.days || E.back || 0, rm: EXROOM[ex] || '' });
    },
    trib: function (u) {
      var x = unit(u), cg = x ? cgSeq(x.id, 'trib', u) : [], r = C.tribute(S, u);
      return R(r, { a: r.a || 0, cg: r && r.ok ? cg : [] });
    },
    /* 우리: 묶어 둔 것을 등급별로 세고(mix = 고른 범용 등급에 누가 있는지), 한꺼번에 내보내거나 한 마리를 꺼낸다 */
    penInfo: function (t) {
      var B = C.bulkOf(S), o = [], W = C.bulkWants(S), mix = [];
      C.BULKT.forEach(function (x) { var n = B[x] || 0; if (n || x === 'o') o.push({ t: x, nm: YN[x], sn: YS[x], n: n, cond: Math.round(C.penCond(S, x)) }); });
      if (t && t !== 'o' && B[t]) { var M = C.penMix(S, GD, t); Object.keys(M).sort(function (a, b) { return M[b] - M[a]; }).forEach(function (id) { var f = face(id, t); f.n = M[id]; mix.push(f); }); }
      return J({ tiers: o, ind: S.pen.map(U), rot: C.penRot(S), army: lard(), fert: [Math.round(W.fert.have), W.fert.need], mix: mix });
    },
    /* 우리의 범용 한 마리를 감옥으로(dorm 이면 이어서 숙소로) 꺼낸다 */
    pull: function (t, id, dorm) {
      if (dorm && S.dorm.length >= C.dormCap(S)) return R({ ok: 0, msg: '숙소 가득' });
      var r = C.bulkPull(S, GD, t, id || undefined), x = r.u ? U(r.u) : null, d = null;
      if (r.ok && dorm) d = C.toDorm(S, r.u.u);
      return R(r, { c: x, to: r.ok ? (dorm && d && d.ok ? 'dorm' : 'jail') : '' });
    },
    /* 우리에 묶어 둔 네임드를 감옥으로 */
    penOut: function (u) { var x = unit(u), r = C.penOut(S, u); return R(r, { c: x ? U(x) : null }); },
    massQuote: function (t, n) {
      var B = C.bulkOf(S), m = Math.min(n > 0 ? n : (B[t] || 0), B[t] || 0);
      function q(k, x) { return C.bulkQuote(S, t, k, x); }
      function h(k) { return Math.max(0, Math.min(m, C.bulkHeads(S, t, k))); }
      return J({ n: m, kill: q('kill', m), grind: q('grind', m), army: q('army', h('army')), fert: q('fert', h('fert')), trib: q('trib', h('trib')) });
    },
    mass: function (t, k, n) {
      var B = C.bulkOf(S), m = Math.min(n > 0 ? n : (B[t] || 0), B[t] || 0);
      if (k === 'army' || k === 'fert' || k === 'trib') m = Math.max(0, Math.min(m, C.bulkHeads(S, t, k)));
      var r = C.bulkMass(S, t, k, m);
      return R(r, { k: k, t: t, tn: YN[t] || '', n: r.n || 0, g: r.g || 0, gob: r.gob || 0, kg: r.kg || 0, mana: r.mana || 0, crop: r.crop || 0, a: r.a || 0 });
    },
    /* 병영: 병종마다 수·값·먹이 */
    army: function () {
      var o = [], F = C.foodOf(S);
      Object.keys(C.TROOP).forEach(function (k) {
        var T = C.TROOP[k], n = S.troops[k] || 0, ok = T.g > 0 && !T.lv && !(T.modern && S.title < 1);
        if (!n && !ok) return;
        o.push({ k: k, nm: T.nm, ty: T.ty, n: Math.round(n), g: T.g || 0, ok: ok ? 1 : 0, food: (F[k] || []).length, cap: n > 0 ? C.stockCap(S, k) : 0, full: n > 0 ? C.fullOf(S, k) : 0, vet: Math.floor(C.vetOf(S, k) || 0) });
      });
      return J(o);
    },
    buy: function (k, n) { return R(C.buyTroop(S, k, n)); },
    /* 포로를 병영의 먹이로 넣는다(먹일 자리가 남은, 수가 가장 많은 부대에) */
    feed: function (u) {
      var x = unit(u), F = C.foodOf(S), best = '', bn = 0;
      Object.keys(C.TROOP).forEach(function (k) { var n = S.troops[k] || 0; if (n > bn && (F[k] || []).length < C.stockCap(S, k) && (F[k] !== undefined || C.PREF[k])) { best = k; bn = n; } });
      if (!best) return R({ ok: 0, msg: '먹이 자리 없음' });
      var cg = x ? cgSeq(x.id, 'feed', u, 3) : [], r = C.feedTroop(S, best, u);
      return R(r, { cg: r && r.ok ? cg : [], to: C.TROOP[best].nm });
    },
    /* 작위전: 지금 싸울 상대와 승산 */
    war: function () {
      var w = C.warInfo(S), real = C.warReal(S), q = real ? C.autoQuote(S) : null, road = { open: 1, first: null, left: 0 }, cq = null;
      try { if (S.stage === 1 && !S.pending) road = C.campRoad(S); } catch (e) { road = { open: 1, first: null, left: 0 }; }
      if (road.first) {
        try { var c = C.campQuote(S, road.first, 'me'); if (c && c.t && !c.liege && !c.done) cq = { nm: c.t.nm, kn: c.t.kn || '성', pw: c.pw, mine: c.mine, band: c.band, p: c.p, lost: c.lost, loot: c.loot, cap: c.cap || 0, left: (c.rt || []).length }; } catch (e) { cq = null; }
      }
      return J({ real: real ? 1 : 0, def: w.def ? 1 : 0, foe: w.foe, next: (C.CFG.foes[Math.min(S.title, 4)] || ['', ''])[1], od: odds(), title: S.title, tn2: C.CFG.titles[Math.min(S.title + 1, 6)],
        auto: q ? { p: q.p, lw: q.lostW, ll: q.lostL, g: q.rew.g, cap: q.rew.cap, over: q.over ? 1 : 0 } : null, open: road.open ? 1 : 0, camp: cq });
    },
    auto: function () {
      var r = C.autoWar(S), o = { win: r.win ? 1 : 0, foe: r.foe || '', def: r.def ? 1 : 0, lines: (r.lines || []).slice(0, 5), lost: 0, rew: r.rew || null, up: r.up || null };
      (r.loss || []).forEach(function (x) { o.lost += x[1]; });
      return R(r, o);
    },
    camp: function () {
      var road = C.campRoad(S);
      if (!road.first) return R({ ok: 0, msg: '길이 열려 있다' });
      var r = C.campFight(S, road.first, 'me');
      return R(r, { win: r.win ? 1 : 0, lost: r.lost || 0, loot: r.loot || 0, nm: r.t ? r.t.nm : '', grade: r.grade || '', more: r.more || 0 });
    },
    /* 숙소: 편성·훈련·일과 */
    slot: function (u, k) { return R(C.setSlot(S, u, k || null)); },
    dormInfo: function (u) {
      var d = null;
      for (var i = 0; i < S.dorm.length; i++) if (S.dorm[i].u === u) d = S.dorm[i];
      if (!d) return J({});
      var tr = [], ro = [], D = C.deckOf(S);
      ['str', 'vit', 'agi', 'mag'].forEach(function (k) { var T = C.TRAIN[k], p = C.trainPrev(d, k); tr.push({ k: k, nm: T.nm, v: Math.round(d.st[T.st]), gain: p.gain, cap: p.cap, g: C.trainCost(d, k), stone: p.stone ? 1 : 0 }); });
      Object.keys(C.ROUT).forEach(function (k) { if (C.rtOpen(S, k)) ro.push({ k: k, nm: C.ROUT[k].nm, g: C.ROUT[k].g }); });
      var line = '';
      try { line = C.dLine(S, d) || ''; } catch (e) { line = ''; }
      return J({ tr: tr, ro: ro, line: String(line).replace(/<[^>]+>/g, ''), free: { f: 2 - D.f.length, b: 3 - D.b.length, r: 4 - D.r.length }, traits: (d.tr || []).slice(0, 5), stn: Math.floor(C.stoneN(S) || 0) });
    },
    train: function (u, k) { var r = C.train(S, u, k); return R(r, { gain: r.gain || 0 }); },
    rout: function (u, k) { var r = C.routine(S, u, k); return R(r, { fx: r.fx || '' }); },
    /* 아이템(요리·엑기스 …): 암시장에서 판다 */
    items: function () { return J(S.items.map(function (it) { return { i: it.i, k: it.k, nm: it.nm, g: Math.round(it.g || 0) }; })); },
    sellItem: function (i) { var r = C.sellItem(S, i); return R(r, { g: r.g || 0 }); },
    quests: function () { return J(C.quests(S).map(function (q) { return { id: q.id, from: q.from, main: q.main ? 1 : 0, nm: q.nm, need: q.need, have: q.have, rw: q.rw, done: q.done ? 1 : 0 }; })); },
    /* 어제의 결산(날이 바뀐 직후에 읽는다) */
    last: function () {
      var L = S.last;
      if (!L) return J({});
      return J({ day: L.day, up: Math.round((L.upkeep || 0) + (L.feed || 0)), gold: Math.round(L.gold || 0), inn: (L.in || []).length, dead: (L.dead || []).length, back: (L.back || []).length, pdead: (L.pen && L.pen.dead) || 0, notes: (L.notes || []).slice(0, 3) });
    },
    cg: function (id, key, salt) { return J(cgSeq(id, key, salt)); },
    /* 저장 */
    save: function () { return S ? save() : 0; },
    meta: function () {
      try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || d.v !== 2 || !d.jail) return J({ has: 0 }); return J({ has: 1, day: d.day, tn: C.CFG.titles[d.title] || '', gold: Math.round(d.gold) }); } catch (e) { return J({ has: 0 }); }
    },
    load: function () {
      try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || d.v !== 2 || !d.jail) return J({}); S = d; C.bulkStart(S); window.__S = S; return J(snap()); } catch (e) { return J({}); }
    },
    wipe: function () { SEEN = {}; try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_seen'); } catch (e) { } return 1; },
    /* 처음 보는 것이면 0 을 주고 적어 둔다. 이미 본 것이면 1 */
    seen: function (k) { var M = seenAll(); if (M[k]) return 1; M[k] = 1; try { localStorage.setItem(KEY + '_seen', JSON.stringify(M)); } catch (e) { } return 0; }
  };
  /* 창을 닫거나 다른 앱으로 넘어갈 때 한 번 더 적어 둔다 */
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && window.GB_AUTOSAVE) save(); });
})();
