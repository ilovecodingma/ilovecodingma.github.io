/* Kit.save: versioned localStorage with memory fallback. Kit.save.d is the live data object; call Kit.save.touch() after changing it. */
(function (g) {
  'use strict';
  var S = Kit.save = { d: {}, key: 'kit', ver: 1 }, mem = null, timer = 0;
  function merge(dst, src) { for (var k in src) { if (!(k in dst)) dst[k] = JSON.parse(JSON.stringify(src[k])); else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object') merge(dst[k], src[k]); } }
  S.init = function (key, ver, defaults, migrate) {
    S.key = 'kit_' + key; S.ver = ver; S.defaults = defaults; var raw = null;
    try { raw = g.localStorage.getItem(S.key); } catch (e) { raw = mem; }
    var o = null; try { o = raw && JSON.parse(raw); } catch (e) { o = null; }
    S.d = o && o.d ? o.d : {};
    if (o && o.v < ver && migrate) { try { migrate(S.d, o.v); } catch (e) { } }
    merge(S.d, defaults); S.flush();
  };
  S.touch = function () { if (timer) return; timer = setTimeout(S.flush, 250); };
  S.flush = function () {
    clearTimeout(timer); timer = 0; var s = JSON.stringify({ v: S.ver, d: S.d });
    try { g.localStorage.setItem(S.key, s); } catch (e) { mem = s; }
  };
  S.reset = function () { S.d = {}; merge(S.d, S.defaults); S.flush(); };
  g.addEventListener('pagehide', S.flush); document.addEventListener('visibilitychange', function () { if (document.hidden) S.flush(); });
})(window);
