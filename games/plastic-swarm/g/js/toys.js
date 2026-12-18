/* Soft plastic-toy geometry kit: rounded parts merged into one geometry per object (instancing friendly),
 * canvas face atlas, toon + outline materials. No external assets. */
import * as THREE from '../vendor/three.module.min.js';
const { SphereGeometry, CapsuleGeometry, TorusGeometry, CylinderGeometry, ConeGeometry, LatheGeometry, ExtrudeGeometry, PlaneGeometry, Shape, BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Euler, Vector3, Vector2, Color } = THREE;
const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _p = new Vector3(), _s = new Vector3(), _c = new Color();
const PI = Math.PI;

/* ---------- atlas (4x4 cells of 256px): 0 white, 1..11 faces, 12..15 letters ---------- */
export const COLS = 6;
export const CELL = { white: 0, rat: 1, duck: 2, roly: 3, balloon: 4, plane: 5, soldier: 6, top: 7, jack: 8, mite: 9, bear: 10, king: 11, A: 12, B: 13, C: 14, D: 15, popper: 16, snail: 17, frog: 18, turtle: 19, pinwheel: 20, mole: 21, marble: 22, magnet: 23, mimic: 24, ghost: 25, crane: 26, spider: 27, horse: 28, piggy: 29, tank: 30 };
const INK = '#1b0f33';
export function makeAtlas(K = 1) { /* K = cell scale (1 = 256px cells; .5 on mobile = a quarter of the texture memory) */
  const c = document.createElement('canvas'); c.width = c.height = 256 * COLS * K; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256 * K, 256 * K);
  const cell = (n, fn) => { g.save(); g.translate((n % COLS) * 256 * K, Math.floor(n / COLS) * 256 * K); g.scale(K, K); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); fn(); g.restore(); };
  const eye = (x, y, rx, ry, px = 0, py = 0, pr = .5, pcol = INK) => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = pcol; g.beginPath(); g.ellipse(x + px, y + py, rx * pr, ry * pr * 1.1, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px - rx * pr * .3, y + py - ry * pr * .4, rx * pr * .28, 0, 7); g.fill(); };
  const brow = (x1, y1, x2, y2, w = 14) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const blush = (x, y) => { g.fillStyle = '#ff7fa8'; g.beginPath(); g.ellipse(x, y, 24, 15, 0, 0, 7); g.fill(); };
  const line = (pts, w = 9, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  cell(CELL.rat, () => { eye(82, 104, 30, 38, 6, 8, .5, '#c1121f'); eye(174, 104, 30, 38, -6, 8, .5, '#c1121f'); brow(44, 52, 112, 84); brow(212, 52, 144, 84); blush(40, 160); blush(216, 160); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.fillRect(112, 160, 32, 40); g.strokeRect(112, 160, 32, 40); line([[128, 160], [128, 200]], 4); });
  cell(CELL.duck, () => { eye(78, 110, 38, 42, -14, 14, .34); eye(178, 110, 38, 42, 16, -10, .3); blush(36, 170); blush(220, 170); });
  cell(CELL.roly, () => { eye(88, 110, 24, 28, 0, 6, .55); eye(168, 110, 24, 28, 0, 6, .55); brow(46, 60, 116, 88, 18); brow(210, 60, 140, 88, 18); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(128, 214, 32, 3.6, 5.8); g.stroke(); blush(44, 160); blush(212, 160); });
  cell(CELL.balloon, () => { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.arc(84, 100, 26, .15, PI - .15); g.stroke(); g.beginPath(); g.arc(172, 100, 26, .15, PI - .15); g.stroke(); g.fillStyle = INK; g.beginPath(); g.ellipse(128, 170, 14, 20, 0, 0, 7); g.fill(); blush(46, 150); blush(210, 150); });
  cell(CELL.plane, () => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 18, 112); g.lineTo(128 + s * 100, 76); g.lineTo(128 + s * 96, 138); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c1121f'; g.beginPath(); g.arc(128 + s * 66, 112, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; } });
  cell(CELL.soldier, () => { eye(92, 112, 18, 24, 0, 4, .6); eye(164, 112, 18, 24, 0, 4, .6); brow(60, 76, 118, 76, 14); brow(196, 76, 138, 76, 14); g.fillStyle = INK; g.beginPath(); g.ellipse(100, 168, 34, 14, .15, 0, 7); g.ellipse(156, 168, 34, 14, -.15, 0, 7); g.fill(); });
  const spiral = (x, y) => { g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.stroke(); g.beginPath(); for (let a = 0; a < 16; a += .3) { const r = 2 + a * 1.9; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); };
  cell(CELL.top, () => { spiral(80, 100); spiral(176, 100); g.fillStyle = INK; g.beginPath(); g.moveTo(70, 166); g.quadraticCurveTo(128, 250, 186, 166); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(96, 168, 64, 14); });
  cell(CELL.jack, () => { eye(80, 98, 40, 46, 4, 6, .42); eye(180, 104, 22, 26, -2, 2, .6); brow(30, 50, 110, 44, 12); g.fillStyle = INK; g.beginPath(); g.moveTo(40, 160); g.quadraticCurveTo(128, 290, 216, 160); g.closePath(); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(66 + i * 30, 168); g.lineTo(80 + i * 30, 192); g.lineTo(94 + i * 30, 168); g.fill(); } blush(34, 150); blush(222, 150); });
  cell(CELL.mite, () => { eye(128, 108, 62, 64, 0, 10, .5, '#c1121f'); brow(52, 40, 204, 70, 16); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; for (const x of [100, 156]) { g.beginPath(); g.moveTo(x - 14, 190); g.lineTo(x + 14, 190); g.lineTo(x, 232); g.closePath(); g.fill(); g.stroke(); } });
  cell(CELL.bear, () => { eye(84, 104, 26, 32, 0, 6, .55, '#d90429'); eye(172, 104, 26, 32, 0, 6, .55, '#d90429'); brow(40, 52, 114, 84, 17); brow(216, 52, 142, 84, 17); line([[84, 190], [104, 204], [118, 190], [138, 204], [152, 190], [172, 204]], 8); for (const x of [84, 104, 118, 138, 152, 172]) line([[x, 184], [x, 208]], 4); });
  cell(CELL.king, () => { eye(90, 112, 20, 24, 0, 6, .55, '#e0a100'); eye(166, 112, 20, 24, 0, 6, .55, '#e0a100'); brow(40, 56, 118, 92, 20); brow(216, 56, 138, 92, 20); g.fillStyle = '#f4f1ea'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(100, 170, 40, 20, .25, 0, 7); g.ellipse(156, 170, 40, 20, -.25, 0, 7); g.fill(); g.stroke(); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(128, 232, 26, 3.7, 5.7); g.stroke(); });

  const dot = (x, y, r = 10) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const smile = (y = 190, w = 40) => { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(128, y - 30, w, .25, PI - .25); g.stroke(); };
  cell(CELL.popper, () => { eye(84, 104, 28, 34, 4, 8, .55, '#c1121f'); eye(172, 104, 28, 34, -4, 8, .55, '#c1121f'); brow(42, 54, 112, 84, 17); brow(214, 54, 144, 84, 17); g.fillStyle = INK; g.beginPath(); g.moveTo(80, 176); g.lineTo(104, 164); g.lineTo(128, 180); g.lineTo(152, 164); g.lineTo(176, 176); g.lineTo(168, 210); g.lineTo(88, 210); g.closePath(); g.fill(); });
  cell(CELL.snail, () => { g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(80, 112, 24, .2, PI - .2); g.stroke(); g.beginPath(); g.arc(176, 112, 24, .2, PI - .2); g.stroke(); smile(196, 34); blush(48, 160); blush(208, 160); });
  cell(CELL.frog, () => { eye(78, 100, 38, 40, 0, 4, .45); eye(178, 100, 38, 40, 0, 4, .45); g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 190); g.quadraticCurveTo(128, 236, 216, 190); g.stroke(); blush(34, 160); blush(222, 160); });
  cell(CELL.turtle, () => { dot(92, 112, 13); dot(164, 112, 13); smile(196, 30); blush(52, 160); blush(204, 160); });
  cell(CELL.pinwheel, () => { spiral(86, 108); spiral(170, 108); g.fillStyle = INK; g.beginPath(); g.ellipse(128, 186, 14, 18, 0, 0, 7); g.fill(); blush(40, 156); blush(216, 156); });
  cell(CELL.mole, () => { g.strokeStyle = INK; g.lineWidth = 7; for (const x of [84, 172]) { g.fillStyle = '#e8f6ff'; g.beginPath(); g.arc(x, 104, 34, 0, 7); g.fill(); g.stroke(); dot(x, 106, 9); } line([[118, 104], [138, 104]], 6); smile(200, 28); });
  cell(CELL.marble, () => { eye(128, 112, 66, 66, 0, 6, .5, '#1d4ed8'); g.strokeStyle = '#ffffffaa'; g.lineWidth = 8; g.beginPath(); g.arc(128, 112, 90, 3.4, 4.4); g.stroke(); });
  cell(CELL.magnet, () => { eye(88, 112, 26, 32, 0, 4, .55); eye(168, 112, 26, 32, 0, 4, .55); brow(44, 66, 112, 92, 16); brow(212, 66, 144, 92, 16); line([[96, 190], [128, 178], [160, 190]], 9); });
  cell(CELL.mimic, () => { eye(84, 108, 34, 40, 0, 0, .6, '#c1121f'); eye(172, 108, 34, 40, 0, 0, .6, '#c1121f'); brow(44, 58, 116, 74, 15); brow(212, 58, 140, 74, 15); });
  cell(CELL.ghost, () => { g.fillStyle = INK; g.beginPath(); g.ellipse(84, 112, 20, 30, 0, 0, 7); g.ellipse(172, 112, 20, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 184, 16, 22, 0, 0, 7); g.fill(); blush(44, 160); blush(212, 160); });
  cell(CELL.crane, () => { dot(96, 112, 12); dot(160, 112, 12); brow(66, 84, 120, 96, 12); brow(190, 84, 136, 96, 12); });
  cell(CELL.spider, () => { eye(78, 118, 30, 34, 0, 6, .5, '#6d28d9'); eye(178, 118, 30, 34, 0, 6, .5, '#6d28d9'); eye(112, 62, 14, 16, 0, 2, .6); eye(144, 62, 14, 16, 0, 2, .6); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 5; for (const x of [112, 144]) { g.beginPath(); g.moveTo(x - 9, 184); g.lineTo(x + 9, 184); g.lineTo(x, 218); g.closePath(); g.fill(); g.stroke(); } });
  cell(CELL.horse, () => { eye(84, 104, 26, 30, 0, 6, .55, '#7a3b0c'); eye(172, 104, 26, 30, 0, 6, .55, '#7a3b0c'); brow(40, 60, 112, 80, 15); brow(216, 60, 144, 80, 15); dot(100, 196, 10); dot(156, 196, 10); });
  cell(CELL.piggy, () => { g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(84, 104, 26, PI + .3, -.3); g.stroke(); g.beginPath(); g.arc(172, 104, 26, PI + .3, -.3); g.stroke(); blush(40, 150); blush(216, 150); });
  cell(CELL.tank, () => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.rect(30, 90, 196, 46); g.fill(); g.stroke(); dot(88, 113, 14); dot(168, 113, 14); g.fillStyle = '#c1121f'; g.fillRect(30, 90, 196, 10); brow(40, 70, 112, 90, 14); brow(216, 70, 144, 90, 14); });
  'ABCD'.split('').forEach((L, i) => cell(CELL.A + i, () => { g.font = '900 200px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#fff'; g.strokeText(L, 128, 140); g.fillStyle = ['#e63946', '#1d6fd1', '#2a9d3c', '#e08a00'][i]; g.fillText(L, 128, 140); }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = K < 1 ? 1 : 4; return t;
}

/* ---------- parts ---------- */
const SPH = new SphereGeometry(1, 14, 10), SPS = new SphereGeometry(1, 8, 6), SPHL = new SphereGeometry(1, 8, 6), SPSL = new SphereGeometry(1, 5, 4);
/* LO = low-poly variant of every part (used for far enemies / Low quality); build with withLow(() => BUILD.x()) */
let LO = 0; export function withLow(fn) { LO = 1; try { return fn(); } finally { LO = 0; } }
const cache = {};
const memo = (k, f) => { k = LO + k; return cache[k] || (cache[k] = f()); };
export const sp = (c, x, y, z, rx, ry = rx, rz = rx, rot) => ({ g: (rx < .13 && ry < .13) ? (LO ? SPSL : SPS) : (LO ? SPHL : SPH), c, p: [x, y, z], s: [rx, ry, rz], r: rot || [0, 0, 0] });
export const cap = (c, x, y, z, r, len, rot) => ({ g: memo('cap' + r + '_' + len, () => LO ? new CapsuleGeometry(r, len, 2, 6) : new CapsuleGeometry(r, len, 4, 10)), c, p: [x, y, z], s: [1, 1, 1], r: rot || [0, 0, 0] });
export const tor = (c, x, y, z, R, t, rot, sc) => ({ g: memo('tor' + R + '_' + t, () => LO ? new TorusGeometry(R, t, 5, 10) : new TorusGeometry(R, t, 8, 18)), c, p: [x, y, z], s: sc || [1, 1, 1], r: rot || [0, 0, 0] });
export const arc = (c, x, y, z, R, th, a, rot) => ({ g: memo('arc' + R + '_' + th + '_' + a, () => LO ? new TorusGeometry(R, th, 5, 10, a) : new TorusGeometry(R, th, 8, 18, a)), c, p: [x, y, z], s: [1, 1, 1], r: rot || [0, 0, 0] });
export const cyl = (c, x, y, z, r, h, rot, sc) => ({ g: memo('cyl', () => new CylinderGeometry(1, 1, 1, LO ? 8 : 14)), c, p: [x, y, z], s: sc || [r, h, r], r: rot || [0, 0, 0] });
export const cone = (c, x, y, z, r, h, rot) => ({ g: memo('cone', () => new ConeGeometry(1, 1, LO ? 8 : 12)), c, p: [x, y, z], s: [r, h, r], r: rot || [0, 0, 0] });
export const lathe = (c, pts, x, y, z, sx = 1, sy = 1, sz = 1, rot) => ({ g: new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), LO ? 9 : 18), c, p: [x, y, z], s: [sx, sy, sz], r: rot || [0, 0, 0] });
function rboxGeo(b) {
  const w = 1 - 2 * b, rr = Math.max(.001, w * .28), s = new Shape(), h = w / 2;
  s.moveTo(-h + rr, -h); s.lineTo(h - rr, -h); s.absarc(h - rr, -h + rr, rr, -PI / 2, 0); s.lineTo(h, h - rr); s.absarc(h - rr, h - rr, rr, 0, PI / 2); s.lineTo(-h + rr, h); s.absarc(-h + rr, h - rr, rr, PI / 2, PI); s.lineTo(-h, -h + rr); s.absarc(-h + rr, -h + rr, rr, PI, PI * 1.5);
  const g = new ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: LO ? 1 : 3, curveSegments: LO ? 2 : 4, steps: 1 }); g.translate(0, 0, -w / 2); return g;
}
export const rbox = (c, x, y, z, sx, sy, sz, rot, b = .2) => ({ g: memo('rb' + b, () => rboxGeo(b)), c, p: [x, y, z], s: [sx, sy, sz], r: rot || [0, 0, 0] });
export const face = (cell, x, y, z, rx, ry, rz, w = 1.5, h = 1.05) => ({ g: LO ? new SphereGeometry(1, 8, 6, PI / 2 - w / 2, w, PI / 2 - h / 2, h) : new SphereGeometry(1, 14, 10, PI / 2 - w / 2, w, PI / 2 - h / 2, h), c: '#ffffff', p: [x, y, z], s: [rx, ry, rz], r: [0, 0, 0], cell });
export const decal = (cell, x, y, z, sx, sy, rot) => ({ g: memo('pl', () => new PlaneGeometry(1, 1)), c: '#ffffff', p: [x, y, z], s: [sx, sy, 1], r: rot || [0, 0, 0], cell });

