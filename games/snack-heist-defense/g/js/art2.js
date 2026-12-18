/* art2.js - original enemy illustrations (hand-written SVG) for Snack Heist Defense.
 * Same rules as snack art: plum outline, glossy highlight, shadow. Enemies get angry brows instead of the bandit mask. */
(function () {
  'use strict';
  var A = window.ART, O = '#3b1f4a', CR = '#fff3d6', TO = '#ff5a4e', SU = '#ffc83d', MI = '#4fd1a5';
  function g(id, a, b) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function st(w) { return ' stroke="' + O + '" stroke-width="' + (w || 5) + '" stroke-linejoin="round" stroke-linecap="round" '; }
  function hl(x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')" fill="#fff" opacity=".55"/>'; }
  /* angry eyes at (cx,cy), spacing d, size s */
  function eyes(cx, cy, d, s) {
    return '<ellipse cx="' + (cx - d) + '" cy="' + cy + '" rx="' + (9 * s) + '" ry="' + (10 * s) + '" fill="#fff"' + st(3) + '/><ellipse cx="' + (cx + d) + '" cy="' + cy + '" rx="' + (9 * s) + '" ry="' + (10 * s) + '" fill="#fff"' + st(3) + '/>' +
      '<circle cx="' + (cx - d + 2 * s) + '" cy="' + (cy + 2 * s) + '" r="' + (5 * s) + '" fill="#2a1538"/><circle cx="' + (cx + d - 2 * s) + '" cy="' + (cy + 2 * s) + '" r="' + (5 * s) + '" fill="#2a1538"/>' +
      '<circle cx="' + (cx - d + 0.5 * s) + '" cy="' + (cy - 1 * s) + '" r="' + (2 * s) + '" fill="#fff"/><circle cx="' + (cx + d - 3.5 * s) + '" cy="' + (cy - 1 * s) + '" r="' + (2 * s) + '" fill="#fff"/>' +
      '<path d="M' + (cx - d - 11 * s) + ' ' + (cy - 12 * s) + ' L' + (cx - 2 * s) + ' ' + (cy - 5 * s) + '" stroke="' + O + '" stroke-width="' + (5 * s) + '" stroke-linecap="round"/><path d="M' + (cx + d + 11 * s) + ' ' + (cy - 12 * s) + ' L' + (cx + 2 * s) + ' ' + (cy - 5 * s) + '" stroke="' + O + '" stroke-width="' + (5 * s) + '" stroke-linecap="round"/>';
  }
  function wrap(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="192" height="192">' + inner + '</svg>'; }
  var E = [];
  // 0 Sugar Ant
  E[0] = '<defs>' + g('a', '#ff9a6a', '#c8441e') + g('b', '#ff8a5a', '#a8341a') + '</defs>' +
    '<path d="M46 26 Q38 6 22 8 M82 26 Q90 6 106 8" fill="none"' + st(5) + '/><path d="M46 26 Q38 6 22 8 M82 26 Q90 6 106 8" fill="none" stroke="#c8441e" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M30 86 L12 100 M34 98 L20 118 M98 86 L116 100 M94 98 L108 118" stroke="' + O + '" stroke-width="7" stroke-linecap="round"/><path d="M30 86 L12 100 M34 98 L20 118 M98 86 L116 100 M94 98 L108 118" stroke="#c8441e" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="64" cy="94" rx="34" ry="26" fill="url(#b)"' + st(5) + '/>' + hl(46, 84, 3, 8, 30) +
    '<ellipse cx="64" cy="52" rx="42" ry="34" fill="url(#a)"' + st(5.5) + '/>' + hl(36, 38, 3.5, 8, 40) +
    '<path d="M44 74 L52 66 L58 76Z M84 74 L76 66 L70 76Z" fill="#fff"' + st(3) + '/>' + eyes(64, 50, 18, 0.95);
  // 1 Pigeon Goon
  E[1] = '<defs>' + g('a', '#c8c0e8', '#8a7cc0') + g('b', '#a89cd8', '#6a5aa8') + '</defs>' +
    '<path d="M104 70 Q132 58 126 96 Q110 94 96 88Z" fill="#6a5aa8"' + st(5) + '/>' +
    '<ellipse cx="64" cy="82" rx="44" ry="36" fill="url(#a)"' + st(5.5) + '/><path d="M26 82 Q8 66 6 96 Q22 100 40 94Z" fill="url(#b)"' + st(5) + '/>' +
    '<ellipse cx="64" cy="96" rx="22" ry="16" fill="#e8e0f8"/>' + hl(40, 66, 3.5, 9, 30) +
    '<circle cx="64" cy="42" r="30" fill="url(#a)"' + st(5.5) + '/><path d="M50 36 L64 46 L78 36 L68 30Z" fill="#2a1538" opacity="0"/>' +
    '<path d="M54 52 L64 64 L74 52Z" fill="' + SU + '"' + st(4) + '/><ellipse cx="42" cy="54" rx="6" ry="4" fill="#4fd1a5" opacity=".7"/><ellipse cx="86" cy="54" rx="6" ry="4" fill="#4fd1a5" opacity=".7"/>' +
    eyes(64, 38, 14, 0.8) + hl(48, 26, 3, 6, 40);
  // 2 Chunky Rat
  E[2] = '<defs>' + g('a', '#b0a8c0', '#74688e') + '</defs>' +
    '<path d="M104 96 Q134 100 122 62 Q130 100 100 108Z" fill="#ff9ab8"' + st(5) + '/>' +
    '<circle cx="28" cy="30" r="20" fill="#9a8eb4"' + st(5) + '/><circle cx="100" cy="30" r="20" fill="#9a8eb4"' + st(5) + '/><circle cx="28" cy="30" r="10" fill="#ffb0c8"/><circle cx="100" cy="30" r="10" fill="#ffb0c8"/>' +
    '<ellipse cx="64" cy="76" rx="54" ry="42" fill="url(#a)"' + st(6) + '/><ellipse cx="64" cy="92" rx="24" ry="18" fill="#e8e0f4"/>' + hl(34, 56, 4, 11, 30) +
    '<ellipse cx="64" cy="82" rx="7" ry="5" fill="#ff8aa8"' + st(3) + '/><rect x="56" y="88" width="7" height="12" rx="2" fill="#fff"' + st(3) + '/><rect x="65" y="88" width="7" height="12" rx="2" fill="#fff"' + st(3) + '/>' +
    '<path d="M30 80 L6 74 M30 86 L8 90 M98 80 L122 74 M98 86 L120 90" stroke="' + O + '" stroke-width="3" stroke-linecap="round"/>' + eyes(64, 58, 20, 1);
  // 3 Fruit Fly (small)
  E[3] = '<defs>' + g('a', '#7ad87a', '#2f9a4a') + '</defs>' +
    '<ellipse cx="30" cy="42" rx="26" ry="16" transform="rotate(-30 30 42)" fill="#dff6ff" opacity=".85"' + st(4) + '/><ellipse cx="98" cy="42" rx="26" ry="16" transform="rotate(30 98 42)" fill="#dff6ff" opacity=".85"' + st(4) + '/>' +
    '<ellipse cx="64" cy="76" rx="38" ry="34" fill="url(#a)"' + st(5.5) + '/><path d="M30 78 Q64 90 98 78" fill="none" stroke="#1f6a30" stroke-width="4" opacity=".6"/>' + hl(44, 62, 3, 8, 30) +
    '<circle cx="46" cy="64" r="15" fill="#ff5a4e"' + st(4) + '/><circle cx="82" cy="64" r="15" fill="#ff5a4e"' + st(4) + '/><circle cx="48" cy="66" r="7" fill="#2a1538"/><circle cx="84" cy="66" r="7" fill="#2a1538"/><circle cx="44" cy="60" r="3.5" fill="#fff"/><circle cx="80" cy="60" r="3.5" fill="#fff"/>' +
    '<path d="M30 54 L54 62 M98 54 L74 62" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>';
  // 4 Rat King (boss)
  E[4] = '<defs>' + g('a', '#b0a8c0', '#6a5e88') + g('b', '#ffe27a', '#e8a22a') + '</defs>' +
    '<path d="M100 100 Q136 108 124 60 Q132 106 98 112Z" fill="#ff9ab8"' + st(5) + '/>' +
    '<circle cx="24" cy="40" r="20" fill="#9a8eb4"' + st(5) + '/><circle cx="104" cy="40" r="20" fill="#9a8eb4"' + st(5) + '/><circle cx="24" cy="40" r="10" fill="#ffb0c8"/><circle cx="104" cy="40" r="10" fill="#ffb0c8"/>' +
    '<ellipse cx="64" cy="82" rx="56" ry="40" fill="url(#a)"' + st(6) + '/><ellipse cx="64" cy="98" rx="26" ry="16" fill="#e8e0f4"/>' + hl(32, 62, 4, 11, 30) +
    '<ellipse cx="64" cy="86" rx="7" ry="5" fill="#ff8aa8"' + st(3) + '/><rect x="55" y="92" width="8" height="12" rx="2" fill="#fff"' + st(3) + '/><rect x="65" y="92" width="8" height="12" rx="2" fill="#fff"' + st(3) + '/>' +
    eyes(64, 66, 20, 1) +
    '<path d="M30 34 L36 8 L50 24 L64 2 L78 24 L92 8 L98 34Z" fill="url(#b)"' + st(5) + '/><circle cx="36" cy="10" r="5" fill="' + TO + '"' + st(3) + '/><circle cx="64" cy="4" r="5.5" fill="' + MI + '"' + st(3) + '/><circle cx="92" cy="10" r="5" fill="' + TO + '"' + st(3) + '/>' + hl(50, 24, 2.5, 6, 20);
  // 5 Queen Ant (boss)
  E[5] = '<defs>' + g('a', '#ff8aa8', '#c02e5a') + g('b', '#ff7a8a', '#9a2040') + g('c', '#ffe27a', '#e8a22a') + '</defs>' +
    '<path d="M44 34 Q30 6 12 12 M84 34 Q98 6 116 12" fill="none"' + st(5) + '/><path d="M44 34 Q30 6 12 12 M84 34 Q98 6 116 12" fill="none" stroke="#c02e5a" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M24 92 L6 108 M28 104 L14 124 M104 92 L122 108 M100 104 L114 124" stroke="' + O + '" stroke-width="7" stroke-linecap="round"/><path d="M24 92 L6 108 M28 104 L14 124 M104 92 L122 108 M100 104 L114 124" stroke="#c02e5a" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="64" cy="98" rx="40" ry="28" fill="url(#b)"' + st(5.5) + '/>' + hl(42, 88, 3, 9, 30) +
    '<ellipse cx="64" cy="58" rx="46" ry="36" fill="url(#a)"' + st(6) + '/>' + hl(34, 42, 3.5, 9, 40) +
    '<path d="M44 80 L52 72 L58 82Z M84 80 L76 72 L70 82Z" fill="#fff"' + st(3) + '/>' + eyes(64, 56, 19, 1) +
    '<path d="M34 28 L40 8 L52 22 L64 6 L76 22 L88 8 L94 28Z" fill="url(#c)"' + st(5) + '/><circle cx="64" cy="8" r="5" fill="#fff"' + st(3) + '/>';
  // 6 Pigeon Kaiser (boss)
  E[6] = '<defs>' + g('a', '#d0c8f0', '#7a6cb8') + g('b', '#a89cd8', '#5a4a98') + g('c', '#ffe27a', '#e8a22a') + '</defs>' +
    '<path d="M104 74 Q134 56 128 100 Q110 98 96 90Z" fill="#5a4a98"' + st(5) + '/><path d="M24 78 Q-2 56 2 98 Q20 104 40 96Z" fill="url(#b)"' + st(5) + '/><path d="M104 78 Q130 56 126 98 Q108 104 88 96Z" fill="url(#b)"' + st(5) + '/>' +
    '<ellipse cx="64" cy="86" rx="42" ry="34" fill="url(#a)"' + st(6) + '/><ellipse cx="64" cy="100" rx="22" ry="14" fill="#f0eaff"/>' + hl(42, 70, 3.5, 9, 30) +
    '<circle cx="64" cy="50" r="32" fill="url(#a)"' + st(6) + '/><path d="M54 60 L64 74 L74 60Z" fill="' + SU + '"' + st(4) + '/>' + eyes(64, 46, 14, 0.85) +
    '<path d="M28 34 Q64 -6 100 34 L92 38 Q64 14 36 38Z" fill="url(#c)"' + st(5) + '/><circle cx="64" cy="14" r="5" fill="' + TO + '"' + st(3) + '/>' + hl(46, 34, 3, 6, 40);

  A.enemy = []; A.enemyFlash = [];
  function load(src, cb) { A.total++; var im = new Image(); im.onload = function () { A.ready++; cb(im); }; im.onerror = function () { A.ready++; console.error('img fail'); }; im.src = src; }
  E.forEach(function (s, i) {
    load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrap(s)), function (im) {
      var c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(im, 0, 0, 192, 192); A.enemy[i] = c;
      var f = document.createElement('canvas'); f.width = f.height = 192; var x = f.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); A.enemyFlash[i] = f;
    });
  });
  /* extra icons: heart, star, snowflake-ish drop, frame */
  var X = {};
  X.heart = '<defs>' + g('a', '#ff8a9a', '#e0284a') + '</defs><path d="M64 112 Q8 74 14 42 Q20 14 46 16 Q60 18 64 34 Q68 18 82 16 Q108 14 114 42 Q120 74 64 112Z" fill="url(#a)"' + st(7) + '/>' + hl(38, 38, 3.5, 9, 40);
  X.star = '<defs>' + g('a', '#fff1a0', '#ffb62e') + '</defs><path d="M64 8 L80 46 L120 50 L90 76 L99 116 L64 95 L29 116 L38 76 L8 50 L48 46Z" fill="url(#a)"' + st(7) + '/>' + hl(52, 42, 3, 8, 30);
  X.skull = '<circle cx="64" cy="58" r="42" fill="#fff"' + st(7) + '/>';
  X.hole = '<ellipse cx="64" cy="70" rx="56" ry="36" fill="#2a1538"' + st(7) + '/><ellipse cx="64" cy="76" rx="38" ry="22" fill="#12081c"/>';
  Object.keys(X).forEach(function (k) {
    load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrap(X[k])), function (im) {
      var c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(im, 0, 0, 128, 128); A.icon[k] = c;
    });
  });
})();
