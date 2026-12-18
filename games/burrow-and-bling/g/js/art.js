/* art.js - all sprites are drawn in code at startup. */
(function () {
  'use strict';
  var Art = window.Art = { mole: [], ore: [], rock: null };
  var OL = '#4a2c18';
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function shade(h, f) {
    var c = hex(h), o = [];
    for (var i = 0; i < 3; i++) o[i] = Math.round(f < 0 ? c[i] * (1 + f) : c[i] + (255 - c[i]) * f);
    return 'rgb(' + o[0] + ',' + o[1] + ',' + o[2] + ')';
  }
  Art.shade = shade;
  function poly(x, pts, fill, stroke, lw) {
    x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.lineWidth = lw || 3; x.strokeStyle = stroke; x.lineJoin = 'round'; x.stroke(); }
  }
  function circ(x, cx, cy, r, fill, stroke, lw) {
    x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.lineWidth = lw || 3; x.strokeStyle = stroke; x.stroke(); }
  }
  function ell(x, cx, cy, rx, ry, fill, stroke, lw) {
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.lineWidth = lw || 3; x.strokeStyle = stroke; x.stroke(); }
  }
  function pickaxe(x, sx, sy, a, armCol) {
    var L = 46, ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L, px = -Math.sin(a), py = Math.cos(a);
    x.lineCap = 'round';
    x.strokeStyle = OL; x.lineWidth = 11; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * (L + 8), sy + Math.sin(a) * (L + 8)); x.stroke();
    x.strokeStyle = '#d99a56'; x.lineWidth = 6; x.stroke();
    var tx = sx + Math.cos(a) * (L + 4), ty = sy + Math.sin(a) * (L + 4);
    x.strokeStyle = OL; x.lineWidth = 13; x.beginPath(); x.moveTo(tx - px * 19, ty - py * 19); x.quadraticCurveTo(tx + Math.cos(a) * 8, ty + Math.sin(a) * 8, tx + px * 19, ty + py * 19); x.stroke();
    x.strokeStyle = '#dfe7ee'; x.lineWidth = 7; x.stroke();
    x.strokeStyle = OL; x.lineWidth = 14; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20); x.stroke();
    x.strokeStyle = armCol; x.lineWidth = 8; x.stroke();
    circ(x, sx + Math.cos(a) * 24, sy + Math.sin(a) * 24, 7, '#ffb7a0', OL, 2.5);
  }
  function drawMole(x, helm, frame) {
    x.clearRect(0, 0, 128, 128);
    var a = frame ? 0.15 : -1.15;
    ell(x, 50, 112, 13, 7, '#ff9aa8', OL, 3); ell(x, 76, 112, 13, 7, '#ff9aa8', OL, 3);
    ell(x, 62, 86, 31, 29, '#8a5c38', OL, 3.5);
    ell(x, 66, 94, 18, 18, '#d8ab7c');
    ell(x, 66, 56, 30, 27, '#8a5c38', OL, 3.5);
    ell(x, 94, 64, 14, 11, '#d8ab7c', OL, 3);
    circ(x, 104, 60, 6, '#ff7f9c', OL, 2.5); circ(x, 102, 58, 1.8, '#ffd0da');
    circ(x, 84, 49, 6.5, '#2a1a12'); circ(x, 86, 47, 2.4, '#fff'); circ(x, 82, 52, 1.2, '#fff');
    circ(x, 77, 66, 5.5, 'rgba(255,110,140,.45)');
    x.strokeStyle = OL; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(96, 73); x.quadraticCurveTo(100, 77, 105, 73); x.stroke();
    rr(x, 97, 74, 6, 6, 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 1.5; x.stroke();
    circ(x, 44, 40, 8, '#8a5c38', OL, 3);
    // helmet
    x.beginPath(); x.arc(64, 42, 30, Math.PI, 0); x.closePath(); x.fillStyle = helm; x.fill(); x.lineWidth = 3.5; x.strokeStyle = OL; x.stroke();
    x.beginPath(); x.arc(64, 42, 22, Math.PI * 1.15, Math.PI * 1.55); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 5; x.stroke();
    rr(x, 30, 40, 68, 8, 4); x.fillStyle = shade(helm, -0.2); x.fill(); x.strokeStyle = OL; x.lineWidth = 3; x.stroke();
    circ(x, 86, 24, 9, '#fff3a0', OL, 3); circ(x, 86, 24, 4.5, '#fff');
    pickaxe(x, 82, 84, a, '#8a5c38');
  }
  function drawBot(x, helm, frame) {
    x.clearRect(0, 0, 128, 128);
    var a = frame ? 0.15 : -1.15, M = '#b5c7d8';
    rr(x, 34, 104, 56, 14, 7); x.fillStyle = '#3d4658'; x.fill(); x.strokeStyle = OL; x.lineWidth = 3; x.stroke();
    for (var i = 0; i < 3; i++) circ(x, 46 + i * 16, 111, 3.2, '#8d9bb0');
    rr(x, 36, 62, 52, 46, 12); x.fillStyle = M; x.fill(); x.strokeStyle = OL; x.lineWidth = 3.5; x.stroke();
    rr(x, 46, 74, 32, 22, 6); x.fillStyle = shade(helm, 0.1); x.fill(); x.lineWidth = 2.5; x.stroke();
    circ(x, 62, 85, 5, '#fff');
    rr(x, 36, 20, 56, 46, 14); x.fillStyle = M; x.fill(); x.lineWidth = 3.5; x.strokeStyle = OL; x.stroke();
    rr(x, 44, 32, 40, 22, 9); x.fillStyle = '#1d2740'; x.fill(); x.lineWidth = 2.5; x.stroke();
    circ(x, 56, 43, 5.5, helm); circ(x, 73, 43, 5.5, helm); circ(x, 54.5, 41.5, 1.8, '#fff'); circ(x, 71.5, 41.5, 1.8, '#fff');
    x.strokeStyle = OL; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 20); x.lineTo(64, 8); x.stroke(); circ(x, 64, 7, 5.5, helm, OL, 3);
    rr(x, 40, 16, 48, 8, 4); x.fillStyle = helm; x.fill(); x.lineWidth = 3; x.strokeStyle = OL; x.stroke();
    circ(x, 86, 28, 6, '#fff3a0', OL, 2.5);
    pickaxe(x, 84, 82, a, '#8896a8');
  }
  var ORE = ['#b8b2a8', '#e8803a', '#93a5b8', '#e3eaf2', '#ffc928', '#ff9d1a', '#ff3b5c', '#3d7bff', '#26d07c', '#b45cff', '#8ff0ff', '#f4e6ff'];
  Art.oreCol = ORE;
  function drawOre(x, i) {
    x.clearRect(0, 0, 128, 128); var c = ORE[i], d = shade(c, -0.35), l = shade(c, 0.45);
    if (i === 0) {
      ell(x, 44, 88, 30, 24, c, '#5b5348', 3.5); ell(x, 84, 84, 28, 22, shade(c, -0.12), '#5b5348', 3.5); ell(x, 62, 62, 26, 22, l, '#5b5348', 3.5);
      circ(x, 54, 56, 5, 'rgba(255,255,255,.6)');
    } else if (i <= 4) {
      poly(x, [20, 98, 108, 98, 92, 56, 36, 56], c, OL, 3.5);
      poly(x, [36, 56, 92, 56, 84, 42, 44, 42], l, OL, 3.5);
      poly(x, [20, 98, 36, 56, 44, 42, 30, 80], d, null);
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(48, 70); x.lineTo(76, 70); x.stroke();
    } else if (i === 5) {
      x.beginPath(); x.moveTo(64, 20); x.bezierCurveTo(110, 26, 118, 76, 90, 104); x.bezierCurveTo(70, 118, 36, 112, 22, 84); x.bezierCurveTo(10, 50, 34, 22, 64, 20);
      x.fillStyle = c; x.fill(); x.strokeStyle = '#8a4a08'; x.lineWidth = 3.5; x.stroke();
      ell(x, 48, 48, 12, 8, 'rgba(255,255,255,.65)'); circ(x, 80, 84, 4, 'rgba(120,50,0,.35)'); circ(x, 66, 96, 3, 'rgba(120,50,0,.3)');
    } else {
      poly(x, [38, 30, 90, 30, 114, 56, 14, 56], l, OL, 3.5);
      poly(x, [14, 56, 64, 56, 64, 112], d, OL, 3.5);
      poly(x, [64, 56, 114, 56, 64, 112], c, OL, 3.5);
      poly(x, [38, 30, 52, 56, 64, 30], 'rgba(255,255,255,.35)');
      poly(x, [90, 30, 76, 56, 64, 30], 'rgba(255,255,255,.2)');
      circ(x, 36, 44, 4, 'rgba(255,255,255,.9)');
    }
  }
  function drawRock(x) {
    x.clearRect(0, 0, 260, 210);
    x.beginPath(); x.moveTo(30, 190); x.bezierCurveTo(6, 140, 20, 70, 70, 40); x.bezierCurveTo(110, 8, 170, 10, 205, 44); x.bezierCurveTo(250, 80, 258, 150, 232, 190); x.closePath();
    var g = x.createLinearGradient(0, 20, 0, 200); g.addColorStop(0, '#c4b8aa'); g.addColorStop(1, '#7d6f62'); x.fillStyle = g; x.fill();
    x.lineWidth = 6; x.strokeStyle = '#4b3b30'; x.lineJoin = 'round'; x.stroke();
    ell(x, 100, 60, 44, 20, 'rgba(255,255,255,.28)');
    x.save(); x.clip(); ell(x, 130, 196, 150, 40, 'rgba(60,40,30,.35)'); x.restore();
    var cols = [['#ffc928', 70, 120], ['#ff3b5c', 160, 90], ['#3d7bff', 190, 140], ['#26d07c', 100, 160], ['#b45cff', 140, 130], ['#8ff0ff', 60, 80]];
    for (var i = 0; i < cols.length; i++) {
      var p = cols[i], cx = p[1], cy = p[2];
      poly(x, [cx, cy - 12, cx + 10, cy - 2, cx + 6, cy + 10, cx - 6, cy + 10, cx - 10, cy - 2], p[0], '#4b3b30', 2.5);
      circ(x, cx - 2, cy - 4, 2.4, 'rgba(255,255,255,.85)');
    }
  }
  Art.init = function () {
    var helm = ['#ff8a4c', '#4cc2ff', '#ff5c8a', '#7ddc4c', '#ffd84c', '#b074ff', '#ff6b4c', '#4cffd8', '#ff9ad2', '#9ad24c', '#4c8aff', '#ffffff'];
    Art.helm = helm;
    for (var i = 0; i < 12; i++) {
      var fr = [];
      for (var f = 0; f < 2; f++) { var c = mk(128, 128); (i < 6 ? drawMole : drawBot)(c.getContext('2d'), helm[i], f); fr.push(c); }
      Art.mole.push(fr);
      var o = mk(128, 128); drawOre(o.getContext('2d'), i); Art.ore.push(o);
    }
    Art.rock = mk(260, 210); drawRock(Art.rock.getContext('2d'));
  };
  Art.init();
})();