export function mkGeo(parts, filter) {
  const pos = [], nor = [], uv = [], col = [];
  for (const p of parts) {
    if (filter && !filter(p)) continue;
    const g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); _e.set(p.r[0], p.r[1], p.r[2]); _q.setFromEuler(_e); _m.compose(_p.set(p.p[0], p.p[1], p.p[2]), _q, _s.set(p.s[0], p.s[1], p.s[2])); g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, n = P.length / 3; _c.set(p.c);
    for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
    const cl = p.cell !== undefined ? p.cell : 0, cx = cl % COLS, ry = Math.floor(cl / COLS);
    for (let i = 0; i < n; i++) { col.push(_c.r, _c.g, _c.b); const u = p.cell !== undefined ? U[i * 2] : .5, v = p.cell !== undefined ? U[i * 2 + 1] : .5; uv.push((cx + .02 + .96 * u) / COLS, 1 - (ry + 1 - (.02 + .96 * v)) / COLS); }
    g.dispose();
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); return g;
}

/* ---------- materials ---------- */
const gm = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); gm.minFilter = gm.magFilter = THREE.NearestFilter; gm.needsUpdate = true;
export function makeOutline(th) { const o = new THREE.MeshBasicMaterial({ color: 0x1b0f33, side: THREE.BackSide }); o.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * ' + th.toFixed(4) + ';'); }; return o; }
export function makeMats(atlas) {
  const toon = new THREE.MeshToonMaterial({ map: atlas, vertexColors: true, gradientMap: gm, alphaTest: .4 });
  const outline = new THREE.MeshBasicMaterial({ color: 0x1b0f33, side: THREE.BackSide });
  outline.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.045;'); };
  return { toon, outline };
}

/* ---------- enemies (unit footprint +-0.5, y 0..1, face toward +z) ---------- */
export const BUILD = {
  rat: () => [sp('#9fb0d9', 0, .36, -.04, .33, .3, .42), sp('#9fb0d9', 0, .45, .29, .25, .23, .23), face(CELL.rat, 0, .45, .29, .255, .235, .235), sp('#ff9fba', -.17, .66, .2, .12, .12, .04), sp('#ff9fba', .17, .66, .2, .12, .12, .04), sp('#d9e1ff', -.17, .66, .19, .08, .08, .04), sp('#d9e1ff', .17, .66, .19, .08, .08, .04), sp('#ff7fa8', 0, .4, .53, .06), cap('#f4a0b8', 0, .22, -.5, .028, .32, [PI / 2, 0, 0]), sp('#5a6aa0', -.2, .06, .22, .09, .06, .11), sp('#5a6aa0', .2, .06, .22, .09, .06, .11), sp('#5a6aa0', -.2, .06, -.25, .09, .06, .11), sp('#5a6aa0', .2, .06, -.25, .09, .06, .11)],
  duck: () => [sp('#ffd23f', 0, .38, -.05, .42, .32, .44), sp('#ffe27a', -.39, .42, -.05, .08, .2, .26, [0, 0, .35]), sp('#ffe27a', .39, .42, -.05, .08, .2, .26, [0, 0, -.35]), sp('#ffd23f', 0, .74, .2, .27, .26, .27), face(CELL.duck, 0, .74, .2, .275, .265, .275), sp('#ff8a1f', 0, .67, .47, .17, .07, .13), sp('#ff8a1f', 0, .64, .47, .15, .05, .11), sp('#ffd23f', 0, .52, -.5, .1, .12, .14), sp('#ff8a1f', -.14, .04, .08, .1, .04, .12), sp('#ff8a1f', .14, .04, .08, .1, .04, .12)],
  roly: () => [sp('#ff4d5a', 0, .36, 0, .5, .38, .5), sp('#ffe7cc', 0, .7, .03, .37, .3, .35), face(CELL.roly, 0, .7, .03, .375, .305, .355), sp('#2b1d4f', 0, .99, 0, .08), tor('#ffd23f', 0, .5, 0, .46, .04, [PI / 2, 0, 0]), sp('#3a6df0', 0, .04, 0, .5, .08, .5), sp('#ff8fa3', -.33, .76, .0, .06, .06, .04), sp('#ff8fa3', .33, .76, .0, .06, .06, .04)],
  balloon: () => [sp('#ff5fa8', 0, .66, 0, .46, .5, .46), face(CELL.balloon, 0, .66, 0, .465, .505, .465), sp('#ffd0e6', -.2, .86, .2, .08, .06, .04, [0, 0, .5]), cone('#d62f86', 0, .15, 0, .07, .12, [PI, 0, 0]), cap('#ff9fcf', -.1, .02, 0, .022, .16), cap('#ff9fcf', 0, .0, .04, .022, .2), cap('#ff9fcf', .1, .03, -.02, .022, .14)],
  plane: () => [cap('#4fb8ff', 0, .5, 0, .15, .5, [PI / 2, 0, 0]), sp('#ffffff', 0, .5, .36, .17), face(CELL.plane, 0, .5, .36, .175, .175, .175, 1.7, 1.0), rbox('#ffd23f', 0, .52, .0, 1.0, .06, .28, null, .45), rbox('#ffd23f', 0, .54, -.42, .4, .05, .14, null, .45), rbox('#ff4d5a', 0, .68, -.44, .05, .22, .15, null, .4), sp('#2b1d4f', -.2, .36, .08, .06), sp('#2b1d4f', .2, .36, .08, .06), sp('#bfe9ff', 0, .62, -.06, .1, .09, .15)],
  soldier: () => [cap('#27408f', -.15, .18, 0, .1, .16), cap('#27408f', .15, .18, 0, .1, .16), cap('#3f6bff', 0, .52, 0, .27, .12), sp('#ffd9a8', 0, .76, .02, .2, .19, .19), face(CELL.soldier, 0, .76, .02, .205, .195, .195), cyl('#ff3b3b', 0, .94, 0, .17, .2), sp('#ffd23f', 0, 1.05, 0, .06), sp('#ffd9a8', -.3, .5, .06, .09, .13, .09), sp('#ffd9a8', .3, .5, .06, .09, .13, .09), rbox('#ffc233', 0, .5, .3, .52, .54, .08, null, .4), rbox('#ff3b3b', 0, .5, .35, .12, .4, .03, null, .4), rbox('#ff3b3b', 0, .5, .35, .36, .1, .03, null, .4)],
  top: () => [lathe('#ff7a2f', [[.01, 0], [.14, .09], [.34, .24], [.5, .42], [.52, .5], [.4, .58], [.15, .62], [.01, .64]], 0, 0, 0), face(CELL.top, 0, .42, 0, .535, .28, .535, 1.6, .85), tor('#ffd23f', 0, .52, 0, .5, .045, [PI / 2, 0, 0]), cyl('#3a6df0', 0, .8, 0, .05, .3), sp('#ff5fa8', 0, .96, 0, .08)],
  jack: () => [rbox('#8b5cf6', 0, .28, 0, .92, .52, .92, null, .3), rbox('#ffd23f', 0, .28, 0, .95, .1, .95, null, .45), rbox('#5b3fc4', 0, .57, 0, .98, .1, .98, null, .4), tor('#d6dbe8', 0, .64, 0, .12, .035, [PI / 2, 0, 0]), tor('#d6dbe8', 0, .7, 0, .12, .035, [PI / 2, 0, 0]), tor('#d6dbe8', 0, .76, 0, .12, .035, [PI / 2, 0, 0]), sp('#fff3e0', 0, .87, 0, .22, .2, .2), face(CELL.jack, 0, .87, 0, .225, .205, .205), cone('#ff3b3b', -.08, 1.04, 0, .1, .2, [0, 0, .4]), cone('#3ff2e8', .08, 1.04, 0, .1, .2, [0, 0, -.4]), sp('#ffd23f', -.15, 1.12, 0, .05), sp('#ffd23f', .15, 1.12, 0, .05)],
  mite: () => [sp('#c6ff8a', 0, .4, 0, .3), face(CELL.mite, 0, .4, 0, .305, .305, .305, 1.5, 1.3), ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], [.7, .7, 0], [-.7, .7, 0], [.7, -.5, -.4], [-.7, -.5, -.4], [0, -.7, 0]].map(d => sp('#4fa84a', d[0] * .3, .4 + d[1] * .3, d[2] * .3, .1)), sp('#4fa84a', -.15, .05, .1, .09), sp('#4fa84a', .15, .05, .1, .09)],
  bear: () => [sp('#b5651d', 0, .4, 0, .42, .38, .34), sp('#f3d9b1', 0, .38, .24, .28, .26, .12), sp('#b5651d', 0, .8, .05, .29, .27, .27), face(CELL.bear, 0, .8, .05, .295, .275, .275), sp('#b5651d', -.2, 1.0, .02, .11), sp('#b5651d', .2, 1.0, .02, .11), sp('#ffb3c1', -.2, 1.0, .08, .07), sp('#ffb3c1', .2, 1.0, .08, .07), sp('#f3d9b1', 0, .71, .27, .14, .1, .09), sp('#2b1d4f', 0, .75, .34, .045), sp('#b5651d', -.47, .46, .06, .12, .22, .12, [0, 0, .4]), sp('#b5651d', .47, .46, .06, .12, .22, .12, [0, 0, -.4]), cyl('#ffd23f', -.6, .5, .14, .2, .04, [0, 0, PI / 2], [.2, .04, .2]), cyl('#ffd23f', .6, .5, .14, .2, .04, [0, 0, PI / 2], [.2, .04, .2]), sp('#b5651d', -.2, .12, .04, .16, .13, .18), sp('#b5651d', .2, .12, .04, .16, .13, .18)],
  king: () => [rbox('#ffc233', 0, .2, 0, .92, .4, .82, null, .35), rbox('#d8344c', 0, .53, 0, .74, .3, .62, null, .35), rbox('#ffc233', 0, .82, .02, .58, .32, .52, null, .4), sp('#ffc233', 0, .82, 0, .3, .18, .33), face(CELL.king, 0, .82, 0, .305, .185, .335, 1.7, 1.0), tor('#fff0a8', 0, .98, 0, .27, .045, [PI / 2, 0, 0], [1, .8, 1]), ...[-.2, -.1, 0, .1, .2].map((x, i) => cone('#fff0a8', x, 1.08 + (i % 2 ? 0 : .03), 0, .06, .16)), sp('#ff3b3b', 0, 1.0, .26, .04), rbox('#6b3fc4', 0, .52, -.36, .96, .7, .06, null, .4), rbox('#f4f1ea', 0, .84, -.34, .9, .08, .08, null, .45), rbox('#ffc233', -.52, .52, .05, .15, .3, .15, null, .4), rbox('#ffc233', .52, .52, .05, .15, .3, .15, null, .4), sp('#3ff2e8', 0, .53, .32, .08)]
};

