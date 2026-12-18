import * as THREE from '../vendor/three.module.min.js';
import { WEAPONS, PASSIVES, ENEMIES as ET, SPAWN, XP, PLAYER, SHOP, SHOP_EFFECT, TIERS, TIER_FX, GEAR, ACTIVES, ACTIVE_SLOTS, MAX_W_LV, MAX_P_LV, MAX_A_LV, W_SLOTS, P_SLOTS, RUN_SECONDS } from './data.js';
import { Snd } from './audio.js';
import { Meta } from './meta.js';
import { makeAtlas, makeMats, makeOutline, makeRug, makeWood, mkGeo, withLow, BUILD, ACC, ACCGEO, PROP, ITEM, gunParts } from './toys.js';
import { svg as iconSvg, tile as iconTile } from './icons.js';
import { gunModel } from './guns.js';

const $ = id => document.getElementById(id);
const _tq = new URLSearchParams(location.search).get('touch');
const TOUCH = _tq === '1' ? true : _tq === '0' ? false : (matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && !matchMedia('(any-pointer:fine)').matches));
const R2 = Math.random, TAU = Math.PI * 2;
const rnd = (a, b) => a + R2() * (b - a);
document.body.classList.toggle('touch', TOUCH);
const Platform = window.Platform || { init: cb => cb && cb(), gameplayStart() { }, gameplayStop() { }, happyTime() { }, showMidgame: cb => cb && cb(), showRewarded: cb => cb && cb(true) };

/* ================= options + quality ================= */
const OPT_KEY = 'plasticswarm_opts'; let OPT = { fire: TOUCH ? 'auto' : 'manual', calm: false, q: 'auto', fps: false };
try { Object.assign(OPT, JSON.parse(localStorage.getItem(OPT_KEY) || '{}')); } catch (e) { }
const URLQ = new URLSearchParams(location.search);
if (['auto', 'high', 'low', 'lowest'].includes(URLQ.get('q'))) OPT.q = URLQ.get('q');
if (!['auto', 'high', 'low', 'lowest'].includes(OPT.q)) OPT.q = 'auto';
if (URLQ.get('fps') === '1') OPT.fps = true;
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) { } };
const DPR = window.devicePixelRatio || 1;
const WEAKDEV = TOUCH || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
/* MOB = the ultra-light mobile path (sprite enemies, merged props, Lambert, 30 fps cap, small canvas, hard caps).
   Used automatically on touch devices (unless Quality = High) and when Quality = Lowest. Decided once at load; changing it reloads. */
const isMob = q => q === 'lowest' || (TOUCH && q !== 'high');
const MOB = isMob(OPT.q);
document.body.classList.toggle('mob', MOB);
const MOBCAP = 150, ECAP = MOB ? 190 : 520, BCAP = MOB ? 150 : 700, GCAP = MOB ? 250 : 700;
let M60 = MOB, MOBSTEP = MOB ? 1 / 60 : 1 / 30; /* mobile aims for 60 fps; drops to a 30 fps loop on its own if the device cannot keep up */
const PXB = 340000; /* mobile pixel budget: ~340k internal pixels in any orientation (was a fixed 540 px height = a 234 px tall picture in landscape) */
/* tiers; Auto = per-device start tier + dynamic resolution (+ one-way drop to Low if still slow) */
const QSET = {
  high: { pr: Math.min(DPR, TOUCH ? 1.25 : 1.5), outline: true, lod: 15, pcap: 1800, pf: 1, nums: 70, propLo: false, ov: TOUCH ? 1 : Math.min(DPR, 2) },
  low: { pr: Math.min(DPR, 1) * (TOUCH ? .85 : 1), outline: false, lod: 8, pcap: 650, pf: .5, nums: 30, propLo: true, ov: 1 },
  lowest: { pr: .6, outline: false, lod: 0, pcap: 200, pf: .25, nums: 0, propLo: true, ov: 1 }
};
let autoDrop = false, DRS = 1;
const qLevel = () => MOB ? 'lowest' : OPT.q === 'auto' ? (autoDrop || WEAKDEV ? 'low' : 'high') : OPT.q;
let QS = QSET[qLevel()];
/* ================= renderer / scene ================= */
const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOB && !TOUCH && QS === QSET.high && !WEAKDEV, powerPreference: 'high-performance', precision: MOB ? 'mediump' : 'highp', stencil: false }); }
catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="scr"><h2>WebGL is not available</h2></div>'); throw e; }
let PR = QS.pr;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a1f5a); scene.fog = MOB ? new THREE.Fog(0x2a1f5a, 20, 56) : new THREE.Fog(0x2a1f5a, 40, 115);
const camera = new THREE.PerspectiveCamera(75, 1, .1, MOB ? 62 : 200); camera.rotation.order = 'YXZ'; scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a7fe0, MOB ? 3.1 : 2.1));
if (!MOB) { const sun = new THREE.DirectionalLight(0xfff2dd, 1.5); sun.position.set(.4, 1, .3); scene.add(sun); }
const ov = $('ov'), octx = ov.getContext('2d'); let W = 1, H = 1, OPR = 1;
let rzKey = '', radC = null, rctx = null, radS = 92;
if (MOB) { ov.style.display = 'none'; radC = document.createElement('canvas'); radC.style.cssText = 'position:fixed;pointer-events:none;display:none;left:auto;right:calc(10px + env(safe-area-inset-right,0px));top:calc(72px + env(safe-area-inset-top,0px));z-index:1'; document.body.appendChild(radC); rctx = radC.getContext('2d'); }
function resize() {
  W = window.innerWidth; H = window.innerHeight; PR = (MOB ? Math.min(Math.sqrt(PXB / Math.max(1, W * H)), 1.25, DPR) : QS.pr) * DRS;
  const key = W + 'x' + H + 'x' + PR.toFixed(3); if (key === rzKey) return; rzKey = key; /* mobile browsers fire resize for URL-bar moves; re-allocating the buffer each time is costly */
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
  if (MOB) { radS = H < 520 ? 88 : W < 600 ? 92 : 124; radC.width = radC.height = radS; radC.style.width = radC.style.height = radS + 'px'; radC.style.top = 'calc(' + (H < 520 ? 72 : 86) + 'px + env(safe-area-inset-top,0px))'; } else { OPR = QS.ov; ov.width = W * OPR; ov.height = H * OPR; }
  camera.aspect = W / H; baseFov = W / H < 1 ? 92 : 75; camera.fov = baseFov; camera.updateProjectionMatrix();
}
let baseFov = 75; window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => { setTimeout(resize, 150); setTimeout(resize, 600); }); if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => location.reload()); /* phones drop the GL context when the tab is backgrounded: reload instead of a black screen */

const AR = PLAYER.arena;
function flat(geo) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }
function inst(geo, mat, cap) { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; }
function wm(m, i, x, y, z, sx, sy, sz, yaw) { const a = m.instanceMatrix.array, o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw); a[o] = c * sx; a[o + 1] = 0; a[o + 2] = -s * sx; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s * sz; a[o + 9] = 0; a[o + 10] = c * sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
function wc(m, i, r, g, b) { const a = m.instanceColor.array, o = i * 3; a[o] = r; a[o + 1] = g; a[o + 2] = b; }
function upr(a, len) { a.clearUpdateRanges(); a.addUpdateRange(0, len); a.needsUpdate = true; }
function fin(m, n) { m.count = n; m.visible = n > 0; if (n === 0) return; upr(m.instanceMatrix, n * 16); if (m.instanceColor) upr(m.instanceColor, n * 3); }
const hexRGB = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const BASIC = { toneMapped: false }, ADD = { toneMapped: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
const ATLAS = makeAtlas(MOB ? .5 : 1), { toon: TOON0, outline: OUTL } = makeMats(ATLAS);
const TOON = MOB ? new THREE.MeshLambertMaterial({ map: ATLAS, vertexColors: true, alphaTest: .4 }) : TOON0; /* mobile: plain Lambert (hemisphere light only), no outlines */
const TOONS = [];
class Toon { constructor(geo, cap) { this.m = inst(geo, TOON, cap); if (MOB) this.o = { visible: false, count: 0 }; else { this.o = new THREE.InstancedMesh(geo, OUTL, cap); this.o.instanceMatrix = this.m.instanceMatrix; this.o.count = 0; this.o.visible = false; this.o.frustumCulled = false; scene.add(this.o); } TOONS.push(this); } fin(n) { fin(this.m, n); this.o.count = n; if (!MOB) this.o.visible = QS.outline && n > 0; }
  dispose() { scene.remove(this.m); if (!MOB) { scene.remove(this.o); this.o.dispose(); } this.m.dispose(); this.m.geometry.dispose(); const i = TOONS.indexOf(this); if (i >= 0) TOONS.splice(i, 1); } }
function wmt(m, i, x, y, z, sx, sy, sz, yaw, tilt) { const a = m.instanceMatrix.array, o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt); a[o] = c * ct * sx; a[o + 1] = st * sx; a[o + 2] = -s * ct * sx; a[o + 3] = 0; a[o + 4] = -c * st * sy; a[o + 5] = ct * sy; a[o + 6] = s * st * sy; a[o + 7] = 0; a[o + 8] = s * sz; a[o + 9] = 0; a[o + 10] = c * sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
let trainT, carT, propSet = [], propLo = null; const TCARS = [[null, 0, 0], [null, 1, -.075], [null, 2, -.14], [null, 3, -.205]];
const cols8 = ['#ff5a5f', '#ffd23f', '#3ff2e8', '#8dff4a', '#b06bff', '#ff9f43', '#4fa8ff', '#ff5fa8'].map(hexRGB);
{ // toy room: wooden floor + round rug (static)
  const wood = makeWood(); wood.repeat.set(36, 36); if (MOB) wood.anisotropy = 1;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.MeshLambertMaterial({ map: wood, precision: 'highp' })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(AR + 3.2, MOB ? 40 : 72), new THREE.MeshLambertMaterial({ map: (() => { const t = makeRug(); if (MOB) t.anisotropy = 1; return t; })() })); rug.rotation.x = -Math.PI / 2; rug.position.y = .03; scene.add(rug);
}
/* mobile: every static prop is baked into a few merged geometries (8 angular sectors, so frustum culling still drops the back half);
   only the train stays instanced. Fewer props, low-poly parts, rails/ties are plain boxes. */
const _wf = { instanceMatrix: { array: new Float32Array(16) } }, _mx = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3(), SECT = 8;
function buildPropsMob() {
  propLo = true; const RR = AR + 5.2, NS = 72, bufs = Array.from({ length: SECT }, () => ({ p: [], n: [], u: [], c: [] }));
  const bake = (geo, x, z, sx, sy, sz, yaw, tilt, t) => {
    wmt(_wf, 0, x, 0, z, sx, sy, sz, yaw, tilt); _mx.fromArray(_wf.instanceMatrix.array); _nm.getNormalMatrix(_mx);
    const b = bufs[Math.min(SECT - 1, Math.floor((Math.atan2(z, x) + Math.PI) / TAU * SECT))], P_ = geo.attributes.position.array, N_ = geo.attributes.normal.array, U_ = geo.attributes.uv.array, C_ = geo.attributes.color.array;
    for (let i = 0; i < P_.length; i += 3) { _v.set(P_[i], P_[i + 1], P_[i + 2]).applyMatrix4(_mx); b.p.push(_v.x, _v.y, _v.z); _v.set(N_[i], N_[i + 1], N_[i + 2]).applyMatrix3(_nm).normalize(); b.n.push(_v.x, _v.y, _v.z); b.c.push(C_[i] * t[0], C_[i + 1] * t[1], C_[i + 2] * t[2]); }
    for (let i = 0; i < U_.length; i++) b.u.push(U_[i]);
  };
  const box = (c, sx, sy, sz, y) => mkGeo([{ g: new THREE.BoxGeometry(1, 1, 1), c, p: [0, y, 0], s: [sx, sy, sz], r: [0, 0, 0] }]);
  const rail = box('#c9ccd6', .2, .2, 1.2, .3), tie = box('#9a6a3a', .5, .25, 2.4, .12), seg = 2 * Math.PI * RR / NS, one = [1, 1, 1];
  for (let i = 0; i < NS; i++) { const a = (i + .5) / NS * TAU, yaw = -a; for (let k = 0; k < 2; k++) { const rr = RR + (k ? .6 : -.6); bake(rail, Math.cos(a) * rr, Math.sin(a) * rr, 1, 1, seg / 1.25, yaw, 0, one); } bake(tie, Math.cos(a) * RR, Math.sin(a) * RR, 1, 1, 1, yaw + Math.PI / 2, 0, one); }
  trainT = new Toon(mkGeo(withLow(PROP.loco)), 2); carT = new Toon(mkGeo(withLow(PROP.car)), 6); propSet.push(trainT, carT);
  let seed = 12345; const rs = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, rr_ = (a, b) => a + rs() * (b - a);
  const mk = (fn, n, tintFn, tilt) => { const g = mkGeo(withLow(fn)); for (let i = 0; i < n; i++) { const a = rs() * TAU, d = rr_(AR + 11, AR + 52), sc = rr_(.9, 1.7); bake(g, Math.cos(a) * d, Math.sin(a) * d, sc, sc, sc, rs() * TAU, tilt ? rr_(-.13, .13) : 0, tintFn(i)); } };
  mk(PROP.pencil, 8, i => one, true); mk(PROP.crayon, 12, i => cols8[i % 8], true); mk(PROP.tower, 6, i => one, false); mk(PROP.books, 6, i => one, false); mk(PROP.ball, 4, i => cols8[(i * 3) % 8], false);
  for (const b of bufs) { if (!b.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, TOON); m.matrixAutoUpdate = false; scene.add(m); }
}
function buildProps(lo) { // rails, train, giant pencils / crayons / blocks / books (rebuilt when the quality tier changes)
  if (MOB) return buildPropsMob();
  for (const T of propSet) T.dispose(); propSet = []; propLo = lo;
  const B_ = lo ? withLow : f => f(), mkT = (f, n) => { const T = new Toon(mkGeo(B_(f)), n); propSet.push(T); return T; };
  const RR = AR + 5.2, NS = 72;
  const rails = new Toon(mkGeo(withLow(PROP.rail)), NS * 2), ties = new Toon(mkGeo(withLow(PROP.tie)), NS); propSet.push(rails, ties);
  const seg = 2 * Math.PI * RR / NS; for (let i = 0; i < NS; i++) { const a = (i + .5) / NS * TAU, yaw = -a; for (let k = 0; k < 2; k++) { const rr = RR + (k ? .6 : -.6); wm(rails.m, i * 2 + k, Math.cos(a) * rr, .12, Math.sin(a) * rr, 1, 1, seg / 1.25, yaw); wc(rails.m, i * 2 + k, 1, 1, 1); } wm(ties.m, i, Math.cos(a) * RR, 0, Math.sin(a) * RR, 1, 1, 1, yaw + Math.PI / 2); wc(ties.m, i, 1, 1, 1); } rails.fin(NS * 2); ties.fin(NS);
  trainT = mkT(PROP.loco, 2); carT = mkT(PROP.car, 6);
  let seed = 12345; const rs = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, rr_ = (a, b) => a + rs() * (b - a);
  const mk = (geo, n, tintFn, tilt) => { const T = mkT(geo, n); for (let i = 0; i < n; i++) { const a = rs() * TAU, d = rr_(AR + 11, AR + 52), sc = rr_(.9, 1.7); const t = tintFn(i); wmt(T.m, i, Math.cos(a) * d, 0, Math.sin(a) * d, sc, sc, sc, rs() * TAU, tilt ? rr_(-.13, .13) : 0); wc(T.m, i, t[0], t[1], t[2]); } T.fin(n); };
  mk(PROP.pencil, 16, i => [1, 1, 1], true); mk(PROP.crayon, 22, i => cols8[i % 8], true); mk(PROP.tower, 10, i => [1, 1, 1], false); mk(PROP.books, 12, i => [1, 1, 1], false); mk(PROP.ball, 7, i => cols8[(i * 3) % 8], false);
}
buildProps(QS.propLo);
function trainTick(t) { const RR = AR + 5.2, sp = .05; const cars = TCARS; cars[0][0] = trainT.m; cars[1][0] = cars[2][0] = cars[3][0] = carT.m; let li = 0, ci = 0;
  for (const [m, , off] of cars) { const a = t * sp + off, x = Math.cos(a) * RR, z = Math.sin(a) * RR, yaw = -a + Math.PI / 2 * 0; if (m === trainT.m) { wm(m, 0, x, .12, z, 1.1, 1.1, 1.1, yaw); wc(m, 0, 1, 1, 1); } else { wm(m, ci, x, .12, z, 1.1, 1.1, 1.1, yaw); wc(m, ci, [1, 1, 1][0], 1, 1); ci++; } }
  trainT.fin(1); carT.fin(ci); }
