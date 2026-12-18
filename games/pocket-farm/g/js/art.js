/* art.js - original SVG illustrations (hand-written for this game), rasterised once at load.
 * Style rules: see IDENTITY.md (thread-brown outline, patchwork fabric shapes with dashed stitch lines, 5 colours). */
(function () {
  'use strict';
  var O = '#4a2c1a', BU = '#ecd29c', LF = '#6bbf4a', TM = '#e8493f', DN = '#4f8fd6';
  var A = window.ART = { crop: [], icon: {}, patch: null, sprout: null, part: {}, ready: 0, total: 0 };
  function g(id, a, b, v) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (v ? 0 : 1) + '" y2="' + (v ? 1 : 0) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function st(w) { return ' stroke="' + O + '" stroke-width="' + (w || 5) + '" stroke-linejoin="round" stroke-linecap="round" '; }
  /* dashed running stitch: the signature of this game */
  function stitch(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + (col || '#fff') + '" stroke-opacity=".85" stroke-width="' + (w || 2.4) + '" stroke-dasharray="5 4.5" stroke-linecap="round"/>'; }
  function hl(x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')" fill="#fff" opacity=".55"/>'; }
  function wrap(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="256" height="256">' + inner + '</svg>'; }
  function leaf(d, col) { return '<path d="' + d + '" fill="' + (col || LF) + '"' + st(4) + '/>'; }
  var C = [];
  // 0 Carrot
  C[0] = '<defs>' + g('a', '#ffb050', '#f07a1c', 1) + '</defs>' + leaf('M64 40 Q40 22 34 6 Q56 8 64 30Z') + leaf('M64 40 Q64 14 72 2 Q82 18 70 40Z', '#58b03c') + leaf('M64 40 Q88 22 96 8 Q74 10 64 30Z') +
    '<path d="M30 40 Q64 28 98 40 Q96 70 70 122 Q64 130 58 122 Q32 70 30 40Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M44 58 H58 M70 74 H84 M52 90 H64 M64 52 H74" stroke="#c85a0c" stroke-width="3.5" stroke-linecap="round"/>' + stitch('M40 46 Q64 38 88 46') + hl(42, 52, 3, 9, -15);
  // 1 Tomato
  C[1] = '<defs>' + g('a', '#ff7a66', '#d83a30', 1) + '</defs>' +
    '<ellipse cx="64" cy="76" rx="50" ry="44" fill="url(#a)"' + st(5) + '/>' + stitch('M26 76 Q64 100 102 76') +
    '<path d="M64 38 L52 22 L60 34 L40 32 L56 42 L38 52 L58 48 L64 62 L70 48 L90 52 L72 42 L88 32 L68 34 L76 22Z" fill="' + LF + '"' + st(4) + '/><path d="M64 34 Q62 18 70 10" fill="none"' + st(5) + '/>' + hl(38, 62, 5, 14, 25);
  // 2 Corn
  C[2] = '<defs>' + g('a', '#ffec7a', '#f0b820', 1) + '</defs>' +
    '<path d="M64 6 Q92 14 94 60 Q96 96 64 112 Q32 96 34 60 Q36 14 64 6Z" fill="url(#a)"' + st(5) + '/>' +
    [[50, 26], [66, 22], [50, 42], [66, 40], [82, 40], [50, 58], [66, 56], [82, 56], [50, 74], [66, 72], [82, 72], [58, 90], [74, 88]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="6.4" ry="7.4" fill="#fff4a0" stroke="#d9a010" stroke-width="2.4"/>'; }).join('') +
    leaf('M64 118 Q22 104 14 50 Q44 64 64 96Z') + leaf('M64 118 Q106 104 114 50 Q84 64 64 96Z', '#58b03c') + stitch('M26 70 Q34 94 56 108') + hl(44, 36, 3, 11, 10);
  // 3 Pumpkin
  C[3] = '<defs>' + g('a', '#ffa04a', '#e8641c', 1) + '</defs>' +
    '<path d="M60 38 Q60 20 72 12" fill="none" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/><path d="M60 38 Q60 20 72 12" fill="none" stroke="#6bbf4a" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="38" cy="78" rx="26" ry="38" fill="url(#a)"' + st(5) + '/><ellipse cx="90" cy="78" rx="26" ry="38" fill="url(#a)"' + st(5) + '/><ellipse cx="64" cy="78" rx="28" ry="42" fill="#ff9a3c"' + st(5) + '/>' +
    '<path d="M64 38 Q56 78 64 118" fill="none" stroke="#c8501c" stroke-width="3.5" stroke-linecap="round"/>' + leaf('M64 38 Q92 30 100 14 Q80 14 66 34Z') + stitch('M44 44 Q36 78 46 108') + hl(32, 62, 3.5, 13, 10);
  // 4 Strawberry
  C[4] = '<defs>' + g('a', '#ff6a78', '#d82a48', 1) + '</defs>' +
    '<path d="M64 120 Q16 88 18 52 Q20 28 44 30 Q56 32 64 36 Q72 32 84 30 Q108 28 110 52 Q112 88 64 120Z" fill="url(#a)"' + st(5) + '/>' +
    [[44, 54], [64, 50], [84, 54], [52, 72], [76, 72], [64, 88], [38, 70], [90, 70], [64, 104]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="3" ry="4.4" fill="#ffec7a" stroke="' + O + '" stroke-width="1.6"/>'; }).join('') +
    '<path d="M64 36 L44 38 L38 26 L52 28 L58 14 L66 26 L76 12 L78 28 L92 26 L86 38Z" fill="' + LF + '"' + st(4) + '/>' + hl(34, 52, 4, 12, 20);
  // 5 Eggplant
  C[5] = '<defs>' + g('a', '#a070e0', '#5a2e9a', 1) + '</defs>' +
    '<path d="M70 44 Q100 60 98 92 Q94 122 62 118 Q34 112 38 84 Q42 56 62 44Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M54 40 L36 44 L42 30 L56 34 L62 16 L70 32 L84 24 L84 42 L66 50Z" fill="' + LF + '"' + st(4) + '/><path d="M64 24 Q62 12 70 6" fill="none"' + st(5) + '/>' + stitch('M52 64 Q50 94 64 108') + hl(54, 70, 4, 16, 20);
  // 6 Sunflower
  C[6] = '<defs>' + g('a', '#ffe85a', '#ffb81c', 1) + '</defs>' +
    '<path d="M64 80 V126" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/><path d="M64 80 V126" stroke="#58b03c" stroke-width="6" stroke-linecap="round"/>' + leaf('M64 112 Q36 112 26 94 Q50 92 64 106Z') +
    (function () { var s = ''; for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6; s += '<ellipse cx="' + (64 + Math.cos(a) * 34).toFixed(1) + '" cy="' + (50 + Math.sin(a) * 34).toFixed(1) + '" rx="13" ry="8" transform="rotate(' + (k * 30) + ' ' + (64 + Math.cos(a) * 34).toFixed(1) + ' ' + (50 + Math.sin(a) * 34).toFixed(1) + ')" fill="url(#a)"' + st(3.6) + '/>'; } return s; })() +
    '<circle cx="64" cy="50" r="22" fill="#8a5a28"' + st(5) + '/><circle cx="64" cy="50" r="14" fill="#6a3c18"/>' + stitch('M48 44 Q64 36 80 44', '#ffd89a') + hl(56, 42, 3.4, 6, 30);
  // 7 Golden Melon
  C[7] = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff6a0"/><stop offset=".55" stop-color="#ffd23a"/><stop offset="1" stop-color="#e8960c"/></radialGradient></defs>' +
    '<circle cx="64" cy="66" r="62" fill="#ffe48a" opacity=".35"/>' +
    '<path d="M64 12 Q70 4 80 8" fill="none" stroke="' + O + '" stroke-width="11" stroke-linecap="round"/><path d="M64 12 Q70 4 80 8" fill="none" stroke="#6bbf4a" stroke-width="5" stroke-linecap="round"/>' +
    '<ellipse cx="64" cy="70" rx="48" ry="50" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M64 20 Q44 70 64 120 M64 20 Q84 70 64 120 M64 20 Q24 70 64 120 M64 20 Q104 70 64 120" fill="none" stroke="#c8780c" stroke-width="3" opacity=".55"/>' + stitch('M26 62 Q64 90 102 62', '#fff') +
    '<path d="M104 18 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff"' + st(2) + '/><path d="M16 28 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z" fill="#fff"' + st(2) + '/>' + hl(38, 46, 4, 14, 30);

  // 8 Prickly Pear
  C[8] = '<defs>' + g('a', '#ff86cc', '#c4207e', 1) + '</defs>' +
    '<path d="M34 60 Q10 50 14 28 Q34 14 52 30 Q60 46 50 66Z" fill="#58b03c"' + st(4) + '/><path d="M94 60 Q118 50 114 28 Q94 14 76 30 Q68 46 78 66Z" fill="#6bbf4a"' + st(4) + '/>' +
    '<path d="M64 24 Q100 30 100 72 Q98 112 64 118 Q30 112 28 72 Q28 30 64 24Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M50 26 Q64 10 78 26 Q64 34 50 26Z" fill="#58b03c"' + st(4) + '/>' +
    [[48, 56], [78, 52], [62, 74], [46, 88], [82, 84], [64, 102]].map(function (p) { return '<path d="M' + p[0] + ' ' + p[1] + ' l-3 -7 M' + p[0] + ' ' + p[1] + ' l3 -7" stroke="#ffe9a0" stroke-width="3" stroke-linecap="round"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#ffe9a0"/>'; }).join('') + stitch('M40 56 Q40 90 62 108') + hl(42, 50, 3.5, 11, 12);
  // 9 Pineapple
  C[9] = '<defs>' + g('a', '#ffd84a', '#e8941c', 1) + '<clipPath id="k"><ellipse cx="64" cy="84" rx="36" ry="42"/></clipPath></defs>' +
    '<path d="M64 52 L44 12 L58 28 L54 2 L66 26 L76 4 L76 30 L92 14 L80 52Z" fill="#58b03c"' + st(4) + '/><path d="M64 50 L36 24 L54 40Z M64 50 L96 26 L76 42Z" fill="' + LF + '"' + st(3.5) + '/>' +
    '<ellipse cx="64" cy="84" rx="36" ry="42" fill="url(#a)"' + st(5) + '/>' +
    '<g clip-path="url(#k)" stroke="#b8680c" stroke-width="3" opacity=".7"><path d="M20 60 L100 130 M20 84 L80 140 M40 44 L110 110 M64 40 L120 96"/><path d="M108 60 L28 130 M108 84 L48 140 M88 44 L18 110 M64 40 L8 96"/></g>' +
    [[50, 70], [78, 70], [64, 88], [48, 104], [80, 104], [64, 118]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="#8a4a08"/>'; }).join('') + stitch('M36 80 Q36 108 56 120') + hl(44, 66, 3.5, 12, 14);
  // 10 Coconut
  C[10] = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".95"><stop offset="0" stop-color="#c89058"/><stop offset=".6" stop-color="#8a5a30"/><stop offset="1" stop-color="#5a3418"/></radialGradient></defs>' +
    leaf('M64 38 Q34 20 18 30 Q40 46 64 44Z') + leaf('M64 38 Q94 20 110 30 Q88 46 64 44Z', '#58b03c') +
    '<circle cx="64" cy="76" r="46" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M30 64 q6 4 10 0 M84 92 q6 4 10 0 M40 98 q6 -3 11 1 M78 54 q6 3 11 -1 M62 106 q5 3 9 0" stroke="#4a2c1a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>' +
    '<circle cx="52" cy="58" r="5.5" fill="#3a2010"/><circle cx="76" cy="58" r="5.5" fill="#3a2010"/><circle cx="64" cy="73" r="5.5" fill="#3a2010"/>' + stitch('M26 84 Q64 112 102 84', '#e8c890') + hl(40, 52, 4, 11, 30);
  // 11 Dragonfruit
  C[11] = '<defs>' + g('a', '#ff62b0', '#c01c78', 1) + '</defs>' +
    '<path d="M32 58 L8 52 L30 40Z M28 84 L6 86 L28 70Z M36 108 L16 120 L38 94Z M96 58 L120 52 L98 40Z M100 84 L122 86 L100 70Z M92 108 L112 120 L90 94Z M64 22 L54 4 L74 8Z" fill="#58b03c"' + st(4) + '/>' +
    '<path d="M64 20 Q104 40 102 82 Q94 118 64 118 Q34 118 26 82 Q24 40 64 20Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M44 52 Q40 80 52 104 M84 52 Q88 80 76 104" stroke="#a01060" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>' + stitch('M40 56 Q36 88 56 110') + hl(46, 50, 3.6, 12, 16) + '<path d="M96 24 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff"' + st(2) + '/>';
  // 12 Blueberry
  C[12] = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#8aa0ff"/><stop offset=".7" stop-color="#4a4fc8"/><stop offset="1" stop-color="#2a2a90"/></radialGradient></defs>' +
    '<circle cx="64" cy="52" r="28" fill="url(#a)"' + st(5) + '/><circle cx="42" cy="86" r="30" fill="url(#a)"' + st(5) + '/><circle cx="88" cy="84" r="30" fill="url(#a)"' + st(5) + '/>' +
    [[64, 48], [42, 82], [88, 80]].map(function (p) { return '<path d="M' + p[0] + ' ' + (p[1] - 8) + ' L' + (p[0] + 6) + ' ' + (p[1] - 2) + ' L' + (p[0] + 4) + ' ' + (p[1] + 7) + ' L' + p[0] + ' ' + (p[1] + 3) + ' L' + (p[0] - 4) + ' ' + (p[1] + 7) + ' L' + (p[0] - 6) + ' ' + (p[1] - 2) + 'Z" fill="#2a2a78"/>'; }).join('') +
    leaf('M64 28 Q88 6 104 14 Q90 34 64 32Z') + hl(54, 40, 3.4, 8, 20) + hl(32, 74, 3.4, 9, 20) + hl(78, 72, 3.4, 9, 20);
  // 13 Grapes
  C[13] = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#c890ff"/><stop offset=".7" stop-color="#8a3ad0"/><stop offset="1" stop-color="#5a1c98"/></radialGradient></defs>' +
    '<path d="M64 44 Q62 22 74 10" fill="none" stroke="' + O + '" stroke-width="10" stroke-linecap="round"/><path d="M64 44 Q62 22 74 10" fill="none" stroke="#8a5a28" stroke-width="5" stroke-linecap="round"/>' + leaf('M70 24 Q98 6 112 22 Q96 40 70 30Z') +
    [[40, 56], [64, 52], [88, 56], [52, 76], [76, 76], [64, 98], [28, 74], [100, 74]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="url(#a)"' + st(4) + '/><ellipse cx="' + (p[0] - 5) + '" cy="' + (p[1] - 5) + '" rx="2.6" ry="4.4" transform="rotate(25 ' + (p[0] - 5) + ' ' + (p[1] - 5) + ')" fill="#fff" opacity=".6"/>'; }).join('');
  // 14 Starfruit
  C[14] = '<defs>' + g('a', '#fff27a', '#bcd82a', 1) + '</defs>' +
    (function () {
      var pts = [], k; for (k = 0; k < 10; k++) { var a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 30 : 58; pts.push((64 + Math.cos(a) * r).toFixed(1) + ',' + (68 + Math.sin(a) * r).toFixed(1)); }
      var ridge = ''; for (k = 0; k < 5; k++) { var a2 = k * 2 * Math.PI / 5 - Math.PI / 2; ridge += 'M64 68 L' + (64 + Math.cos(a2) * 50).toFixed(1) + ' ' + (68 + Math.sin(a2) * 50).toFixed(1) + ' '; }
      return '<polygon points="' + pts.join(' ') + '" fill="url(#a)" stroke="' + O + '" stroke-width="10" stroke-linejoin="round"/><polygon points="' + pts.join(' ') + '" fill="url(#a)" stroke="#d8e84a" stroke-width="3" stroke-linejoin="round"/><path d="' + ridge + '" stroke="#98b81c" stroke-width="3.5" stroke-linecap="round" opacity=".7"/><circle cx="64" cy="68" r="7" fill="#e8f46a" stroke="#98b81c" stroke-width="3"/>';
    })() + '<path d="M104 14 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff"' + st(2) + '/><path d="M16 22 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z" fill="#fff"' + st(2) + '/>';
  A.cropSVG = C;
  // seedling (growing stage)
  A.sproutSVG = '<path d="M64 120 V76" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/><path d="M64 120 V76" stroke="#58b03c" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M64 84 Q28 84 20 50 Q54 44 64 76Z" fill="' + LF + '"' + st(5) + '/><path d="M64 78 Q100 76 108 42 Q74 38 64 70Z" fill="#82d65a"' + st(5) + '/>' + stitch('M58 80 Q40 74 30 58') + hl(36, 62, 3, 7, 40);
  var I = {};
  I.coin = '<defs>' + g('a', '#fff1a0', '#ffb62e', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><circle cx="64" cy="64" r="40" fill="none" stroke="#e08a1a" stroke-width="5" stroke-dasharray="7 6" stroke-linecap="round"/><path d="M64 36 l8 18 19 2 -14 13 4 19 -17 -10 -17 10 4 -19 -14 -13 19 -2Z" fill="#fff3b0" stroke="#e08a1a" stroke-width="3.5" stroke-linejoin="round"/>' + hl(38, 36, 4, 12, 40);
  I.pouch = '<defs>' + g('a', '#f2dba8', '#cba768', 1) + '</defs><path d="M44 20 Q64 8 84 20 L78 34 L50 34Z" fill="' + TM + '"' + st(5) + '/><path d="M50 34 Q8 56 12 94 Q16 122 48 120 L80 120 Q112 122 116 94 Q120 56 78 34Z" fill="url(#a)"' + st(5.5) + '/>' + stitch('M26 82 Q64 104 102 82', '#8a5a28', 3) +
    '<rect x="42" y="60" width="44" height="30" rx="6" fill="' + DN + '"' + st(4) + '/>' + stitch('M46 64 H82 M46 86 H82', '#fff', 2) + '<circle cx="64" cy="75" r="9" fill="#ffd23a"' + st(3.5) + '/>' + hl(26, 76, 3.5, 14, 15);
  I.bolt = '<defs>' + g('a', '#fff08a', '#ffa21e', 1) + '</defs><path d="M74 6 L22 74 L56 74 L46 122 L106 48 L70 48Z" fill="url(#a)"' + st(7) + '/>' + hl(54, 40, 3, 12, 40);
  I.helper = '<defs>' + g('c', '#f6dc88', '#e2b84c', 1) + '</defs><ellipse cx="64" cy="84" rx="58" ry="15" fill="url(#c)"' + st(5) + '/><path d="M32 84 Q32 26 64 26 Q96 26 96 84Z" fill="url(#c)"' + st(5) + '/><path d="M33 70 Q64 82 95 70 L96 84 Q64 96 32 84Z" fill="' + TM + '"' + st(4) + '/>' + stitch('M40 52 Q64 40 88 52', '#c8962c') + '<circle cx="86" cy="38" r="9" fill="#fff"' + st(3) + '/><circle cx="86" cy="38" r="4" fill="#ffd23a"/>' + hl(46, 44, 4, 11, 20);
  I.grow = '<defs>' + g('a', '#9a7040', '#6a4420', 1) + '</defs><path d="M22 112 Q18 92 36 88 L92 88 Q110 92 106 112Z" fill="url(#a)"' + st(5) + '/><path d="M64 88 V54" stroke="' + O + '" stroke-width="10" stroke-linecap="round"/><path d="M64 88 V54" stroke="#58b03c" stroke-width="5" stroke-linecap="round"/><path d="M64 62 Q36 62 30 36 Q56 32 64 56Z" fill="' + LF + '"' + st(4.5) + '/><path d="M64 58 Q92 56 98 30 Q72 28 64 50Z" fill="#82d65a"' + st(4.5) + '/><path d="M104 22 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff"' + st(2.5) + '/>';
  I.basket = '<defs>' + g('a', '#e6b46a', '#b8803c', 1) + '</defs><path d="M30 52 Q34 8 64 8 Q94 8 98 52" fill="none" stroke="' + O + '" stroke-width="12" stroke-linecap="round"/><path d="M30 52 Q34 8 64 8 Q94 8 98 52" fill="none" stroke="#c89450" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="44" cy="52" r="14" fill="' + TM + '"' + st(4) + '/><circle cx="68" cy="48" r="14" fill="#ff9a3a"' + st(4) + '/><circle cx="88" cy="54" r="12" fill="#ffd23a"' + st(4) + '/>' +
    '<path d="M12 56 H116 L104 114 Q64 124 24 114Z" fill="url(#a)"' + st(5) + '/>' + stitch('M26 74 H102 M30 94 H98', '#fff3d0', 2.6) + hl(28, 76, 3, 11, 10);
  I.lock = '<rect x="30" y="56" width="68" height="56" rx="12" fill="#b8a888"' + st(6) + '/><path d="M44 56 V40 Q44 22 64 22 Q84 22 84 40 V56" fill="none"' + st(8) + '/><circle cx="64" cy="82" r="8" fill="' + O + '"/>';
  I.plus = '<defs>' + g('a', '#8aff9a', '#2fbf5a', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><path d="M64 32 V96 M32 64 H96" stroke="#fff" stroke-width="16" stroke-linecap="round"/>';
  I.play = '<defs>' + g('a', '#ff9ac8', '#e0409a', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><path d="M50 36 L96 64 L50 92Z" fill="#fff"' + st(5) + '/>';
  I.star = '<defs>' + g('a', '#fff08a', '#ffb62e', 1) + '</defs><path d="M64 8 L80 46 L120 50 L90 76 L99 116 L64 95 L29 116 L38 76 L8 50 L48 46Z" fill="url(#a)"' + st(6) + '/>' + hl(52, 40, 3, 10, 30);

  function blob(cs, fill, ow) { return cs.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + O + '" stroke="' + O + '" stroke-width="' + (ow || 8) + '"/>'; }).join('') + cs.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + fill + '"/>'; }).join(''); }
  var JAR = function (body, lid) { return '<defs>' + g('j', body[0], body[1], 1) + '</defs><path d="M36 48 Q28 112 48 118 H80 Q100 112 92 48Z" fill="url(#j)"' + st(5) + '/><rect x="34" y="30" width="60" height="22" rx="6" fill="' + lid + '"' + st(5) + '/>' + hl(46, 80, 3.5, 14, 8); };
  I.egg = '<defs>' + g('a', '#fffdf0', '#ecd6a0', 1) + '</defs><path d="M64 10 Q100 30 98 76 Q94 118 64 118 Q34 118 30 76 Q28 30 64 10Z" fill="url(#a)"' + st(5) + '/>' + stitch('M42 84 Q64 104 86 84', '#d8b878', 2.6) + hl(46, 50, 4, 14, 16);
  I.milk = '<defs>' + g('a', '#ffffff', '#cfe0f8', 1) + '</defs><rect x="46" y="14" width="36" height="16" rx="5" fill="' + TM + '"' + st(4.5) + '/><path d="M50 28 H78 L92 52 V110 Q92 120 82 120 H46 Q36 120 36 110 V52Z" fill="url(#a)"' + st(5) + '/><rect x="42" y="64" width="44" height="32" rx="6" fill="' + DN + '"' + st(4) + '/><circle cx="64" cy="80" r="9" fill="#fff"/>' + stitch('M46 68 H82 M46 92 H82', '#fff', 2) + hl(48, 46, 3, 10, 0);
  I.wool = blob([[44, 74, 24], [84, 74, 24], [64, 52, 26], [64, 90, 26]], '#f8f4ff') + '<path d="M52 60 Q64 48 76 60 M44 82 Q64 96 84 82" fill="none" stroke="#c8bce0" stroke-width="3.4" stroke-linecap="round"/>' + hl(46, 56, 4, 9, 30);
  I.honey = JAR(['#ffd24a', '#e8960c'], '#c8803c') + '<path d="M64 62 l9 5 v10 l-9 5 -9 -5 v-10Z" fill="#fff3b0" stroke="#b8680c" stroke-width="3"/>';
  I.truffle = blob([[46, 76, 22], [80, 78, 22], [64, 58, 22], [58, 90, 20]], '#6a4a38') + '<path d="M44 70 h6 M78 72 h6 M60 54 h6 M52 90 h6 M84 86 h5" stroke="#d8b890" stroke-width="3" stroke-linecap="round"/>' + hl(48, 62, 3, 8, 30);
  I.sauce = JAR(['#ff7a62', '#c82818'], '#f4f0e0') + '<path d="M36 38 H92" stroke="' + TM + '" stroke-width="5" stroke-dasharray="7 6"/><circle cx="64" cy="82" r="12" fill="#fff3d0"' + st(3) + '/>';
  I.flour = '<defs>' + g('a', '#fff6e0', '#e8d4a4', 1) + '</defs><path d="M34 44 Q26 100 34 116 Q64 124 94 116 Q102 100 94 44 Q80 36 64 42 Q48 36 34 44Z" fill="url(#a)"' + st(5) + '/><path d="M36 46 Q64 58 92 46" fill="none"' + st(5) + '/><rect x="52" y="36" width="24" height="14" rx="4" fill="#c8803c"' + st(4) + '/><path d="M64 100 V70 M64 84 l-10 -8 M64 84 l10 -8 M64 74 l-8 -8 M64 74 l8 -8" stroke="#c8962c" stroke-width="3.4" stroke-linecap="round"/>';
  I.bread = '<defs>' + g('a', '#f0b868', '#b8742c', 1) + '</defs><path d="M16 80 Q12 42 50 38 H78 Q116 42 112 80 Q114 106 96 106 H32 Q14 106 16 80Z" fill="url(#a)"' + st(5) + '/><path d="M40 52 L52 72 M62 48 L74 70 M84 52 L94 72" stroke="#ffe0a0" stroke-width="5" stroke-linecap="round"/>' + stitch('M26 92 H100', '#fff0c8') + hl(30, 58, 4, 10, 40);
  I.pie = '<defs>' + g('a', '#f0b868', '#c8803c', 1) + '</defs><path d="M10 78 Q10 108 64 112 Q118 108 118 78Z" fill="url(#a)"' + st(5) + '/><ellipse cx="64" cy="76" rx="54" ry="26" fill="#f0b868"' + st(5) + '/><ellipse cx="64" cy="74" rx="42" ry="19" fill="#d83a30"/><path d="M30 66 L98 84 M46 58 L108 78 M88 58 L28 80 M72 56 L22 76" stroke="#ffe0a0" stroke-width="5" stroke-linecap="round"/><ellipse cx="64" cy="74" rx="42" ry="19" fill="none"' + st(3.5) + '/>';
  I.jam = JAR(['#d83a7a', '#8a1c58'], '#fff3d0') + '<path d="M30 36 Q64 52 98 36" fill="none" stroke="' + TM + '" stroke-width="5" stroke-dasharray="6 5"/><circle cx="64" cy="84" r="11" fill="#ff6a78"' + st(3) + '/>';
  I.cheese = '<defs>' + g('a', '#ffe35a', '#e8a81c', 1) + '</defs><path d="M12 94 L38 56 L112 66 L112 94Z" fill="#fff08a"' + st(5) + '/><path d="M12 94 H112 V114 H12Z" fill="url(#a)"' + st(5) + '/><ellipse cx="36" cy="104" rx="6" ry="4.4" fill="#c8801c"/><ellipse cx="72" cy="102" rx="8" ry="5" fill="#c8801c"/><ellipse cx="96" cy="106" rx="4.5" ry="3.4" fill="#c8801c"/><ellipse cx="62" cy="74" rx="5" ry="3.4" fill="#e8a81c" stroke="' + O + '" stroke-width="2"/>' + hl(30, 100, 3, 6, 90);
  I.cake = '<defs>' + g('a', '#ffc8e0', '#f08ab8', 1) + '</defs><rect x="14" y="76" width="100" height="40" rx="10" fill="url(#a)"' + st(5) + '/><rect x="26" y="46" width="76" height="34" rx="9" fill="#fff3d0"' + st(5) + '/><path d="M26 56 Q34 72 44 58 Q54 74 64 58 Q74 74 84 58 Q94 72 102 56" fill="#fff"' + st(4) + '/><circle cx="64" cy="34" r="10" fill="' + TM + '"' + st(4) + '/><path d="M64 26 Q66 14 74 10" fill="none"' + st(4) + '/>' + stitch('M22 98 H106', '#fff', 2.4);
  I.oil = '<defs>' + g('a', '#fff08a', '#f0b81c', 1) + '</defs><rect x="52" y="12" width="24" height="16" rx="4" fill="#8a5a28"' + st(4.5) + '/><path d="M54 28 H74 L88 50 V108 Q88 120 76 120 H52 Q40 120 40 108 V50Z" fill="url(#a)"' + st(5) + '/><circle cx="64" cy="82" r="14" fill="#ffd23a"' + st(3.5) + '/>' + stitch('M44 60 H84', '#fff', 2) + hl(50, 56, 3, 11, 0);
  I.sun = '<defs>' + g('a', '#fff08a', '#ffa21e', 1) + '</defs>' + (function () { var s = ''; for (var k = 0; k < 10; k++) { var a = k * Math.PI / 5; s += '<path d="M' + (64 + Math.cos(a - .14) * 40).toFixed(1) + ' ' + (64 + Math.sin(a - .14) * 40).toFixed(1) + ' L' + (64 + Math.cos(a) * 60).toFixed(1) + ' ' + (64 + Math.sin(a) * 60).toFixed(1) + ' L' + (64 + Math.cos(a + .14) * 40).toFixed(1) + ' ' + (64 + Math.sin(a + .14) * 40).toFixed(1) + 'Z" fill="#ffd23a"' + st(4) + '/>'; } return s; })() + '<circle cx="64" cy="64" r="36" fill="url(#a)"' + st(6) + '/>' + '<path d="M54 58 Q64 50 74 58" stroke="#e08a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>' + '<circle cx="53" cy="66" r="3.6" fill="' + O + '"/><circle cx="75" cy="66" r="3.6" fill="' + O + '"/><path d="M56 76 Q64 84 72 76" stroke="' + O + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' + hl(48, 48, 3.5, 9, 40);
  I.gear = '<defs>' + g('a', '#d8e0ea', '#8d9bb0', 1) + '</defs>' + (function () { var pts = [], k; for (k = 0; k < 16; k++) { var a = k * Math.PI / 8, r = (k % 2 === 0) ? 58 : 44; var a1 = a - 0.15, a2 = a + 0.15; pts.push((64 + Math.cos(a1) * r).toFixed(1) + ',' + (64 + Math.sin(a1) * r).toFixed(1)); pts.push((64 + Math.cos(a2) * r).toFixed(1) + ',' + (64 + Math.sin(a2) * r).toFixed(1)); } return '<polygon points="' + pts.join(' ') + '" fill="url(#a)"' + st(6) + '/>'; })() + '<circle cx="64" cy="64" r="20" fill="#4f8fd6"' + st(5) + '/>' + hl(44, 40, 3, 9, 40);
  I.gift = '<defs>' + g('a', '#ff7a6a', '#d83a30', 1) + '</defs><rect x="16" y="52" width="96" height="64" rx="10" fill="url(#a)"' + st(5.5) + '/><rect x="10" y="38" width="108" height="26" rx="8" fill="#ff8a7a"' + st(5.5) + '/><rect x="54" y="38" width="20" height="78" fill="#ffd23a"' + st(4.5) + '/><path d="M64 38 Q30 8 28 30 Q30 42 64 38 Q98 42 100 30 Q98 8 64 38Z" fill="#ffd23a"' + st(4.5) + '/>' + stitch('M24 74 H50 M78 74 H104', '#fff', 2.4) + hl(26, 86, 3, 10, 0);
  I.cart = '<defs>' + g('a', '#d8a060', '#9a6a30', 1) + '</defs><path d="M14 30 H30 L40 88 H100" fill="none" stroke="' + O + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 30 H30 L40 88 H100" fill="none" stroke="#c89450" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="56" cy="46" r="12" fill="' + TM + '"' + st(4) + '/><circle cx="78" cy="42" r="12" fill="#ffd23a"' + st(4) + '/><circle cx="98" cy="48" r="11" fill="' + LF + '"' + st(4) + '/><path d="M36 54 H112 L102 88 H44Z" fill="url(#a)"' + st(5) + '/>' + stitch('M48 68 H100', '#fff3d0', 2.4) +
    '<circle cx="50" cy="106" r="12" fill="#6a7788"' + st(5) + '/><circle cx="96" cy="106" r="12" fill="#6a7788"' + st(5) + '/><circle cx="50" cy="106" r="4" fill="#d8e0ea"/><circle cx="96" cy="106" r="4" fill="#d8e0ea"/>';
  I.orders = '<defs>' + g('a', '#fffbe8', '#efdcae', 1) + '</defs><rect x="22" y="18" width="84" height="102" rx="10" fill="url(#a)"' + st(5.5) + '/><rect x="44" y="8" width="40" height="22" rx="8" fill="#b8884c"' + st(5) + '/><circle cx="64" cy="19" r="4" fill="#f4e4b8"/>' + '<path d="M36 50 l7 7 13 -14" fill="none" stroke="#2fbf5a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 76 l7 7 13 -14" fill="none" stroke="#2fbf5a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M66 52 H94 M66 78 H94 M36 102 H94" stroke="#a8803c" stroke-width="5" stroke-linecap="round"/>';
  I.kitchen = '<defs>' + g('a', '#a8b8cc', '#64748a', 1) + '</defs><path d="M44 30 Q40 14 54 12 M64 28 Q58 10 72 6 M84 30 Q80 14 94 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M20 58 H108 V92 Q108 116 82 116 H46 Q20 116 20 92Z" fill="url(#a)"' + st(5.5) + '/><rect x="14" y="46" width="100" height="16" rx="8" fill="#cbd5e0"' + st(5) + '/><path d="M20 70 H6 M108 70 H122" stroke="' + O + '" stroke-width="9" stroke-linecap="round"/>' + stitch('M32 88 H96', '#fff', 2.4) + hl(34, 74, 3, 11, 0);
  I.barn = '<defs>' + g('a', '#ee6a5a', '#b82a22', 1) + '</defs><path d="M12 56 L64 12 L116 56 V116 H12Z" fill="url(#a)"' + st(5.5) + '/><path d="M8 58 L64 8 L120 58" fill="none" stroke="#f4e4b8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="38" y="66" width="52" height="50" rx="3" fill="#fff3d0"' + st(4.5) + '/><path d="M38 66 L90 116 M90 66 L38 116" stroke="#b8402a" stroke-width="5"/><circle cx="64" cy="42" r="8" fill="#fff3d0"' + st(4) + '/>';
  I.trophy = '<defs>' + g('a', '#fff08a', '#f0a81c', 1) + '</defs><path d="M30 24 H98 V52 Q98 84 64 90 Q30 84 30 52Z" fill="url(#a)"' + st(5.5) + '/><path d="M30 32 Q6 32 10 54 Q14 70 34 70 M98 32 Q122 32 118 54 Q114 70 94 70" fill="none" stroke="' + O + '" stroke-width="9" stroke-linecap="round"/><path d="M30 32 Q6 32 10 54 Q14 70 34 70 M98 32 Q122 32 118 54 Q114 70 94 70" fill="none" stroke="#ffc83a" stroke-width="4.5" stroke-linecap="round"/><rect x="54" y="88" width="20" height="16" fill="#e0a020"' + st(4.5) + '/><rect x="36" y="102" width="56" height="16" rx="6" fill="#b8742c"' + st(5) + '/>' + '<path d="M64 36 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2Z" fill="#fff6b0" stroke="#e08a1a" stroke-width="3" stroke-linejoin="round"/>' + hl(44, 40, 3.4, 12, 6);
  I.check = '<defs>' + g('a', '#8aff9a', '#2fbf5a', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><path d="M36 66 l18 18 38 -40" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>';
  I.clock = '<defs>' + g('a', '#fffbe8', '#efdcae', 1) + '</defs><circle cx="64" cy="66" r="52" fill="url(#a)"' + st(7) + '/><path d="M64 34 V66 L86 80" fill="none" stroke="' + O + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
  I.bird = '<defs>' + g('a', '#7ab8ff', '#3a78d8', 1) + '</defs><path d="M14 62 L2 50 L22 56Z" fill="#3a78d8"' + st(4) + '/><ellipse cx="60" cy="68" rx="40" ry="30" fill="url(#a)"' + st(5) + '/><circle cx="92" cy="52" r="20" fill="url(#a)"' + st(5) + '/><path d="M108 48 L124 54 L108 60Z" fill="#ffb02e"' + st(4) + '/><circle cx="96" cy="48" r="6" fill="#fff"' + st(3) + '/><circle cx="97" cy="48" r="2.6" fill="' + O + '"/><ellipse cx="62" cy="80" rx="22" ry="14" fill="#fff3d0" opacity=".8"/><path d="M70 36 Q72 26 82 24" fill="none"' + st(4) + '/>';
  I.wing = '<defs>' + g('a', '#a8d0ff', '#5a94e8', 1) + '</defs><path d="M64 118 Q22 100 14 36 Q50 40 64 70 Q78 40 114 36 Q106 100 64 118Z" fill="url(#a)"' + st(5) + '/>' + stitch('M30 56 Q44 80 64 96 Q84 80 98 56');
  A.iconSVG = I;

  /* mascot: Patch the scarecrow (mismatched button eyes, zig-zag stitched smile) */
  A.patchSVG = '<defs>' + g('a', '#f6e2b4', '#d8b878', 1) + g('c', '#f6dc88', '#e2b84c', 1) + '</defs>' +
    '<rect x="57" y="66" width="14" height="60" rx="5" fill="#a8743a"' + st(4.5) + '/><rect x="6" y="70" width="116" height="14" rx="7" fill="#b9854a"' + st(4.5) + '/>' +
    '<path d="M8 72 L-2 66 M8 78 L-4 80 M8 82 L0 90 M120 72 L130 66 M120 78 L132 80 M120 82 L128 90" stroke="#e2b84c" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M30 76 Q64 68 98 76 L92 120 Q64 128 36 120Z" fill="' + TM + '"' + st(5) + '/><rect x="44" y="92" width="22" height="20" rx="4" fill="' + DN + '"' + st(3.5) + '/>' + stitch('M47 96 H63 M47 108 H63', '#fff', 2) + '<rect x="72" y="84" width="16" height="16" rx="3" fill="#fff3d0"' + st(3.5) + '/>' + stitch('M75 88 H85 M75 96 H85', '#c8782c', 2) + stitch('M36 80 Q64 74 92 80') +
    '<path d="M28 44 L18 50 M30 54 L18 60 M100 44 L110 50 M98 54 L110 60" stroke="#e2b84c" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="64" cy="46" r="32" fill="url(#a)"' + st(5) + '/>' + stitch('M40 36 Q64 24 88 36', '#a8803c', 2.4) +
    '<circle cx="50" cy="44" r="9.5" fill="' + DN + '"' + st(3.5) + '/><circle cx="47" cy="44" r="1.5" fill="#fff"/><circle cx="53" cy="44" r="1.5" fill="#fff"/><circle cx="50" cy="41" r="1.5" fill="#fff"/><circle cx="50" cy="47" r="1.5" fill="#fff"/><circle cx="47" cy="41" r="2.4" fill="#fff" opacity=".8"/>' +
    '<circle cx="80" cy="44" r="9.5" fill="#ffd23a"' + st(3.5) + '/><circle cx="77.5" cy="44" r="1.5" fill="' + O + '"/><circle cx="82.5" cy="44" r="1.5" fill="' + O + '"/><circle cx="80" cy="41.5" r="1.5" fill="' + O + '"/><circle cx="80" cy="46.5" r="1.5" fill="' + O + '"/>' +
    '<path d="M60 52 L70 52 L65 60Z" fill="#ff9a3a"' + st(3) + '/>' +
    '<path d="M42 66 L48 60 L54 66 L60 60 L66 66 L72 60 L78 66 L84 60" fill="none" stroke="' + O + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<ellipse cx="38" cy="56" rx="6" ry="3.6" fill="' + TM + '" opacity=".45"/><ellipse cx="92" cy="56" rx="6" ry="3.6" fill="' + TM + '" opacity=".45"/>' +
    '<ellipse cx="64" cy="22" rx="50" ry="11" fill="url(#c)"' + st(4.5) + '/><path d="M34 22 Q34 -4 64 -4 Q94 -4 94 22Z" fill="url(#c)"' + st(4.5) + '/><path d="M35 14 Q64 24 93 14 L94 22 Q64 32 34 22Z" fill="' + TM + '"' + st(3.5) + '/>' +
    '<rect x="44" y="-2" width="18" height="16" rx="3" fill="' + DN + '"' + st(3) + '/>' + stitch('M46 2 H60 M46 10 H60', '#fff', 2) +
    '<g transform="translate(86 4)"><circle cx="0" cy="-6" r="5" fill="#fff"' + st(2.5) + '/><circle cx="6" cy="0" r="5" fill="#fff"' + st(2.5) + '/><circle cx="0" cy="6" r="5" fill="#fff"' + st(2.5) + '/><circle cx="-6" cy="0" r="5" fill="#fff"' + st(2.5) + '/><circle cx="0" cy="0" r="4.5" fill="#ffd23a"' + st(2.5) + '/></g>' + hl(44, 34, 3, 7, 30);


  /* animals: facing right, feet on y=118 */
  var AN = {};
  function eye(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + O + '"/><circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.38 + '" fill="#fff"/>'; }
  AN.chicken = '<defs>' + g('a', '#ffffff', '#e8e4dc', 1) + '</defs><path d="M30 64 Q8 52 10 34 Q26 40 36 56Z" fill="#ffffff"' + st(4) + '/><path d="M54 108 V120 M72 108 V120 M48 122 h12 M66 122 h12" stroke="' + O + '" stroke-width="9" stroke-linecap="round"/><path d="M54 108 V120 M72 108 V120 M48 122 h12 M66 122 h12" stroke="#ffb02e" stroke-width="4" stroke-linecap="round"/>' +
    '<ellipse cx="60" cy="82" rx="38" ry="30" fill="url(#a)"' + st(5) + '/><path d="M82 62 Q82 30 98 32 Q114 34 108 60 Q100 72 86 70Z" fill="#fff"' + st(5) + '/><path d="M86 34 Q86 20 94 24 Q98 14 104 24 Q112 22 108 34Z" fill="' + TM + '"' + st(4) + '/><path d="M110 46 L126 52 L110 58Z" fill="#ffb02e"' + st(4) + '/><path d="M104 60 Q104 74 98 72" fill="' + TM + '"' + st(3.5) + '/>' + eye(100, 46, 4.4) + '<ellipse cx="52" cy="84" rx="20" ry="13" fill="#f0e8d8"' + st(4) + '/>' + stitch('M40 82 Q52 92 66 80', '#c8b890', 2.2);
  AN.cow = '<defs>' + g('a', '#ffffff', '#ece8e0', 1) + '</defs><path d="M12 66 Q4 80 10 98" fill="none" stroke="' + O + '" stroke-width="7" stroke-linecap="round"/><circle cx="10" cy="100" r="6" fill="#4a3a30"/>' +
    '<rect x="26" y="90" width="14" height="28" rx="5" fill="#fff"' + st(4.5) + '/><rect x="48" y="90" width="14" height="28" rx="5" fill="#fff"' + st(4.5) + '/><rect x="68" y="90" width="14" height="28" rx="5" fill="#fff"' + st(4.5) + '/><rect x="82" y="90" width="14" height="28" rx="5" fill="#fff"' + st(4.5) + '/>' +
    '<rect x="26" y="108" width="14" height="10" rx="3" fill="#4a3a30"/><rect x="48" y="108" width="14" height="10" rx="3" fill="#4a3a30"/><rect x="68" y="108" width="14" height="10" rx="3" fill="#4a3a30"/><rect x="82" y="108" width="14" height="10" rx="3" fill="#4a3a30"/>' +
    '<ellipse cx="56" cy="74" rx="46" ry="28" fill="url(#a)"' + st(5) + '/><path d="M30 58 Q44 50 50 62 Q46 76 32 74Z M62 80 Q74 70 84 82 Q80 94 66 92Z" fill="#6a4a38"/><ellipse cx="86" cy="94" rx="9" ry="6" fill="#ffb0c0"' + st(3) + '/>' +
    '<path d="M92 36 L88 24 M112 36 L118 26" stroke="' + O + '" stroke-width="8" stroke-linecap="round"/><path d="M92 36 L88 24 M112 36 L118 26" stroke="#f4e4b8" stroke-width="4" stroke-linecap="round"/><ellipse cx="86" cy="50" rx="9" ry="6" fill="#fff"' + st(4) + '/><ellipse cx="120" cy="50" rx="9" ry="6" fill="#fff"' + st(4) + '/>' +
    '<rect x="86" y="36" width="34" height="38" rx="15" fill="#fff"' + st(5) + '/><ellipse cx="106" cy="64" rx="17" ry="11" fill="#ffb0c0"' + st(4.5) + '/><circle cx="100" cy="64" r="2.6" fill="' + O + '"/><circle cx="112" cy="64" r="2.6" fill="' + O + '"/>' + eye(97, 48, 3.8) + eye(113, 48, 3.8) + '<path d="M90 40 Q100 36 108 42 Q100 48 92 46Z" fill="#6a4a38"/>';
  AN.sheep = '<path d="M36 100 V118 M56 102 V118 M76 102 V118 M92 100 V118" stroke="' + O + '" stroke-width="11" stroke-linecap="round"/><path d="M36 100 V118 M56 102 V118 M76 102 V118 M92 100 V118" stroke="#4a4a58" stroke-width="5.5" stroke-linecap="round"/>' +
    blob([[34, 76, 20], [54, 62, 22], [78, 62, 22], [92, 80, 20], [54, 88, 22], [76, 88, 22]], '#fbf8ff') + '<path d="M48 56 Q54 66 62 56 M72 84 Q80 92 88 82" fill="none" stroke="#d0c8e4" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M92 50 L80 42 Q80 36 90 40Z" fill="#4a4a58"' + st(3.5) + '/><ellipse cx="108" cy="62" rx="18" ry="22" fill="#5a5a6a"' + st(5) + '/><path d="M92 44 Q104 34 118 44 Q108 52 94 52Z" fill="#fbf8ff"' + st(4) + '/>' + eye(112, 58, 4.4) + '<ellipse cx="116" cy="74" rx="6" ry="4" fill="#8a8a9a"/>';
  AN.pig = '<defs>' + g('a', '#ffc4d4', '#f08aa4', 1) + '</defs><path d="M14 70 Q4 62 10 52 Q18 58 12 48" fill="none" stroke="' + O + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 70 Q4 62 10 52 Q18 58 12 48" fill="none" stroke="#f08aa4" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="30" y="94" width="14" height="24" rx="5" fill="#f4a0b8"' + st(4.5) + '/><rect x="78" y="94" width="14" height="24" rx="5" fill="#f4a0b8"' + st(4.5) + '/><ellipse cx="58" cy="80" rx="44" ry="30" fill="url(#a)"' + st(5) + '/><rect x="48" y="96" width="14" height="22" rx="5" fill="#f4a0b8"' + st(4.5) + '/><rect x="64" y="96" width="14" height="22" rx="5" fill="#f4a0b8"' + st(4.5) + '/>' +
    '<path d="M84 46 L82 28 L98 38Z M108 40 L116 24 L120 44Z" fill="#f08aa4"' + st(4) + '/><circle cx="100" cy="62" r="26" fill="url(#a)"' + st(5) + '/><ellipse cx="118" cy="68" rx="12" ry="10" fill="#ff9ab4"' + st(4.5) + '/><circle cx="114" cy="68" r="2.8" fill="' + O + '"/><circle cx="123" cy="68" r="2.8" fill="' + O + '"/>' + eye(100, 56, 4.4) + '<ellipse cx="88" cy="74" rx="6" ry="3.4" fill="#ff6a88" opacity=".5"/>' + stitch('M30 76 Q56 100 84 80', '#fff', 2.2);
  AN.bee = '<defs>' + g('a', '#ffe85a', '#f0b81c', 1) + '</defs><ellipse cx="44" cy="44" rx="22" ry="30" transform="rotate(-30 44 44)" fill="#cfe8ff" fill-opacity=".85"' + st(4.5) + '/><ellipse cx="74" cy="38" rx="20" ry="28" transform="rotate(20 74 38)" fill="#cfe8ff" fill-opacity=".85"' + st(4.5) + '/>' +
    '<path d="M16 82 L4 86 L16 90Z" fill="#4a2c1a"' + st(3) + '/><ellipse cx="58" cy="84" rx="42" ry="30" fill="url(#a)"' + st(5) + '/><path d="M44 56 Q38 84 46 112 M64 56 Q58 84 66 114" stroke="' + O + '" stroke-width="11" fill="none"/><circle cx="92" cy="78" r="20" fill="url(#a)"' + st(5) + '/>' + eye(98, 74, 5) + '<path d="M96 60 Q98 44 110 40 M88 60 Q86 46 76 44" fill="none" stroke="' + O + '" stroke-width="4" stroke-linecap="round"/><circle cx="110" cy="40" r="4" fill="' + O + '"/><circle cx="76" cy="44" r="4" fill="' + O + '"/><path d="M96 90 Q104 96 110 88" fill="none" stroke="' + O + '" stroke-width="3.4" stroke-linecap="round"/>' + hl(46, 70, 4, 9, 60);
  A.animalSVG = AN;
  var P = window.PARTICLES || {}, pk = Object.keys(P);
  function load(src, cb) { A.total++; var im = new Image(); im.onload = function () { A.ready++; cb(im); }; im.onerror = function () { A.ready++; console.error('img fail'); }; im.src = src; }
  function ras(svg, px, cb) {
    load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), function (im) {
      var c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); cb(c);
    });
  }
  C.forEach(function (s, i) { ras(wrap(s), 256, function (c) { A.crop[i] = c; }); });
  Object.keys(I).forEach(function (k) { ras(wrap(I[k]), 128, function (c) { A.icon[k] = c; }); });
  A.animal = {}; Object.keys(AN).forEach(function (k) { ras(wrap(AN[k]), 192, function (c) { A.animal[k] = c; }); });
  ras(wrap(A.patchSVG).replace('viewBox="0 0 128 128"','viewBox="-8 -14 144 144"'), 384, function (c) { A.patch = c; });
  ras(wrap(A.sproutSVG), 192, function (c) { A.sprout = c; });
  pk.forEach(function (k) { load(P[k], function (im) { A.part[k] = im; }); });
  A.done = function () { return A.ready >= A.total && A.total > 0; };
  A.sil = function (i) {
    if (!A.crop[i]) return null; A._s = A._s || [];
    if (!A._s[i]) { var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.drawImage(A.crop[i], 0, 0, 96, 96); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a2c1a'; x.fillRect(0, 0, 96, 96); A._s[i] = c; }
    return A._s[i];
  };
})();

