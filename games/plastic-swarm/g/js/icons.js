/* PLASTIC SWARM - hand-drawn toy-style SVG icons for every weapon / evolution / passive / skill / shop item.
 * Pure inline SVG strings (64x64 viewBox), thick ink outline, rounded shapes. No external assets. */
import { WEAPONS, PASSIVES, ACTIVES, SHOP } from './data.js';
const INK = '#1b0f33', GOLD = '#ffd23f';
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = hx(a), y = hx(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lt = (c, t = .45) => mix(c, '#ffffff', t), dk = (c, t = .4) => mix(c, INK, t);

/* primitives */
const sw = 3;
const R = (x, y, w, h, rx, f, s = sw, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s ? INK : 'none'}" stroke-width="${s}" ${extra}/>`;
const C = (x, y, r, f, s = sw, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s ? INK : 'none'}" stroke-width="${s}" ${extra}/>`;
const E = (x, y, rx, ry, f, s = sw, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s ? INK : 'none'}" stroke-width="${s}" ${extra}/>`;
const P = (d, f, s = sw, extra = '') => `<path d="${d}" fill="${f}" ${s ? `stroke="${INK}" stroke-width="${s}"` : ''} stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const L = (d, col, w = 4, outline = true) => (outline ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3.5}" stroke-linecap="round" stroke-linejoin="round"/>` : '') + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shine = (x, y, rx = 4, ry = 2, rot = -30) => E(x, y, rx, ry, '#fff', 0, `fill-opacity=".7" transform="rotate(${rot} ${x} ${y})"`);
const star = (x, y, r, f = GOLD, s = 2) => P(`M${x} ${y - r} Q${x + r * .22} ${y - r * .22} ${x + r} ${y} Q${x + r * .22} ${y + r * .22} ${x} ${y + r} Q${x - r * .22} ${y + r * .22} ${x - r} ${y} Q${x - r * .22} ${y - r * .22} ${x} ${y - r}Z`, f, s);
const G = (t, inner) => `<g transform="${t}">${inner}</g>`;
const brick = (x, y, w, h, col) => R(x, y, w, h, 3, col) + R(x + 3, y - 3, 5, 4, 1.5, lt(col, .25), 2) + R(x + w - 8, y - 3, 5, 4, 1.5, lt(col, .25), 2) + R(x + 3, y + 2, w - 6, 3, 1.5, '#fff', 0, 'fill-opacity=".45"');

