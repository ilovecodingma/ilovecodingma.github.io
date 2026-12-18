/* levels.js - deterministic level generator + weighted-A* solver (every level is verified solvable). */
(function () {
  'use strict';
  var CAP = 4, MAX = 150;
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function ch(c) { return String.fromCharCode(65 + c); }
  function rep(c, n) { var s = ''; for (var i = 0; i < n; i++) s += c; return s; }
  function runLen(s) { var c = s.charAt(s.length - 1), k = 1; while (k < s.length && s.charAt(s.length - 1 - k) === c) k++; return k; }
  function key(js) { return js.slice().sort().join('|'); }
  function isGoal(js, cap) {
    for (var i = 0; i < js.length; i++) { var s = js[i]; if (s.length === 0) continue; if (s.length !== cap || runLen(s) !== cap) return false; }
    return true;
  }
  function heur(js) {
    var h = 0;
    for (var i = 0; i < js.length; i++) {
      var s = js[i]; if (!s.length) continue; var k = 1; while (k < s.length && s.charAt(k) === s.charAt(0)) k++; h += s.length - k;
    }
    return h;
  }
  // heap
  function push(hp, n) { hp.push(n); var i = hp.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (hp[p].f <= hp[i].f) break; var t = hp[p]; hp[p] = hp[i]; hp[i] = t; i = p; } }
  function pop(hp) {
    var top = hp[0], last = hp.pop();
    if (hp.length) { hp[0] = last; var i = 0, n = hp.length; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < n && hp[l].f < hp[m].f) m = l; if (r < n && hp[r].f < hp[m].f) m = r; if (m === i) break; var t = hp[m]; hp[m] = hp[i]; hp[i] = t; i = m; } }
    return top;
  }
  // js: array of strings (bottom->top). Returns array of [from,to] or null.
  function solve(js, cap, limit, wt) {
    limit = limit || 60000; wt = wt || 2;
    if (isGoal(js, cap)) return [];
    var open = [], seen = {}, start = { js: js, g: 0, f: wt * heur(js), p: null, mv: null }, nodes = 0;
    push(open, start); seen[key(js)] = 0;
    while (open.length && nodes < limit) {
      var nd = pop(open), s = nd.js; nodes++;
      if (isGoal(s, cap)) { var out = []; while (nd.p) { out.push(nd.mv); nd = nd.p; } return out.reverse(); }
      for (var i = 0; i < s.length; i++) {
        var a = s[i]; if (!a.length) continue; var r = runLen(a), c = a.charAt(a.length - 1);
        if (r === a.length && a.length === cap) continue;
        for (var j = 0; j < s.length; j++) {
          if (j === i) continue; var b = s[j];
          if (b.length >= cap) continue;
          if (b.length && b.charAt(b.length - 1) !== c) continue;
          if (!b.length && r === a.length) continue;
          var amt = Math.min(r, cap - b.length), ns = s.slice();
          ns[i] = a.substring(0, a.length - amt); ns[j] = b + rep(c, amt);
          var k = key(ns), g = nd.g + 1;
          if (seen[k] !== undefined && seen[k] <= g) continue;
          seen[k] = g;
          push(open, { js: ns, g: g, f: g + wt * heur(ns), p: nd, mv: [i, j] });
        }
      }
    }
    return null;
  }
  function params(n) {
    var colors = Math.min(12, 3 + Math.floor((n - 1) / 10));
    var empt = (n >= 30 && n % 7 === 0) ? 1 : 2;
    var hide = n < 12 ? 0 : Math.min(0.85, 0.25 + (n - 12) * 0.006);
    return { colors: colors, empt: empt, hide: hide };
  }
  var cache = {};
  function gen(n, attempt, pr) {
    var r = rng(n * 7919 + attempt * 104729 + 13), balls = [], i, j;
    for (i = 0; i < pr.colors; i++) for (j = 0; j < CAP; j++) balls.push(i);
    for (i = balls.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); var t = balls[i]; balls[i] = balls[j]; balls[j] = t; }
    var jars = [], rev = [];
    for (i = 0; i < pr.colors; i++) {
      var a = balls.slice(i * CAP, i * CAP + CAP), rv = [];
      for (j = 0; j < CAP; j++) rv.push(j === CAP - 1 || r() >= pr.hide ? 1 : 0);
      jars.push(a); rev.push(rv);
    }
    for (i = 0; i < pr.empt; i++) { jars.push([]); rev.push([]); }
    return { jars: jars, rev: rev };
  }
  function toStr(jars) { return jars.map(function (a) { return a.map(ch).join(''); }); }
  function get(n) {
    n = Math.max(1, n | 0);
    if (cache[n]) return cache[n];
    var pr = params(n), att = 0, g, sol;
    for (;;) {
      g = gen(n, att, pr);
      var bad = false; for (var i = 0; i < pr.colors; i++) { var a = g.jars[i]; if (a.every(function (x) { return x === a[0]; })) bad = true; }
      if (!bad) { sol = solve(toStr(g.jars), CAP, 40000, 2); if (sol) break; }
      att++;
      if (att > 6 && pr.empt === 1) pr.empt = 2;
    }
    var L = { n: n, cap: CAP, jars: g.jars, rev: g.rev, colors: pr.colors, par: sol.length, sol: sol, attempts: att };
    cache[n] = L; return L;
  }
  window.Levels = { MAX: MAX, CAP: CAP, get: get, solve: solve, toStr: toStr };
})();
