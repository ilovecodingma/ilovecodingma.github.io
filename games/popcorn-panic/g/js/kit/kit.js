/* Kit core: namespace, math, formatting, events, rng, colors. Plain script, no build. */
(function (g) {
  'use strict';
  var Kit = g.Kit = { v: '2.0.0', errors: [], cfg: null, paused: false, time: 0 };
  Kit.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  Kit.lerp = function (a, b, t) { return a + (b - a) * t; };
  Kit.dist = function (x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); };
  Kit.param = function (n) { try { return new URLSearchParams(location.search).get(n); } catch (e) { return null; } };
  Kit.fmt = function (n) { /* 1,234 / 12.3K / 4.56M */
    n = Math.floor(n || 0); if (n < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var u = ['K', 'M', 'B', 'T', 'Qa'], i = -1, v = n; while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
    return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : String(Math.floor(v))) + u[i];
  };
  /* Kit.num(n[,dec]): idle-game style 999 / 1.23K / 45.6M / 7.8B / 1.2T ... Dc, then 1.23e45 */
  var SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function trim(v) { var s = v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0); return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s; }
  Kit.num = function (n, dec) {
    n = +n || 0; if (n < 0) return '-' + Kit.num(-n, dec); if (!isFinite(n)) return 'Inf';
    if (n < 1000) return dec && n < 100 && n % 1 ? n.toFixed(dec) : String(Math.floor(n + 1e-9));
    var i = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-12)); if (n >= 1e36) { var e = Math.floor(Math.log10(n)); return (n / Math.pow(10, e)).toFixed(2) + 'e' + e; }
    var v = n / Math.pow(1000, i), s = trim(v); if (parseFloat(s) >= 1000 && i < SUF.length - 1) { i++; s = trim(v / 1000); } return s + SUF[i];
  };
  Kit.clock = function (s) { s = Math.max(0, Math.ceil(s)); var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; };
  Kit.today = function () { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  /* tiny event bus */
  var H = {};
  Kit.on = function (n, f) { (H[n] = H[n] || []).push(f); };
  Kit.emit = function (n, a, b, c) { var l = H[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c); };
  g.addEventListener('error', function (e) { Kit.errors.push(String(e.message || e)); });
  g.addEventListener('unhandledrejection', function (e) { Kit.errors.push('promise: ' + String(e.reason)); });

  /* ---- seeded rng (mulberry32) ---- */
  Kit.hash = function (s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  Kit.rng = function (seed) {
    var a = (typeof seed === 'string' ? Kit.hash(seed) : (seed >>> 0)) || 1;
    var r = {
      next: function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
      int: function (lo, hi) { return lo + Math.floor(r.next() * (hi - lo + 1)); },   /* inclusive */
      range: function (lo, hi) { return lo + r.next() * (hi - lo); },
      chance: function (p) { return r.next() < p; },
      pick: function (arr) { return arr[Math.floor(r.next() * arr.length)]; },
      sign: function () { return r.next() < .5 ? -1 : 1; },
      shuffle: function (arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r.next() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; },
      weighted: function (ws) { var s = 0, i; for (i = 0; i < ws.length; i++) s += ws[i]; var x = r.next() * s; for (i = 0; i < ws.length; i++) { x -= ws[i]; if (x < 0) return i; } return ws.length - 1; }
    };
    return r;
  };
  Kit.rand = Kit.rng((Date.now() ^ (Math.random() * 4294967296)) >>> 0);

  /* ---- colors: hex helpers ---- */
  var cc = {};
  function rgb(h) { if (cc[h]) return cc[h]; var s = h.charAt(0) === '#' ? h.slice(1) : h; if (s.length === 3) s = s.replace(/./g, '$&$&'); var n = parseInt(s, 16); return cc[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(a) { return '#' + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  Kit.color = {
    rgb: rgb, hex: hex,
    mix: function (a, b, t) { var x = rgb(a), y = rgb(b); return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); },
    shade: function (c, p) { return p < 0 ? Kit.color.mix(c, '#000000', -p) : Kit.color.mix(c, '#ffffff', p); }, /* -1 dark .. 1 light */
    alpha: function (c, a) { var x = rgb(c); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; },
    hsl: function (h, s, l) { s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); }; return hex([f(0) * 255, f(8) * 255, f(4) * 255]); }
  };
})(window);