/* ---------------- weapons (c = weapon colour, e = evolved) ---------------- */
const W = {
  pistol(c, e) {
    const d = dk(c, .35), l = lt(c);
    const slide = (y, col = c) => R(6, y, 42, 15, 7, col) + R(10, y + 3, 24, 3, 1.5, '#fff', 0, 'fill-opacity=".55"') + R(46, y + 2, 9, 11, 4, '#fff') + C(52, y + 7.5, 2.2, INK, 0);
    if (!e) return P('M18 32 L31 32 L29 52 Q28 56 24 56 L20 56 Q16 56 17 52Z', d) + R(16, 31, 18, 7, 3, l) + P('M31 39 Q35 48 41 38', 'none', 3) + slide(17) + R(9, 13, 6, 5, 2, d) + C(51, 24.5, 5, '#ff4d6d', 2.5, 'transform="translate(0 0)"') + star(57, 11, 5, '#fff', 2);
    return P('M14 34 L28 34 L26 55 Q25 59 21 59 L17 59 Q13 59 14 55Z', d) + slide(22, dk(c, .1)) + slide(9) + R(8, 20, 40, 3, 1, GOLD, 2) + R(18, 33, 22, 6, 3, GOLD) + C(52, 16.5, 4, '#ff4d6d', 2.5) + C(52, 29.5, 4, '#ff4d6d', 2.5) + star(58, 40, 5, '#fff', 2);
  },
  shotgun(c, e) {
    const d = dk(c, .35), l = lt(c), wood = '#b5651d';
    const pel = (e ? [[54, 12], [58, 20], [57, 28], [59, 36], [55, 44], [60, 16], [61, 26], [53, 26], [56, 33], [60, 42]] : [[56, 16], [58, 26], [56, 34], [60, 22], [60, 31]]);
    return P('M3 24 L14 22 L14 40 L6 44 Q2 40 3 24Z', wood) + (e ? R(8, 14, 44, 11, 5.5, c) + R(8, 26, 44, 11, 5.5, d) + R(8, 38, 44, 11, 5.5, c) : R(8, 20, 44, 14, 7, c) + R(8, 30, 44, 12, 6, d)) +
      R(14, e ? 14 : 20, 30, 4, 2, '#fff', 0, 'fill-opacity=".5"') + R(24, e ? 47 : 40, 16, 9, 4.5, e ? GOLD : '#ffd23f') + (e ? R(46, 12, 5, 38, 2, GOLD, 2.5) + R(20, 12, 5, 38, 2, GOLD, 2.5) : R(44, 18, 5, 26, 2, l, 2.5)) +
      P(e ? 'M50 8 L56 6 L56 54 L50 52Z' : 'M50 16 L54 12 L54 42 L50 38Z', l, 2.5) + pel.map(p => C(p[0], p[1], 2.3, e ? GOLD : '#fff', 1.6)).join('');
  },
  smg(c, e) {
    const d = dk(c, .35), l = lt(c);
    if (!e) return R(6, 24, 36, 15, 6, c) + R(40, 27, 18, 8, 3, l) + [44, 49, 54].map(x => R(x, 29, 2.5, 4, 1, INK, 0)).join('') + R(10, 27, 20, 3, 1.5, '#fff', 0, 'fill-opacity=".5"') +
      P('M15 38 Q12 50 18 57 L28 57 Q25 48 27 38Z', d) + R(8, 37, 8, 16, 3, d) + C(24, 20, 9, '#ffd23f') + C(24, 20, 3.5, '#ff4d6d', 2) + R(37, 21, 4, 5, 1.5, d, 2) + shine(21, 17);
    return R(4, 22, 32, 18, 7, c) + [0, 1, 2].map(i => R(34, 20 + i * 8, 24, 6, 3, i === 1 ? l : mix(l, c, .4))).join('') + [38, 46, 54].map(x => R(x - 1.5, 17, 5, 30, 2, GOLD, 2.5)).join('') +
      C(18, 15, 11, '#ffd23f') + C(18, 15, 5, '#ff4d6d', 2.2) + P('M10 40 Q4 49 8 57 L20 57 Q18 48 22 40Z', d) + [14, 22, 30].map((x, i) => C(x, 52 + (i % 2) * 3, 3.2, GOLD, 1.8)).join('') + shine(14, 11);
  },
  rocket(c, e) {
    const one = (s, cx, cy, col, rot) => G(`translate(${cx} ${cy}) rotate(${rot}) scale(${s}) translate(-32 -32)`,
      P('M32 -2 Q45 10 44 28 L20 28 Q19 10 32 -2Z', col) + R(20, 26, 24, 22, 3, '#fff') + R(20, 36, 24, 5, 0, col, 2.5) + C(32, 31, 4.5, '#4fe3ff', 2.5) +
      P('M20 38 L9 52 L20 49Z', dk(col, .15)) + P('M44 38 L55 52 L44 49Z', dk(col, .15)) + P('M24 49 Q32 68 40 49Z', '#ffb02e', 2.5) + P('M28 49 Q32 60 36 49Z', '#fff4a0', 0));
    if (!e) return one(.82, 32, 31, c, 38) + star(10, 14, 5, '#fff', 2);
    return one(.55, 17, 36, c, 38) + one(.55, 48, 20, c, 38) + one(.82, 32, 34, c, 38) + P('M5 56 Q12 48 22 54 Q32 62 42 56 Q54 52 60 58 L60 62 L5 62Z', '#ffb02e', 2.5, 'opacity=".9"') + star(12, 10, 5, '#fff', 2) + star(56, 44, 5, GOLD, 2);
  },
  laser(c, e) {
    const l = lt(c), cols = ['#ff4d6d', '#ffd23f', '#4fe3ff', '#8dff4a', '#ff9ad5'];
    const n = e ? 5 : 3;
    let b = L('M0 34 L22 32', '#fff', 4, true);
    for (let i = 0; i < n; i++) { const y = 32 + (i - (n - 1) / 2) * (e ? 8 : 10); b += L(`M36 32 L62 ${y}`, cols[i], e ? 3.4 : 4.4); }
    const pr = e ? 'M6 52 L26 6 L46 52Z' : 'M8 50 L26 12 L44 50Z';
    return b + P(pr, c, 3.2) + P(e ? 'M13 46 L26 18 L32 46Z' : 'M15 45 L26 20 L31 45Z', l, 0, 'fill-opacity=".65"') + (e ? P('M6 52 L26 6 L46 52Z', 'none', 0, `stroke="${GOLD}" stroke-width="2.2"`) + star(26, 6, 5, GOLD, 2) : star(26, 12, 4, '#fff', 1.8));
  },
  lightning(c, e) {
    const d = dk(c, .35);
    const bolt = (x, y, s, col) => G(`translate(${x} ${y}) scale(${s})`, P('M10 0 L0 18 L9 18 L4 34 L20 12 L11 12 L18 0Z', col, 2.5));
    if (!e) return R(18, 50, 28, 9, 4, d) + [[47, 44, 7], [44, 36, 6.4], [40.5, 28.5, 5.6]].map(() => '').join('') + E(32, 44, 13, 5.5, c) + E(32, 36, 11, 5, l2(c)) + E(32, 28, 9, 4.5, c) + E(32, 21, 7, 4, l2(c)) + C(32, 14, 7.5, '#fff') + bolt(2, 8, .8, '#fff176') + G('translate(62 8) scale(-1 1)', bolt(0, 0, .8, '#fff176')) + star(32, 14, 4, c, 1.5);
    return R(16, 52, 32, 8, 4, d) + R(28, 14, 8, 40, 3, c) + E(32, 44, 14, 5, l2(c)) + E(32, 34, 12, 4.5, c) + E(32, 25, 10, 4, l2(c)) + C(32, 10, 7.5, GOLD) +
      bolt(0, 4, .8, '#fff176') + G('translate(64 4) scale(-1 1)', bolt(0, 0, .8, '#fff176')) + L('M2 46 L12 40 L8 34 L18 30', '#fff176', 3, true) + L('M62 46 L52 40 L56 34 L46 30', '#fff176', 3, true) + star(32, 10, 4, '#fff', 1.5);
  },
  drone(c, e) {
    const d = dk(c, .35), one = (cx, cy, s) => G(`translate(${cx} ${cy}) scale(${s}) translate(-32 -32)`,
      R(14, 14, 36, 5, 2.5, '#fff') + R(30, 17, 4, 8, 1, d, 2) + C(32, 36, 15, c) + E(32, 40, 15, 9, d, 0, 'fill-opacity=".25"') + C(32, 35, 8.5, '#fff', 2.5) + C(34, 36, 4.2, INK, 0) + C(36, 34, 1.4, '#fff', 0) + C(15, 40, 4, d, 2.5) + C(49, 40, 4, d, 2.5) +
      R(29, 48, 6, 9, 3, '#fff', 2.5) + shine(24, 29, 4, 2.2));
    if (!e) return one(32, 33, 1);
    return one(32, 30, .95) + one(11, 50, .42) + one(53, 50, .42) + one(32, 56, .3) + star(8, 10, 5, GOLD, 2) + star(57, 12, 4, GOLD, 2);
  },
  aura(c, e) {
    const l = lt(c, .6);
    const ring = (rx, ry, w, y = 38) => `<ellipse cx="32" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="${w + 3.5}"/><ellipse cx="32" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}"/><ellipse cx="32" cy="${y - .8}" rx="${rx}" ry="${ry}" fill="none" stroke="${l}" stroke-width="${w * .35}"/>`;
    if (!e) return E(32, 38, 27, 13, c, 0, 'fill-opacity=".28"') + ring(25, 12, 7) + [[10, 22], [54, 20], [32, 12], [17, 52], [48, 54]].map((p, i) => star(p[0], p[1], 4 + (i % 2), '#fff', 1.6)).join('') + C(32, 30, 7, '#fff', 2.5) + shine(30, 28, 2, 1.2);
    return E(32, 38, 30, 16, GOLD, 0, 'fill-opacity=".28"') + ring(29, 15, 6) + ring(18, 8, 5) + L('M32 28 L32 6', GOLD, 3) + L('M16 26 L8 10', GOLD, 3) + L('M48 26 L56 10', GOLD, 3) + star(32, 20, 8, '#fff', 2) + star(10, 52, 4, GOLD, 1.6) + star(54, 54, 4, GOLD, 1.6);
  },
  orbit(c, e) {
    const col = [c, '#ffd23f', '#4fe3ff', '#8dff4a', '#ff4d6d', '#b06bff', '#ff9a2e'];
    const blk = (x, y, s, i, gold) => R(x - s, y - s * .8, s * 2, s * 1.6, s * .35, gold ? GOLD : col[i % col.length], 2.8) + R(x - s * .6, y - s * .8 - 3, s * .55, 4, 1.5, lt(gold ? GOLD : col[i % col.length], .3), 2) + R(x + s * .05, y - s * .8 - 3, s * .55, 4, 1.5, lt(gold ? GOLD : col[i % col.length], .3), 2) + R(x - s * .7, y - s * .45, s * 1.4, 2.4, 1.2, '#fff', 0, 'fill-opacity=".5"');
    const ring = `<ellipse cx="32" cy="35" rx="${e ? 22 : 20}" ry="${e ? 15 : 14}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="1 5" stroke-linecap="round" opacity=".75"/>`;
    const k = e ? 7 : 4, s = e ? 6.4 : 9.5, out = [];
    for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + .5; out.push([32 + Math.cos(a) * (e ? 22 : 20), 35 + Math.sin(a) * (e ? 15 : 14), i]); }
    out.sort((a, b) => a[1] - b[1]);
    return ring + out.filter(o => o[1] < 35).map(o => blk(o[0], o[1], s * .85, o[2], e && o[2] === 0)).join('') + C(32, 35, e ? 8 : 7, '#fff') + shine(30, 32, 2.5, 1.5) + out.filter(o => o[1] >= 35).map(o => blk(o[0], o[1], s, o[2], e && o[2] === 0)).join('');
  },
  patch(c, e) {
    const d = dk(c, .3);
    const flame = (x, y, s, o = c, i = '#ffe14d') => G(`translate(${x} ${y}) scale(${s}) translate(-32 -34)`, P('M32 4 C38 16 50 22 47 38 C45 48 19 48 17 38 C14 26 25 22 27 10 C29 16 30 12 32 4Z', o) + P('M32 24 C36 30 42 32 40 40 C39 46 25 46 24 40 C22 34 29 32 32 24Z', i, 2.2));
    const pad = (x, y, rx) => E(x, y, rx, rx * .3, '#ff8a3d', 2.8) + E(x, y - .5, rx * .6, rx * .17, '#ffe14d', 0);
    if (!e) return pad(32, 53, 26) + pad(10, 57, 8) + pad(55, 58, 7) + flame(32, 32, 1) + C(12, 40, 2.4, '#ffe14d', 1.4) + C(54, 34, 2.4, '#ffe14d', 1.4) + C(48, 14, 2, '#ff8a3d', 1.4);
    return pad(32, 54, 29) + flame(16, 38, .62, c) + flame(48, 38, .62, c) + flame(32, 30, 1.12, '#ff5a2e', '#ffd23f') + star(8, 12, 4, GOLD, 1.6) + star(57, 12, 4, GOLD, 1.6) + C(24, 8, 2, '#ffe14d', 1.4) + C(42, 6, 2, '#ffe14d', 1.4);
  },
  bounce(c, e) {
    const l = lt(c, .55), d = dk(c, .3);
    const ball = (x, y, r, col = c) => C(x, y, r, col) + E(x, y, r, r * .35, 'none', 2, `stroke-opacity=".0"`) + `<path d="M${x - r * .95} ${y - r * .25} Q${x} ${y + r * .3} ${x + r * .95} ${y - r * .25}" fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"/><path d="M${x - r * .25} ${y - r * .95} Q${x + r * .3} ${y} ${x - r * .25} ${y + r * .95}" fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"/>` + shine(x - r * .4, y - r * .5, r * .3, r * .17);
    const trail = `<path d="M3 24 Q12 58 28 52 Q38 48 42 36" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>`;
    if (!e) return trail + E(26, 58, 14, 3.5, INK, 0, 'fill-opacity=".3"') + ball(38, 30, 17) + star(10, 12, 4, '#fff', 1.6);
    return trail + E(26, 59, 20, 3.5, INK, 0, 'fill-opacity=".3"') + ball(14, 46, 8, '#4fe3ff') + ball(48, 46, 8, '#ff4d6d') + ball(32, 28, 19, c) + P('M32 3 L35 8 L41 6 L39 12', 'none', 0) + star(32, 4, 5, GOLD, 2) + star(8, 18, 4, GOLD, 1.6) + star(57, 14, 4, GOLD, 1.6);
  },
  boomerang(c, e) {
    const d = dk(c, .35), l = lt(c, .5);
    if (!e) return `<path d="M6 46 Q4 14 38 12" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>` + P('M38 4 L52 12 L38 20Z', c, 2.8, 'transform="rotate(-8 44 12)"') + E(34, 38, 23, 17, d, 3) + E(34, 34, 23, 17, c, 3) + E(34, 34, 14, 9.5, l, 2.5) + E(34, 33, 6, 4, '#fff', 2.5) + [0, 1, 2].map(i => { const a = i * 2.09 + .4; return C(34 + Math.cos(a) * 18, 34 + Math.sin(a) * 12.5, 2.2, d, 0); }).join('') + shine(22, 24, 5, 2.2);
    const blade = a => G(`rotate(${a} 32 32)`, P('M32 32 C32 18 40 6 56 8 C50 14 48 22 44 30Z', c, 2.8) + P('M34 28 C36 20 41 13 50 11', 'none', 2, `stroke="#fff" stroke-opacity=".7"`));
    return C(32, 32, 28, GOLD, 0, 'fill-opacity=".2"') + [0, 90, 180, 270].map(blade).join('') + C(32, 32, 7, GOLD) + C(32, 32, 2.6, INK, 0) + star(10, 10, 4, GOLD, 1.6) + star(56, 56, 4, GOLD, 1.6);
  }
};
function l2(c) { return lt(c, .35); }

