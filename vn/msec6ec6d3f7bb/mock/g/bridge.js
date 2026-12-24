/* 엔진판 ↔ 원래 규칙(core.js) 다리.
   규칙은 목업과 같은 파일(../core.js, ../data/*.js)을 그대로 쓴다. 여기에는 규칙을 적지 않는다.
   엔진(GDScript)은 window.GB 의 함수를 부르고, 답은 전부 JSON 글로 받는다. */
(function () {
  var C = window.Core, GD = window.GD, S = null;
  if (!C || !GD || !C.newGame) { window.GB = null; console.warn('규칙 파일을 읽지 못했습니다'); return; }
  var HP = {};
  GD.heroines.forEach(function (h) { HP[h.id] = h.portrait || ''; });
  function U(u) {
    var p = 0;
    try { p = C.bmSellQuote(S, u) || 0; } catch (e) { p = 0; }
    return { u: u.u, id: u.id, nm: u.nm, t: u.t, k: u.kind || '', pt: HP[u.id] || '', p: Math.round(p), dur: Math.round(u.dur || 0), dm: u.durMax || 0 };
  }
  function troops() { var n = 0; for (var k in S.troops) n += S.troops[k] || 0; return Math.round(n); }
  function bulk() { var n = 0, B = S.bulk || {}; for (var k in B) n += B[k] || 0; return n; }
  function why() { return S.over ? 'over' : S.B ? 'battle' : (C.duelOn && C.duelOn(S)) ? 'duel' : S.pending ? 'event' : ''; }
  function snap() {
    var up = 0;
    try { up = C.upkeep(S); } catch (e) { up = 0; }
    return {
      day: S.day, hm: S.hm, gold: Math.round(S.gold), title: S.title, tn: C.CFG.titles[S.title] || '',
      karma: Math.round(S.karma), aggr: Math.round(S.aggr), raidD: S.raidD,
      jail: S.jail.map(U), dorm: S.dorm.map(U), pen: S.pen.length + bulk(), troops: troops(),
      jc: C.jailCap(S), dc: C.dormCap(S), st: Math.max(0, (S.sortieT || 0) - C.now(S)),
      night: C.isNight && C.isNight(S) ? 1 : 0, stop: why(), up: typeof up === 'number' ? Math.round(up) : 0
    };
  }
  function J(o) { return JSON.stringify(o); }
  window.GB = {
    init: function (seed) { S = C.newGame(GD, seed); window.__S = S; return J(snap()); },
    snap: function () { return J(snap()); },
    tick: function (m) { var r = C.tick(S, GD, m); return J({ ev: (r.ev || []).slice(0, 4), s: snap() }); },
    regions: function () {
      var o = [];
      for (var k in C.REGION) {
        var q = C.sortieQuote(S, k);
        o.push({ k: k, nm: C.REGION[k].nm, n: q.n || 0, cap: q.cap0 || 0, loss: Math.round((q.loss || 0) * 100), r: Math.round((q.r || 0) * 100) / 100, sn: q.sn || '' });
      }
      return J(o);
    },
    sortie: function (k) {
      var r = C.sortie(S, GD, k);
      return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', nm: r.nm || '', lost: r.lost || 0,
        got: (r.got || []).map(function (u) { var x = U(u); x.to = u.pen ? 'pen' : 'jail'; return x; }), s: snap() });
    },
    sell: function (u) { var r = C.bmSell(S, u); return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', g: r.g || 0, s: snap() }); },
    dorm: function (u) { var r = C.toDorm(S, u); return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', s: snap() }); },
    pen: function (u) { var r = C.bulkPut(S, u) || {}; return J({ ok: r.ok ? 1 : 0, msg: r.msg || '', s: snap() }); }
  };
})();
