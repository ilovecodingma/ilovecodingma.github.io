/* game.js - Snack Heist Defense run logic + play-screen drawing. Screens other than play live in ui.js. See IDENTITY.md */
(function () {
  'use strict';
  var A = window.ART, SH = window.SH, TY = SH.TY, EN = SH.EN, LVCOL = SH.LVCOL;
  var S, R = null, T = 0, L = {}, PATH = null, drag = null, sel = -1, hover = null;
  var O = '#3b1f4a', CR = '#fff3d6', TO = '#ff5a4e', SU = '#ffc83d', MI = '#4fd1a5';
  var COLS = 5, ROWS = 3, NC = 15, MAXL = 12, PL = 1300;
  SH.scr = 'title';
  SH.hover = null; SH.tipReq = null; SH.achQ = [];

  /* ---------- cards (between waves) ---------- */
  var CARDS = {
    dmg: { t: 'Spicy Sauce', d: '+18% damage', ic: 'up', f: function () { R.dmgM *= 1.18; } },
    spd: { t: 'Sugar Rush', d: '+12% fire rate', ic: 'bolt', f: function () { R.spdM *= 1.12; } },
    crit: { t: 'Lucky Paws', d: '+10% crit chance', ic: 'star', f: function () { R.crit += 0.1; } },
    loot: { t: 'Greedy Paws', d: '+25% coins', ic: 'coin', f: function () { R.coinM *= 1.25; } },
    gift: { t: 'Snack Gift', d: '2 free snacks', ic: 'crate', f: function () { summon(true); summon(true); } },
    disc: { t: 'Bulk Order', d: 'Summons 15% cheaper', ic: 'cart', f: function () { R.disc = Math.max(0.4, R.disc * 0.85); } },
    lvl: { t: 'Surprise Upgrade', d: 'A random snack +1 level', ic: 'star', f: function () { lvlRandom(); } },
    heal: { t: 'Pantry Patch', d: '+1 heart', ic: 'heart', f: function () { R.hearts = Math.min(R.maxH, R.hearts + 1); } },
    cash: { t: 'Piggy Bank', d: 'Coins worth 4 summons', ic: 'coin', f: function () { var v = summonCost() * 4; R.coins += v; var cp = L.coinPos || { x: 20, y: 20 }; G.float('+' + v, cp.x + 30, cp.y + 22, SU, 18); } },
    cdr: { t: 'Quick Recharge', d: 'All abilities ready now', ic: 'flask', f: function () { R.ab.forEach(function (a) { a.cd = 0; }); } }
  };
  var ABIL = [
    { k: 'bomb', n: 'Snack Bomb', ic: 'bomb', col: '#ff7a3a', base: 22, d: 'Tap the field to drop a big bomb that hits everything nearby (even armor).', key: '1' },
    { k: 'freeze', n: 'Brain Freeze', ic: 'snow', col: '#4aa8e8', base: 32, d: 'Slows every raider to a crawl for a few seconds.', key: '2' },
    { k: 'rush', n: 'Sugar Rush', ic: 'flame', col: '#ffb02e', base: 38, d: 'All snacks fire twice as fast for a few seconds.', key: '3' }
  ];

  /* ---------- helpers ---------- */
  function state() { S = G.save; }
  function rr(a, b) { return a + Math.random() * (b - a); }
  function ease(t) { return 1 - Math.pow(1 - G.clamp(t, 0, 1), 3); }
  function spring(t) { return t >= 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(15 * t); }
  function LM(l) { return Math.pow(2.25, l - 1); }
  function txt(s, x, y, size, col, al, o) { o = o || {}; G.text(s, x, y, { size: size, color: col || '#fff', align: al || 'left', stroke: o.stroke || O, sw: o.sw || Math.max(3, size / 4), maxW: o.maxW }); }
  function icon(k, x, y, s) {
    var im = A.icon[k]; if (!im && k && k.indexOf('tower') === 0) im = A.snack[TY[+k.slice(5)].art]; if (!im && k && k.indexOf('enemy') === 0) im = A.enemy[+k.slice(5)];
    if (im) G.ctx.drawImage(im, x - s / 2, y - s / 2, s, s);
  }
  function plate(x, y, w, h, r, fill, stroke) { G.fillRR(x, y + 4, w, h, r, 'rgba(30,8,50,0.35)'); G.fillRR(x, y, w, h, r, fill, stroke || O, 3); }
  function wrapFn(fn) { return function () { if (drag) return; fn(); }; }
  function hit(x, y, w, h, fn) { G.hit(x, y, w, h, wrapFn(fn)); }
  function wrapText(s, w, size) { var words = s.split(' '), ln = '', out = []; words.forEach(function (wd) { if (ln && G.measure(ln + ' ' + wd, size) > w) { out.push(ln); ln = wd; } else ln = ln ? ln + ' ' + wd : wd; }); if (ln) out.push(ln); return out; }
  function hov(x, y, w, h) { var p = SH.hover; return p && p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }
  function tipFor(x, y, w, h, title, lines) { if (hov(x, y, w, h) && !G.ptr.down) SH.tipReq = { x: p0(SH.hover.x), y: SH.hover.y, title: title, lines: lines }; }
  function p0(v) { return v; }
  function setting(k) { return !S || !S.set || S.set[k] !== 0; }
  function summonCost() { return Math.floor((10 + R.nSum * 1.6) * R.disc); }
  SH.u = { txt: txt, icon: icon, plate: plate, ease: ease, spring: spring, wrapText: wrapText, hov: hov, tipFor: tipFor, hit: hit };

  /* ---------- sfx ---------- */
  var lastHitSfx = 0;
  function noise(dur, vol, f0, f1, when) {
    var a = G.audio; if (!a.ctx) return; var t = a.ctx.currentTime + (when || 0), n = Math.floor(a.ctx.sampleRate * dur), buf = a.ctx.createBuffer(1, n, a.ctx.sampleRate), d = buf.getChannelData(0), i;
    for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.ctx.createBufferSource(); src.buffer = buf; var fl = a.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    var g = a.ctx.createGain(); g.gain.value = vol; src.connect(fl); fl.connect(g); g.connect(a.master); src.start(t);
  }
  function sfx(n, a) {
    if (!G.audio.ctx || (G.save && G.save.mute)) return;
    var N = G.N, tn = G.tone;
    switch (n) {
      case 'shoot0': tn(180, 0.1, 'triangle', 0.06, 0, 0.5); break;
      case 'shoot1': tn(880 + Math.random() * 120, 0.04, 'square', 0.025); break;
      case 'shoot2': tn(520, 0.1, 'sine', 0.06, 0, 1.6); break;
      case 'shoot3': tn(1200, 0.08, 'sawtooth', 0.025, 0, 0.4); break;
      case 'shoot4': tn(1600, 0.07, 'square', 0.04, 0, 0.3); tn(300, 0.12, 'triangle', 0.06); break;
      case 'shoot5': tn(1000, 0.1, 'sine', 0.04, 0, 1.3); break;
      case 'hit': if (T - lastHitSfx > 0.05) { lastHitSfx = T; tn(300 + Math.random() * 100, 0.04, 'square', 0.03); } break;
      case 'clank': if (T - lastHitSfx > 0.05) { lastHitSfx = T; tn(1800, 0.05, 'square', 0.03, 0, 0.7); tn(2600, 0.04, 'triangle', 0.025, 0.01); } break;
      case 'kill': tn(520 + (a || 0) * 40, 0.1, 'triangle', 0.08, 0, 1.7); noise(0.07, 0.05, 3000, 600); break;
      case 'coin': tn(988, 0.05, 'square', 0.035); tn(1319, 0.09, 'square', 0.035, 0.04); break;
      case 'summon': tn(300, 0.14, 'sine', 0.13, 0, 2.2); tn(600, 0.08, 'triangle', 0.08, 0.08); break;
      case 'thud': tn(110, 0.12, 'sine', 0.16, 0, 0.5); noise(0.09, 0.08, 1500, 300); break;
      case 'snap': tn(180, 0.07, 'square', 0.1, 0, 0.5); [0, 4, 7, 12].forEach(function (s, i) { tn(N(s + 2 * (a || 1) + 12), 0.16, 'triangle', 0.12, 0.05 + i * 0.05); }); break;
      case 'leak': tn(150, 0.35, 'sawtooth', 0.12, 0, 0.45); noise(0.3, 0.1, 1200, 200); break;
      case 'boss': for (var i = 0; i < 4; i++) tn(i % 2 ? 330 : 440, 0.2, 'sawtooth', 0.07, i * 0.2); tn(80, 0.8, 'sine', 0.2); noise(0.6, 0.12, 900, 120); break;
      case 'bossdie': tn(90, 0.7, 'sawtooth', 0.14, 0, 0.3); noise(0.8, 0.16, 2500, 100); break;
      case 'boom': noise(0.55, 0.22, 2200, 70); tn(70, 0.5, 'sine', 0.25, 0, 0.4); break;
      case 'freeze': [0, 7, 12, 19].forEach(function (s, k) { tn(N(s + 24), 0.3, 'sine', 0.07, k * 0.05); }); noise(0.25, 0.05, 6000, 1500); break;
      case 'rush': tn(300, 0.4, 'sawtooth', 0.06, 0, 3); tn(600, 0.4, 'triangle', 0.06, 0.05, 3); break;
      case 'ready': tn(880, 0.06, 'triangle', 0.07); tn(1320, 0.1, 'triangle', 0.07, 0.06); break;
      case 'win': [0, 4, 7, 12, 16].forEach(function (s, k) { tn(N(s + 12), 0.2, 'triangle', 0.1, k * 0.07); }); break;
      case 'lose': [7, 4, 0, -5].forEach(function (s, k) { tn(N(s), 0.3, 'triangle', 0.12, k * 0.18); }); break;
      case 'err': tn(180, 0.18, 'sawtooth', 0.07, 0, 0.7); break;
      case 'click': tn(700, 0.05, 'square', 0.05); break;
      case 'card': tn(660, 0.08, 'triangle', 0.1); tn(990, 0.14, 'triangle', 0.1, 0.07); break;
      case 'star': tn(N(12 + (a || 0) * 4), 0.25, 'triangle', 0.14); tn(N(24 + (a || 0) * 4), 0.2, 'sine', 0.08, 0.05); break;
      case 'ach': [0, 4, 7, 12, 7, 12, 16, 19].forEach(function (s, k) { tn(N(s + 12), 0.14, 'triangle', 0.1, k * 0.06); }); break;
      case 'branch': tn(N(7), 0.1, 'square', 0.07); tn(N(14), 0.2, 'triangle', 0.12, 0.08); tn(N(19), 0.25, 'triangle', 0.1, 0.16); break;
      case 'sell': tn(1200, 0.06, 'square', 0.05); tn(800, 0.1, 'square', 0.05, 0.05); break;
    }
  }
  SH.sfx = sfx;

  /* ---------- path / layout ---------- */
  function buildPath() {
    var F = L.F, pn = R ? R.W.path : SH.WORLDS[0].path, key = F.x + ',' + F.y + ',' + F.w + ',' + F.h + ',' + (R ? R.cfg.world : 0); if (PATH && PATH.key === key) return;
    var pts = pn.map(function (p) { return { x: F.x + p[0] * F.w, y: F.y + p[1] * F.h }; }), cum = [0], i;
    for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    PATH = { key: key, pts: pts, cum: cum, len: cum[cum.length - 1] };
  }
  function posAt(f) {
    var s = G.clamp(f, 0, 1) * PATH.len, p = PATH.pts, c = PATH.cum, i = 1;
    while (i < c.length - 1 && c[i] < s) i++;
    var k = (s - c[i - 1]) / ((c[i] - c[i - 1]) || 1), a = p[i - 1], b = p[i];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  function layout() {
    var W = G.W, H = G.H, o = {};
    if (!G.portrait) {
      var fw = Math.floor(W * 0.575) - 8, x0 = 8 + fw + 10, wc = W - 8 - x0;
      o.F = { x: 8, y: 48, w: fw, h: H - 56 };
      o.cs = Math.min(58, (wc - 14) / 5); o.bw = o.cs * COLS + 14; o.bh = o.cs * ROWS + 14;
      o.bx = x0 + (wc - o.bw) / 2; o.by = 48;
      var y = o.by + o.bh + 8, sh = Math.min(54, Math.max(40, (H - 8 - y - 8 - 50 - 8 - 32) )), sw = (wc - 8) * 0.68;
      o.sum = { x: x0 + 4, y: y, w: sw, h: sh }; o.spd = { x: x0 + 4 + sw + 6, y: y, w: wc - 8 - sw - 6, h: sh };
      var ay = y + sh + 8, aw = (wc - 8 - 12) / 3; o.ab = [0, 1, 2].map(function (i) { return { x: x0 + 4 + i * (aw + 6), y: ay, w: aw, h: 50 }; });
      o.ad = { x: x0 + 4, y: ay + 58, w: wc - 8, h: 32 };
      o.hudCoin = { x: 8, w: 170 }; o.hudWave = F2(o.F); o.hudHeart = { x: x0, w: Math.min(20 + 26 * (R ? R.maxH : 4), W - 80 - x0) }; o.pause = { x: W - 58, y: 22 };
    } else {
      var cs = Math.min(72, (W - 36) / 5); while (cs > 46 && H - 48 - (cs * 3 + 14 + 178) < W * 0.62) cs -= 2;
      o.cs = cs; o.bw = cs * COLS + 14; o.bh = cs * ROWS + 14;
      var bottom = o.bh + 178; o.F = { x: 8, y: 48, w: W - 16, h: H - 48 - bottom };
      o.bx = (W - o.bw) / 2; o.by = o.F.y + o.F.h + 8;
      var y2 = o.by + o.bh + 8, sw2 = o.bw * 0.68;
      o.sum = { x: o.bx, y: y2, w: sw2, h: 50 }; o.spd = { x: o.bx + sw2 + 6, y: y2, w: o.bw - sw2 - 6, h: 50 };
      var ay2 = y2 + 58, aw2 = (o.bw - 12) / 3; o.ab = [0, 1, 2].map(function (i) { return { x: o.bx + i * (aw2 + 6), y: ay2, w: aw2, h: 54 }; });
      o.ad = { x: o.bx, y: ay2 + 62, w: o.bw, h: 34 };
      o.hudCoin = { x: 8, w: 104 }; o.hudWave = { x: 116, w: 104 }; o.hudHeart = { x: 224, w: 100 }; o.pause = { x: W - 58, y: 22 };
    }
    return o;
  }
  function F2(F) { return { x: F.x + F.w / 2 - 56, w: 112 }; }
  function cellXY(i) { return { x: L.bx + 7 + (i % COLS) * L.cs + L.cs / 2, y: L.by + 7 + Math.floor(i / COLS) * L.cs + L.cs / 2 }; }
  function cellAt(x, y) {
    var cx = Math.floor((x - L.bx - 7) / L.cs), cy = Math.floor((y - L.by - 7) / L.cs);
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return -1; return cy * COLS + cx;
  }

  /* ---------- run state ---------- */
  function newRun(cfg, extra) {
    state(); cfg = cfg || SH.stageCfg(0); extra = extra || {};
    var m = cfg.mods || [], rs = S.res, W = SH.WORLDS[cfg.world];
    function has(k) { return m.indexOf(k) >= 0; }
    var mh = has('poor') ? 2 : 4 + (rs.heart | 0), cool = 1 - 0.06 * (rs.cool | 0);
    R = { cfg: cfg, W: W, mode: cfg.mode, mods: m, has: has, wave: 0, nW: cfg.waves, coins: Math.round((40 + 15 * (rs.coin | 0) + (cfg.coin0 | 0) + (extra.gold ? 60 : 0)) * (has('crash') ? 2 : 1)), disp: 0,
      hearts: mh, maxH: mh, lost: 0, nSum: 0, board: [], dmgM: (1 + 0.10 * (rs.pow | 0)) * (has('iron') ? 1.3 : 1), spdM: (1 + 0.05 * (rs.spd | 0)) * (has('crash') ? 0.8 : 1), crit: 0.05 + 0.03 * (rs.crit | 0),
      coinM: (1 + 0.12 * (rs.loot | 0)) * (has('poor') ? 1.4 : 1) * (has('rush') ? 1.25 : 1), disc: 1 - 0.03 * (rs.disc | 0), gold: 1 + 0.2 * (rs.gold | 0), door: rs.door | 0,
      assist: cfg.mode === 'stage' ? Math.min(3, S.fails[cfg.g] | 0) : 0,
      hpM: (cfg.hpM || 1) * (cfg.mode === 'stage' ? 1 - 0.1 * Math.min(3, S.fails[cfg.g] | 0) : 1) * (has('swarm') ? 0.75 : 1) * (has('iron') ? 1.3 : 1), coinW: cfg.mode === 'endless' ? 1 : 1 + 0.12 * cfg.g,
      en: [], pr: [], fx: [], cf: [], mg: [], q: [], phase: 'gap', pt: 0.6, cards: null, over: false, win: false, revived: false, speed: 1, boost: 0, time: 0, kills: 0, bosses: 0, idle: 0, banner: null, flash: 0, shake: 0,
      credited: 0, hint: -1, bump: 0, bossIntro: 0, bossName: '', tutStep: S.tut < 1 ? 0 : 2, tutT: 0, nextId: 1, pantryHit: 0, buffDirty: true, introQ: [], rushT: 0, aim: null, frz: 0, bossRef: null, theme: '',
      rng: cfg.mode === 'daily' ? SH.mulberry(cfg.seed) : Math.random, endT: 0, rew: 0, doubled: false, extraGold: !!extra.gold, branchHint: false,
      ab: ABIL.map(function (a, i) { return { k: a.k, max: a.base * cool, cd: 8 + i * 3 }; }) };
    for (var i = 0; i < NC; i++) R.board.push(null);
    R.disp = R.coins; sel = -1; drag = null; PATH = null;
    putTower(7, 0, 1); putTower(8, 0, 1);
    G.bgm = { bpm: W.bgm.bpm, root: W.bgm.root, drums: true };
    SH.scr = 'play'; SH.tipReq = null;
  }
  function putTower(i, t, l, b) { var tw = { t: t, l: l, b: b || 0, pop: 0, rc: 0, cd: 0, hide: 0, ph: Math.random() * 6, buff: 0, bank: 0 }; R.board[i] = tw; R.buffDirty = true; return tw; }
  function emptyCells() { var e = []; for (var i = 0; i < NC; i++) if (!R.board[i]) e.push(i); return e; }
  function noteLevel(l) { if (l > S.stat.maxLv) S.stat.maxLv = l; }
  function lvlRandom() {
    var c = []; for (var i = 0; i < NC; i++) if (R.board[i] && R.board[i].l < MAXL - 1) c.push(i);
    if (!c.length) { R.coins += 30; return; }
    var j = c[Math.floor(Math.random() * c.length)], tw = R.board[j]; tw.l++; tw.pop = 0; R.buffDirty = true; noteLevel(tw.l);
    var p = cellXY(j); ring(p.x, p.y, '#ffd23c', 40); stars(p.x, p.y, 10); G.float('LV ' + tw.l + '!', p.x, p.y - 20, SU, 16); sfx('snap', tw.l);
  }
  function unlockedTypes() { var u = []; for (var i = 0; i < TY.length; i++) if (S.unl[i]) u.push(i); return u; }

  function summon(free) {
    var e = emptyCells();
    if (!e.length) { G.toast('Board full - merge some snacks!'); sfx('err'); R.sumShake = 0.3; return false; }
    var cost = summonCost();
    if (!free) { if (R.coins < cost) { sfx('err'); R.sumShake = 0.3; G.toast('Need ' + cost + ' coins'); return false; } R.coins -= cost; R.nSum++; R.idle = 0; S.stat.summons++; }
    var u = unlockedTypes(), t = u[Math.floor(Math.random() * u.length)], i = e[Math.floor(Math.random() * e.length)];
    var tw = putTower(i, t, 1); tw.drop = 0; var p = cellXY(i);
    ring(p.x, p.y + 10, TY[t].col, 26); sfx('summon');
    if (S.tut < 2) { S.tut = 2; R.tutStep = 2; G.saveNow(); }
    return true;
  }

  /* ---------- effects ---------- */
  function ring(x, y, col, r) { R.fx.push({ k: 'ring', x: x, y: y, t: 0, life: 0.45, r: r, col: col }); }
  function stars(x, y, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = rr(60, 190); R.fx.push({ k: 'star', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, life: rr(0.5, 0.9), r: rr(4, 8), rot: rr(0, 6) }); } }
  function chunks(x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = rr(70, 220); R.fx.push({ k: 'chunk', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, life: rr(0.45, 0.8), r: rr(3, 7), rot: rr(0, 6), col: col }); } }
  function puff(x, y, col, n) { G.burst(x, y, col, n); }
  function shakeIt(v) { if (setting('shake')) R.shake = Math.max(R.shake, v); }
  function banner(s, col, sub) { R.banner = { s: s, col: col || SU, t: 0, sub: sub || '' }; }

  /* ---------- merging ---------- */
  function canMerge(a, b) { var x = R.board[a], y = R.board[b]; return a !== b && x && y && x.t === y.t && x.l === y.l && x.l < MAXL && !(x.hide > 0) && !(y.hide > 0); }
  function doMerge(i, j, fromX, fromY) {
    var a = R.board[i], b = R.board[j], p1 = cellXY(i), p2 = cellXY(j), br = b.b || a.b;
    R.board[i] = null; var nt = putTower(j, b.t, a.l + 1, br); nt.hide = 0.17; nt.pop = 0; if (sel === i || sel === j) sel = -1;
    R.mg.push({ x1: fromX === undefined ? p1.x : fromX, y1: fromY === undefined ? p1.y : fromY, ox: p1.x, oy: p1.y, x2: p2.x, y2: p2.y, t: 0, art: TY[a.t].art, t0: a.t, l: a.l, done: false, j: j });
    R.idle = 0; R.hint = -1; S.stat.merges++; noteLevel(nt.l);
    if (S.tut < 2 && R.tutStep === 0) { R.tutStep = 1; }
    return true;
  }
  function snapAt(m) {
    var tw = R.board[m.j]; if (!tw) return; var nl = tw.l, col = TY[tw.t].col;
    ring(m.x2, m.y2, '#ffffff', 34 + nl * 5); ring(m.x2, m.y2, col, 52 + nl * 6); stars(m.x2, m.y2, 8 + nl * 2); puff(m.x2, m.y2, col, 12);
    shakeIt(3 + nl * 1.5); sfx('snap', nl); G.float('LV ' + nl, m.x2, m.y2 - L.cs * 0.55, LVCOL[nl - 1], 16);
    if (nl >= MAXL) { banner('MAX LEVEL!', SU); G.float('MAX!', m.x2, m.y2 - L.cs * 0.8, SU, 22); }
    if (nl === 3 && !tw.b && !S.seen.branchHint) { S.seen.branchHint = 1; R.branchHint = m.j; R.hintT = 7; }
    R.buffDirty = true;
  }
  function findPair() { for (var i = 0; i < NC; i++) for (var j = i + 1; j < NC; j++) if (canMerge(i, j)) return [i, j]; return null; }
  function pickBranch(i, b) {
    var tw = R.board[i]; if (!tw || tw.b || tw.l < 3) return; tw.b = b; tw.pop = 0; R.buffDirty = true; S.stat.branches++;
    var p = cellXY(i); ring(p.x, p.y, TY[tw.t].col, 50); stars(p.x, p.y, 12); sfx('branch'); G.float(TY[tw.t].br[b - 1].n + '!', p.x, p.y - L.cs * 0.6, '#fff', 14); R.branchHint = false; checkAch();
  }
  function sellTower(i) {
    var tw = R.board[i]; if (!tw) return; var v = Math.round(4 * Math.pow(2, tw.l - 1)), p = cellXY(i); R.board[i] = null; R.coins += v; sel = -1; R.buffDirty = true;
    puff(p.x, p.y, '#ffd23c', 10); G.float('+' + v, p.x, p.y - 10, SU, 16); sfx('sell');
  }

  /* ---------- waves ---------- */
  function unit(w) { return 30 * Math.pow(1.48, w - 1) * (w === 1 ? 0.4 : w === 2 ? 0.7 : 1); }
  var INTRO = [['pig', 1], ['rat', 3], ['fly', 5], ['arm', 7], ['spl', 10]];
  var WT = { ant: function (t) { return Math.max(2, 10 - t * 0.25); }, pig: function (t) { return 3 + t * 0.3; }, rat: function (t) { return 2 + t * 0.25; }, fly: function (t) { return 2 + t * 0.2; }, arm: function (t) { return 1.5 + t * 0.2; }, spl: function (t) { return 1.5 + t * 0.15; } };
  var THEME = { pig: ['PIGEON RUSH!', 'Donuts slow the fast ones.'], rat: ['RAT PACK!', 'Big hitters shine here.'], fly: ['AIR RAID!', 'Pizza cannot hit flyers.'], arm: ['ARMORED COLUMN!', 'Noodle, Pizza, Wasabi sushi.'], spl: ['BLOAT PARADE!', 'Pizza splash cleans up the little ones.'] };
  function tierOf(w) { return R.mode === 'endless' ? Math.max(0, Math.min(29, Math.floor(w * 1.25) - 1)) : R.cfg.tier; }
  function waveInfo(w) {
    var tier = tierOf(w), boss = R.mode === 'endless' ? (w % 5 === 0) : (w === R.nW && R.cfg.boss);
    var bk = R.mode === 'endless' ? 'b' + ((w / 5 - 1) % 3) : R.cfg.bossKey;
    return { tier: tier, boss: boss, bk: bk };
  }
  function genWave(w) {
    var inf = waveInfo(w), tier = inf.tier, rn = R.rng, q = [], n = Math.floor(6 + 2.6 * w), iv = Math.max(0.36, 1.0 - 0.028 * w), tm = 0.8, i;
    if (R.has('swarm')) { n = Math.floor(n * 1.5); iv *= 0.8; }
    var al = ['ant'];
    if (tier >= 1) al.push('pig'); if (tier >= 3 && w >= 2) al.push('rat'); if (tier >= 5 && w >= 2) al.push('fly'); if (tier >= 7 && w >= 2) al.push('arm'); if (tier >= 10 && w >= 2) al.push('spl');
    var th = null;
    if (!inf.boss && w >= 2) {
      for (i = 0; i < INTRO.length; i++) if (al.indexOf(INTRO[i][0]) >= 0 && !S.seen[INTRO[i][0]]) { th = INTRO[i][0]; break; }
      if (!th && w % 3 === 0 && tier >= 3) { var cand = al.filter(function (k) { return k !== 'ant'; }); if (cand.length) th = cand[Math.floor(rn() * cand.length)]; }
    }
    R.theme = th;
    var wts = al.map(function (k) { var v = WT[k](tier); if (k === th) v *= 7; if (R.has('armor') && k === 'arm') v *= 6; if (R.has('air') && k === 'fly') v *= 5; if (R.has('split') && k === 'spl') v *= 5; return v; });
    if (R.has('armor') && al.indexOf('arm') < 0) { al.push('arm'); wts.push(WT.arm(tier) * 6); }
    if (R.has('air') && al.indexOf('fly') < 0) { al.push('fly'); wts.push(WT.fly(tier) * 5); }
    if (R.has('split') && al.indexOf('spl') < 0) { al.push('spl'); wts.push(WT.spl(tier) * 5); }
    var tot = wts.reduce(function (a, b) { return a + b; }, 0);
    function pick() { var r = rn() * tot; for (var k = 0; k < al.length; k++) { r -= wts[k]; if (r <= 0) return al[k]; } return al[0]; }
    if (inf.boss) { q.push({ t: inf.bk, d: 1.2 }); n = Math.floor(n * 0.55); tm = 3.4; }
    for (i = 0; i < n; i++) {
      var ty = pick();
      if (ty === 'fly') { for (var k = 0; k < 3; k++) q.push({ t: 'fly', d: tm + k * 0.12 }); tm += iv * 1.2; }
      else { q.push({ t: ty, d: tm }); tm += iv; }
    }
    q.sort(function (a, b) { return a.d - b.d; });
    return q;
  }
  function startWave() {
    R.wave++; var w = R.wave, inf = waveInfo(w);
    if (R.mode === 'endless') { var wi = Math.floor((w - 1) / 10) % 3; if (wi !== R.cfg.world) { R.cfg.world = wi; R.W = SH.WORLDS[wi]; PATH = null; buildPath(); banner('NEW AREA', R.W.col, R.W.n); } }
    R.q = genWave(w); R.wt = 0; R.phase = 'wave';
    var th = R.theme && THEME[R.theme];
    if (!R.banner || R.banner.t > 0.5) banner(inf.boss ? 'BOSS WAVE ' + w : (R.mode === 'endless' ? 'WAVE ' + w : 'WAVE ' + w + ' / ' + R.nW), inf.boss ? TO : SU, th ? th[0] + ' ' + th[1] : '');
    G.bgm = { bpm: inf.boss ? R.W.bgm.bpm + 22 : R.W.bgm.bpm + Math.min(16, w), root: inf.boss ? R.W.bgm.root + 3 : R.W.bgm.root, drums: true };
    if (w === 1) R.idle = 0;
  }
  function spawn(key) {
    var d = EN[key], w = R.wave, U = unit(w) * R.hpM, hp;
    if (d.boss) hp = U * (22 + w * 0.9); else hp = U * d.hp;
    var art = d.art; if (d.boss) art += R.W.tint === 1 ? 5 : R.W.tint === 2 ? 8 : 0;
    var sp = d.spd * (R.has('rush') ? 1.25 : 1);
    var e = { id: R.nextId++, k: key, d: d, art: art, hp: hp, mhp: hp, f: 0, off: rr(-7, 7), sl: 0, slm: 1, fl: 0, ph: Math.random() * 6, dead: false, sz: d.sz, dash: 0, st: 0, sp: sp, fz: 0, dot: 0, dotD: 0, dotC: '#ff7a2e', air: !!d.air, armFl: 0 };
    if (d.boss) { e.off = 0; R.bossIntro = 2.4; R.bossName = d.name; R.bossRef = e; sfx('boss'); shakeIt(10); R.flash = 0.6; }
    if (!S.seen[key] && key !== 'mini') { S.seen[key] = 1; R.introQ.push(key); }
    R.en.push(e); return e;
  }

  /* ---------- combat ---------- */
  function twDmg(tw) { var b = tw.b, d = TY[tw.t].dmg * LM(tw.l) * R.dmgM; if (tw.t === 0 && b === 1) d *= 1.1; if (tw.t === 3 && b === 1) d *= 1.25; if (tw.t === 4 && b === 1) d *= 1.2; return d; }
  function twCd(tw) { var c = TY[tw.t].cd; if (tw.t === 1 && tw.b === 1) c *= 0.65; return c; }
  function twRate(tw) { return R.spdM * (1 + tw.buff) * (R.rushT > 0 ? 2 : 1) / twCd(tw); }
  function recalcBuff() {
    var i, j; for (i = 0; i < NC; i++) if (R.board[i]) R.board[i].buff = 0;
    for (i = 0; i < NC; i++) {
      var c = R.board[i]; if (!c || c.t !== 5 || c.hide > 0) continue;
      var cx = i % COLS, cy = Math.floor(i / COLS), v = (0.1 + 0.06 * (c.l - 1)) * (c.b === 1 ? 1.3 : 1), rg = c.b === 1 ? 2 : 1;
      for (j = 0; j < NC; j++) { if (j === i || !R.board[j]) continue; var x = j % COLS, y = Math.floor(j / COLS); if (Math.abs(x - cx) <= rg && Math.abs(y - cy) <= rg) R.board[j].buff += v; }
    }
    R.buffDirty = false;
  }
  function target(tw) {
    var best = null, bv = -1, i, e;
    for (i = 0; i < R.en.length; i++) {
      e = R.en[i]; if (e.dead || e.f <= 0.005) continue; if (tw.t === 0 && e.air) continue;
      var v = e.f;
      if (tw.t === 4) v = e.hp + (e.d.boss ? 1e9 : 0); else if (tw.t === 2) v = e.f + (e.sl > 0 ? 0 : 1);
      if (v > bv) { bv = v; best = e; }
    }
    return best;
  }
  function fire(tw, i, e) {
    var p = cellXY(i), cc = R.crit + (tw.t === 1 ? 0.15 : 0) + (tw.t === 1 && tw.b === 2 ? 0.25 : 0), crit = Math.random() < cc;
    var dmg = twDmg(tw) * (crit ? (tw.t === 1 && tw.b === 2 ? 3 : 2) : 1);
    R.pr.push({ x: p.x, y: p.y - L.cs * 0.1, sx: p.x, sy: p.y, tg: e, t: tw.t, b: tw.b, l: tw.l, dmg: dmg, crit: crit, ang: 0, age: 0, ex: 0, ey: 0 });
    tw.rc = 1; sfx('shoot' + tw.t);
  }
  /* meta = projectile-like {t,b,crit}; raw = skip armor (dots, bombs) */
  function damage(e, d, crit, nofloat, meta, raw) {
    if (e.dead) return;
    if (!raw && e.d.armor && meta) {
      var am = TY[meta.t].am; if (meta.t === 3 && meta.b === 2) am = 1.3; if (meta.t === 4) am = 1.25;
      if (am < 1) { d *= am; if (am <= 0.5 && !nofloat) { e.armFl = 0.12; var q = ePos(e); if (Math.random() < 0.5) G.float('CLANK', q.x + rr(-10, 10), q.y - e.sz * 0.7, '#aab8d4', 11); sfx('clank'); } }
    }
    if (meta && meta.t === 2 && meta.b === 2 && e.sl > 0) d *= 1.25;
    e.hp -= d; e.fl = 0.12; var p = ePos(e);
    if (!nofloat && setting('nums') && (crit || d >= e.mhp * 0.2 || Math.random() < 0.1)) G.float(G.fmt(Math.ceil(d)), p.x + rr(-8, 8), p.y - e.sz * 0.6, crit ? '#ffe14a' : '#ffffff', crit ? 19 : 12);
    sfx('hit');
    if (e.hp <= 0) kill(e);
  }
  function ePos(e) { var p = posAt(e.f), nx = -Math.sin(p.ang) * e.off, ny = Math.cos(p.ang) * e.off; return { x: p.x + nx, y: p.y + ny - e.sz * 0.1 - (e.air ? 14 : 0) + Math.sin(T * 8 + e.ph) * (e.air ? 3 : 1.6), ang: p.ang }; }
  function kill(e) {
    if (e.dead) return; e.dead = true; var p = ePos(e), w = R.wave;
    var v = (1.6 + w * 0.28) * R.coinW * e.d.coin * R.coinM * (R.boost > 0 ? 2 : 1) * (e.d.boss ? 14 : 1);
    var tot = Math.max(1, Math.round(v + Math.random() - 0.5)), n = e.d.boss ? 8 : Math.min(3, Math.ceil(tot / 4)), i;
    for (i = 0; i < n; i++) R.cf.push({ x: p.x + rr(-6, 6), y: p.y + rr(-6, 6), t: -i * 0.06, v: tot / n, sx: p.x, sy: p.y, cx: rr(-60, 60), cy: rr(-90, -30) });
    puff(p.x, p.y, e.d.boss ? '#ffc83d' : '#ffffff', e.d.boss ? 30 : 8); stars(p.x, p.y, e.d.boss ? 14 : 2);
    chunks(p.x, p.y, e.k === 'spl' ? '#8be05a' : e.d.armor ? '#aab8d4' : '#ff9a6a', e.d.boss ? 18 : 5);
    ring(p.x, p.y, '#fff', e.d.boss ? 70 : 22);
    R.fx.push({ k: 'ghost', x: p.x, y: p.y, art: e.art, sz: e.sz, t: 0, life: 0.25 });
    R.kills++; S.stat.kills++; sfx('kill', Math.min(8, R.kills % 9));
    if (e.d.split) { for (var k = 0; k < e.d.split; k++) { var m = spawn('mini'); m.f = Math.max(0.002, e.f - 0.012 * k); m.off = e.off + (k - 1) * 8; } puff(p.x, p.y, '#8be05a', 12); G.float('SPLIT!', p.x, p.y - 20, '#8be05a', 12); }
    if (e.d.boss) { R.bosses++; S.stat.bosses++; shakeIt(14); banner('BOSS DOWN!', MI); sfx('bossdie'); sfx('win'); R.flash = 0.4; R.bossRef = null; R.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0, life: 0.8, r: 140, col: '#ffc83d' }); }
  }
  function burn(e, dps, secs, col) { if (e.dead) return; e.dot = Math.max(e.dot, secs); e.dotD = Math.max(e.dotD, dps); e.dotC = col; }
  function applyProj(p) {
    var e = p.tg, ty = TY[p.t], i, o, c = p.crit, b = p.b;
    if (p.t === 0) {
      var px = e && !e.dead ? ePos(e).x : p.x, py = e && !e.dead ? ePos(e).y : p.y, r = (36 + 4 * p.l) * (b === 1 ? 1.5 : 1);
      ring(px, py, '#ffb62e', r); ring(px, py, '#fff3d6', r * 0.6);
      for (i = 0; i < R.en.length; i++) { o = R.en[i]; if (o.dead || o.air) continue; var q = ePos(o); if (Math.hypot(q.x - px, q.y - py) <= r) { damage(o, o === e ? p.dmg : p.dmg * 0.6, c && o === e, o !== e, p); if (b === 2 && !o.dead) burn(o, p.dmg * 0.35, 3, '#ff7a2e'); } }
      puff(px, py, '#ffb62e', 8); shakeIt(1.2);
    } else if (p.t === 3) {
      var tp = e && !e.dead ? ePos(e) : { x: p.x, y: p.y }, dx = tp.x - p.sx, dy = tp.y - p.sy, ln = Math.hypot(dx, dy) || 1, ext = b === 1 ? 420 : 240; dx /= ln; dy /= ln;
      var ex = tp.x + dx * ext, ey = tp.y + dy * ext; R.fx.push({ k: 'beam', x1: tp.x - dx * 110, y1: tp.y - dy * 110, x2: ex, y2: ey, t: 0, life: 0.18, col: b === 2 ? '#9aff6a' : '#ffffff' });
      for (i = 0; i < R.en.length; i++) {
        o = R.en[i]; if (o.dead) continue; var q2 = ePos(o), t = ((q2.x - p.sx) * dx + (q2.y - p.sy) * dy);
        if (t < 0 || t > ln + ext) continue; var dd = Math.abs((q2.x - p.sx) * dy - (q2.y - p.sy) * dx);
        if (dd <= 12 + o.sz * 0.25) { damage(o, p.dmg, c && o === e, o !== e, p); if (b === 2 && !o.dead) burn(o, p.dmg * 0.3, 3, '#7aff4a'); }
      }
    } else {
      if (!e || e.dead) return; var dm = p.dmg; if (p.t === 4 && e.d.boss) dm *= (b === 1 ? 3 : 2);
      damage(e, dm, c, false, p);
      if (p.t === 4 && b === 2) { var o2 = null, bh = -1; for (i = 0; i < R.en.length; i++) { o = R.en[i]; if (!o.dead && o !== e && o.hp > bh) { bh = o.hp; o2 = o; } } if (o2) { var a1 = ePos(e), a2 = ePos(o2); R.fx.push({ k: 'beam', x1: a1.x, y1: a1.y, x2: a2.x, y2: a2.y, t: 0, life: 0.14, col: '#7ac8ff' }); damage(o2, p.dmg * 0.6, false, true, p); } }
      if (p.t === 2 && !e.dead) {
        var sm = Math.max(0.28, 0.62 - 0.05 * (p.l - 1)), rad = p.l >= 4 ? 40 : 0, pp = ePos(e);
        if (b === 1) sm = Math.max(0.12, sm - 0.18); if (b === 2) rad = Math.max(rad, 60);
        slow(e, sm, 1.8); ring(pp.x, pp.y, '#9ae8ff', 18 + rad * 0.4);
        if (b === 1 && !e.d.boss && Math.random() < 0.12) { e.fz = 1.0; G.float('FROZEN', pp.x, pp.y - 24, '#bff0ff', 11); }
        if (rad) for (i = 0; i < R.en.length; i++) { o = R.en[i]; if (!o.dead && Math.hypot(ePos(o).x - pp.x, ePos(o).y - pp.y) < rad) slow(o, sm, 1.8); }
      }
      if (p.t === 4) { var pq = ePos(e); R.fx.push({ k: 'beam', x1: p.sx, y1: p.sy, x2: pq.x, y2: pq.y, t: 0, life: 0.12, col: '#7ac8ff' }); }
      var pe = ePos(e); G.burst(pe.x, pe.y, ty.col, 3);
    }
  }
  function slow(e, m, t) { if (e.air) m = 1 - (1 - m) * 0.5; e.sl = Math.max(e.sl, t); e.slm = Math.min(e.slm, m); }
  function leak(e) {
    e.dead = true; e.gone = true; var cost = e.d.boss ? 3 : 1, p = L.heart || { x: 200, y: 20 };
    if (R.door > 0) { R.door--; G.float('BLOCKED!', p.x, p.y + 20, '#7ad8ff', 18); R.flash = 0.3; sfx('clank'); var q0 = posAt(1); puff(q0.x, q0.y, '#7ad8ff', 14); return; }
    R.hearts -= cost; R.lost += cost; R.flash = 0.7; R.pantryHit = 1; shakeIt(9); sfx('leak');
    G.float('-' + cost, p.x, p.y + 20, '#ff5a4e', 22);
    var q = posAt(1); puff(q.x, q.y, '#ff5a4e', 14);
    if (R.hearts <= 0) gameOver();
  }

  /* ---------- run end ---------- */
  function addSpr(n) { n = Math.round(n * (1 + 0.1 * (S.res.sprk | 0))); S.spr += n; S.stat.sprEarned += n; return n; }
  function gameOver() {
    if (R.over) return; R.over = true; R.hearts = 0; R.endT = 0; sfx('lose'); G.bgm = { bpm: 70, root: -2, drums: false }; R.aim = null; sel = -1; S.runs++;
    var cfg = R.cfg; R.rew = 0;
    if (R.mode === 'endless') {
      R.rew = addSpr(Math.floor(Math.pow(Math.max(0, R.wave - 1), 1.2) * 0.9 + R.bosses * 2));
      if (R.wave > S.best) { S.best = R.wave; R.newBest = true; }
    } else { R.rew = addSpr(Math.round(SH.stageReward(cfg.g, 0, true) * 0.3 * Math.max(0, R.wave - 1) / R.nW)); if (R.mode === 'stage') S.fails[cfg.g] = (S.fails[cfg.g] | 0) + 1; }
    R.credited = R.rew; checkAch(); G.saveNow();
  }
  function winRun() {
    if (R.win || R.over) return; R.win = true; R.endT = 0; R.aim = null; sel = -1; sfx('win'); Platform.happyTime(); S.runs++; S.stat.stageWins++;
    var cfg = R.cfg, st = R.lost === 0 ? 3 : R.lost <= Math.floor(R.maxH / 2) ? 2 : 1; R.stars = st; R.oldStars = 0;
    if (R.mode === 'stage') {
      S.fails[cfg.g] = 0; R.oldStars = S.rs[cfg.g] | 0; var first = R.oldStars === 0; if (st > R.oldStars) S.rs[cfg.g] = st;
      R.rew = addSpr(SH.stageReward(cfg.g, st, first || st > R.oldStars)); R.firstClear = first;
      if (first && cfg.g < SH.NSTAGE - 1) S.curStage = Math.max(S.curStage | 0, cfg.g + 1);
    } else if (R.mode === 'daily') {
      var key = SH.dateKey(), d = S.daily; R.firstDaily = d.won !== key;
      if (R.firstDaily) {
        d.streak = (d.last === prevDay(key)) ? d.streak + 1 : 1; d.last = key; d.won = key; S.stat.dailyWins++;
        R.rew = addSpr(Math.round(SH.stageReward(cfg.g, st, true) * 1.5));
      }
    }
    R.credited = R.rew; checkAch(); G.saveNow();
  }
  function prevDay(key) { var y = Math.floor(key / 10000), m = Math.floor(key / 100) % 100 - 1, d = key % 100, dt = new Date(y, m, d - 1); return SH.dateKey(dt); }
  function revive() {
    R.over = false; R.revived = true; S.spr -= R.credited; S.stat.sprEarned -= R.credited; R.credited = 0; R.rew = 0; R.hearts = Math.min(R.maxH, 3); S.runs--; if (R.mode === 'stage') S.fails[R.cfg.g] = Math.max(0, (S.fails[R.cfg.g] | 0) - 1); sfx('win'); banner('REVIVED!', MI);
    for (var i = 0; i < R.en.length; i++) { var p = ePos(R.en[i]); puff(p.x, p.y, '#fff', 8); R.en[i].dead = true; } R.flash = 0.5; G.bgm = { bpm: R.W.bgm.bpm, root: R.W.bgm.root, drums: true }; R.newBest = false; G.saveNow();
  }

  /* ---------- achievements ---------- */
  function checkAch() {
    var any = false;
    SH.ACH.forEach(function (a) { if (!S.ach[a.id] && a.f(S)) { S.ach[a.id] = 1; S.spr += a.r; SH.achQ.push({ t: a.t, r: a.r, age: 0 }); any = true; } });
    if (any) { sfx('ach'); G.saveNow(); }
  }
  SH.checkAch = checkAch;

  /* ---------- abilities ---------- */
  function abilityReady(i) { return R.ab[i].cd <= 0; }
  function useAbility(i) {
    if (!R || R.over || R.win || R.cards) return; var a = R.ab[i], k = a.k;
    if (a.cd > 0) { sfx('err'); return; }
    if (k === 'bomb') { R.aim = R.aim === 'bomb' ? null : 'bomb'; sfx('click'); if (R.aim) G.toast('Tap the field to drop the bomb'); return; }
    R.aim = null;
    if (k === 'freeze') {
      var dur = 3.5 + 0.8 * (S.res.ice | 0);
      R.frz = 0.6; sfx('freeze');
      for (var j = 0; j < R.en.length; j++) { var e = R.en[j]; if (e.dead) continue; e.sl = Math.max(e.sl, dur); e.slm = Math.min(e.slm, e.d.boss ? 0.4 : 0.08); var p = ePos(e); G.burst(p.x, p.y, '#bff0ff', 6); }
      banner('BRAIN FREEZE!', '#7ad8ff');
    } else if (k === 'rush') { R.rushT = 6 + (S.res.rush | 0); sfx('rush'); banner('SUGAR RUSH!', SU); for (var c = 0; c < NC; c++) if (R.board[c]) { var q = cellXY(c); stars(q.x, q.y, 3); } }
    a.cd = a.max; S.stat.abilities++; R.idle = 0; checkAch();
  }
  function dropBomb(x, y) {
    var a = R.ab[0], rad = 70, dmg = unit(Math.max(1, R.wave)) * R.hpM * 3.2 * (1 + 0.25 * (S.res.blast | 0)) * R.dmgM, i;
    R.aim = null; a.cd = a.max; S.stat.abilities++; sfx('boom'); shakeIt(8); R.flash = 0.25;
    R.fx.push({ k: 'boom', x: x, y: y, t: 0, life: 0.6, r: rad }); ring(x, y, '#fff', rad * 1.2); ring(x, y, '#ff7a3a', rad); stars(x, y, 14); puff(x, y, '#ff9a4a', 22);
    for (i = 0; i < R.en.length; i++) { var o = R.en[i]; if (o.dead) continue; var q = ePos(o); if (Math.hypot(q.x - x, q.y - y) <= rad + o.sz * 0.25) damage(o, o.d.boss ? dmg * 0.7 : dmg, false, false, null, true); }
    checkAch();
  }

  /* ---------- update ---------- */
  function update(dt) {
    T += dt; if (SH.scr !== 'play' || !R) return;
    if (!PATH || !L.F) { L = layout(); buildPath(); }
    if (drag && !G.ptr.down) drag = null;
    for (var q = SH.achQ.length - 1; q >= 0; q--) { SH.achQ[q].age += dt; if (SH.achQ[q].age > 3.4) SH.achQ.splice(q, 1); }
    if (R.over || R.win) { R.endT += dt; fxStep(dt); return; }
    if (R.introQ.length && !G.popups.length) { var ik = R.introQ.shift(), d = EN[ik]; if (d.info) { var ls = wrapText(d.info, 270, 15); ls.unshift(d.boss ? 'Boss incoming!' : 'Spotted for the first time!'); G.popup({ title: (d.boss ? 'BOSS: ' : 'NEW: ') + d.name, lines: ls, color: d.boss ? '#e8463c' : '#ffb02e', boldAll: false, buttons: [{ text: 'Got it' }] }); return; } }
    if (R.cards) { R.cardT -= dt; if (R.cardT <= 0) { R.cards = null; R.phase = 'gap'; R.pt = 0.5; } }
    dt *= R.speed; R.time += dt; R.idle += dt; if (R.boost > 0) R.boost -= dt; if (R.rushT > 0) R.rushT -= dt; if (R.frz > 0) R.frz -= dt; if (R.hintT > 0) { R.hintT -= dt; if (R.hintT <= 0) R.branchHint = false; }
    var i, e, p;
    for (i = 0; i < R.ab.length; i++) { var ab = R.ab[i]; if (ab.cd > 0) { ab.cd -= dt; if (ab.cd <= 0) { ab.cd = 0; ab.rdy = 1; sfx('ready'); } } if (ab.rdy > 0) ab.rdy = Math.max(0, ab.rdy - dt * 2.5); }
    if (R.buffDirty) recalcBuff();
    /* wave flow */
    if (R.phase === 'gap') { R.pt -= dt; if (R.pt <= 0) startWave(); }
    else if (R.phase === 'wave') {
      R.wt += dt; while (R.q.length && R.q[0].d <= R.wt) spawn(R.q.shift().t);
      if (!R.q.length && !R.en.length) {
        R.phase = 'clear'; R.pt = 1.0; var bonus = Math.round((8 + R.wave * 3) * R.coinM * R.gold * (R.coinW > 1 ? 1 + (R.coinW - 1) * 0.5 : 1)); R.coins += bonus; G.float('+' + bonus, L.F.x + L.F.w / 2, L.F.y + L.F.h * 0.4, SU, 24);
        banner('WAVE ' + R.wave + ' CLEAR!', MI); sfx('win'); if (R.wave % 5 === 0) Platform.happyTime();
        if (R.mode !== 'endless' && R.wave >= R.nW) { winRun(); return; }
      }
    } else if (R.phase === 'clear') { R.pt -= dt; if (R.pt <= 0) { R.phase = 'cards'; R.cards = pickCards(); R.cardT = 12; sfx('card'); } }
    /* enemies */
    for (i = R.en.length - 1; i >= 0; i--) {
      e = R.en[i];
      if (e.dead) { R.en.splice(i, 1); continue; }
      if (e.sl > 0) { e.sl -= dt; if (e.sl <= 0) e.slm = 1; }
      if (e.fz > 0) e.fz -= dt;
      if (e.fl > 0) e.fl -= dt; if (e.armFl > 0) e.armFl -= dt;
      if (e.dot > 0) { e.dot -= dt; damage(e, e.dotD * dt, false, true, null, true); if (e.dead) continue; if (Math.random() < dt * 8) { var dp = ePos(e); G.burst(dp.x, dp.y - e.sz * 0.3, e.dotC, 1); } }
      var sp = e.sp * (e.sl > 0 ? e.slm : 1) * (e.fz > 0 ? 0 : 1);
      if (e.k === 'b2') { e.dash -= dt; if (e.dash < -4) e.dash = 1.3; if (e.dash > 0) sp *= 2.3; }
      if (e.k === 'b1') { var fr = e.hp / e.mhp; if ((e.st === 0 && fr < 0.66) || (e.st === 1 && fr < 0.33)) { e.st++; for (var k = 0; k < 4; k++) { var a = spawn('ant'); a.f = Math.max(0, e.f - 0.01 * k); a.hp *= 0.8; a.mhp = a.hp; } R.bossIntro = 0; banner('QUEEN CALLS HELP!', TO); } }
      e.f += sp / PL * dt;
      if (e.f >= 1) leak(e);
    }
    /* towers */
    for (i = 0; i < NC; i++) {
      var tw = R.board[i]; if (!tw) continue;
      if (tw.hide > 0) { tw.hide -= dt; if (tw.hide <= 0) { tw.hide = 0; for (var m = 0; m < R.mg.length; m++) if (R.mg[m].j === i && !R.mg[m].done) { R.mg[m].done = true; snapAt(R.mg[m]); } } continue; }
      if (tw.pop < 1) tw.pop = Math.min(1, tw.pop + dt * 2.2); if (tw.rc > 0) tw.rc = Math.max(0, tw.rc - dt * 6);
      if (tw.drop !== undefined) { tw.drop += dt * 3.2; if (tw.drop >= 1) { delete tw.drop; var lp = cellXY(i); ring(lp.x, lp.y + L.cs * 0.3, '#fff3d6', 30); puff(lp.x, lp.y + L.cs * 0.3, '#e8c78e', 7); shakeIt(1.5); sfx('thud'); tw.land = 0.3; } }
      if (tw.land > 0) tw.land -= dt;
      if (tw.t === 5 && tw.b === 2) { tw.bank += dt * 0.4 * tw.l; if (tw.bank >= 1) { var gv = Math.floor(tw.bank); tw.bank -= gv; R.coins += gv; var bp = cellXY(i); G.float('+' + gv, bp.x, bp.y - L.cs * 0.5, SU, 12); } }
      tw.cd -= dt * R.spdM * (1 + tw.buff) * (R.rushT > 0 ? 2 : 1);
      if (tw.cd <= 0) { var tg = target(tw); if (tg) { fire(tw, i, tg); tw.cd = twCd(tw); } else tw.cd = 0; }
    }
    /* projectiles */
    for (i = R.pr.length - 1; i >= 0; i--) {
      p = R.pr[i]; p.age += dt; var spd = p.t === 1 ? 760 : 620;
      if (p.tg && !p.tg.dead) { var qq = ePos(p.tg); p.ex = qq.x; p.ey = qq.y; } else if (!p.ex) { R.pr.splice(i, 1); continue; }
      var dx = p.ex - p.x, dy = p.ey - p.y, d = Math.hypot(dx, dy), stp = spd * dt;
      p.ang += dt * 14;
      if (d <= stp + 4) { applyProj(p); R.pr.splice(i, 1); continue; }
      p.x += dx / d * stp; p.y += dy / d * stp;
      if (p.age > 2.5) R.pr.splice(i, 1);
    }
    /* flying coins */
    for (i = R.cf.length - 1; i >= 0; i--) {
      var c = R.cf[i]; c.t += dt; if (c.t < 0) continue;
      if (c.t / 0.7 >= 1) { R.coins += c.v; R.bump = 1; sfx('coin'); R.cf.splice(i, 1); }
    }
    for (i = R.mg.length - 1; i >= 0; i--) { R.mg[i].t += dt; if (R.mg[i].t > 0.3) R.mg.splice(i, 1); }
    fxStep(dt);
    R.disp += (R.coins - R.disp) * Math.min(1, dt * 10);
    if (R.flash > 0) R.flash -= dt; if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 30); if (R.pantryHit > 0) R.pantryHit -= dt * 2;
    if (R.bump > 0) R.bump -= dt * 5; if (R.bossIntro > 0) R.bossIntro -= dt; if (R.banner) { R.banner.t += dt; if (R.banner.t > (R.banner.sub ? 2.4 : 1.6)) R.banner = null; }
    if (R.sumShake > 0) R.sumShake -= dt;
    if (R.idle > 4.5 && !drag && S.tut >= 2 && R.hint < 0) { var pr = findPair(); if (pr) R.hint = pr; }
    if (R.tutStep === 0) R.tutT += dt; if (R.tutStep === 0 && R.tutT > 25) R.tutStep = 1;
    if (R.tutStep === 1 && S.tut < 2) R.tutT += dt;
    if (Math.floor(T / 3) !== Math.floor((T - dt) / 3)) checkAch();
  }
  function fxStep(dt) {
    for (var i = R.fx.length - 1; i >= 0; i--) { var f = R.fx[i]; f.t += dt; if (f.k === 'star' || f.k === 'chunk') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; f.rot += dt * 6; } if (f.t > f.life) R.fx.splice(i, 1); }
  }
  function pickCards() {
    var ks = Object.keys(CARDS), out = [];
    if (R.hearts >= R.maxH) ks.splice(ks.indexOf('heal'), 1);
    while (out.length < 3) { var k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0]; out.push(k); }
    return out;
  }
  function pickCard(i) {
    if (!R.cards) return; var k = R.cards[i]; CARDS[k].f(); R.cards = null; R.phase = 'gap'; R.pt = 1.0; sfx('click'); R.idle = 0;
    banner(CARDS[k].t.toUpperCase(), '#ffffff');
  }

  /* ---------- drawing ---------- */
  function drawBG(wi) {
    var c = G.ctx, W = G.W, H = G.H, w = SH.WORLDS[wi || 0]; c.fillStyle = G.lg(0, 0, 0, H, w.bg); c.fillRect(-20, -20, W + 40, H + 40);
    for (var q = 0; q < 16; q++) G.circle((q * 193) % W, (q * 131 + T * 3) % H, 20 + (q % 4) * 20, w.dec === 'ember' ? 'rgba(255,170,90,0.06)' : 'rgba(255,200,255,0.05)');
  }
  SH.drawBG = drawBG;
  function drawHUD() {
    var c = G.ctx, W = G.W, y = 4, h = 40, hc = L.hudCoin, hw0 = L.hudWave, hh = L.hudHeart;
    plate(hc.x, y, hc.w, h, 14, '#2e1a5e');
    var cb = R.bump > 0 ? 1 + 0.25 * R.bump : 1; c.save(); c.translate(hc.x + 18, y + h / 2); c.scale(cb, cb); icon('coin', 0, 0, 30); c.restore(); L.coinPos = { x: hc.x + 18, y: y + h / 2 };
    txt(G.fmt(Math.round(R.disp)), hc.x + 38, y + h / 2 + 1, 20, '#fff', 'left', { maxW: hc.w - 46 });
    if (R.boost > 0) txt('x2 ' + Math.ceil(R.boost) + 's', hc.x + hc.w - 6, y + h / 2 + 13, 10, '#ff9ae0', 'right', { sw: 3 });
    plate(hw0.x, y, hw0.w, h, 14, '#2e1a5e'); var cx = hw0.x + hw0.w / 2;
    txt(R.mode === 'endless' ? 'WAVE ' + Math.max(1, R.wave) : 'WAVE ' + Math.max(1, R.wave) + '/' + R.nW, cx, y + h / 2 - 5, 15, SU, 'center', { maxW: hw0.w - 8 });
    var left = R.en.length + R.q.length, nb = R.mode === 'endless' ? R.wave % 5 === 4 : (R.wave + 1 === R.nW && R.cfg.boss);
    txt(R.phase === 'wave' ? left + ' raiders' : (nb ? 'BOSS next!' : 'get ready'), cx, y + h / 2 + 11, 10, nb && R.phase !== 'wave' ? TO : '#d8c8ff', 'center', { sw: 3 });
    var n = R.maxH, hs = Math.min(22, (hh.w - 12) / Math.max(1, n));
    plate(hh.x, y, hh.w, h, 14, '#2e1a5e');
    for (var i = 0; i < n; i++) { var hx2 = hh.x + 6 + (hh.w - 12) / n * i + (hh.w - 12) / n / 2, full = i < R.hearts; c.globalAlpha = full ? 1 : 0.28; var sc = full && R.pantryHit > 0 ? 1 + R.pantryHit * 0.3 : 1; c.save(); c.translate(hx2, y + h / 2); c.scale(sc, sc); icon('heart', 0, 0, hs * 1.05); c.restore(); c.globalAlpha = 1; }
    if (R.door > 0) { icon('shield', hh.x + hh.w - 12, y + 8, 14); txt(String(R.door), hh.x + hh.w - 12, y + 9, 9, '#fff', 'center', { sw: 2 }); }
    L.heart = { x: hh.x + hh.w / 2, y: y + h / 2 };
    // pause button
    var px = L.pause.x, py = L.pause.y, dn = G.ptr.down && Math.hypot(G.ptr.x - px, G.ptr.y - py) < 16;
    G.circle(px, py + 2, 16, 'rgba(0,0,0,0.2)'); G.circle(px, py, 16, dn ? '#d8dde3' : '#fff', 'rgba(0,0,0,0.2)', 2); G.fillRR(px - 6, py - 7, 4.5, 14, 2, '#5b6575'); G.fillRR(px + 1.5, py - 7, 4.5, 14, 2, '#5b6575');
    G.hit(px - 18, py - 18, 36, 36, function () { openPause(); });
    if (R.mods.length) { R.mods.forEach(function (m, k) { var mx = hh.x + hh.w + 10 + k * 22; if (mx + 14 < L.pause.x - 18) { icon(SH.MODS[m].ic, mx + 8, y + h / 2, 20); tipFor(mx - 2, y, 22, h, SH.MODS[m].n, [SH.MODS[m].d]); } }); }
  }
  function openPause() {
    if (!R || R.over || R.win) return; sfx('click');
    G.popup({ title: 'PAUSED', lines: [R.cfg.name], color: '#6a58c8', buttons: [{ text: 'Resume' }, { text: 'Restart', color: '#ffb02e', fn: function () { newRun(R.cfg, { gold: R.extraGold }); } }, { text: 'Quit to Menu', color: '#e8463c', fn: function () { leaveRun(); } }] });
  }
  function leaveRun() { SH.scr = R && R.mode === 'stage' ? 'map' : 'title'; if (R && R.mode === 'endless') SH.scr = 'title'; G.bgm = { bpm: 112, root: 0, drums: true }; }
  function drawDeco(F, W) {
    var c = G.ctx, di;
    if (W.dec === 'snack') {
      var dec = [[0.5, 0.36, 3], [0.5, 0.68, 0], [0.3, 0.36, 2], [0.7, 0.68, 1], [0.7, 0.36, 5], [0.3, 0.68, 6], [0.95, 0.5, 0]];
      for (di = 0; di < dec.length; di++) { var dm = A.snack[dec[di][2]]; if (dm) { c.save(); c.globalAlpha = 0.12; c.translate(F.x + F.w * dec[di][0], F.y + F.h * dec[di][1]); c.rotate(di * 0.7 - 1); c.drawImage(dm, -F.h * 0.09, -F.h * 0.09, F.h * 0.18, F.h * 0.18); c.restore(); } }
    } else if (W.dec === 'ice') {
      for (di = 0; di < 7; di++) { c.save(); c.globalAlpha = 0.14; c.translate(F.x + F.w * ((di * 0.37 + 0.1) % 1), F.y + F.h * ((di * 0.23 + 0.15) % 1)); c.rotate(di + T * 0.05); icon('snow', 0, 0, F.h * 0.16); c.restore(); }
      for (di = 0; di < 26; di++) { var sx = F.x + ((di * 53 + T * 14 * (0.5 + (di % 3) * 0.3)) % F.w), sy = F.y + ((di * 37 + T * 22) % F.h); c.globalAlpha = 0.55; G.circle(sx + Math.sin(T + di) * 6, sy, 1.5 + (di % 3), '#fff'); } c.globalAlpha = 1;
    } else {
      for (di = 0; di < 6; di++) { c.save(); c.globalAlpha = 0.1; c.translate(F.x + F.w * ((di * 0.31 + 0.12) % 1), F.y + F.h * ((di * 0.27 + 0.2) % 1)); c.rotate(Math.sin(T * 0.4 + di) * 0.2); icon('flame', 0, 0, F.h * 0.16); c.restore(); }
      for (di = 0; di < 24; di++) { var ex = F.x + ((di * 61 + Math.sin(T + di) * 20) % F.w + F.w) % F.w, ey = F.y + F.h - ((di * 41 + T * 26 * (0.6 + (di % 3) * 0.3)) % F.h); c.globalAlpha = 0.6 * (1 - (F.y + F.h - ey) / F.h); G.circle(ex, ey, 1.6 + (di % 3) * 0.7, '#ffb04a'); } c.globalAlpha = 1;
    }
  }
  function drawField() {
    var c = G.ctx, F = L.F, W = R.W; buildPath();
    plate(F.x, F.y, F.w, F.h, 18, W.field);
    c.save(); G.rrPath(F.x, F.y, F.w, F.h, 18); c.clip();
    for (var gx = 0; gx < F.w; gx += 40) for (var gy = 0; gy < F.h; gy += 40) if (((gx + gy) / 40) % 2 === 0) { c.fillStyle = W.tile; c.fillRect(F.x + gx, F.y + gy, 40, 40); }
    drawDeco(F, W);
    var pts = PATH.pts, pw = Math.min(36, F.h * 0.1);
    function stroke(w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); c.stroke(); }
    if (W.dec === 'ember') { c.globalAlpha = 0.35 + 0.15 * Math.sin(T * 3); stroke(pw + 22, '#ff6a2e'); c.globalAlpha = 1; }
    stroke(pw + 10, W.pOut); stroke(pw, W.pMid); stroke(pw - 8, W.pIn);
    c.setLineDash([8, 14]); c.lineDashOffset = -T * 20; stroke(3, W.pDash); c.setLineDash([]);
    c.restore();
    var h0 = pts[0]; icon('hole', h0.x + 6, h0.y, pw * 1.6);
    var pe = pts[pts.length - 1], ps = Math.min(70, F.h * 0.22), pb = R.pantryHit > 0 ? Math.sin(T * 50) * 3 * R.pantryHit : 0;
    G.ellipse(pe.x + 14, pe.y + ps * 0.4, ps * 0.5, ps * 0.12, 'rgba(30,8,50,0.4)');
    icon('crate', pe.x + 14 + pb, pe.y - ps * 0.1, ps); var snk = [0, 2, 3];
    for (var i = 0; i < 3; i++) { var im = A.snack[snk[i]]; if (im) c.drawImage(im, pe.x + 14 + (i - 1) * ps * 0.3 - ps * 0.16 + pb, pe.y - ps * 0.62 - (i === 1 ? 6 : 0), ps * 0.32, ps * 0.32); }
    txt('PANTRY', pe.x + 14, pe.y + ps * 0.62, 11, '#fff', 'center', { sw: 3 });
    var ms = Math.min(52, F.h * 0.17), mj = Math.abs(Math.sin(T * 2.4)) * 3 + (R.pantryHit > 0 ? 8 * R.pantryHit : 0);
    if (R.rushT > 0) mj += Math.abs(Math.sin(T * 14)) * 4;
    if (A.mascot) { G.ellipse(pe.x - ps * 0.85, pe.y + ms * 0.2, ms * 0.3, ms * 0.07, 'rgba(30,8,50,0.35)'); c.drawImage(A.mascot, pe.x - ps * 0.85 - ms / 2, pe.y - ms * 0.8 - mj, ms, ms); }
    var list = R.en.slice().sort(function (a, b) { return ePos(a).y - ePos(b).y; });
    for (i = 0; i < list.length; i++) drawEnemy(list[i]);
    for (i = 0; i < R.pr.length; i++) drawProj(R.pr[i]);
    if (R.frz > 0) { c.globalAlpha = Math.min(0.35, R.frz * 0.7); c.fillStyle = '#9ae8ff'; G.rrPath(F.x, F.y, F.w, F.h, 18); c.fill(); c.globalAlpha = 1; }
    // boss bar
    if (R.bossRef && !R.bossRef.dead) {
      var b = R.bossRef, bw = F.w * 0.6, bx = F.x + F.w / 2 - bw / 2, by = F.y + 8;
      G.fillRR(bx, by, bw, 16, 8, '#2a1538', O, 2.5); G.fillRR(bx + 2, by + 2, Math.max(0, (bw - 4) * b.hp / b.mhp), 12, 6, G.lg(0, by, 0, by + 14, ['#ff8a7a', TO])); txt(b.d.name, F.x + F.w / 2, by + 9, 10, '#fff', 'center', { sw: 3 });
    }
    if (R.aim === 'bomb' && L.F && G.ptr.x >= F.x && G.ptr.x <= F.x + F.w && G.ptr.y >= F.y && G.ptr.y <= F.y + F.h) {
      var rx = G.ptr.x, ry = G.ptr.y; c.globalAlpha = 0.4; G.circle(rx, ry, 70, '#ff7a3a'); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(rx, ry, 70, 0, 6.28); c.stroke(); c.setLineDash([]);
      icon('bomb', rx, ry, 26);
    }
  }
  function drawEnemy(e) {
    var c = G.ctx, p = ePos(e), im = A.enemy[e.art]; if (!im) return; var s = e.sz, face = Math.cos(posAt(e.f).ang) < -0.1 ? -1 : 1, sq = 1 + Math.sin(T * 10 + e.ph) * 0.04;
    if (e.fl > 0) sq += 0.12;
    var gy = p.y + (e.air ? 14 : 0);
    G.ellipse(p.x, gy + s * (e.air ? 0.5 : 0.4), s * (e.air ? 0.26 : 0.34), s * 0.08, 'rgba(30,8,50,0.35)');
    c.save(); c.translate(p.x, p.y); c.scale(face * sq, 2 - sq > 0 ? (2 - sq) : 1); if (e.k === 'b2' && e.dash > 0) c.rotate(0.15); if (e.d.boss) c.translate(0, Math.sin(T * 3) * 1.5);
    c.drawImage(im, -s / 2, -s * 0.55, s, s);
    if (e.fl > 0) { c.globalAlpha = Math.min(0.8, e.fl * 7); c.drawImage(A.enemyFlash[e.art], -s / 2, -s * 0.55, s, s); c.globalAlpha = 1; }
    c.restore();
    if (e.armFl > 0) { c.globalAlpha = e.armFl * 6; G.star(p.x + s * 0.15, p.y - s * 0.3, 9, 4, '#fff', '#aab8d4', 1.5, T * 8); c.globalAlpha = 1; }
    if (e.sl > 0) { c.globalAlpha = 0.75; G.ellipse(p.x, gy + s * 0.32, s * 0.42, s * 0.12, 'rgba(154,232,255,0.6)', '#9ae8ff', 2); c.globalAlpha = 1; }
    if (e.fz > 0) { c.globalAlpha = 0.6; G.fillRR(p.x - s * 0.4, p.y - s * 0.5, s * 0.8, s * 0.85, 10, 'rgba(190,240,255,0.7)', '#fff', 2); c.globalAlpha = 1; }
    if (e.dot > 0) { c.globalAlpha = 0.9; G.circle(p.x - s * 0.2 + Math.sin(T * 9) * 3, p.y - s * 0.62 - Math.abs(Math.sin(T * 7)) * 3, 3, e.dotC); G.circle(p.x + s * 0.2, p.y - s * 0.55, 2.4, e.dotC); c.globalAlpha = 1; }
    if ((e.hp < e.mhp && !e.d.boss) || false) {
      var bw = s * 0.8, by = p.y - s * 0.68; G.fillRR(p.x - bw / 2, by, bw, 6, 3, '#2a1538', O, 1.5);
      G.fillRR(p.x - bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * e.hp / e.mhp), 4, 2, MI);
    }
  }
  function drawProj(p) {
    var c = G.ctx, ty = TY[p.t]; c.save(); c.translate(p.x, p.y);
    if (p.t === 0 || p.t === 2 || p.t === 3) { c.rotate(p.ang); var im = A.snack[ty.art], s = p.t === 3 ? 22 : 20; if (im) c.drawImage(im, -s / 2, -s / 2, s, s); }
    else if (p.t === 1) { G.circle(0, 0, 4.5, p.crit ? '#ffe14a' : '#ffd35a', O, 2); }
    else if (p.t === 4) { c.rotate(p.ang * 2); G.star(0, 0, 8, 4, '#7ac8ff', O, 2); }
    else { G.circle(0, 0, 5, '#ff9ac0', O, 2); G.circle(-1, -1, 1.6, '#fff'); }
    c.restore();
  }
  function drawTower(tw, x, y, s, o) {
    o = o || {}; var c = G.ctx, ty = TY[tw.t], im = A.snack[ty.art]; if (!im) return;
    var l = tw.l, size = s * (0.84 + 0.028 * l), bob = Math.sin(T * 2.4 + tw.ph) * 1.2;
    var pop = o.pop !== undefined ? o.pop : spring(tw.pop), sx = pop, sy = pop, dy = 0;
    if (tw.drop !== undefined) { var u = tw.drop; dy = -(1 - ease(u)) * 40; pop = ease(u); sx = pop * 0.9; sy = pop * 1.1; }
    var rc = tw.rc || 0; sx *= 1 + 0.07 * rc; sy *= 1 - 0.1 * rc;
    if (tw.land > 0) { var lk = tw.land / 0.3; sx *= 1 + 0.18 * lk; sy *= 1 - 0.2 * lk; }
    if (l >= 4) { var gc = LVCOL[l - 1]; c.globalAlpha = 0.35 + 0.15 * Math.sin(T * 4 + tw.ph); G.ellipse(x, y + size * 0.3, size * 0.5, size * 0.17, gc); c.globalAlpha = 1; }
    if (tw.buff > 0) { c.globalAlpha = 0.5; G.ellipse(x, y + size * 0.36, size * 0.45, size * 0.1, '#ff9ac0'); c.globalAlpha = 1; }
    if (R.rushT > 0 && !o.noRush) { c.globalAlpha = 0.45 + 0.25 * Math.sin(T * 14); G.ellipse(x, y + size * 0.34, size * 0.5, size * 0.14, '#ffb02e'); c.globalAlpha = 1; }
    G.ellipse(x, y + size * 0.36, size * 0.34, size * 0.075, 'rgba(40,10,60,0.32)');
    c.save(); c.translate(x, y + size * 0.4 + dy + bob * 0.5); c.scale(sx, sy); if (o.rot) c.rotate(o.rot);
    c.drawImage(im, -size / 2, -size * 0.93, size, size); c.restore();
    var bx = x + s * 0.33, by = y - s * 0.33, br = s * 0.16, col = LVCOL[l - 1];
    if (l >= 7) col = 'hsl(' + ((T * 120) % 360) + ',90%,65%)';
    G.circle(bx, by + 1.5, br, 'rgba(30,8,50,0.4)'); G.circle(bx, by, br, col, O, 2.5); txt(String(l), bx, by + 1, br * 1.25, '#3b1f4a', 'center', { stroke: 'rgba(255,255,255,0.0)', sw: 0 });
    if (tw.b) { var ax = x - s * 0.33, ay = y - s * 0.33; G.circle(ax, ay, br * 0.9, tw.b === 1 ? '#ff8a5a' : '#6ad4ff', O, 2); txt(tw.b === 1 ? 'A' : 'B', ax, ay + 1, br * 1.1, '#fff', 'center', { sw: 2 }); }
    else if (l >= 3 && !o.noRush) { var pu = 0.5 + 0.5 * Math.sin(T * 6 + tw.ph); c.globalAlpha = 0.6 + 0.4 * pu; G.circle(x - s * 0.33, y - s * 0.33, br * (0.8 + 0.2 * pu), SU, O, 2); txt('!', x - s * 0.33, y - s * 0.33 + 1, br * 1.3, O, 'center', { sw: 0, stroke: 'rgba(0,0,0,0)' }); c.globalAlpha = 1; }
  }
  function drawBoard() {
    if (drag && !drag.moved && Math.hypot(G.ptr.x - drag.sx, G.ptr.y - drag.sy) > 12) drag.moved = true;
    var c = G.ctx; plate(L.bx, L.by, L.bw, L.bh, 16, R.W.dec === 'ice' ? '#244e86' : R.W.dec === 'ember' ? '#52202a' : '#3a2575');
    var i, hintOn = R.hint !== -1 && R.hint, dm = drag ? R.board[drag.i] : null;
    for (i = 0; i < NC; i++) {
      var p = cellXY(i), cs = L.cs, tw = R.board[i], on = dm && drag.i !== i && canMerge(drag.i, i);
      G.fillRR(p.x - cs / 2 + 2, p.y - cs / 2 + 2, cs - 4, cs - 4, 10, on ? 'rgba(79,209,165,0.5)' : (i % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.15)'), on ? MI : 'rgba(0,0,0,0.12)', on ? 3 : 1.5);
      if (on) { c.globalAlpha = 0.5 + 0.5 * Math.sin(T * 10); G.fillRR(p.x - cs / 2 + 2, p.y - cs / 2 + 2, cs - 4, cs - 4, 10, null, '#fff', 3); c.globalAlpha = 1; }
      if (hintOn && (R.hint[0] === i || R.hint[1] === i)) { c.globalAlpha = 0.4 + 0.4 * Math.sin(T * 7); G.fillRR(p.x - cs / 2 + 2, p.y - cs / 2 + 2, cs - 4, cs - 4, 10, null, SU, 4); c.globalAlpha = 1; }
      if (sel === i) G.fillRR(p.x - cs / 2 + 1, p.y - cs / 2 + 1, cs - 2, cs - 2, 11, 'rgba(255,255,255,0.18)', '#fff', 3);
    }
    for (i = 0; i < NC; i++) {
      tw = R.board[i]; if (!tw || tw.hide > 0) continue; if (drag && drag.i === i && drag.moved) { p = cellXY(i); c.globalAlpha = 0.3; drawTower(tw, p.x, p.y, L.cs, { pop: 1, noRush: 1 }); c.globalAlpha = 1; continue; }
      p = cellXY(i); drawTower(tw, p.x, p.y, L.cs);
      if (!G.ptr.down) tipFor(p.x - L.cs / 2, p.y - L.cs / 2, L.cs, L.cs, TY[tw.t].n + '  Lv ' + tw.l, towerTip(tw));
    }
    for (i = 0; i < R.mg.length; i++) {
      var m = R.mg[i]; if (m.t > 0.17) continue; var u = ease(m.t / 0.17), ax = m.x1 + (m.x2 - m.x1) * u, ay = m.y1 + (m.y2 - m.y1) * u, s = L.cs * (0.84 + 0.028 * m.l);
      band(m.ox, m.oy, ax, ay, 1 - u);
      var im = A.snack[m.art]; if (im) { c.save(); c.translate(ax, ay + s * 0.4); c.scale(1 + 0.3 * (1 - u), 1 - 0.2 * (1 - u)); c.drawImage(im, -s / 2, -s * 0.93, s, s); c.restore(); }
    }
    if (drag && dm && drag.moved) {
      var o = cellXY(drag.i), px = G.ptr.x, py = G.ptr.y - L.cs * 0.25; band(o.x, o.y, px, py, 1);
      G.ellipse(px, py + L.cs * 0.45, L.cs * 0.35, L.cs * 0.08, 'rgba(30,8,50,0.35)'); drawTower(dm, px, py, L.cs * 1.12, { pop: 1, noRush: 1 });
    }
  }
  function towerTip(tw) {
    var ty = TY[tw.t], ls = [ty.role, 'Damage ' + G.fmt(twDmg(tw)) + '   Rate ' + twRate(tw).toFixed(1) + '/s'];
    if (tw.l >= 3 && !tw.b) ls.push('Tap to pick an upgrade'); else if (tw.b) ls.push(ty.br[tw.b - 1].n);
    return ls;
  }
  function band(x1, y1, x2, y2, k) {
    var c = G.ctx, d = Math.hypot(x2 - x1, y2 - y1); if (d < 6) return; var w = Math.max(3, 14 * (1 - Math.min(1, d / (L.cs * 4))) + 4) * k + 2;
    c.lineCap = 'round'; c.strokeStyle = O; c.lineWidth = w + 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = '#ff9ac0'; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function drawFxList() {
    var c = G.ctx, i, f;
    for (i = 0; i < R.fx.length; i++) {
      f = R.fx[i]; var u = f.t / f.life;
      if (f.k === 'ring') { c.globalAlpha = 1 - u; c.strokeStyle = f.col; c.lineWidth = 4 * (1 - u) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * ease(u)), 0, 6.28); c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'star') { c.globalAlpha = 1 - u; G.star(f.x, f.y, f.r, 5, '#ffe14a', O, 1.5, f.rot); c.globalAlpha = 1; }
      else if (f.k === 'chunk') { c.globalAlpha = 1 - u * u; c.save(); c.translate(f.x, f.y); c.rotate(f.rot); G.fillRR(-f.r / 2, -f.r / 2, f.r, f.r, 1.5, f.col, O, 1.5); c.restore(); c.globalAlpha = 1; }
      else if (f.k === 'boom') { c.globalAlpha = 1 - u; var rg = c.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r * (0.4 + 0.8 * ease(u))); rg.addColorStop(0, '#fff6a0'); rg.addColorStop(0.5, '#ff9a3a'); rg.addColorStop(1, 'rgba(255,60,20,0)'); c.fillStyle = rg; c.beginPath(); c.arc(f.x, f.y, f.r * (0.4 + 0.8 * ease(u)), 0, 6.28); c.fill(); c.globalAlpha = 1; }
      else if (f.k === 'beam') { c.globalAlpha = 1 - u; c.strokeStyle = f.col; c.lineWidth = 5 * (1 - u) + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x1, f.y1); c.lineTo(f.x2, f.y2); c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'ghost') { var im = A.enemyFlash[f.art]; if (im) { c.globalAlpha = 0.8 * (1 - u); var s = f.sz * (1 + u * 0.6); c.drawImage(im, f.x - s / 2, f.y - s * 0.55 - u * 14, s, s); c.globalAlpha = 1; } }
    }
    for (i = 0; i < R.cf.length; i++) {
      f = R.cf[i]; if (f.t < 0) continue; var k = f.t / 0.7, tx = L.coinPos.x, ty = L.coinPos.y, e = k * k * (3 - 2 * k);
      var x = f.sx + (tx - f.sx) * e + f.cx * Math.sin(k * 3.14), y = f.sy + (ty - f.sy) * e + f.cy * Math.sin(k * 3.14);
      icon('coin', x, y, 16 + 4 * Math.sin(k * 3.14));
    }
  }
  function drawButtons() {
    var c = G.ctx, s = L.sum, cost = summonCost(), can = R.coins >= cost, sh = R.sumShake > 0 ? Math.sin(T * 60) * 3 : 0;
    var full = emptyCells().length === 0;
    G.button(s.x + sh, s.y, s.w, s.h, '', { color: '#3fbf5f', fn: wrapFn(function () { summon(false); }) });
    if (!can) G.fillRR(s.x + sh, s.y, s.w, s.h, 10, 'rgba(20,10,40,0.35)');
    var th = Math.min(s.h * 0.8, 44); var ut = unlockedTypes(), ti = A.snack[TY[ut[Math.floor(T * 1.2) % ut.length]].art];
    if (ti) c.drawImage(ti, s.x + sh + 6, s.y + (s.h - th) / 2 - 1, th, th);
    txt(full ? 'BOARD FULL' : 'SUMMON', s.x + sh + s.w / 2 + 16, s.y + s.h * 0.33, Math.min(s.h * 0.34, 18), '#fff', 'center', { maxW: s.w - th - 14 });
    icon('coin', s.x + sh + s.w / 2 - 12, s.y + s.h * 0.72, 18); txt(String(cost), s.x + sh + s.w / 2 + 2, s.y + s.h * 0.72, 17, can ? SU : '#ff9a8a', 'left');
    tipFor(s.x, s.y, s.w, s.h, 'Summon  [Space]', ['Costs rise with every summon.', 'Same snack + same level = merge!']);
    var sp = L.spd; G.button(sp.x, sp.y, sp.w, sp.h, '', { color: R.speed > 1 ? '#ffb02e' : '#6a58c8', fn: wrapFn(function () { R.speed = R.speed === 1 ? 2 : 1; sfx('click'); }) });
    txt('x' + R.speed, sp.x + sp.w / 2, sp.y + sp.h * 0.34, Math.min(20, sp.h * 0.4), '#fff', 'center'); txt('SPEED', sp.x + sp.w / 2, sp.y + sp.h * 0.74, 10, '#fff', 'center', { sw: 2.5 }); tipFor(sp.x, sp.y, sp.w, sp.h, 'Game speed  [X]', ['Toggle 1x / 2x.']);
    for (var i = 0; i < 3; i++) drawAbility(i);
    var a = L.ad;
    if (R.boost > 0) G.button(a.x, a.y, a.w, a.h, 'x2 COINS ' + Math.ceil(R.boost) + 's', { color: '#e0409a', size: 13 });
    else G.button(a.x, a.y, a.w, a.h, 'AD: x2 COINS (60s)', { color: '#e0409a', size: 12, fn: wrapFn(function () { G.watchAd(function () { R.boost = 60; sfx('win'); G.toast('Double coins for 60s!'); Platform.happyTime(); }); }) });
  }
  function drawAbility(i) {
    var c = G.ctx, r = L.ab[i], ab = R.ab[i], A0 = ABIL[i], rd = ab.cd <= 0, aim = R.aim === 'bomb' && i === 0, dn = G.isPressed(r.x, r.y, r.w, r.h), oy = dn ? 2 : 0;
    G.fillRR(r.x, r.y + 3, r.w, r.h, 12, rd ? G.shade(A0.col, -0.3) : '#2a2050');
    G.fillRR(r.x, r.y + oy, r.w, r.h, 12, rd ? G.lg(0, r.y, 0, r.y + r.h, [G.shade(A0.col, 0.2), A0.col]) : '#4a3a7a', O, 3);
    if (rd) { c.globalAlpha = 0.25 + 0.2 * Math.sin(T * 5 + i); G.fillRR(r.x + 2, r.y + oy + 2, r.w - 4, r.h * 0.4, 10, '#fff'); c.globalAlpha = 1; }
    var isz = Math.min(r.h - 14, r.w * 0.5); c.globalAlpha = rd ? 1 : 0.55; icon(A0.ic, r.x + r.w / 2, r.y + oy + r.h * 0.42, isz); c.globalAlpha = 1;
    if (ab.rdy > 0) { c.globalAlpha = ab.rdy; G.fillRR(r.x, r.y, r.w, r.h, 12, null, '#fff', 4); c.globalAlpha = 1; }
    if (!rd) {
      var fr = ab.cd / ab.max; c.save(); G.rrPath(r.x, r.y + oy, r.w, r.h, 12); c.clip(); c.fillStyle = 'rgba(15,8,40,0.5)'; c.fillRect(r.x, r.y + oy, r.w, r.h * fr); c.restore();
      txt(Math.ceil(ab.cd) + 's', r.x + r.w / 2, r.y + oy + r.h * 0.44, Math.min(18, r.h * 0.36), '#fff', 'center');
    }
    var lbl = aim ? 'TAP FIELD' : (i === 2 && R.rushT > 0 ? Math.ceil(R.rushT) + 's' : A0.n);
    txt(lbl, r.x + r.w / 2, r.y + oy + r.h - 8, 9, aim ? SU : '#fff', 'center', { sw: 2.5, maxW: r.w - 4 });
    if (aim) { c.globalAlpha = 0.6 + 0.4 * Math.sin(T * 10); G.fillRR(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14, null, SU, 3); c.globalAlpha = 1; }
    G.hit(r.x, r.y, r.w, r.h, wrapFn(function () { useAbility(i); }));
    tipFor(r.x, r.y, r.w, r.h, A0.n + '  [' + A0.key + ']', [A0.d, 'Cooldown ' + Math.round(ab.max) + 's']);
  }
  function drawBanner() {
    var b = R.banner; if (!b) return; var c = G.ctx, F = L.F, dur = b.sub ? 2.4 : 1.6, u = b.t / dur, a = u < 0.08 ? u / 0.08 : u > 0.8 ? (1 - u) / 0.2 : 1, sc = 1 + 0.3 * Math.max(0, 1 - b.t * 6);
    c.save(); c.globalAlpha = G.clamp(a, 0, 1); c.translate(F.x + F.w / 2, F.y + F.h * 0.33); c.scale(sc, sc);
    var hh = b.sub ? 66 : 48; G.fillRR(-F.w * 0.4, -24, F.w * 0.8, hh, 24, 'rgba(30,8,50,0.78)'); txt(b.s, 0, 1, Math.min(30, F.w * 0.075), b.col, 'center', { maxW: F.w * 0.76 });
    if (b.sub) { var ls = wrapText(b.sub, F.w * 0.74, 11); G.text(ls[0], 0, 26, { size: 11, color: '#fff', align: 'center', maxW: F.w * 0.74 }); if (ls[1]) G.text(ls[1], 0, 26, { size: 11, align: 'center', maxW: 1 }); }
    c.restore();
  }
  function drawBossIntro() {
    if (R.bossIntro <= 0) return; var c = G.ctx, F = L.F, u = 1 - R.bossIntro / 2.4, a = Math.sin(Math.min(1, u) * 3.14);
    c.globalAlpha = 0.45 * a; c.fillStyle = '#ff2a3a'; c.fillRect(0, 0, G.W, 16); c.fillRect(0, G.H - 16, G.W, 16); c.globalAlpha = 1;
    var sl = ease(Math.min(1, u * 2.5)); c.save(); c.globalAlpha = G.clamp(a * 1.6, 0, 1); c.translate(F.x + F.w * (1.2 - 0.7 * sl), F.y + F.h * 0.62);
    G.fillRR(-F.w * 0.36, -30, F.w * 0.72, 60, 14, 'rgba(60,10,30,0.85)', TO, 3); txt('WARNING', -F.w * 0.1, -8, 16, TO, 'center', { sw: 4 }); txt(R.bossName, -F.w * 0.1, 14, Math.min(24, F.w * 0.06), '#fff', 'center', { maxW: F.w * 0.5 });
    c.restore();
  }
  function drawCards() {
    if (!R.cards) return; var c = G.ctx, W = G.W, H = G.H, cw = G.portrait ? 124 : 158, ch = G.portrait ? 190 : 200, gap = 8, tw = cw * 3 + gap * 2, x0 = (W - tw) / 2, y0 = (H - ch) / 2 + 10;
    c.fillStyle = 'rgba(20,8,40,0.65)'; c.fillRect(0, 0, W, H); G.hit(0, 0, W, H, function () {});
    G.fillRR(W / 2 - 80, y0 + ch + 14, 160, 8, 4, 'rgba(0,0,0,0.4)'); G.fillRR(W / 2 - 80, y0 + ch + 14, 160 * G.clamp(R.cardT / 12, 0, 1), 8, 4, SU);
    txt('CHOOSE A BONUS', W / 2, y0 - 34, G.portrait ? 24 : 28, SU, 'center');
    R.cards.forEach(function (k, i) {
      var cd = CARDS[k], x = x0 + i * (cw + gap), y = y0 + Math.sin(T * 3 + i) * 3, press = G.isPressed(x, y, cw, ch);
      plate(x, y + (press ? 2 : 0), cw, ch, 16, '#fff3d6'); G.fillRR(x + 5, y + 5 + (press ? 2 : 0), cw - 10, 56, 10, '#7a52c8');
      icon(cd.ic, x + cw / 2, y + 33 + (press ? 2 : 0), 44);
      G.text(cd.t, x + cw / 2, y + 82, { size: 15, color: O, align: 'center', maxW: cw - 12 });
      wrapText(cd.d, cw - 18, 13).forEach(function (t, j) { G.text(t, x + cw / 2, y + 108 + j * 17, { size: 13, color: '#6a4a7a', align: 'center', maxW: cw - 12 }); });
      G.button(x + 12, y + ch - 46, cw - 24, 34, 'PICK', { color: '#3fbf5f', size: 15, fn: function () { pickCard(i); } });
      G.hit(x, y, cw, ch, function () { pickCard(i); });
    });
  }
  /* tower info panel (overlay on the field) */
  function drawPanel() {
    if (sel < 0 || !R.board[sel]) { sel = -1; return; }
    var tw = R.board[sel], ty = TY[tw.t], c = G.ctx, F = L.F, pw = Math.min(F.w - 16, 400), ph = tw.l >= 3 && !tw.b ? 128 : 92, x = F.x + (F.w - pw) / 2, y = F.y + F.h - ph - 8;
    plate(x, y, pw, ph, 14, 'rgba(46,26,94,0.96)'); G.hit(x, y, pw, ph, function () {});
    var im = A.snack[ty.art]; if (im) c.drawImage(im, x + 6, y + 6, 46, 46);
    txt(ty.n + '  Lv ' + tw.l, x + 58, y + 17, 15, SU, 'left', { maxW: pw - 110 });
    G.text(ty.role, x + 58, y + 36, { size: 11, color: '#d8c8ff', maxW: pw - 110 });
    var am = ty.am, dps = twDmg(tw) * twRate(tw);
    G.text('Dmg ' + G.fmt(twDmg(tw)) + '   Rate ' + twRate(tw).toFixed(1) + '/s   DPS ' + G.fmt(dps), x + 12, y + 62, { size: 12, color: '#fff', maxW: pw - 24 });
    G.text('vs armor x' + (tw.t === 3 && tw.b === 2 ? 1.3 : am) + '  -  ' + (tw.b ? ty.br[tw.b - 1].n + ': ' + ty.br[tw.b - 1].d : ty.d), x + 12, y + 80, { size: 10, color: '#bfb0ee', bold: false, maxW: pw - 24 });
    // close
    G.circle(x + pw - 18, y + 18, 11, '#fff', O, 2.5); G.ctx.strokeStyle = '#5b6575'; G.ctx.lineWidth = 2.5; G.ctx.beginPath(); G.ctx.moveTo(x + pw - 22, y + 14); G.ctx.lineTo(x + pw - 14, y + 22); G.ctx.moveTo(x + pw - 14, y + 14); G.ctx.lineTo(x + pw - 22, y + 22); G.ctx.stroke();
    G.hit(x + pw - 32, y + 4, 28, 28, function () { sel = -1; sfx('click'); });
    var sv = Math.round(4 * Math.pow(2, tw.l - 1));
    if (tw.l >= 3 && !tw.b) {
      for (var b = 1; b <= 2; b++) (function (b) {
        var bw = (pw - 36) / 2 - 22, bx = x + 12 + (b - 1) * (bw + 8);
        G.button(bx, y + 90, bw, 32, (b === 1 ? 'A  ' : 'B  ') + ty.br[b - 1].n, { color: b === 1 ? '#ff8a5a' : '#4aa8e8', size: 11, fn: function () { pickBranch(sel, b); } });
        tipFor(bx, y + 90, bw, 32, ty.br[b - 1].n, wrapText(ty.br[b - 1].d, 220, 12));
      })(b);
      G.button(x + pw - 12 - 44, y + 90, 44, 32, '$' + sv, { color: '#8a7ab8', size: 12, fn: function () { sellTower(sel); } });
    } else G.button(x + pw - 12 - 70, y + 56, 70, 26, 'Sell +' + sv, { color: '#8a7ab8', size: 11, fn: function () { sellTower(sel); } });
  }
  function finger(x, y) {
    var c = G.ctx, k = (T * 0.9) % 1; c.save(); c.translate(x, y); c.globalAlpha = 0.9; c.beginPath(); c.arc(0, 0, 22 + 6 * Math.sin(T * 6), 0, 6.28); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; c.stroke();
    G.fillRR(-9, -4, 18, 34, 9, CR, O, 3); G.circle(0, 0, 11, CR, O, 3); c.restore();
  }
  function drawTutorial() {
    if (!R || R.over || R.win || R.cards) return;
    if (R.tutStep === 0) {
      var a = cellXY(7), b = cellXY(8), k = (T * 0.8) % 1, u = k < 0.15 ? 0 : k < 0.7 ? ease((k - 0.15) / 0.55) : 1;
      finger(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + 10);
      txt('DRAG TO MERGE!', L.bx + L.bw / 2, L.by + L.bh - L.cs * 0.45, 17, '#ffe14a', 'center', { sw: 4 });
    } else if (R.tutStep === 1 && S.tut < 2) {
      var s = L.sum; finger(s.x + s.w * 0.7, s.y + s.h * 0.55); txt('SUMMON MORE SNACKS!', L.bx + L.bw / 2, L.by + L.bh - L.cs * 0.45, 15, '#ffe14a', 'center', { sw: 4 });
    } else if (R.branchHint !== false && R.branchHint !== undefined && R.hintT > 0 && sel < 0 && R.board[R.branchHint]) {
      var q = cellXY(R.branchHint); finger(q.x, q.y + 6); txt('TAP FOR UPGRADE!', L.bx + L.bw / 2, L.by + L.bh - L.cs * 0.45, 15, '#ffe14a', 'center', { sw: 4 });
    }
  }
  /* end screens */
  function stars3(cx, y, n, u, sz) {
    for (var i = 0; i < 3; i++) {
      var on = i < n, t = G.clamp(u * 4 - i * 0.9 - 0.3, 0, 1), s = sz * (i === 1 ? 1.2 : 1), sc = on ? spring(t) : 1;
      var x = cx + (i - 1) * sz * 1.25, yy = y + (i === 1 ? -sz * 0.18 : 0), c = G.ctx; c.save(); c.translate(x, yy); c.scale(sc, sc); c.rotate((i - 1) * 0.25);
      c.globalAlpha = on ? (t > 0 ? 1 : 0) : 0.35; if (!on) c.filter = 'none';
      if (on) icon('star', 0, 0, s); else { G.star(0, 0, s * 0.45, 5, '#4a3a7a', O, 2.5); }
      c.restore(); c.globalAlpha = 1;
      if (on && t > 0 && t < 0.06 && !R.starSnd[i]) { R.starSnd[i] = 1; sfx('star', i); }
    }
  }
  function drawEnd() {
    if (!R.over && !R.win) return; var c = G.ctx, W = G.W, H = G.H; if (!R.starSnd) R.starSnd = [];
    c.fillStyle = 'rgba(20,8,40,0.72)'; c.fillRect(0, 0, W, H); G.hit(0, 0, W, H, function () {});
    var win = R.win, pw = Math.min(W - 24, 372), ph = win ? 392 : 340, x = (W - pw) / 2, y = Math.max(8, (H - ph) / 2), u = ease(R.endT * 3);
    c.save(); c.translate(W / 2, y + ph / 2); c.scale(0.7 + 0.3 * u, 0.7 + 0.3 * u); c.translate(-W / 2, -(y + ph / 2));
    var hc = win ? '#3fbf5f' : '#e8463c';
    plate(x, y, pw, ph, 20, '#fffdf3'); G.fillRR(x, y, pw, 48, 20, hc); G.fillRR(x, y + 24, pw, 24, 0, hc); G.fillRR(x, y + 44, pw, 4, 0, win ? '#2a9a46' : '#c02e3a');
    txt(win ? (R.mode === 'daily' ? 'DAILY CLEARED!' : 'STAGE CLEARED!') : 'PANTRY RAIDED!', W / 2, y + 25, 24, '#fff', 'center', { maxW: pw - 20 });
    var cy = y + 58;
    if (win) {
      stars3(W / 2, cy + 38, R.stars, R.endT, 44);
      G.text(R.cfg.name, W / 2, cy + 86, { size: 18, color: O, align: 'center', maxW: pw - 30 });
      G.text('Hearts lost: ' + R.lost + '   Raiders: ' + R.kills, W / 2, cy + 108, { size: 13, color: '#6a4a7a', align: 'center' });
      if (R.mode === 'stage') G.text(R.firstClear ? 'FIRST CLEAR!' : (R.stars > R.oldStars ? 'NEW BEST RATING!' : 'Best: ' + S.rs[R.cfg.g] + ' stars'), W / 2, cy + 128, { size: 13, color: '#e0409a', align: 'center' });
      if (R.mode === 'daily') G.text(R.firstDaily ? 'Streak: ' + S.daily.streak + ' day' + (S.daily.streak > 1 ? 's' : '') : 'Already won today - practice run', W / 2, cy + 128, { size: 13, color: '#e0409a', align: 'center' });
      cy += 140;
    } else {
      if (A.mascot) c.drawImage(A.mascot, x + 14, cy, 64, 64);
      G.text(R.mode === 'endless' ? 'Reached wave ' + R.wave : R.cfg.name + '  -  wave ' + R.wave + '/' + R.nW, x + pw / 2 + 30, cy + 16, { size: 17, color: O, align: 'center', maxW: pw - 110 });
      G.text('Raiders defeated: ' + R.kills, x + pw / 2 + 30, cy + 42, { size: 14, color: '#6a4a7a', align: 'center', maxW: pw - 110 });
      G.text(R.mode === 'endless' ? (R.newBest ? 'NEW BEST!' : 'Best: wave ' + S.best) : 'Try a different upgrade!', x + pw / 2 + 30, cy + 62, { size: 14, color: R.newBest ? '#e0409a' : '#6a4a7a', align: 'center', maxW: pw - 110 });
      cy += 76;
    }
    icon('gem', x + pw / 2 - 52, cy + 14, 28); G.text('+' + R.credited + ' sprinkles', x + pw / 2 - 30, cy + 15, { size: 19, color: '#c0307a', align: 'left' });
    var by = cy + 36, bh = 38, gp = 7;
    if (win) {
      if (!R.doubled && R.credited > 0) G.button(x + 18, by, pw - 36, bh, 'AD: DOUBLE SPRINKLES  (+' + R.credited + ')', { color: '#e0409a', size: 13, fn: function () { G.watchAd(function () { R.doubled = true; S.spr += R.credited; S.stat.sprEarned += R.credited; R.credited *= 2; G.saveNow(); sfx('win'); }); } });
      else G.button(x + 18, by, pw - 36, bh, R.credited > 0 ? 'SPRINKLES DOUBLED!' : 'NO REWARD (REPLAY)', { disabled: true, size: 13 });
    } else {
      if (!R.revived) G.button(x + 18, by, pw - 36, bh, 'AD: REVIVE  (+3 hearts)', { color: '#e0409a', size: 14, fn: function () { G.watchAd(function () { revive(); }); } });
      else G.button(x + 18, by, pw - 36, bh, 'REVIVE USED', { disabled: true, size: 14 });
    }
    var hw = (pw - 44) / 2, y2 = by + bh + gp;
    function after(fn) { return function () { Platform.gameplayStop(); Platform.showMidgame(function () { Platform.gameplayStart(); fn(); }); }; }
    var nextOk = win && R.mode === 'stage' && R.cfg.g < SH.NSTAGE - 1 && (R.cfg.g + 1) < unlockedLimit();
    if (nextOk) G.button(x + 18, y2, pw - 36, bh + 2, 'NEXT STAGE', { color: '#3fbf5f', size: 17, fn: after(function () { SH.openPrep(R.cfg.g + 1); }) });
    else G.button(x + 18, y2, pw - 36, bh + 2, win ? 'PLAY AGAIN' : 'TRY AGAIN', { color: '#3fbf5f', size: 17, fn: after(function () { newRun(R.cfg); }) });
    y2 += bh + 2 + gp;
    G.button(x + 18, y2, hw, bh, nextOk ? 'REPLAY' : 'RESEARCH', { color: '#ffb02e', size: 14, fn: after(function () { if (nextOk) newRun(R.cfg); else { SH.scr = 'research'; } }) });
    G.button(x + 26 + hw, y2, hw, bh, 'MENU', { color: '#6a58c8', size: 14, fn: after(function () { leaveRun(); }) });
    c.restore();
  }
  function unlockedLimit() { var m = 0; for (var i = 0; i < SH.NSTAGE; i++) { if (S.rs[i] > 0) m = i + 1; } return m + 1; }
  SH.unlockedLimit = unlockedLimit;

  /* ---------- main play draw ---------- */
  function drawPlay() {
    var c = G.ctx; buildPath(); drawBG(R.cfg.world);
    c.save(); if (R.shake > 0) c.translate(rr(-R.shake, R.shake) * 0.5, rr(-R.shake, R.shake) * 0.5);
    drawHUD(); drawField(); drawBoard(); drawFxList(); drawButtons(); drawBanner(); drawBossIntro(); drawPanel(); drawTutorial();
    c.restore();
    if (R.flash > 0) { c.globalAlpha = Math.min(0.5, R.flash * 0.7); var gr = c.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.3, G.W / 2, G.H / 2, G.H * 0.9); gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(1, 'rgba(255,40,60,1)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H); c.globalAlpha = 1; }
    drawCards(); drawEnd();
  }

  /* ---------- input ---------- */
  G.onDown = function (x, y) {
    if (SH.scr !== 'play' || !R || R.over || R.win || R.cards) return;
    if (R.aim === 'bomb') { var F = L.F; if (x >= F.x && x <= F.x + F.w && y >= F.y && y <= F.y + F.h) dropBomb(x, y); else R.aim = null; return; }
    var i = cellAt(x, y);
    if (i >= 0 && R.board[i] && !(R.board[i].hide > 0)) { drag = { i: i, x: x, y: y, t: T, sx: x, sy: y, moved: false }; R.hint = -1; R.idle = 0; sfx('click'); }
  };
  G.onUp = function () {
    if (!drag) return; var d = drag, x = G.ptr.x, y = G.ptr.y; drag = null; var j = cellAt(x, y), moved = Math.hypot(x - d.sx, y - d.sy) > 12;
    if (!R || R.over || R.win) return;
    if (!moved || j === d.i || j < 0) { if (!moved && R.board[d.i]) { sel = sel === d.i ? -1 : d.i; R.branchHint = false; } return; }
    if (canMerge(d.i, j)) { doMerge(d.i, j, x, y - L.cs * 0.25); return; }
    var a = R.board[d.i], b = R.board[j];
    if (!b) { R.board[j] = a; R.board[d.i] = null; R.buffDirty = true; a.pop = 0.5; sfx('click'); sel = -1; }
    else if (!(b.hide > 0)) { R.board[j] = a; R.board[d.i] = b; a.pop = 0.5; b.pop = 0.5; R.buffDirty = true; sfx('click'); sel = -1; }
  };
  document.addEventListener('keydown', function (e) {
    if (SH.scr !== 'play' || !R || R.over || R.win || G.popups.length) return; var k = e.key;
    if (k === '1' || k === '2' || k === '3') useAbility(+k - 1); else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!R.cards) summon(false); } else if (k === 'x' || k === 'X') { R.speed = R.speed === 1 ? 2 : 1; sfx('click'); } else if (k === 'Escape' || k === 'p') openPause();
  });
  G.canvas && 0;
  SH.hookHover = function () {
    var cv = G.canvas; cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var r = cv.getBoundingClientRect(); SH.hover = { x: (e.clientX - r.left) / r.width * G.W, y: (e.clientY - r.top) / r.height * G.H }; } });
    cv.addEventListener('pointerleave', function () { SH.hover = null; }); cv.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') SH.hover = null; });
  };

  /* ---------- test / debug API ---------- */
  function fast(sec, bot, pol) {
    var dt = 1 / 30, t = 0, acc = 0; L = layout(); buildPath(); if (SH.scr !== 'play' || !R) { newRun(); }
    while (t < sec && !R.over && !R.win) {
      acc += dt; if (acc >= 0.25) { acc = 0; if (bot) botStep(pol); }
      if (G.popups.length) G.popups.length = 0;
      update(dt); t += dt;
    }
    G.fl.length = 0; G.sp.length = 0;
  }
  var BRPREF = [2, 2, 1, 2, 2, 1]; // preferred branch per tower type (1/2) - bot uses sensible picks
  function botStep(pol) {
    if (R.over || R.win) return; if (R.cards) { if (pol !== 'none') pickCard(pol === 'smart' ? botCard() : 0); return; }
    if (pol === 'none') return;
    if (pol === 'casual') { R.cz = (R.cz | 0) + 1; if (R.cz % 5) return; pol = 'merge'; }
    var i, pr;
    if (pol === 'smart' || pol === 'merge') { pr = findPair(); if (R.cz && pr) { doMerge(pr[0], pr[1]); R.mg.length = 0; R.board[pr[1]].hide = 0; pr = null; } while (pr) { doMerge(pr[0], pr[1]); R.mg.length = 0; R.board[pr[1]].hide = 0; pr = findPair(); } }
    var guard = 0; while (guard++ < 6 && R.coins >= summonCost() && emptyCells().length) summon(false);
    if (pol === 'smart') {
      pr = findPair(); while (pr) { doMerge(pr[0], pr[1]); R.mg.length = 0; R.board[pr[1]].hide = 0; pr = findPair(); }
      for (i = 0; i < NC; i++) { var tw = R.board[i]; if (tw && tw.l >= 3 && !tw.b) pickBranch(i, BRPREF[tw.t]); }
      var nEn = R.en.length, big = R.en.some(function (e) { return e.d.boss; });
      if (R.ab[1].cd <= 0 && (big || nEn >= 6) && R.phase === 'wave') useAbility(1);
      if (R.ab[2].cd <= 0 && (big || nEn >= 5) && R.phase === 'wave') useAbility(2);
      if (R.ab[0].cd <= 0 && nEn >= 3) { var best = null, bs = 0; R.en.forEach(function (e) { if (e.dead) return; var p = ePos(e), s = 0; R.en.forEach(function (o) { if (!o.dead) { var q = ePos(o); if (Math.hypot(q.x - p.x, q.y - p.y) < 70) s++; } }); if (s > bs) { bs = s; best = p; } }); if (best && bs >= 3) { R.aim = null; dropBomb(best.x, best.y); } }
    }
  }
  function botCard() { var pref = ['dmg', 'spd', 'lvl', 'gift', 'cash', 'crit', 'loot', 'disc', 'cdr', 'heal'], b = 0, bi = 99; R.cards.forEach(function (k, i) { var v = pref.indexOf(k); if (v < bi) { bi = v; b = i; } }); return b; }
  G.shotPrep = function (opt) {
    opt = opt || {}; newRun(opt.cfg || SH.stageCfg(opt.g || 0)); S.tut = 2; R.tutStep = 2; R.introQ.length = 0; Object.keys(EN).forEach(function (k) { S.seen[k] = 1; });
    var ww = opt.waves || 4; for (var k = 0; k < ww; k++) { startWave(); R.q.length = 0; }
    var keys = opt.keys || ['ant', 'pig', 'rat', 'fly', 'arm', 'spl', 'ant', 'rat', 'ant', 'fly', 'pig', 'ant', 'arm', 'ant'];
    keys.forEach(function (kk, i) { var e = spawn(kk); e.f = 0.06 + i * 0.062; e.off = ((i * 7) % 15) - 7; e.hp = e.mhp *= 12; if (i % 3 === 0) e.hp = e.mhp * 0.6; if (i === 5) { e.sl = 3; e.slm = 0.5; } });
    for (var ci = 0; ci < NC; ci++) if (!R.board[ci]) { var tw = putTower(ci, [0, 1, 2, 3, 4, 5][ci % 6], 2 + (ci % 3), ci % 4 === 0 ? 1 + (ci % 2) : 0); tw.pop = 1; }
    R.hearts = R.maxH - 1; R.coins = 245; R.disp = 245; R.phase = 'wave'; R.cards = null; R.banner = null; R.wt = 0; R.q = []; R.introQ.length = 0; R.idle = 0; R.hint = -1;
  };
  SH.api = { R: function () { return R; }, S: function () { return S; }, newRun: newRun, leaveRun: leaveRun, L: function () { return L; }, layout: layout, layoutSet: function () { L = layout(); buildPath(); },
    drawPlay: drawPlay, update: update, setSel: function (v) { sel = v; }, sel: function () { return sel; }, useAbility: useAbility, fast: fast, summon: summon, findPair: findPair, doMerge: doMerge, cellXY: cellXY, botStep: botStep, pickBranch: pickBranch,
    state: state, unit: unit, genWave: genWave, startWave: startWave, ABIL: ABIL, winRun: winRun, gameOver: gameOver, T: function () { return T; }, summonCost: summonCost };
  G.def = SH.api;
})();