/* ---------------- passives ---------------- */
const PA = {
  crit(c) { return L('M32 34 Q34 48 44 56', dk(c, .35), 4) + [[23, 23], [41, 23], [23, 41], [41, 41]].map(p => C(p[0], p[1], 11, c)).join('') + C(32, 32, 7, lt(c, .3), 0) + shine(21, 19, 3.5, 2) + shine(39, 19, 3.5, 2); },
  dmg(c) { return R(18, 13, 28, 44, 7, c) + R(25, 6, 14, 9, 3, '#fff') + R(18, 22, 28, 6, 0, dk(c, .3), 2.5) + P('M35 28 L24 43 L31 43 L28 55 L41 38 L33 38 L38 28Z', '#fff176', 2.5) + shine(24, 19, 3, 1.6); },
  rate(c) { return R(6, 8, 36, 18, 8, lt(c, .1)) + R(11, 12, 18, 3, 1.5, '#fff', 0, 'fill-opacity=".6"') + L('M14 26 Q14 50 30 50 Q38 50 38 40', '#fff', 5, true) + P('M23 24 L33 24 L31 42 Q29 46 25 43Z', c, 3) + L('M46 18 L52 26 L46 34', '#fff', 3.4, true) + L('M54 18 L60 26 L54 34', c, 3.4, true) + L('M44 44 L60 44', '#fff', 3, true) + L('M48 52 L62 52', c, 3, true); },
  area(c) { return L('M40 40 L56 57', dk(c, .35), 7, true) + C(28, 27, 18, lt(c, .75), 3.5) + C(28, 27, 18, c, 0, 'fill-opacity=".25"') + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => P(`M${28 + x * 5} ${27 + y * 5} L${28 + x * 12} ${27 + y * 12} M${28 + x * 12} ${27 + y * 7} L${28 + x * 12} ${27 + y * 12} L${28 + x * 7} ${27 + y * 12}`, 'none', 0, `stroke="#fff" stroke-width="3.4" stroke-linecap="round"`)).join('') + shine(20, 17, 4, 2); },
  projspd(c) { return R(10, 24, 30, 24, 7, c) + R(2, 29, 11, 4, 2, '#fff', 2.5) + R(2, 39, 11, 4, 2, '#fff', 2.5) + P('M26 26 L19 38 L25 38 L22 47 L32 34 L26 34 L29 26Z', '#fff176', 2.2) + L('M40 36 Q50 36 52 46 Q54 55 61 54', INK, 3, false) + L('M44 10 L56 10', c, 3.5) + L('M40 17 L58 17', lt(c), 3.5) + L('M48 3 L60 3', '#fff', 3, true); },
  speed(c) { return P('M12 26 Q12 20 18 20 L26 20 L30 30 L48 34 Q60 36 60 46 L60 50 L10 50Z', c) + R(8, 47, 54, 9, 4.5, '#fff') + L('M24 30 L30 26 M29 35 L35 31', '#fff', 2.4, false) + P('M10 24 Q-2 22 0 30 Q-2 38 10 36Z', '#ffb02e', 2.5) + P('M8 28 Q3 28 4 31 Q3 34 8 33Z', '#fff4a0', 0) + P('M18 20 L10 10 L22 14Z', '#fff', 2.2); },
  maxhp(c) { return P('M13 11 L51 11 L56 30 Q54 49 32 58 Q10 49 8 30Z', c) + P('M32 11 L51 11 L56 30 Q54 49 32 58Z', dk(c, .15), 0, 'fill-opacity=".5"') + P('M13 11 L51 11 L56 30 Q54 49 32 58 Q10 49 8 30Z', 'none', 3) + P('M27 22 L37 22 L37 29 L44 29 L44 38 L37 38 L37 46 L27 46 L27 38 L20 38 L20 29 L27 29Z', '#fff') + [[15, 18], [49, 18]].map(p => C(p[0], p[1], 2.2, '#fff', 1.6)).join(''); },
  regen(c) { return G('rotate(-35 32 34)', R(6, 22, 52, 22, 11, '#ffd9b0') + R(20, 22, 24, 22, 0, '#fff', 2.5) + P('M29 27 L35 27 L35 30 L38 30 L38 36 L35 36 L35 39 L29 39 L29 36 L26 36 L26 30 L29 30Z', c, 2) + [[11, 30], [11, 36], [53, 30], [53, 36]].map(p => C(p[0], p[1], 1.5, '#e6b98a', 0)).join('')) + star(52, 10, 5, c, 2) + star(10, 52, 4, c, 1.8) + P('M50 52 q-4-3-2-6 q2-2 2 1 q0-3 3-1 q2 3-3 6Z', '#ff4d6d', 1.5); },
  armor(c) { return P('M32 5 L55 12 Q57 40 32 59 Q7 40 9 12Z', c) + P('M32 5 L55 12 Q57 40 32 59Z', dk(c, .2), 0, 'fill-opacity=".55"') + P('M32 5 L55 12 Q57 40 32 59 Q7 40 9 12Z', 'none', 3) + star(32, 31, 13, '#fff', 2.4) + shine(20, 17, 4, 2); },
  dur(c) { return E(32, 56, 17, 4, INK, 0, 'fill-opacity=".25"') + R(17, 26, 30, 30, 6, '#fff') + P('M17 35 Q21 42 25 35 Q30 44 34 35 Q39 42 47 35', 'none', 0, `stroke="${lt(c, .2)}" stroke-width="3.5" stroke-linecap="round"`) + L('M32 26 L32 20', INK, 2.6, false) + P('M32 4 C38 11 43 14 41 21 C40 26 24 26 23 21 C21 14 28 12 32 4Z', c) + P('M32 14 C35 17 37 19 36 22 C35 25 29 25 28 22 C27 19 30 17 32 14Z', '#fff176', 2); },
  magnet(c) { return P('M10 56 L10 28 Q10 4 32 4 Q54 4 54 28 L54 56 L40 56 L40 28 Q40 18 32 18 Q24 18 24 28 L24 56Z', c) + R(10, 44, 14, 12, 2, '#fff', 3) + R(40, 44, 14, 12, 2, '#fff', 3) + R(10, 44, 14, 4, 0, '#ff4d6d', 0) + R(40, 44, 14, 4, 0, '#ff4d6d', 0) + shine(18, 14, 5, 2.4, -50) + [[32, 36], [58, 8], [4, 8]].map(p => C(p[0], p[1], 2.4, GOLD, 1.5)).join(''); },
  xp(c) { return brick(8, 34, 48, 22, c) + brick(14, 14, 36, 20, lt(c, .15)) + P('M32 18 L34 23 L40 23 L35 27 L37 33 L32 29 L27 33 L29 27 L24 23 L30 23Z', '#fff', 2) + shine(16, 40, 4, 2) + star(54, 8, 5, GOLD, 1.8) + star(8, 10, 4, '#fff', 1.6); }
};
PA.heal = c => P('M32 56 C6 38 6 14 20 12 C27 11 31 16 32 20 C33 16 37 11 44 12 C58 14 58 38 32 56Z', '#ff6b8a') + P('M28 24 L36 24 L36 30 L42 30 L42 38 L36 38 L36 44 L28 44 L28 38 L22 38 L22 30 L28 30Z', '#fff', 2.5) + shine(18, 20, 4, 2.4);

