/* PLASTIC SWARM - first-person viewmodels, one toy per main gun. Barrel points -z.
 * body parts are '#ffffff' (tinted by the weapon colour at runtime), acc parts keep their own colour. */
import * as THREE from '../vendor/three.module.min.js';
import { sp, cap, tor, cyl, cone, rbox, mkGeo } from './toys.js';
import { mix } from './icons.js';
const PI = Math.PI, W = '#ffffff', GOLD = '#ffd23f', DARK = '#2b1d4f', RED = '#ff4d6d';
const part = (g, c, x, y, z, sx, sy, sz, rot) => ({ g, c, p: [x, y, z], s: [sx, sy, sz], r: rot || [0, 0, 0] });
const TRI = new THREE.CylinderGeometry(1, 1, 1, 3), OCT = new THREE.OctahedronGeometry(1, 0);
const tri = (c, x, y, z, r, len, rot) => part(TRI, c, x, y, z, r, len, r, rot || [PI / 2, 0, 0]);
const gem = (c, x, y, z, rx, ry, rz) => part(OCT, c, x, y, z, rx, ry, rz);
const ring = (c, x, y, z, R, t) => tor(c, x, y, z, R, t, [0, 0, 0]);

function pistol(lv, evo, col) {
  const n = evo ? 5 : [1, 1, 2, 2, 3][lv - 1], body = [], acc = [];
  const pos = evo ? [[-.075, .095], [0, .095], [.075, .095], [-.04, .005], [.04, .005]] : n === 1 ? [[0, .04]] : n === 2 ? [[-.05, .04], [.05, .04]] : [[-.055, .015], [.055, .015], [0, .1]];
  const wd = n === 1 ? .13 : n === 2 ? .2 : evo ? .27 : .22, ht = evo ? .22 : n === 3 ? .2 : .13;
  body.push(rbox(W, 0, evo ? .05 : n === 3 ? .06 : .035, -.17, wd, ht, .4, null, .25), cap(W, 0, -.15, .02, .05, .13, [.3, 0, 0]));
  for (const [x, y] of pos) { acc.push(cyl('#ffffff', x, y, -.43, .05, .24, [PI / 2, 0, 0]), tor(DARK, x, y, -.545, .05, .014, [0, 0, 0]), sp(RED, x, y, -.56, .055, .055, .05)); }
  acc.push(rbox(DARK, 0, (evo ? .16 : n === 3 ? .13 : .088), -.18, .035, .02, .36, null, .3), sp(RED, 0, (evo ? .185 : n === 3 ? .16 : .115), -.02, .028));
  acc.push(tor('#ffffff', 0, -.045, -.02, .05, .014, [0, PI / 2, 0], [1, 1.3, 1]), sp('#ffffff', 0, (evo ? .17 : n === 3 ? .17 : .1), -.02, .022), cap(DARK, 0, -.07, -.03, .014, .04, [.2, 0, 0]));
  if (evo) acc.push(ring(GOLD, 0, .05, -.3, .13, .02), ring(GOLD, 0, .05, -.1, .13, .02), sp(GOLD, 0, .2, -.2, .035), cap(GOLD, 0, -.07, .06, .02, .06, [.3, 0, 0]));
  return { body, acc, flash: [0, evo ? .055 : .04, -.6] };
}
function shotgun(lv, evo, col) {
  const n = evo ? 3 : lv >= 3 ? 2 : 1, body = [], acc = [], r = n === 1 ? .08 : n === 2 ? .058 : .05;
  const xs = n === 1 ? [0] : n === 2 ? [-.062, .062] : [-.1, 0, .1];
  for (const x of xs) { body.push(cyl(W, x, .02, -.32, r, .5, [PI / 2, 0, 0])); acc.push(tor(evo ? GOLD : '#ffe9c2', x, .02, -.57, r * 1.25, r * .45, [0, 0, 0]), sp(DARK, x, .02, -.58, r * .8, r * .8, .02)); }
  body.push(rbox(W, 0, .0, -.04, n === 1 ? .16 : n === 2 ? .2 : .3, .13, .22, null, .25));
  acc.push(cap('#b5651d', 0, -.04, .17, .06, .1, [.35, 0, 0]), rbox('#b5651d', 0, .0, .13, .1, .13, .16, null, .3), cap(GOLD, 0, -.1, -.3, .05, .1, [0, PI / 2, 0]), tor('#ffffff', 0, -.05, -.07, .045, .013, [0, PI / 2, 0]));
  if (lv >= 5 || evo) acc.push(ring(GOLD, 0, .02, -.2, r * (n > 1 ? 2.1 : 1.1), .015));
  if (evo) acc.push(cone(GOLD, 0, .13, -.3, .035, .09), ring(GOLD, 0, .02, -.45, .17, .016), cone(RED, -.1, .09, -.32, .02, .06), cone(RED, .1, .09, -.32, .02, .06));
  return { body, acc, flash: [0, .02, -.62] };
}
function smg(lv, evo, col) {
  const body = [], acc = [], l2 = mix(col, '#ffffff', .55);
  body.push(rbox(W, 0, 0, -.1, evo ? .16 : .12, evo ? .16 : .13, evo ? .34 : .38, null, .25), rbox(W, 0, -.13, .06, .07, .17, .09, [.25, 0, 0], .3));
  if (!evo) {
    body.push(cyl(W, 0, .02, -.45, .036, .3, [PI / 2, 0, 0]));
    for (let i = 0; i < 1 + lv; i++) acc.push(tor('#ffffff', 0, .02, -.34 - i * .055, .045, .012, [0, 0, 0]));
    acc.push(cyl(GOLD, 0, .1, -.12, .08 + lv * .004, .075, null), sp(RED, 0, .15, -.12, .03), rbox(DARK, 0, -.15, -.1, .06, .17, .075, [.2, 0, 0], .3), sp(l2, 0, .02, -.6, .038));
  } else {
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = Math.cos(a) * .052, y = .02 + Math.sin(a) * .052; body.push(cyl(W, x, y, -.46, .026, .36, [PI / 2, 0, 0])); acc.push(sp(DARK, x, y, -.64, .026, .026, .02)); }
    acc.push(cyl(GOLD, 0, .02, -.46, .02, .3, [PI / 2, 0, 0]), ring(GOLD, 0, .02, -.3, .075, .016), ring(GOLD, 0, .02, -.46, .075, .016), ring(GOLD, 0, .02, -.6, .075, .016),
      cyl(GOLD, 0, .13, -.1, .1, .09, null), sp(RED, 0, .19, -.1, .035), rbox(DARK, 0, -.16, -.08, .08, .17, .09, [.2, 0, 0], .3), sp(GOLD, .09, .1, -.02, .03), sp(GOLD, .11, .06, .02, .03), sp(GOLD, .1, .02, .05, .03));
  }
  return { body, acc, flash: [0, .02, evo ? -.68 : -.63] };
}
function laser(lv, evo, col) {
  const n = evo ? 5 : [1, 1, 2, 2, 3][lv - 1], body = [], acc = [], gl = mix(col, '#ffffff', .6), gl2 = mix(col, '#ffffff', .35);
  body.push(rbox(W, 0, 0, -.1, .13, .12, .34, null, .28), cap(W, 0, -.14, .03, .05, .13, [.3, 0, 0]));
  const xs = n === 1 ? [0] : n === 2 ? [-.05, .05] : n === 3 ? [-.08, 0, .08] : [-.14, -.07, 0, .07, .14];
  xs.forEach((x, i) => { const y = evo ? .035 + (i % 2 ? 0 : .03) - Math.abs(x) * .15 : .03, big = evo ? 1 : 1.2; acc.push(tri(i % 2 ? gl2 : gl, x, y, -.38, .06 * big - (n > 3 ? .008 : 0), .34, [PI / 2, 0, i * .5])); acc.push(gem(W, x, y, -.57, .03, .03, .05)); });
  acc.push(ring(evo ? GOLD : '#ffffff', 0, .03, -.2, .1 + n * .008, .017), sp(gl, 0, .09, -.02, .03), sp(DARK, 0, -.02, -.19, .03));
  if (evo) acc.push(ring(GOLD, 0, .035, -.52, .19, .02), cone(GOLD, 0, .13, -.2, .04, .1), sp(GOLD, -.16, .02, -.2, .03), sp(GOLD, .16, .02, -.2, .03));
  return { body, acc, flash: [0, .035, -.62] };
}
const MAKERS = { pistol, shotgun, smg, laser };
const cache = {};
/* returns { body, acc, flash } geometries (cached per weapon / barrel tier / evo) */
export function gunModel(id, lv, evo, col) {
  const mk = MAKERS[id]; if (!mk) return null;
  const tier = id === 'smg' ? lv : id === 'shotgun' ? (lv >= 5 ? 5 : lv >= 3 ? 3 : 1) : id === 'pistol' ? [1, 1, 3, 3, 5][lv - 1] : [1, 1, 3, 3, 5][lv - 1];
  const key = id + tier + (evo ? 'e' : '');
  if (!cache[key]) { const m = mk(lv, evo, col); cache[key] = { body: mkGeo(m.body), acc: mkGeo(m.acc), flash: m.flash }; }
  return cache[key];
}
