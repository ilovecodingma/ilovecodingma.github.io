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
    ext: ['water_tank', 'liquor'], meat: ['butcher', 'prep'], trib: ['gift', 'trunk_sale', 'auction'], feed: ['monster_feed', 'bugs', 'feeding'], bm: ['trunk_sale', 'auction', 'onahole'], eat: ['roast', 'skewer', 'cook_misc'] };
  var EXROOM = { cook: 'rm11', meat: 'rm12', ext: 'rm14', rent: 'rm16' };
  var ITROOM = { dish: 'rm11', ext: 'rm14' };
  /* 방 위에 떠 있을 완성품: 방 → [수, 값의 합] */
  function made() { var o = {}; S.items.forEach(function (it) { var rm = ITROOM[it.k]; if (!rm) return; o[rm] = o[rm] || [0, 0]; o[rm][0]++; o[rm][1] += Math.round(it.g || 0); }); return o; }
  /* 간수장: 레벨·경험치·남은 점수(능력·스킬) */
  var NEEDS = null;
  function meS() {
    var m = C.meOf(S);
    if (!NEEDS) { NEEDS = []; for (var l = 1; l <= 8; l++) NEEDS.push(C.need(l)); }
    return { lv: m.lv || 1, exp: Math.round(m.exp || 0), need: C.need(m.lv || 1), pt: m.pt || 0, sp: C.skPt(S), nd: NEEDS };
  }
  /* 먹으면 얻는 경험치와 그 뒤의 레벨. 식을 여기에 다시 적지 않고, 같은 규칙을 사본에 돌려 본다 */
  var EQ = { k: '', v: null };
  function eatQuote(u) {
    var m = C.meOf(S), key = [u, m.lv, Math.round(m.exp), S.day, C.moonOn(S) ? 1 : 0, JSON.stringify(m.sk || {})].join('|');
    if (EQ.k === key) return EQ.v;
    var v = { x: 0, lv: m.lv };
    try { var S2 = JSON.parse(JSON.stringify(S)), r = C.eat(S2, u); if (r && r.ok) v = { x: r.x, lv: S2.me.lv }; } catch (e) { v = { x: 0, lv: m.lv }; }
    EQ = { k: key, v: v };
    return v;
  }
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
  function why() { return S.over ? 'over' : S.B ? 'battle' : (C.duelOn && C.duelOn(S)) ? 'duel' : S.pending ? 'raid' : (S.event && window.MK && !window.MK.off && !window.MK.noev) ? 'event' : ''; }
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
      items: S.items.length, caps: { cook: C.slotsOf(S, 'cook'), ext: C.slotsOf(S, 'ext') }, pact: S.pact ? 1 : 0, lv: (S.me && S.me.lv) || 1, me: meS(), made: made(), over: S.over ? String(S.over) : ''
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
    /* 표적 약탈: 금화를 더 내면 이번 약탈에서 한 마리를 약속받는다(고급·네임드·지목) */
    aims: function () {
      var NM = { r3: '범용 고급 이상', b: '네임드', pin: '지목' }, o = [];
      ['r3', 'b', 'pin'].forEach(function (k) { o.push({ k: k, nm: NM[k], g: C.aimG(S, k) }); });
      return J({ kinds: o, free: C.aimFree(S, GD).map(function (h) { return face(h.id, 'b'); }) });
    },
    sortie: function (k, ak, hid) {
      var m0 = {}, faces = [], A = ak ? { k: ak, hid: hid || undefined } : null;
      GENT.forEach(function (t) { var M = C.penMix(S, GD, t); m0[t] = {}; for (var id in M) m0[t][id] = M[id]; });
      var r = C.sortie(S, GD, k, A);
      if (r.ok && r.gen) ['r3', 'r2', 'r1'].forEach(function (t) { var M = C.penMix(S, GD, t); for (var id in M) { var d = M[id] - (m0[t][id] || 0); while (d-- > 0 && faces.length < 6) faces.push(face(id, t)); } });
      return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', nm: r.nm || '', lost: r.lost || 0, bulk: r.bulk || 0, gen: r.gen || 0, used: r.used || 0, faces: faces, aim: r.aim ? r.aim.u : 0,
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
      var q = eatQuote(u);
      o.push({ k: 'eat', rm: 'room', nm: '먹기', g: q.x, d: 0, lock: '', full: 0, keep: 0, lv: q.lv });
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
    /* 간수장이 먹는다(돌아오지 않는다): 경험치 → 레벨. 레벨이 오르면 늑대인간·점수가 붙는다 */
    eat: function (u) {
      var x = unit(u), cg = x ? cgSeq(x.id, 'eat', u, 4) : [], lv0 = C.meOf(S).lv, w0 = S.troops.wlf || 0, b0 = (S.me.blood || []).length, r = C.eat(S, u);
      return R(r, { x: r.x || 0, up: r.up || 0, lv0: lv0, lv: S.me.lv, st: r.tk ? C.MEST[r.tk] : '', sg: r.tg || 0, wlf: Math.round((S.troops.wlf || 0) - w0),
        blood: (S.me.blood || []).length > b0 ? S.me.blood[S.me.blood.length - 1] : '', cg: r && r.ok ? cg : [] });
    },
    me: function () {
      var m = C.meOf(S), st = [], sk = [];
      Object.keys(C.MEST).forEach(function (k) { st.push({ k: k, nm: C.MEST[k], v: m.st[k] || 0 }); });
      Object.keys(C.SKILL).forEach(function (k) { var X = C.SKILL[k]; sk.push({ k: k, g: X[0], nm: X[1], fx: X[2], v: C.sk(S, k) }); });
      return J({ lv: m.lv || 1, exp: Math.round(m.exp || 0), need: C.need(m.lv || 1), pt: m.pt || 0, sp: C.skPt(S), st: st, sk: sk, blood: (m.blood || []).slice(), wlf: Math.round(S.troops.wlf || 0) });
    },
    stUp: function (k) { return R(C.meSpend(S, k)); },
    skUp: function (k) { return R(C.skUp(S, k)); },
    /* 운명의 저울: 카르마·공격성과 그 까닭(최근 것부터) */
    fate: function () {
      return J({ karma: Math.round(S.karma), aggr: Math.round(S.aggr), log: (S.gl || []).slice(-8).reverse().map(function (x) { return { d: x[0], k: x[1], n: x[2], w: String(x[3] || '') }; }) });
    },
    /* 결산: 이번 달·지난달에 들어온 것과 나간 것(큰 것부터) */
    ledger: function () {
      var L = C.ledger(S);
      function f(x) { return x ? { m: x.m, i: x.i.slice(0, 6).map(function (a) { return [a[0], Math.round(a[1])]; }), o: x.o.slice(0, 6).map(function (a) { return [a[0], Math.round(a[1])]; }), si: Math.round(x.si), so: Math.round(x.so), net: Math.round(x.net) } : null; }
      return J({ now: f(L.now), prev: f(L.prev), gold: Math.round(L.gold), up: (function () { try { return Math.round(C.upkeep(S)); } catch (e) { return 0; } })() });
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
    items: function () { return J(S.items.map(function (it) { return { i: it.i, k: it.k, nm: it.nm, g: Math.round(it.g || 0), rm: ITROOM[it.k] || '' }; })); },
    sellItem: function (i) { var r = C.sellItem(S, i); return R(r, { g: r.g || 0 }); },
    /* 창고: 가진 재료(0 인 것은 뺀다) */
    store: function () {
      var mats = [];
      try {
        var X = C.resRows(S);
        [['stone', '마석', X.stone, ''], ['ore', '광석', X.ore, ''], ['meat', '고기', X.meat, 'kg']].forEach(function (t) { if (t[2] > 0) mats.push({ k: t[0], nm: t[1], n: Math.floor(t[2] * 10) / 10, u: t[3] }); });
        (X.mat || []).forEach(function (m) { if (m.n > 0) mats.push({ k: m.k, nm: m.nm, n: Math.floor(m.n * 10) / 10, u: m.u || '' }); });
      } catch (e) { mats = []; }
      return J({ mats: mats });
    },
    /* 작위전을 보여 줄 때 쓰는 두 군의 모습(규칙의 값 그대로) */
    warView: function () {
      var f = C.warFoe(S), D = C.deckOf(S), ours = [], theirs = [], deck = [], NM = { gob: '고블린', orc: '오크', wlf: '늑대인간', liz: '리자드맨', dog: '마견', hrs: '마물 말', trl: '트롤', hpy: '하피', gun: '총병', nga: '나가', bug: '벌레 떼', can: '대포', min: '미노타우로스' };
      Object.keys(S.troops).forEach(function (k) { var n = Math.round(S.troops[k] || 0); if (n > 0) ours.push({ k: k, nm: NM[k] || (C.TROOP[k] && C.TROOP[k].nm) || k, n: n }); });
      ours.sort(function (a, b) { return b.n - a.n; });
      (f.L || []).forEach(function (x) { theirs.push({ k: x.k, nm: NM[x.k] || x.k, n: x.n }); });
      ['f', 'b'].forEach(function (sl) { (D[sl] || []).forEach(function (u) { for (var i = 0; i < S.dorm.length; i++) if (S.dorm[i].u === u) deck.push(DU(S.dorm[i])); }); });
      return J({ def: f.def ? 1 : 0, foe: f.nm, ours: ours.slice(0, 4), theirs: theirs.slice(0, 4), deck: deck.slice(0, 5), gen: f.gen || 0, n0: ours.reduce(function (a, x) { return a + x.n; }, 0), fn0: theirs.reduce(function (a, x) { return a + x.n; }, 0), od: odds() });
    },
    /* 그 방에서 만든 완성품을 전부 판다(방 위의 물건을 눌렀을 때) */
    sellMade: function (rm) {
      var ids = S.items.filter(function (it) { return ITROOM[it.k] === rm; }).map(function (it) { return it.i; }), g = 0, n = 0;
      ids.forEach(function (i) { var r = C.sellItem(S, i); if (r && r.ok) { g += r.g || 0; n++; } });
      return R({ ok: n > 0 ? 1 : 0 }, { g: Math.round(g), n: n });
    },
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
    seen: function (k) { var M = seenAll(); if (M[k]) return 1; M[k] = 1; try { localStorage.setItem(KEY + '_seen', JSON.stringify(M)); } catch (e) { } return 0; },
    /* 12/25 목업 화면(틀 안)이 판을 통째로 바꿨을 때(새 게임·이 장 처음부터 등) 그 판을 이쪽의 판으로 삼는다 */
    adopt: function () { if (window.__S && window.__S !== S) { S = window.__S; EQ = { k: '', v: null }; C.bulkStart(S); } return 1; }
  };
  /* 갈래 파일(bridge_*.js)이 같이 쓰는 속 도구. 판(S)은 통째로 바뀔 수 있으니 늘 S() 로 읽는다 */
  window.GB._ = { S: function () { return S; }, snap: snap, R: R, J: J, U: U, DU: DU, unit: unit, cgSeq: cgSeq, HH: HH, HP: HP, YN: YN, YS: YS, face: face, SENDCG: SENDCG, EXROOM: EXROOM };
  /* 창을 닫거나 다른 앱으로 넘어갈 때 한 번 더 적어 둔다 */
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && window.GB_AUTOSAVE) save(); });
})();

/* 암시장: 좌판(산지)마다 물건 · 사기 · 「판다」(그대로 포장 / 가공해서).
   규칙은 Core 의 bmOf · bmBuy · bmSell 그대로. 여기에는 무엇을 어느 칸에 보일지만 적는다(목업 화면의 bm3t · V3P.bms · bmDo 와 같은 짝). */
