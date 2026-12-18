/* Persistent progress: gold, shop upgrades, weapon gear (merge system). localStorage. */
import { GEAR, TIERS, CATEGORY, SHOP } from './data.js';
const KEY = 'plasticswarm_v1';
const MAINS = Object.keys(CATEGORY).filter(k => CATEGORY[k] === 'main');
let d = null;
function def() { return { gold: 0, up: {}, items: GEAR.startItems.map((s, i) => ({ id: i + 1, w: s.w, t: s.tier })), eq: 1, chests: 0, nid: GEAR.startItems.length + 1, best: { t: 0, k: 0 }, runs: 0, seen: {} }; }
export const Meta = {
  get d() { return d; },
  load() { try { d = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { d = def(); } if (!d.items.find(i => i.id === d.eq)) d.eq = d.items.length ? d.items[0].id : 0; return d; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } },
  equipped() { return d.items.find(i => i.id === d.eq) || null; },
  rollItem(rng = Math.random) {
    const r = rng(); let t = 0, acc = 0; for (let i = 0; i < GEAR.chestOdds.length; i++) { acc += GEAR.chestOdds[i]; if (r < acc) { t = i; break; } }
    const it = { id: d.nid++, w: MAINS[Math.floor(rng() * MAINS.length)], t }; d.items.push(it); return it;
  },
  openChest() { if (d.chests <= 0) return null; d.chests--; const it = this.rollItem(); this.save(); return it; },
  count(w, t) { return d.items.filter(i => i.w === w && i.t === t).length; },
  canMerge(w, t) { return t < GEAR.maxTier && this.count(w, t) >= GEAR.mergeCount; },
  merge(w, t) { // consume 3 (non-equipped first), create 1 of next tier; returns {consumed, made}
    if (!this.canMerge(w, t)) return null;
    const pool = d.items.filter(i => i.w === w && i.t === t).sort((a, b) => (a.id === d.eq) - (b.id === d.eq));
    const used = pool.slice(0, GEAR.mergeCount); const hadEq = used.some(i => i.id === d.eq);
    d.items = d.items.filter(i => !used.includes(i));
    const made = { id: d.nid++, w, t: t + 1 }; d.items.push(made); if (hadEq || !this.equipped()) d.eq = made.id;
    this.save(); return { used, made };
  },
  anyMerge() { return d.items.some(i => this.canMerge(i.w, i.t)); },
  openAll() { const out = []; while (d.chests > 0) { d.chests--; out.push(this.rollItem()); } this.save(); return out; },
  /* merge every possible 3 -> 1, lowest tier first so results cascade upward; the equipped weapon is never lost */
  mergeAll() {
    const eq0 = this.equipped(), log = {}; let n = 0, made = [];
    for (let t = 0; t < GEAR.maxTier; t++) for (const w of MAINS) while (this.canMerge(w, t)) { const r = this.merge(w, t); if (!r) break; n++; const k = w + ':' + t; log[k] = (log[k] || 0) + 1; made.push(r.made); }
    if (eq0) { /* keep the equipped weapon type at its best tier */
      const cur = this.equipped(); const best = d.items.filter(i => i.w === eq0.w).sort((a, b) => b.t - a.t)[0];
      if (!cur || (best && best.t > cur.t)) d.eq = best ? best.id : (d.items[0] ? d.items[0].id : 0); }
    if (!this.equipped() && d.items.length) d.eq = d.items[0].id;
    this.save(); return { n, log };
  },
  shopLevel(k) { return d.up[k] || 0; },
  buy(k) { const lv = d.up[k] || 0, c = SHOP[k].cost[lv]; if (c == null || d.gold < c) return false; d.gold -= c; d.up[k] = lv + 1; this.save(); return true; },
  tierName(t) { return TIERS[t].name; }
};
