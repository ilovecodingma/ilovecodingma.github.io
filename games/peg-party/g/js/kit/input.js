/* Kit.input: one pointer (mouse/touch/pen) + keyboard, in logical CSS px.
   Kit.input.on(name, fn): end() (after up/tap/swipe), down(x,y) move(x,y) up(x,y) tap(x,y) drag(x,y,dx,dy,sx,sy) swipe(dir,dx,dy) hold(x,y) key(code) dir(dir) keyup(code)
   dir/swipe dir is 'left'|'right'|'up'|'down'. Kit.input.keys[code] = held. Kit.input.p = {x,y,down,sx,sy} */
(function (g) {
  'use strict';
  var I = Kit.input = { p: { x: 0, y: 0, down: false, sx: 0, sy: 0, t: 0 }, keys: {}, locked: false, touch: false }, H = {}, hold = 0, held = false, moved = 0, id = null, cv;
  I.on = function (n, f) { (H[n] = H[n] || []).push(f); };
  function emit(n, a, b, c, d, e, f) { var l = H[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c, d, e, f); }
  I.emit = emit;
  function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  var DIR = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  I.attach = function (canvas) {
    cv = canvas; cv.style.touchAction = 'none';
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('pointerdown', function (e) {
      if (id !== null || I.locked) return; I.touch = e.pointerType === 'touch'; id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { }
      var q = pos(e), p = I.p; p.x = p.sx = q[0]; p.y = p.sy = q[1]; p.down = true; p.t = performance.now(); moved = 0; held = false;
      Kit.audio && Kit.audio.unlock(); emit('down', p.x, p.y);
      clearTimeout(hold); hold = setTimeout(function () { if (p.down && moved < 10) { held = true; emit('hold', p.x, p.y); } }, 450);
    });
    cv.addEventListener('pointermove', function (e) {
      var q = pos(e), p = I.p, dx = q[0] - p.x, dy = q[1] - p.y; p.x = q[0]; p.y = q[1];
      if (e.pointerId !== id) { emit('hover', p.x, p.y); return; }
      moved = Math.max(moved, Kit.dist(p.sx, p.sy, p.x, p.y)); emit('move', p.x, p.y); if (p.down) emit('drag', p.x, p.y, dx, dy, p.sx, p.sy);
    });
    function up(e) {
      if (e.pointerId !== id) return; id = null; clearTimeout(hold); var p = I.p, q = pos(e); p.x = q[0]; p.y = q[1]; p.down = false;
      var dt = performance.now() - p.t, dx = p.x - p.sx, dy = p.y - p.sy, d = Math.sqrt(dx * dx + dy * dy);
      emit('up', p.x, p.y);
      if (e.type === 'pointercancel') { emit('end'); return; }
      if (!held && d < 12 && dt < 600) emit('tap', p.x, p.y);
      else if (!held && d >= 28 && dt < 700) emit('swipe', Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), dx, dy);
      emit('end');
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    g.addEventListener('keydown', function (e) {
      Kit.audio && Kit.audio.unlock(); I.keys[e.code] = true;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      emit('key', e.code, e.repeat); if (DIR[e.code] && !e.repeat) emit('dir', DIR[e.code]);
    });
    g.addEventListener('keyup', function (e) { I.keys[e.code] = false; emit('keyup', e.code); });
    g.addEventListener('blur', function () { I.keys = {}; });
  };
})(window);