/* ================= data containers ================= */
const MAXE = 520, MAXB = 700, MAXG = 700, MAXP = 1800, MAXEB = 160;
const E = { n: 0, pw: new Float32Array(MAXE), uid: new Int32Array(MAXE), x: new Float32Array(MAXE), z: new Float32Array(MAXE), vx: new Float32Array(MAXE), vz: new Float32Array(MAXE), hp: new Float32Array(MAXE), mhp: new Float32Array(MAXE), type: new Uint8Array(MAXE), flash: new Float32Array(MAXE), t1: new Float32Array(MAXE), st: new Uint8Array(MAXE), ocd: new Float32Array(MAXE), yaw: new Float32Array(MAXE), ph: new Float32Array(MAXE), hd: new Float32Array(MAXE), wob: new Float32Array(MAXE), an: new Float32Array(MAXE), tm: new Float32Array(MAXE) };
const EF = ['pw', 'uid', 'x', 'z', 'vx', 'vz', 'hp', 'mhp', 'type', 'flash', 't1', 'st', 'ocd', 'yaw', 'ph', 'hd', 'wob', 'an', 'tm'];
let uidc = 1;
const TI = Object.fromEntries(ET.map((e, i) => [e.id, i]));
const EGc = [], egOf = t => EGc[t] || (EGc[t] = mkGeo(BUILD[ET[t].id]())), ACCG = {}, accGeoOf = k => ACCG[k] || (ACCG[k] = mkGeo(ACCGEO[k]()));
/* mobile: only bosses/elites are real 3D (low-poly Lambert); every other enemy is a camera-facing sprite from a baked atlas (one draw call) */
const EM = ET.map((t, i) => MOB ? (t.boss ? new Toon(mkGeo(withLow(BUILD[t.id])), 4) : null) : new Toon(egOf(i), MAXE));
const EML = MOB ? ET.map(() => null) : ET.map(t => inst(mkGeo(withLow(BUILD[t.id])), TOON, MAXE)); const ECOL = ET.map(t => hexRGB(t.col));
const ACCM = MOB ? { key: new Toon(mkGeo(withLow(ACCGEO.key)), 4), prop: null, wheel: null } : { key: new Toon(accGeoOf('key'), MAXE), prop: new Toon(accGeoOf('prop'), 200), wheel: ACCGEO.wheel ? new Toon(accGeoOf('wheel'), 200) : null };
const ACCL = MOB ? { key: null, prop: null, wheel: null } : { key: inst(mkGeo(withLow(ACCGEO.key)), TOON, MAXE), prop: inst(mkGeo(withLow(ACCGEO.prop)), TOON, 200), wheel: ACCGEO.wheel ? inst(mkGeo(withLow(ACCGEO.wheel)), TOON, 200) : null };
const shadows = inst(new THREE.CircleGeometry(.5, MOB ? 8 : 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3, depthWrite: false }), (MOB ? 220 : MAXE + 16));
const B = { n: 0, x: new Float32Array(MAXB), z: new Float32Array(MAXB), vx: new Float32Array(MAXB), vz: new Float32Array(MAXB), dmg: new Float32Array(MAXB), life: new Float32Array(MAXB), pierce: new Int8Array(MAXB), kb: new Float32Array(MAXB), rad: new Float32Array(MAXB), col: new Float32Array(MAXB * 3), h0: new Int32Array(MAXB), h1: new Int32Array(MAXB), h2: new Int32Array(MAXB), h3: new Int32Array(MAXB) };
const bMesh = inst(new THREE.SphereGeometry(.15, MOB ? 5 : 8, MOB ? 4 : 6), new THREE.MeshBasicMaterial(BASIC), MAXB);
const G_ = { n: 0, x: new Float32Array(MAXG), z: new Float32Array(MAXG), v: new Float32Array(MAXG), mag: new Uint8Array(MAXG), sp: new Float32Array(MAXG), ph: new Float32Array(MAXG) };
const gMesh = inst(new THREE.SphereGeometry(.2, MOB ? 6 : 8, MOB ? 4 : 6), new THREE.MeshBasicMaterial(BASIC), MAXG);
const PT = { i: 0, n: 0, x: new Float32Array(MAXP), y: new Float32Array(MAXP), z: new Float32Array(MAXP), vx: new Float32Array(MAXP), vy: new Float32Array(MAXP), vz: new Float32Array(MAXP), life: new Float32Array(MAXP), max: new Float32Array(MAXP), sz: new Float32Array(MAXP), c: new Float32Array(MAXP * 3) };
const pMesh = inst(new THREE.SphereGeometry(.5, MOB ? 4 : 6, MOB ? 3 : 4), new THREE.MeshBasicMaterial(BASIC), MAXP);
const fxSph = inst(new THREE.SphereGeometry(1, MOB ? 8 : 12, MOB ? 5 : 8), new THREE.MeshBasicMaterial(ADD), 40);
const FLOOR = hexRGB('#4a3492'), mixF = (c, a) => [FLOOR[0] + (c[0] - FLOOR[0]) * a, FLOOR[1] + (c[1] - FLOOR[1]) * a, FLOOR[2] + (c[2] - FLOOR[2]) * a];
const GRND = { toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 };
const fxRing = inst(new THREE.RingGeometry(.94, 1, MOB ? 32 : 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...GRND, opacity: .9 }), 90);
const fxDisc = inst(new THREE.CircleGeometry(1, MOB ? 20 : 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...GRND, opacity: .6 }), 120);
const fxBeam = inst(new THREE.CylinderGeometry(.5, .5, 1, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial(ADD), 220);
const ebMesh = inst(new THREE.SphereGeometry(.38, MOB ? 7 : 10, MOB ? 5 : 8), new THREE.MeshBasicMaterial(BASIC), MAXEB);
const orbT = new Toon(mkGeo(ITEM.block()), 16), orbMesh = orbT.m;
const droneT = new Toon(mkGeo(ITEM.drone()), 12), droneMesh = droneT.m;
const discT = new Toon(mkGeo(ITEM.disc()), 16), discMesh = discT.m;
const ballT = new Toon(mkGeo(ITEM.ball()), 16), ballMesh = ballT.m;
const rockT = new Toon(mkGeo(ITEM.rocket()), 24), rockMesh = rockT.m;
const chestT = new Toon(mkGeo(ITEM.chest()), 6), chestMesh = chestT.m;
const beamLight = inst(new THREE.BoxGeometry(.18, 60, .18), new THREE.MeshBasicMaterial(ADD), 6);
const fenceT = new Toon(mkGeo(ITEM.fence()), 64), fenceMesh = fenceT.m;
const turT = new Toon(mkGeo(ITEM.turret()), 4), turMesh = turT.m;

/* ---- mobile enemy sprites: every regular enemy type is rendered once from its 3D model into a 6x6 atlas (render target),
   then all enemies are ONE draw call of camera-facing quads (cylindrical billboards, alpha-tested, fogged) ---- */
let SPR = null;
function makeSprites() {
  const CN = 6, CS = 128, rt = new THREE.WebGLRenderTarget(CN * CS, CN * CS, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x9a7fe0, 2.4)); const dl = new THREE.DirectionalLight(0xfff2dd, 1.5); dl.position.set(.5, 1, .8); sc.add(dl);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100), uT = [], box = new THREE.Box3(), prevRT = renderer.getRenderTarget(), prevAC = renderer.autoClear;
  renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); rt.scissorTest = false; renderer.clear();
  for (let i = 0; i < CN * CN; i++) uT.push(new THREE.Vector4(1, 0, 0, 0));
  ET.forEach((d, t) => {
    if (d.boss) return;
    const g = new THREE.Group(), w = d.r * 2, geo = egOf(t), m = new THREE.Mesh(geo, TOON0), o = new THREE.Mesh(geo, OUTL); m.scale.set(w, d.h, w); o.scale.copy(m.scale); g.add(m, o);
    const A = ACC[d.id]; if (A) for (const a of A) { const ag = new THREE.Mesh(accGeoOf(a.k), TOON0), ao = new THREE.Mesh(accGeoOf(a.k), OUTL), sz = a.sz * w; ag.scale.setScalar(sz); ao.scale.setScalar(sz); ag.position.set(a.off[0] * w, a.off[1] * d.h, a.off[2] * w); ao.position.copy(ag.position); g.add(ag, ao); }
    sc.add(g); g.updateMatrixWorld(true); box.setFromObject(g); const hx = Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) + .07 * w, y0 = Math.min(0, box.min.y) - .02, y1 = box.max.y + .05 * d.h, s = Math.max(2 * hx, y1 - y0) * 1.08;
    cam.left = -s / 2; cam.right = s / 2; cam.top = s / 2; cam.bottom = -s / 2; cam.position.set(0, y0 + s / 2, 20); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const cx = t % CN, cy = Math.floor(t / CN); rt.viewport.set(cx * CS, cy * CS, CS, CS); rt.scissor.set(cx * CS, cy * CS, CS, CS); rt.scissorTest = true;
    renderer.setRenderTarget(rt); renderer.clearDepth(); renderer.render(sc, cam); sc.remove(g); uT[t].set(s, y0, 0, 0);
  });
  rt.scissorTest = false; renderer.setRenderTarget(prevRT); renderer.autoClear = prevAC; renderer.setClearColor(0x000000, 1);
  for (let i = 0; i < ET.length; i++) { if (EGc[i]) { EGc[i].dispose(); EGc[i] = null; } } for (const k in ACCG) { ACCG[k].dispose(); delete ACCG[k]; }
  const q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), sg = new THREE.InstancedBufferGeometry(); sg.index = q.index; sg.setAttribute('position', q.attributes.position); sg.setAttribute('uv', q.attributes.uv);
  const mkA = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXE * k), k); a.setUsage(THREE.DynamicDrawUsage); sg.setAttribute(n, a); return a; };
  const aP = mkA('aP', 4), aQ = mkA('aQ', 2), aC = mkA('aC', 3); sg.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, precision: 'highp', uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), { map: { value: rt.texture }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uT: { value: uT } }),
    vertexShader: `uniform vec3 uRight; uniform vec4 uT[36]; attribute vec4 aP; attribute vec2 aQ; attribute vec3 aC; varying vec2 vUv; varying vec3 vC;
#include <fog_pars_vertex>
void main(){ vec4 t = uT[int(aQ.y + .5)]; vec3 wp = aP.xyz + uRight * (position.x * t.x * aP.w) + vec3(0., (position.y * t.x + t.y) * aQ.x, 0.);
  vec4 mvPosition = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * mvPosition; float c = aQ.y + .25; vUv = (vec2(mod(c, 6.), floor(c / 6.)) + uv) / 6.; vC = aC;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC;
#include <fog_pars_fragment>
void main(){ vec4 tx = texture2D(map, vUv); if (tx.a < .45) discard; gl_FragColor = vec4(tx.rgb * vC, 1.);
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  const mesh = new THREE.Mesh(sg, mat); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  return { mesh, sg, mat, aP, aQ, aC, n: 0, right: mat.uniforms.uRight.value, rt };
}
function sprFin() { const S_ = SPR, n = S_.n; S_.sg.instanceCount = n; S_.mesh.visible = n > 0; if (n) { upr(S_.aP, n * 4); upr(S_.aQ, n * 2); upr(S_.aC, n * 3); } }

/* viewmodel gun: toy water-blaster */
const gun = new THREE.Group(); camera.add(gun);
const GP = gunParts(), gunBodyGeo = mkGeo(GP.body), gunAccGeo = mkGeo(GP.acc), gunMat = TOON.clone(), GOUT = makeOutline(.008);
const gunBody = new THREE.Mesh(gunBodyGeo, gunMat), gunAcc = new THREE.Mesh(gunAccGeo, TOON), gunO1 = new THREE.Mesh(gunBodyGeo, GOUT), gunO2 = new THREE.Mesh(gunAccGeo, GOUT);
if (MOB) gunO1.visible = gunO2.visible = false; gun.add(gunBody, gunAcc, gunO1, gunO2); gun.position.set(.2, -.19, -.34);
const flash = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2a0, ...ADD, opacity: .5 })); flash.position.set(0, .015, -.66); flash.visible = false; gun.add(flash); let curGM = null;
let recoil = 0, flashT = 0; const shk = [0, 0, 0];
if (MOB) SPR = makeSprites();

/* ================= run state ================= */
const S = { mode: 'menu', t: 0, kills: 0, gold: 0, lv: 1, xp: 0, xpNeed: XP.first, pend: 0, lvWait: 0, hp: 100, maxhp: 100, px: 0, pz: 0, yaw: 0, pitch: -.12, pvx: 0, pvz: 0, inv: 0, dashT: 0, dashDx: 0, dashDz: -1, walk: 0, shake: 0, weapons: [], passives: {}, actives: [], auto: OPT.fire === 'auto', fireBtn: false, mouse: false, hadLock: false, revived: false, nearI: -1, nearD2: 1e9, tf: 1, slowT: 0, fence: null, bossesAlive: 0, ring: [], evs: {}, streak: 0, streakT: 0, victory: false, endT: 0, chestsRun: 0, time: 0, hitMark: 0, flashHP: 0, startGear: null, ts: 1, bannerT: 0, goldMul: 1 };
const P = { dmg: 1, rate: 1, area: 1, projspd: 1, speed: 1, maxhp: 100, regen: 0, armor: 0, dur: 1, magnet: 4, xp: 1, crit: .05 };
const KEYS = {}, ROCK = [], BALLS = [], DISCS = [], BEAMS = [], PATCH = [], EB = [], NUMS = [], CHESTS = [], TURR = [], BOMBS = [], GLUE = [], FXS = [], FXR = [], FXD = [];
const hpMul = () => 1 + S.t * SPAWN.hpLin + SPAWN.hpQuad * (S.t / 300) ** 2, dmgMul = () => 1 + S.t * SPAWN.dmgLin;
function recomputeP() {
  const L = id => S.passives[id] || 0, sh = k => SHOP_EFFECT[k] * Meta.shopLevel(k);
  const pv = id => PASSIVES[id].per * L(id);
  P.dmg = 1 + pv('dmg') + sh('dmg'); P.rate = 1 + pv('rate'); P.area = 1 + pv('area'); P.projspd = 1 + pv('projspd'); P.speed = 1 + pv('speed') + sh('speed');
  const old = P.maxhp; P.maxhp = Math.round(PLAYER.hp * (1 + sh('hp')) + pv('maxhp')); if (S.mode === 'play' && P.maxhp > old) S.hp += P.maxhp - old; S.maxhp = P.maxhp;
  P.regen = pv('regen'); P.armor = pv('armor'); P.dur = 1 + pv('dur'); P.magnet = PLAYER.magnet * (1 + pv('magnet') + sh('magnet')); P.xp = 1 + pv('xp') + sh('xp'); P.crit = .05 + pv('crit');
}
const needFor = lv => lv <= 1 ? XP.first : Math.round(XP.base + XP.lin * (lv - 1) + XP.quad * (lv - 1) ** 2);
function wstats(w) {
  const def = WEAPONS[w.id], o = {};
  if (w.evo) Object.assign(o, def.evo); else for (const k in def.lv) o[k] = def.lv[k][w.lv - 1];
  if ('dmg' in o) o.dmg *= P.dmg; if ('cd' in o) o.cd /= P.rate;
  if (w.gear) { const f = w.gear; if ('dmg' in o) o.dmg *= f.dmg; if ('cd' in o) o.cd *= f.cdMul; if ('pierce' in o) o.pierce += f.pierce; else if (def.kind === 'beam') o.pierceAll = 1; if ('n' in o) o.n += f.n; for (const k of ['radius', 'width', 'size']) if (k in o) o[k] *= f.area; }
  for (const k of ['radius', 'width', 'size']) if (k in o) o[k] *= P.area;
  if ('speed' in o && def.kind !== 'orbit') o.speed *= P.projspd; if ('life' in o) o.life *= P.projspd; if ('range' in o && def.kind === 'boomerang') o.range *= P.projspd; if ('len' in o) o.len *= P.projspd;
  if ('dur' in o) o.dur *= P.dur; if ('kb' in o) o.kb *= P.dur;
  return o;
}
const COLC = {}, colOf = h => COLC[h] || (COLC[h] = hexRGB(h));

/* ---- spatial grid ---- */
const CELL = 3, GO = 56, GN = Math.ceil(GO * 2 / CELL); const gHead = new Int32Array(GN * GN), gNext = new Int32Array(MAXE), QR = new Int32Array(MAXE);
const cellOf = v => Math.max(0, Math.min(GN - 1, ((v + GO) / CELL) | 0));
function gridBuild() { gHead.fill(-1); for (let i = 0; i < E.n; i++) { const c = cellOf(E.z[i]) * GN + cellOf(E.x[i]); gNext[i] = gHead[c]; gHead[c] = i; } }
function query(x, z, r) { let n = 0; const x0 = cellOf(x - r - 1.5), x1 = cellOf(x + r + 1.5), z0 = cellOf(z - r - 1.5), z1 = cellOf(z + r + 1.5);
  for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) for (let j = gHead[cz * GN + cx]; j >= 0; j = gNext[j]) { const dx = E.x[j] - x, dz = E.z[j] - z, rr = r + ET[E.type[j]].r; if (dx * dx + dz * dz <= rr * rr) QR[n++] = j; } return n; }
function nearest(x, z, maxR, exUid) { let bi = -1, bd = maxR * maxR; for (let i = 0; i < E.n; i++) { if (E.uid[i] === exUid || E.hp[i] <= 0) continue; const dx = E.x[i] - x, dz = E.z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } return bi; }

/* ---- fx helpers ---- */
function emit(x, y, z, n, c, spd, up, size, life) {
  if (n > 2 || MOB) n = Math.ceil(n * QS.pf); const cap = QS.pcap;
  for (let k = 0; k < n; k++) { const i = PT.i; PT.i = (PT.i + 1) % cap; if (i >= PT.n) PT.n = i + 1; const a = R2() * TAU, s = spd * (.3 + R2() * .7);
    PT.x[i] = x; PT.y[i] = y; PT.z[i] = z; PT.vx[i] = Math.cos(a) * s; PT.vz[i] = Math.sin(a) * s; PT.vy[i] = up * (.4 + R2()); PT.life[i] = PT.max[i] = life * (.6 + R2() * .6); PT.sz[i] = size * (.6 + R2() * .8); PT.c[i * 3] = c[0]; PT.c[i * 3 + 1] = c[1]; PT.c[i * 3 + 2] = c[2]; }
}
const sph = (x, y, z, r, c, t) => FXS.push({ x, y, z, r, c, t, max: t }), ring = (x, z, r, c, t, y = .08) => FXR.push({ x, z, r, c, t, max: t, y }), disc = (x, z, r, c, t) => FXD.push({ x, z, r, c, t, max: t });
const beam = (x1, z1, x2, z2, w, c, t, y = 1.15) => BEAMS.push({ x1, z1, x2, z2, w, c, t, max: t, y });
function addNum(x, y, z, v, crit, col) { if (QS.nums <= 0) return; if (NUMS.length > QS.nums) NUMS.shift(); NUMS.push({ x, y, z, v: Math.round(v), t: 0, crit, col: col || '#fff', ox: rnd(-.4, .4) }); }
function shake(a) { if (OPT.calm) return; S.shake = Math.min(1.2, Math.max(S.shake, a)); }
function banner(txt, sec = 2) { const b = $('banner'); b.innerHTML = txt; b.classList.add('on'); S.bannerT = sec; }

/* ---- enemies ---- */
function spawnEnemy(t, x, z, an) {
  if (E.n >= (ET[t].boss ? MAXE : ECAP)) return -1; const i = E.n++, d = ET[t], hm = d.boss ? Math.sqrt(hpMul()) : hpMul() * (S.pw || 1);
  E.pw[i] = d.boss ? 1 : (S.pw || 1); E.uid[i] = uidc++; E.x[i] = x; E.z[i] = z; E.vx[i] = E.vz[i] = 0; E.hp[i] = E.mhp[i] = d.hp * hm; E.type[i] = t; E.flash[i] = 0; E.t1[i] = d.boss ? (d.boss === 2 ? 7 : 6) : rnd(1, 3); E.st[i] = 0; E.ocd[i] = 0; E.yaw[i] = 0; E.ph[i] = d.boss ? 0 : R2() * TAU;
  E.hd[i] = Math.atan2(S.px - x, S.pz - z); E.wob[i] = d.boss ? 1.5 : 0; E.tm[i] = 2; E.an[i] = an === undefined ? R2() * TAU : an;
  if (!Meta.d.seen[d.id]) { Meta.d.seen[d.id] = 1; Meta.save(); if (!d.boss && S.mode === 'play') banner('NEW: ' + d.name + '<br><small style="font-size:.42em;color:#fff">' + d.role + '</small>', 2.6); }
  return i;
}
function spawnGroup(t, x, z) {
  const d = ET[t]; if (!d.group) { spawnEnemy(t, x, z); return 1; }
  const a = Math.atan2(S.px - x, S.pz - z), px = Math.cos(a), pz = -Math.sin(a); let n = 0;
  for (let k = 0; k < d.group; k++) { let xx, zz; if (d.id === 'soldier') { xx = x + px * (k - (d.group - 1) / 2) * 2.1; zz = z + pz * (k - (d.group - 1) / 2) * 2.1; } else { xx = x + rnd(-1.8, 1.8); zz = z + rnd(-1.8, 1.8); } if (spawnEnemy(t, xx, zz, 0) >= 0) n++; }
  return n;
}
function dropBomb(x, z, t, r, dmg) { if (BOMBS.length > 60) return; const d = Math.hypot(x, z); if (d > AR - 1) { x *= (AR - 1) / d; z *= (AR - 1) / d; } BOMBS.push({ x, z, t, max: t, r, dmg }); }
function removeAt(i) { const l = --E.n; if (i !== l) for (const k of EF) E[k][i] = E[k][l]; }
function dropGem(x, z, v) { if (G_.n >= GCAP) { addXp(v); return; } const i = G_.n++; G_.x[i] = x + rnd(-.5, .5); G_.z[i] = z + rnd(-.5, .5); G_.v[i] = v; G_.mag[i] = 0; G_.sp[i] = 0; G_.ph[i] = R2() * TAU; }
const DC = { rat: ['#9fb0d9', '#ffd23f', '#ff9fba'], duck: ['#ffd23f', '#ffe27a', '#ff8a1f', '#ffffff'], roly: ['#ff4d5a', '#ffe7cc', '#3a6df0'], balloon: ['#ff5fa8', '#ffffff', '#3ff2e8', '#ffd23f', '#8dff4a'], plane: ['#4fb8ff', '#ffd23f', '#ff4d5a', '#666666'], soldier: ['#3f6bff', '#ffc233', '#ff3b3b', '#ffd9a8'], top: ['#ff7a2f', '#ffd23f', '#3a6df0'], jack: ['#8b5cf6', '#ffd23f', '#d6dbe8', '#fff3e0'], mite: ['#c6ff8a', '#4fa84a'], bear: ['#b5651d', '#f3d9b1', '#ffd23f', '#ffffff'], king: ['#ffc233', '#d8344c', '#6b3fc4', '#fff0a8'], popper: ['#34344a', '#ff4d5a', '#ff9f1a'], snail: ['#9be15d', '#ff9f43', '#d9ffb0'], frog: ['#5fd35a', '#d9ff9f', '#ffffff'], turtle: ['#2e9d5a', '#9be15d', '#ffd23f'], pinwheel: ['#ff4d5a', '#ffd23f', '#3ff2e8', '#8dff4a'], mole: ['#8a6a4f', '#f5c6b0', '#6b4f3a'], marble: ['#4fa8ff', '#ffd23f', '#ff5fa8', '#ffffff'], magnet: ['#e63946', '#d6dbe8'], mimic: ['#9a6a3a', '#c98a2b', '#ffffff', '#ff6b8a'], ghost: ['#ffffff', '#cfe4ff'], crane: ['#fff5e6', '#ff4d5a', '#ffb02e'], spider: ['#7a3fd1', '#5b2aa6', '#ff5fa8'], horse: ['#f5deb3', '#b5835a', '#6b3fc4', '#7a3b0c'], piggy: ['#ff9fc0', '#ff7fa8', '#ffd23f', '#ffffff'], tank: ['#5fb04a', '#2b2b3a', '#9aa0b5', '#ffd23f'] };
const DCR = ET.map(t => DC[t.id].map(hexRGB)), SND_H = ET.map(d => 'h_' + d.id), SND_D = ET.map(d => 'd_' + d.id);
function killEnemy(i, quiet) {
  const t = E.type[i], d = ET[t], x = E.x[i], z = E.z[i], id = d.id, cols = DCR[t], y = d.h * .5 + (d.fly || 0);
  const pw = E.pw[i]; if (!quiet) { S.kills++; S.gold += GEAR.goldPerKill * (d.boss ? 10 : pw); }
  const burst = (n, spd, up, size, life) => { for (let c = 0; c < cols.length; c++) emit(x, y, z, Math.ceil(n / cols.length), cols[c], spd, up, size, life); };
  if (id === 'rat') { burst(8, 6, 6, .17, .8); emit(x, y + .4, z, 2, [1, .82, .25], 5, 10, .3, 1); }
  else if (id === 'duck') { burst(12, 5, 7, .13, 1.1); emit(x, y + .5, z, 6, [1, 1, 1], 3, 9, .1, 1.3); }
  else if (id === 'roly') { burst(9, 6, 6, .22, .8); }
  else if (id === 'balloon') { burst(26, 9, 5, .12, 1); ring(x, z, 2.4, cols[0], .3); }
  else if (id === 'plane') { burst(10, 6, 3, .18, .9); emit(x, y, z, 8, [.3, .3, .3], 3, 4, .3, 1.1); emit(x, y, z, 6, [1, .5, .15], 5, 5, .2, .6); }
  else if (id === 'soldier') { burst(10, 6, 7, .3, .9); }
  else if (id === 'top') { burst(10, 9, 5, .13, .7); emit(x, y, z, 6, [1, 1, .6], 10, 3, .08, .4); }
  else if (id === 'jack') { burst(14, 7, 8, .25, 1); }
  else if (id === 'mite') { burst(4, 4, 4, .1, .5); }
  else if (d.boss) { burst(d.boss === 2 ? 60 : 40, 9, 9, .3, 1.3); emit(x, y + 1, z, 4, [1, .82, .25], 7, 12, .6, 1.5); shake(.8); sph(x, y, z, d.r * 2, cols[0], .5); ring(x, z, d.r * 3, cols[0], .6); }
  if (!quiet) Snd.play(SND_D[t]);
  if (d.boss) { Snd.play('boom'); for (let k = 0; k < (d.boss === 2 ? 30 : 14); k++) dropGem(x + rnd(-4, 4), z + rnd(-4, 4), d.boss === 2 ? 10 : 6); CHESTS.push({ x, z, t: 0 }); S.gold += GEAR.goldBoss; banner(d.name + ' down!', 2); }
  else if (d.splits && !quiet) { for (let k = 0; k < d.splits; k++) { const a = k / d.splits * TAU + R2(); const j = spawnEnemy(TI.mite, x + Math.cos(a) * .8, z + Math.sin(a) * .8); if (j >= 0) { E.vx[j] = Math.cos(a) * 7; E.vz[j] = Math.sin(a) * 7; } } dropGem(x, z, d.xp * pw); }
  else if (!quiet) dropGem(x, z, d.xp * pw); else addXp(d.xp * pw);
}
function immune(i, id) { const st = E.st[i]; return (id === 'turtle' && st === 1) || (id === 'mole' && st === 1) || (id === 'spider' && (st === 1 || st === 2)) || (id === 'ghost' && st === 1); }
function hurt(i, d, dx, dz, kb, quiet, proj) {
  const t = E.type[i], def = ET[t]; let crit = false;
  if (immune(i, def.id)) { Snd.play('h_soldier'); return; }
  if (def.id === 'soldier' && proj) d *= .5;
  if (R2() < P.crit) { d *= 2; crit = true; }
  E.hp[i] -= d; E.flash[i] = 1; const k = kb * def.kbres * 3 * P.dur * (def.id === 'top' ? 2 : 1); E.vx[i] += dx * k; E.vz[i] += dz * k;
  if (def.id === 'roly') E.wob[i] = 1;
  if (!quiet || (crit && R2() < .5)) addNum(E.x[i], def.h + (def.fly || 0) + .3, E.z[i], d, crit, crit ? '#ffd23f' : '#fff');
  S.hitMark = .09; Snd.play(SND_H[t]);
}
function addXp(v) { S.xp += v * P.xp; while (S.xp >= S.xpNeed) { S.xp -= S.xpNeed; S.lv++; S.xpNeed = needFor(S.lv); S.pend++; } }
function hurtPlayer(d, src) {
  if (G.god || S.inv > 0 || S.dashT > 0 || S.mode !== 'play') return; d = Math.max(1, d - P.armor); const L = G.dmgLog || (G.dmgLog = {}); L[src || '?'] = (L[src || '?'] || 0) + d; S.hp -= d; S.inv = PLAYER.invuln; shake(.45); Snd.play('hurt'); S.flashHP = 1;
  if (S.hp <= 0) onDeath();
}
function enemyShot(x, z, ang, spd, dmg) { if (EB.length >= (MOB ? 100 : MAXEB)) return; EB.push({ x, z, vx: Math.cos(ang) * spd, vz: Math.sin(ang) * spd, life: 6, dmg }); }
function ringShot(x, z, n, spd, dmg, off = 0) { for (let k = 0; k < n; k++) enemyShot(x, z, off + k / n * TAU, spd, dmg); }

/* ---- bullets ---- */
function addBullet(x, z, ang, speed, dmg, life, pierce, kb, rad, col) {
  if (B.n >= BCAP) return; const i = B.n++; B.x[i] = x; B.z[i] = z; B.vx[i] = -Math.sin(ang) * speed; B.vz[i] = -Math.cos(ang) * speed; B.dmg[i] = dmg; B.life[i] = life; B.pierce[i] = pierce; B.kb[i] = kb; B.rad[i] = rad; B.h0[i] = B.h1[i] = B.h2[i] = B.h3[i] = 0; B.col[i * 3] = col[0]; B.col[i * 3 + 1] = col[1]; B.col[i * 3 + 2] = col[2];
}
const BK = ['x', 'z', 'vx', 'vz', 'dmg', 'life', 'pierce', 'kb', 'rad', 'h0', 'h1', 'h2', 'h3'], rm = (a, i) => { const l = a.length - 1; if (i !== l) a[i] = a[l]; a.pop(); };
function bulletRemove(i) { const l = --B.n; if (i === l) return; for (const k of BK) B[k][i] = B[k][l]; for (let k = 0; k < 3; k++) B.col[i * 3 + k] = B.col[l * 3 + k]; }
function explode(x, z, r, dmg, kb, col) {
  sph(x, 1, z, r, col, .35); ring(x, z, r, col, .45); emit(x, 1, z, 22, col, 10, 8, .22, .7); shake(Math.min(.8, .25 + r * .05)); Snd.play('boom');
  for (let i = 0; i < E.n; i++) { const dx = E.x[i] - x, dz = E.z[i] - z, rr = r + ET[E.type[i]].r; const d2 = dx * dx + dz * dz; if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1; hurt(i, dmg, dx / d, dz / d, kb, false); } }
}
function castBeam(ox, oz, ang, len, width, dmg, col, kb) {
  const dx = -Math.sin(ang), dz = -Math.cos(ang); beam(ox + dx, oz + dz, ox + dx * len, oz + dz * len, width, col, .16);
  for (let i = 0; i < E.n; i++) { const rx = E.x[i] - ox, rz = E.z[i] - oz, al = rx * dx + rz * dz; if (al < -1 || al > len) continue; const pp = Math.abs(rx * dz - rz * dx); if (pp < width * .5 + ET[E.type[i]].r) hurt(i, dmg, dx, dz, kb || 2, false); }
}
const wnow = () => S.time;
/* sticky target: prefers enemies in front of the crosshair (angle first, distance second); never moves the camera */
const TGT = { uid: -1, cd: 0 };
function angTo(i) { const a = Math.atan2(-(E.x[i] - S.px), -(E.z[i] - S.pz)); return Math.atan2(Math.sin(a - S.yaw), Math.cos(a - S.yaw)); }
function pickTarget(dt) {
  TGT.cd -= dt; let cur = -1;
  if (TGT.uid >= 0) for (let i = 0; i < E.n; i++) if (E.uid[i] === TGT.uid) { cur = i; break; }
  if (cur >= 0) { const d2 = (E.x[cur] - S.px) ** 2 + (E.z[cur] - S.pz) ** 2; if (E.hp[cur] <= 0 || d2 > 3600 || Math.abs(angTo(cur)) > 1.15) cur = -1; }
  if (cur < 0 || TGT.cd <= 0) {
    let bi = -1, bs = 1e9;
    for (let i = 0; i < E.n; i++) { if (E.hp[i] <= 0) continue; const dx = E.x[i] - S.px, dz = E.z[i] - S.pz, d2 = dx * dx + dz * dz; if (d2 > 3600) continue; const an = Math.abs(angTo(i)); if (an > .95) continue; const sc = an * 40 + Math.sqrt(d2) - (i === cur ? 6 : 0); if (sc < bs) { bs = sc; bi = i; } }
    if (bi >= 0) { if (bi !== cur) TGT.cd = .45; cur = bi; } else if (cur < 0) cur = S.nearI;
  }
  S.tgtI = cur; TGT.uid = cur >= 0 ? E.uid[cur] : -1; S.tgtD2 = cur >= 0 ? (E.x[cur] - S.px) ** 2 + (E.z[cur] - S.pz) ** 2 : 1e9;
}
function aimFor(def, auto) {
  if (def.cat === 'main') { if ((S.auto || TOUCH) && S.tgtI >= 0 && S.tgtD2 < 2500) { const d = angTo(S.tgtI); const sn = TOUCH ? .2 : .13, ne = TOUCH ? .5 : .35; if (Math.abs(d) < sn) return S.yaw + d; if (Math.abs(d) < ne) return S.yaw + Math.sign(d) * (TOUCH ? .17 : .12); } return S.yaw; }
  { const i = S.tgtI; if (i >= 0 && S.tgtD2 < 3000) return Math.atan2(-(E.x[i] - S.px), -(E.z[i] - S.pz)); return null; }
}
function fireWeapon(w, dt) {
  const def = WEAPONS[w.id], k = def.kind;
  if (k === 'drone' || k === 'orbit' || k === 'aura' || k === 'patch') return passiveWeapon(w, def, wstats(w), dt, colOf(def.col));
  w.cd -= dt; if (w.cd > 0) return; const o = wstats(w), col = colOf(def.col);
  if (def.cat === 'main' && !(S.auto || S.mouse || S.fireBtn)) { w.cd = 0; return; }
  const a0 = aimFor(def, true); if (a0 === null) { w.cd = 0; return; }
  if (def.cat === 'auto' && w.id === 'lightning' && S.tgtD2 > o.range * o.range) { w.cd = 0; return; }
  w.cd += o.cd; if (w.cd < 0) w.cd = o.cd;
  const fx = -Math.sin(a0), fz = -Math.cos(a0), mx = S.px + fx * .9 + fz * .25, mz = S.pz + fz * .9 - fx * .25; const n = Math.round(o.n || 1);
  if (k === 'proj') {
    for (let j = 0; j < n; j++) { let off; if (n === 1) off = (R2() * 2 - 1) * o.spread * (w.id === 'pistol' ? .2 : 1); else if (w.id === 'shotgun') off = (R2() * 2 - 1) * o.spread; else off = (j - (n - 1) / 2) * o.spread * 1.3;
      addBullet(mx, mz, a0 + off, o.speed * (w.id === 'shotgun' ? (.85 + R2() * .3) : 1), o.dmg, o.life, o.pierce, o.kb, .28, col); }
    Snd.play(w.id); recoil = .035; flashT = .04; shake(w.id === 'shotgun' ? .05 : .012); emit(mx, 1.2, mz, 1, [1, .95, .6], 3, 1, .08, .15);
  } else if (k === 'rocket') {
    for (let j = 0; j < n; j++) { const a = a0 + (j - (n - 1) / 2) * .22; ROCK.push({ x: mx, z: mz, vx: -Math.sin(a) * o.speed, vz: -Math.cos(a) * o.speed, life: 1.6, dmg: o.dmg, r: o.radius, kb: o.kb }); } Snd.play('rocket');
  } else if (k === 'beam') {
    for (let j = 0; j < n; j++) castBeam(S.px + fx * .5, S.pz + fz * .5, a0 + (j - (n - 1) / 2) * o.spread, o.len, o.width, o.dmg, col, 3); Snd.play('laser'); shake(.03); recoil = .04; flashT = .05;
  } else if (k === 'chain') {
    let cur = S.tgtI, px = S.px, pz = S.pz; const hit = new Set(); let guard = 0;
    for (let j = 0; j < o.jumps && cur >= 0 && guard++ < 30; j++) { const x = E.x[cur], z = E.z[cur]; bolt(px, pz, x, z, col); hurt(cur, o.dmg, 0, 0, 0, false); hit.add(E.uid[cur]); px = x; pz = z; cur = -1; let bd = o.hop * o.hop; for (let i = 0; i < E.n; i++) { if (hit.has(E.uid[i]) || E.hp[i] <= 0) continue; const dx = E.x[i] - px, dz = E.z[i] - pz, d = dx * dx + dz * dz; if (d < bd) { bd = d; cur = i; } } }
    Snd.play('zap');
  } else if (k === 'bounce') {
    for (let j = 0; j < n; j++) { const a = a0 + (j - (n - 1) / 2) * .3; BALLS.push({ x: mx, z: mz, vx: -Math.sin(a) * o.speed, vz: -Math.cos(a) * o.speed, left: o.bounces, dmg: o.dmg, kb: o.kb, last: 0, life: 7, sp: o.speed, col }); } Snd.play('bounce');
  } else if (k === 'boomerang') {
    for (let j = 0; j < n; j++) { const a = a0 + (j - (n - 1) / 2) * .35; DISCS.push({ x: S.px, z: S.pz, vx: -Math.sin(a) * o.speed, vz: -Math.cos(a) * o.speed, dist: 0, range: o.range, back: false, dmg: o.dmg, size: o.size, sp: o.speed, hits: new Map(), col, life: 8 }); } Snd.play('boomerang');
  }
}
function bolt(x1, z1, x2, z2, col) { let px = x1, pz = z1; const segs = 4; for (let s = 1; s <= segs; s++) { const t = s / segs, jx = s < segs ? rnd(-.8, .8) : 0, jz = s < segs ? rnd(-.8, .8) : 0, nx = x1 + (x2 - x1) * t + jx, nz = z1 + (z2 - z1) * t + jz; beam(px, pz, nx, nz, .22, col, .18, 1.3); px = nx; pz = nz; } emit(x2, 1, z2, 3, col, 4, 3, .1, .3); }
const DR = []; // drone world positions (for render)
function passiveWeapon(w, def, o, dt, col) {
  const k = def.kind;
  if (k === 'aura') {
    const r = o.radius; w.cd -= dt; if (w.cd <= 0) { w.cd += o.cd; const n = query(S.px, S.pz, r); for (let q = 0; q < n; q++) { const i = QR[q], dx = E.x[i] - S.px, dz = E.z[i] - S.pz, d = Math.hypot(dx, dz) || 1; hurt(i, o.dmg, dx / d, dz / d, o.kb, R2() > .3); } if (n) Snd.play('aura'); }
    w.vis = { r, col };
  } else if (k === 'orbit') {
    w.a = (w.a || 0) + o.speed * dt; const n = Math.round(o.n); w.pos = []; w.size = o.size;
    for (let j = 0; j < n; j++) { const a = w.a + j / n * TAU, x = S.px + Math.cos(a) * o.radius, z = S.pz + Math.sin(a) * o.radius; w.pos.push(x, z);
      const m = query(x, z, o.size * 1.1); for (let q = 0; q < m; q++) { const i = QR[q]; if (E.ocd[i] > 0) continue; E.ocd[i] = .3; const dx = E.x[i] - S.px, dz = E.z[i] - S.pz, d = Math.hypot(dx, dz) || 1; hurt(i, o.dmg, dx / d, dz / d, o.kb, false); Snd.play('orbit'); } }
    w.col = col;
  } else if (k === 'drone') {
    const n = Math.round(o.n); w.a = (w.a || 0) + dt * 1.6; w.dcd = w.dcd || []; w.pos = [];
    for (let j = 0; j < n; j++) { const a = w.a + j / n * TAU, x = S.px + Math.cos(a) * o.radius, z = S.pz + Math.sin(a) * o.radius; w.pos.push(x, z); w.dcd[j] = (w.dcd[j] || R2() * o.cd) - dt;
      if (w.dcd[j] <= 0) { const t = nearest(x, z, 22, 0); if (t >= 0) { w.dcd[j] = o.cd; addBullet(x, z, Math.atan2(-(E.x[t] - x), -(E.z[t] - z)), 42, o.dmg, .7, 0, 2, .22, col); Snd.play('drone'); } else w.dcd[j] = .2; } }
    w.col = col;
  } else if (k === 'patch') {
    w.cd -= dt; const moving = Math.hypot(S.pvx, S.pvz) > 1; if (w.cd <= 0 && moving) { w.cd = o.drop; if (PATCH.length < 110) PATCH.push({ x: S.px, z: S.pz, life: o.dur, max: o.dur, r: o.radius, dmg: o.dmg, tick: R2() * o.tick, tk: o.tick, col }); } else if (w.cd < 0) w.cd = 0;
  }
}

/* ================= simulation ================= */
function updateEnemies(dt) {
  const edt = dt * S.tf, tm = 1 + S.t / 600 * .35, f = S.fence, px = S.px, pz = S.pz, dm = dmgMul(), kk = Math.min(1, dt * 20) * .5;
  for (let i = 0; i < E.n; i++) {
    const t = E.type[i], d = ET[t], id = d.id, ex = E.x[i], ez = E.z[i], dx = px - ex, dz = pz - ez, dist = Math.hypot(dx, dz) || .001, nx = dx / dist, nz = dz / dist;
    E.flash[i] = Math.max(0, E.flash[i] - dt * 7); if (E.ocd[i] > 0) E.ocd[i] -= dt; E.an[i] += edt;
    let spd = d.spd * tm, mx = nx, mz = nz, face = Math.atan2(nx, nz), contact = true; const st = E.st[i];
    switch (id) {
      case 'rat': { let df = Math.atan2(nx, nz) - E.hd[i]; df = Math.atan2(Math.sin(df), Math.cos(df)); E.hd[i] += Math.max(-1.5 * edt, Math.min(1.5 * edt, df)); mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); face = E.hd[i]; E.t1[i] -= edt; if (st === 0) { if (E.t1[i] <= 0) { E.st[i] = 1; E.t1[i] = .4; } } else { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(1.6, 2.6); } } break; }
      case 'duck': { const hop = Math.abs(Math.sin(E.an[i] * 5)), sw = Math.sin(E.an[i] * 2.5) * .45; spd *= .2 + hop * 1.7; mx = nx - nz * sw; mz = nz + nx * sw; break; }
      case 'roly': E.wob[i] = Math.max(0, E.wob[i] - edt * 1.1); break;
      case 'balloon': { const sw = Math.sin(E.an[i] * 1.3) * .9; mx = nx - nz * sw; mz = nz + nx * sw; break; }
      case 'plane': { E.hd[i] += edt * .55 * ((E.uid[i] & 1) ? 1 : -1); const tx = px + Math.cos(E.hd[i]) * 13, tz = pz + Math.sin(E.hd[i]) * 13, ax = tx - ex, az = tz - ez, al = Math.hypot(ax, az) || 1; mx = ax / al; mz = az / al; spd = Math.min(spd, al * 2.5 + 2); face = Math.atan2(mx, mz); contact = false; E.t1[i] -= edt; if (E.t1[i] <= 0 && dist < 22) { E.t1[i] = 2.6; dropBomb(px + S.pvx * .7, pz + S.pvz * .7, 1.1, 2.6, d.dmg * dm); } break; }
      case 'top': { E.t1[i] -= edt; if (st === 0) { const zz = Math.sin(E.an[i] * 3) * .5; mx = nx - nz * zz; mz = nz + nx * zz; if (E.t1[i] <= 0 && dist < 14) { E.st[i] = 1; E.t1[i] = .6; } } else if (st === 1) { spd = 0; E.hd[i] = Math.atan2(nx, nz); if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = .6; } } else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = 17; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(2, 3); } } break; }
      case 'jack': { E.t1[i] -= edt; if (st === 0) { if (E.t1[i] <= 0 && dist < 16) { E.st[i] = 1; E.t1[i] = .45; } } else if (st === 1) { spd = 0; E.hd[i] = Math.atan2(nx, nz); if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = .7; E.wob[i] = Math.min(10, Math.max(3, dist - 1.2)) / .7; } } else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = E.wob[i]; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(2.4, 3.2); ring(ex, ez, 3.4, [.9, .6, 1], .4); emit(ex, .3, ez, 12, [.9, .8, 1], 6, 3, .2, .6); Snd.play('boom'); shake(.3); if (dist < 3.4 + .4) hurtPlayer(d.dmg * dm, 'slam'); } } break; }
      case 'mite': { const zz = Math.sin(E.an[i] * 9) * .9; mx = nx - nz * zz; mz = nz + nx * zz; break; }
      case 'popper': contact = false; if (st === 0) { if (dist < 4.2) { E.st[i] = 1; E.t1[i] = .75; } } else { spd = 0; E.t1[i] -= edt; if (E.t1[i] <= 0) { sph(ex, .8, ez, 3.2, [1, .4, .2], .35); ring(ex, ez, 3.2, [1, .6, .2], .4); emit(ex, .6, ez, 20, [1, .6, .2], 9, 8, .2, .7); Snd.play('boom'); shake(.3); if (dist < 3.2 + .45) hurtPlayer(d.dmg * dm, 'popper'); E.hp[i] = -1; } } break;
      case 'snail': E.tm[i] -= edt; if (E.tm[i] <= 0) { E.tm[i] = 1.1; if (GLUE.length < 90) GLUE.push({ x: ex, z: ez, life: 6, max: 6, r: 1.7 }); } break;
      case 'frog': { const hop = Math.abs(Math.sin(E.an[i] * 4)); E.t1[i] -= edt; if (dist > 13) spd *= .3 + hop * 1.5; else if (dist < 8) { mx = -nx; mz = -nz; spd *= .3 + hop * 1.4; } else spd = 0; if (E.t1[i] <= 0 && dist < 24) { E.t1[i] = 2.2; enemyShot(ex, ez, Math.atan2(dz, dx), 12, d.dmg * dm); Snd.play('turret'); } break; }
      case 'turtle': E.tm[i] -= edt; if (st === 1) { spd = 0; E.t1[i] -= edt; if (E.t1[i] <= 0) { E.st[i] = 0; E.tm[i] = 2.2; } } else if (E.flash[i] > .7 && E.tm[i] <= 0) { E.st[i] = 1; E.t1[i] = 1.4; } break;
      case 'pinwheel': { if (dist < 11) { mx = -nx; mz = -nz; spd *= .7; } else if (dist < 16) spd = 0; E.t1[i] -= edt; if (st === 0) { if (E.t1[i] <= 0 && dist < 24) { E.st[i] = 1; E.t1[i] = 2; E.wob[i] = 0; } } else { E.wob[i] -= edt; if (E.wob[i] <= 0) { E.wob[i] = .22; E.ph[i] += .55; enemyShot(ex, ez, E.ph[i], 6.5, d.dmg * dm * .6); enemyShot(ex, ez, E.ph[i] + Math.PI, 6.5, d.dmg * dm * .6); } if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = 2.2; } } break; }
      case 'mole': { E.t1[i] -= edt; if (st === 0) { if (E.t1[i] <= 0 && dist < 12) { E.st[i] = 1; E.t1[i] = 1.5; } } else if (st === 1) { spd = 8; contact = false; if (R2() < .6) emit(ex, .1, ez, 1, [.55, .4, .28], 2, 2, .15, .4); if (E.t1[i] <= 0 || dist < 1.2) { E.st[i] = 2; E.t1[i] = .35; ring(ex, ez, 2, [.7, .5, .3], .3); emit(ex, .3, ez, 12, [.55, .4, .28], 7, 7, .2, .6); if (dist < 2.2) hurtPlayer(d.dmg * dm, 'mole'); } } else { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = 3; } } break; }
      case 'marble': { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = 9; face = E.hd[i]; const ed = f ? Math.hypot(ex - f.x, ez - f.z) - f.r : Math.hypot(ex, ez) - AR; if (ed > -1.5) E.hd[i] = Math.atan2(px - ex + rnd(-8, 8), pz - ez + rnd(-8, 8)); break; }
      case 'magnet': if (dist < 9) { const pl = Math.min(1, (9 - dist) / 9 + .3) * 3.4 * dt; S.px += nx * pl; S.pz += nz * pl; } break;
      case 'mimic': { E.tm[i] -= edt; if (E.tm[i] <= 0) { E.tm[i] = 4; if (E.ph[i] < 6 && E.n < MAXE - 40) { E.ph[i]++; for (let q = 0; q < 2; q++) spawnEnemy(TI.rat, ex + rnd(-1.5, 1.5), ez + rnd(-1.5, 1.5)); emit(ex, 1, ez, 10, [1, .85, .3], 5, 5, .15, .6); Snd.play('chest'); } } break; }
      case 'ghost': { E.t1[i] -= edt; if (st === 0) { if (E.t1[i] <= 0) { E.st[i] = 1; E.t1[i] = .35; } } else if (st === 1) { spd = 0; contact = false; if (E.t1[i] <= 0) { const a = R2() * TAU; let nx2 = px + Math.cos(a) * 6.5, nz2 = pz + Math.sin(a) * 6.5; const ad = Math.hypot(nx2, nz2); if (ad > AR) { nx2 *= AR / ad; nz2 *= AR / ad; } E.x[i] = nx2; E.z[i] = nz2; emit(nx2, 1, nz2, 8, [.9, .95, 1], 4, 3, .15, .5); E.st[i] = 2; E.t1[i] = .3; } } else { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(2.6, 3.6); } } break; }
      case 'crane': { contact = false; E.t1[i] -= edt; if (st === 0) { E.hd[i] += edt * .5 * ((E.uid[i] & 1) ? 1 : -1); const tx = px + Math.cos(E.hd[i]) * 12, tz = pz + Math.sin(E.hd[i]) * 12, ax = tx - ex, az = tz - ez, al = Math.hypot(ax, az) || 1; mx = ax / al; mz = az / al; spd = Math.min(spd, al * 2.5 + 2); face = Math.atan2(mx, mz); if (E.t1[i] <= 0 && dist < 20) { E.st[i] = 1; E.t1[i] = .7; E.wob[i] = px + S.pvx * .3; E.tm[i] = pz + S.pvz * .3; dropBomb(E.wob[i], E.tm[i], 1.25, 1.9, d.dmg * dm); } } else if (st === 1) { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = .55; E.hd[i] = Math.hypot(E.wob[i] - ex, E.tm[i] - ez) / .55; } } else { const ax = E.wob[i] - ex, az = E.tm[i] - ez, al = Math.hypot(ax, az) || 1; mx = ax / al; mz = az / al; spd = Math.min(E.hd[i], al / Math.max(.02, edt)); face = Math.atan2(mx, mz); if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(3, 4); E.hd[i] = R2() * TAU; } } break; }
      case 'spider': { E.t1[i] -= edt; if (st === 0) { const hop = Math.abs(Math.sin(E.an[i] * 4)); spd *= .3 + hop * 1.3; if (E.t1[i] <= 0 && dist < 16) { E.st[i] = 1; E.t1[i] = .5; } } else if (st === 1) { spd = 0; contact = false; if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = 1.0; const tx = px + S.pvx * .5, tz = pz + S.pvz * .5; dropBomb(tx, tz, 1.0, 2.2, d.dmg * dm); E.x[i] = tx; E.z[i] = tz; } } else if (st === 2) { spd = 0; contact = false; if (E.t1[i] <= 0) { E.st[i] = 3; E.t1[i] = .3; shake(.15); emit(E.x[i], .2, E.z[i], 10, [.5, .3, .8], 6, 4, .18, .5); } } else { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = rnd(3, 4.5); } } break; }
      case 'horse': { E.t1[i] -= edt; if (st === 0) { E.wob[i] -= edt; if (E.wob[i] <= 0) { E.wob[i] = 2.4; const a = Math.atan2(dz, dx); for (let q = -1; q <= 1; q++) enemyShot(ex, ez, a + q * .22, 11, d.dmg * dm * .5); Snd.play('turret'); } if (dist < 9) spd *= .3; if (E.t1[i] <= 0) { E.st[i] = 1; E.t1[i] = .9; E.hd[i] = Math.atan2(nx, nz); Snd.play('warn'); } } else if (st === 1) { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = 1.1; } } else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = 16; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = 5.5; } } break; }
      case 'piggy': { E.t1[i] -= edt; E.tm[i] -= edt; if (E.tm[i] <= 0 && st === 0) { E.tm[i] = 3; ringShot(ex, ez, 12, 7, d.dmg * dm * .35, R2() * TAU); Snd.play('warn'); } if (st === 0) { if (dist < 10) spd *= .4; if (E.t1[i] <= 0 && dist < 20) { E.st[i] = 1; E.t1[i] = .6; } } else if (st === 1) { spd = 0; E.hd[i] = Math.atan2(nx, nz); if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = .8; E.wob[i] = Math.min(12, Math.max(4, dist - 1.5)) / .8; } } else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = E.wob[i]; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = 4; ring(ex, ez, 5, [1, .6, .8], .5); emit(ex, .3, ez, 20, [1, .85, .3], 9, 6, .25, .8); Snd.play('boom'); shake(.5); if (dist < 5) hurtPlayer(d.dmg * dm, 'piggy'); for (let q = 0; q < 4; q++) { const j = spawnEnemy(TI.mite, ex, ez); if (j >= 0) { const a = R2() * TAU; E.vx[j] = Math.cos(a) * 9; E.vz[j] = Math.sin(a) * 9; } } } } break; }
      case 'tank': { const fr = E.hp[i] / E.mhp[i]; E.t1[i] -= edt; E.wob[i] -= edt; E.tm[i] -= edt; if (fr < .5 && !S.evs.tk2) { S.evs.tk2 = 1; banner('TOY TANK is ramming!', 1.8); Snd.play('warn'); }
        if (st === 0) { if (dist < 11) { mx = -nx; mz = -nz; spd *= .6; } else if (dist < 15) spd = 0; if (E.wob[i] <= 0) { E.wob[i] = 2.0; const a = Math.atan2(dz, dx); for (let q = -1; q <= 1; q++) enemyShot(ex, ez, a + q * .2, 12, d.dmg * dm * .5); Snd.play('boom'); } if (E.tm[i] <= 0) { E.tm[i] = fr < .5 ? 2.4 : 3.6; for (let q = 0; q < (fr < .5 ? 3 : 2); q++) dropBomb(px + rnd(-5, 5) + S.pvx * .6, pz + rnd(-5, 5) + S.pvz * .6, 1.0, 2.4, d.dmg * dm * .5); } if (fr < .5 && E.t1[i] <= 0) { E.st[i] = 1; E.t1[i] = .8; E.hd[i] = Math.atan2(nx, nz); } }
        else if (st === 1) { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = 1.0; } } else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = 13; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = 6; } } break; }
      case 'bear': case 'king': {
        const king = id === 'king', fr = E.hp[i] / E.mhp[i], phase = !king ? 1 : fr > .66 ? 1 : fr > .33 ? 2 : 3;
        if (king && phase > 1 && !S.evs['kp' + phase]) { S.evs['kp' + phase] = 1; banner(phase === 2 ? 'KING BRICK charges!' : 'BRICK RAIN!', 1.8); Snd.play('warn'); shake(.5); }
        if (dist < 10) spd *= .3; E.t1[i] -= edt;
        if (st === 0) { E.wob[i] -= edt; if (E.wob[i] <= 0) { E.wob[i] = king ? (phase === 1 ? 2.8 : phase === 2 ? 2.4 : 1.9) : 3.4; E.ph[i]++; if (king) { ringShot(ex, ez, 14, 7, d.dmg * dm * .3, E.ph[i]); if (phase < 3 && E.ph[i] % 3 === 0) for (let q = 0; q < 6; q++) { const j = spawnEnemy(TI.mite, ex, ez); if (j >= 0) { const a = R2() * TAU; E.vx[j] = Math.cos(a) * 9; E.vz[j] = Math.sin(a) * 9; } } } else { ringShot(ex, ez, 10, 6.5, d.dmg * dm * .35, R2() * TAU); enemyShot(ex, ez, Math.atan2(dz, dx), 11, d.dmg * dm * .6); } Snd.play('warn'); }
          if (king && phase === 3) { E.tm[i] -= edt; if (E.tm[i] <= 0) { E.tm[i] = 2.2; for (let q = 0; q < 3; q++) dropBomb(px + rnd(-5, 5) + S.pvx * .6, pz + rnd(-5, 5) + S.pvz * .6, 1.0, 2.4, d.dmg * dm * .5); } }
          if ((!king || phase >= 2) && E.t1[i] <= 0) { E.st[i] = 1; E.t1[i] = .8; E.hd[i] = Math.atan2(nx, nz); } }
        else if (st === 1) { spd = 0; if (E.t1[i] <= 0) { E.st[i] = 2; E.t1[i] = .9; } }
        else { mx = Math.sin(E.hd[i]); mz = Math.cos(E.hd[i]); spd = 14; if (E.t1[i] <= 0) { E.st[i] = 0; E.t1[i] = king ? 7 : 6.5; } }
        break; }
    }
    E.yaw[i] = face;
    let x = E.x[i] + mx * spd * edt + E.vx[i] * dt, z = E.z[i] + mz * spd * edt + E.vz[i] * dt; const dec = Math.max(0, 1 - 8 * dt); E.vx[i] *= dec; E.vz[i] *= dec;
    if (!d.boss) { const r = d.r, c0 = cellOf(x), c1 = cellOf(z); for (let cz = Math.max(0, c1 - 1); cz <= Math.min(GN - 1, c1 + 1); cz++) for (let cx = Math.max(0, c0 - 1); cx <= Math.min(GN - 1, c0 + 1); cx++) for (let j = gHead[cz * GN + cx]; j >= 0; j = gNext[j]) { if (j === i) continue; const ox = x - E.x[j], oz = z - E.z[j], rr = r + ET[E.type[j]].r, d2 = ox * ox + oz * oz; if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2), o = (rr - dd) * kk * (ET[E.type[j]].r / rr) * 2 / dd; x += ox * o; z += oz * o; } } }
    if (f) { const fx = x - f.x, fz = z - f.z, fd = Math.hypot(fx, fz); if (fd > f.r - .4) { x = f.x + fx / fd * (f.r - .4); z = f.z + fz / fd * (f.r - .4); } } else { const ad = Math.hypot(x, z); if (ad > AR + 1) { x *= (AR + 1) / ad; z *= (AR + 1) / ad; } }
    E.x[i] = x; E.z[i] = z;
    if (contact && dist < d.r + .45) hurtPlayer(d.dmg * dm, id);
  }
}
function updateBullets(dt) {
  for (let i = B.n - 1; i >= 0; i--) {
    const len = Math.hypot(B.vx[i], B.vz[i]) * dt, steps = Math.max(1, Math.ceil(len / .8)), sdt = dt / steps; let dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      B.x[i] += B.vx[i] * sdt; B.z[i] += B.vz[i] * sdt; const n = query(B.x[i], B.z[i], B.rad[i]);
      for (let q = 0; q < n; q++) { const j = QR[q]; if (E.hp[j] <= 0) continue; const u = E.uid[j]; if (u === B.h0[i] || u === B.h1[i] || u === B.h2[i] || u === B.h3[i]) continue;
        const l = Math.hypot(B.vx[i], B.vz[i]) || 1; hurt(j, B.dmg[i], B.vx[i] / l, B.vz[i] / l, B.kb[i], false, true); B.h3[i] = B.h2[i]; B.h2[i] = B.h1[i]; B.h1[i] = B.h0[i]; B.h0[i] = u; emit(B.x[i], 1.1, B.z[i], 2, [1, 1, .8], 4, 3, .1, .25);
        if (--B.pierce[i] < 0) { dead = true; break; } }
    }
    B.life[i] -= dt; if (dead || B.life[i] <= 0 || B.x[i] * B.x[i] + B.z[i] * B.z[i] > (AR + 6) ** 2) bulletRemove(i);
  }
}
function updateMisc(dt) {
  const edt = dt * S.tf;
  for (let i = ROCK.length - 1; i >= 0; i--) { const r = ROCK[i]; r.x += r.vx * dt; r.z += r.vz * dt; r.life -= dt; if (R2() < .6) emit(r.x, 1.1, r.z, 1, [1, .7, .3], 1.5, 1, .14, .35); let boom = r.life <= 0; if (!boom) { boom = query(r.x, r.z, .6) > 0; } if (boom) { explode(r.x, r.z, r.r, r.dmg, r.kb, [1, .45, .3]); rm(ROCK, i); } }
  for (let i = BALLS.length - 1; i >= 0; i--) { const b = BALLS[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt; let del = b.life <= 0;
    const n = query(b.x, b.z, .5); for (let q = 0; q < n && !del; q++) { const j = QR[q]; if (E.uid[j] === b.last || E.hp[j] <= 0) continue; const l = Math.hypot(b.vx, b.vz) || 1; hurt(j, b.dmg, b.vx / l, b.vz / l, b.kb, false); b.last = E.uid[j]; b.left--; Snd.play('bounce'); emit(b.x, 1, b.z, 5, b.col, 5, 4, .15, .4);
      if (b.left <= 0) { del = true; break; } const t = nearest(b.x, b.z, 18, b.last); const a = t >= 0 ? Math.atan2(E.z[t] - b.z, E.x[t] - b.x) : R2() * TAU; b.vx = Math.cos(a) * b.sp; b.vz = Math.sin(a) * b.sp; }
    const d = Math.hypot(b.x, b.z); if (d > AR) { const nx = b.x / d, nz = b.z / d, dp = b.vx * nx + b.vz * nz; if (dp > 0) { b.vx -= 2 * dp * nx; b.vz -= 2 * dp * nz; } } if (del) rm(BALLS, i); }
  for (let i = DISCS.length - 1; i >= 0; i--) { const d = DISCS[i]; d.life -= dt; if (!d.back) { d.x += d.vx * dt; d.z += d.vz * dt; d.dist += d.sp * dt; if (d.dist > d.range) d.back = true; } else { const dx = S.px - d.x, dz = S.pz - d.z, l = Math.hypot(dx, dz) || 1; d.x += dx / l * d.sp * 1.15 * dt; d.z += dz / l * d.sp * 1.15 * dt; if (l < 1) d.life = 0; }
    const n = query(d.x, d.z, d.size); for (let q = 0; q < n; q++) { const j = QR[q], u = E.uid[j], lt = d.hits.get(u); if (lt !== undefined && S.time - lt < .45) continue; d.hits.set(u, S.time); const l = Math.hypot(d.vx, d.vz) || 1; hurt(j, d.dmg, d.vx / l, d.vz / l, 3, false); }
    if (d.life <= 0) rm(DISCS, i); }
  for (let i = PATCH.length - 1; i >= 0; i--) { const p = PATCH[i]; p.life -= dt; p.tick -= dt; if (p.tick <= 0) { p.tick += p.tk; const n = query(p.x, p.z, p.r); for (let q = 0; q < n; q++) hurt(QR[q], p.dmg, 0, 0, 0, true); if (R2() < .5) emit(p.x + rnd(-p.r, p.r) * .6, .2, p.z + rnd(-p.r, p.r) * .6, 1, p.col, 1, 4, .15, .5); } if (p.life <= 0) rm(PATCH, i); }
  for (let i = EB.length - 1; i >= 0; i--) { const b = EB[i]; b.x += b.vx * edt; b.z += b.vz * edt; b.life -= dt; const dx = b.x - S.px, dz = b.z - S.pz; if (dx * dx + dz * dz < .55) { hurtPlayer(b.dmg, 'bullet'); b.life = 0; } if (b.life <= 0 || b.x * b.x + b.z * b.z > (AR + 8) ** 2) rm(EB, i); }
  for (let i = TURR.length - 1; i >= 0; i--) { const t = TURR[i]; t.dur -= dt; t.cd -= dt; if (t.cd <= 0) { const j = nearest(t.x, t.z, 24, 0); if (j >= 0) { t.cd = t.rate; addBullet(t.x, t.z, Math.atan2(-(E.x[j] - t.x), -(E.z[j] - t.z)), 50, t.dmg * P.dmg, .6, 0, 2, .25, [.55, 1, .3]); Snd.play('turret'); } else t.cd = .15; } if (t.dur <= 0) rm(TURR, i); }
  for (let i = CHESTS.length - 1; i >= 0; i--) { const c = CHESTS[i]; c.t += dt; if (Math.hypot(c.x - S.px, c.z - S.pz) < 2.2) { rm(CHESTS, i); openChest(); } }
  for (let i = BOMBS.length - 1; i >= 0; i--) { const b = BOMBS[i]; b.t -= edt; if (b.t <= 0) { sph(b.x, .8, b.z, b.r, [1, .5, .2], .35); ring(b.x, b.z, b.r, [1, .6, .3], .4); emit(b.x, .5, b.z, 14, [1, .6, .2], 8, 7, .2, .6); Snd.play('boom'); shake(.15); if (Math.hypot(S.px - b.x, S.pz - b.z) < b.r + .3) hurtPlayer(b.dmg, 'bomb'); rm(BOMBS, i); } }
  for (let i = GLUE.length - 1; i >= 0; i--) if ((GLUE[i].life -= dt) <= 0) rm(GLUE, i);
  // gems
  for (let i = G_.n - 1; i >= 0; i--) { const dx = S.px - G_.x[i], dz = S.pz - G_.z[i], d = Math.hypot(dx, dz) || .001; if (!G_.mag[i] && d < P.magnet) { G_.mag[i] = 1; G_.sp[i] = 8; }
    if (G_.mag[i]) { G_.sp[i] += dt * 45; G_.x[i] += dx / d * G_.sp[i] * dt; G_.z[i] += dz / d * G_.sp[i] * dt; }
    if (d < 1) { addXp(G_.v[i]); Snd.play('gem', S.streak); S.streak++; S.streakT = .45; const l = --G_.n; if (i !== l) { G_.x[i] = G_.x[l]; G_.z[i] = G_.z[l]; G_.v[i] = G_.v[l]; G_.mag[i] = G_.mag[l]; G_.sp[i] = G_.sp[l]; G_.ph[i] = G_.ph[l]; } } }
  S.streakT -= dt; if (S.streakT <= 0) S.streak = 0;
  for (let i = BEAMS.length - 1; i >= 0; i--) if ((BEAMS[i].t -= dt) <= 0) rm(BEAMS, i);
  for (const L of [FXS, FXR, FXD]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t -= dt) <= 0) rm(L, i);
  for (let i = NUMS.length - 1; i >= 0; i--) if ((NUMS[i].t += dt) > .8) rm(NUMS, i);
  for (let i = 0; i < PT.n; i++) if (PT.life[i] > 0) { PT.life[i] -= dt; PT.vy[i] -= 20 * dt; PT.x[i] += PT.vx[i] * dt; PT.y[i] += PT.vy[i] * dt; PT.z[i] += PT.vz[i] * dt; if (PT.y[i] < .05) { PT.y[i] = .05; PT.vy[i] *= -.3; PT.vx[i] *= .6; PT.vz[i] *= .6; } }
}
function pickType() { let sum = 0; const w = []; for (let k = 0; k < ET.length; k++) { const e = ET[k]; let v = (e.from <= S.t && e.w > 0) ? e.w : 0; if (e.id === 'rat') v *= Math.max(.3, 1 - S.t / 500); w.push(v); sum += v; } let r = R2() * sum; for (let k = 0; k < w.length; k++) { r -= w[k]; if (r <= 0) return k; } return 0; }
function spawnPos() { const a = R2() * TAU; if (S.fence) { const f = S.fence; return [f.x + Math.cos(a) * (f.r - 1.5), f.z + Math.sin(a) * (f.r - 1.5)]; } let x = S.px + Math.cos(a) * rnd(28, 33), z = S.pz + Math.sin(a) * rnd(28, 33); const d = Math.hypot(x, z); if (d > AR) { x *= AR / d; z *= AR / d; } return [x, z]; }
function makeFence() {
  let cx = S.px, cz = S.pz; const r = SPAWN.fenceRadius, d = Math.hypot(cx, cz); if (d + r > AR + 4) { const k = Math.max(0, AR + 4 - r) / d; cx *= k; cz *= k; }
  S.fence = { x: cx, z: cz, r, t: 0 }; for (let i = 0; i < E.n; i++) if (Math.hypot(E.x[i] - cx, E.z[i] - cz) > r - .5 && !ET[E.type[i]].boss) { E.st[i] = 99; E.hp[i] = -1; }
  for (let i = EB.length - 1; i >= 0; i--) if (Math.hypot(EB[i].x - cx, EB[i].z - cz) > r) rm(EB, i);
  ring(cx, cz, r, [1, .2, .3], 99, .1); Snd.play('warn');
}
function spawnBoss(type) { makeFence(); const f = S.fence, a = R2() * TAU; const i = spawnEnemy(type, f.x + Math.cos(a) * f.r * .5, f.z + Math.sin(a) * f.r * .5); banner('WARNING<br><small style="font-size:.6em">' + ET[type].name + '</small>', 2.6); shake(.6); return i; }
function director(dt) {
  if (!S.evs.start) { S.evs.start = 1; for (let k = 0; k < 6; k++) { const a = S.yaw + rnd(-.9, .9), d = rnd(8, 12); spawnEnemy(0, S.px - Math.sin(a) * d, S.pz - Math.cos(a) * d); } }
  const t = S.t; let target = Math.min(SPAWN.maxAlive, SPAWN.alive0 + SPAWN.aliveLin * t + SPAWN.aliveQuad * t * t); if (S.fence) target = Math.min(target, 60 + t * .05); else if (MOB && target > MOBCAP) { S.pw = target / MOBCAP; target = MOBCAP; } else S.pw = 1; /* mobile: fewer but tougher enemies (hp / xp / gold scaled) so the run keeps its difficulty */
  if (S.fence) S.pw = 1;
  S.spAcc = Math.min(8, (S.spAcc || 0) + dt * (9 + t * .08)); let guard = 0;
  while (S.spAcc >= 1 && E.n < target && guard++ < 12) { const [x, z] = spawnPos(); S.spAcc -= spawnGroup(pickType(), x, z); }
  SPAWN.ringWaveTimes.forEach((tt, k) => { if (t >= tt && !S.evs['r' + k]) { S.evs['r' + k] = 1; banner('SWARM INCOMING!', 2); Snd.play('warn'); const n = Math.floor(24 + t / 8); for (let q = 0; q < n; q++) { const a = q / n * TAU; let x = S.px + Math.cos(a) * 22, z = S.pz + Math.sin(a) * 22; const d = Math.hypot(x, z); if (d > AR) { x *= AR / d; z *= AR / d; } if (S.fence) { x = S.fence.x + Math.cos(a) * (S.fence.r - 1.5); z = S.fence.z + Math.sin(a) * (S.fence.r - 1.5); } spawnEnemy(pickType(), x, z); } } });
  SPAWN.bosses.forEach((bb, k) => { if (t >= bb.t && !S.evs['b' + k]) { S.evs['b' + k] = 1; spawnBoss(TI[bb.id]); } });
}
function useActive(si) {
  const a = S.actives[si]; if (!a || a.cd > 0 || S.mode !== 'play') return; const d = ACTIVES[a.id], lv = a.lv - 1; a.cd = d.cd[lv];
  const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw);
  if (a.id === 'dash') { let dx = S.pvx, dz = S.pvz; const l = Math.hypot(dx, dz); if (l < .5) { dx = fx; dz = fz; } else { dx /= l; dz /= l; } S.dashDx = dx; S.dashDz = dz; S.dashT = d.dur[lv]; S.dashMul = d.mul[lv]; Snd.play('dash'); }
  else if (a.id === 'nova') { explode(S.px, S.pz, d.radius[lv] * P.area, d.dmg[lv] * P.dmg, 14, [1, .35, .5]); ring(S.px, S.pz, d.radius[lv] * P.area * 1.2, [1, 1, 1], .5); }
  else if (a.id === 'slow') { S.slowT = d.dur[lv]; S.slowF = d.factor[lv]; banner('SLOW-MO', 1); ring(S.px, S.pz, 14, [.7, .4, 1], .6); }
  else if (a.id === 'turret') { TURR.push({ x: S.px + fx * 2.2, z: S.pz + fz * 2.2, dur: d.dur[lv], cd: .2, rate: d.rate[lv], dmg: d.dmg[lv] }); ring(S.px + fx * 2.2, S.pz + fz * 2.2, 2, [.55, 1, .3], .5); Snd.play('chest'); }
}
function cleanup() {
  for (let i = E.n - 1; i >= 0; i--) if (E.hp[i] <= 0) { killEnemy(i, E.st[i] === 99); removeAt(i); }
  let b = 0; for (let i = 0; i < E.n; i++) if (ET[E.type[i]].boss) b++; S.bossesAlive = b;
  if (S.fence && b === 0) { S.fence = null; for (let i = FXR.length - 1; i >= 0; i--) if (FXR[i].max >= 90) FXR.splice(i, 1); banner('Fence down', 1.5); }
}
function update(dt) {
  S.time += dt; S.t += dt;
  S.slowT = Math.max(0, S.slowT - dt); S.tf = S.slowT > 0 ? S.slowF : 1;
  // input -> movement
  let ix = 0, iz = 0; if (KEYS.KeyW || KEYS.ArrowUp) iz += 1; if (KEYS.KeyS || KEYS.ArrowDown) iz -= 1; if (KEYS.KeyD || KEYS.ArrowRight) ix += 1; if (KEYS.KeyA || KEYS.ArrowLeft) ix -= 1;
  if (stick.on) { ix += stick.x; iz -= stick.y; } if (G.bot) { const r = botInput(); ix = r[0]; iz = r[1]; }
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  let glued = 1; for (const g of GLUE) if ((g.x - S.px) ** 2 + (g.z - S.pz) ** 2 < g.r * g.r) { glued = .45; break; }
  const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw), sp = PLAYER.speed * P.speed * glued;
  let tx = (fx * iz + rx * ix) * sp, tz = (fz * iz + rz * ix) * sp;
  if (S.dashT > 0) { S.dashT -= dt; tx = S.dashDx * sp * S.dashMul; tz = S.dashDz * sp * S.dashMul; S.pvx = tx; S.pvz = tz; if (R2() < .7) emit(S.px, .6, S.pz, 1, [.5, 1, 1], 2, 1, .15, .3); } else { const k = Math.min(1, dt * 14); S.pvx += (tx - S.pvx) * k; S.pvz += (tz - S.pvz) * k; }
  S.px += S.pvx * dt; S.pz += S.pvz * dt; let pd = Math.hypot(S.px, S.pz); if (pd > AR - .5) { S.px *= (AR - .5) / pd; S.pz *= (AR - .5) / pd; }
  if (S.fence) { const f = S.fence, dx = S.px - f.x, dz = S.pz - f.z, d = Math.hypot(dx, dz); if (d > f.r - 1) { S.px = f.x + dx / d * (f.r - 1); S.pz = f.z + dz / d * (f.r - 1); } }
  S.walk += Math.hypot(S.pvx, S.pvz) * dt; S.inv -= dt; S.hp = Math.min(S.maxhp, S.hp + P.regen * dt);
  for (const a of S.actives) if (a.cd > 0) a.cd -= dt;
  gridBuild();
  S.nearI = nearest(S.px, S.pz, 60, 0); S.nearD2 = S.nearI >= 0 ? (E.x[S.nearI] - S.px) ** 2 + (E.z[S.nearI] - S.pz) ** 2 : 1e9;
  pickTarget(dt);
  if (G.bot && S.nearI >= 0) S.yaw = Math.atan2(-(E.x[S.nearI] - S.px), -(E.z[S.nearI] - S.pz));
  for (const w of S.weapons) fireWeapon(w, dt);
  director(dt); updateEnemies(dt); updateBullets(dt); updateMisc(dt); cleanup();
  if (S.pend > 0 && S.lvWait <= 0) { S.lvWait = .35; sph(S.px, 1, S.pz, 3, [.3, 1, .9], .4); ring(S.px, S.pz, 8, [1, .9, .3], .6); emit(S.px, 1, S.pz, 24, [.3, 1, .9], 8, 8, .2, .8); Snd.play('level'); banner('LEVEL UP!', 1); shake(.15); }
  if (S.lvWait > 0) { S.lvWait -= dt; if (S.lvWait <= 0 && S.pend > 0) openCards(false); }
  if (S.bannerT > 0 && (S.bannerT -= dt) <= 0) $('banner').classList.remove('on');
  S.shake = Math.max(0, S.shake - dt * 2.5); S.hitMark = Math.max(0, S.hitMark - dt);
  Snd.music.intensity = Math.min(1, S.t / RUN_SECONDS);
  if (S.t >= RUN_SECONDS && S.mode === 'play') onVictory();
}
function botInput() {
  let fx = 0, fz = 0; for (let i = 0; i < E.n; i++) { const dx = S.px - E.x[i], dz = S.pz - E.z[i], d2 = dx * dx + dz * dz; if (d2 < 169) { const w = 1 / (d2 + 1); fx += dx * w; fz += dz * w; } }
  for (const b of BOMBS) { const dx = S.px - b.x, dz = S.pz - b.z, d = Math.hypot(dx, dz) || .1; if (d < b.r + 2.2) { fx += dx / d * 5; fz += dz / d * 5; } }
  for (const g of GLUE) { const dx = S.px - g.x, dz = S.pz - g.z, d = Math.hypot(dx, dz) || .1; if (d < g.r + 1) { fx += dx / d * 1.5; fz += dz / d * 1.5; } }
  for (const b of EB) { const dx = S.px - b.x, dz = S.pz - b.z, d2 = dx * dx + dz * dz; if (d2 < 64) { const w = 6 / (d2 + 1); fx += dx * w; fz += dz * w; } }
  if (S.fence) { const dx = S.px - S.fence.x, dz = S.pz - S.fence.z, d = Math.hypot(dx, dz); if (d > S.fence.r - 5) { fx -= dx / d * 1.5; fz -= dz / d * 1.5; } }
  const pd = Math.hypot(S.px, S.pz); if (pd > 36) { fx -= S.px / pd * .6; fz -= S.pz / pd * .6; } else { const a = S.t * .4; fx += Math.cos(a) * .05; fz += Math.sin(a) * .05; }
  // gems pull
  let bi = -1, bd = 400; for (let i = 0; i < G_.n; i += 3) { const dx = G_.x[i] - S.px, dz = G_.z[i] - S.pz, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } if (bi >= 0 && fx * fx + fz * fz < .05) { fx += (G_.x[bi] - S.px) * .02; fz += (G_.z[bi] - S.pz) * .02; }
  const l = Math.hypot(fx, fz); if (l < 1e-4) return [0, 0]; fx /= l; fz /= l;
  const f2x = -Math.sin(S.yaw), f2z = -Math.cos(S.yaw), r2x = Math.cos(S.yaw), r2z = -Math.sin(S.yaw);
  if (S.actives[0] && S.actives[0].cd <= 0 && E.n > 40 && S.nearD2 < 4 && R2() < .1) useActive(0); if (S.actives[1] && S.actives[1].cd <= 0 && S.nearD2 < 16) useActive(1);
  return [fx * r2x + fz * r2z, fx * f2x + fz * f2z];
}

/* ================= cards / progression ================= */
function wDef(w) { return WEAPONS[w.id]; }
function canEvo(w) { return !w.evo && w.lv >= MAX_W_LV && (S.passives[WEAPONS[w.id].pair] || 0) >= MAX_P_LV; }
function addWeapon(id, gear) { const w = { id, lv: 1, evo: false, cd: 0, gear: gear || null }; S.weapons.push(w); return w; }
function buildCards() {
  const cards = [], pool = [];
  for (const w of S.weapons) if (canEvo(w)) cards.push({ kind: 'evo', id: w.id });
  for (const w of S.weapons) if (!w.evo && w.lv < MAX_W_LV) pool.push([{ kind: 'wup', id: w.id }, 3]);
  if (S.weapons.length < W_SLOTS) for (const id in WEAPONS) if (!S.weapons.find(w => w.id === id)) pool.push([{ kind: 'wnew', id }, 2]);
  for (const id in PASSIVES) { const l = S.passives[id] || 0; const paired = S.weapons.some(w => WEAPONS[w.id].pair === id && !w.evo) ? 1.8 : 1; if (l > 0 && l < MAX_P_LV) pool.push([{ kind: 'pup', id }, 3 * paired]); else if (l === 0 && Object.keys(S.passives).length < P_SLOTS) pool.push([{ kind: 'pnew', id }, 1.6 * paired]); }
  for (const id in ACTIVES) { const a = S.actives.find(x => x.id === id); if (a && a.lv < MAX_A_LV) pool.push([{ kind: 'aup', id }, 1.8]); else if (!a && S.actives.length < ACTIVE_SLOTS) pool.push([{ kind: 'anew', id }, 1.6]); }
  if (S.hp < S.maxhp * .7) pool.push([{ kind: 'heal' }, .9]);
  while (cards.length < 3 && pool.length) { let sum = 0; for (const p of pool) sum += p[1]; let r = R2() * sum, k = 0; for (; k < pool.length; k++) { r -= pool[k][1]; if (r <= 0) break; } k = Math.min(k, pool.length - 1); cards.push(pool[k][0]); pool.splice(k, 1); }
  if (!cards.length) cards.push({ kind: 'heal' }); return cards.slice(0, 3);
}
function cardInfo(c) {
  if (c.kind === 'heal') return { title: 'Snack Pack', tag: 'HEAL', sub: 'Restore 40% HP', col: '#ff6b8a', ic: ['x', 'heal', false], evo: false };
  if (c.kind[0] === 'w' || c.kind === 'evo') { const d = WEAPONS[c.id], w = S.weapons.find(x => x.id === c.id); const catn = { main: 'MAIN GUN', auto: 'AUTO', passive: 'PASSIVE' }[d.cat];
    if (c.kind === 'evo') return { title: d.evoName, tag: 'EVOLVE!  ' + catn, sub: d.name + ' MAX + ' + PASSIVES[d.pair].name + ' MAX', col: d.col, ic: ['w', c.id, true], evo: true };
    if (c.kind === 'wnew') return { title: d.name, tag: 'NEW  ' + catn, sub: d.desc, col: d.col, ic: ['w', c.id, false] };
    return { title: d.name, tag: 'LV ' + w.lv + ' > ' + (w.lv + 1) + '  ' + catn, sub: d.up[w.lv] || 'Stronger', col: d.col, ic: ['w', c.id, false] }; }
  if (c.kind[0] === 'p') { const d = PASSIVES[c.id], l = S.passives[c.id] || 0; const pw = Object.keys(WEAPONS).find(k => WEAPONS[k].pair === c.id); return { title: d.name, tag: (l ? 'LV ' + l + ' > ' + (l + 1) : 'NEW') + '  STAT', sub: d.desc + '  (evolves ' + WEAPONS[pw].name + ')', col: d.col, ic: ['p', c.id, false] }; }
  const d = ACTIVES[c.id], a = S.actives.find(x => x.id === c.id); return { title: d.name, tag: (a ? 'LV ' + a.lv + ' > ' + (a.lv + 1) : 'NEW') + '  ACTIVE', sub: d.desc, col: d.col, ic: ['a', c.id, false] };
}
function applyCard(c) {
  if (c.kind === 'heal') S.hp = Math.min(S.maxhp, S.hp + S.maxhp * .4);
  else if (c.kind === 'evo') evolve(S.weapons.find(w => w.id === c.id));
  else if (c.kind === 'wnew') addWeapon(c.id); else if (c.kind === 'wup') S.weapons.find(w => w.id === c.id).lv++;
  else if (c.kind === 'pnew' || c.kind === 'pup') S.passives[c.id] = (S.passives[c.id] || 0) + 1;
  else if (c.kind === 'anew') S.actives.push({ id: c.id, lv: 1, cd: 0 }); else if (c.kind === 'aup') S.actives.find(a => a.id === c.id).lv++;
  recomputeP(); refreshHud(); toast(c);
}
let toastT = 0;
function toast(c) { if (c.kind === 'evo') return; const f = cardInfo(c), t = $('toast'); t.innerHTML = iconTile(f.ic[0], f.ic[1], { evo: f.ic[2], cls: 'tbig', col: f.col }) + '<span>' + f.title + '<br><small>' + f.tag.replace(/ +/g, ' ') + '</small></span>'; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function evolve(w) { w.evo = true; const d = WEAPONS[w.id]; banner(iconSvg('w', w.id, true, d.col).replace('class="isvg"', 'class="isvg bn"') + '<br>EVOLVED: ' + d.evoName + '!', 2.5); sph(S.px, 1, S.pz, 6, colOf(d.col), .6); ring(S.px, S.pz, 12, colOf(d.col), .8); emit(S.px, 1.5, S.pz, 40, colOf(d.col), 10, 10, .25, 1); Snd.play('win'); shake(.4); refreshHud(); }
function openChest() { Snd.play('chest'); S.gold += 25; S.chestsRun++; const w = S.weapons.find(canEvo); if (w) { evolve(w); } else { S.pend++; banner('TREASURE!', 1.2); } emit(S.px, 1.5, S.pz, 20, [1, .85, .2], 8, 8, .2, .8); }
function openCards() {
  if (S.pend <= 0) return; S.pend--; S.mode = 'levelup'; if (document.pointerLockElement) document.exitPointerLock(); Platform.gameplayStop(); S.cards = buildCards();
  const el = $('levelup'); el.innerHTML = '<h2>LEVEL UP!  Choose one</h2><div class="row" id="cards"></div><div class="sub">' + (TOUCH ? 'Tap a card' : 'Click a card or press 1 / 2 / 3') + '</div>';
  S.cards.forEach((c, i) => { const f = cardInfo(c), d = document.createElement('div'); d.className = 'card' + (f.evo ? ' evo' : ''); d.innerHTML = '<div class="tag">' + f.tag + '</div>' + iconTile(f.ic[0], f.ic[1], { evo: f.ic[2], cls: 'big', col: f.col }) + '<b>' + f.title + '</b><small>' + f.sub + '</small>' + (TOUCH ? '' : '<small style="opacity:.5">[' + (i + 1) + ']</small>'); d.onclick = () => pickCard(i); el.querySelector('#cards').appendChild(d); });
  el.classList.remove('hidden'); Snd.play('click');
}
function pickCard(i) {
  if (S.mode !== 'levelup') return; const c = S.cards[i]; if (!c) return; applyCard(c); Snd.play('chest'); $('levelup').classList.add('hidden');
  if (S.pend > 0) openCards(); else resumePlay(true);
}
function resumePlay(lock) { S.mode = 'play'; if (lock && !TOUCH && !G.noLock) canvas.requestPointerLock && canvas.requestPointerLock(); Platform.gameplayStart(); }
function botPick() { const c = S.cards; let best = 0, bs = -1; c.forEach((x, i) => { let s = R2() * .5;
  if (x.kind === 'evo') s = 20; else if (x.kind === 'wup') s = 8; else if (x.kind === 'wnew') s = S.weapons.length < 4 ? 5 : 0; else if (x.kind === 'pup') s = 6 + (S.weapons.some(w => WEAPONS[w.id].pair === x.id) ? 3 : 0); else if (x.kind === 'pnew') s = S.weapons.some(w => WEAPONS[w.id].pair === x.id) ? 7 : 1; else if (x.kind === 'aup') s = 2; else if (x.kind === 'anew') s = 3; else s = S.hp < S.maxhp * .5 ? 9 : 0.5;
  s += R2(); if (s > bs) { bs = s; best = i; } }); pickCard(best); }

/* ================= HUD ================= */
function refreshHud() {
  updFireUi();
  const wl = $('wl'), pl = $('pl'); wl.innerHTML = S.weapons.map(w => { const d = WEAPONS[w.id]; return '<div class="ic" style="border-color:' + (w.evo ? '#ffd23f' : d.col) + (w.evo ? ';box-shadow:0 0 10px #ffd23f' : '') + '">' + iconSvg('w', w.id, w.evo, d.col) + '<i>' + (w.evo ? 'EVO' : w.lv) + '</i></div>'; }).join('');
  pl.innerHTML = Object.keys(S.passives).map(id => '<div class="ic" style="border-color:' + PASSIVES[id].col + ';border-radius:50%">' + iconSvg('p', id, false, PASSIVES[id].col) + '<i>' + S.passives[id] + '</i></div>').join('');
  $('acts').innerHTML = S.actives.map((a, i) => { const d = ACTIVES[a.id]; return '<div class="ic act" id="act' + i + '" style="border-color:' + d.col + ';pointer-events:auto">' + iconSvg('a', a.id, false, d.col) + '<i>' + (TOUCH ? a.lv : ['Q', 'E'][i] + ' ' + a.lv) + '</i></div>'; }).join('');
  S.actives.forEach((a, i) => { const e = $('act' + i); const fn = ev => { ev.preventDefault(); ev.stopPropagation(); useActive(i); }; e.addEventListener('touchstart', fn, { passive: false }); e.addEventListener('mousedown', fn); });
  const m = S.weapons.find(w => WEAPONS[w.id].cat === 'main'); const c = m ? WEAPONS[m.id].col : '#888'; gunMat.color.set(c); gun.visible = !!m;
  if (m) { const gm = gunModel(m.id, Math.min(5, m.lv), m.evo, c); if (gm && gm !== curGM) { curGM = gm; gunBody.geometry = gunO1.geometry = gm.body; gunAcc.geometry = gunO2.geometry = gm.acc; flash.position.set(gm.flash[0], gm.flash[1], gm.flash[2]); } }
}
var hudCache = {};
function hudTick() {
  const set = (id, v) => { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } };
  const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60); set('time', m + ':' + (s < 10 ? '0' : '') + s); set('lvl', 'LV ' + S.lv); set('kills', 'KOs ' + S.kills); set('hptxt', Math.ceil(Math.max(0, S.hp)) + ' / ' + S.maxhp);
  const xw = Math.round(Math.min(100, S.xp / S.xpNeed * 100) * 5) / 5, hw = Math.round(Math.max(0, S.hp / S.maxhp * 100) * 5) / 5; if (hudCache.xw !== xw) { hudCache.xw = xw; $('xpfill').style.width = xw + '%'; } if (hudCache.hw !== hw) { hudCache.hw = hw; $('hpfill').style.width = hw + '%'; }
  S.actives.forEach((a, i) => { const e = $('act' + i); if (e) { const d = ACTIVES[a.id], cd = d.cd[a.lv - 1], v = Math.round(a.cd > 0 ? a.cd / cd * 50 : 0) * 2; if (hudCache['cd' + i] !== v) { hudCache['cd' + i] = v; e.style.setProperty('--cd', v + '%'); e.classList.toggle('cd', a.cd > 0); } } });
  let bi = -1; for (let i = 0; i < E.n; i++) if (ET[E.type[i]].boss) { bi = i; break; }
  const bb = $('bossbar'), bn = $('bossname'); if (bi >= 0) { if (hudCache.boss !== 1) { hudCache.boss = 1; bb.classList.remove('hidden'); bn.classList.remove('hidden'); } set('bossname', ET[E.type[bi]].name); const bw = Math.round(Math.max(0, E.hp[bi] / E.mhp[bi] * 100)); if (hudCache.bw !== bw) { hudCache.bw = bw; $('bossfill').style.width = bw + '%'; } } else if (hudCache.boss !== 0) { hudCache.boss = 0; bb.classList.add('hidden'); bn.classList.add('hidden'); }
  const hit = S.hitMark > 0; if (hudCache.hit !== hit) { hudCache.hit = hit; $('crosshair').classList.toggle('hit', hit); } if (hudCache.ch === undefined) { hudCache.ch = 1; $('crosshair').style.display = 'block'; }
  S.flashHP = Math.max(0, S.flashHP - .04); const fo = Math.round((S.flashHP * .6 + (S.hp < S.maxhp * .25 ? .12 : 0)) * 50) / 50; if (hudCache.fo !== fo) { hudCache.fo = fo; $('dmgflash').style.opacity = fo; }
}

/* ================= render ================= */
const tmpV = new THREE.Vector3(), cnt = new Int32Array(ET.length), cntL = new Int32Array(ET.length), ACCN = { key: 0, prop: 0, wheel: 0 }, ACCNL = { key: 0, prop: 0, wheel: 0 };
function render(dt) {
  if (S.mode !== 'menu') {
    cnt.fill(0); cntL.fill(0); let si = 0, kc = 0, pc = 0, wc2 = 0, sprN = 0; const accC = ACCN, accCL = ACCNL; accC.key = accC.prop = accC.wheel = 0; accCL.key = accCL.prop = accCL.wheel = 0;
    const cfx = -Math.sin(S.yaw), cfz = -Math.cos(S.yaw), crx = Math.cos(S.yaw), crz = -Math.sin(S.yaw), tanH = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * 1.12 + .08, LD2 = QS.lod * QS.lod;
    for (let i = 0; i < E.n; i++) {
      const t = E.type[i], d = ET[t], id = d.id, an = E.an[i], st = E.st[i], t1 = E.t1[i], fl = E.flash[i], x = E.x[i], z = E.z[i];
      /* view-cone cull (instanced meshes are never frustum culled): skip enemies that cannot be on screen */
      const cdx = x - S.px, cdz = z - S.pz, cfw = cdx * cfx + cdz * cfz, cmg = d.r * 1.6 + 1.2;
      if (cfw < -cmg || Math.abs(cdx * crx + cdz * crz) > (cfw > 0 ? cfw * tanH : 0) + cmg * 1.5 + .5) continue;
      const spr = MOB && !d.boss, near = d.boss || cdx * cdx + cdz * cdz < LD2, k = spr ? 0 : near ? cnt[t]++ : cntL[t]++, m = spr ? null : near ? EM[t].m : EML[t];
      let yb = 0, sx = 1, sy = 1, sz = 1, tilt = 0, yaw = E.yaw[i], tr = 1, tg = 1, tb = 1; const w = d.r * 2, fly = d.fly || 0;
      switch (id) {
        case 'rat': yb = Math.abs(Math.sin(an * 14)) * .08; break;
        case 'duck': yb = Math.abs(Math.sin(an * 5)) * .55; break;
        case 'roly': tilt = E.wob[i] * Math.sin(S.time * 16) * .55; break;
        case 'balloon': yb = fly + Math.sin(an * 1.6) * .25; sx = sz = 1 + Math.sin(an * 3) * .04; break;
        case 'plane': yb = fly + Math.sin(an * 2) * .2; break;
        case 'soldier': yb = Math.abs(Math.sin(an * 6)) * .1; break;
        case 'top': yaw = S.time * (st ? 32 : 10) + E.ph[i]; tilt = Math.sin(S.time * 9 + E.ph[i]) * .12; break;
        case 'jack': if (st === 1) { sy = .7; sx = sz = 1.15; } else if (st === 2) { yb = Math.sin(Math.PI * (1 - t1 / .7)) * 3.2; sy = 1.12; sx = sz = .92; } break;
        case 'mite': yb = Math.abs(Math.sin(an * 12)) * .15; break;
        case 'popper': yb = Math.abs(Math.sin(an * 10)) * .08; if (st === 1) { const bl = Math.sin(S.time * 40) > 0; sx = sy = sz = 1 + Math.sin(S.time * 30) * .1; if (bl) { tr = 2.2; tg = .5; tb = .5; } } break;
        case 'snail': sy = 1 + Math.sin(an * 3) * .05; break;
        case 'frog': { const h = Math.abs(Math.sin(an * 4)); yb = h * .7; sy = .85 + h * .3; break; }
        case 'turtle': if (st === 1) { sy = .75; sx = sz = .9; } else yb = Math.abs(Math.sin(an * 6)) * .05; break;
        case 'pinwheel': tilt = Math.sin(an * 2) * .05; break;
        case 'mole': if (st === 1) { sx = sy = sz = 0; } else if (st === 2) { const p = 1 - t1 / .35; sy = .4 + .6 * p; } break;
        case 'marble': yaw = S.time * 9 + E.ph[i]; break;
        case 'magnet': yb = .25 + Math.abs(Math.sin(an * 3)) * .15; tilt = Math.sin(an * 2) * .12; break;
        case 'mimic': yb = Math.abs(Math.sin(an * 5)) * .1; sy = 1 - Math.abs(Math.sin(an * 5)) * .06; break;
        case 'ghost': yb = fly + Math.sin(an * 2) * .15; if (st === 1) { sx = sy = sz = Math.max(0, t1 / .35); } else if (st === 2) { sx = sy = sz = 1 - Math.max(0, t1 / .3); } break;
        case 'crane': if (st === 2) yb = fly * Math.max(0, t1 / .55); else yb = fly + Math.sin(an * 3) * .2; tilt = Math.sin(an * 4) * .15; break;
        case 'spider': if (st === 1) yb = (1 - t1 / .5) * 12; else if (st === 2) yb = 12 * Math.max(0, t1) * Math.max(0, t1); else if (st === 3) { sy = .7; sx = sz = 1.15; } else yb = Math.abs(Math.sin(an * 4)) * .5; break;
        case 'bear': case 'horse': case 'piggy': case 'tank': case 'king': yb = Math.abs(Math.sin(an * 3)) * .12; tilt = Math.sin(an * 3) * .04; if (st === 1) { sy = .9; } if (id === 'piggy' && st === 2) yb = Math.sin(Math.PI * (1 - t1 / .8)) * 4; break;
      }
      sx *= 1 + fl * .2; sz *= 1 + fl * .2; sy *= 1 - fl * .25; const bright = 1 + fl * 2.4;
      if ((id === 'top' || id === 'bear' || id === 'king' || id === 'horse' || id === 'tank') && st === 1) { const bl = (S.time * 20 | 0) % 2; tr = 1.8; tg = bl ? 1.6 : .5; tb = bl ? 1.6 : .5; }
      if (spr) { const q = sprN++, o4 = q * 4, so = SPR; so.aP.array[o4] = x; so.aP.array[o4 + 1] = yb; so.aP.array[o4 + 2] = z; so.aP.array[o4 + 3] = sx; so.aQ.array[q * 2] = sy; so.aQ.array[q * 2 + 1] = t; so.aC.array[q * 3] = tr * bright; so.aC.array[q * 3 + 1] = tg * bright; so.aC.array[q * 3 + 2] = tb * bright; wm(shadows, si++, x, .03, z, w * (fly || yb > 1 ? .8 : 1.1), 1, w * (fly || yb > 1 ? .8 : 1.1), 0); continue; }
      wmt(m, k, x, yb, z, w * sx, d.h * sy, w * sz, yaw, tilt); wc(m, k, tr * bright, tg * bright, tb * bright);
      const A = ACC[id]; if (A && (!MOB || ACCM[A[0] && A[0].k])) { const cy = Math.cos(yaw), sy2 = Math.sin(yaw); for (const a of A) { const am = near ? ACCM[a.k] : { m: ACCL[a.k] }, ai = near ? accC[a.k]++ : accCL[a.k]++, ox = a.off[0] * w, oy = a.off[1] * d.h * sy, oz = a.off[2] * w, sc = a.sz * w * sx, spin = S.time * (st === 1 ? a.spd * 3 : a.spd) + E.ph[i]; wmt(am.m, ai, x + cy * ox + sy2 * oz, yb + oy, z - sy2 * ox + cy * oz, sc, sc, sc, yaw, spin); wc(am.m, ai, bright, bright, bright); } }
      wm(shadows, si++, x, .03, z, w * (fly || yb > 1 ? .8 : 1.1), 1, w * (fly || yb > 1 ? .8 : 1.1), 0);
    }
    for (let t = 0; t < ET.length; t++) { if (EM[t]) EM[t].fin(cnt[t]); if (EML[t]) fin(EML[t], cntL[t]); } ACCM.key.fin(accC.key); if (ACCM.prop) ACCM.prop.fin(accC.prop); if (ACCL.key) fin(ACCL.key, accCL.key); if (ACCL.prop) fin(ACCL.prop, accCL.prop); if (ACCM.wheel) { ACCM.wheel.fin(accC.wheel); if (ACCL.wheel) fin(ACCL.wheel, accCL.wheel); } fin(shadows, si);
    if (SPR) { SPR.n = sprN; SPR.right.set(crx, 0, crz); sprFin(); }
    for (let i = 0; i < B.n; i++) { wm(bMesh, i, B.x[i], 1.15, B.z[i], 1, 1, 1.1 + (B.rad[i] > .3 ? 0 : .3), Math.atan2(B.vx[i], B.vz[i])); wc(bMesh, i, B.col[i * 3], B.col[i * 3 + 1], B.col[i * 3 + 2]); } fin(bMesh, B.n);
    for (let i = 0; i < G_.n; i++) { const v = G_.v[i]; wm(gMesh, i, G_.x[i], .55 + Math.sin(S.time * 4 + G_.ph[i]) * .12, G_.z[i], 1, 1, 1, S.time * 2 + G_.ph[i]); if (v < 3) wc(gMesh, i, .25, .95, .9); else if (v < 8) wc(gMesh, i, 1, .85, .2); else wc(gMesh, i, 1, .3, .8); } fin(gMesh, G_.n);
    let pn = 0; for (let i = 0; i < PT.n; i++) if (PT.life[i] > 0) { const s = PT.sz[i] * Math.min(1, PT.life[i] / PT.max[i] * 2); wm(pMesh, pn, PT.x[i], PT.y[i], PT.z[i], s, s, s, 0); wc(pMesh, pn, PT.c[i * 3], PT.c[i * 3 + 1], PT.c[i * 3 + 2]); pn++; } fin(pMesh, pn);
    let k = 0; for (const f of FXS) { const p = 1 - f.t / f.max, r = f.r * (.25 + .75 * Math.sqrt(p)), a = 1 - p; wm(fxSph, k, f.x, f.y, f.z, r, r, r, 0); wc(fxSph, k, f.c[0] * a * .8, f.c[1] * a * .8, f.c[2] * a * .8); k++; } fin(fxSph, k);
    k = 0; for (const f of FXR) { const p = 1 - f.t / f.max, big = f.max >= 90, r = big ? f.r : f.r * (.2 + .8 * Math.sqrt(p)), a = big ? .6 + .3 * Math.sin(S.time * 4) : 1 - p; if (k < 88) { wm(fxRing, k, f.x, f.y, f.z, r, 1, r, 0); { const q = mixF(f.c, Math.min(1, a)); wc(fxRing, k, q[0], q[1], q[2]); } k++; } }
    for (const w of S.weapons) if (w.vis && !w.evoSkip) { const v = w.vis, pu = .75 + .25 * Math.sin(S.time * 5); if (k < 88) { wm(fxRing, k, S.px, .07, S.pz, v.r, 1, v.r, 0); { const q = mixF(v.col, pu); wc(fxRing, k, q[0], q[1], q[2]); } k++; } }
    fin(fxRing, k);
    k = 0; for (const w of S.weapons) if (w.vis) { const v = w.vis; wm(fxDisc, k, S.px, .05, S.pz, v.r, 1, v.r, 0); { const q = mixF(v.col, .42); wc(fxDisc, k, q[0], q[1], q[2]); } k++; }
    for (const p of PATCH) { if (k >= 118) break; const a = Math.min(1, p.life / p.max * 2); const fl = .85 + .15 * Math.sin(S.time * 12 + p.x); wm(fxDisc, k, p.x, .06, p.z, p.r * (.6 + .4 * Math.min(1, (p.max - p.life) * 5)), 1, p.r * (.6 + .4 * Math.min(1, (p.max - p.life) * 5)), 0); { const q = mixF(p.col, a * .75 * fl); wc(fxDisc, k, q[0], q[1], q[2]); } k++; }
    for (const g of GLUE) { if (k >= 118) break; const a = Math.min(1, g.life / g.max * 2); const q = mixF([.45, 1, .5], .55 * a); wm(fxDisc, k, g.x, .05, g.z, g.r, 1, g.r, 0); wc(fxDisc, k, q[0], q[1], q[2]); k++; }
    fin(fxDisc, k);
    k = 0; for (const b of BEAMS) { if (k >= 218) break; const dx = b.x2 - b.x1, dz = b.z2 - b.z1, len = Math.hypot(dx, dz) || .01, a = b.t / b.max; wm(fxBeam, k, (b.x1 + b.x2) / 2, b.y, (b.z1 + b.z2) / 2, b.w * a + .05, b.w * a + .05, len, Math.atan2(dx, dz)); wc(fxBeam, k, b.c[0] * a, b.c[1] * a, b.c[2] * a); k++; } fin(fxBeam, k);
    for (let i = 0; i < EB.length; i++) { wm(ebMesh, i, EB[i].x, 1.1, EB[i].z, 1, 1, 1, 0); wc(ebMesh, i, 1, .2, .6); } fin(ebMesh, EB.length);
    let on = 0, dn = 0; for (const w of S.weapons) { if (!w.pos) continue; const d = WEAPONS[w.id], col = w.col || [1, 1, 1]; for (let j = 0; j < w.pos.length; j += 2) { if (d.kind === 'orbit' && on < 16) { const s = (w.size || .7) * .95; wm(orbMesh, on, w.pos[j], .55, w.pos[j + 1], s, s, s, S.time * 3 + j); wc(orbMesh, on, col[0], col[1], col[2]); on++; } else if (d.kind === 'drone' && dn < 12) { wm(droneMesh, dn, w.pos[j], 1.9 + Math.sin(S.time * 3 + j) * .15, w.pos[j + 1], .9, .9, .9, S.time * 2); wc(droneMesh, dn, col[0], col[1], col[2]); dn++; } } }
    orbT.fin(on); droneT.fin(dn);
    for (let i = 0; i < DISCS.length; i++) { const d = DISCS[i]; wm(discMesh, i, d.x, 1.0, d.z, d.size * .8, 1, d.size * .8, S.time * 18); wc(discMesh, i, d.col[0], d.col[1], d.col[2]); } discT.fin(DISCS.length);
    for (let i = 0; i < BALLS.length; i++) { const b = BALLS[i]; wm(ballMesh, i, b.x, 1 + Math.abs(Math.sin(S.time * 8)) * .3, b.z, 1.1, 1.1, 1.1, 0); wc(ballMesh, i, b.col[0], b.col[1], b.col[2]); } ballT.fin(BALLS.length);
    for (let i = 0; i < ROCK.length; i++) { const r = ROCK[i]; wm(rockMesh, i, r.x, 1.1, r.z, 1.5, 1.5, 1.5, Math.atan2(r.vx, r.vz)); wc(rockMesh, i, 1, 1, 1); } rockT.fin(ROCK.length);
    for (let i = 0; i < CHESTS.length; i++) { const c = CHESTS[i]; wm(chestMesh, i, c.x, .5 + Math.abs(Math.sin(c.t * 3)) * .3, c.z, 1, 1, 1, c.t); wc(chestMesh, i, 1, 1, 1); wm(beamLight, i, c.x, 30, c.z, 1, 1, 1, 0); wc(beamLight, i, .45, .38, .05); } chestT.fin(CHESTS.length); fin(beamLight, CHESTS.length);
    for (let i = 0; i < TURR.length; i++) { wm(turMesh, i, TURR[i].x, 0, TURR[i].z, 1.4, 1.4, 1.4, S.time); wc(turMesh, i, .6, 1, .4); } turT.fin(TURR.length);
    k = 0; if (S.fence) { const f = S.fence, n = 48; for (let i = 0; i < n; i++) { const a = i / n * TAU; wm(fenceMesh, k, f.x + Math.cos(a) * f.r, 0, f.z + Math.sin(a) * f.r, 1, 1, 1, a); const pu = .7 + .3 * Math.sin(S.time * 4 + i); wc(fenceMesh, k, 1 * pu, .2 * pu, .35 * pu); k++; } } fenceT.fin(k);
  }
  trainTick(S.time);
  // camera
  recoil *= Math.max(0, 1 - dt * 14); flashT -= dt; flash.visible = flashT > 0; gun.scale.setScalar(.66); gun.position.set(.24 + Math.sin(S.walk * 1.2) * .012, -.2 - Math.abs(Math.sin(S.walk * 1.2)) * .012, -.34 + recoil);
  let sh = S.shake * S.shake; const bob = Math.abs(Math.sin(S.walk * 1.2)) * .05;
  const k = Math.min(1, dt * 14); shk[0] += (rnd(-1, 1) - shk[0]) * k; shk[1] += (rnd(-1, 1) - shk[1]) * k; shk[2] += (rnd(-1, 1) - shk[2]) * k; if (OPT.calm) sh = 0;
  camera.position.set(S.px + shk[0] * sh * .12, PLAYER.eye + bob + shk[1] * sh * .12, S.pz + shk[2] * sh * .12);
  camera.rotation.set(S.pitch, S.yaw, shk[0] * sh * .012); const tf = baseFov + (S.dashT > 0 && !OPT.calm ? 5 : 0); if (Math.abs(camera.fov - tf) > .1) { camera.fov += (tf - camera.fov) * Math.min(1, dt * 12); camera.updateProjectionMatrix(); }
  if (S.mode === 'menu') { camera.position.set(Math.sin(S.time * .15) * 30, 14, Math.cos(S.time * .15) * 30); camera.rotation.set(-.35, S.time * .15, 0); gun.visible = false; }
  const _r0 = performance.now(); renderer.render(scene, camera); G._rr = performance.now() - _r0; overlay();
}
let radT = 0;
function radarMob() {
  const show = S.mode === 'play' || S.mode === 'victory'; if (radC._s !== show) { radC._s = show; radC.style.display = show ? 'block' : 'none'; } if (!show) return;
  const n = performance.now(); if (n - radT < 200) return; radT = n; rctx.clearRect(0, 0, radS, radS); radar(rctx, radS / 2, radS / 2, radS); /* minimap redraws at 5 Hz */
}
function overlay() {
  if (MOB) { radarMob(); return; }
  octx.setTransform(OPR, 0, 0, OPR, 0, 0); octx.clearRect(0, 0, W, H); if (S.mode === 'menu') return;
  octx.textAlign = 'center'; octx.lineJoin = 'round';
  const lowFx = QS === QSET.low; let lastFont = '';
  for (const n of NUMS) { const wy = n.y; tmpV.set(n.x + n.ox, wy + n.t * 1.8, n.z).project(camera); if (tmpV.z > 1 || tmpV.z < -1 || Math.abs(tmpV.x) > 1.1) continue; const a = 1 - n.t / .8; octx.globalAlpha = a; const fnt = '900 ' + ((n.crit ? 24 : 16) * (W < 600 ? .85 : 1)) + 'px "Trebuchet MS",sans-serif'; if (fnt !== lastFont) { lastFont = fnt; octx.font = fnt; } const px = (tmpV.x * .5 + .5) * W, py = (-tmpV.y * .5 + .5) * H;
    if (lowFx) { octx.fillStyle = '#1b0f33'; octx.fillText(n.v, px + 1.5, py + 1.5); octx.fillText(n.v, px - 1.5, py + 1.5); } else { octx.lineWidth = 4; octx.strokeStyle = '#1b0f33'; octx.strokeText(n.v, px, py); }
    octx.fillStyle = n.col; octx.fillText(n.v, px, py); }
  octx.globalAlpha = 1;
  const rs = W < 600 ? 92 : 124; radar(octx, W - rs / 2 - 12, rs / 2 + 62, rs);
}
function radar(octx, rx, ry, rs) {
  const sc = rs / 2 / 26; octx.save(); octx.beginPath(); octx.arc(rx, ry, rs / 2, 0, TAU); octx.fillStyle = 'rgba(27,15,51,.62)'; octx.fill(); octx.lineWidth = 2; octx.strokeStyle = '#3ff2e8'; octx.stroke(); octx.clip();
  const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), toR = (x, z) => { const dx = x - S.px, dz = z - S.pz; return [rx + (dx * cy - dz * sy) * sc, ry + (dx * sy + dz * cy) * sc]; };
  for (const w of S.weapons) if (w.vis) { octx.beginPath(); octx.arc(rx, ry, w.vis.r * sc, 0, TAU); octx.strokeStyle = WEAPONS[w.id].col; octx.globalAlpha = .8; octx.stroke(); octx.globalAlpha = 1; }
  for (const p of PATCH) { const [x, y] = toR(p.x, p.z); octx.fillStyle = 'rgba(255,138,61,.5)'; octx.fillRect(x - 2, y - 2, 4, 4); }
  for (const w of S.weapons) if (w.pos && WEAPONS[w.id].kind === 'orbit') for (let j = 0; j < w.pos.length; j += 2) { const [x, y] = toR(w.pos[j], w.pos[j + 1]); octx.fillStyle = '#ff9ad5'; octx.fillRect(x - 2.5, y - 2.5, 5, 5); }
  const rcut = 28 * 28; for (let i = 0; i < E.n; i++) { const ddx = E.x[i] - S.px, ddz = E.z[i] - S.pz; if (ddx * ddx + ddz * ddz > rcut) continue; const [x, y] = toR(E.x[i], E.z[i]); if ((x - rx) ** 2 + (y - ry) ** 2 > (rs / 2) ** 2) continue; octx.fillStyle = ET[E.type[i]].boss ? '#ffd23f' : '#ff4d8d'; const s = ET[E.type[i]].boss ? 6 : 2.2; octx.fillRect(x - s / 2, y - s / 2, s, s); }
  octx.restore(); octx.fillStyle = '#fff'; octx.beginPath(); octx.moveTo(rx, ry - 6); octx.lineTo(rx - 4, ry + 4); octx.lineTo(rx + 4, ry + 4); octx.fill();
  if (S.fence) { const f = S.fence; octx.save(); octx.beginPath(); octx.arc(rx, ry, rs / 2, 0, TAU); octx.clip(); const [x, y] = toR(f.x, f.z); octx.beginPath(); octx.arc(x, y, f.r * sc, 0, TAU); octx.strokeStyle = '#ff3d6e'; octx.lineWidth = 2; octx.stroke(); octx.restore(); }
}

/* ================= run lifecycle & screens ================= */
const SCR = ['bestiary', 'menu', 'gear', 'shop', 'levelup', 'pause', 'revive', 'result'];
function show(id) { for (const s of SCR) $(s).classList.toggle('hidden', s !== id); }
function hideAll() { for (const s of SCR) $(s).classList.add('hidden'); }
const tierStyle = t => 'border-color:' + TIERS[t].col + ';box-shadow:0 0 ' + (t * 4) + 'px ' + TIERS[t].col;
function itemHtml(it, extra = '') { const d = WEAPONS[it.w]; return '<div class="gi ' + extra + '" data-id="' + it.id + '" style="' + tierStyle(it.t) + '">' + iconTile('w', it.w, { cls: 'big' }) + d.name + '<br><span style="color:' + TIERS[it.t].col + '">' + TIERS[it.t].name + '</span></div>'; }
function menuScreen() {
  const d = Meta.d, eq = Meta.equipped(); show('menu'); S.mode = 'menu';
  $('menu').innerHTML = '<h1>PLASTIC<br><span>SWARM</span></h1><div class="sub">Toy-box survival shooter. Aim, shoot, collect, grow stronger. Survive 10 minutes.</div>' +
    '<div class="gold">Gold ' + d.gold + '  |  Chests ' + d.chests + '  |  Best ' + Math.floor(d.best.t / 60) + ':' + String(Math.floor(d.best.t % 60)).padStart(2, '0') + '</div>' +
    '<div class="row"><button id="bPlay">PLAY</button><button class="b2" id="bGear">Gear' + (d.chests ? ' (' + d.chests + ' chests)' : '') + '</button><button class="b3" id="bShop">Shop</button><button class="b2" id="bDex">Bestiary</button><button class="b2" id="bMute">Sound: ' + (Snd.muted ? 'OFF' : 'ON') + '</button>' + (TOUCH && FS_OK ? '<button class="b2" id="bFs">Fullscreen</button>' : '') + '</div>' +
    '<div class="sub">Start weapon: <b style="color:' + (eq ? TIERS[eq.t].col : '#fff') + '">' + (eq ? TIERS[eq.t].name + ' ' + WEAPONS[eq.w].name : 'none') + '</b></div>' +
    '<div class="sub">' + (TOUCH ? 'Left thumb: move. Right thumb: look. Manual: hold FIRE. Auto: it shoots by itself. Buttons: skills.' : 'WASD move | Mouse aim | HOLD left click = fire (manual) or AUTO fire | F switches | Q / E skills | Esc pause | M mute') + '</div>' + optHtml('o');
  optBind('o', menuScreen);
  $('bPlay').onclick = () => { Snd.init(); Snd.play('click'); startRun(); }; $('bGear').onclick = () => { Snd.init(); Snd.play('click'); gearScreen(); }; $('bShop').onclick = () => { Snd.init(); Snd.play('click'); shopScreen(); };
  $('bDex').onclick = () => { Snd.init(); Snd.play('click'); bestiaryScreen(); };
  $('bMute').onclick = () => { Snd.init(); Snd.setMuted(!Snd.muted); menuScreen(); }; if ($('bFs')) $('bFs').onclick = () => { Snd.init(); toggleFs(); };
}

const DEXIMG = {};
function dexPreview(t) {
  if (DEXIMG[t]) return DEXIMG[t];
  const d = ET[t], N = 160, rt = new THREE.WebGLRenderTarget(N, N), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x9a7fe0, 2.4)); const dl = new THREE.DirectionalLight(0xfff2dd, 1.5); dl.position.set(.5, 1, .8); sc.add(dl);
  const g = new THREE.Group(), w = d.r * 2, fly = 0; const m = new THREE.Mesh(egOf(t), TOON), o = new THREE.Mesh(egOf(t), OUTL); m.scale.set(w, d.h, w); o.scale.copy(m.scale); g.add(m, o); g.rotation.y = .5; sc.add(g);
  const A = ACC[d.id]; if (A) for (const a of A) { const ag = new THREE.Mesh(accGeoOf(a.k), TOON), ao = new THREE.Mesh(accGeoOf(a.k), OUTL), sz = a.sz * w; ag.scale.setScalar(sz); ao.scale.setScalar(sz); ag.position.set(a.off[0] * w, a.off[1] * d.h, a.off[2] * w); ao.position.copy(ag.position); g.add(ag, ao); }
  const R = Math.max(d.h, w) * 1.05 + (d.fly ? 0 : 0), hy = d.h * .5; cam.position.set(0, hy + R * .15, R * 3.1); cam.lookAt(0, hy, 0);
  const bg = scene.background, fg = scene.fog; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.render(sc, cam); renderer.setRenderTarget(null);
  const px = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); rt.dispose();
  const c = document.createElement('canvas'); c.width = c.height = N; const cx = c.getContext('2d'), im = cx.createImageData(N, N);
  for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); cx.putImageData(im, 0, 0);
  return DEXIMG[t] = c.toDataURL();
}
function bestiaryScreen() {
  show('bestiary'); const seen = Meta.d.seen, n = ET.filter(e => seen[e.id]).length; let h = '<h2>Bestiary ' + n + ' / ' + ET.length + '</h2><div class="sub">Meet an enemy in a run to unlock its entry.</div><div class="grid dex">';
  ET.forEach((e, t) => { const k = seen[e.id]; h += '<div class="gi dexi' + (k ? '' : ' lock') + '" style="border-color:' + (k ? e.col : '#555') + '"><img src="' + (k ? dexPreview(t) : dexPreview(t)) + '"' + (k ? '' : ' style="filter:brightness(0)"') + '><b>' + (k ? e.name : '???') + '</b><small>' + (k ? e.role + '<br>' + e.tip : 'Not met yet') + '</small></div>'; });
  $('bestiary').innerHTML = h + '</div><button class="b2" id="dBack">Back</button>'; $('dBack').onclick = () => { Snd.play('click'); menuScreen(); };
}
function pauseGame2() { S.mode = 'play'; pauseGame(); }
let gearSel = 0;
let gearMsg = '';
function gearScreen(glowId) {
  show('gear'); const d = Meta.d; if (!d.items.find(i => i.id === gearSel)) gearSel = d.eq;
  const items = d.items.slice().sort((a, b) => b.t - a.t || a.w.localeCompare(b.w) || a.id - b.id), sel = d.items.find(i => i.id === gearSel);
  let det = '<div class="sub">Pick a weapon</div>';
  if (sel) { const w = WEAPONS[sel.w], can = Meta.canMerge(sel.w, sel.t), n = Meta.count(sel.w, sel.t); det = '<div id="mergeTarget" style="min-width:230px"><b style="color:' + TIERS[sel.t].col + '">' + TIERS[sel.t].name + ' ' + w.name + '</b><div class="sub">' + TIERS[sel.t].note + '<br>' + w.desc + '<br>Same weapon + tier owned: ' + n + (sel.t < GEAR.maxTier ? ' / ' + GEAR.mergeCount + ' to merge' : ' (max tier)') + '</div></div><div class="row"><button id="gEq"' + (d.eq === sel.id ? ' disabled' : '') + '>' + (d.eq === sel.id ? 'Equipped' : 'Equip') + '</button><button class="b3" id="gMerge"' + (can ? '' : ' disabled') + '>Merge 3</button></div>'; }
  $('gear').innerHTML = '<h2>Weapon Gear</h2><div class="sub">Merge 3 of the same weapon and tier into the next tier: Common, Fine, Rare, Epic, Legendary. Higher tiers hit harder and unlock special effects.</div><div class="gold">Chests ' + d.chests + '</div>' + (gearMsg ? '<div id="gMsg" class="gmsg">' + gearMsg + '<div class="sub">Tap to close</div></div>' : '') + '<div class="row gbig"><button id="gOpen"' + (d.chests ? '' : ' disabled') + '>Open chest</button>' + (d.chests > 1 ? '<button id="gOpenAll">Open all (' + d.chests + ')</button>' : '') + (Meta.anyMerge() ? '<button class="b3" id="gMergeAll">Merge all</button>' : '') + '<button class="b3" id="gAd">Watch ad: +1 chest</button></div><div class="grid" id="ggrid">' + items.map(it => itemHtml(it, (it.id === gearSel ? 'sel ' : '') + (it.id === d.eq ? 'eq ' : '') + (it.id === glowId ? 'glow' : ''))).join('') + '</div>' + det + '<button class="b2" id="gBack">Back</button>';
  $('ggrid').onclick = e => { const el = e.target.closest('.gi'); if (el) { gearSel = +el.dataset.id; Snd.play('click'); gearScreen(); } };
  if ($('gEq')) $('gEq').onclick = () => { d.eq = sel.id; Meta.save(); Snd.play('chest'); gearScreen(); };
  if ($('gMerge')) $('gMerge').onclick = () => { const used = items.filter(i => i.w === sel.w && i.t === sel.t).sort((a, b) => (a.id === d.eq) - (b.id === d.eq)).slice(0, GEAR.mergeCount); const tg = $('mergeTarget').getBoundingClientRect(); Snd.play('merge');
    used.forEach(u => { const el = $('ggrid').querySelector('[data-id="' + u.id + '"]'); if (el) { const r = el.getBoundingClientRect(); el.style.setProperty('--dx', (tg.left + tg.width / 2 - r.left - r.width / 2) + 'px'); el.style.setProperty('--dy', (tg.top - r.top) + 'px'); el.classList.add('fly'); } });
    setTimeout(() => { const res = Meta.merge(sel.w, sel.t); if (res) { gearSel = res.made.id; gearScreen(res.made.id); Snd.play('level'); } }, 900); $('gMerge').disabled = true; };
  if ($('gMsg')) $('gMsg').onclick = () => { gearMsg = ''; gearScreen(); };
  if ($('gOpenAll')) $('gOpenAll').onclick = () => { const got = Meta.openAll(); if (!got.length) return; Snd.play('chest'); got.sort((a, b) => b.t - a.t); gearSel = got[0].id;
    const cnt = {}; got.forEach(i => { const k = i.w + ':' + i.t; cnt[k] = (cnt[k] || 0) + 1; });
    gearMsg = '<h2>' + got.length + ' chests opened</h2><div class="row gmini">' + got.map((it, i) => itemHtml(it, 'glow').replace('<div class="gi', '<div style="animation-delay:' + Math.min(i * 0.06, 1.2) + 's" class="gi')).join('') + '</div>'; gearScreen(); };
  if ($('gMergeAll')) $('gMergeAll').onclick = () => { const before = Meta.d.items.length; const r = Meta.mergeAll(); if (!r.n) return; Snd.play('level');
    const lines = Object.keys(r.log).map(k => { const [w, t] = k.split(':'); return '<div>' + r.log[k] + 'x ' + TIERS[+t].name + ' ' + WEAPONS[w].name + ' &rarr; ' + TIERS[+t + 1].name + '</div>'; }).join('');
    const eq = Meta.equipped(); gearSel = eq ? eq.id : gearSel;
    gearMsg = '<h2>' + r.n + ' merges done</h2><div class="sub">' + lines + '</div><div class="sub">' + before + ' &rarr; ' + Meta.d.items.length + ' items. Equipped: <b>' + (eq ? TIERS[eq.t].name + ' ' + WEAPONS[eq.w].name : 'none') + '</b></div>'; gearScreen(); };
  $('gOpen').onclick = () => { const it = Meta.openChest(); if (it) { Snd.play('chest'); gearSel = it.id; gearScreen(it.id); } };
  $('gAd').onclick = () => Platform.showRewarded(ok => { if (ok) { Meta.d.chests++; Meta.save(); gearScreen(); } });
  $('gBack').onclick = () => { Snd.play('click'); menuScreen(); };
}
function shopScreen() {
  show('shop'); const d = Meta.d;
  $('shop').innerHTML = '<h2>Shop</h2><div class="gold">Gold ' + d.gold + '</div>' + Object.keys(SHOP).map(k => { const lv = Meta.shopLevel(k), c = SHOP[k].cost[lv]; return '<div class="shop">' + iconTile('s', k, { cls: 'big sm' }) + '<div style="flex:1"><b>' + SHOP[k].name + '</b>  Lv ' + lv + '/' + SHOP[k].cost.length + '<br><small>' + SHOP[k].per + '</small></div><button data-k="' + k + '"' + (c == null || d.gold < c ? ' disabled' : '') + '>' + (c == null ? 'MAX' : c + ' gold') + '</button></div>'; }).join('') + '<button class="b2" id="sBack">Back</button>';
  $('shop').onclick = e => { const b = e.target.closest('button[data-k]'); if (b && Meta.buy(b.dataset.k)) { Snd.play('chest'); shopScreen(); } };
  $('sBack').onclick = () => { Snd.play('click'); menuScreen(); };
}
function resetRun() {
  E.n = 0; B.n = 0; G_.n = 0; PT.n = 0; PT.i = 0; PT.life.fill(0); for (const L of [ROCK, BALLS, DISCS, BEAMS, PATCH, EB, NUMS, CHESTS, TURR, BOMBS, GLUE, FXS, FXR, FXD]) L.length = 0;
  Object.assign(S, { pw: 1, t: 0, kills: 0, gold: 0, lv: 1, xp: 0, xpNeed: needFor(1), pend: 0, lvWait: 0, px: 0, pz: 0, yaw: 0, pitch: -.12, pvx: 0, pvz: 0, inv: 1, dashT: 0, shake: 0, weapons: [], passives: {}, actives: [{ id: 'dash', lv: 1, cd: 0 }], revived: false, fence: null, bossesAlive: 0, evs: {}, spAcc: 0, slowT: 0, tf: 1, victory: false, chestsRun: 0, flashHP: 0, hitMark: 0, streak: 0, cards: [] });
  recomputeP(); S.hp = S.maxhp; const eq = Meta.equipped(); addWeapon(eq ? eq.w : 'pistol', eq ? TIER_FX[eq.t] : null); refreshHud(); hudCache = {};
}
function startRun() {
  resetRun(); hideAll(); $('hud').classList.remove('hidden'); S.mode = 'play'; Platform.gameplayStart(); Snd.startMusic(); $('banner').classList.remove('on');
  if (!TOUCH && !G.noLock) canvas.requestPointerLock && canvas.requestPointerLock(); banner('Survive 10:00!', 2.2);
  $('stick').style.display = 'none'; if (TOUCH) { const h = $('thint'); h.classList.remove('hidden'); setTimeout(() => h.classList.add('hidden'), 9000); }
}
function onDeath() {
  S.mode = 'dead'; Platform.gameplayStop(); Snd.play('lose'); if (document.pointerLockElement) document.exitPointerLock(); shake(1);
  if (!S.revived) { show('revive'); $('revive').innerHTML = '<h2>You fell!</h2><div class="sub">Survived ' + fmt(S.t) + '  |  KOs ' + S.kills + '</div><div class="row"><button id="rvAd">Watch ad: Revive</button><button class="b2" id="rvNo">Give up</button></div>'; $('rvAd').onclick = () => Platform.showRewarded(ok => { if (ok) revive(); }); $('rvNo').onclick = () => endRun(false); }
  else endRun(false);
}
function revive() { S.revived = true; S.hp = S.maxhp * .6; S.inv = 2.5; explode(S.px, S.pz, 12, 400, 18, [.5, 1, 1]); for (let i = EB.length - 1; i >= 0; i--) rm(EB, i); hideAll(); resumePlay(true); banner('REVIVED!', 1.5); }
function onVictory() {
  S.mode = 'victory'; S.endT = 3; S.victory = true; Snd.play('win'); banner('YOU SURVIVED!', 3); Platform.happyTime();
  for (let i = 0; i < E.n; i++) E.hp[i] = -1; cleanup(); explode(S.px, S.pz, 20, 0, 0, [1, 1, .6]); S.fence = null;
}
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
let resultState = null;
function endRun(win) {
  S.mode = 'result'; Platform.gameplayStop(); Snd.stopMusic(); if (document.pointerLockElement) document.exitPointerLock(); $('hud').classList.add('hidden');
  const gold = Math.floor((S.gold + S.t * GEAR.goldPerSecond) * P.xp), chests = GEAR.chestsPerRun.base + Math.floor(S.t * GEAR.chestsPerRun.perMinuteSurvived / 60) + (win ? GEAR.chestsPerRun.victoryBonus : 0);
  const d = Meta.d; d.gold += gold; d.chests += chests; d.runs++; if (S.t > d.best.t) d.best.t = S.t; if (S.kills > d.best.k) d.best.k = S.kills; Meta.save();
  resultState = { win, gold, chests, doubled: false, extra: false, opened: [] }; resultScreen();
}
function resultScreen() {
  const r = resultState; show('result'); const d = Meta.d;
  $('result').innerHTML = '<h1 style="font-size:clamp(30px,6vw,56px)">' + (r.win ? 'VICTORY!' : 'DEFEATED') + '</h1><div class="sub">Time ' + fmt(S.t) + '  |  KOs ' + S.kills + '  |  Level ' + S.lv + '</div><div class="gold">Gold +' + r.gold + (r.doubled ? ' (x2)' : '') + '  |  Chests +' + r.chests + (r.extra ? ' +1' : '') + '</div>' +
    '<div class="row"><button class="b3" id="rDouble"' + (r.doubled ? ' disabled' : '') + '>Watch ad: Gold x2</button><button class="b3" id="rChest"' + (r.extra ? ' disabled' : '') + '>Watch ad: +1 chest</button><button id="rOpen"' + (d.chests ? '' : ' disabled') + '>Open chest (' + d.chests + ')</button></div>' +
    '<div class="row" id="rItems">' + r.opened.map((it, i) => itemHtml(it, i === r.opened.length - 1 ? 'glow' : '')).join('') + '</div><div class="row"><button id="rRetry">Retry</button><button class="b2" id="rGear">Gear</button><button class="b2" id="rMenu">Menu</button></div>';
  $('rDouble').onclick = () => Platform.showRewarded(ok => { if (ok) { d.gold += r.gold; r.doubled = true; Meta.save(); resultScreen(); } });
  $('rChest').onclick = () => Platform.showRewarded(ok => { if (ok) { d.chests++; r.extra = true; Meta.save(); resultScreen(); } });
  $('rOpen').onclick = () => { const it = Meta.openChest(); if (it) { r.opened.push(it); Snd.play('chest'); resultScreen(); } };
  const leave = fn => () => { Platform.showMidgame(fn); };
  $('rRetry').onclick = leave(startRun); $('rMenu').onclick = leave(menuScreen); $('rGear').onclick = leave(() => gearScreen());
}
function setFire(m) { OPT.fire = m; S.auto = m === 'auto'; saveOpt(); updFireUi(); }
function updFireUi() { const l = $('firemode'); if (l) l.textContent = 'FIRE: ' + (S.auto ? 'AUTO' : 'MANUAL') + (TOUCH ? '' : ' (F)'); const b = $('firebtn'); if (b) b.style.display = TOUCH && !S.auto ? 'flex' : 'none'; }
const qName = () => OPT.q === 'auto' ? 'AUTO (' + qLevel().toUpperCase() + ')' : OPT.q.toUpperCase();
const optHtml = p => '<div class="row"><button class="b2" id="' + p + 'Qual">Quality: ' + qName() + '</button><button class="b2" id="' + p + 'Fire">Fire: ' + (S.auto ? 'AUTO' : 'MANUAL') + '</button><button class="b2" id="' + p + 'Calm">Screen shake: ' + (OPT.calm ? 'OFF' : 'ON') + '</button><button class="b2" id="' + p + 'Fps">Show FPS: ' + (OPT.fps ? 'ON' : 'OFF') + '</button></div>';
function optBind(p, redraw) { $(p + 'Qual').onclick = () => { Snd.play('click'); OPT.q = { auto: 'high', high: 'low', low: 'lowest', lowest: 'auto' }[OPT.q]; autoDrop = false; DRS = 1; saveOpt();
    if (isMob(OPT.q) !== MOB) { if (S.mode === 'menu') { location.replace(location.pathname + (OPT.fps ? '?fps=1' : '')); return; } banner('Applies on next launch', 2); } else applyQuality(); redraw(); };
  $(p + 'Fps').onclick = () => { Snd.play('click'); OPT.fps = !OPT.fps; saveOpt(); fpsShow(); redraw(); }; $(p + 'Fire').onclick = () => { Snd.play('click'); setFire(S.auto ? 'manual' : 'auto'); redraw(); }; $(p + 'Calm').onclick = () => { Snd.play('click'); OPT.calm = !OPT.calm; saveOpt(); redraw(); }; }
function pauseGame() { if (S.mode !== 'play') return; S.mode = 'paused'; Platform.gameplayStop(); show('pause'); $('pause').innerHTML = '<h2>Paused</h2><div class="row"><button id="pResume">Resume</button><button class="b2" id="pQuit">End run</button>' + (TOUCH && FS_OK ? '<button class="b2" id="pFs">Fullscreen</button>' : '') + '</div>' + optHtml('p') + '<div class="sub">' + (TOUCH ? '' : 'F = switch fire mode  |  Sound (M)') + '</div>'; optBind('p', pauseGame2); $('pResume').onclick = () => { hideAll(); resumePlay(true); }; $('pQuit').onclick = () => { hideAll(); endRun(false); }; if ($('pFs')) $('pFs').onclick = toggleFs; }

/* ================= input ================= */
const stick = { on: false, x: 0, y: 0, id: -1, cx: 0, cy: 0 }, look = { active: false, id: -1, lx: 0, ly: 0 };
window.addEventListener('keydown', e => {
  KEYS[e.code] = true; if (e.repeat) return; Snd.init();
  if (S.mode === 'levelup') { if (e.code === 'Digit1') pickCard(0); else if (e.code === 'Digit2') pickCard(1); else if (e.code === 'Digit3') pickCard(2); return; }
  if (S.mode === 'play') { if (e.code === 'KeyQ' || e.code === 'Space') useActive(0); else if (e.code === 'KeyE') useActive(1); else if (e.code === 'KeyF') setFire(S.auto ? 'manual' : 'auto'); else if (e.code === 'KeyP') pauseGame(); if (e.code === 'Space') e.preventDefault(); }
  if (e.code === 'KeyM') { Snd.setMuted(!Snd.muted); if (S.mode === 'menu') menuScreen(); }
});
window.addEventListener('keyup', e => { KEYS[e.code] = false; });
canvas.addEventListener('mousedown', e => { Snd.init(); if (S.mode === 'play') { S.mouse = true; if (!TOUCH && !document.pointerLockElement && !G.noLock) canvas.requestPointerLock && canvas.requestPointerLock(); } });
window.addEventListener('mouseup', () => { S.mouse = false; });
window.addEventListener('mousemove', e => { if (S.mode === 'play' && !TOUCH && document.pointerLockElement) { S.yaw -= e.movementX * .0023; S.pitch = Math.max(-.5, Math.min(.35, S.pitch - e.movementY * .0023)); } });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) S.hadLock = true; else if (S.mode === 'play' && S.hadLock) pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') pauseGame(); });
window.addEventListener('contextmenu', e => e.preventDefault());
/* ---- audio unlock (iOS / Android need a real gesture: first touch-end / click anywhere) ---- */
['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, () => Snd.init(), { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) Snd.init(); });
const FS_OK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && document.fullscreenEnabled !== false;
const inFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFs() { try { if (inFs()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { const e = document.documentElement; const r = (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => { }); } } catch (e) { } }
document.addEventListener('fullscreenchange', () => { setTimeout(resize, 150); });
if (TOUCH) {
  window.addEventListener('gesturestart', e => e.preventDefault()); window.addEventListener('dblclick', e => e.preventDefault());
  const stk = $('stick'), knob = $('stickk'), hint = $('thint');
  const UI = '#acts,#firebtn,#pbtn,#firemode,#fsbtn';
  const resetTouch = () => { if (stick.on) { stick.on = false; stick.id = -1; stick.x = stick.y = 0; stk.style.display = knob.style.display = 'none'; } look.active = false; look.id = -1; S.fireBtn = false; $('firebtn').classList.remove('on'); };
  const used = () => { if (hint && !hint.classList.contains('hidden')) hint.classList.add('hidden'); };
  window.addEventListener('touchstart', e => { if (S.mode !== 'play') return; for (const t of e.changedTouches) { if (t.target.closest && t.target.closest(UI)) continue;
      if (t.clientX < W * .5 && !stick.on) { used(); stick.on = true; stick.id = t.identifier; stick.cx = t.clientX; stick.cy = t.clientY; stick.x = stick.y = 0; stk.style.display = knob.style.display = 'block'; stk.style.transform = 'translate(' + (t.clientX - 60) + 'px,' + (t.clientY - 60) + 'px)'; knob.style.transform = 'translate(' + (t.clientX - 28) + 'px,' + (t.clientY - 28) + 'px)'; }
      else if (t.clientX >= W * .5 && !look.active) { used(); look.active = true; look.id = t.identifier; look.lx = t.clientX; look.ly = t.clientY; } } }, { passive: true });
  window.addEventListener('touchmove', e => { if (S.mode === 'play' && e.cancelable) e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === stick.id) { let dx = t.clientX - stick.cx, dy = t.clientY - stick.cy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } stick.x = dx / m; stick.y = dy / m; knob.style.transform = 'translate(' + (stick.cx + dx - 28) + 'px,' + (stick.cy + dy - 28) + 'px)'; } else if (t.identifier === look.id) { S.yaw -= (t.clientX - look.lx) * .0065; S.pitch = Math.max(-.5, Math.min(.35, S.pitch - (t.clientY - look.ly) * .0045)); look.lx = t.clientX; look.ly = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === stick.id) { stick.on = false; stick.id = -1; stick.x = stick.y = 0; stk.style.display = knob.style.display = 'none'; } if (t.identifier === look.id) { look.active = false; look.id = -1; } } };
  window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
  const fb = $('firebtn'); const fon = v => e => { e.preventDefault(); e.stopPropagation(); S.fireBtn = v; fb.classList.toggle('on', v); };
  fb.addEventListener('touchstart', fon(true), { passive: false }); fb.addEventListener('touchend', fon(false), { passive: false }); fb.addEventListener('touchcancel', fon(false), { passive: false });
  const fm = $('firemode'); fm.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); Snd.play('click'); setFire(S.auto ? 'manual' : 'auto'); }, { passive: false });
  const pb = document.createElement('div'); pb.textContent = 'II'; pb.id = 'pbtn'; pb.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); pauseGame(); }, { passive: false }); pb.style.display = 'none'; document.body.appendChild(pb);
  let pbS = 0; setInterval(() => { const on = S.mode === 'play'; if (on !== !!pbS) { pbS = on ? 1 : 0; pb.style.display = on ? 'block' : 'none'; } if (!on && (stick.on || look.active || S.fireBtn)) resetTouch(); }, 200);
}

/* ================= main loop / debug ================= */
const G = window.G = { scene, renderer, setPR(v) { DRS = v; resize(); }, S, E, P, B, bot: false, noLock: false, stats: { upd: 0, n: 0, fps: 60 }, ET, WEAPONS,
  sim(sec, dt = 1 / 30) { const t0 = performance.now(); let steps = 0; const end = S.t + sec; while (S.t < end && (S.mode === 'play' || S.mode === 'levelup')) { if (S.mode === 'levelup') { botPick(); continue; } update(dt); steps++; if (S.mode === 'victory') break; } G.stats.upd = (performance.now() - t0) / Math.max(1, steps); return { steps, ms: G.stats.upd }; },
  pick(i) { pickCard(i); }, openCards, start: startRun, useActive, spawn(t, n) { for (let i = 0; i < n; i++) { const [x, z] = spawnPos(); spawnEnemy(t, x, z); } }, setT(t) { S.t = t; }, giveW(id, lv = 5) { let w = S.weapons.find(x => x.id === id); if (!w) w = addWeapon(id); w.lv = lv; refreshHud(); }, giveP(id, lv = 3) { S.passives[id] = lv; recomputeP(); refreshHud(); }, evolveAll() { S.weapons.forEach(w => { w.lv = 5; S.passives[WEAPONS[w.id].pair] = 3; }); recomputeP(); S.weapons.forEach(w => { if (canEvo(w)) evolve(w); }); }, endRun, shot: { prep() { } } };
/* ---- quality control: Auto starts at the device tier and adjusts render resolution live ---- */
function applyQuality() {
  const pl = QS.propLo; QS = QSET[qLevel()];
  for (const T of TOONS) T.o.visible = QS.outline && T.m.count > 0;
  if (QS.propLo !== propLo) buildProps(QS.propLo);
  for (const T of TOONS) T.o.visible = QS.outline && T.m.count > 0;
  if (PT.i >= QS.pcap) PT.i = 0;
  resize();
}
const AD = { slow: 0, fast: 0, wait: 8, lastUp: -99, tt: 0 };
function adapt(dt) {
  if ((OPT.q !== 'auto' && !MOB) || G.noAdapt || S.mode !== 'play' || document.hidden) { AD.slow = AD.fast = 0; return; }
  AD.tt += dt; if (S.t < 4 || dt > (MOB ? .2 : .045)) return;
  const TS = MOB ? 41 : 23, TF = MOB ? 35.5 : 18.5, FL = MOB ? .75 : .6; /* mobile: frames are capped at 33 ms, so "slow" means the frame interval grows past that */
  if (ema > TS) { AD.fast = 0; AD.slow += dt; if (AD.slow > 1.2) { AD.slow = 0; if (AD.tt - AD.lastUp < 12) AD.wait = Math.min(60, AD.wait * 2);
      if (DRS > FL + .02) { DRS = Math.max(FL, DRS - .12); ema = MOB ? 33 : 16; resize(); } else if (!MOB && !autoDrop && qLevel() === 'high') { autoDrop = true; DRS = .85; ema = 16; applyQuality(); } } }
  else if (ema < TF) { AD.slow = 0; AD.fast += dt; if (AD.fast > AD.wait && DRS < 1) { AD.fast = 0; DRS = Math.min(1, DRS + .08); AD.lastUp = AD.tt; resize(); } }
  else { AD.slow = AD.fast = 0; }
}
let last = performance.now(), ema = 16, accT = 0, slow60 = 0;
/* FPS / timing meter (menu option "Show FPS" or ?fps=1): fps, frame ms, JS update ms, render ms (gl submit), enemies, render scale, quality, draw calls, triangles */
const PM = { n: 0, t0: performance.now(), upd: 0, rnd: 0, gl: 0, el: null };
G.perf = { fps: 0, frameMs: 0, updMs: 0, rndMs: 0, glMs: 0, calls: 0, tris: 0 };
function fpsShow() { PM.el = PM.el || $('fpsdbg'); PM.el.classList.toggle('hidden', !OPT.fps); }
function perfTick(now, u, r) {
  PM.n++; PM.upd += u; PM.rnd += r; PM.gl += G._rr || 0; const el = now - PM.t0; if (el < 500) return;
  const n = PM.n, P_ = G.perf, inf = renderer.info.render; P_.fps = n / el * 1000; P_.frameMs = el / n; P_.updMs = PM.upd / n; P_.rndMs = PM.rnd / n; P_.glMs = PM.gl / n; P_.calls = inf.calls; P_.tris = inf.triangles;
  if (OPT.fps) PM.el.textContent = 'fps ' + P_.fps.toFixed(0) + '  frame ' + P_.frameMs.toFixed(1) + 'ms\nupdate ' + P_.updMs.toFixed(1) + 'ms  render ' + P_.rndMs.toFixed(1) + 'ms (gl ' + P_.glMs.toFixed(1) + ')\nenemies ' + E.n + '  scale ' + PR.toFixed(2) + '\n' + qName() + '  calls ' + P_.calls + '  tris ' + (P_.tris / 1000).toFixed(0) + 'k';
  PM.n = 0; PM.upd = PM.rnd = PM.gl = 0; PM.t0 = now;
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; } /* tab hidden: no simulation, no rendering */
  const live = S.mode === 'play' || S.mode === 'victory' || S.mode === 'dead';
  if (MOB && now - last < (live ? (M60 ? 13 : 30) : 95)) return; /* mobile: 30 fps cap while playing, ~10 fps behind menus / card screens */
  const _p0 = performance.now(); let dt = Math.min(MOB ? .1 : .05, (now - last) / 1000); last = now; ema += (dt * 1000 - ema) * .05; G.stats.fps = 1000 / ema;
  if (S.mode === 'menu') S.time += dt;
  if (S.mode === 'play') {
    if (MOB) { accT += dt; let n = 0; /* fixed 30 Hz simulation: game speed stays correct whatever the frame rate; at most 3 catch-up steps */ const mx = M60 ? 5 : 3; while (accT >= MOBSTEP - .002 && n < mx) { update(MOBSTEP); accT -= MOBSTEP; n++; } if (n === mx) accT = 0; if (M60 && S.t > 3) { if (ema > 25) { if ((slow60 += dt) > 2.5) { M60 = false; MOBSTEP = 1 / 30; ema = 33; accT = 0; } } else slow60 = Math.max(0, slow60 - dt); } }
    else if (S.ts > 1) for (let k = 0; k < S.ts; k++) update(dt); else update(dt);
    hudTick();
  }
  else if (S.mode === 'victory') { S.time += dt; updateMisc(dt); S.endT -= dt; if (S.endT <= 0) endRun(true); }
  else if (S.mode !== 'menu') { S.time += dt * .2; }
  if (S.mode !== 'play') accT = 0;
  if (S.mode === 'levelup' && G.bot) botPick();
  adapt(dt);
  const _p1 = performance.now(); Snd.musicTick(); render(dt);
  const _p2 = performance.now(); perfTick(now, _p1 - _p0, _p2 - _p1);
  if (G.prof) { const q = G.prof; q.f++; q.upd += _p1 - _p0; q.ren += _p2 - _p1; q.rr += G._rr || 0; }
}
resize(); fpsShow(); if (MOB) Snd.cap = 5; Meta.load(); Platform.init(() => { menuScreen(); requestAnimationFrame(frame); });

G.spr = SPR; G.refresh = refreshHud; G.seenAll = () => { for (const e of ET) Meta.d.seen[e.id] = 1; };
G.dex = bestiaryScreen; G.dexImg = dexPreview;
