/* Kit.theme: palettes + animated background. Games read colors from Kit.theme.c (never hard-code a UI color). */
(function () {
  'use strict';
  var P = {
    /* DEFAULT art direction: bold Western cartoon - saturated colors, chunky dark outlines (c.ink), punchy short English labels. */
    toon: { name: 'Toon', bg1: '#8fe3ff', bg2: '#2f7bff', panel: '#fff7e0', panel2: '#ffe7a8', ink: '#24153a', text: '#24153a', sub: '#6b4f8a', accent: '#ff5a2e', accent2: '#ffc21a', good: '#2fcf3e', bad: '#ff2f4a', gold: '#ffc21a', tiles: ['#ff3b4e', '#ff8a1a', '#ffd21a', '#2fcf3e', '#1ea7ff', '#a24bff', '#ff4fb0', '#18d6c0'] },
    sunset: { name: 'Sunset', bg1: '#ffd9a8', bg2: '#ff8f7a', panel: '#fff4e6', panel2: '#ffe0c2', text: '#4a2a3a', sub: '#a0687a', accent: '#ff6b6b', accent2: '#ffb347', good: '#3fbf7f', bad: '#e0405a', gold: '#ffc83d', tiles: ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#63e6be'] },
    ocean: { name: 'Ocean', bg1: '#bdeaff', bg2: '#4a8fe7', panel: '#f0faff', panel2: '#d2eefc', text: '#12365a', sub: '#4f7ba6', accent: '#1e90ff', accent2: '#2ed1c4', good: '#2fbf71', bad: '#ee5a6f', gold: '#ffc83d', tiles: ['#1e90ff', '#2ed1c4', '#7ed957', '#ffd43b', '#ff8a5c', '#ff6b9d', '#9b7bff', '#5ce1e6'] },
    mint: { name: 'Mint', bg1: '#e6fff2', bg2: '#7fd6b0', panel: '#f6fffb', panel2: '#d4f5e4', text: '#1d4a3a', sub: '#5b8f7d', accent: '#20b486', accent2: '#ffb84d', good: '#2fbf71', bad: '#ec5d6e', gold: '#ffc83d', tiles: ['#20b486', '#ffb84d', '#ff7b7b', '#5aa9ff', '#b58bff', '#ffe066', '#ff8fc7', '#4fd1d9'] },
    night: { name: 'Night', bg1: '#2b2f6b', bg2: '#0f1236', panel: '#262b63', panel2: '#1b1f4d', text: '#f2f0ff', sub: '#9aa0e0', accent: '#8b7bff', accent2: '#ff6fb5', good: '#47e0a0', bad: '#ff5d7a', gold: '#ffd95a', tiles: ['#8b7bff', '#ff6fb5', '#47e0a0', '#ffd95a', '#4cc9ff', '#ff9a5c', '#c3f56b', '#ff6f6f'] },
    candy: { name: 'Candy', bg1: '#ffe3f1', bg2: '#ff9ccb', panel: '#fff5fa', panel2: '#ffd6ea', text: '#5a1f45', sub: '#a8648c', accent: '#ff4fa3', accent2: '#7c6bff', good: '#2fc68a', bad: '#e63e6d', gold: '#ffc83d', tiles: ['#ff4fa3', '#7c6bff', '#38c9e8', '#ffcb3d', '#4fd68a', '#ff8a4f', '#c06bff', '#ff6b6b'] },
    forest: { name: 'Forest', bg1: '#d8f2c4', bg2: '#4f9d6b', panel: '#f4fbea', panel2: '#d9eec6', text: '#23402c', sub: '#648a6c', accent: '#e8853d', accent2: '#3b9c5f', good: '#2fbf71', bad: '#d94b4b', gold: '#ffc83d', tiles: ['#e8853d', '#3b9c5f', '#f2c744', '#c25b9b', '#4b8fd9', '#8e6bd8', '#d94b4b', '#43c2b0'] }
  };
  var T = Kit.theme = { palettes: P, current: 'toon', c: P.toon, font: '"Trebuchet MS","Segoe UI","Helvetica Neue",Arial,sans-serif' };
  function ink(p) { if (!p.ink) p.ink = Kit.color.shade(p.text, -.35); return p; }
  for (var pk in P) ink(P[pk]);
  T.add = function (id, pal) { P[id] = ink(pal); };   /* a game may add its own original palette */
  T.set = function (id) { if (!P[id]) id = 'toon'; T.current = id; T.c = ink(P[id]); Kit.emit('theme', id); };
  T.set('toon'); T.line = 3;   /* outline thickness used by Kit.ui */
  /* animated gradient background with soft drifting bubbles; call first in every render */
  T.bg = function (ctx, w, h, t) {
    var c = T.c, g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c.bg1); g.addColorStop(1, c.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    var s = Math.max(w, h);
    for (var i = 0; i < 7; i++) {
      var ph = i * 1.7, x = (Math.sin(t * .13 + ph) * .5 + .5) * w, y = (((t * (.012 + i * .004) + i * .31) % 1.2) - .1) * h;
      ctx.fillStyle = Kit.color.alpha('#ffffff', .07 + (i % 3) * .02); ctx.beginPath(); ctx.arc(x, h - y, s * (.05 + (i % 4) * .03), 0, 6.283); ctx.fill();
    }
  };
})();