(function () {
  var GB = window.GB, C = window.Core, GD = window.GD;
  if (!GB || !GB._) return;
  var X = GB._;
  var BG = { bk: 'BM_girl', fang: 'BM_troop', wood: 'BM_drug', lamp: 'BM_food', ash: 'BM_gear', sea: 'BM_girl', crown: 'BM_girl', sell: 'BM_girl' };
  var FOC = { BM_girl: [.5, .66], BM_food: [.5, .46], BM_troop: [.5, .3], BM_gear: [.5, .34], BM_drug: [.5, .52] };   /* 띠로 자를 때 주인공이 들어오는 자리 */
  var IT = { heal: 'it_heal', condbuff: 'it_tame', intkeep: 'it_daze', reset: 'it_reset', dish: 'it_dish', ext: 'it_extract', liq: 'it_liquor', stone: 'it_stone', gun: 'it_gun' };
  var PACKSEQ = ['SK_trunk0a_hole', 'SK_trunk0b_mouth', 'SK_trunk0c_eye', 'SK_trunk0e_hose', 'SK_trunk1_stuff', 'SK_trunk2_zip'], ONASEQ = ['SK_trunkX0_cut', 'SK_trunkX1_stuff', 'SK_trunkX2_zip'];
  var CODES = {}, GENC = {};
  function codes(id) {
    if (CODES[id]) return CODES[id];
    var h = X.HH[id], o = [], seen = {};
    if (h && h.cg) Object.keys(h.cg).forEach(function (g) { (h.cg[g] || []).forEach(function (c) { if (!seen[c]) { seen[c] = 1; o.push(c); } }); });
    return (CODES[id] = o);
  }
  /* 그 히로인의 그림 가운데 이름이 맞는(없으면 그 이름으로 시작하는) 첫 장 */
  function codeCG(id, P) {
    var A = codes(id);
    for (var i = 0; i < P.length; i++) {
      var c = A.indexOf(P[i]) >= 0 ? P[i] : '';
      if (!c) for (var j = 0; j < A.length; j++) if (A[j].indexOf(P[i]) === 0) { c = A[j]; break; }
      if (c) return 'cg/' + id + '/' + c + '.webp';
    }
    return '';
  }
  function anyCG(id, L) { var h = X.HH[id]; for (var i = 0; i < L.length; i++) { var A = h && h.cg && h.cg[L[i]]; if (A && A.length) return 'cg/' + id + '/' + A[0] + '.webp'; } return ''; }
  function codeSeq(id, L) { var o = []; L.forEach(function (c) { var p = codeCG(id, [c]); if (p) o.push(p); }); return o; }
  /* 그 아이의 그림이 없을 때 쓰는, 같은 장면의 아무 아이 그림 */
  function genOf(code) { if (GENC[code] == null) { GENC[code] = ''; for (var i = 0; i < GD.heroines.length; i++) { var p = codeCG(GD.heroines[i].id, [code]); if (p) { GENC[code] = p; break; } } } return GENC[code]; }
  function itemPic(o) {
    var n = IT[o.k] || (o.k === 'tdrug' ? (o.tr === '거유' ? 'it_milk' : 'it_fert') : o.k === 'gear' ? ({ w: 'it_weapon', a: 'it_armor', c: 'it_acc' })[o.sl] || '' : o.k === 'troop' ? (o.tk === 'gun' ? 'it_gun' : 'it_merc') : '');
    return n ? 'cg/_item/' + n + '.webp' : '';
  }
  function src(o) { return o.d || C.bmSrc(o); }
  function gate(S) { return S.gateSold ? Math.round((S.gateSold || 0) / 60 * 100) : 0; }
  function troopN(S) { var n = 0; for (var k in S.troops) n += S.troops[k] || 0; return n; }

  /* 좌판 한 칸의 내용. tab = bk(브로커) / 던전 id / sell(판다) */
  GB.bm = function (tab) {
    var S = X.S(), B = C.bmOf(S, GD);
    function cnt(id) { var n = 0; B.L.forEach(function (o) { if (src(o) === id) n++; }); return n; }
    function st(id) { return id === 'bk' || id === 'sell' ? '' : C.dunShut(S, id) ? 'x' : C.dunOpen(S, id) ? 'o' : 'h'; }
    var ids = ['bk'].concat(Object.keys(C.DUN).filter(function (id) { return C.dunOpen(S, id) || cnt(id); }));
    if (tab !== 'sell' && ids.indexOf(tab) < 0) tab = 'bk';
    var tabs = ids.map(function (id) { var D0 = C.DUN[id]; return { id: id, nm: D0 ? D0.nm : '브로커', gd: D0 ? (D0.goods || '') : '아이', n: cnt(id), st: st(id) }; });
    tabs.push({ id: 'sell', nm: '판다', gd: '', n: S.jail.length + S.pen.length, st: '' });
    var bg = BG[tab] || 'BM_girl', out = { tab: tab, st: B.st || 0, dday: 5 - (S.day - 1) % 5, gate: gate(S), tabs: tabs, bg: 'cg/_bg/' + bg + '.webp', foc: FOC[bg] || [.5, .4], gold: Math.round(S.gold), who: null, girls: [], goods: [], sell: [] };
    var D = C.DUN[tab];
    if (D) {
      var d = C.dunSt(S, tab) || {};
      out.who = { nm: D.nm, lord: D.lord, sp: D.sp, stn: C.DUNST[D.st] || '', st: st(tab), rel: d.rel || 0, off: Math.round((d.rel || 0) * C.DUNV.off / 100), shut: Math.max(0, (d.shut || 0) - S.day), tn: C.CFG.titles[D.t] || '', land: 'cg/_world/dun_' + tab + '.webp' };
    }
    if (tab === 'sell') {
      out.sell = S.jail.concat(S.pen).sort(function (a, b) { return C.value(b) - C.value(a); }).map(function (u) { return { u: u.u, id: u.id, nm: u.nm, t: u.t, pt: X.HP[u.id] || '', g: C.bmSellQuote(S, u) }; });
      return X.J(out);
    }
    B.L.forEach(function (o) {
      if (src(o) !== tab) return;
      if (o.k === 'girl' || o.k === 'pack') {
        out.girls.push({ i: o.i, k: o.k, nm: o.nm, g: o.g, t: o.t, id: o.id || '', n: o.n || 1, off: S.gold < o.g ? 1 : 0, note: o.note || '', pt: o.id ? (X.HP[o.id] || '') : '',
          pic: o.k === 'pack' ? 'cg/_bg/MASS_bundle.webp' : (codeCG(o.id, ['BM2_cageM']) || 'cg/' + o.id + '/_portrait.webp') });
        return;
      }
      var key = o.nm + '|' + o.g + '|' + (o.note || ''), f = null;      /* 같은 물건 · 같은 값은 한 장으로 묶어 ×n */
      out.goods.forEach(function (x) { if (x.key === key) f = x; });
      if (f) f.n++;
      else out.goods.push({ key: key, i: o.i, k: o.k, nm: o.nm, g: o.g, g0: o.g0 || 0, note: o.note || '', n: 1, off: S.gold < o.g ? 1 : 0, pic: itemPic(o) });
    });
    return X.J(out);
  };

  /* 산다. to = 산 것이 들어간 곳(jail 감옥 / pen 우리 / army 병영 / item 창고 · 그 밖) — 규칙을 다시 적지 않고, 앞뒤의 수를 견주어 안다 */
  GB.bmBuy = function (i) {
    var S = X.S(), j0 = S.jail.length, p0 = C.penAll(S), t0 = troopN(S), r = C.bmBuy(S, GD, i), o = (r && r.o) || {};
    var to = !r || !r.ok ? '' : S.jail.length > j0 ? 'jail' : C.penAll(S) > p0 ? 'pen' : troopN(S) > t0 ? 'army' : 'item';
    return X.R(r, { nm: o.nm || '', k: o.k || '', g: o.g || 0, n: o.n || 1, to: to, pic: o.k ? (o.k === 'girl' || o.k === 'pack' ? '' : itemPic(o)) : '' });
  };

  /* 「판다」: 그 아이를 파는 두 가지 값 */
  GB.bmQuote = function (u) {
    var S = X.S(), x = X.unit(u);
    if (!x) return X.J({});
    var bgp = 'cg/_bg/BM_girl.webp', own = { pack: codeCG(x.id, ['SK_trunk2_zip', 'SK_trunk1_stuff']) || anyCG(x.id, ['trunk_sale']), ona: codeCG(x.id, ['SK_trunkX0_cut', 'SK_trunkX1_stuff']) || anyCG(x.id, ['onahole']) };
    return X.J({ u: x.u, id: x.id, nm: x.nm, t: x.t, pt: X.HP[x.id] || '', val: Math.round(C.value(x)), pack: C.bmSellQuote(S, x), ona: C.bmSellQuote(S, x, 'ona'), dev: Math.round(C.holeAvg(x)), gate: gate(S),
      pics: [own.pack || genOf('SK_trunk2_zip') || bgp, own.ona || genOf('SK_trunkX0_cut') || bgp] });
  };

  /* 판다. mode = '' 그대로 포장 / 'ona' 가공해서. 뒤에 보여 줄 그림 컷의 내용까지 */
  GB.bmSell = function (u, mode) {
    var S = X.S(), x = X.unit(u);
    if (!x) return X.R({ ok: 0, msg: '없음' });
    var ona = mode === 'ona', sq = codeSeq(x.id, ona ? ONASEQ : PACKSEQ),
      fb = (ona ? anyCG(x.id, ['onahole', 'trunk_sale']) : (codeCG(x.id, ['SL2_market']) || anyCG(x.id, ['trunk_sale']))) || X.HP[x.id] || '',
      g0 = S.gateSold || 0, r = C.bmSell(S, u, ona ? 'ona' : undefined);
    if (r && r.ok) C.tagAdd(S, x, ona ? '오나홀 가공' : '암시장');
    var up = Math.round(((S.gateSold || 0) - g0) / 60 * 100);
    return X.R(r, { g: (r && r.g) || 0, nm: (r && r.nm) || x.nm, id: x.id, t: x.t, cg: sq.length ? sq : (fb ? [fb] : []), head: ona ? '암시장 · 오나홀 가공' : '암시장 · 포장', up: up });
  };
})();

/* 부임 과제(목업의 G1 — src/ui_v3_y.js)를 엔진판의 「목표」로. 조건 · 보상은 목업의 표 그대로(첫 시식 · 숙소 배정 · 첫 조련 +200 G, 첫 출하 +300 G, 하루 경과, 작위전 정찰).
   목업은 이 일을 화면 쪽(g1Tick)에서 하고 Core 에는 함수가 없다 → 같은 조건을 여기서 본다. 깃발(S.g1.d_<id>)은 목업과 같은 것을 쓴다. */
(function () {
  var GB = window.GB, C = window.Core; if (!GB || !GB._) return; var X = GB._;
  var G1 = [
    { id: 'use', nm: '첫 시식', rw: 200, done: function (S) { return (S.cntA || {}).use > 0; } },
    { id: 'dorm', nm: '숙소 배정', rw: 200, done: function (S) { return S.dorm.length > 0; } },
    { id: 'cond', nm: '첫 조련', rw: 200, done: function (S) { return (S.cntA || {}).cond > 0; } },
    { id: 'use2', nm: '첫 출하', rw: 300, done: function (S) { return ['meat', 'eaten', 'ship', 'organ', 'mass', 'cook'].some(function (k) { return C.TT.REC[k].get(S) > 0; }); } },
    { id: 'day', nm: '하루 경과', rw: 0, done: function (S) { return S.day >= 2; } },
    { id: 'war', nm: '작위전 정찰', rw: 0, done: function (S) { return !!(S.g1 || {}).war; } }
  ];
  function st(S) { return (S.g1 = S.g1 || {}); }
  /* 지금 할 것(이미 된 것은 건너뛴다) · 받을 것이 있는지 */
  GB.g1 = function () {
    var S = X.S(), g = st(S);
    if (g.end) return X.J({ end: 1 });
    var due = G1.filter(function (x) { return !g['d_' + x.id] && x.done(S); }).length;
    var cu = G1.filter(function (x) { return !g['d_' + x.id] && !x.done(S); })[0];
    var n = G1.filter(function (x) { return g['d_' + x.id] || x.done(S); }).length;
    return X.J({ end: 0, due: due ? 1 : 0, n: n, all: G1.length, id: cu ? cu.id : '', nm: cu ? cu.nm : '', rw: cu ? cu.rw : 0 });
  };
  /* 된 것에 도장을 찍고 보상을 준다 */
  GB.g1Pay = function () {
    var S = X.S(), g = st(S), got = [], gold = 0;
    if (g.end) return X.R({ ok: 0, msg: '' });
    G1.forEach(function (x) { if (!g['d_' + x.id] && x.done(S)) { g['d_' + x.id] = 1; if (x.rw) { S.gold += x.rw; gold += x.rw; } got.push(x.nm); } });
    var end = G1.every(function (x) { return g['d_' + x.id]; }); if (end) g.end = 1;
    return X.R({ ok: got.length ? 1 : 0, msg: '' }, { got: got, g: gold, end: end ? 1 : 0 });
  };
  GB.g1Seen = function (what) { var S = X.S(); if (what === 'war') st(S).war = 1; return X.J({ ok: 1 }); };
})();

/* 감옥 대장 · 개인 기록(포로를 골랐을 때 뜨는 창) · 채취 창 · 먹이 창.
   규칙은 Core 의 함수·표 그대로 부른다. 여기에는 무엇을 어느 칸에 보일지만 적는다
   (목업 화면의 jail() · jfile3(ui.js 911행) · jpop0 · V3P.jc · flv 창과 같은 짝).
   그림 고르기(codeCG · anyCG · seqCG · jimg · gimg · thumbOf …)는 규칙이 아니라 보여 주기라서 목업과 같은 뜻으로 다시 적었다.
   클릭 연결은 목업에서 같은 선택자를 나중 파일이 덮어쓰므로, 맨 나중 것(ui.js 의 bind3zzb → … → bind3b → 첫 on) 기준으로 따랐다. */
