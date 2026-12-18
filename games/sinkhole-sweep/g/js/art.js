/* All art is drawn in code. Objects are pre-rendered once into small sprites. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, OUT = '#3d2b56';

  function fs(c, f, lw) { c.fillStyle = f; c.fill(); c.lineWidth = lw || 0.06; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
  function circ(c, x, y, r, f, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); fs(c, f, lw); }
  function rr(c, x, y, w, h, r, f, lw) {
    var l = x - w / 2, t = y - h / 2, rg = l + w, b = t + h;
    c.beginPath(); c.moveTo(l + r, t); c.arcTo(rg, t, rg, b, r); c.arcTo(rg, b, l, b, r); c.arcTo(l, b, l, t, r); c.arcTo(l, t, rg, t, r); c.closePath(); fs(c, f, lw);
  }
  function line(c, x1, y1, x2, y2, col, lw) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
  function eyes(c, x, y, s) {
    for (var i = -1; i <= 1; i += 2) {
      c.beginPath(); c.arc(x + i * s * 1.25, y, s, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.035; c.strokeStyle = OUT; c.stroke();
      c.beginPath(); c.arc(x + i * s * 1.25 + s * 0.15, y + s * 0.1, s * 0.55, 0, TAU); c.fillStyle = '#2b1b3d'; c.fill();
    }
  }
  var lastSh = [1, 1];
  function shadow(c, rx, ry) { lastSh = [rx, ry]; }
  function poly(c, n, r, rot, f, lw) { c.beginPath(); for (var i = 0; i < n; i++) { var a = rot + i / n * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fs(c, f, lw); }
  function wedges(c, n, r, cols, lw) {
    for (var i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, i / n * TAU, (i + 1) / n * TAU); c.closePath(); c.fillStyle = cols[i % cols.length]; c.fill(); }
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = lw || 0.06; c.strokeStyle = OUT; c.stroke();
  }

  // district 0 park, 1 downtown, 2 market, 3 beach.  a..b = collision radius range.
  var T = [
    // ---- park
    { n: 'flower', d: 0, a: 7, b: 9, f: function (c) { shadow(c, 1, .9); for (var i = 0; i < 6; i++) circ(c, Math.cos(i / 6 * TAU) * .6, Math.sin(i / 6 * TAU) * .6, .4, '#ff8fc0'); circ(c, 0, 0, .45, '#ffd84a'); eyes(c, 0, .02, .12); } },
    { n: 'mushroom', d: 0, a: 10, b: 12, f: function (c) { shadow(c, 1, .9); circ(c, 0, 0, .95, '#ef5350'); circ(c, -.4, -.35, .2, '#fff', .03); circ(c, .45, -.2, .15, '#fff', .03); circ(c, .1, .5, .17, '#fff', .03); eyes(c, -.05, .12, .13); } },
    { n: 'bush', d: 0, a: 15, b: 19, v: ['#4caf50', '#3fae7a'], f: function (c, col) { shadow(c, 1, .95); circ(c, 0, 0, .95, col); circ(c, -.35, -.3, .45, '#7bd37e', .04); circ(c, .4, .3, .38, '#2f9a47', .04); circ(c, .35, -.45, .12, '#e53935', .03); circ(c, -.4, .4, .12, '#e53935', .03); } },
    { n: 'bench', d: 0, a: 17, b: 21, f: function (c) { shadow(c, 1.05, .55); rr(c, 0, 0, 2, .95, .14, '#b8743f'); for (var i = -1; i <= 1; i++) line(c, -.9, i * .27, .9, i * .27, '#7a4724', .06); rr(c, -.85, 0, .2, 1.0, .06, '#6b6b86', .04); rr(c, .85, 0, .2, 1.0, .06, '#6b6b86', .04); } },
    { n: 'picnic', d: 0, a: 24, b: 28, f: function (c) { shadow(c, 1.05, 1); rr(c, 0, 0, 1.8, 1.8, .1, '#fff'); for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) if ((i + j) & 1) { c.fillStyle = '#ff6b6b'; c.fillRect(-.9 + i * .3, -.9 + j * .3, .3, .3); } rr(c, 0, 0, 1.8, 1.8, .1, 'rgba(0,0,0,0)'); circ(c, .2, -.15, .42, '#e0a45e'); circ(c, .2, -.15, .28, '#f1c27d', .04); eyes(c, .2, -.12, .08); } },
    { n: 'tree', d: 0, a: 30, b: 38, v: ['#2e9e4f', '#4aa83a', '#d98a3d'], f: function (c, col) { shadow(c, 1, .98); circ(c, 0, 0, 1, col); circ(c, -.38, -.38, .55, 'rgba(255,255,255,.28)', .0); circ(c, .4, .22, .46, 'rgba(0,0,0,.14)', 0); circ(c, -.1, .45, .3, 'rgba(255,255,255,.15)', 0); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.lineWidth = .06; c.strokeStyle = OUT; c.stroke(); circ(c, .3, -.5, .1, '#ff5d5d', .03); circ(c, -.45, .2, .1, '#ff5d5d', .03); circ(c, .1, .1, .1, '#ff5d5d', .03); } },
    { n: 'gazebo', d: 0, a: 45, b: 54, f: function (c) { shadow(c, 1, 1); poly(c, 6, 1, 0, '#e8a0bf'); poly(c, 6, .72, 0, '#f5c6dc', .04); for (var i = 0; i < 6; i++) line(c, 0, 0, Math.cos(i / 6 * TAU) * .98, Math.sin(i / 6 * TAU) * .98, 'rgba(61,43,86,.45)', .035); circ(c, 0, 0, .14, '#ffd84a', .04); } },
    // ---- downtown
    { n: 'cone', d: 1, a: 7, b: 9, f: function (c) { shadow(c, 1, .9); circ(c, 0, 0, .92, '#ff8a3d'); circ(c, 0, 0, .58, '#fff', .04); circ(c, 0, 0, .28, '#ff8a3d', .04); } },
    { n: 'bin', d: 1, a: 11, b: 14, f: function (c) { shadow(c, 1, .95); circ(c, 0, 0, .95, '#7e8ea3'); circ(c, 0, 0, .75, '#a9b8cc', .04); rr(c, 0, -.45, .5, .14, .06, '#6b7a8f', .03); eyes(c, 0, .12, .13); } },
    { n: 'hydrant', d: 1, a: 10, b: 12, f: function (c) { shadow(c, 1, .9); circ(c, .8, 0, .3, '#c62828'); circ(c, -.8, 0, .3, '#c62828'); circ(c, 0, 0, .72, '#e53935'); circ(c, 0, 0, .45, '#ff7a6b', .04); eyes(c, 0, .03, .1); } },
    { n: 'mailbox', d: 1, a: 15, b: 18, v: ['#3d7be0', '#e8a23a'], f: function (c, col) { shadow(c, 1, .8); rr(c, 0, 0, 1.9, 1.1, .35, col); line(c, -.7, 0, .7, 0, 'rgba(0,0,0,.25)', .06); rr(c, .75, -.55, .22, .5, .05, '#e53935', .04); eyes(c, -.1, .3, .12); } },
    { n: 'car', d: 1, a: 24, b: 28, road: 1, v: ['#ff5d73', '#4da3ff', '#ffd23f', '#5ed6a3', '#b57bff'], f: function (c, col) { shadow(c, 1.02, .6); rr(c, 0, 0, 2, 1.08, .4, col); rr(c, .35, 0, .5, .8, .14, '#bfe8ff', .04); rr(c, -.62, 0, .3, .78, .12, '#bfe8ff', .04); rr(c, -.1, 0, .6, .78, .2, 'rgba(255,255,255,.3)', .03); circ(c, .93, -.32, .1, '#fff3a8', .03); circ(c, .93, .32, .1, '#fff3a8', .03); } },
    { n: 'bus', d: 1, a: 40, b: 48, road: 1, v: ['#ffc83d', '#ff7a59'], f: function (c, col) { shadow(c, 1.02, .5); rr(c, 0, 0, 2, .95, .22, col); for (var i = 0; i < 5; i++) rr(c, -.65 + i * .32, 0, .24, .6, .06, '#9ed8ff', .035); rr(c, .85, 0, .16, .7, .05, '#6bb7e8', .035); circ(c, .95, -.34, .08, '#fff3a8', .03); circ(c, .95, .34, .08, '#fff3a8', .03); } },
    { n: 'house', d: 1, a: 34, b: 42, v: ['#e57373', '#6fb1ff', '#ffb74d', '#81c784'], f: function (c, col) { shadow(c, 1, 1); rr(c, 0, 0, 1.75, 1.75, .18, col); c.save(); c.beginPath(); c.rect(-.88, -.88, 1.76, .88); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); c.restore(); line(c, -.88, 0, .88, 0, OUT, .07); rr(c, .5, -.5, .3, .3, .05, '#8d6e63', .04); circ(c, -.4, .4, .12, '#ffe58a', .03); } },
    { n: 'tower', d: 1, a: 52, b: 60, f: function (c) { shadow(c, 1.02, 1.02); rr(c, 0, 0, 1.85, 1.85, .16, '#8aa0b2'); rr(c, 0, 0, 1.45, 1.45, .12, '#b7c8d6', .05); circ(c, 0, 0, .55, '#fff', .05); line(c, -.2, -.25, -.2, .25, '#e53935', .1); line(c, .2, -.25, .2, .25, '#e53935', .1); line(c, -.2, 0, .2, 0, '#e53935', .1); rr(c, -.62, -.62, .28, .28, .05, '#6f8497', .04); rr(c, .62, .6, .28, .28, .05, '#6f8497', .04); } },
    // ---- market
    { n: 'apple', d: 2, a: 7, b: 9, f: function (c) { shadow(c, 1, .9); circ(c, 0, 0, .95, '#ef4444'); circ(c, -.3, -.35, .25, 'rgba(255,255,255,.4)', 0); c.beginPath(); c.ellipse(.35, -.8, .3, .16, -.5, 0, TAU); fs(c, '#4caf50', .04); eyes(c, 0, .1, .13); } },
    { n: 'melon', d: 2, a: 11, b: 13, f: function (c) { shadow(c, 1, .9); circ(c, 0, 0, .98, '#43a047'); for (var i = 0; i < 6; i++) line(c, Math.cos(i / 6 * TAU) * .2, Math.sin(i / 6 * TAU) * .2, Math.cos(i / 6 * TAU) * .92, Math.sin(i / 6 * TAU) * .92, '#1f7a35', .09); circ(c, 0, 0, .3, '#66bb6a', .03); eyes(c, 0, 0, .1); } },
    { n: 'crate', d: 2, a: 15, b: 19, f: function (c) { shadow(c, 1, 1); rr(c, 0, 0, 1.7, 1.7, .1, '#c68642'); rr(c, 0, 0, 1.2, 1.2, .06, '#dca25a', .04); line(c, -.6, -.6, .6, .6, '#8a5a2b', .07); line(c, .6, -.6, -.6, .6, '#8a5a2b', .07); } },
    { n: 'barrel', d: 2, a: 14, b: 17, f: function (c) { shadow(c, 1, .95); circ(c, 0, 0, .95, '#8d5b34'); circ(c, 0, 0, .72, '#b9814f', .05); circ(c, 0, 0, .35, '#8d5b34', .04); eyes(c, 0, -.02, .09); } },
    { n: 'parasol', d: 2, a: 24, b: 30, v: [['#ff6b81', '#fff'], ['#4da3ff', '#fff'], ['#ffd23f', '#fff']], f: function (c, col) { shadow(c, 1, 1); wedges(c, 8, 1, col); circ(c, 0, 0, .12, '#fff', .04); } },
    { n: 'stall', d: 2, a: 34, b: 40, v: [['#e53988', '#fff'], ['#2e9e8a', '#fff']], f: function (c, col) { shadow(c, 1.05, .8); rr(c, 0, 0, 2, 1.55, .12, '#fff'); for (var i = 0; i < 8; i++) { c.fillStyle = col[i & 1]; c.fillRect(-1 + i * .25, -.78, .25, 1.56); } rr(c, 0, 0, 2, 1.55, .12, 'rgba(0,0,0,0)'); for (var k = 0; k < 8; k++) circ(c, -.875 + k * .25, .78, .125, col[k & 1], .03); } },
    { n: 'hay', d: 2, a: 26, b: 32, f: function (c) { shadow(c, 1.05, .7); rr(c, 0, 0, 2, 1.25, .35, '#e8c25a'); for (var i = -2; i <= 2; i++) line(c, i * .3, -.5, i * .3, .5, '#b8902c', .05); eyes(c, 0, 0, .12); } },
    { n: 'bigtent', d: 2, a: 46, b: 56, f: function (c) { shadow(c, 1, 1); wedges(c, 12, 1, ['#ff5d8f', '#fff6e0']); circ(c, 0, 0, .18, '#ffd84a', .05); } },
    // ---- beach
    { n: 'shell', d: 3, a: 7, b: 9, f: function (c) { shadow(c, 1, .9); circ(c, 0, 0, .95, '#ffb6c9'); for (var i = -3; i <= 3; i++) line(c, 0, .5, Math.sin(i * .38) * .85, .5 - Math.cos(i * .38) * 1.1, 'rgba(61,43,86,.5)', .05); eyes(c, 0, .35, .1); } },
    { n: 'ball', d: 3, a: 10, b: 12, f: function (c) { shadow(c, 1, .9); wedges(c, 6, .98, ['#ff5d73', '#fff', '#4da3ff', '#fff', '#ffd23f', '#fff']); circ(c, 0, 0, .2, '#fff', .04); } },
    { n: 'crab', d: 3, a: 13, b: 16, f: function (c) { shadow(c, 1, .8); for (var i = -1; i <= 1; i += 2) { line(c, i * .5, .1, i * .95, .45, '#d94a2d', .1); line(c, i * .4, -.2, i * .95, 0, '#d94a2d', .1); circ(c, i * .8, -.6, .32, '#ff6b4a'); } circ(c, 0, .1, .7, '#ff6b4a'); eyes(c, 0, -.1, .14); } },
    { n: 'towel', d: 3, a: 20, b: 25, v: [['#4da3ff', '#fff'], ['#ff6b81', '#fff7c2']], f: function (c, col) { shadow(c, 1.05, .8); rr(c, 0, 0, 2, 1.3, .1, '#fff'); for (var i = 0; i < 8; i++) { c.fillStyle = col[i & 1]; c.fillRect(-1 + i * .25, -.65, .25, 1.3); } rr(c, 0, 0, 2, 1.3, .1, 'rgba(0,0,0,0)'); } },
    { n: 'sandcastle', d: 3, a: 27, b: 32, f: function (c) { shadow(c, 1, 1); rr(c, 0, 0, 1.6, 1.6, .15, '#e8c27a'); for (var i = -1; i <= 1; i += 2) for (var j = -1; j <= 1; j += 2) circ(c, i * .72, j * .72, .36, '#f0d08a'); circ(c, 0, 0, .55, '#f6dc9c'); line(c, 0, 0, 0, -.45, '#8d6e63', .06); c.beginPath(); c.moveTo(0, -.45); c.lineTo(.4, -.3); c.lineTo(0, -.15); fs(c, '#e53935', .04); eyes(c, 0, .2, .1); } },
    { n: 'umbrella', d: 3, a: 33, b: 40, v: [['#ff7a59', '#fff'], ['#2ec4b6', '#fff'], ['#b57bff', '#fff']], f: function (c, col) { shadow(c, 1, 1); wedges(c, 10, 1, col); circ(c, 0, 0, .12, '#ffd23f', .04); } },
    { n: 'boat', d: 3, a: 42, b: 50, road: 1, v: ['#ff5d73', '#4da3ff', '#ffd23f'], f: function (c, col) { shadow(c, 1.02, .6); c.beginPath(); c.moveTo(1, 0); c.quadraticCurveTo(.6, -.62, -.85, -.55); c.lineTo(-1, -.4); c.lineTo(-1, .4); c.lineTo(-.85, .55); c.quadraticCurveTo(.6, .62, 1, 0); fs(c, col); c.beginPath(); c.moveTo(.75, 0); c.quadraticCurveTo(.5, -.42, -.7, -.38); c.lineTo(-.7, .38); c.quadraticCurveTo(.5, .42, .75, 0); fs(c, '#e8b878', .04); rr(c, -.1, 0, .5, .46, .1, '#fff', .04); rr(c, -.1, 0, .3, .26, .06, '#9ed8ff', .03); } },
    { n: 'lighthouse', d: 3, a: 52, b: 60, f: function (c) { shadow(c, 1, 1); circ(c, 0, 0, 1, '#fff'); circ(c, 0, 0, .78, '#e53935', .05); circ(c, 0, 0, .56, '#fff', .05); circ(c, 0, 0, .34, '#e53935', .05); circ(c, 0, 0, .15, '#ffe66b', .04); } }
  ];

  // Ground palettes per district
  var DIST = [
    { name: 'Sunny Park', road: '#efe1c0', roadLine: '#d9c79c', blocks: ['#8fd06b', '#9ad974', '#83c75f'], out: '#5fb7e8', deco: 'grass' },
    { name: 'Downtown', road: '#7a7f9a', roadLine: '#f4f1d8', blocks: ['#cfd8ea', '#c3cfe6', '#d9e2f1'], out: '#4a4f73', deco: 'tiles' },
    { name: 'Fruit Market', road: '#d9a86c', roadLine: '#c18c52', blocks: ['#f6dca4', '#f1d093', '#fae6b8'], out: '#b97a46', deco: 'cobble' },
    { name: 'Sunny Beach', road: '#c99a63', roadLine: '#a97b45', blocks: ['#f8e6a8', '#f3dc96', '#fbefc0'], out: '#46c3e6', deco: 'sand' }
  ];

  var SKINS = [
    { name: 'Classic', cost: 0, rim: '#8b6fd1', rim2: '#5c46a3', in1: '#0b0614', in2: '#2a1a4d', sw: null },
    { name: 'Bubblegum', cost: 120, rim: '#ff8cc0', rim2: '#d9548f', in1: '#2b0a1d', in2: '#7a1d52', sw: ['#ff8cc0', '#ffd1e6'] },
    { name: 'Galaxy', cost: 260, rim: '#6f63ff', rim2: '#3d33b8', in1: '#050418', in2: '#17104f', sw: ['#7f6fff', '#c4b8ff'], stars: 1 },
    { name: 'Lava', cost: 420, rim: '#ff8a3d', rim2: '#c4491b', in1: '#1a0400', in2: '#561600', sw: ['#ff9a2f', '#ffd25e'] },
    { name: 'Ocean', cost: 650, rim: '#37d0e8', rim2: '#1f8fb0', in1: '#021a2b', in2: '#07496a', sw: ['#46d9f0', '#b6f3ff'] },
    { name: 'Rainbow', cost: 950, rim: null, rim2: '#8b6fd1', in1: '#0b0614', in2: '#2a1a4d', sw: ['#ff5d73', '#ffd23f', '#5ed6a3', '#4da3ff', '#b57bff'] }
  ];
  var BOTSKIN = [
    { rim: '#58b6ff', rim2: '#2a7ad1', in1: '#04101f', in2: '#0e3366' },
    { rim: '#62d98a', rim2: '#2c9b57', in1: '#031a0c', in2: '#0e4f26' },
    { rim: '#ffb34d', rim2: '#d17a1a', in1: '#1f1000', in2: '#5f3300' },
    { rim: '#ff6f91', rim2: '#c43a60', in1: '#1f0510', in2: '#5c1230' }
  ];
  var BOTNAMES = ['Pip', 'Moji', 'Bo', 'Zuzu'];

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function buildSprites() {
    for (var i = 0; i < T.length; i++) {
      var t = T[i], vs = t.v || [null];
      var px = Math.max(64, Math.min(300, Math.ceil(2.6 * t.b * 2.2)));
      t.sp = [];
      for (var k = 0; k < vs.length; k++) {
        var cv = mk(px, px), c = cv.getContext('2d');
        c.translate(px / 2, px / 2); c.scale(px / 2.6, px / 2.6);
        t.f(c, vs[k]);
        t.sh = lastSh;
        t.sp.push(cv);
      }
    }
  }

  function drawSkin(c, s) {
    c.save();
    // soft outer shadow
    c.globalAlpha = .25; c.fillStyle = '#000'; c.beginPath(); c.arc(.05, .09, 1.16, 0, TAU); c.fill(); c.globalAlpha = 1;
    // rim
    if (s.rim) { circ(c, 0, 0, 1.12, s.rim, .05); }
    else {
      var cols = ['#ff5d73', '#ff9a3d', '#ffd23f', '#5ed6a3', '#4da3ff', '#b57bff'];
      for (var i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1.12, i / 12 * TAU, (i + 1) / 12 * TAU); c.closePath(); c.fillStyle = cols[i % 6]; c.fill(); }
      c.beginPath(); c.arc(0, 0, 1.12, 0, TAU); c.lineWidth = .05; c.strokeStyle = OUT; c.stroke();
    }
    c.beginPath(); c.arc(0, 0, .98, 0, TAU); c.fillStyle = s.rim2; c.fill();
    // top-left highlight on rim
    c.beginPath(); c.arc(0, 0, 1.06, Math.PI * 1.05, Math.PI * 1.55); c.lineWidth = .07; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round'; c.stroke();
    // inner depth
    var g = c.createRadialGradient(-.12, -.12, .05, 0, 0, .9);
    g.addColorStop(0, s.in1); g.addColorStop(.55, s.in1); g.addColorStop(1, s.in2);
    c.beginPath(); c.arc(0, 0, .88, 0, TAU); c.fillStyle = g; c.fill();
    if (s.sw) {
      c.lineCap = 'round';
      for (var k = 0; k < 5; k++) {
        c.beginPath(); c.strokeStyle = s.sw[k % s.sw.length]; c.globalAlpha = .75 - k * .09; c.lineWidth = .06;
        c.arc(0, 0, .74 - k * .1, k * 1.3, k * 1.3 + 1.7); c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (s.stars) { c.fillStyle = '#fff'; for (var q = 0; q < 14; q++) { var a = q * 2.4, r = .25 + (q * 37 % 60) / 100; c.globalAlpha = .6 + (q % 3) * .15; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, .02 + (q % 3) * .01, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    c.restore();
  }
  function skinCanvas(s) {
    var px = 300, cv = mk(px, px), c = cv.getContext('2d');
    c.translate(px / 2, px / 2); c.scale(px / 2.6, px / 2.6); drawSkin(c, s); return cv;
  }

  // ground: one cached canvas per level
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function drawGround(g, W, d, blocks, roads, seed) {
    var P = DIST[d], r = rng(seed * 31 + 7), c = g.getContext('2d'), S = g.width / W;
    c.setTransform(S, 0, 0, S, 0, 0);
    c.fillStyle = P.out; c.fillRect(0, 0, W, W);
    // outer ring (curb / sand)
    c.fillStyle = P.road; c.fillRect(22, 22, W - 44, W - 44);
    c.lineWidth = 6; c.strokeStyle = 'rgba(61,43,86,.35)'; c.strokeRect(22, 22, W - 44, W - 44);
    // road marks
    var i, j, b;
    c.strokeStyle = P.roadLine; c.lineWidth = 4; c.setLineDash([22, 18]);
    for (i = 0; i < roads.length; i++) {
      b = roads[i]; c.beginPath();
      if (b.hz) { c.moveTo(22, b.y + b.h / 2); c.lineTo(W - 22, b.y + b.h / 2); } else { c.moveTo(b.x + b.w / 2, 22); c.lineTo(b.x + b.w / 2, W - 22); }
      c.stroke();
    }
    c.setLineDash([]);
    for (i = 0; i < blocks.length; i++) {
      b = blocks[i];
      c.fillStyle = 'rgba(61,43,86,.25)'; rrFill(c, b.x + 5, b.y + 7, b.w, b.h, 26);
      c.fillStyle = '#f5efe0'; rrFill(c, b.x - 7, b.y - 7, b.w + 14, b.h + 14, 30);
      c.fillStyle = P.blocks[b.c]; rrFill(c, b.x, b.y, b.w, b.h, 24);
      // deco
      c.save(); c.beginPath(); rrPath(c, b.x, b.y, b.w, b.h, 24); c.clip();
      var n = Math.round(b.w * b.h / 900);
      for (j = 0; j < n; j++) {
        var x = b.x + r() * b.w, y = b.y + r() * b.h;
        if (P.deco === 'grass') { c.strokeStyle = 'rgba(40,120,50,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y - 7); c.moveTo(x, y); c.lineTo(x + 3, y - 7); c.stroke(); }
        else if (P.deco === 'tiles') { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, 14, 14); }
        else if (P.deco === 'cobble') { c.fillStyle = 'rgba(160,110,50,.2)'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
        else { c.fillStyle = 'rgba(190,150,70,.28)'; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); }
      }
      c.restore();
    }
  }
  function rrPath(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function rrFill(c, x, y, w, h, r) { c.beginPath(); rrPath(c, x, y, w, h, r); c.fill(); }

  window.Art = {
    T: T, DIST: DIST, SKINS: SKINS, BOTSKIN: BOTSKIN, BOTNAMES: BOTNAMES, rng: rng,
    skinSprites: null, botSprites: null, mk: mk,
    build: function () {
      buildSprites();
      this.skinSprites = SKINS.map(skinCanvas);
      this.botSprites = BOTSKIN.map(skinCanvas);
    },
    drawGround: drawGround
  };
})();
