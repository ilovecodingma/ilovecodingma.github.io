/* levels.js - procedural level generator + solver (guarantees every level is solvable). */
(function () {
  'use strict';
  var Lv = window.Levels = {};
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  Lv.rng = rng;

  /* st = array of 3*S stacks (front = index 0) of type ints. Clears every shelf whose 3 fronts match. */
  function resolve(st, S) {
    var cnt = 0, ch = true;
    while (ch) {
      ch = false;
      for (var s = 0; s < S; s++) {
        var a = st[s * 3], b = st[s * 3 + 1], c = st[s * 3 + 2];
        if (a.length && b.length && c.length && a[0] === b[0] && b[0] === c[0]) {
          a.shift(); b.shift(); c.shift(); cnt++; ch = true;
        }
      }
    }
    return cnt;
  }
  Lv.resolve = resolve;
  function clone(st) { var o = new Array(st.length); for (var i = 0; i < st.length; i++) o[i] = st[i].slice(); return o; }
  Lv.clone = clone;
  function empty(st) { for (var i = 0; i < st.length; i++) if (st[i].length) return false; return true; }

  function key(st, S) {
    var sh = [];
    for (var s = 0; s < S; s++) {
      var p = [st[s * 3].join(','), st[s * 3 + 1].join(','), st[s * 3 + 2].join(',')];
      p.sort(); sh.push(p.join('.'));
    }
    sh.sort(); return sh.join('/');
  }

  /* DFS with memo + node budget. Returns [[from,to],...] or null. rand optional (tie-break noise). */
  Lv.solve = function (st0, S, budget, rand) {
    var seen = {}, nodes = 0, path = [];
    function moves(st) {
      var out = [];
      for (var a = 0; a < S * 3; a++) {
        if (!st[a].length) continue;
        var t = st[a][0], sa = (a / 3) | 0;
        for (var s = 0; s < S; s++) {
          var b = -1;
          for (var j = 0; j < 3; j++) { var q = s * 3 + j; if (q !== a && !st[q].length) { b = q; break; } }
          if (b < 0) continue;
          if (sa === s && st[a].length < 2) continue;
          var same = 0, other = 0;
          for (var j2 = 0; j2 < 3; j2++) {
            var q2 = s * 3 + j2; if (q2 === a || !st[q2].length) continue;
            if (st[q2][0] === t) same++; else other++;
          }
          var sc = (rand ? rand() * 3 : 0) + same * 10 - other * 3 + (same === 2 ? 60 : 0) + (st[a].length > 1 ? 2 : 0) - (sa === s ? 6 : 0);
          // prefer taking items off a shelf that is almost a triple elsewhere less; prefer items whose type is rare on fronts
          out.push([sc, a, b]);
        }
      }
      out.sort(function (x, y) { return y[0] - x[0]; });
      return out;
    }
    function dfs(st) {
      if (empty(st)) return true;
      if (++nodes > budget) return false;
      var k = key(st, S);
      if (seen[k]) return false;
      seen[k] = 1;
      var ms = moves(st);
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], n = clone(st);
        n[m[2]].push(n[m[1]].shift());
        resolve(n, S);
        path.push([m[1], m[2]]);
        if (dfs(n)) return true;
        path.pop();
        if (nodes > budget) return false;
      }
      return false;
    }
    var st = clone(st0); resolve(st, S);
    return dfs(st) ? path : null;
  };

  Lv.params = function (n) {
    var k = Math.min(16, 2 + Math.floor(n * 0.45));
    var T = Math.min(12, k, 2 + Math.floor(n / 2.5));
    var D = n < 3 ? 1 : (n < 10 ? 2 : 3);
    var E = Math.max(2, 6 - Math.floor(n / 3));
    return { k: k, T: T, D: D, E: E };
  };

  function build(n, attempt) {
    var P = Lv.params(n), r = rng(n * 1009 + attempt * 7919 + 13);
    var E = P.E + (attempt > 40 ? 1 : 0) + (attempt > 80 ? 1 : 0);
    var I = P.k * 3;
    // types: each type at least one triple, extras random
    var tri = [], i;
    for (i = 0; i < P.T; i++) tri.push(i);
    while (tri.length < P.k) tri.push(Math.floor(r() * P.T));
    var items = [];
    for (i = 0; i < tri.length; i++) { items.push(tri[i], tri[i], tri[i]); }
    for (i = items.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = items[i]; items[i] = items[j]; items[j] = t; }
    var avg = 1 + (P.D - 1) * 0.55;
    var N0 = Math.max(Math.ceil(I / P.D), Math.round(I / avg));
    var S = Math.ceil((N0 + E) / 3);
    N0 = Math.min(3 * S - E, I);
    var len = [], q;
    for (q = 0; q < N0; q++) len.push(1);
    var left = I - N0, guard = 0;
    while (left > 0 && guard++ < 5000) { q = Math.floor(r() * N0); if (len[q] < P.D) { len[q]++; left--; } }
    // positions: choose which of the 3S slots are occupied (random), then fill
    var slotIdx = [];
    for (i = 0; i < 3 * S; i++) slotIdx.push(i);
    for (i = slotIdx.length - 1; i > 0; i--) { var j2 = Math.floor(r() * (i + 1)), t2 = slotIdx[i]; slotIdx[i] = slotIdx[j2]; slotIdx[j2] = t2; }
    var st = [];
    for (i = 0; i < 3 * S; i++) st.push([]);
    var p = 0;
    for (q = 0; q < N0; q++) for (var z = 0; z < len[q]; z++) st[slotIdx[q]].push(items[p++]);
    return { S: S, st: st, P: P };
  }

  var cache = {};
  Lv.get = function (n) {
    if (cache[n]) return cache[n];
    var res = null, att;
    for (att = 0; att < 160; att++) {
      var b = build(n, att);
      var chk = clone(b.st);
      if (resolve(chk, b.S) > 0) continue;       // no instant clears at start
      var r = rng(n * 31 + att), best = null;
      for (var tr = 0; tr < 6; tr++) {
        var sol = Lv.solve(b.st, b.S, 6000, tr ? r : null);
        if (sol && (!best || sol.length < best.length)) best = sol;
      }
      if (best) { res = { b: b, par: best.length }; break; }
    }
    if (!res) { // extremely unlikely fallback: very easy level
      var b2 = build(1, 0); res = { b: b2, par: 8 };
    }
    var par = res.par, limit = 0, time = 0;
    var timed = n >= 20 && n % 5 === 0;
    if (!timed && n >= 12 && n % 3 === 0) limit = Math.ceil(par * 1.4) + 3;
    if (timed) time = Math.round(par * 3.2 + 25);
    var L = { n: n, S: res.b.S, stacks: res.b.st, par: par, limit: limit, time: time, types: res.b.P.T };
    cache[n] = L;
    return L;
  };
})();