Object.assign(BUILD, {
  popper: () => [sp('#34344a', 0, .45, 0, .42, .4, .42), face(CELL.popper, 0, .45, 0, .425, .405, .425), tor('#ff4d5a', 0, .45, 0, .4, .04, [PI / 2, 0, 0]), cyl('#8a8fa8', 0, .87, 0, .13, .1), cap('#e0c27a', .05, 1.0, 0, .025, .2, [0, 0, .5]), sp('#ff9f1a', .13, 1.12, 0, .07), sp('#ffffff', -.22, .66, .24, .06, .04, .03), sp('#ff4d5a', -.16, .05, .1, .09, .06, .12), sp('#ff4d5a', .16, .05, .1, .09, .06, .12)],
  snail: () => [cap('#9be15d', 0, .14, -.05, .16, .7, [PI / 2, 0, 0]), sp('#9be15d', 0, .3, .4, .2), face(CELL.snail, 0, .3, .4, .205, .205, .205), cap('#9be15d', -.09, .55, .38, .025, .14), cap('#9be15d', .09, .55, .38, .025, .14), sp('#ffffff', -.09, .64, .38, .045), sp('#ffffff', .09, .64, .38, .045), sp('#ff9f43', 0, .5, -.2, .34), tor('#e07a1f', 0, .5, -.2, .22, .05, [0, PI / 2, 0]), tor('#e07a1f', 0, .5, -.2, .12, .05, [0, PI / 2, 0]), sp('#d9ffb0', 0, .08, .3, .12, .05, .12)],
  frog: () => [sp('#5fd35a', 0, .4, 0, .42, .34, .42), face(CELL.frog, 0, .42, 0, .425, .345, .425, 1.7, 1.1), sp('#d9ff9f', 0, .3, .2, .3, .2, .2), sp('#4aba4a', -.36, .16, -.22, .16, .14, .28), sp('#4aba4a', .36, .16, -.22, .16, .14, .28), sp('#4aba4a', -.22, .06, .3, .1, .06, .12), sp('#4aba4a', .22, .06, .3, .1, .06, .12)],
  turtle: () => [sp('#2e9d5a', 0, .5, 0, .46, .36, .46), tor('#ffd23f', 0, .55, 0, .3, .035, [PI / 2, 0, 0]), sp('#9be15d', 0, .28, 0, .4, .16, .45), sp('#9be15d', 0, .4, .44, .17, .15, .17), face(CELL.turtle, 0, .4, .44, .175, .155, .175), sp('#9be15d', -.28, .1, .22, .1, .08, .12), sp('#9be15d', .28, .1, .22, .1, .08, .12), sp('#9be15d', -.28, .1, -.22, .1, .08, .12), sp('#9be15d', .28, .1, -.22, .1, .08, .12)],
  pinwheel: () => [sp('#ffffff', 0, .2, 0, .32, .2, .32), face(CELL.pinwheel, 0, .2, 0, .325, .205, .325, 1.5, 1.4), cap('#e6b800', 0, .55, 0, .04, .5), sp('#ff4d5a', 0, .88, 0, .07)],
  mole: () => [sp('#6b4f3a', 0, .06, 0, .56, .1, .56), sp('#8a6a4f', 0, .42, 0, .42, .38, .42), face(CELL.mole, 0, .48, 0, .43, .39, .43), sp('#f5c6b0', 0, .38, .44, .1, .08, .08), sp('#f5e6c8', -.18, .12, .34, .07, .05, .1), sp('#f5e6c8', .18, .12, .34, .07, .05, .1), sp('#8a6a4f', -.3, .72, .05, .1), sp('#8a6a4f', .3, .72, .05, .1)],
  marble: () => [sp('#4fa8ff', 0, .5, 0, .5), tor('#ffd23f', 0, .5, 0, .5, .06, [0, 0, 0]), tor('#ff5fa8', 0, .5, 0, .5, .06, [PI / 2, 0, 0]), face(CELL.marble, 0, .5, 0, .505, .505, .505, 1.6, 1.4)],
  magnet: () => [arc('#e63946', 0, .45, 0, .3, .14, PI), cyl('#d6dbe8', -.3, .25, 0, .14, .24), cyl('#d6dbe8', .3, .25, 0, .14, .24), sp('#ff7b86', 0, .72, .08, .22, .17, .12), face(CELL.magnet, 0, .72, .08, .225, .175, .125, 1.5, 1.2), sp('#ffffff', -.3, .13, 0, .09, .03, .09), sp('#ffffff', .3, .13, 0, .09, .03, .09)],
  mimic: () => [rbox('#9a6a3a', 0, .3, 0, .95, .6, .8, null, .3), rbox('#c98a2b', 0, .78, -.12, .98, .3, .84, [-.35, 0, 0], .35), sp('#ff6b8a', 0, .56, .24, .24, .06, .22), ...[-.34, -.17, 0, .17, .34].map(x => cone('#ffffff', x, .66, .37, .06, .16)), sp('#ffe27a', 0, .44, .41, .08, .1, .03), sp('#fff3e0', 0, .88, .08, .26, .17, .2), face(CELL.mimic, 0, .88, .08, .265, .175, .205, 1.5, 1.1)],
  ghost: () => [lathe('#ffffff', [[.01, .04], [.46, .04], [.5, .15], [.45, .55], [.38, .82], [.2, .96], [.01, 1.0]], 0, 0, 0), ...[0, 1, 2, 3, 4, 5, 6].map(k => sp('#ffffff', Math.cos(k / 7 * TAU2) * .43, .08, Math.sin(k / 7 * TAU2) * .43, .1)), face(CELL.ghost, 0, .66, 0, .44, .3, .44, 1.6, 1.0), sp('#ffffff', -.5, .5, .05, .1, .1, .1), sp('#ffffff', .5, .5, .05, .1, .1, .1)],
  crane: () => [sp('#fff5e6', 0, .5, 0, .2, .18, .38), sp('#fff5e6', -.38, .6, 0, .4, .04, .22, [0, 0, .25]), sp('#fff5e6', .38, .6, 0, .4, .04, .22, [0, 0, -.25]), sp('#ff4d5a', -.68, .66, 0, .12, .03, .12), sp('#ff4d5a', .68, .66, 0, .12, .03, .12), cap('#fff5e6', 0, .68, .32, .06, .3, [.9, 0, 0]), sp('#ff6b6b', 0, .84, .5, .14), face(CELL.crane, 0, .84, .5, .145, .145, .145, 1.5, 1.2), cone('#ffb02e', 0, .82, .66, .05, .14, [PI / 2, 0, 0]), cone('#fff5e6', 0, .52, -.42, .09, .24, [-PI / 2, 0, 0])],
  spider: () => [sp('#7a3fd1', 0, .45, -.04, .34, .3, .36), sp('#8c52e6', 0, .5, .28, .24, .22, .22), face(CELL.spider, 0, .5, .28, .245, .225, .225, 1.7, 1.2), ...[-.2, -.05, .1, .25].flatMap(z => [cap('#5b2aa6', -.42, .28, z, .035, .34, [0, 0, 1.1]), cap('#5b2aa6', .42, .28, z, .035, .34, [0, 0, -1.1])]), sp('#ff5fa8', 0, .52, -.32, .1)],
  horse: () => [cap('#b5835a', -.3, .1, 0, .05, .95, [PI / 2, 0, 0]), cap('#b5835a', .3, .1, 0, .05, .95, [PI / 2, 0, 0]), sp('#b5835a', -.3, .2, .56, .06), sp('#b5835a', .3, .2, .56, .06), sp('#b5835a', -.3, .2, -.56, .06), sp('#b5835a', .3, .2, -.56, .06), sp('#f5deb3', 0, .58, 0, .3, .26, .45), cap('#f5deb3', 0, .84, .4, .14, .35, [.6, 0, 0]), sp('#f5deb3', 0, 1.0, .58, .2, .2, .28), face(CELL.horse, 0, 1.0, .58, .205, .205, .285), sp('#ffb3c1', 0, .94, .84, .1, .09, .08), sp('#6b3fc4', 0, .8, -.05, .2, .06, .3), ...[0, 1, 2, 3].map(k => sp('#7a3b0c', 0, 1.1 - k * .08, .38 - k * .09, .09)), sp('#7a3b0c', 0, .62, -.52, .13, .16, .1), cap('#f5deb3', -.22, .32, .25, .06, .3), cap('#f5deb3', .22, .32, .25, .06, .3), cap('#f5deb3', -.22, .32, -.25, .06, .3), cap('#f5deb3', .22, .32, -.25, .06, .3)],
  piggy: () => [sp('#ff9fc0', 0, .5, 0, .5, .42, .5), face(CELL.piggy, 0, .54, 0, .505, .425, .505, 1.7, 1.0), cyl('#ff7fa8', 0, .46, .5, .17, .14, [PI / 2, 0, 0]), sp('#d6457a', -.06, .46, .57, .03), sp('#d6457a', .06, .46, .57, .03), cone('#ff9fc0', -.26, .92, .12, .1, .2, [0, 0, .3]), cone('#ff9fc0', .26, .92, .12, .1, .2, [0, 0, -.3]), sp('#ff9fc0', -.26, .1, .22, .13, .1, .14), sp('#ff9fc0', .26, .1, .22, .13, .1, .14), sp('#ff9fc0', -.26, .1, -.22, .13, .1, .14), sp('#ff9fc0', .26, .1, -.22, .13, .1, .14), rbox('#2b1d4f', 0, .92, -.05, .3, .04, .06, null, .4), tor('#ff7fa8', 0, .6, -.52, .08, .025), sp('#ffd23f', .1, .96, .0, .05, .05, .02)],
  tank: () => [cap('#2b2b3a', -.42, .2, 0, .14, .9, [PI / 2, 0, 0]), cap('#2b2b3a', .42, .2, 0, .14, .9, [PI / 2, 0, 0]), rbox('#5fb04a', 0, .42, 0, .7, .3, .9, null, .3), sp('#5fb04a', 0, .64, -.05, .32, .2, .32), face(CELL.tank, 0, .64, -.05, .325, .205, .325, 1.8, .8), cap('#9aa0b5', 0, .66, .5, .07, .5, [PI / 2, 0, 0]), sp('#ff4d5a', 0, .66, .78, .09), sp('#ffd23f', .2, .82, -.15, .05)]
});
const TAU2 = Math.PI * 2;
/* animated accessories: unit geometry, rotates about its local z axis */
export const ACCGEO = {
  key: () => [cap('#ffd23f', 0, 0, -.45, .1, .6, [PI / 2, 0, 0]), sp('#ffd23f', -.5, 0, -.95, .42, .26, .09), sp('#ffd23f', .5, 0, -.95, .42, .26, .09), sp('#ffe27a', -.5, 0, -.97, .2, .12, .1), sp('#ffe27a', .5, 0, -.97, .2, .12, .1)],
  prop: () => [sp('#f2f2f2', -.5, 0, 0, .5, .08, .04), sp('#f2f2f2', .5, 0, 0, .5, .08, .04), sp('#ff4d5a', 0, 0, .02, .14)]
};
export const ACC = { rat: [{ k: 'key', off: [0, .62, -.3], sz: .22, spd: 5 }], bear: [{ k: 'key', off: [0, .55, -.38], sz: .5, spd: 3.5 }], plane: [{ k: 'prop', off: [0, .5, .56], sz: .34, spd: 40 }] };