(function () {
  var GB = window.GB, C = window.Core, GD = window.GD;
  if (!GB || !GB._) return;
  var X = GB._;
  var CFG = C.CFG, RT = window.ROUTES || { routes: [], places: {}, uses: [], mass: [] };

  /* ───────── 보여 주기용 작은 도구 ───────── */
  function N(x) { return String(Math.round(x || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function sg(x) { return (x > 0 ? '+' : '') + N(x); }
  function rd(v) { return Math.round(v || 0); }
  function P(id) { return 'cg/' + id + '/_portrait.webp'; }
  function NPCI(k) { return 'cg/_npc/' + k + '.webp'; }
  function BGI(k) { return 'cg/_bg/' + k + '.webp'; }
  var HEAD = { cook: 'F01_goblin_chef', troll: 'F02_troll_captain', smith: 'F03_ogre_smith', lich: 'F04_lich_alchemist', queen: 'F05_insect_queen', butcher: 'F06_orc_butcher', herd: 'F07_goblin_stablehand' };
  var CODES = {};
  function codes(id) {
    if (CODES[id]) return CODES[id];
    var h = X.HH[id], o = [], seen = {};
    if (h && h.cg) Object.keys(h.cg).forEach(function (g) { (h.cg[g] || []).forEach(function (c) { if (!seen[c]) { seen[c] = 1; o.push(c); } }); });
    return (CODES[id] = o);
  }
  /* 그 히로인의 그림 가운데 이름이 맞는(없으면 그 이름으로 시작하는) 첫 장 */
  function codeCG(id, L) {
    var A = codes(id);
    for (var i = 0; i < L.length; i++) {
      var c = A.indexOf(L[i]) >= 0 ? L[i] : '';
      if (!c) for (var j = 0; j < A.length; j++) if (A[j].indexOf(L[i]) === 0) { c = A[j]; break; }
      if (c) return 'cg/' + id + '/' + c + '.webp';
    }
    return '';
  }
  function anyCG(id, L) { var h = X.HH[id]; for (var i = 0; i < (L || []).length; i++) { var A = h && h.cg && h.cg[L[i]]; if (A && A.length) return 'cg/' + id + '/' + A[0] + '.webp'; } return ''; }
  function codeSeq(id, L) { var o = []; L.forEach(function (c) { var p = codeCG(id, [c]); if (p) o.push(p); }); return o; }
  /* 갈래 묶음에서 salt 로 한 갈래를 골라 그 장면들을 순서대로(같은 장면의 다른 씨는 하나로) */
  function seqCG(id, L, salt) {
    var h = X.HH[id], A = (L || []).filter(function (g) { return h && h.cg && h.cg[g] && h.cg[g].length; });
    if (!A.length) return [];
    var g = A[(salt || 0) % A.length], seen = {}, o = [];
    h.cg[g].forEach(function (c) { var k = c.replace(/_\d+$/, '').replace(/_[b-d]$/, ''); if (!seen[k]) { seen[k] = 1; o.push('cg/' + id + '/' + c + '.webp'); } });
    return o.slice(0, 10);
  }
  function uniq(L) { var s = {}, o = []; L.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  var GENC = {};
  function genOf(code) { if (GENC[code] == null) { GENC[code] = ''; for (var i = 0; i < GD.heroines.length; i++) { var p = codeCG(GD.heroines[i].id, [code]); if (p) { GENC[code] = p; break; } } } return GENC[code]; }

  /* 보낸 곳 → 그 장면의 그림 갈래(목업 SENDCG: ui.js 261행 + 537행 + 876행의 덮어쓰기와 같은 순서) */
  var SC = { rent: ['bug_service', 'bugs', 'egg', 'farm_pest', 'fertilizer', 'water_tank', 'latrine', 'fishing'], cook: ['goblin_cook', 'cook_misc', 'roast', 'skewer'], ext: ['water_tank', 'liquor'], meat: ['butcher', 'prep'],
    auction: ['auction', 'trunk_sale', 'onahole', 'strangle'], organ: ['organ'], lab: ['breeding'], trib: ['gift', 'trunk_sale', 'auction'], eat: ['roast', 'skewer', 'cook_misc'], ration: ['monster_feed', 'bugs', 'feeding'] };
  SC.teach = ['textbook', 'assoc_toilet']; SC.lab = ['assoc_toilet', 'textbook'];
  (function () { var by = {}; RT.routes.forEach(function (r) { if (r.genres.length) (by[r.ex] = by[r.ex] || []).push.apply(by[r.ex], r.genres); }); for (var k in by) if (SC[k]) SC[k] = uniq(by[k]); })();
  var RTID = {}; RT.routes.forEach(function (r) { RTID[r.id] = r; });

  /* 감옥 그림: 먹이 단계에 따라 먹는 장면 → 먹이는 장면 → 입고 → 얼굴 */
  var JFEED = { '굶기기': ['ML1', 'ML2', 'ML3'], '보통': ['ML2', 'ML3', 'ML1'], '많이 먹이기': ['ML3', 'ML2', 'ML1'] };
  function jimg(S, u) {
    var L = C.feedLv(S, 'jail') || {};
    return codeCG(u.id, JFEED[L.nm] || JFEED['보통']) || anyCG(u.id, ['feeding']) || codeCG(u.id, ['KD0f_kneel', 'KD5', 'KD8', 'KD10']) || anyCG(u.id, ['intake']) || P(u.id);
  }
  /* 보낼 곳: 그림(그 아이의 그 장면 / 없으면 상대의 얼굴) */
  var THUMB = {
    cook: function (id) { return anyCG(id, SC.cook) || NPCI(HEAD.cook); }, meat: function (id) { return anyCG(id, SC.meat) || NPCI(HEAD.butcher); }, ext: function (id) { return anyCG(id, SC.ext) || NPCI(HEAD.lich); },
    rent: function (id) { return anyCG(id, SC.rent) || NPCI(HEAD.queen); }, smelt: function (id) { return codeCG(id, ['FX2_in', 'FX2_before']) || anyCG(id, ['smelting']) || NPCI(HEAD.smith); },
    unit: function (id) { return anyCG(id, SC.ration) || BGI('BM_troop'); }, trib: function (id) { return anyCG(id, SC.trib) || NPCI('N01a_demon_lord'); },
    teach: function (id) { return anyCG(id, ['textbook', 'assoc_toilet']) || 'cg/generic/TM1_lecture.webp'; },
    bm: function (id) { return codeCG(id, ['SK_trunk2_zip', 'SK_trunk1_stuff', 'SL2_market']) || anyCG(id, ['trunk_sale']) || BGI('BM_girl'); },
    auction: function (id) { return anyCG(id, SC.auction) || NPCI('N04_broker'); }, organ: function (id) { return codeCG(id, ['SK_org1_teary']) || anyCG(id, SC.organ) || NPCI('N05_doctor'); },
    lab: function (id) { return anyCG(id, SC.lab) || BGI('BG35'); }, verdict: function (id) { return codeCG(id, ['SL2_dispMast', 'SL2_market']) || NPCI('N02_assoc_chairman'); },
    dorm: function (id) { return P(id); }, disp: function () { return ''; }
  };
  function thumbOf(u, k) { return THUMB[k] ? THUMB[k](u.id) : ''; }
  function rown(u, r) { return codeCG(u.id, r.codes || []) || anyCG(u.id, r.genres || []); }
  var GIMG = {};
  function gimg(r) {
    if (GIMG[r.id] == null) { var h = null; if (r.m) for (var i = 0; i < GD.heroines.length; i++) if (anyCG(GD.heroines[i].id, r.genres)) { h = GD.heroines[i]; break; } GIMG[r.id] = h ? anyCG(h.id, r.genres) : ''; }
    return GIMG[r.id];
  }
  function rimg(u, r) { var pl = RT.places[r.place] || {}; return rown(u, r) || (pl.hk ? NPCI(HEAD[pl.hk]) : thumbOf(u, r.ex)) || ''; }

  /* 협회 대여 6가지의 그림(목업 ui.js 2128–2139행) */
  var TEACHREP = { 'class': 'TM1_lecture', toilet: 'RT1d_lieL', show: 'LD34_case', pet: 'LD13_kennel_tied', bride: 'LD8_bride_altar', farm: 'LD9_farm_pig' };
  var TEACHGEN = { 'class': 'cg/generic/TM1_lecture.webp', toilet: 'cg/generic/RT1d_lieL.webp', show: 'cg/generic/LD34_case.webp', pet: 'cg/generic/LD13_kennel_tied.webp', bride: 'cg/generic/LD8_bride_altar_v2.webp', farm: 'cg/generic/LD9_farm_pig_v2.webp' };
  var TEACHEND = ['LD34_sold', 'LD38_', 'TM7_after'], TEACHSKIP = { nana: ['TM1_lecture'] };
  var TEACHRT = {}; RT.routes.forEach(function (r) { if (r.ex === 'teach' && r.use) TEACHRT[r.use] = r; });
  function tskip(u, c) { return (TEACHSKIP[u.id] || []).some(function (p) { return c.indexOf(p) === 0; }); }
  function teachAll(u, k) {
    var h = X.HH[u.id], r = TEACHRT[k] || {}, all = codes(u.id), seen = {}, o = [], L = [];
    (r.genres || []).forEach(function (g) { ((h && h.cg && h.cg[g]) || []).forEach(function (c) { L.push(c); }); });
    (r.codes || []).forEach(function (p) { var c = all.indexOf(p) >= 0 ? p : ''; if (!c) for (var j = 0; j < all.length; j++) if (all[j].indexOf(p) === 0) { c = all[j]; break; } if (c) L.push(c); });
    L.forEach(function (c) { if (tskip(u, c)) return; var b = c.replace(/_\d+$/, '').replace(/_[b-d]$/, ''); if (!seen[b]) { seen[b] = 1; o.push(c); } });
    return o;
  }
  function teachSeq(u, k) { return teachAll(u, k).filter(function (c) { return !TEACHEND.some(function (e) { return c.indexOf(e) === 0; }); }); }
  function teachOwn(u, k) {
    var rep = TEACHREP[k];
    if (!tskip(u, rep)) { var p = codeCG(u.id, [rep]); if (p) return p; }
    var c = teachSeq(u, k)[0]; return c ? 'cg/' + u.id + '/' + c + '.webp' : '';
  }
  function teachBest(S, u) {
    return Object.keys(C.TEACHUSE).map(function (k) { return C.teachQuote(S, u, k); }).sort(function (a, b) { return (a.full - b.full) || (b.ev - a.ev); })[0];
  }

  /* 강제 노역 일터(목업 ui.js 1317–1325행) */
  var WKS = ['cook', 'troll', 'smith', 'queen', 'butcher', 'herd', 'fort', 'supply', 'nurse'];
  var WKCODE = { cook: 'LB_kitchen', troll: 'LB_nest', smith: 'LB_smelter', queen: 'LB_seedbed', butcher: 'LB_butchery', herd: 'LB_pen', fort: 'LB_camp', supply: 'LB_supply', nurse: 'LB_delivery' };
  function wkWear(hk) { return C.WORKX[hk] ? C.WORKX[hk].wear : C.DISP[hk][2]; }
  function wkOut(S, u, hk) { return hk === 'cook' ? '조리 −1일' : hk === 'butcher' ? '복종 +' : C.dispOut(S, u, hk); }
  function wkPic(hk, u) {
    var c = WKCODE[hk];
    if (c) return (u && codeCG(u.id, [c])) || 'cg/sakura/' + c + '.webp';
    return hk === 'fort' ? 'cg/_bg/BG41.webp' : hk === 'supply' ? 'cg/_troop/orc.webp' : codeCG('sakura', ['SEQ_HH_07_todeliv']) || 'cg/_bg/BG35.webp';
  }
  function wkPips(a) { return Math.max(1, Math.min(4, Math.round(a * 2))); }

  /* 시식 장면(목업 ui_legacy.js 63행) */
  var USECG = { mouth: ['ST_p2_deep', 'ST_p1_fella', 'TM4_oral', 'L0b_mouth'], breast: ['ST_p4_paizuri', 'ST_p5_grope', 'GK02_oil_breast'], vag: ['TM2_vag', 'SEQ_HH_02x', 'WM1_vag_pov', 'WM0_setup'],
    anal: ['TM3_anal', 'SEQ_HH_b06_anal', 'KP4_enema'], all: ['WM8', 'WM7b', 'ST_p8_spent', 'SEQ_HH_v_cumback', 'TM7_after'] };
  var PACKSEQ = ['SK_trunk0a_hole', 'SK_trunk0b_mouth', 'SK_trunk0c_eye', 'SK_trunk0e_hose', 'SK_trunk1_stuff', 'SK_trunk2_zip'], ONASEQ = ['SK_trunkX0_cut', 'SK_trunkX1_stuff', 'SK_trunkX2_zip'];
  var TORD = { g: 0, b: 1, r3: 2, r2: 3, r1: 4, o: 5 };
  function ogLeft(ms) { return ms >= 1440 ? Math.floor(ms / 1440) + '일' : Math.max(1, Math.round(ms / 60)) + '시간'; }

  /* 병사로 환산(목업 gBest · gTo) */
  function gBest(S) {
    var L = Object.keys(C.TROOP).filter(function (k) { return C.TROOP[k].g && !C.TROOP[k].lv && !(C.TROOP[k].modern && S.title < 1) && C.KPW[k]; });
    return L.sort(function (a, b) { return C.KPW[b] * C.trMul(S, b) / C.TROOP[b].g - C.KPW[a] * C.trMul(S, a) / C.TROOP[a].g; })[0] || 'gob';
  }
  function gTo(S, g) { var k = gBest(S); return C.TROOP[k].nm + ' ' + N(Math.floor(Math.max(0, g) / C.TROOP[k].g)); }
  /* 같은 규칙을 사본에 돌려 보고 본대 전력이 몇 % 변하는지 본다(목업 goalIf) */
  function goalIf(S, fn) {
    if (S.title >= 5) return null;
    var T = JSON.parse(JSON.stringify(S)), O0 = C.warOdds(S);
    try { fn(T); } catch (e) { return null; }
    var O1 = C.warOdds(T);
    return { pw: Math.round((O1.r - O0.r) * 100), dw: Math.round((O1.rd - O0.rd) * 100) };
  }
  function pct(v) { return v ? (v > 0 ? '+' : '') + v + '%' : ''; }

  /* 장면 수집: 한 아이의 그림 수와 본 수(목업 ui.js 1690–1702행 comp) */
  var GAT = null, HCG = {};
  function cgBase(c) { return c.replace(/\.webp$/, '').replace(/_\d+$/, '').replace(/_[b-d]$/, ''); }
  function comp(S, id) {
    if (!GAT) { GAT = {}; RT.routes.forEach(function (r) { (r.genres || []).forEach(function (g) { GAT[g] = GAT[g] || { nm: r.nm }; }); }); (RT.uses || []).forEach(function (u) { (u.genres || []).forEach(function (g) { GAT[g] = GAT[g] || { nm: u.nm.split(' (')[0].split(' · ')[0] }; }); }); }
    if (!HCG[id]) { var h = X.HH[id], by = {}; Object.keys((h && h.cg) || {}).forEach(function (g) { var at = GAT[g] || { nm: '그 밖' }, B = by[at.nm] = by[at.nm] || {}; (h.cg[g] || []).forEach(function (c) { var b = cgBase(c); if (!B[b]) B[b] = 1; }); }); HCG[id] = Object.keys(by).map(function (k) { return Object.keys(by[k]); }); }
    var s = {}; Object.keys((S.seen || {})[id] || {}).forEach(function (f) { s[cgBase(f)] = 1; });
    var n = 0, seen = 0; HCG[id].forEach(function (K) { n += K.length; K.forEach(function (k) { if (s[k]) seen++; }); });
    return { n: n, seen: seen };
  }

  /* ───────── 칸(ACT) 만들기 ───────── */
  function A(id, nm, sub, o) {
    var a = { id: id, nm: nm, sub: sub == null ? '' : String(sub), lock: '', off: 0, pic: '', more: 0 };
    if (o) for (var k in o) a[k] = o[k];
    return a;
  }
  /* 목업 dests(ui.js 475행): 어느 칸이 어떤 값 · 잠김을 갖는가 */
  function dests(S, u) {
    var G = function (k) { return N(C.price(S, u, k)) + ' G'; }, full = function (ex) { return C.slotsUsed(S, ex) >= C.slotsOf(S, ex); }, d = {}, qo = C.orgOf(S), bq = [N(C.bmSellQuote(S, u)), N(C.bmSellQuote(S, u, 'ona'))];
    d.dorm = { val: S.dorm.length + ' / ' + C.dormCap(S), lock: S.dorm.length >= C.dormCap(S) ? '가득' : '' };
    d.cook = { val: G('cook'), lock: full('cook') ? '가득' : '' };
    d.meat = { val: G('meat'), lock: '' };
    d.ext = { val: G('ext'), lock: full('ext') ? '가득' : '' };
    d.rent = { val: G('rent'), lock: '' };
    d.smelt = { val: '장비', lock: '' };
    d.unit = { val: '먹이', lock: '' };
    d.disp = { val: '일당', lock: '' };
    d.trib = { val: '상납', lock: '' };
    d.bm = { val: bq[0] === bq[1] ? bq[0] + ' G' : bq[0] + '~' + bq[1] + ' G', lock: '' };
    d.teach = { val: N(teachBest(S, u).g) + ' G', lock: C.aLock(S, 'teach') };
    d.auction = { val: G('auction'), lock: C.aLock(S, 'auction') };
    d.organ = { val: qo ? '+' + N(C.orgQuote(S, u).g) + ' G' : '', lock: C.aLock(S, 'organ') || (qo ? '' : 'D-' + C.orgIn(S)) };
    d.lab = (function (q) { return { val: '+' + q.n + ' · ×' + q.q, lock: C.aLock(S, 'lab') }; })(C.labQuote(S, u));
    d.verdict = { val: '', lock: C.aLock(S, 'verdict') };
    return d;
  }
  /* 목업 rtile(ui.js 882행): 행선지 한 줄 → 칸. 없으면 null */
  function tileOf(S, u, r, D) {
    var d = D[r.ex];
    if (!d || (r.no && r.no.indexOf(u.t) >= 0) || (r.need && !gimg(r))) return null;
    var lock = d.lock || '', hk = (RT.places[r.place] || {}).hk || '', sub = lock ? '' : d.val, o = { lock: lock }, id;
    if (r.use) {
      var q = C.teachQuote(S, u, r.use), o2 = teachOwn(u, r.use);
      o.pic = o2 || TEACHGEN[r.use];
      if (!lock && q.full) o.off = 1;
      return A('teach:' + r.use, r.nm, lock ? '' : (q.full ? '가득' : '+' + N(q.g) + ' G'), o);
    }
    o.pic = rown(u, r) || gimg(r) || rimg(u, r);
    if (r.m) id = 'rent:' + r.id + ':' + hk;
    else if (r.ex === 'dorm') id = 'dorm';
    else if (r.ex === 'cook') id = C.vesselOf(S, u.u) ? 'mk:cook' : 'send:cook';
    else if (r.ex === 'ext') id = 'send:ext';
    else if (r.ex === 'auction') id = 'send:auction';
    else if (r.ex === 'meat' || r.ex === 'unit' || r.ex === 'bm') { id = r.ex; o.more = 1; }
    else if (r.ex === 'organ') id = 'mk:organ';
    else if (r.ex === 'lab') id = 'mk:lab';
    else id = r.ex;   /* smelt · verdict · trib */
    return A(id, r.nm, sub, o);
  }
  /* 목업 goalLn(ui.js 898행)을 글 한 줄로 */
  function goalLn(S, k, u) {
    if (S.title >= 5) return '';
    var O = C.warOdds(S), f = O.f, W = C.warNeed(S), t;
    if (k === 'dw') t = '별동대 ' + O.o.dw + ' / 적 ' + f.dw + ' ' + O.bandD + (u ? ' · 숙소에 들이면 별동대 후보' : '');
    else if (k === 'pw') t = '본대 ' + N(O.o.pw) + ' / 적 ' + N(f.pw) + ' ' + O.bandT;
    else t = '돈은 병사와 특훈으로 · ' + (W.n > 0 ? '본대 우세까지 ' + C.TROOP[W.k].nm + ' ' + N(W.n) + ' · ' + N(W.g) + ' G' : '본대는 우세');
    return f.nm + ' · ' + t;
  }
  /* 몸 탭의 칸들(목업 ogActs ui.js 1573행) */
  function bodyActs(S, u) {
    var a = [], inJ = S.jail.indexOf(u) >= 0, dm = S.dorm.indexOf(u) >= 0;
    Object.keys(C.HARV).forEach(function (hk) {
      var H = C.HARV[hk], sl = C.ogSlot(u, hk), ok = sl.ok && !(H.min && sl.h < H.min) && sl.h >= 60, kill = !!(H.kill || (H.side && sl.last && C.ORGANS[H.og].vit));
      a.push(A('ogtake:' + hk, H.nm, kill ? '죽음' : '', { off: ok ? 0 : 1 }));
    });
    var sq = !dm && C.ogStripQuote(S, u.u);
    if (sq) {
      var lk = C.aLock(S, 'organ');   /* 규칙(ogStrip)이 협회 관계를 먼저 본다 */
      a.push(A('ogstrip', '해체', '장기 ' + sq.keep + ' · 지육 ' + sq.kg + 'kg', { off: sq.ok === 0 ? 1 : 0, lock: lk }));
      if (sq.tx && sq.tx.ok) a.push(A('ogstrip:tx', '해체 · 박제', '+' + N(sq.tx.g) + ' G · ' + sq.tx.days + '일 · −' + sq.tx.cost, { lock: lk }));
    }
    if (!dm) {
      if (u.lac) a.push(A('milk:' + (u.mkOn ? 0 : 1), u.mkOn ? '착유기 풀기' : '착유기 걸기', C.milkList(S).length + '/' + C.milkCap(S)));
      else a.push(A('milkdrug', '착유약', '−' + C.MILKDRUG + ' G'));
    }
    if (inJ) a.push(A('jc:' + (u.jcOn ? 0 : 1), u.jcOn ? '채취기 풀기' : '채취기 걸기', C.jcList(S).length + '/' + C.jcCap(S)));
    a.push(A('mk:clinic', '의무실', ''));
    return a;
  }
  /* 몸 탭의 장기 표(목업 ogList · ogTags): 화면이 그릴 수 있게 값만 */
  function ogInfo(S, u) {
    C.ogOf(u);
    var f = C.ogFail(u), tags = [C.aboOf(u) + '형'];
    if (typeof u.int === 'number' && C.mindStage) { var m = C.mindStage(u), r = C.mindRate(S, u); tags.push(m.nm + (r.d > 0 ? ' · −' + r.d + '/일' : '') + (r.cap < 100 ? ' · 회복 한도' : '')); }
    if (u.ogBrd) tags.push('번식 개체 · 출산 ' + (u.ogBirth || '?') + '회'); else if (u.ogBirth) tags.push('출산 ' + u.ogBirth + '회');
    if (u.ogKid1) tags.push('신장 1개 (빚)');
    if (u.ogBg) tags.push(String(u.ogBg));
    if (u.ogSterile) tags.push('불임');
    if (u.lac) tags.push('젖 ' + C.milkYield(S, u) + 'L/일' + (u.mkOn ? ' · ' + C.milkQ(S, u).nm + ' +' + C.milkG(S, u) + 'G · 건강 −' + C.milkWear(S, u) + '%/일' : ' · ' + Math.max(0, 7 - (S.day - u.lac.last)) + '일 뒤 마름'));
    if (u.sick) tags.push('감염 · ' + C.SICK[u.sick.k].nm + ' ' + (S.day - u.sick.d + 1) + '일째');
    if (u.ogInj && u.ogInj.d >= S.day - 3) tags.push('부상 · ' + u.ogInj.b);
    if ((u.ogRej || []).some(function (x) { return x.until >= S.day; })) tags.push('이식 · 거부반응 관찰');
    if (f) tags.push('장기 부전 · ' + f);
    var rows = C.ogSheet(u).map(function (r) {
      var seen = !!C.ogSeen(S, u, r.k), hs = seen ? r.side.map(function (s) { return s ? s.h : null; }) : [];
      var gr = seen && r.tx && r.v != null ? (function (v) { return v >= 90 ? '우량' : v >= 75 ? '표준' : v >= 60 ? '한계' : '불가'; })(Math.max.apply(null, r.side.filter(Boolean).map(function (s) { return s.h; }))) : '';
      return { k: r.k, nm: r.nm, tx: r.tx ? 1 : 0, seen: seen ? 1 : 0, v: seen ? (r.v == null ? null : r.v) : null, side: hs, gr: gr, top: seen ? r.top.map(function (t) { return t[0] + ' −' + Math.round(t[1]); }).join(' · ') : '' };
    });
    return { tags: tags, rows: rows };
  }
  function unitPic(S, u) { return jimg(S, u); }

  /* ───────── 정렬한 감옥 목록 ───────── */
  GB.jailInfo = function (sort) {
    var S = X.S(), L = S.jail.slice().sort(function (a, b) { return C.value(b) - C.value(a); }).concat(S.pen), now = C.now(S);
    L = L.map(function (r, i) { return [r, i]; }).sort(function (a, b) {
      var x = a[0], y = b[0], d = sort === 't' ? ((TORD[x.t] != null ? TORD[x.t] : 9) - (TORD[y.t] != null ? TORD[y.t] : 9)) || (C.value(y) - C.value(x)) : sort === 'i' ? x.int - y.int : C.value(y) - C.value(x);
      return d || (a[1] - b[1]);
    }).map(function (p) { return p[0]; });
    var list = L.map(function (r) {
      return { u: r.u, id: r.id, nm: r.nm, t: r.t, pt: X.HP[r.id] || '', pic: jimg(S, r), val: Math.round(C.value(r)), int: r.int, pen: S.pen.indexOf(r) >= 0 ? 1 : 0, badge: r.jcOn ? '채취' : r.mkOn ? '착유' : '', dur: Math.round(r.dur || 0), dm: r.durMax || 0 };
    });
    var outs = S.out.map(function (o) { return { nm: o.u.nm, to: '대여', left: '내일 돌아옴', pt: X.HP[o.u.id] || '' }; })
      .concat(S.jobs.map(function (j) { return { nm: j.u.nm, to: CFG.exits[j.ex].to, left: C.left(S, j.end != null ? j.end : (j.done - 1) * 1440), pt: X.HP[j.u.id] || '' }; }));
    return X.J({ cap: [S.jail.length, C.jailCap(S), S.pen.length, C.penCap(S)], jc: [C.jcList(S).length, C.jcCap(S)], feed: [C.feedLv(S, 'jail').nm, C.feedLv(S, 'pen').nm], list: list, outs: outs });
  };

  /* ───────── 개인 기록 ───────── */
  GB.file = function (uid) {
    var S = X.S(), u = X.unit(uid);
    if (!u) return X.J({ ok: 0, msg: '없음' });
    var D = dests(S, u), inPen = S.pen.indexOf(u) >= 0, w = C.weigh(u), tr = C.traits(u), og = ogInfo(S, u);
    var T = function (id) { var r = RTID[id]; return r ? tileOf(S, u, r, D) : null; }, G = function (L) { return L.map(T).filter(Boolean); };
    /* 빌려주기(목업 rpane): 같은 장소에 둘 이상이면 장소 이름 아래, 하나뿐이면 이름 없이 */
    var lend = [], R = RT.routes.filter(function (r) { return r.grp === 'lend' && r.ex !== 'disp'; }), by = {}, order = [];
    R.forEach(function (r) { if (!by[r.place]) { by[r.place] = []; order.push(r.place); } by[r.place].push(r); });
    order.filter(function (p) { return by[p].length > 1; }).forEach(function (p) {
      var P0 = RT.places[p], a = by[p].map(function (r) { return tileOf(S, u, r, D); }).filter(Boolean);
      if (a.length) lend.push({ nm: '빌려주기 · ' + P0.nm + (P0.who ? ' · ' + P0.who : '') + (p === 'assoc' && S.pact ? ' · 관계 ' + S.rel : ''), a: a });
    });
    var one = R.filter(function (r) { return by[r.place].length === 1; }).map(function (r) { return tileOf(S, u, r, D); }).filter(Boolean);
    if (one.length) lend.push({ nm: '빌려주기', a: one });
    /* 강제 노역 */
    var work = WKS.map(function (hk) {
      var full = C.dispOf(S, hk).length >= C.dispCap(S, hk);
      return A('work:' + hk, C.workAt(hk), full ? '' : wkOut(S, u, hk), { lock: full ? '가득' : '', pic: wkPic(hk, u), pips: wkPips(C.apt(u, hk)) });
    });
    work.push(A('mk:work', '일터 보기', ''));
    var cp = comp(S, u.id);
    var foot = [];
    if (!u.insp) foot.push(A('insp', '신체검사', ''));
    foot.push(A('body', '물 · 관장', '', { more: 1 }));
    foot.push(inPen ? A('pout', '감옥으로', '') : A('bput', '우리에 묶어 둔다', ''));
    if ((u.truth || 0) < 3) foot.push(A('paper', '순직 기사', ''));
    foot.push(A('mk:rec', '회상', cp.seen + ' / ' + cp.n));
    var tags = (u.broken ? ['정신 붕괴'] : []).concat(og.tags);
    return X.J({
      ok: 1, u: u.u, id: u.id, nm: u.nm, t: u.t, tn: CFG.tier[u.t].nm, ty: u.ty || '', pen: inPen ? 1 : 0, pt: X.HP[u.id] || '', pic: jimg(S, u), val: Math.round(C.value(u)), int: rd(u.int), insp: u.insp ? 1 : 0, broken: u.broken ? 1 : 0,
      traits: u.insp ? tr : tr.slice(0, 2).concat(tr.length > 2 ? ['?'] : []),
      w: [w.kg, w.flesh, w.carcass, w.lean],
      bars: [['건강', rd(u.dur), u.durMax], ['체력', rd(u.st.vit), 100], ['정신', rd(u.st.spi), 100]],
      tags: tags,
      tabs: [
        { k: 'raise', nm: '키우기', line: goalLn(S, 'dw', u), g: [{ nm: '', a: G(['dorm', 'cook', 'smelt']) }] },
        { k: 'feed', nm: '먹이기', line: goalLn(S, 'pw'), g: [{ nm: '', a: G(['unit', 'ext', 'lab']) }] },
        { k: 'money', nm: '돈', line: goalLn(S, 'g'), g: [{ nm: '팔기', a: G(['meat', 'bm', 'auction', 'organ', 'verdict', 'trib']) }].concat(lend, [{ nm: '강제 노역', a: work }]) },
        { k: 'body', nm: '몸', line: '', g: [{ nm: '', a: bodyActs(S, u) }] }
      ],
      side: [A('use', '시식', (u.useN || 0) + '번', { more: 1 }), A('gift', '선물', '', { more: 1 }), A('eat', '먹기', '')],
      foot: foot,
      og: og.rows, rec: [cp.seen, cp.n]
    });
  };

  /* ───────── 한 단 더 ───────── */
  GB.sub = function (uid, id) {
    var S = X.S(), u = X.unit(uid), p = String(id).split(':'), k = p[0];
    if (!u) return X.J({ ok: 0, msg: '없음' });
    var o = { ok: 1, title: '', rows: [], note: '', a: [] };
    if (k === 'meat' || k === 'body') {
      var sell = k === 'meat', w = C.weigh(u), q = C.meatQuote(S, u), fav = C.favOf(S, 'butcher');
      o.title = u.nm + ' — ' + (sell ? '고기로 판매' : '몸 상태');
      o.rows = [['지금 무게', w.kg + ' kg' + (Math.abs(q.add) >= .3 ? '  평소보다 ' + sg(q.add) : ''), q.add > 0 ? 'k' : q.add < 0 ? 'r' : ''],
        ['살', w.flesh + ' kg' + (w.fd ? '  ' + sg(w.fd) : ''), w.fd > 0 ? 'k' : w.fd < 0 ? 'r' : ''], ['배설물', w.dung + ' kg', ''], ['위 · 오줌', w.stom + ' · ' + w.urine + ' kg', ''], ['넣은 물', w.water + ' kg / 한계 ' + w.wmax, w.water ? 'k' : '']];
      if (sell) o.rows.push(['도축장 호감', sg(fav), fav < 0 ? 'r' : 'k']);
      o.note = u.burst ? '사망 — 고기값 ×0.3' : '';
      if (!u.burst) Object.keys(C.BODYACT).forEach(function (b) { o.a.push(A('ba:' + b, C.BODYACT[b].nm, ({ water: '위 · 1시간 −25%', waterg: '장 · 1시간 −40%', max: '한계까지', enema: '배설물 · 넣은 물' })[b] || '')); });
      if (sell) Object.keys(C.MEATFORM).forEach(function (f) {
        var F = C.MEATFORM[f], x = C.meatQuote(S, u, f), by = C.meatBy(S, u, f), has = Object.keys(by).length, gq = has ? goalIf(S, function (T) { T.larder = T.larder || {}; Object.keys(by).forEach(function (t) { T.larder[t] = (T.larder[t] || 0) + by[t]; }); }) : null;
        var s = x.kg + ' kg · +' + N(x.g) + ' G · = ' + gTo(S, x.g) + (has ? ' · 병영 고기 ' + Object.keys(by).map(function (t) { return C.TROOP[t].nm + ' +' + by[t] + 'kg'; }).join(' · ') + (gq && gq.pw ? ' 본대 ' + pct(gq.pw) : '') : ' · 부산물 없음') + (x.ocut ? ' · 적출 ' + x.ocut + '곳 −' + x.olost + 'kg ×' + x.ox : '') + (x.det ? ' · 적발 ' + x.det + '%' : '');
        o.a.push(A('mp:' + f, F.nm, s, { pic: '' }));
      });
      return X.J(o);
    }
    if (k === 'unit') {
      o.title = u.nm + ' — 병영 먹이';
      o.note = '먹은 만큼 그 부대가 단련됩니다 (최대 +30%) · 본대 전력에 그대로 들어갑니다';
      Object.keys(C.TROOP).filter(function (t) { return S.troops[t] > 0; }).forEach(function (t) {
        var g = C.vetGain(S, t, u), q = goalIf(S, function (T) { T.vet = T.vet || {}; T.vet[t] = (T.vet[t] || 0) + g; }), L = (C.foodOf(S)[t] || []).length, cap = C.stockCap(S, t), full = L >= cap;
        o.a.push(A('unit:' + t, C.TROOP[t].nm, C.dietNm(t) + ' · 먹이 ' + L + ' / ' + cap + ' · 단련 ' + C.vetOf(S, t) + '% → ' + Math.round((C.vetOf(S, t) + g) * 10) / 10 + '%' + (q && q.pw ? ' · 본대 ' + pct(q.pw) : ''), { off: full ? 1 : 0, pic: 'cg/_troop/' + t + '.webp' }));
      });
      if (!o.a.length) o.note = '부대가 없습니다';
      return X.J(o);
    }
    if (k === 'bm') {
      var dev = Math.round(C.holeAvg(u)), own = { pack: codeCG(u.id, ['SK_trunk2_zip', 'SK_trunk1_stuff']) || anyCG(u.id, ['trunk_sale']), ona: codeCG(u.id, ['SK_trunkX0_cut', 'SK_trunkX1_stuff']) || anyCG(u.id, ['onahole']) };
      o.title = u.nm + ' — 판다';
      o.rows = [['값어치', N(C.value(u)) + ' G', ''], ['개발', String(dev), '']];
      if (S.gateSold) o.rows.push(['다른 던전', '+' + Math.round((S.gateSold || 0) / 60 * 100) + '%', 'r']);
      o.a = [A('bm:pack', '그대로 포장', '+' + N(C.bmSellQuote(S, u)) + ' G', { pic: own.pack || genOf('SK_trunk2_zip') || BGI('BM_girl') }), A('bm:ona', '가공해서', '+' + N(C.bmSellQuote(S, u, 'ona')) + ' G · 개발 ' + dev, { pic: own.ona || genOf('SK_trunkX0_cut') || BGI('BM_girl') })];
      return X.J(o);
    }
    if (k === 'use') {
      o.title = u.nm + ' — 시식';
      o.rows = [['시식', (u.useN || 0) + '번째까지', ''], ['내구', rd(u.dur) + ' / ' + u.durMax, ''], ['지능', String(rd(u.int)), '']];
      var ow = u.ow || 0; if (ow >= 2) o.note = ow >= 3 ? '혹사 ' + ow + '일째 정신 −2/일 · 대여 수입 −' + Math.round((1 - C.owM(u)) * 100) + '% · 휴식 시 회복' : '지침 혹사 임박 · 휴식 시 회복';
      Object.keys(C.USE).forEach(function (kk) {
        var U = C.USE[kk], pv = C.usePrev(S, u, kk), n2 = kk === 'all' ? 'after' : kk;
        o.a.push(A('use:' + kk, U.nm, (kk === 'all' ? '전부' : '개발 ' + Math.round(u.part[kk])) + ' +' + U.d + ' · ' + (pv.virgin ? '처녀 상실 · ' : '') + (pv.die ? '사망 · ' : '') + '공포 +' + pv.fear + ' · 내구 −' + pv.dur, { pic: codeCG(u.id, ['UH1_' + n2].concat(USECG[kk])) || P(u.id) }));
      });
      o.a.push(A('useeat', '시식 후 그대로 먹기', ''));
      return X.J(o);
    }
    if (k === 'gift' && !p[1]) {
      o.title = u.nm + ' — 선물할 시설장 선택';
      o.note = u.t === 'b' || u.t === 'g' ? '파랑 · 금 등급은 시설장에게 선물할 수 없습니다' : '점수가 합격점을 넘어야 받아 줍니다';
      Object.keys(C.HEADS).forEach(function (hk) {
        var q = C.giftScore(S, u, hk), c = C.coopOf(S, hk);
        o.a.push(A('gift:' + hk, C.HEADS[hk].nm, '협력 ' + c + ' · ' + C.coopStage(c) + ' · 점수 ' + q.score + ' / 합격점 ' + q.pass, { more: 1, pic: HEAD[hk] ? NPCI(HEAD[hk]) : '' }));
      });
      return X.J(o);
    }
    if (k === 'gift') {
      var hk2 = p[1], H = C.HEADS[hk2];
      if (!H) return X.J({ ok: 0, msg: '없음' });
      var q2 = C.giftScore(S, u, hk2);
      o.title = H.nm + '에게 — ' + u.nm;
      o.rows = [['점수', q2.score + ' / 합격 ' + q2.pass, q2.ok ? 'k' : 'r']].concat(q2.L.map(function (x) { return [x[0], sg(x[1]), x[1] < 0 ? 'r' : '']; }));
      o.note = q2.ok ? '합격 — 협력도가 오릅니다' : '불합격 — 그 자리에서 먹히고 협력도가 떨어집니다';
      var gl = u.t === 'b' || u.t === 'g' ? '파랑 · 금 등급은 불가' : '';
      o.a = [A('giftgo:' + hk2, '선물 보내기', '', { lock: gl }), A('barter:' + hk2, '넘기고 ' + C.BARTER[hk2].nm + '을(를) 받는다', '')];
      return X.J(o);
    }
    return X.J({ ok: 0, msg: '없음' });
  };

  /* ───────── 누르기 ───────── */
  function resRows(L) { return L.map(function (x) { return [x[0], x[1], x[2] === 'r' ? 'r' : x[2] === 'k' || x[2] === 'g' ? 'k' : '']; }); }
  function txt(L) { return L.filter(function (x) { return x != null && x !== ''; }).map(function (x) { return ['', String(x), '']; }); }
  /* 컷: seq 가 둘 이상이면 그 순서대로, 아니면 한 장 */
  function cut(seq, img, head, sub, l, res) {
    var cg = seq && seq.length > 1 ? seq : (img ? [img] : (seq && seq.length ? seq : []));
    return { cg: cg, head: head, sub: sub, lines: txt(l || []).concat(resRows(res || [])) };
  }
  function ok1(r) { return r && r.ok; }

  /* 목업 sendEx3(ui.js 519행) */
  function sendCut(S, u, k, rt) {
    var g0 = S.gold, k0 = S.karma, hk = rt && RT.places[rt.place] ? RT.places[rt.place].hk : undefined, r = C.send(S, u.u, k, rt && rt.m ? rt.id : undefined, rt && hk), CGL = rt && rt.genres.length ? rt.genres : SC[k], c = null;
    if (ok1(r)) {
      var E = CFG.exits[k], d = S.gold - g0, dk = S.karma - k0, res = [];
      if (d) res.push(['자금', sg(d) + ' G', d > 0 ? 'k' : 'r']);
      if (d > 0) res.push(['= 병사', gTo(S, d), '']);
      if (!E.keep && !E.days) res.push(['', '돌아오지 않음', 'r']);
      if (E.days) res.push(['완성', E.days + '일 뒤', '']);
      if (E.keep) { res.push(['복귀', (E.back || 1) > 1 ? E.back + '일 뒤' : '내일', '']); res.push(['내구', '−' + E.wear, 'r']); }
      if (C.ARELUP[k] && S.pact) res.push(['관계', '+' + C.ARELUP[k], 'k']);
      if (dk > 0) res.push(['카르마', '+' + (Math.round(dk * 10) / 10), 'r']);
      c = cut(seqCG(u.id, CGL, u.u), anyCG(u.id, CGL), rt && rt.m ? E.nm + ' · ' + rt.nm : E.nm, u.nm, [], res);
      if (!E.keep) C.tagAdd(S, u, E.nm);
    }
    return { r: r, cut: c };
  }
  /* 협회 대여(목업 teachgo → teachCut ui.js 2152행) */
  function teachDo(S, u, use) {
    var q = C.teachQuote(S, u, use), r = C.send(S, u.u, 'teach', use), c = null;
    if (ok1(r)) {
      var U = C.TEACHUSE[use], cs = teachSeq(u, use), seq = cs.map(function (x) { return 'cg/' + u.id + '/' + x + '.webp'; }), res = [['대여료', '+' + N(q.g) + ' G', 'k']];
      if (q.rel) res.push(['관계', '+' + q.rel, 'k']);
      res.push(['내구', q.dead ? '소진' : '−' + q.wear, 'r']);
      if (q.p) res.push(['매입 ' + Math.round(q.p * 100) + '%', '+' + N(q.buy) + ' G', 'k']);
      if (q.d) res.push(['폐사 ' + Math.round(q.d * 100) + '%', '배상 +' + N(q.comp) + ' G', 'r']);
      if (q.milk) res.push(['출산', '젖', 'k']);
      res.push(['귀환', 'D-' + q.days, '']);
      c = cut(seq.length > 1 ? seq : [], seq[0] || teachOwn(u, use) || TEACHGEN[use], '협회 대여 · ' + U.nm, u.nm + ' → ' + U.at, [], res);
    }
    return { r: r, cut: c };
  }
  /* 목업 wkPut(ui.js 1355행) */
  function workDo(S, u, hk) {
    var out = wkOut(S, u, hk), risk = Math.round(C.eatRisk(S, hk) * 100), r = C.dispatch(S, u.u, hk), c = null;
    if (ok1(r)) c = cut([], wkPic(hk, u), '강제 노역', r.nm, [C.workAt(hk)], [['날마다', out, 'k'], ['내구', '−' + wkWear(hk), 'r']].concat(risk ? [['먹힘', risk + '%', 'r']] : []));
    return { r: r, cut: c };
  }
  var BAG = { water: ['water_feed', 'water_tank'], waterg: ['enema', 'water_feed'], max: ['water_feed', 'water_tank'], enema: ['enema', 'prep'] };
  var BAX = { water: ['WT1_water', 'WT1', 'KP1_check', 'KP3_vomit'], waterg: ['KP4_enema', 'EN0_enema'], max: ['KP4_enema', 'WT1_water'], enema: ['KP5_release', 'EN1_bucket', 'EN0_enema'] };
  var MEATX = { live: ['WT2_weigh', 'EN2_weigh', 'BC1_drag'], bled: ['BC4_drain2', 'BC3x_hook', 'BC1_drag'], carcass: ['BC5_pale2', 'BC3x_hook', 'BC1_drag'], lean: ['BC5_pale2', 'BC3x_hook', 'BC1_drag'] };

  function DO(S, u, p) {
    var k = p[0], uid = u.u, r, c = null, toast = '';
    if (k === 'dorm') { r = C.toDorm(S, uid); }
    else if (k === 'send') { var s1 = sendCut(S, u, p[1], null); r = s1.r; c = s1.cut; }
    else if (k === 'rent') { var s2 = sendCut(S, u, 'rent', RTID[p[1]]); r = s2.r; c = s2.cut; }
    else if (k === 'teach') { var s3 = teachDo(S, u, p[1]); r = s3.r; c = s3.cut; }
    else if (k === 'work') { var s4 = workDo(S, u, p[1]); r = s4.r; c = s4.cut; }
    else if (k === 'smelt') {
      r = C.smelt(S, uid);
      if (ok1(r)) c = cut([], codeCG(r.id, ['FX2_in', 'FX2_before']) || anyCG(r.id, ['smelting']), '제련', r.nm + ' → 제철소', [r.it.nm + ' +' + r.it.v, '아이템에 추가되었습니다. 숙소 히로인에게 장착할 수 있습니다', C.tagAdd(S, u, '제련')], []);
    }
    else if (k === 'unit') { r = C.feedTroop(S, p[1], uid); if (ok1(r)) toast = r.nm + ' → ' + C.TROOP[p[1]].nm + ' 병영'; }
    else if (k === 'mp') {
      r = C.sendMeat(S, uid, p[1]);
      if (ok1(r)) c = cut([], codeCG(r.id, r.st === 'burst' ? ['WT3', 'KP4x_burst', 'KP2x_burst', 'BC5_pale2'] : r.st === 'caught' ? ['WT2b_vomit', 'KP3_vomit', 'KP1_check'] : MEATX[r.form] || []) || anyCG(r.id, r.water > .5 ? ['water_feed', 'butcher'] : ['butcher', 'prep']),
        '고기', r.nm + ' → 도축장', [r.st === 'burst' ? '터진 고기 — 값 ×0.3' : r.st === 'caught' ? '도축장이 물 먹인 것을 알아챘다 — 값 ×0.7' : C.MEATFORM[r.form].nm + ' · ' + r.kg + ' kg (평소 ' + r.kg0 + ' kg)', '자금 +' + N(r.g) + ' G'], []);
    }
    else if (k === 'ba') {
      r = C.bodyAct(S, uid, p[1]);
      if (ok1(r)) c = cut([], (r.burst && codeCG(r.id, ['WT3', 'KP4x_burst', 'KP2x_burst'])) || codeCG(r.id, BAX[p[1]]) || anyCG(r.id, BAG[p[1]]), C.BODYACT[p[1]].nm, r.nm, r.burst ? ['물을 넣다가 숨이 끊겼다.', '고기로는 값 ×0.3'] : [C.BODYACT[p[1]].note, '지금 ' + r.kg + ' kg'], []);
    }
    else if (k === 'bm') {
      var ona = p[1] === 'ona', sq = codeSeq(u.id, ona ? ONASEQ : PACKSEQ), fb = (ona ? anyCG(u.id, ['onahole', 'trunk_sale']) : codeCG(u.id, ['SL2_market']) || anyCG(u.id, ['trunk_sale'])) || jimg(S, u), g0 = S.gateSold || 0;
      r = C.bmSell(S, uid, ona ? 'ona' : undefined);
      if (ok1(r)) { C.tagAdd(S, u, ona ? '오나홀 가공' : '암시장'); c = cut(sq, fb, ona ? '암시장 · 오나홀 가공' : '암시장 · 포장', r.nm, ['돌아오지 않는다'], [['자금', '+' + N(r.g) + ' G', 'k'], ['다른 던전', '+' + Math.round(((S.gateSold || 0) - g0) / 60 * 100) + '%', 'r']]); }
    }
    else if (k === 'verdict') {
      r = C.verdict(S, uid);
      if (ok1(r)) c = cut([], codeCG(r.id, r.die ? ['ST_d3_dead', 'DP_hang', 'DS1_dead'] : ['SL2_dispMast', 'SL2_market']) || anyCG(r.id, r.die ? ['execution', 'strangle', 'disposal'] : ['auction']), '판결 전시회', r.nm + ' — 「' + (r.die ? '죽음' : '삶') + '」', [r.die ? '그 자리에서 처형됐다' : '남았다 — 다음 전시회에 또 선다'], [['', '+' + N(r.g) + ' G', 'k']]);
    }
    else if (k === 'trib') {
      r = C.tribute(S, uid);
      if (ok1(r)) c = cut(seqCG(u.id, SC.trib, u.u), anyCG(u.id, SC.trib), '마왕에게 상납', u.nm + ' → 마왕성', [C.LORD.trib[u.u % 3], '돌아오지 않습니다 · 마왕의 공격성이 오릅니다', C.tagAdd(S, u, '상납')], []);
    }
    else if (k === 'eat') {
      r = C.eat(S, uid);
      if (ok1(r)) c = cut(seqCG(u.id, SC.eat, u.u), anyCG(u.id, SC.eat), '간수장이 직접 먹습니다. 돌아오지 않습니다', u.nm, ['손이 멈춘다. 이름을 한 번 본다.', C.tagAdd(S, u, '먹었다'), '경험치 +' + r.x + ' · ' + C.MEST[r.tk] + ' +' + r.tg, '헌터증을 서랍에 넣는다.'], []);
    }
    else if (k === 'insp') {
      r = C.inspect(S, uid);
      if (ok1(r)) c = cut([], codeCG(r.id, ['UH4_check', 'KD0f_kneel', 'KD5', 'KD8', 'KD10']) || anyCG(r.id, ['intake']), '신체검사', r.nm, [r.tr.join(' · '), '수치 −10 · 공포 +3'], []);
    }
    else if (k === 'paper') {
      r = C.showPaper(S, uid);
      if (ok1(r)) c = cut([], P(r.id), '신문', r.nm, ['자기 이름이 「순직」으로 실린 신문을 창살 사이로 넣어 줬다.', '협회: ' + r.tr + ' · 협회 증오 +12'], []);
    }
    else if (k === 'pout') { r = C.penOut(S, uid); if (ok1(r)) toast = '감옥으로 옮겼다'; }
    else if (k === 'bput') { r = C.bulkPut(S, uid) || { ok: 0 }; if (ok1(r)) toast = '우리에 묶어 뒀다'; }
    else if (k === 'use') {
      var kk = p[1], u0 = u, b4 = { fear: u0.fear, obe: u0.obe, k: kk === 'all' ? null : kk, part: kk === 'all' ? 0 : u0.part[kk] };
      r = C.useHer(S, uid, kk);
      if (ok1(r)) {
        var nk = kk === 'all' ? 'after' : kk, pre = (r.virgin ? ['UH3_first'] : []).concat(['UH1_' + nk]), seq;
        var ru = [S.jail, S.pen, S.dorm].reduce(function (a, L) { return a || L.filter(function (x) { return x.id === r.id && x.nm === r.nm; })[0]; }, null);
        if (r.dead) seq = seqCG(r.id, ['strangle', 'disposal'], r.n);
        else { var Q = uniq(pre.concat(USECG[kk] || []).map(function (x) { return codeCG(r.id, [x]); }).filter(Boolean)); seq = Q.length >= 2 ? Q : seqCG(r.id, ['breeding', 'textbook', 'strangle', 'fullmoon', 'goblin_cook'], r.n); }
        var res = []; if (r.virgin) res.push(['처녀', '상실', 'r']);
        if (ru) [['공포', ru.fear - b4.fear], ['복종', ru.obe - b4.obe], ['개발', b4.k && ru.part[b4.k] != null ? ru.part[b4.k] - b4.part : 0]].forEach(function (x) { var d = Math.round(x[1]); if (d) res.push([x[0], (d > 0 ? '+' : '') + d, x[0] === '공포' ? 'r' : 'k']); });
        res.push(['내구', String(rd(r.dur)), ''], ['지능', String(rd(r.int)), '']); if (r.made && r.made.length) res.push(['특성', r.made.join(' · '), 'k']);
        c = cut(seq, codeCG(r.id, pre) || codeCG(r.id, USECG[kk]) || anyCG(r.id, ['textbook', 'strangle', 'breeding', 'fullmoon']), '간수장 — ' + C.USE[kk].nm, r.nm,
          [].concat(r.virgin ? ['처녀를 가졌다.'] : [], r.dead ? [r.n + '번째에 숨이 끊겼다.'] : [r.n + '번째 · 내구 ' + rd(r.dur) + ' · 지능 ' + rd(r.int)], r.made.length ? ['특성 「' + r.made.join(' · ') + '」'] : []), res);
      }
    }
    else if (k === 'useeat') {
      r = C.useEat(S, uid);
      if (ok1(r)) c = cut([], codeCG(r.id, ['UH7_eat', 'WM8', 'ST_d3_dead', 'DS1_dead']) || anyCG(r.id, ['fullmoon', 'disposal']), '시식하다가 먹었다', r.nm, [].concat(r.virgin ? ['처녀를 가졌다.'] : [], ['끝나기 전에 목덜미부터 물었다.', '경험치 +' + r.x + (r.up ? ' · 레벨 +' + r.up : '')]), []);
    }
    else if (k === 'giftgo') {
      var hk = p[1]; r = C.gift(S, uid, hk);
      if (ok1(r)) c = cut([], anyCG(r.id, r.pass ? ['gift'] : ['goblin_cook', 'roast', 'monster_feed']), r.pass ? '선물 — 합격' : '선물 — 불합격', r.nm + ' → ' + C.HEADS[hk].nm, [r.score + ' / 합격 ' + r.need, r.pass ? '협력 +' + r.d : '그 자리에서 먹혔다 · 협력 ' + r.d].concat(r.back ? ['답례 — ' + r.back] : []), []);
    }
    else if (k === 'barter') {
      r = C.barter(S, p[1], uid);
      if (ok1(r)) c = cut([], anyCG(r.id, ['gift', 'butcher', 'goblin_cook']), '교환', r.nm + ' → ' + C.HEADS[p[1]].nm, [r.got, r.w], []);
    }
    else if (k === 'ogtake') {
      var hk3 = p[1], img = codeCG(u.id, ['SK_org1_teary']) || anyCG(u.id, ['organ']) || jimg(S, u);
      r = C.ogTake(S, uid, hk3);
      if (ok1(r)) c = cut([], img, '적출 — 보관고', r.nm + ' · ' + C.HARV[hk3].nm, [], [['보관', C.HARV[hk3].nm + ' ' + r.it.h, 'k'], ['보존', ogLeft(r.it.exp - C.now(S)), '']].concat(r.kill ? [['고기', '+' + N(r.meat) + ' G', 'k'], ['', '죽었다', 'r']] : r.dead ? [['', '수술 중 사망', 'r']] : [['', '살아 있다', 'k']]));
    }
    else if (k === 'ogstrip') {
      var img2 = anyCG(u.id, ['organ', 'butcher']) || jimg(S, u);
      r = C.ogStrip(S, uid, p[1] === 'tx' ? 'tx' : undefined);
      if (ok1(r)) c = cut([], img2, '해체 — 보관고 · 도축장', r.nm, [], [['장기', r.its.length + '개 → 보관고', 'k']].concat(r.waste ? [['폐기', r.waste + '개', 'r']] : [], [['암시장 시세', '약 ' + N(r.est) + ' G', ''], ['지육', r.kg + 'kg · +' + N(r.meat) + ' G', 'k']],
        r.tx ? [['박제', '+' + N(r.tx.g) + ' G · D-' + r.tx.days, 'k'], ['제작비', '−' + N(r.tx.cost) + ' G', 'r']] : [], [['', '심장 6시간 · 폐 8시간 안에 처리', 'r']]));
    }
    else if (k === 'milk') { r = C.milkSet(S, uid, +p[1]); if (ok1(r)) toast = r.nm + ' — 착유기 ' + (r.on ? '걸었다' : '풀었다'); }
    else if (k === 'milkdrug') { r = C.milkDrug(S, uid); if (ok1(r)) toast = r.nm + ' — 착유약 −' + N(r.g) + ' G'; }
    else if (k === 'jc') { r = C.jcSet(S, uid, +p[1]); if (ok1(r)) toast = r.nm + ' — 채취기 ' + (r.on ? '걸기' : '풀기'); }
    else if (k === 'mk') r = { ok: 0, msg: '목업 화면에서 여는 칸' };
    else r = { ok: 0, msg: '없는 칸' };
    return { r: r, cut: c, toast: toast };
  }
  GB.act = function (uid, id) {
    var S = X.S(), u = X.unit(uid);
    if (!u) return X.R({ ok: 0, msg: '없음' }, { gone: 1, toast: '없음', g: 0, cut: null });
    var g0 = S.gold, o = DO(S, u, String(id).split(':')), r = o.r || { ok: 0 }, toast = o.toast || (!ok1(r) && r.msg ? r.msg : '');
    return X.R(r, { gone: X.unit(uid) ? 0 : 1, toast: toast, g: Math.round(S.gold - g0), cut: ok1(r) ? o.cut : null });
  };

  /* ───────── 채취 창 ───────── */
  function g1(v) { return v >= 10 ? N(Math.round(v)) : String(Math.round(v * 10) / 10); }
  GB.jc = function () {
    var S = X.S(), L = C.jcList(S), X0 = C.resOf(S), n = Math.floor(X0.juice || 0), g = Math.round(X0.juiceG || 0), JV = C.JUICEV;
    var cand = S.jail.filter(function (u) { return !u.jcOn; }).map(function (u) { return [u, C.jcBot(S, u)]; }).sort(function (a, b) { return (b[1] - a[1]) || (C.value(a[0]) - C.value(b[0])); });
    var day = L.reduce(function (a, u) { return a + C.jcBot(S, u); }, 0);
    return X.J({
      n: L.length, cap: C.jcCap(S), juice: n, day: Math.round(day * 10) / 10,
      slots: L.map(function (u) { var q = C.jcQ(S, u); return { u: u.u, id: u.id, nm: u.nm, pt: X.HP[u.id] || '', dur: Math.round(u.dur || 0), dm: u.durMax || 0, int: rd(u.int), q: q.nm, qn: q.q, bot: C.jcBot(S, u), g: '+' + g1(C.jcG(S, u)) + ' G', pic: codeCG(u.id, ['JC3_machine']) || jimg(S, u) }; }),
      cand: cand.map(function (p) { var u = p[0]; return { u: u.u, id: u.id, nm: u.nm, pt: X.HP[u.id] || '', t: u.t, bot: p[1], g: '+' + g1(C.jcG(S, u)) + ' G' }; }),
      mix: { need: JV.mix, ok: n >= JV.mix ? 1 : 0, n: JV.mixN, have: n },
      sell: { n: n, g: g }
    });
  };
  GB.jcAct = function (kind, uid) {
    var S = X.S(), r, toast = '';
    if (kind === 'on' || kind === 'off') { r = C.jcSet(S, uid, kind === 'on' ? 1 : 0); if (ok1(r)) toast = r.nm + ' — 채취기 ' + (r.on ? '걸기' : '풀기'); }
    else if (kind === 'mix') { r = C.jcMix(S); if (ok1(r)) toast = '조제 — 조련약 · 조련 ' + r.n + '번'; }
    else if (kind === 'sell') { r = C.jcSell(S); if (ok1(r)) toast = '판매 — 애액 ' + r.n + '병 · +' + N(r.g) + ' G'; }
    else r = { ok: 0, msg: '없는 일' };
    return X.R(r, { toast: toast || (!ok1(r) && r.msg ? r.msg : '') });
  };

  /* ───────── 먹이 창 ───────── */
  GB.flv = function () {
    var S = X.S(), rows = [['jail', '감옥', S.jail.length], ['pen', '가축 우리', S.pen.length]].map(function (a) {
      var w = a[0], lv = C.feedLv(S, w), kd = C.feedKind(S, w), x = lv.day[w];
      return { w: w, nm: a[1], n: a[2], lv: C.FEEDLV.indexOf(lv), lvs: C.FEEDLV.map(function (L) { return L.nm; }), kind: C.FEEDKIND.indexOf(kd), kinds: C.FEEDKIND.map(function (K) { return K.nm; }),
        kt: C.FEEDKIND.map(function (K) { return K.meal ? Object.keys(C.OGX[K.meal].d).map(function (o) { return C.ORGANS[o].nm + ' ' + C.OGX[K.meal].d[o]; }).join(' · ') + ' (끼니마다)' : ''; }),
        kg: '살 ' + (x > 0 ? '+' : '−') + Math.abs(x).toFixed(2) + ' kg/일', down: x < 0 ? 1 : 0 };
    });
    return X.J({ cost: C.feedCost(S), rows: rows });
  };
  GB.flvSet = function (w, i) { var S = X.S(), r = C.setFeedLv(S, w, +i); return X.R(r && typeof r === 'object' ? r : { ok: 1 }); };
  GB.flvKind = function (w, i) { var S = X.S(), r = C.setFeedKind(S, w, +i); return X.R(r && typeof r === 'object' ? r : { ok: 1 }); };
})();

/* 가축 우리: 운용(납품 · 조교 · 처분) / 명단 / 소환 / 연구소.
   규칙은 Core 의 bulk* · herd* · preq* · stove* · summon* · labHerd* 그대로. 여기에는 무엇을 어느 칸에 보일지만 적는다
   (목업 화면의 V3P.bulk · V3P.summon · V3P.labh 와 같은 짝). n 은 한 번에 다룰 수(0 = 전부). */
(function () {
  var GB = window.GB, C = window.Core, GD = window.GD;
  if (!GB || !GB._) return;
  var X = GB._, ALL = 1e9;
  var MS = {};
  try { (window.ROUTES.mass || []).forEach(function (m) { MS[m.id] = m; }); } catch (e) { MS = {}; }
  var CODES = {};
  function codes(id) {
    if (CODES[id]) return CODES[id];
    var h = X.HH[id], o = [], seen = {};
    if (h && h.cg) Object.keys(h.cg).forEach(function (g) { (h.cg[g] || []).forEach(function (c) { if (!seen[c]) { seen[c] = 1; o.push(c); } }); });
    return (CODES[id] = o);
  }
  function codeCG(id, p) { var A = codes(id); if (A.indexOf(p) >= 0) return 'cg/' + id + '/' + p + '.webp'; for (var j = 0; j < A.length; j++) if (A[j].indexOf(p) === 0) return 'cg/' + id + '/' + A[j] + '.webp'; return ''; }
  /* 우리에서 한꺼번에 내보낼 때의 장면: 그 장면의 그림을 전부 가진 아이를, 우리에 많은 종류부터 날마다 돌려 가며 고른다(없으면 빈 것 = 늘 쓰는 그림) */
  function mscene(S, id, t) {
    var m = MS[id];
    if (!m || !m.codes) return [];
    var M = C.penMix(S, GD, t), ids = Object.keys(M).filter(function (k) { return M[k] > 0; }).sort(function (a, b) { return M[b] - M[a]; }), o = ids.length ? S.day % ids.length : 0, L = ids.slice(o).concat(ids.slice(0, o));
    for (var i = 0; i < L.length; i++) { var P = []; for (var j = 0; j < m.codes.length; j++) { var p = codeCG(L[i], m.codes[j]); if (p) P.push(p); } if (P.length === m.codes.length) return P; }
    return [];
  }
  function tierOf(S, t) { return (!C.BULKKG[t] || (t !== 'o' && !C.penN(S, t))) ? 'o' : t; }
  function qty(n, have) { return Math.max(0, Math.min(n > 0 ? n : ALL, have || 0)); }
  function tabs(S, f) { var o = []; C.BULKT.forEach(function (x) { var n = f(x); if (x === 'o' || n) o.push({ t: x, nm: X.YN[x], sn: X.YS[x], n: n }); }); return o; }

  /* 운용 · 명단에 쓰는 값 한 묶음 */
  GB.herd = function (t, n) {
    var S = X.S(); t = tierOf(S, t);
    var B = C.bulkOf(S), W = C.bulkWants(S), Q = C.preqOf(S), Tm = C.tameOf(S, t), H = C.herdOf(t), have = B[t] || 0, m = qty(n, have), co = C.penCond(S, t),
      qk = C.bulkQuote(S, t, 'kill', m), hA = Math.min(C.bulkHeads(S, t, 'army'), have), hF = Math.min(C.bulkHeads(S, t, 'fert'), have), hT = t === 'o' ? 0 : Math.min(C.bulkHeads(S, t, 'trib'), have);
    var rk = t === 'o' ? 'banq' : 'slave', q = Q[rk], rh = C.preqHave(S, rk), cal = C.calOf(S), sl = C.stoveLeft(S), M = C.penMix(S, GD, t), mix = [];
    Object.keys(M).sort(function (a, b) { return M[b] - M[a]; }).forEach(function (id) { var f = X.face(id, t); f.n = M[id]; mix.push(f); });
    return X.J({
      t: t, tn: X.YN[t], have: have, all: C.penN(S, t), cond: Math.round(co), die: C.PENDIE, rot: C.penRot(S), kg: C.bulkKg(S, t), mana: C.bulkMana(S, t), n: m,
      tabs: tabs(S, function (x) { return C.penN(S, x); }), ind: S.pen.map(X.U), roll: C.penAll(S), labN: C.labHerdN(S),
      tame: [Tm[1] || 0, Tm[2] || 0], hn: [H[1].nm, H[2].nm], n1: m, n2: qty(n, Tm[1] || 0),
      army: { h: hA, have: Math.round(W.army.need - W.army.lack), need: Math.round(W.army.need), units: W.army.units.filter(function (x) { return x.lack > 0; }).slice(0, 2).map(function (x) { return [C.TROOP[x.k].nm, x.have, x.need]; }) },
      fert: { h: hF, have: Math.round(W.fert.have), need: W.fert.need, pay: C.FERT.pay },
      req: { k: rk, nm: C.PREQ[rk].nm, lock: rk === 'banq' && !S.pact ? '밀약' : '', q: q ? { lvn: H[q.lv].nm, have: rh, n: q.n, pay: rk === 'banq' ? q.n * q.pay : C.slavePay(S, t, q.lv), d: Math.max(0, q.due - S.day), ok: rh >= q.n ? 1 : 0 } : null },
      trib: t === 'o' ? null : { h: hT, done: S.quota.done || 0, need: C.quotaNeed(S), a: C.CFG.tier[t].trib },
      kill: { g: qk.g || 0, gob: qk.gob || 0 }, grind: t === 'o' ? { gob: m * 3 } : null,
      stove: t === 'o' ? { winter: cal.winter ? 1 : 0, left: sl || 0, to: cal.toWinter || 0, need: C.stoveNeed(S), per: C.STOVE.o, wood: C.STOVE.o * C.STOVE.wood } : null,
      mix: mix, dorm: [S.dorm.length, C.dormCap(S)], jail: [S.jail.length, C.jailCap(S)]
    });
  };

  /* 조교: lv 1 · 2 단계 */
  GB.herdTrain = function (t, lv, n) {
    var S = X.S(), r = C.herdTrain(S, t, lv, n > 0 ? n : ALL);
    return X.R(r, { nm: r.nm || '', n: r.n || 0, lost: r.lost || 0, tn: X.YN[t] || '' });
  };
  /* 우리에서 한꺼번에: 납품(army 병영 · fert 비료밭 · trib 마왕성)은 받는 쪽이 바라는 만큼, 처분(kill 집단 도축 · grind 분쇄기)은 고른 수만큼 */
  GB.herdMass = function (t, k, n) {
    var S = X.S(), del = k === 'army' || k === 'fert' || k === 'trib', sc = mscene(S, k, t), r = del ? C.bulkMass(S, t, k) : C.bulkMass(S, t, k, n > 0 ? n : ALL);
    return X.R(r, { k: k, t: t, tn: X.YN[t] || '', n: r.n || 0, g: r.g || 0, gob: r.gob || 0, kg: r.kg || 0, mana: r.mana || 0, crop: r.crop || 0, a: r.a || 0, mx: r.mx || 0, sc: r.ok ? sc : [] });
  };
  /* 요청 납품: banq 협회 연회 / slave 노예 묶음 */
  GB.preq = function (k) {
    var S = X.S(), sc = mscene(S, k, 'o'), r = C.preqFill(S, k);
    return X.R(r, { k: k, nm: (C.PREQ[k] || {}).nm || '', n: r.n || 0, g: r.g || 0, rel: r.rel || 0, sc: r.ok ? sc : [] });
  };
  /* 마법난로에 소모품을 넣는다 */
  GB.stove = function (n) {
    var S = X.S(), r = C.stoveBurn(S, null, n > 0 ? n : C.bulkOf(S).o);
    return X.R(r, { n: r.n || 0, need: r.need || 0, left: r.left || 0 });
  };

  /* 소환: 우리의 무리를 제물로 병력을 부른다(금화를 쓰지 않는다) */
  GB.summonInfo = function (t, k, n) {
    var S = X.S(), B = C.bulkOf(S), KS = C.summonKinds();
    if (!C.BULKKG[t] || !B[t]) t = C.BULKT.filter(function (x) { return B[x] > 0; })[0] || 'o';
    if (KS.indexOf(k) < 0) k = KS[0];
    var m = qty(n, B[t] || 0), q = C.summonQuote(S, t, k, m);
    return X.J({ t: t, tn: X.YN[t], have: B[t] || 0, k: k, kn: C.TROOP[k].nm, n: q.n, mana: q.mana, got: q.got, left: S.smana || 0, labN: C.labHerdN(S),
      tabs: tabs(S, function (x) { return B[x] || 0; }).filter(function (x) { return x.n > 0 || x.t === t; }),
      kinds: KS.map(function (x) { var T = C.TROOP[x]; return { k: x, nm: T.nm, p: T.p, g: T.g, got: C.summonQuote(S, t, x, m).got, pic: 'cg/_troop/' + x + '.webp' }; }) });
  };
  GB.summon = function (t, k, n) {
    var S = X.S(), r = C.summon(S, t, k, n > 0 ? n : ALL);
    return X.R(r, { k: k, kn: (C.TROOP[k] || {}).nm || '', n: r.n || 0, got: r.got || 0 });
  };

  /* 연구소: 무리째 배양조에 넣는다 */
  GB.labh = function (t, k, n) {
    var S = X.S(), B = C.bulkOf(S), KS = Object.keys(C.LABKIND);
    if (!C.BULKKG[t] || !B[t]) t = C.BULKT.filter(function (x) { return B[x] > 0; })[0] || 'o';
    if (KS.indexOf(k) < 0) k = KS[0];
    var m = qty(n, B[t] || 0), q = C.labHerdQuote(S, t, k, m), on = C.labHerdOn(S);
    return X.J({ t: t, tn: X.YN[t], have: B[t] || 0, k: k, n: q.n, once: q.once, max: q.max, q: q.q, cyc: C.LABCYC, used: C.labHerdN(S), room: C.labRoom(S), on: on ? 1 : 0, key: on ? '' : (S.pact ? '관계 40' : '밀약'),
      tabs: tabs(S, function (x) { return B[x] || 0; }).filter(function (x) { return x.n > 0 || x.t === t; }),
      kinds: KS.map(function (x) { var T = C.TROOP[x]; return { k: x, nm: C.LABKIND[x].nm, p: T.p, own: Math.round(S.troops[x] || 0), got: q.once, pic: 'cg/_troop/' + x + '.webp' }; }),
      pods: C.labHerdOf(S).map(function (b) { return { t: b.t, tn: X.YN[b.t], n: b.n, kn: C.LABKIND[b.kind].nm, got: b.n * b.per, d: Math.max(0, b.next - S.day), i: b.i, max: b.max }; }) });
  };
  GB.labhPut = function (t, k, n) {
    var S = X.S(), r = C.labHerdPut(S, t, k, n > 0 ? n : ALL);
    return X.R(r, { n: r.n || 0, tn: X.YN[t] || '' });
  };
})();

/* 전투 준비(본대 · 지휘 · 비상식량 · 별동대 · 보상 · 물러나기). 규칙은 Core 의 것만 부른다.
   지휘(S.ldr)만은 Core 에 함수가 없어, 목업 화면(src/ui_v3_n.js 의 ldrOf · data-ldset)이 하는 일을 그대로 옮겼다. */
(function () {
  var GB = window.GB, C = window.Core; if (!GB || !GB._) return; var X = GB._;
  function det(S) { var D = C.deckOf(S); return ['f', 'b', 'r'].reduce(function (a, k) { return a.concat(D[k] || []); }, []).map(function (id) { return S.dorm.filter(function (u) { return u.u === id; })[0]; }).filter(Boolean); }
  function ldr(S) { var L = S.ldr = S.ldr || {}, d = det(S); Object.keys(L).forEach(function (k) { if (!d.some(function (u) { return u.u === L[k]; }) || !(S.troops[k] > 0)) delete L[k]; }); return L; }
  function tp(k) { return 'cg/_troop/' + k + '.webp'; }

  GB.prep = function () {
    var S = X.S(), O = C.warOdds(S), f = O.f, o = O.o, real = C.warReal(S), w = C.warInfo(S), L = ldr(S), d = det(S), cr = C.carryOf(S);
    var A = real ? C.autoQuote(S) : null, nd = C.warNeed(S), rw = real ? C.rewardQuote(S, w.def ? 'def' : 'atk', 0) : null;
    var ks = Object.keys(C.TROOP).filter(function (k) { return S.troops[k] > 0; });
    var used = Object.keys(cr).map(function (k) { return cr[k]; }).filter(Boolean), pool = S.pen.concat(S.jail);
    return X.J({
      real: real ? 1 : 0, def: w.def ? 1 : 0, pend: S.pending ? 1 : 0, stage: S.stage, dd: S.raidD,
      foe: f.nm, band: O.band, bandT: O.bandT, bandD: O.bandD, over: A && A.over ? 1 : 0,
      o: { pw: o.pw, dw: o.dw, n: o.n, nl: o.nl, nm: o.nm, nf: o.nf, nd: o.nd },
      f: { pw: f.pw, dw: f.dw, gen: f.gen, L: f.L.map(function (x) { return { k: x.k, nm: C.TROOP[x.k].nm, n: x.n, pic: tp(x.k) }; }) },
      need: nd && nd.n > 0 ? { k: nd.k, nm: C.TROOP[nd.k].nm, n: nd.n, g: nd.g } : null,
      rew: rw ? { g: rw.g, cap: rw.cap, sx: C.REWV.grade[0][2], streak: rw.streak || 0, auto: C.AUTOV.rew } : null,
      auto: A ? { p: A.p, over: A.over ? 1 : 0, loss: A.p > 0 ? A.lostW : A.lostL } : null,
      yield: S.pending ? { bait: cr.bait ? 1 : 0, n: Math.min(S.jail.length, 3 + S.title * 2) } : null,
      lead: C.deckOf(S).lead,
      corps: ks.map(function (k) { var u = L[k] && S.dorm.filter(function (x) { return x.u === L[k]; })[0]; return { k: k, nm: C.TROOP[k].nm, n: Math.round(S.troops[k]), pic: tp(k), u: u ? u.u : 0, unm: u ? u.nm : '' }; }),
      det: d.map(function (u) { var fg = C.fighter(u, ''), at = ''; Object.keys(L).forEach(function (kk) { if (L[kk] === u.u) at = kk; }); return { u: u.u, id: u.id, nm: u.nm, t: u.t, pt: X.HP[u.id] || '', max: fg.max, atk: fg.atk, at: at, atn: at ? C.TROOP[at].nm : '' }; }),
      carry: Object.keys(C.CARRY).map(function (k) { var id = cr[k], u = id && pool.filter(function (x) { return x.u === id; })[0]; return { k: k, nm: C.CARRY[k].nm, u: u ? u.u : 0, unm: u ? u.nm : '', t: u ? u.t : '' }; }),
      cand: pool.filter(function (x) { return used.indexOf(x.u) < 0; }).sort(function (a, b) { return C.value(a) - C.value(b); }).slice(0, 10).map(function (x) { return { u: x.u, id: x.id, nm: x.nm, t: x.t, pt: X.HP[x.id] || '', g: Math.round(C.value(x)) }; })
    });
  };
  /* 지휘: 그 부대에 별동대 한 명을 붙인다(u = 0 이면 뗀다). 한 명은 한 부대만 */
  GB.prepLdr = function (k, u) { var S = X.S(), L = ldr(S); u = +u || 0; Object.keys(L).forEach(function (kk) { if (L[kk] === u) delete L[kk]; }); if (u) L[k] = u; else delete L[k]; return X.R({ ok: 1 }); };
  /* 비상식량 · 방패 · 미끼: 같은 아이를 다시 고르면 풀린다(Core 의 setCarry 가 그렇게 한다) */
  GB.prepCarry = function (k, u) { return X.R(C.setCarry(X.S(), k, +u)); };
  GB.prepLead = function (row) { return X.R(C.setLead(X.S(), row)); };
  /* 우세까지 충원: 모자란 병종을 50씩, 모자란 만큼(돈이 떨어지면 거기까지) */
  GB.prepFill = function () {
    var S = X.S(), nd = C.warNeed(S), n = 0, g0 = S.gold, r = { ok: 0, msg: '' };
    if (!nd || !(nd.n > 0)) return X.R({ ok: 0, msg: '이미 우세합니다' });
    for (var i = 0, m = Math.ceil(nd.n / 50); i < m; i++) { r = C.buyTroop(S, nd.k, 50); if (!r.ok) break; n += 50; }
    return X.R(n ? { ok: 1 } : r, { k: nd.k, nm: C.TROOP[nd.k].nm, n: n, g: g0 - S.gold });
  };
  GB.prepYield = function () { var S = X.S(), j0 = S.jail.length, r = C.warYield(S); return X.R(r, { lost: j0 - S.jail.length, dd: S.raidD, lines: r.lines || [] }); };
})();

