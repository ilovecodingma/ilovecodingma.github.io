/* art.js - original SVG illustrations (hand-written for this game), rasterised once at load.
 * Style rules: see IDENTITY.md (deep-teal outline, striped awning + lemon-wheel emblem on everything, 5 colours). */
(function () {
  'use strict';
  var O = '#0b4a5c', CR = '#fff6d8', LE = '#ffd93b', CO = '#ff6b57', SK = '#5ec8f2';
  var A = window.ART = { biz: [], icon: {}, capy: null, crit: [], lemon: null, part: {}, ready: 0, total: 0 };
  function g(id, a, b, v) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (v ? 0 : 1) + '" y2="' + (v ? 1 : 0) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function st(w) { return ' stroke="' + O + '" stroke-width="' + (w || 5) + '" stroke-linejoin="round" stroke-linecap="round" '; }
  function hl(x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')" fill="#fff" opacity=".6"/>'; }
  function wrap(inner, vb) { vb = vb || 128; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vb + ' ' + vb + '" width="256" height="256">' + inner + '</svg>'; }
  /* lemon wheel emblem: the signature mark of this game */
  function wheel(cx, cy, r, w) {
    var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + LE + '"' + st(w || 3.5) + '/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.76) + '" fill="#fff3a0"/>';
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * r * 0.74).toFixed(1) + ' ' + (cy + Math.sin(a) * r * 0.74).toFixed(1) + '" stroke="#f0b800" stroke-width="' + Math.max(1.2, r * 0.07) + '" stroke-linecap="round"/>'; }
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.12) + '" fill="#f0b800"/>';
  }
  /* striped awning with scalloped edge */
  function awning(x0, x1, y0, y1, n, inset) {
    inset = inset === undefined ? 6 : inset; var w = (x1 - x0), tw = (w - inset * 2) / n, bw = w / n, s = '';
    for (var k = 0; k < n; k++) {
      var t0 = x0 + inset + k * tw, t1 = t0 + tw, b0 = x0 + k * bw, b1 = b0 + bw, col = k % 2 ? CR : CO;
      s += '<path d="M' + t0 + ' ' + y0 + ' L' + t1 + ' ' + y0 + ' L' + b1 + ' ' + y1 + ' A' + (bw / 2) + ' ' + (bw / 2.2) + ' 0 0 1 ' + b0 + ' ' + y1 + 'Z" fill="' + col + '"' + st(3.6) + '/>';
    }
    return s;
  }
  var B = [];
  // 0 Lemonade Stand
  B[0] = '<defs>' + g('a', '#f0b86a', '#d08a3c', 1) + '</defs>' +
    '<rect x="16" y="22" width="5" height="92" rx="2" fill="#a86a2c"' + st(3.5) + '/><rect x="107" y="22" width="5" height="92" rx="2" fill="#a86a2c"' + st(3.5) + '/>' +
    '<rect x="12" y="66" width="104" height="50" rx="9" fill="url(#a)"' + st(5) + '/><path d="M20 78 H108" stroke="#a86a2c" stroke-width="3" opacity=".6"/>' +
    wheel(64, 92, 15, 3.5) + '<rect x="22" y="56" width="22" height="14" rx="4" fill="#fff"' + st(3) + '/><path d="M26 58 L28 68 M34 58 L36 68" stroke="' + SK + '" stroke-width="3"/>' + '<rect x="84" y="50" width="12" height="18" rx="3" fill="' + LE + '"' + st(3) + '/>' +
    awning(6, 122, 22, 50, 6, 10) + hl(30, 33, 3, 6, 15);
  // 1 Lemon Grove
  B[1] = '<defs>' + g('a', '#7ae070', '#3cae52', 1) + '</defs>' +
    '<rect x="55" y="68" width="18" height="46" rx="6" fill="#b07838"' + st(4.5) + '/><path d="M60 80 L60 108" stroke="#8a5a28" stroke-width="3" opacity=".5"/>' +
    '<circle cx="34" cy="56" r="26" fill="url(#a)"' + st(5) + '/><circle cx="94" cy="56" r="26" fill="url(#a)"' + st(5) + '/><circle cx="64" cy="36" r="32" fill="url(#a)"' + st(5) + '/><circle cx="64" cy="62" r="28" fill="url(#a)"' + st(5) + '/>' +
    '<circle cx="34" cy="56" r="21" fill="#4cc060"/><circle cx="94" cy="56" r="21" fill="#4cc060"/><circle cx="64" cy="36" r="27" fill="#5fd16c"/><circle cx="64" cy="62" r="23" fill="#4cc060"/>' +
    [[40, 58], [86, 52], [62, 30], [64, 70], [100, 68], [28, 74]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="10" ry="7.5" transform="rotate(-25 ' + p[0] + ' ' + p[1] + ')" fill="' + LE + '"' + st(3) + '/><circle cx="' + (p[0] + 7) + '" cy="' + (p[1] - 3) + '" r="2" fill="#f0b800"/>' + hl(p[0] - 3, p[1] - 2, 2.6, 1.6, -25); }).join('') +
    '<path d="M24 114 Q64 104 104 114" fill="#7ac24a"' + st(4.5) + '/>' + hl(46, 24, 4, 9, 40);
  // 2 Squeezer Shop
  B[2] = '<defs>' + g('a', '#8ad8f8', '#3aa8d8', 1) + g('b', '#e8f8ff', '#a8dcf0', 1) + '</defs>' +
    '<rect x="14" y="100" width="100" height="16" rx="6" fill="#2a8ab8"' + st(4.5) + '/>' +
    '<path d="M22 100 L22 44 Q22 20 64 20 Q106 20 106 44 L106 100Z" fill="url(#a)"' + st(5) + '/>' +
    '<rect x="34" y="40" width="60" height="44" rx="12" fill="url(#b)"' + st(4) + '/><ellipse cx="64" cy="66" rx="18" ry="14" fill="' + LE + '"' + st(3.5) + '/><ellipse cx="64" cy="66" rx="9" ry="6" fill="#fff3a0"/>' +
    '<rect x="60" y="8" width="8" height="26" rx="3" fill="#c8d4dc"' + st(3.5) + '/><circle cx="64" cy="8" r="9" fill="' + CO + '"' + st(4) + '/>' +
    '<path d="M96 86 L116 94 L116 104 L96 98Z" fill="#c8d4dc"' + st(3.5) + '/><path d="M50 98 L78 98 L74 112 L54 112Z" fill="#fff"' + st(3.5) + '/><path d="M56 104 H72" stroke="' + LE + '" stroke-width="5"/>' + wheel(36, 30, 7, 2.5) + hl(30, 60, 3, 12, 8);
  // 3 Ice Cart
  B[3] = '<defs>' + g('a', '#fffbe8', '#f0e2b0', 1) + g('b', '#dff6ff', '#9edcf4', 1) + '</defs>' +
    '<path d="M14 62 L20 112 L100 112 L108 62Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M98 76 L124 70" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>' +
    [[26, 32], [48, 24], [70, 30], [38, 46], [62, 48]].map(function (p) { return '<rect x="' + p[0] + '" y="' + p[1] + '" width="24" height="24" rx="5" fill="url(#b)"' + st(3.5) + '/><path d="M' + (p[0] + 5) + ' ' + (p[1] + 6) + ' L' + (p[0] + 10) + ' ' + (p[1] + 6) + '" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'; }).join('') +
    '<rect x="10" y="56" width="100" height="14" rx="6" fill="' + CO + '"' + st(4.5) + '/>' + wheel(62, 88, 13, 3.2) +
    '<circle cx="34" cy="116" r="12" fill="#32465a"' + st(4.5) + '/><circle cx="34" cy="116" r="4.5" fill="#c8d4dc"/><circle cx="88" cy="116" r="12" fill="#32465a"' + st(4.5) + '/><circle cx="88" cy="116" r="4.5" fill="#c8d4dc"/>' + hl(22, 80, 2.6, 8, 8);
  // 4 Delivery Van
  B[4] = '<defs>' + g('a', '#ffe66a', '#f0b01c', 1) + '</defs>' +
    '<path d="M8 100 L8 50 Q8 40 18 40 L74 40 L74 100Z" fill="url(#a)"' + st(5) + '/><path d="M74 54 L100 54 Q112 54 116 70 L120 86 L120 100 L74 100Z" fill="url(#a)"' + st(5) + '/>' +
    '<path d="M80 60 L98 60 Q106 60 109 72 L111 80 L80 80Z" fill="#bff0ff"' + st(4) + '/><path d="M86 64 L92 64" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    wheel(40, 70, 19, 4) + '<rect x="8" y="94" width="112" height="10" rx="4" fill="' + CO + '"' + st(4) + '/>' +
    '<circle cx="34" cy="106" r="15" fill="#32465a"' + st(5) + '/><circle cx="34" cy="106" r="6" fill="#c8d4dc"/><circle cx="94" cy="106" r="15" fill="#32465a"' + st(5) + '/><circle cx="94" cy="106" r="6" fill="#c8d4dc"/><rect x="114" y="82" width="8" height="8" rx="3" fill="#fff"' + st(3) + '/>' + hl(18, 52, 3, 8, 10);
  // 5 Lemon Factory
  B[5] = '<defs>' + g('a', '#fff0b0', '#ffc838', 1) + g('b', '#c8d4dc', '#8a9aaa', 1) + '</defs>' +
    '<rect x="92" y="14" width="16" height="50" rx="4" fill="url(#b)"' + st(4.5) + '/><rect x="90" y="10" width="20" height="10" rx="3" fill="' + CO + '"' + st(3.5) + '/>' +
    '<circle cx="104" cy="2" r="9" fill="#fff" opacity=".85"/><circle cx="116" cy="-6" r="7" fill="#fff" opacity=".7"/>' +
    '<path d="M10 112 L10 56 L40 40 L40 56 L70 40 L70 56 L100 40 L100 56 L118 56 L118 112Z" fill="url(#a)"' + st(5) + '/>' +
    wheel(64, 82, 18, 4) + '<rect x="16" y="66" width="22" height="16" rx="4" fill="' + SK + '"' + st(3.5) + '/><rect x="92" y="66" width="20" height="16" rx="4" fill="' + SK + '"' + st(3.5) + '/>' +
    '<rect x="8" y="104" width="112" height="10" rx="4" fill="#5a6a7a"' + st(4) + '/><ellipse cx="28" cy="102" rx="7" ry="5" fill="' + LE + '"' + st(3) + '/><ellipse cx="100" cy="102" rx="7" ry="5" fill="' + LE + '"' + st(3) + '/>' + hl(22, 62, 3, 6, 10);
  // 6 Soda Tower
  B[6] = '<defs>' + g('a', '#9ee0ff', '#3a9cd8', 1) + '</defs>' +
    '<path d="M64 0 V14" stroke="' + O + '" stroke-width="4.5" stroke-linecap="round"/><circle cx="64" cy="3" r="4.5" fill="' + CO + '"' + st(3) + '/>' +
    '<path d="M40 114 L40 40 Q40 22 64 22 Q88 22 88 40 L88 114Z" fill="url(#a)"' + st(5) + '/><path d="M26 114 L26 70 L40 62 L40 114Z M102 114 L102 70 L88 62 L88 114Z" fill="#8ad0f0"' + st(4.5) + '/>' +
    [0, 1, 2, 3].map(function (r) { return [0, 1].map(function (c) { return '<rect x="' + (47 + c * 18) + '" y="' + (46 + r * 15) + '" width="11" height="9" rx="2.5" fill="' + (((r + c) % 2) ? '#fff6a0' : '#e8f8ff') + '"' + st(2.5) + '/>'; }).join(''); }).join('') +
    '<rect x="50" y="98" width="28" height="16" rx="5" fill="' + CO + '"' + st(3.5) + '/>' + wheel(64, 32, 11, 3) + hl(46, 60, 2.6, 14, 4);
  // 7 Moon Rocket (lemon-shaped)
  B[7] = '<defs>' + g('a', '#fff08a', '#ffc01c', 0) + '</defs>' +
    '<circle cx="22" cy="24" r="3" fill="#fff"/><circle cx="106" cy="38" r="2.4" fill="#fff"/><circle cx="14" cy="76" r="2.4" fill="#fff"/><path d="M110 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff"/>' +
    '<path d="M50 94 L64 126 L78 94Z" fill="' + CO + '"' + st(4.5) + '/><path d="M56 96 L64 116 L72 96Z" fill="' + LE + '"/>' +
    '<path d="M46 80 L22 104 L30 76 L44 56Z M82 80 L106 104 L98 76 L84 56Z" fill="' + CO + '"' + st(4.5) + '/>' +
    '<path d="M64 6 Q92 30 92 64 Q92 96 64 98 Q36 96 36 64 Q36 30 64 6Z" fill="url(#a)"' + st(5) + '/><path d="M62 8 Q58 4 64 4 Q70 4 66 8" fill="#5fd16c"' + st(3) + '/>' +
    '<circle cx="64" cy="52" r="14" fill="#bff0ff"' + st(4.5) + '/><circle cx="64" cy="52" r="8" fill="#e8fbff"/>' + hl(60, 47, 3, 3.5, 0) + '<rect x="42" y="78" width="44" height="8" rx="4" fill="' + CO + '"' + st(3.5) + '/>' + hl(46, 40, 3, 12, 15);
  A.bizSVG = B;

  /* mascot: Capy the capybara in a straw hat with a lemon wheel */
  A.capySVG = '<defs>' + g('a', '#c9966a', '#a8703e', 1) + g('b', '#dcb084', '#c4925c', 1) + g('c', '#f6dc88', '#e2b84c', 1) + '</defs>' +
    '<ellipse cx="64" cy="124" rx="40" ry="5" fill="#000" opacity=".12"/>' +
    '<rect x="22" y="62" width="84" height="56" rx="26" fill="url(#a)"' + st(5) + '/><rect x="30" y="104" width="22" height="14" rx="6" fill="#8a5a2c"' + st(4) + '/><rect x="76" y="104" width="22" height="14" rx="6" fill="#8a5a2c"' + st(4) + '/>' +
    '<path d="M42 86 L86 86 L82 112 Q64 118 46 112Z" fill="' + CO + '"' + st(4) + '/><path d="M54 88 L54 114 M74 88 L74 114" stroke="' + CR + '" stroke-width="5" opacity=".9"/>' +
    '<circle cx="28" cy="38" r="9" fill="#a8703e"' + st(4) + '/><circle cx="100" cy="38" r="9" fill="#a8703e"' + st(4) + '/>' +
    '<rect x="16" y="26" width="96" height="60" rx="28" fill="url(#b)"' + st(5) + '/>' +
    '<ellipse cx="64" cy="66" rx="30" ry="17" fill="#ecc89c"' + st(3.5) + '/><ellipse cx="53" cy="58" rx="4.2" ry="3" fill="#6a3c1c"/><ellipse cx="75" cy="58" rx="4.2" ry="3" fill="#6a3c1c"/>' +
    '<path d="M54 72 Q59 78 64 72 Q69 78 74 72" fill="none" stroke="#6a3c1c" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="38" cy="52" rx="6.5" ry="7.5" fill="#3a2418"/><ellipse cx="90" cy="52" rx="6.5" ry="7.5" fill="#3a2418"/><circle cx="36" cy="49" r="2.8" fill="#fff"/><circle cx="88" cy="49" r="2.8" fill="#fff"/><circle cx="40" cy="55" r="1.4" fill="#fff"/><circle cx="92" cy="55" r="1.4" fill="#fff"/>' +
    '<ellipse cx="30" cy="66" rx="6" ry="3.6" fill="' + CO + '" opacity=".5"/><ellipse cx="98" cy="66" rx="6" ry="3.6" fill="' + CO + '" opacity=".5"/>' +
    '<ellipse cx="64" cy="30" rx="56" ry="12" fill="url(#c)"' + st(4.5) + '/><path d="M32 30 Q32 2 64 2 Q96 2 96 30Z" fill="url(#c)"' + st(4.5) + '/><path d="M33 26 Q64 36 95 26 L96 30 Q64 40 32 30Z" fill="' + CO + '"' + st(3) + '/>' +
    '<path d="M44 14 L48 24 M58 8 L60 20 M72 8 L70 20 M84 14 L80 24" stroke="#c8962c" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>' + wheel(82, 14, 11, 3.2) + hl(40, 16, 3, 7, 30);
  /* customers (small critters) */
  function critter(body, ears, extra) {
    return '<ellipse cx="64" cy="120" rx="30" ry="5" fill="#000" opacity=".12"/>' + ears +
      '<rect x="26" y="40" width="76" height="76" rx="34" fill="' + body + '"' + st(5) + '/>' + extra +
      '<ellipse cx="48" cy="72" rx="6" ry="7.5" fill="#fff"/><ellipse cx="80" cy="72" rx="6" ry="7.5" fill="#fff"/><circle cx="49" cy="74" r="4" fill="#25303a"/><circle cx="81" cy="74" r="4" fill="#25303a"/><circle cx="47" cy="71" r="1.6" fill="#fff"/><circle cx="79" cy="71" r="1.6" fill="#fff"/>' +
      '<ellipse cx="36" cy="88" rx="6" ry="3.6" fill="' + CO + '" opacity=".5"/><ellipse cx="92" cy="88" rx="6" ry="3.6" fill="' + CO + '" opacity=".5"/>' +
      '<path d="M58 88 Q64 96 70 88" fill="none" stroke="#25303a" stroke-width="3" stroke-linecap="round"/>' + hl(40, 56, 3, 8, 30);
  }
  A.critSVG = [
    critter('#ffd6e4', '<rect x="38" y="2" width="16" height="48" rx="8" fill="#ffd6e4"' + st(4.5) + '/><rect x="74" y="2" width="16" height="48" rx="8" fill="#ffd6e4"' + st(4.5) + '/><rect x="43" y="10" width="6" height="32" rx="3" fill="#ff9ab8"/><rect x="79" y="10" width="6" height="32" rx="3" fill="#ff9ab8"/>', '<ellipse cx="64" cy="86" rx="5" ry="3.4" fill="#ff7a9a"/>'),
    critter('#c8f0a8', '', '<path d="M52 84 Q64 80 76 84 Q76 98 64 98 Q52 98 52 84Z" fill="#ff9a3a"' + st(3.5) + '/>'),
    critter('#ffc880', '<path d="M34 50 L30 14 L58 38Z M94 50 L98 14 L70 38Z" fill="#ffc880"' + st(4.5) + '/><path d="M36 42 L34 24 L50 38Z M92 42 L94 24 L78 38Z" fill="#ff9ab8"/>', '<path d="M60 82 L68 82 L64 87Z" fill="#ff7a9a"/>'),
    critter('#a8dcff', '<circle cx="42" cy="40" r="15" fill="#a8dcff"' + st(4.5) + '/><circle cx="86" cy="40" r="15" fill="#a8dcff"' + st(4.5) + '/>', '<path d="M48 94 Q64 104 80 94" fill="none" stroke="' + O + '" stroke-width="3" stroke-linecap="round"/>')
  ];
  /* lemon (tap target) */
  A.lemonSVG = '<defs><radialGradient id="a" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff48a"/><stop offset=".6" stop-color="#ffd93b"/><stop offset="1" stop-color="#f0b000"/></radialGradient></defs>' +
    '<path d="M3 64 Q6 54 17 51 Q26 19 64 18 Q102 19 111 51 Q122 54 125 64 Q122 74 111 77 Q102 109 64 110 Q26 109 17 77 Q6 74 3 64Z" fill="url(#a)"' + st(5.5) + '/>' +
    '<path d="M64 20 Q50 6 36 12 Q44 26 64 22Z" fill="#5fd16c"' + st(4.5) + '/><path d="M64 22 Q72 10 88 12 Q82 28 64 24Z" fill="#46b858"' + st(4.5) + '/>' +
    '<g fill="#e8a000" opacity=".55"><circle cx="40" cy="80" r="2"/><circle cx="62" cy="92" r="2"/><circle cx="88" cy="84" r="2"/><circle cx="76" cy="40" r="2"/><circle cx="96" cy="62" r="2"/></g>' + hl(38, 44, 5, 13, 40) + hl(92, 90, 3, 6, 40);
  var I = {};
  I.coin = '<defs>' + g('a', '#fff1a0', '#ffb62e', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><circle cx="64" cy="64" r="38" fill="none" stroke="#e08a1a" stroke-width="5"/>' + wheel(64, 64, 24, 4) + hl(36, 36, 4, 12, 40);
  I.jar = '<defs>' + g('a', '#e8fbff', '#b8e8f8', 1) + '</defs><rect x="30" y="8" width="68" height="20" rx="7" fill="' + CO + '"' + st(5) + '/><path d="M34 28 Q16 40 16 62 L16 100 Q16 120 38 120 L90 120 Q112 120 112 100 L112 62 Q112 40 94 28Z" fill="url(#a)"' + st(5.5) + '/>' +
    '<path d="M20 78 Q64 70 108 78 L108 100 Q108 116 90 116 L38 116 Q20 116 20 100Z" fill="' + LE + '" opacity=".95"/><ellipse cx="46" cy="104" rx="15" ry="6.5" fill="#ffb62e"' + st(3) + '/><ellipse cx="78" cy="106" rx="15" ry="6.5" fill="#ffd93b"' + st(3) + '/><ellipse cx="62" cy="92" rx="15" ry="6.5" fill="#ffb62e"' + st(3) + '/>' + wheel(64, 20, 8, 2.4).replace(/r="8"/, 'r="8"') + hl(30, 60, 4, 14, 8);
  I.bolt = '<defs>' + g('a', '#fff08a', '#ffa21e', 1) + '</defs><path d="M74 6 L22 74 L56 74 L46 122 L106 48 L70 48Z" fill="url(#a)"' + st(7) + '/>' + hl(54, 40, 3, 12, 40);
  I.up = '<defs>' + g('a', '#8aff9a', '#2fbf5a', 1) + '</defs><path d="M64 8 L116 66 L84 66 L84 116 L44 116 L44 66 L12 66Z" fill="url(#a)"' + st(7) + '/>' + hl(46, 44, 3, 10, 40);
  I.hat = '<defs>' + g('c', '#f6dc88', '#e2b84c', 1) + '</defs><ellipse cx="64" cy="82" rx="58" ry="16" fill="url(#c)"' + st(5) + '/><path d="M30 82 Q30 22 64 22 Q98 22 98 82Z" fill="url(#c)"' + st(5) + '/><path d="M31 70 Q64 82 97 70 L98 82 Q64 94 30 82Z" fill="' + CO + '"' + st(4) + '/>' + hl(46, 42, 4, 12, 20);
  I.seed = '<defs>' + g('a', '#fff08a', '#ffb62e', 1) + '</defs><path d="M64 10 Q104 44 96 84 Q90 118 64 118 Q38 118 32 84 Q24 44 64 10Z" fill="url(#a)"' + st(6) + '/><path d="M64 34 Q64 70 64 106" stroke="#e08a1a" stroke-width="5" stroke-linecap="round"/><path d="M64 70 Q50 60 44 48 M64 82 Q78 72 84 60" stroke="#e08a1a" stroke-width="4" fill="none" stroke-linecap="round"/>' + hl(46, 56, 4, 14, 15);
  I.wheel = wheel(64, 64, 54, 6);
  I.play = '<defs>' + g('a', '#ff9ac8', '#e0409a', 1) + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(7) + '/><path d="M50 36 L96 64 L50 92Z" fill="#fff"' + st(5) + '/>';
  I.star = '<defs>' + g('a', '#fff08a', '#ffb62e', 1) + '</defs><path d="M64 8 L80 46 L120 50 L90 76 L99 116 L64 95 L29 116 L38 76 L8 50 L48 46Z" fill="url(#a)"' + st(6) + '/>' + hl(52, 40, 3, 10, 30);
  A.iconSVG = I;

  var P = window.PARTICLES || {}, pk = Object.keys(P);
  function load(src, cb) { A.total++; var im = new Image(); im.onload = function () { A.ready++; cb(im); }; im.onerror = function () { A.ready++; console.error('img fail'); }; im.src = src; }
  function ras(svg, px, cb) {
    load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), function (im) {
      var c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); cb(c);
    });
  }
  B.forEach(function (s, i) { ras(wrap(s), 256, function (c) { A.biz[i] = c; }); });
  Object.keys(I).forEach(function (k) { ras(wrap(I[k]), 128, function (c) { A.icon[k] = c; }); });
  ras(wrap(A.capySVG), 384, function (c) { A.capy = c; });
  ras(wrap(A.lemonSVG), 256, function (c) { A.lemon = c; });
  A.critSVG.forEach(function (s, i) { ras(wrap(s), 128, function (c) { A.crit[i] = c; }); });
  pk.forEach(function (k) { load(P[k], function (im) { A.part[k] = im; }); });
  A.done = function () { return A.ready >= A.total && A.total > 0; };
  A.sil = function (i) {
    if (!A.biz[i]) return null; A._s = A._s || [];
    if (!A._s[i]) { var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.drawImage(A.biz[i], 0, 0, 96, 96); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0b4a5c'; x.fillRect(0, 0, 96, 96); A._s[i] = c; }
    return A._s[i];
  };
})();