/* ---------------- active skills ---------------- */
const AC = {
  dash(c) { return L('M4 20 L26 20', c, 4) + L('M2 32 L22 32', lt(c), 4) + L('M6 44 L26 44', c, 4) + P('M20 10 L42 10 L58 32 L42 54 L20 54 L36 32Z', c, 3.2) + P('M30 14 L42 14 L54 32', 'none', 0, 'stroke="#fff" stroke-width="3" stroke-opacity=".6" stroke-linecap="round"') + star(54, 10, 4, '#fff', 1.6); },
  nova(c) { const rays = [...Array(8)].map((_, i) => { const a = i / 8 * Math.PI * 2; return P(`M${32 + Math.cos(a - .18) * 16} ${34 + Math.sin(a - .18) * 16} L${32 + Math.cos(a) * 30} ${34 + Math.sin(a) * 30} L${32 + Math.cos(a + .18) * 16} ${34 + Math.sin(a + .18) * 16}Z`, i % 2 ? '#fff176' : '#ff9a2e', 2); }).join(''); return rays + C(32, 36, 17, c) + E(32, 40, 16, 10, dk(c, .3), 0, 'fill-opacity=".3"') + R(27, 16, 10, 7, 2, '#444', 2.6) + L('M32 16 Q36 9 42 10', INK, 2.4, false) + star(43, 9, 6, '#fff176', 1.8) + shine(25, 29, 4.5, 2.4); },
  slow(c) { return R(14, 6, 36, 7, 3.5, c) + R(14, 51, 36, 7, 3.5, c) + P('M18 13 L46 13 Q46 28 36 32 Q46 36 46 51 L18 51 Q18 36 28 32 Q18 28 18 13Z', '#e9f4ff', 3) + P('M22 15 L42 15 Q42 24 33 28 L31 28 Q22 24 22 15Z', lt(c, .1), 0) + P('M32 38 Q40 42 42 50 L22 50 Q24 42 32 38Z', lt(c, .1), 0) + L('M32 29 L32 38', lt(c, .1), 2, false) + P('M18 13 L46 13 Q46 28 36 32 Q46 36 46 51 L18 51 Q18 36 28 32 Q18 28 18 13Z', 'none', 3) + star(54, 14, 4, '#fff', 1.6) + star(9, 44, 3.5, '#fff', 1.4); },
  turret(c) { const d = dk(c, .3); return E(32, 58, 18, 3.5, INK, 0, 'fill-opacity=".3"') + G('rotate(-18 32 20)', R(28, 4, 11, 22, 5, '#ffd23f') + R(26, 3, 15, 6, 3, '#fff', 2.5)) + C(15, 29, 7, c) + C(15, 29, 3.5, d, 0) + C(49, 29, 7, c) + C(49, 29, 3.5, d, 0) + C(32, 38, 19, c) + E(32, 46, 9, 7, lt(c, .55), 2.6) + C(32, 44, 2.6, INK, 0) + C(24, 34, 3, INK, 0) + C(40, 34, 3, INK, 0) + C(25, 33, 1, '#fff', 0) + C(41, 33, 1, '#fff', 0) + P('M30 47 Q32 50 34 47', 'none', 0, `stroke="${INK}" stroke-width="2" stroke-linecap="round"`) + shine(22, 25, 4, 2); }
};

