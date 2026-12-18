/* art3.js - extra code-drawn icons + enemy variants (armored / splitter / boss recolours). Same plum-outline cartoon style. */
(function () {
  'use strict';
  var O = '#3b1f4a', CR = '#fff3d6', TO = '#ff5a4e', SU = '#ffc83d', MI = '#4fd1a5';
  var A = window.ART;
  function g(id, a, b) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function st(w) { return ' stroke="' + O + '" stroke-width="' + (w || 6) + '" stroke-linejoin="round" stroke-linecap="round" '; }
  function hl(x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')" fill="#fff" opacity=".55"/>'; }
  function wrap(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">' + inner + '</svg>'; }
  var X = {};
  X.snow = '<defs>' + g('a', '#bff0ff', '#4aa8e8') + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(6) + '/>' +
    '<g stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M64 22V106M28 43L100 85M28 85L100 43"/></g>' +
    '<g stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"><path d="M54 30L64 40L74 30M54 98L64 88L74 98M34 52L47 54L45 41M94 76L81 74L83 87M34 76L47 74L45 87M94 52L81 54L83 41"/></g>' + hl(40, 38, 3, 9, 40);
  X.bomb = '<defs>' + g('a', '#8a7ab8', '#3a2a5a') + '</defs><path d="M82 30 Q98 14 108 22" fill="none"' + st(6) + '/><path d="M82 30 Q98 14 108 22" fill="none" stroke="#c8a060" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="62" cy="72" r="42" fill="url(#a)"' + st(6) + '/><rect x="48" y="28" width="28" height="16" rx="5" fill="#6a5a98"' + st(5) + '/>' +
    '<path d="M104 12l4 -8 M112 20l8 -2 M108 28l7 5" stroke="' + SU + '" stroke-width="4" stroke-linecap="round"/><circle cx="108" cy="20" r="5" fill="#ffe14a"/>' + hl(42, 58, 4, 12, 35) +
    '<path d="M50 74 l8 8 l14 -16" fill="none" stroke="' + TO + '" stroke-width="0"/>';
  X.flame = '<defs>' + g('a', '#ffe27a', '#ff6a2e') + '</defs><path d="M64 8 Q74 36 96 52 Q116 70 104 94 Q92 118 64 118 Q36 118 24 94 Q14 70 36 54 Q40 70 52 70 Q46 40 64 8Z" fill="url(#a)"' + st(6) + '/>' +
    '<path d="M64 62 Q80 78 78 96 Q72 108 64 108 Q54 108 50 96 Q50 80 64 62Z" fill="#fff3a0"' + st(4) + '/>' + hl(44, 70, 3, 9, 30);
  X.gem = '<defs>' + g('a', '#ffb0e0', '#e0409a') + '</defs><path d="M30 18 H98 L120 50 L64 118 L8 50Z" fill="url(#a)"' + st(6) + '/>' +
    '<path d="M8 50H120M30 18L46 50L64 118L82 50L98 18M46 50H82" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" opacity=".7"/>' + hl(36, 34, 3, 8, 30);
  X.trophy = '<defs>' + g('a', '#fff1a0', '#ffb62e') + '</defs><path d="M34 14 H94 V50 Q94 82 64 86 Q34 82 34 50Z" fill="url(#a)"' + st(6) + '/>' +
    '<path d="M34 24 Q8 22 12 46 Q16 64 38 66 M94 24 Q120 22 116 46 Q112 64 90 66" fill="none"' + st(6) + '/><path d="M34 24 Q8 22 12 46 Q16 64 38 66 M94 24 Q120 22 116 46 Q112 64 90 66" fill="none" stroke="#ffc83d" stroke-width="2.5"/>' +
    '<rect x="56" y="86" width="16" height="16" fill="#e8a22a"' + st(5) + '/><rect x="34" y="102" width="60" height="16" rx="6" fill="#7a52c8"' + st(5) + '/>' + hl(48, 34, 4, 12, 15);
  X.flask = '<defs>' + g('a', '#b6ffd8', '#2fbf8a') + '</defs><path d="M48 12 H80 M52 12 V48 L16 100 Q8 118 28 118 H100 Q120 118 112 100 L76 48 V12" fill="#e8f4ff"' + st(6) + '/>' +
    '<path d="M32 84 Q64 70 96 84 L110 104 Q116 116 100 116 H28 Q12 116 18 104Z" fill="url(#a)"/><circle cx="52" cy="94" r="6" fill="#fff" opacity=".7"/><circle cx="76" cy="100" r="4" fill="#fff" opacity=".7"/>' +
    '<path d="M52 12 V48 L16 100 Q8 118 28 118 H100 Q120 118 112 100 L76 48 V12 M48 12 H80" fill="none"' + st(6) + '/>';
  X.cal = '<defs>' + g('a', '#8ad4ff', '#3a8ae8') + '</defs><rect x="12" y="22" width="104" height="94" rx="14" fill="#fff"' + st(6) + '/><path d="M12 36 Q12 22 26 22 H102 Q116 22 116 36 V52 H12Z" fill="url(#a)"' + st(6) + '/>' +
    '<rect x="32" y="8" width="12" height="26" rx="5" fill="#fff"' + st(5) + '/><rect x="84" y="8" width="12" height="26" rx="5" fill="#fff"' + st(5) + '/>' +
    '<path d="M64 62 l9 18 20 3 -14 14 4 20 -19 -10 -19 10 4 -20 -14 -14 20 -3Z" fill="' + SU + '"' + st(4) + '/>';
  X.inf = '<defs>' + g('a', '#ffb0e0', '#a04ad8') + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(6) + '/><path d="M64 64 C50 36 24 40 24 64 C24 88 50 92 64 64 C78 36 104 40 104 64 C104 88 78 92 64 64Z" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round"/>' + hl(40, 34, 3, 8, 40);
  X.map = '<defs>' + g('a', '#a8f0a0', '#3fbf5f') + '</defs><circle cx="64" cy="64" r="54" fill="url(#a)"' + st(6) + '/><path d="M46 34 L100 64 L46 94Z" fill="#fff"' + st(5) + '/>' + hl(36, 36, 3, 8, 40);
  X.ach = '<defs>' + g('a', '#fff1a0', '#ffb62e') + '</defs><circle cx="64" cy="52" r="40" fill="url(#a)"' + st(6) + '/><path d="M40 86 L28 122 L50 112 L64 124 L78 112 L100 122 L88 86Z" fill="#e0409a"' + st(5) + '/>' +
    '<path d="M64 28 l8 17 19 2 -14 13 4 19 -17 -9 -17 9 4 -19 -14 -13 19 -2Z" fill="#fff"' + st(4) + '/>';
  X.gear = '<defs>' + g('a', '#c8d0e0', '#7a88a8') + '</defs><path d="M54 8 H74 L78 24 L92 30 L106 20 L120 34 L110 48 L116 62 L120 66 V86 L104 90 L98 104 L108 118 L94 130 L80 120 L66 124 H54 L50 108 L36 102 L22 112 L8 98 L18 84 L12 70 L8 66 V46 L24 42 L30 28 L20 14 L34 2 L48 12Z" transform="translate(4 -2) scale(.93)" fill="url(#a)"' + st(6) + '/><circle cx="64" cy="64" r="20" fill="#3a2a5a"' + st(5) + '/>';
  X.gift = '<defs>' + g('a', '#ffb0e0', '#e0409a') + '</defs><rect x="14" y="52" width="100" height="66" rx="10" fill="url(#a)"' + st(6) + '/><rect x="8" y="36" width="112" height="26" rx="9" fill="#ff7ac0"' + st(6) + '/><rect x="54" y="36" width="20" height="82" fill="' + SU + '"' + st(5) + '/>' +
    '<path d="M64 36 Q40 4 28 22 Q22 38 64 36Z M64 36 Q88 4 100 22 Q106 38 64 36Z" fill="' + SU + '"' + st(5) + '/>';
  X.shield = '<defs>' + g('a', '#d8e4f4', '#7a90b8') + '</defs><path d="M64 8 L112 24 V62 Q112 100 64 122 Q16 100 16 62 V24Z" fill="url(#a)"' + st(6) + '/><path d="M64 22 L98 34 V62 Q98 90 64 108Z" fill="#fff" opacity=".35"/>';
  var done = 0, total = 0;
  Object.keys(X).forEach(function (k) {
    total++;
    var im = new Image(); A.total++;
    im.onload = function () { var c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(im, 0, 0, 128, 128); A.icon[k] = c; A.ready++; done++; };
    im.onerror = function () { A.ready++; console.error('img fail ' + k); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrap(X[k]));
  });

  /* ---- enemy variants, built lazily once base enemy sprites exist ----
   * index 7 tin rat (armored), 8 bloat ant (splitter), 9-11 frost bosses, 12-14 ember bosses */
  A.enemyTint = function (idx, src, tint, deco) {
    var base = A.enemy[src]; if (!base) return false;
    var c = document.createElement('canvas'); c.width = c.height = 192; var x = c.getContext('2d');
    x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, 192, 192); x.globalCompositeOperation = 'source-over';
    if (deco) deco(x);
    var f = document.createElement('canvas'); f.width = f.height = 192; var y = f.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = '#fff'; y.fillRect(0, 0, 192, 192);
    A.enemy[idx] = c; A.enemyFlash[idx] = f; return true;
  };
  function ol(x) { x.strokeStyle = O; x.lineWidth = 7; x.lineJoin = 'round'; x.lineCap = 'round'; }
  A.variantsReady = false;
  A.ensureVariants = function () {
    if (A.variantsReady || !A.enemy || !A.enemy[6] || !A.enemy[0] || !A.enemy[2]) return;
    // tin rat: steel tint + bucket helmet + chest plate
    A.enemyTint(7, 2, 'rgba(150,175,215,0.5)', function (x) {
      ol(x); x.fillStyle = '#aab8d4'; x.beginPath(); x.moveTo(40, 66); x.quadraticCurveTo(44, 16, 96, 16); x.quadraticCurveTo(148, 16, 152, 66); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#d8e4f6'; x.beginPath(); x.ellipse(78, 34, 16, 7, -0.4, 0, 6.3); x.fill();
      x.fillStyle = '#7a8aaa'; x.fillRect(38, 62, 116, 10); ol(x); x.lineWidth = 5; x.strokeRect(38, 62, 116, 10);
      x.fillStyle = '#ffc83d'; x.beginPath(); x.arc(96, 67, 4, 0, 6.3); x.fill();
    });
    // bloat ant: green tint + big bubbles
    A.enemyTint(8, 0, 'rgba(110,220,90,0.5)', function (x) {
      x.fillStyle = 'rgba(210,255,170,0.9)'; ol(x); x.lineWidth = 5;
      [[142, 128, 16], [52, 138, 11], [118, 158, 8]].forEach(function (b) { x.beginPath(); x.arc(b[0], b[1], b[2], 0, 6.3); x.fill(); x.stroke(); });
      x.fillStyle = '#fff'; x.beginPath(); x.arc(137, 123, 4, 0, 6.3); x.fill();
    });
    var ice = 'rgba(120,200,255,0.42)', fire = 'rgba(255,90,40,0.4)';
    [4, 5, 6].forEach(function (s, i) { A.enemyTint(9 + i, s, ice, null); A.enemyTint(12 + i, s, fire, null); });
    A.variantsReady = !!(A.enemy[7] && A.enemy[8] && A.enemy[9] && A.enemy[14]);
  };
})();