/* ---------- scenery / items ---------- */
export const PROP = {
  pencil: () => [sp('#ff9fba', 0, .35, 0, .5, .4, .5), cyl('#c9ccd6', 0, .8, 0, .52, .5), cyl('#ffd23f', 0, 4.8, 0, .5, 8), cyl('#e6b800', 0, 4.8, .0, .51, 7.6, null, [.51, 7.6, .51]), cyl('#f1c27d', 0, 9.6, 0, .5, 1.6), cone('#f1c27d', 0, 10.6, 0, .5, 1.6), cone('#3a3350', 0, 11.6, 0, .17, .6)],
  crayon: () => [cyl('#ffffff', 0, 2.5, 0, .45, 5), cyl('#d8d8d8', 0, 2.5, 0, .475, 1.6), cone('#ffffff', 0, 5.6, 0, .45, 1.2), sp('#ffffff', 0, 6.15, 0, .13, .12, .13), sp('#ffffff', 0, .05, 0, .45, .12, .45)],
  tower: () => [rbox('#ff6b6b', 0, 1.4, 0, 2.8, 2.8, 2.8, null, .18), rbox('#ffd23f', .1, 4.1, -.05, 2.6, 2.6, 2.6, [0, .25, 0], .18), rbox('#4fa8ff', -.05, 6.6, .05, 2.4, 2.4, 2.4, [0, -.2, 0], .18), decal(CELL.A, 0, 1.4, 1.42, 2, 2), decal(CELL.B, .1 + Math.sin(.25) * 1.32, 4.1, -.05 + Math.cos(.25) * 1.32, 1.9, 1.9, [0, .25, 0]), decal(CELL.C, -.05 - Math.sin(.2) * 1.22, 6.6, .05 + Math.cos(.2) * 1.22, 1.8, 1.8, [0, -.2, 0])],
  books: () => [rbox('#d94f4f', 0, .5, 0, 4.6, 1.0, 3.4, null, .2), rbox('#f4ecd8', 0, .5, .25, 4.4, .8, 3.2, null, .1), rbox('#3b7dd8', .15, 1.5, 0, 4.2, 1.0, 3.1, [0, .15, 0], .2), rbox('#2a9d5c', -.2, 2.45, .1, 4.4, .9, 3.2, [0, -.2, 0], .2), rbox('#f4ecd8', -.2, 2.45, .5, 4.2, .72, 2.9, [0, -.2, 0], .1)],
  ball: () => [sp('#ff5fa8', 0, 2, 0, 2), tor('#ffffff', 0, 2, 0, 2.0, .18, [PI / 2, 0, 0]), tor('#ffd23f', 0, 2, 0, 2.0, .18, [0, 0, 0]), sp('#ffffff', 0, 4.0, 0, .25)],
  loco: () => [rbox('#e63946', 0, .8, -.4, 1.3, 1.2, 1.3, null, .25), cap('#ffd23f', 0, .85, .75, .55, .8, [PI / 2, 0, 0]), cyl('#2b1d4f', 0, 1.7, .9, .22, .55), sp('#fff', 0, 2.0, .9, .3, .2, .3), rbox('#ffd23f', 0, 1.65, -.5, 1.5, .15, 1.5, null, .5), ...[[-.7, .5], [.7, .5], [-.7, -.6], [.7, -.6]].map(w => cyl('#2b1d4f', w[0], .35, w[1], .35, .25, [0, 0, PI / 2], [.35, .25, .35]))],
  car: () => [rbox('#4fa8ff', 0, .8, 0, 1.4, 1.1, 2.2, null, .22), rbox('#ffd23f', 0, 1.45, 0, 1.5, .18, 2.3, null, .45), ...[[-.75, .7], [.75, .7], [-.75, -.7], [.75, -.7]].map(w => cyl('#2b1d4f', w[0], .35, w[1], .35, .25, [0, 0, PI / 2], [.35, .25, .35]))],
  tie: () => [rbox('#9a6a3a', 0, .12, 0, .5, .25, 2.4, null, .3)],
  rail: () => [cap('#c9ccd6', 0, .3, 0, .1, 1.0, [PI / 2, 0, 0])]
};
export const ITEM = {
  block: () => [rbox('#ffffff', 0, 0, 0, 1, 1, 1, null, .2), decal(CELL.A, 0, 0, .505, .8, .8), decal(CELL.B, .505, 0, 0, .8, .8, [0, PI / 2, 0]), decal(CELL.C, 0, 0, -.505, .8, .8, [0, PI, 0]), decal(CELL.D, -.505, 0, 0, .8, .8, [0, -PI / 2, 0])],
  drone: () => [lathe('#ffffff', [[.01, -.1], [.45, -.05], [.55, .03], [.42, .12], [.01, .14]], 0, 0, 0), sp('#bfe9ff', 0, .14, 0, .26, .2, .26), cap('#ffd23f', 0, .5, 0, .02, .2), sp('#ff4d5a', 0, .65, 0, .06), sp('#ffd23f', -.4, -.04, 0, .06), sp('#ffd23f', .4, -.04, 0, .06), sp('#ffd23f', 0, -.04, .4, .06)],
  chest: () => [rbox('#c98a2b', 0, .35, 0, 1.4, .7, 1.0, null, .25), rbox('#ffc233', 0, .8, 0, 1.45, .35, 1.05, null, .4), rbox('#ffe27a', 0, .55, .52, .25, .3, .06, null, .4), tor('#ffe27a', 0, .55, .0, .6, .05, [PI / 2, 0, 0], [1, 1.4, 1])],
  fence: () => [cap('#ffffff', 0, 1.8, 0, .38, 2.6), sp('#ffffff', 0, 3.4, 0, .38, .5, .38), tor('#ffffff', 0, 1.2, 0, .38, .07, [PI / 2, 0, 0])],
  disc: () => [lathe('#ffffff', [[.01, -.03], [.5, -.03], [.95, .05], [.9, .12], [.4, .1], [.01, .14]], 0, 0, 0)],
  ball: () => [sp('#ffffff', 0, 0, 0, .5), tor('#ffffff', 0, 0, 0, .5, .06, [PI / 2, 0, 0])],
  turret: () => [lathe('#ffffff', [[.01, 0], [.5, .02], [.55, .2], [.35, .6], [.01, .7]], 0, 0, 0), cap('#ffd23f', 0, .5, .4, .1, .5, [PI / 2, 0, 0]), sp('#ff4d5a', 0, .75, 0, .09)],
  rocket: () => [cap('#ffffff', 0, 0, 0, .13, .4, [PI / 2, 0, 0]), cone('#ff4d5a', 0, 0, .38, .13, .25, [PI / 2, 0, 0]), sp('#ffd23f', 0, 0, -.36, .1)]
};
/* toy water-blaster viewmodel (barrel points -z). body = tintable, acc = fixed colours */
export function gunParts() {
  const body = [cap('#ffffff', 0, 0, -.12, .085, .34, [PI / 2, 0, 0]), cap('#ffffff', 0, -.16, .06, .05, .12, [.4, 0, 0]), cyl('#ffffff', 0, .015, -.43, .05, .26, [PI / 2, 0, 0]), sp('#ffffff', 0, .015, -.57, .052)];
  const acc = [cap('#7df9ff', 0, .12, -.12, .062, .22, [PI / 2, 0, 0]), tor('#ffffff', 0, .015, -.5, .055, .018), cap('#2b1d4f', 0, -.075, -.04, .018, .05, [.2, 0, 0]), sp('#ffffff', 0, .09, .04, .025), cap('#ffffff', 0, -.03, -.27, .04, .1, [PI / 2, 0, 0])];
  return { body, acc };
}
export function makeRug() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); const R = 512;
  const rings = [['#5a3fa8', 512], ['#ffd23f', 500], ['#ff5fa8', 478], ['#3a2a7c', 456], ['#3ff2e8', 330], ['#4a3492', 318], ['#ff9f43', 190], ['#6c4dd1', 178], ['#ffd23f', 70]];
  for (const [col, r] of rings) { g.fillStyle = col; g.beginPath(); g.arc(R, R, r, 0, 7); g.fill(); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; g.fillStyle = i % 2 ? '#ff5fa8' : '#3ff2e8'; g.beginPath(); g.moveTo(R + Math.cos(a) * 440, R + Math.sin(a) * 440); g.lineTo(R + Math.cos(a + .09) * 340, R + Math.sin(a + .09) * 340); g.lineTo(R + Math.cos(a - .09) * 340, R + Math.sin(a - .09) * 340); g.fill(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(R + Math.cos(a) * 255, R + Math.sin(a) * 255, 24, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(R + Math.cos(a + .26) * 130, R + Math.sin(a + .26) * 130, 12, 0, 7); g.fill(); }
  g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.setLineDash([10, 14]); g.beginPath(); g.arc(R, R, 400, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function makeWood() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const cols = ['#a9733f', '#b07a45', '#9c6836', '#b8824c'];
  for (let i = 0; i < 4; i++) { g.fillStyle = cols[i]; g.fillRect(0, i * 64, 256, 64); g.fillStyle = '#00000022'; g.fillRect(0, i * 64, 256, 3); g.strokeStyle = '#7a4d26'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); const y = i * 64 + 12 + k * 14; g.moveTo(0, y); g.bezierCurveTo(70, y + 4, 140, y - 4, 256, y + 3); g.stroke(); } g.fillStyle = '#00000022'; g.fillRect((i * 97) % 256, i * 64, 3, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

ACCGEO.wheel = () => [[.55, .32, .2], [-.32, .55, 1.8], [-.55, -.32, 3.4], [.32, -.55, 5.0]].map((b, k) => sp(['#ff4d5a', '#ffd23f', '#3ff2e8', '#8dff4a'][k], b[0], b[1], 0, .5, .2, .05, [0, 0, b[2] - .3]));
ACC.turtle = [{ k: 'key', off: [0, .8, -.2], sz: .22, spd: 4 }]; ACC.pinwheel = [{ k: 'wheel', off: [0, .88, .1], sz: .5, spd: 5 }]; ACC.horse = []; 
