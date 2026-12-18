/* art.js - all sprites are drawn in code (no image files). 12 cute items + themes. */
(function () {
  'use strict';
  var A = window.Art = {};
  var SP = 192, OUT = 'rgba(70,35,80,.75)';

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function el(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); }
  function fs(c, col) { c.fillStyle = col; c.fill(); c.stroke(); }
  function fl(c, col) { c.fillStyle = col; c.fill(); }
  function shine(c, x, y, rx, ry, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || -0.5); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.2832);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); c.restore();
  }
  function face(c, x, y, sc) {
    c.save(); c.lineCap = 'round';
    c.fillStyle = '#3a2347';
    el(c, x - 9 * sc, y, 3.3 * sc, 4.3 * sc); c.fill(); el(c, x + 9 * sc, y, 3.3 * sc, 4.3 * sc); c.fill();
    c.fillStyle = '#fff';
    el(c, x - 10 * sc, y - 1.6 * sc, 1.2 * sc, 1.2 * sc); c.fill(); el(c, x + 8 * sc, y - 1.6 * sc, 1.2 * sc, 1.2 * sc); c.fill();
    c.fillStyle = 'rgba(255,90,130,.5)';
    el(c, x - 16 * sc, y + 6 * sc, 4.6 * sc, 3 * sc); c.fill(); el(c, x + 16 * sc, y + 6 * sc, 4.6 * sc, 3 * sc); c.fill();
    c.strokeStyle = '#3a2347'; c.lineWidth = 2.2 * sc; c.beginPath(); c.arc(x, y + 3.4 * sc, 3.8 * sc, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.restore();
  }

  var DRAW = [
    /* 0 jar */ function (c) {
      rr(c, 22, 28, 56, 62, 16); fs(c, '#b47cf2');
      c.save(); rr(c, 22, 28, 56, 62, 16); c.clip(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(20, 54, 62, 26); c.restore();
      rr(c, 26, 10, 48, 20, 7); fs(c, '#ffd35a');
      shine(c, 32, 42, 4, 10, 0.1); face(c, 50, 64, 0.9);
    },
    /* 1 mug */ function (c) {
      c.save(); c.beginPath(); c.arc(70, 58, 14, -1.45, 1.45); c.lineWidth = 9; c.strokeStyle = OUT; c.stroke();
      c.lineWidth = 5; c.strokeStyle = '#28b0a8'; c.stroke(); c.restore();
      rr(c, 18, 30, 54, 58, 15); fs(c, '#38c9c0');
      el(c, 45, 32, 25, 6.5); fs(c, '#7a4a35');
      c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(36, 22); c.quadraticCurveTo(30, 15, 36, 8); c.moveTo(52, 22); c.quadraticCurveTo(46, 15, 52, 8); c.stroke(); c.restore();
      shine(c, 27, 52, 4, 11, 0.1); face(c, 45, 64, 0.9);
    },
    /* 2 plant */ function (c) {
      for (var i = -1; i <= 1; i++) {
        c.save(); c.translate(50, 56); c.rotate(i * 0.7); el(c, 0, -19, 10, 21); fs(c, i ? '#3fb85f' : '#58d27a'); c.restore();
      }
      c.beginPath(); c.moveTo(26, 58); c.lineTo(74, 58); c.lineTo(67, 90); c.quadraticCurveTo(66, 92, 62, 92); c.lineTo(38, 92); c.quadraticCurveTo(34, 92, 33, 90); c.closePath(); fs(c, '#e9895b');
      rr(c, 21, 51, 58, 14, 6); fs(c, '#f4a577');
      face(c, 50, 78, 0.7);
    },
    /* 3 cupcake */ function (c) {
      c.beginPath(); c.moveTo(24, 54); c.lineTo(76, 54); c.lineTo(68, 88); c.quadraticCurveTo(67, 91, 63, 91); c.lineTo(37, 91); c.quadraticCurveTo(33, 91, 32, 88); c.closePath(); fs(c, '#f48aad');
      c.save(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(38, 56); c.lineTo(41, 90); c.moveTo(50, 56); c.lineTo(50, 90); c.moveTo(62, 56); c.lineTo(59, 90); c.stroke(); c.restore();
      c.beginPath(); c.arc(33, 48, 14, 0, 6.3); fs(c, '#fff3f6'); c.beginPath(); c.arc(67, 48, 14, 0, 6.3); fs(c, '#fff3f6');
      c.beginPath(); c.arc(50, 38, 18, 0, 6.3); fs(c, '#fff3f6'); c.beginPath(); c.arc(50, 22, 11, 0, 6.3); fs(c, '#fff3f6');
      c.beginPath(); c.arc(50, 10, 7, 0, 6.3); fs(c, '#ff4b5c');
      face(c, 50, 42, 0.85);
    },
    /* 4 bear */ function (c) {
      c.beginPath(); c.arc(23, 27, 14, 0, 6.3); fs(c, '#b8814f'); c.beginPath(); c.arc(77, 27, 14, 0, 6.3); fs(c, '#b8814f');
      c.beginPath(); c.arc(23, 27, 7, 0, 6.3); fl(c, '#f3c9a0'); c.beginPath(); c.arc(77, 27, 7, 0, 6.3); fl(c, '#f3c9a0');
      c.beginPath(); c.arc(50, 56, 36, 0, 6.3); fs(c, '#b8814f');
      el(c, 50, 68, 16, 12); fs(c, '#f3d9b8');
      el(c, 50, 63, 5, 3.6); fl(c, '#3a2347');
      c.save(); c.strokeStyle = '#3a2347'; c.lineWidth = 2.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 66); c.lineTo(50, 70); c.moveTo(44, 72); c.quadraticCurveTo(50, 76, 56, 72); c.stroke(); c.restore();
      fl(c, '#3a2347'); el(c, 36, 50, 3.6, 4.6); c.fill(); el(c, 64, 50, 3.6, 4.6); c.fill();
      c.fillStyle = '#fff'; el(c, 35, 48.6, 1.3, 1.3); c.fill(); el(c, 63, 48.6, 1.3, 1.3); c.fill();
      c.fillStyle = 'rgba(255,90,130,.45)'; el(c, 27, 62, 5, 3.2); c.fill(); el(c, 73, 62, 5, 3.2); c.fill();
      shine(c, 33, 36, 5, 9, 0.7);
    },
    /* 5 star cookie */ function (c) {
      c.beginPath();
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 24 : 42; c.lineTo(50 + Math.cos(a) * r, 54 + Math.sin(a) * r); }
      c.closePath(); c.lineJoin = 'round'; c.lineWidth = 15; c.strokeStyle = OUT; c.stroke();
      c.lineWidth = 9; c.strokeStyle = '#f2a73c'; c.fillStyle = '#f2a73c'; c.fill(); c.stroke();
      c.fillStyle = '#b86a1c'; c.beginPath(); c.arc(30, 44, 3, 0, 6.3); c.fill(); c.beginPath(); c.arc(72, 42, 2.8, 0, 6.3); c.fill();
      c.beginPath(); c.arc(62, 78, 3, 0, 6.3); c.fill(); c.beginPath(); c.arc(36, 76, 2.6, 0, 6.3); c.fill();
      face(c, 50, 56, 0.85);
    },
    /* 6 book */ function (c) {
      rr(c, 18, 10, 64, 80, 7); fs(c, '#4274e8');
      rr(c, 18, 10, 14, 80, 7); fs(c, '#2f56bd');
      rr(c, 30, 80, 52, 10, 4); fs(c, '#fff');
      c.beginPath(); c.moveTo(62, 10); c.lineTo(74, 10); c.lineTo(74, 36); c.lineTo(68, 30); c.lineTo(62, 36); c.closePath(); fs(c, '#ff5a6e');
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(37, 24, 18, 3.4); c.fillRect(37, 31, 12, 3.4);
      face(c, 54, 58, 0.85);
    },
    /* 7 bottle */ function (c) {
      rr(c, 38, 6, 24, 20, 6); fs(c, '#ffd35a');
      rr(c, 41, 24, 18, 16, 3); fs(c, '#eef6f0');
      rr(c, 22, 38, 56, 53, 18); fs(c, '#aee05a');
      c.save(); rr(c, 22, 38, 56, 53, 18); c.clip(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(20, 54, 62, 22); c.restore();
      shine(c, 31, 52, 3.6, 8, 0.1); face(c, 50, 66, 0.85);
    },
    /* 8 apple */ function (c) {
      c.beginPath(); c.moveTo(48, 16); c.lineTo(48, 28); c.lineWidth = 6; c.strokeStyle = OUT; c.lineCap = 'round'; c.stroke();
      c.lineWidth = 3.6; c.strokeStyle = OUT;
      el(c, 50, 60, 37, 32); fs(c, '#ee4a40');
      c.save(); c.translate(62, 24); c.rotate(-0.5); el(c, 0, 0, 14, 6.5); fs(c, '#4ccc6a'); c.restore();
      c.beginPath(); c.moveTo(48, 15); c.lineTo(48, 29); c.lineWidth = 4; c.strokeStyle = '#7a4a2a'; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = OUT;
      shine(c, 28, 48, 5, 11, 0.5); face(c, 50, 64, 0.95);
    },
    /* 9 duck */ function (c) {
      c.beginPath(); c.moveTo(14, 52); c.lineTo(24, 62); c.lineTo(14, 74); c.closePath(); fs(c, '#ffd84a');
      el(c, 46, 68, 34, 22); fs(c, '#ffd84a');
      el(c, 40, 70, 16, 10); fs(c, '#f2b92c');
      c.beginPath(); c.arc(62, 36, 21, 0, 6.3); fs(c, '#ffd84a');
      el(c, 83, 42, 10, 5.5); fs(c, '#ff9440');
      c.fillStyle = '#3a2347'; el(c, 67, 32, 3.4, 4.4); c.fill(); c.fillStyle = '#fff'; el(c, 66, 30.6, 1.2, 1.2); c.fill();
      c.fillStyle = 'rgba(255,90,130,.5)'; el(c, 69, 44, 4.6, 3); c.fill();
      shine(c, 54, 26, 4, 7, 0.6);
    },
    /* 10 mushroom */ function (c) {
      rr(c, 33, 50, 34, 41, 13); fs(c, '#fff1d6');
      c.beginPath(); c.ellipse(50, 56, 43, 40, 0, Math.PI, 0); c.closePath(); fs(c, '#d4569e');
      c.fillStyle = '#fff'; c.beginPath(); c.arc(30, 42, 7, 0, 6.3); c.fill(); c.beginPath(); c.arc(54, 28, 8, 0, 6.3); c.fill();
      c.beginPath(); c.arc(72, 44, 6, 0, 6.3); c.fill(); c.beginPath(); c.arc(46, 48, 4, 0, 6.3); c.fill();
      face(c, 50, 71, 0.72);
    },
    /* 11 gift */ function (c) {
      rr(c, 17, 40, 66, 50, 7); fs(c, '#ff7a59');
      rr(c, 12, 28, 76, 19, 6); fs(c, '#ee5f3e');
      rr(c, 57, 28, 13, 62, 2); fs(c, '#fff');
      c.save(); c.translate(54, 22); c.rotate(-0.5); el(c, -8, 0, 11, 6.5); fs(c, '#fff'); c.restore();
      c.save(); c.translate(70, 22); c.rotate(0.5); el(c, 8, 0, 11, 6.5); fs(c, '#fff'); c.restore();
      c.beginPath(); c.arc(63.5, 24, 5, 0, 6.3); fs(c, '#ffd35a');
      face(c, 38, 68, 0.72);
    }
  ];
  A.N = DRAW.length;
  A.spr = []; A.dim = [];
  A.drawSprite = function (c, t) {
    c.save(); c.scale(SP / 100, SP / 100); c.lineWidth = 3.6; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round';
    DRAW[t](c); c.restore();
  };
  A.build = function () {
    for (var t = 0; t < DRAW.length; t++) {
      var cv = document.createElement('canvas'); cv.width = cv.height = SP;
      A.drawSprite(cv.getContext('2d'), t); A.spr.push(cv);
      var d = document.createElement('canvas'); d.width = d.height = SP;
      var dc = d.getContext('2d'); dc.drawImage(cv, 0, 0);
      dc.globalCompositeOperation = 'source-atop'; dc.fillStyle = 'rgba(55,35,100,.62)'; dc.fillRect(0, 0, SP, SP);
      A.dim.push(d);
    }
  };

  /* themes: bg gradient, shelf frame / inner / ledge, text colors */
  A.themes = [
    { name: 'Cozy Peach', price: 0, bg: ['#ffe9d2', '#ffbf9b'], deco: 'rgba(255,255,255,.35)', frame: '#d99a63', inner: '#fff1e2', ledge: '#e8b07e', ledgeTop: '#f7cf9f', tx: '#7a3f2c', pill: 'rgba(255,255,255,.7)', btn: '#ff8a65', btn2: '#d9603f', stars: false },
    { name: 'Mint Fresh', price: 60, bg: ['#dcfff3', '#8be0cb'], deco: 'rgba(255,255,255,.4)', frame: '#4fb59f', inner: '#effffa', ledge: '#6fcdb8', ledgeTop: '#a4eadb', tx: '#1f6256', pill: 'rgba(255,255,255,.7)', btn: '#2fbfa3', btn2: '#1f9680', stars: false },
    { name: 'Dusk Dream', price: 120, bg: ['#4a3a94', '#241a5c'], deco: 'rgba(255,255,255,.14)', frame: '#7a63d8', inner: '#b9aaf5', ledge: '#8d78e6', ledgeTop: '#b3a2ff', tx: '#ffffff', pill: 'rgba(30,20,80,.55)', btn: '#ff7ab8', btn2: '#d24f93', stars: true },
    { name: 'Candy Pop', price: 200, bg: ['#ffd7ee', '#ff9fd0'], deco: 'rgba(255,255,255,.4)', frame: '#e8689f', inner: '#fff0f8', ledge: '#f08ab8', ledgeTop: '#ffb6d6', tx: '#8a2a5c', pill: 'rgba(255,255,255,.7)', btn: '#9a7cf2', btn2: '#7556d0', stars: false }
  ];
})();
