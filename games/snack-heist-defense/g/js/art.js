/* art.js - original SVG illustrations (hand-written for this game), rasterised once at load.
 * Style rules: see IDENTITY.md (plum outline, bandit-mask eyes, 5 colour palette). */
(function () {
  'use strict';
  var O = '#3b1f4a', CR = '#fff3d6', TO = '#ff5a4e', SU = '#ffc83d', MI = '#4fd1a5';
  var A = window.ART = { snack: [], icon: {}, mascot: null, part: {}, ready: 0, total: 0 };
  function g(id, a, b, v) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (v ? 0 : 1) + '" y2="' + (v ? 1 : 0) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function st(w) { return ' stroke="' + O + '" stroke-width="' + (w || 5) + '" stroke-linejoin="round" stroke-linecap="round" '; }
  /* bandit-mask face: dark band, two big glossy eyes, blush, smile */
  function face(cx, cy, s, mood) {
    s = s || 1; var e = 10 * s, d = 16 * s;
    return '<g transform="translate(' + cx + ' ' + cy + ')">' +
      '<rect x="' + (-34 * s) + '" y="' + (-13 * s) + '" width="' + (68 * s) + '" height="' + (26 * s) + '" rx="' + (13 * s) + '" fill="#2a1538" stroke="' + O + '" stroke-width="2.5"/>' +
      '<ellipse cx="' + (-d) + '" cy="0" rx="' + e + '" ry="' + (e * 1.08) + '" fill="#fff"/><ellipse cx="' + d + '" cy="0" rx="' + e + '" ry="' + (e * 1.08) + '" fill="#fff"/>' +
      '<circle cx="' + (-d + 1.5 * s) + '" cy="' + (1 * s) + '" r="' + (6.2 * s) + '" fill="#2a1538"/><circle cx="' + (d + 1.5 * s) + '" cy="' + (1 * s) + '" r="' + (6.2 * s) + '" fill="#2a1538"/>' +
      '<circle cx="' + (-d - 1 * s) + '" cy="' + (-3 * s) + '" r="' + (2.8 * s) + '" fill="#fff"/><circle cx="' + (d - 1 * s) + '" cy="' + (-3 * s) + '" r="' + (2.8 * s) + '" fill="#fff"/>' +
      '<circle cx="' + (-d + 4 * s) + '" cy="' + (4 * s) + '" r="' + (1.4 * s) + '" fill="#fff"/><circle cx="' + (d + 4 * s) + '" cy="' + (4 * s) + '" r="' + (1.4 * s) + '" fill="#fff"/>' +
      '<ellipse cx="' + (-30 * s) + '" cy="' + (17 * s) + '" rx="' + (7 * s) + '" ry="' + (4.2 * s) + '" fill="#ff6f8f" opacity=".55"/><ellipse cx="' + (30 * s) + '" cy="' + (17 * s) + '" rx="' + (7 * s) + '" ry="' + (4.2 * s) + '" fill="#ff6f8f" opacity=".55"/>' +
      (mood === 'o' ? '<ellipse cx="0" cy="' + (21 * s) + '" rx="' + (4 * s) + '" ry="' + (5 * s) + '" fill="#7a1f3a" stroke="' + O + '" stroke-width="2"/>' :
        '<path d="M' + (-8 * s) + ' ' + (17 * s) + ' Q0 ' + (28 * s) + ' ' + (8 * s) + ' ' + (17 * s) + 'Z" fill="#7a1f3a" stroke="' + O + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M' + (-4 * s) + ' ' + (22 * s) + ' Q0 ' + (26 * s) + ' ' + (4 * s) + ' ' + (22 * s) + ' Q0 ' + (20 * s) + ' ' + (-4 * s) + ' ' + (22 * s) + 'Z" fill="#ff8fa8"/>') + '</g>';
  }
  function hl(x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')" fill="#fff" opacity=".55"/>'; }
  function wrap(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="256" height="256">' + inner + '</svg>'; }

  var S = [];
  // 0 Pizza Pal
  S[0] = '<defs>' + g('a', '#ffe58a', '#ffb62e', 1) + '</defs>' +
    '<path d="M16 34 Q64 8 112 34 Q98 74 71 113 Q64 122 57 113 Q30 74 16 34Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M16 32 Q64 6 112 32" fill="none" stroke="' + O + '" stroke-width="20" stroke-linecap="round"/><path d="M16 32 Q64 6 112 32" fill="none" stroke="#e9a04a" stroke-width="12" stroke-linecap="round"/><path d="M20 28 Q64 4 108 28" fill="none" stroke="#ffd08a" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="36" cy="48" r="8" fill="' + TO + '"' + st(3) + '/><circle cx="92" cy="48" r="8" fill="' + TO + '"' + st(3) + '/><circle cx="64" cy="96" r="7" fill="' + TO + '"' + st(3) + '/>' + hl(40, 46, 2.5, 2, 0) + face(64, 66, .85);
  // 1 Taco Buddy
  S[1] = '<defs>' + g('a', '#ffe07a', '#f0a030', 1) + '</defs>' +
    '<circle cx="28" cy="56" r="14" fill="#5fcf6a"' + st(4) + '/><circle cx="46" cy="44" r="14" fill="#6fdc74"' + st(4) + '/><circle cx="66" cy="40" r="15" fill="#5fcf6a"' + st(4) + '/><circle cx="86" cy="45" r="14" fill="#6fdc74"' + st(4) + '/><circle cx="102" cy="56" r="14" fill="#5fcf6a"' + st(4) + '/>' +
    '<circle cx="54" cy="50" r="7" fill="' + TO + '"' + st(3) + '/><circle cx="82" cy="52" r="7" fill="' + TO + '"' + st(3) + '/><circle cx="68" cy="56" r="6" fill="' + SU + '"' + st(3) + '/>' +
    '<path d="M8 62 Q64 52 120 62 Q118 112 64 112 Q10 112 8 62Z" fill="url(#a)"' + st(5) + '/><path d="M18 70 Q64 62 110 70" fill="none" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>' + hl(26, 86, 3, 9, 25) + face(64, 86, .9);
  // 2 Donut Duke
  S[2] = '<defs>' + g('a', '#f8c070', '#d9822b', 1) + g('b', '#ffa6cf', '#ff6aa8', 1) + '</defs>' +
    '<circle cx="64" cy="66" r="50" fill="url(#a)"' + st(5) + '/><circle cx="64" cy="62" r="42" fill="url(#b)" stroke="#d94a8a" stroke-width="3"/>' +
    '<ellipse cx="64" cy="46" rx="15" ry="10" fill="#5a2a4a"' + st(4) + '/><ellipse cx="64" cy="44" rx="10" ry="5" fill="#7a3a64"/>' +
    '<g stroke-width="4.5" stroke-linecap="round"><path d="M30 60l5 -3" stroke="#fff"/><path d="M96 58l5 3" stroke="' + SU + '"/><path d="M42 36l5 3" stroke="' + MI + '"/><path d="M86 34l5 -3" stroke="#fff"/><path d="M28 80l6 2" stroke="' + SU + '"/><path d="M98 80l5 -2" stroke="' + MI + '"/></g>' + hl(36, 44, 3, 9, 40) + face(64, 84, .8);
  // 3 Sushi Sam
  S[3] = '<defs>' + g('a', '#ff9f74', '#ff6a48', 1) + '</defs>' +
    '<rect x="16" y="50" width="96" height="56" rx="26" fill="#fff"' + st(5) + '/><g fill="#e8e0f0"><ellipse cx="30" cy="94" rx="3" ry="2"/><ellipse cx="98" cy="96" rx="3" ry="2"/><ellipse cx="40" cy="102" rx="3" ry="2"/><ellipse cx="88" cy="102" rx="3" ry="2"/></g>' +
    '<path d="M10 52 Q10 28 40 26 Q64 22 88 26 Q118 28 118 52 Q118 66 100 68 Q64 72 28 68 Q10 66 10 52Z" fill="url(#a)"' + st(5) + '/><path d="M26 40 Q44 30 60 42 M52 34 Q74 28 92 42 M76 52 Q96 46 108 56" fill="none" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>' + hl(30, 36, 3, 6, 70) + face(64, 86, .78);
  // 4 Burger Boss
  S[4] = '<defs>' + g('a', '#ffc86a', '#e08a2a', 1) + g('b', '#a8502e', '#6a2e1c', 1) + '</defs>' +
    '<path d="M16 92 Q16 118 42 118 L86 118 Q112 118 112 92Z" fill="#e8a24a"' + st(5) + '/>' +
    '<rect x="12" y="74" width="104" height="22" rx="11" fill="url(#b)"' + st(5) + '/>' +
    '<path d="M14 72 L114 72 L100 90 L84 76 L64 94 L44 76 L28 90Z" fill="' + SU + '"' + st(3.5) + '/>' +
    '<path d="M12 66 q8 -8 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t8 0 L116 72 L12 72Z" fill="#6fdc74"' + st(4) + '/>' +
    '<path d="M14 66 Q14 10 64 10 Q114 10 114 66Z" fill="url(#a)"' + st(5) + '/>' +
    '<g fill="' + CR + '"><ellipse cx="38" cy="24" rx="4.5" ry="2.6" transform="rotate(-30 38 24)"/><ellipse cx="90" cy="24" rx="4.5" ry="2.6" transform="rotate(30 90 24)"/><ellipse cx="64" cy="17" rx="4.5" ry="2.6"/><ellipse cx="26" cy="46" rx="4.5" ry="2.6" transform="rotate(-60 26 46)"/><ellipse cx="102" cy="46" rx="4.5" ry="2.6" transform="rotate(60 102 46)"/></g>' + hl(32, 36, 3, 10, 30) + face(64, 46, .85);
  // 5 Noodle Ninja
  S[5] = '<defs>' + g('a', '#6ad4ff', '#2f87d8', 1) + '</defs>' +
    '<path d="M44 12 Q36 4 44 -4M64 12 Q56 2 64 -6" fill="none" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round" transform="translate(0 12)"/>' +
    '<path d="M12 42 Q64 8 116 42 Q116 62 64 62 Q12 62 12 42Z" fill="#ffe27a"' + st(5) + '/><path d="M22 44 Q44 28 64 40 Q88 26 106 44 M26 50 Q50 40 70 52 Q92 42 104 52" fill="none" stroke="#e0a82c" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="90" cy="38" r="9" fill="' + CR + '"' + st(3) + '/><path d="M90 38 m-4 0 a4 4 0 1 1 4 4" fill="none" stroke="#ff8fa8" stroke-width="2.5"/>' +
    '<path d="M96 6 L74 40 M106 12 L80 44" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/><path d="M96 6 L74 40 M106 12 L80 44" stroke="#c8864a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M10 58 L118 58 Q112 116 64 118 Q16 116 10 58Z" fill="url(#a)"' + st(5) + '/><rect x="10" y="56" width="108" height="10" rx="5" fill="#fff"' + st(4) + '/>' + hl(26, 90, 3, 10, 20) + face(64, 90, .85);
  // 6 Cupcake Queen
  S[6] = '<defs>' + g('a', '#ff8fb4', '#e8467c', 1) + '</defs>' +
    '<path d="M24 66 L104 66 L96 116 Q64 124 32 116Z" fill="url(#a)"' + st(5) + '/><g stroke="#fff" stroke-width="3" opacity=".45"><path d="M44 70 L46 116"/><path d="M64 70 L64 120"/><path d="M84 70 L82 116"/></g>' +
    '<ellipse cx="64" cy="62" rx="46" ry="17" fill="#fff0f6"' + st(5) + '/><ellipse cx="64" cy="44" rx="34" ry="15" fill="#ffd6e6"' + st(5) + '/><ellipse cx="64" cy="28" rx="21" ry="12" fill="#fff0f6"' + st(5) + '/>' +
    '<circle cx="64" cy="14" r="7.5" fill="' + TO + '"' + st(3.5) + '/><path d="M64 8 Q68 0 74 2" fill="none" stroke="#3a8a4a" stroke-width="3" stroke-linecap="round"/>' +
    '' + hl(44, 40, 3, 5, 40) + face(64, 92, .72);
  // 7 Mochi Mage
  S[7] = '<defs>' + g('a', '#ffffff', '#b8f0d0', 1) + g('b', '#a070f0', '#6a3fb8', 1) + '</defs>' +
    '<ellipse cx="64" cy="82" rx="52" ry="36" fill="url(#a)"' + st(5) + '/>' + hl(30, 70, 3.5, 10, 35) +
    '<path d="M40 58 L66 2 L90 58 Q64 70 40 58Z" fill="url(#b)"' + st(5) + '/><ellipse cx="64" cy="58" rx="34" ry="9" fill="#6a3fb8"' + st(5) + '/>' +
    '<path d="M64 20 l3 7 7 .5 -5.5 4.5 2 7 -6.5 -4 -6.5 4 2 -7 -5.5 -4.5 7 -.5Z" fill="' + SU + '"' + st(2) + '/>' + face(64, 88, .95);
  // 8 Golden Croissant
  S[8] = '<defs>' + g('a', '#ffe27a', '#e8962a', 1) + g('b', '#ffd45a', '#d9822b', 1) + '</defs>' +
    '<path d="M8 100 Q0 56 40 36 Q64 24 88 36 Q128 56 120 100 Q118 112 104 108 Q96 104 94 92 Q92 70 64 68 Q36 70 34 92 Q32 104 24 108 Q10 112 8 100Z" fill="url(#b)"' + st(5) + '/>' +
    '<ellipse cx="64" cy="54" rx="30" ry="28" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M22 58 Q30 44 40 42 M106 58 Q98 44 88 42 M18 82 Q24 70 34 66 M110 82 Q104 70 94 66" fill="none" stroke="#c87a22" stroke-width="3.5" stroke-linecap="round"/>' + hl(48, 36, 3, 8, 30) +
    '<path d="M104 14 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff"' + st(2) + '/><path d="M20 22 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z" fill="#fff"' + st(2) + '/>' + face(64, 56, .88);
  // 9 Rainbow Jelly
  S[9] = '<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a8a"/><stop offset=".25" stop-color="#ffa64a"/><stop offset=".45" stop-color="#ffe14a"/><stop offset=".65" stop-color="#5fe08a"/><stop offset=".85" stop-color="#4aa8ff"/><stop offset="1" stop-color="#9a6aff"/></linearGradient></defs>' +
    '<ellipse cx="64" cy="104" rx="54" ry="10" fill="' + CR + '"' + st(4.5) + '/>' +
    '<path d="M14 100 Q10 24 64 18 Q118 24 114 100 Q64 114 14 100Z" fill="url(#a)"' + st(5) + '/>' + hl(38, 44, 9, 18, 25) + '<ellipse cx="90" cy="30" rx="3" ry="2" fill="#fff" opacity=".7"/>' + face(64, 74, .95);
  // 10 Cosmic Cookie
  S[10] = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#8a62d0"/><stop offset=".6" stop-color="#4a2e90"/><stop offset="1" stop-color="#241450"/></radialGradient></defs>' +
    '<circle cx="64" cy="64" r="56" fill="' + SU + '" opacity=".25"/><circle cx="64" cy="66" r="48" fill="url(#a)"' + st(5) + '/>' +
    '<g fill="' + SU + '"' + st(2.5) + '><path d="M30 44 l3 6 6 1 -4.5 4 1.5 6 -6 -3.5 -6 3.5 1.5 -6 -4.5 -4 6 -1Z"/><path d="M96 48 l2.5 5 5 1 -4 3.5 1.2 5 -4.7 -3 -4.7 3 1.2 -5 -4 -3.5 5 -1Z"/></g>' +
    '<g fill="#7ae8ff"><circle cx="40" cy="92" r="4"/><circle cx="92" cy="92" r="4.5"/><circle cx="64" cy="106" r="3.5"/><circle cx="104" cy="70" r="3"/><circle cx="24" cy="68" r="3"/></g>' +
    '<ellipse cx="64" cy="66" rx="60" ry="14" transform="rotate(-18 64 66)" fill="none" stroke="' + SU + '" stroke-width="3" opacity=".8"/>' + hl(38, 40, 3, 9, 35) + face(64, 68, .88);
  A.snackSVG = S;

  var I = {};
  I.coin = '<defs>' + g('a', '#fff1a0', '#ffb62e', 1) + '</defs><circle cx="64" cy="64" r="52" fill="url(#a)"' + st(7) + '/><circle cx="64" cy="64" r="36" fill="none" stroke="#e08a1a" stroke-width="6"/><path d="M64 38 l7 16 17 1.5 -13 11 4 17 -15 -9 -15 9 4 -17 -13 -11 17 -1.5Z" fill="#fff3b0" stroke="#e08a1a" stroke-width="3" stroke-linejoin="round"/>' + hl(40, 38, 4, 12, 40);
  I.bag = '<defs>' + g('a', '#9a6ae8', '#5a3aa8', 1) + '</defs><path d="M46 20 Q64 4 82 20 L76 36 L52 36Z" fill="#7a52c8"' + st(5) + '/><path d="M52 36 Q10 52 10 92 Q10 118 40 118 L88 118 Q118 118 118 92 Q118 52 76 36Z" fill="url(#a)"' + st(5.5) + '/><path d="M48 38 Q64 46 80 38" fill="none" stroke="' + SU + '" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="86" r="22" fill="' + SU + '"' + st(4.5) + '/><path d="M64 70 v32 M56 78 q8 -6 16 0 q0 6 -8 8 q-8 2 -8 8 q8 6 16 0" fill="none" stroke="#c87a1a" stroke-width="5" stroke-linecap="round"/>' + hl(30, 80, 3.5, 14, 15);
  I.crate = '<defs>' + g('a', '#ff8a7a', '#e8463c', 1) + '</defs><rect x="14" y="44" width="100" height="72" rx="10" fill="url(#a)"' + st(5.5) + '/><rect x="8" y="30" width="112" height="26" rx="9" fill="#ff6a5a"' + st(5.5) + '/><rect x="54" y="30" width="20" height="86" fill="' + SU + '"' + st(4) + '/><path d="M64 30 Q40 2 28 18 Q26 32 64 30 Q102 32 100 18 Q88 2 64 30Z" fill="' + SU + '"' + st(4.5) + '/>' + hl(30, 66, 3.5, 10, 10);
  I.bolt = '<defs>' + g('a', '#fff08a', '#ffa21e', 1) + '</defs><path d="M74 6 L22 74 L56 74 L46 122 L106 48 L70 48Z" fill="url(#a)"' + st(7) + '/>' + hl(54, 40, 3, 12, 40);
  I.up = '<defs>' + g('a', '#8aff9a', '#2fbf5a', 1) + '</defs><path d="M64 8 L116 66 L84 66 L84 116 L44 116 L44 66 L12 66Z" fill="url(#a)"' + st(7) + '/>' + hl(46, 44, 3, 10, 40);
  I.cart = '<defs>' + g('a', '#8ad4ff', '#3a8ae8', 1) + '</defs><circle cx="64" cy="64" r="52" fill="url(#a)"' + st(7) + '/><path d="M64 28 v72 M28 64 h72" stroke="#fff" stroke-width="16" stroke-linecap="round"/><path d="M64 28 v72 M28 64 h72" stroke="' + O + '" stroke-width="0"/>' + hl(40, 38, 4, 12, 40);
  I.lock = '<circle cx="64" cy="64" r="40" fill="#8a8aa8"/>';
  A.iconSVG = I;

  // Nibbles the raccoon thief
  A.mascotSVG = '<defs>' + g('a', '#b8a8d8', '#7a6aa8', 1) + g('b', '#9a6ae8', '#5a3aa8', 1) + '</defs>' +
    '<path d="M96 98 Q132 92 126 60 Q122 84 98 82Z" fill="#8a7ab8"' + st(5) + '/><path d="M104 84 l8 -2 M110 74 l8 -2" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M16 112 Q10 70 40 62 L88 62 Q118 70 112 112Z" fill="url(#b)"' + st(5) + '/><path d="M30 66 L96 108" stroke="' + SU + '" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M22 32 L18 6 L46 22Z M106 32 L110 6 L82 22Z" fill="#8a7ab8"' + st(5) + '/><path d="M24 26 L22 14 L38 22Z M104 26 L106 14 L90 22Z" fill="#ffb0c8"/>' +
    '<ellipse cx="64" cy="54" rx="48" ry="38" fill="url(#a)"' + st(5.5) + '/><ellipse cx="64" cy="66" rx="22" ry="16" fill="#fff3e8"/>' +
    '<path d="M20 52 Q64 28 108 52 Q100 76 82 70 Q64 62 46 70 Q28 76 20 52Z" fill="#2a1538"' + st(4) + '/>' +
    '<ellipse cx="42" cy="54" rx="11" ry="11.5" fill="#fff"/><ellipse cx="86" cy="54" rx="11" ry="11.5" fill="#fff"/><circle cx="44" cy="56" r="6.5" fill="#2a1538"/><circle cx="88" cy="56" r="6.5" fill="#2a1538"/><circle cx="41" cy="51" r="3" fill="#fff"/><circle cx="85" cy="51" r="3" fill="#fff"/>' +
    '<ellipse cx="64" cy="68" rx="6" ry="4.5" fill="#2a1538"/><path d="M56 76 Q64 86 72 76Z" fill="#7a1f3a"' + st(2.5) + '/>' + hl(36, 34, 3.5, 7, 40);

  // particles
  var P = window.PARTICLES || {}; var pk = Object.keys(P);
  function load(src, cb) { A.total++; var im = new Image(); im.onload = function () { A.ready++; cb(im); }; im.onerror = function () { A.ready++; console.error('img fail'); }; im.src = src; }
  function ras(svg, px, cb) {
    load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), function (im) {
      var c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); cb(c);
    });
  }
  S.forEach(function (s, i) { ras(wrap(s), 256, function (c) { A.snack[i] = c; }); });
  Object.keys(I).forEach(function (k) { ras(wrap(I[k]), 128, function (c) { A.icon[k] = c; }); });
  ras(wrap(A.mascotSVG), 256, function (c) { A.mascot = c; });
  pk.forEach(function (k) { load(P[k], function (im) { A.part[k] = im; }); });
  A.done = function () { return A.ready >= A.total && A.total > 0; };
  /* silhouette (for undiscovered slots) */
  A.sil = function (i) {
    if (!A.snack[i]) return null; A._s = A._s || [];
    if (!A._s[i]) { var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.drawImage(A.snack[i], 0, 0, 96, 96); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#2a1a48'; x.fillRect(0, 0, 96, 96); A._s[i] = c; }
    return A._s[i];
  };
})();