const SH = { hp: PA.maxhp, dmg: PA.dmg, speed: PA.speed, magnet: PA.magnet, xp: PA.xp };

const ev = inner => `<circle cx="32" cy="32" r="30" fill="${GOLD}" fill-opacity=".16" stroke="${GOLD}" stroke-width="2.4" stroke-dasharray="4 3"/>` + inner + star(55, 9, 6, '#fff', 2) + star(8, 56, 4.5, GOLD, 1.8);

/* svg string. kind: w weapon, p passive, a active, s shop, x misc(heal). evo = evolved weapon art */
export function svg(kind, id, evo = false, col) {
  let inner = '';
  try {
    if (kind === 'w') inner = W[id](col || WEAPONS[id].col, evo);
    else if (kind === 'p') inner = PA[id](col || PASSIVES[id].col);
    else if (kind === 'a') inner = AC[id](col || ACTIVES[id].col);
    else if (kind === 's') inner = SH[id](col || PASSIVES[({ hp: 'maxhp' })[id] || id].col);
    else inner = PA.heal(col || '#ff6b8a');
  } catch (e) { inner = C(32, 32, 20, col || '#888'); }
  return '<svg class="isvg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + (evo ? ev(inner) : inner) + '</svg>';
}
/* coloured tile with icon. cls sets size (css) */
export function tile(kind, id, { evo = false, cls = 'big', shape = '', col } = {}) {
  const c = col || (kind === 'w' ? WEAPONS[id].col : kind === 'p' ? PASSIVES[id].col : kind === 'a' ? ACTIVES[id].col : kind === 's' ? PASSIVES[({ hp: 'maxhp' })[id] || id].col : '#ff6b8a');
  const bg = 'background:radial-gradient(circle at 35% 25%,' + mix(c, '#2a1850', .72) + ',' + mix(c, '#150a2e', .85) + ');border-color:' + (evo ? GOLD : c) + (evo ? ';box-shadow:0 0 12px ' + GOLD + ',inset 0 0 8px #ffd23f55' : '') + (shape ? ';border-radius:' + shape : '');
  return '<div class="' + cls + ' ico' + (evo ? ' evoico' : '') + '" style="' + bg + '">' + svg(kind, id, evo, c) + '</div>';
}
export const ALL = { W, PA, AC, SH };
