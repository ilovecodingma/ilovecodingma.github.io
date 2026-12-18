/* art.js - all sprites drawn in code, pre-rendered to offscreen canvases. */
(function () {
  'use strict';
  var Art = window.Art = {};
  var OUT = '#6b3f5a', EYE = '#3a2433';
  Art.names = ['Pip', 'Mochi', 'Bao', 'Rusty', 'Hopper', 'Peep', 'Waddle', 'Koko', 'Truffle', 'Twinkle'];
  Art.prices = [0, 40, 90, 150, 250, 400, 600, 850, 1200, 1800];
  Art.tint = ['#fff1f4', '#ffb45e', '#ffffff', '#ff8a4a', '#7fdc6a', '#ffe45a', '#4c5a9a', '#b9bfd0', '#ffb3c6', '#f6eaff'];

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function circ(c, x, y, r, fill, line) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = 4; c.strokeStyle = OUT; c.stroke(); } }
  function ell(c, x, y, rx, ry, fill, line, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = 4; c.strokeStyle = OUT; c.stroke(); } }
  function tri(c, x1, y1, x2, y2, x3, y3, fill, line) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fillStyle = fill; c.fill();
    if (line) { c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = OUT; c.stroke(); }
  }
  function eyes(c, y, dx, big) {
    for (var s = -1; s <= 1; s += 2) {
      ell(c, 64 + s * dx, y, 5.5 * (big || 1), 7.5 * (big || 1), EYE);
      circ(c, 64 + s * dx - 1.8, y - 2.8, 2.4 * (big || 1), '#fff');
    }
  }
  function cheeks(c, y, dx, col) { for (var s = -1; s <= 1; s += 2) ell(c, 64 + s * dx, y, 8, 5, col || 'rgba(255,120,150,0.55)'); }
  function smile(c, y, w) { c.beginPath(); c.moveTo(64 - w, y); c.quadraticCurveTo(64 - w / 2, y + 8, 64, y); c.quadraticCurveTo(64 + w / 2, y + 8, 64 + w, y); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = EYE; c.stroke(); }

  function critter(type) {
    var cv = mk(128, 128), c = cv.getContext('2d'), cx = 64, cy = 70, r = 44, col = Art.tint[type], i;
    c.lineJoin = 'round';
    // behind-body features
    if (type === 0) { for (i = -1; i <= 1; i += 2) { ell(c, cx + i * 20, 29, 11, 25, col, true, i * 0.14); ell(c, cx + i * 20, 31, 5.5, 17, '#ffb3c6', false, i * 0.14); } }
    else if (type === 1) { for (i = -1; i <= 1; i += 2) { tri(c, cx + i * 38, 46, cx + i * 32, 12, cx + i * 8, 30, col, true); tri(c, cx + i * 32, 38, cx + i * 29, 21, cx + i * 17, 32, '#ff9aa8'); } }
    else if (type === 2) { for (i = -1; i <= 1; i += 2) circ(c, cx + i * 34, 34, 15, '#3a2d3d', true); }
    else if (type === 3) { for (i = -1; i <= 1; i += 2) { tri(c, cx + i * 40, 48, cx + i * 34, 8, cx + i * 8, 30, col, true); tri(c, cx + i * 34, 30, cx + i * 33, 14, cx + i * 22, 24, '#3a2d3d'); } }
    else if (type === 4) { for (i = -1; i <= 1; i += 2) { circ(c, cx + i * 26, 36, 17, col, true); circ(c, cx + i * 26, 36, 11, '#fff'); circ(c, cx + i * 26 + i * 1, 37, 6, EYE); circ(c, cx + i * 26 - 1, 34, 2.2, '#fff'); } }
    else if (type === 5) { for (i = 0; i < 3; i++) ell(c, cx + (i - 1) * 8, 26, 5, 14, '#ffd23a', true, (i - 1) * 0.4); }
    else if (type === 7) { for (i = -1; i <= 1; i += 2) { circ(c, cx + i * 36, 38, 21, col, true); circ(c, cx + i * 36, 38, 12, '#ffc2d1'); } }
    else if (type === 8) { for (i = -1; i <= 1; i += 2) tri(c, cx + i * 40, 44, cx + i * 24, 12, cx + i * 10, 34, '#ff94b0', true); }
    else if (type === 9) { tri(c, cx - 9, 34, cx, 3, cx + 9, 34, '#ffd23a', true); for (i = -1; i <= 1; i += 2) tri(c, cx + i * 34, 40, cx + i * 30, 14, cx + i * 14, 30, col, true); }
    // body
    var bc = col;
    ell(c, cx, cy, r, r * 0.95, bc, true);
    // belly / face patches
    if (type === 6) { ell(c, cx, cy + 8, 30, 33, '#fff', false); }
    else if (type === 3) { tri(c, cx - 42, cy + 6, cx - 10, cy + 30, cx - 36, cy + 28, '#fff3e6'); tri(c, cx + 42, cy + 6, cx + 10, cy + 30, cx + 36, cy + 28, '#fff3e6'); ell(c, cx, cy + 16, 15, 12, '#fff3e6'); }
    else if (type === 5) { ell(c, cx, cy + 14, 26, 22, '#fff2a8'); }
    else if (type === 2) { ell(c, cx - 28, cy - 2, 12, 15, '#3a2d3d', false, 0.4); ell(c, cx + 28, cy - 2, 12, 15, '#3a2d3d', false, -0.4); }
    else if (type === 9) { ell(c, cx, cy + 16, 22, 15, '#fff'); }
    // outline again on top of patches
    ell(c, cx, cy, r, r * 0.95, null, true);
    if (type === 1) { c.lineWidth = 5; c.strokeStyle = '#c8742c'; c.lineCap = 'round'; for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(cx + i * 12, cy - 42); c.lineTo(cx + i * 10, cy - 30); c.stroke(); } }
    // face
    if (type === 4) {
      cheeks(c, cy + 12, 30);
      c.beginPath(); c.moveTo(cx - 24, cy + 6); c.quadraticCurveTo(cx, cy + 30, cx + 24, cy + 6); c.lineWidth = 3.5; c.lineCap = 'round'; c.strokeStyle = EYE; c.stroke();
    } else {
      var ey = type === 2 ? cy - 2 : cy - 4;
      eyes(c, ey, type === 2 ? 28 : 21, type === 2 ? 0.9 : 1);
      if (type === 2) { for (i = -1; i <= 1; i += 2) circ(c, cx + i * 28 - 1.8 * 0, ey - 2.8, 2.4, '#fff'); }
      cheeks(c, cy + 14, type === 2 ? 36 : 32);
      if (type === 5 || type === 6) { tri(c, cx - 9, cy + 6, cx + 9, cy + 6, cx, cy + 20, '#ffa032', true); }
      else if (type === 7) { ell(c, cx, cy + 6, 11, 14, '#4a3a52'); circ(c, cx - 3, cy + 1, 3, 'rgba(255,255,255,0.6)'); }
      else if (type === 8) { ell(c, cx, cy + 12, 17, 13, '#ff94b0', true); circ(c, cx - 6, cy + 12, 2.8, '#b34a6a'); circ(c, cx + 6, cy + 12, 2.8, '#b34a6a'); }
      else if (type === 3) { ell(c, cx, cy + 8, 5, 4, EYE); smile(c, cy + 20, 8); }
      else if (type === 1) { ell(c, cx, cy + 7, 4.5, 3.5, '#ff7d96'); smile(c, cy + 12, 9); c.lineWidth = 2; c.strokeStyle = EYE; for (i = -1; i <= 1; i += 2) { c.beginPath(); c.moveTo(cx + i * 22, cy + 10); c.lineTo(cx + i * 40, cy + 6); c.moveTo(cx + i * 22, cy + 16); c.lineTo(cx + i * 40, cy + 18); c.stroke(); } }
      else if (type === 2) { ell(c, cx, cy + 12, 5, 3.5, EYE); smile(c, cy + 16, 8); }
      else { smile(c, cy + 12, 10); }
    }
    // front extras
    if (type === 5) { for (i = -1; i <= 1; i += 2) ell(c, cx + i * 44, cy + 6, 9, 15, '#ffd23a', true, i * -0.5); }
    if (type === 6) { for (i = -1; i <= 1; i += 2) ell(c, cx + i * 45, cy + 8, 8, 18, '#3d4a86', true, i * -0.35); }
    if (type === 9) { var mc = ['#ff7aa8', '#ffb347', '#7be0ff', '#b48cff']; for (i = 0; i < 4; i++) circ(c, cx - 30 + i * 4, 34 + i * 9, 9 - i, mc[i], true); }
    return cv;
  }
  Art.skins = []; for (var k = 0; k < 10; k++) Art.skins.push(critter(k));

  // coin
  (function () {
    var cv = Art.coin = mk(64, 64), c = cv.getContext('2d');
    circ(c, 32, 32, 27, '#ffc933', true); circ(c, 32, 32, 19, '#ffe57a'); circ(c, 32, 32, 19, null, false);
    c.lineWidth = 3; c.strokeStyle = '#e29a14'; c.beginPath(); c.arc(32, 32, 19, 0, 6.2832); c.stroke();
    c.fillStyle = '#e8a21c'; c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -1.5708 + i * 0.6283, rr = i % 2 ? 6 : 13; c.lineTo(32 + Math.cos(a) * rr, 33 + Math.sin(a) * rr); }
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(21, 19, 5, 3, -0.7, 0, 6.2832); c.fill();
  })();
  // anchor bloom
  (function () {
    var cv = Art.bloom = mk(96, 96), c = cv.getContext('2d'), i;
    for (i = 0; i < 8; i++) { var a = i * 0.7854; ell(c, 48 + Math.cos(a) * 26, 48 + Math.sin(a) * 26, 15, 12, i % 2 ? '#ff8fb8' : '#ffa8c8', true, a); }
    circ(c, 48, 48, 19, '#ffd23a', true); circ(c, 48, 48, 9, '#ffb01f');
    circ(c, 42, 41, 4, 'rgba(255,255,255,0.8)');
  })();
  Art.bloomOn = (function () { var cv = mk(96, 96), c = cv.getContext('2d'); c.drawImage(Art.bloom, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, 0, 96, 96); return cv; })();
  // urchin
  (function () {
    var cv = Art.urchin = mk(96, 96), c = cv.getContext('2d'), i;
    c.fillStyle = '#7a4fd6'; c.strokeStyle = OUT; c.lineWidth = 4; c.lineJoin = 'round';
    for (i = 0; i < 12; i++) { var a = i * 0.5236; c.beginPath(); c.moveTo(48 + Math.cos(a - 0.2) * 28, 48 + Math.sin(a - 0.2) * 28); c.lineTo(48 + Math.cos(a) * 46, 48 + Math.sin(a) * 46); c.lineTo(48 + Math.cos(a + 0.2) * 28, 48 + Math.sin(a + 0.2) * 28); c.closePath(); c.fill(); c.stroke(); }
    circ(c, 48, 48, 30, '#a47bff', true); circ(c, 40, 38, 7, 'rgba(255,255,255,0.45)');
    for (i = -1; i <= 1; i += 2) { circ(c, 48 + i * 11, 47, 7, '#fff'); circ(c, 48 + i * 11, 49, 3.5, EYE); }
    c.lineWidth = 4; c.strokeStyle = EYE; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, 36); c.lineTo(44, 41); c.moveTo(62, 36); c.lineTo(52, 41); c.stroke();
    c.beginPath(); c.moveTo(40, 63); c.quadraticCurveTo(48, 57, 56, 63); c.stroke();
  })();
  // bee
  (function () {
    var cv = Art.bee = mk(96, 96), c = cv.getContext('2d'), i;
    ell(c, 34, 30, 14, 20, 'rgba(210,240,255,0.95)', true, -0.5); ell(c, 62, 30, 14, 20, 'rgba(210,240,255,0.95)', true, 0.5);
    ell(c, 48, 54, 32, 26, '#ffd23a', true);
    c.save(); c.beginPath(); c.ellipse(48, 54, 31, 25, 0, 0, 6.2832); c.clip(); c.fillStyle = '#4a3340'; c.fillRect(38, 20, 8, 70); c.fillRect(56, 20, 8, 70); c.restore();
    ell(c, 48, 54, 32, 26, null, true);
    tri(c, 78, 52, 94, 54, 78, 62, '#4a3340', true);
    for (i = -1; i <= 1; i += 2) { circ(c, 36 + (i > 0 ? 0 : 0), 50, 0, null); }
    circ(c, 26, 50, 7, '#fff'); circ(c, 25, 52, 3.5, EYE);
    c.lineWidth = 4; c.strokeStyle = EYE; c.lineCap = 'round'; c.beginPath(); c.moveTo(17, 39); c.lineTo(31, 45); c.stroke();
  })();
  // vine leaf / misc cache
  Art.icon = function (size) { var cv = mk(size, size), c = cv.getContext('2d'); var g = c.createLinearGradient(0, 0, 0, size); g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#d8f7ff'); c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(0, 0, size, size, size * 0.2) : c.rect(0, 0, size, size); c.fill(); c.drawImage(Art.skins[0], size * 0.1, size * 0.14, size * 0.8, size * 0.8); return cv; };
})();
