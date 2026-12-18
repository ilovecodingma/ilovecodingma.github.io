/* Kit.eco: coins, unlocks/equipped, daily missions, daily reward, achievements. Data lives in Kit.save.d.eco.
   Kit.eco.event('merge', 1) from game code advances matching missions + achievements (defined in Kit.boot cfg). */
(function () {
  'use strict';
  var E = Kit.eco = {};
  function D() { return Kit.save.d.eco; }
  E.coins = function () { return D().coins; };
  E.add = function (n, x, y) { D().coins += n; D().earned += Math.max(0, n); Kit.save.touch(); if (n > 0 && x != null) Kit.fx.text(x, y, '+' + n, { color: '#ffd95a' }); };
  E.spend = function (n) { if (D().coins < n) return false; D().coins -= n; Kit.save.touch(); return true; };
  E.has = function (id) { return !!D().owned[id]; };
  E.unlock = function (id) { D().owned[id] = 1; Kit.save.touch(); };
  E.equipped = function (slot) { return D().equip[slot]; };
  E.equip = function (slot, id) { D().equip[slot] = id; Kit.save.touch(); Kit.emit('equip', slot, id); };
  /* ---- missions: 3 per day, picked by date seed from cfg.missions ---- */
  E.missions = function () {
    var d = D(), today = Kit.today(), defs = (Kit.cfg && Kit.cfg.missions) || [];
    if (d.mday !== today) { d.mday = today; var r = Kit.rng(today), pool = defs.slice(); r.shuffle(pool); d.m = pool.slice(0, 3).map(function (m) { return { id: m.id, p: 0, claimed: false }; }); Kit.save.touch(); }
    return d.m.map(function (m) { var def = defs.filter(function (x) { return x.id === m.id; })[0] || {}; return { id: m.id, text: def.text, goal: def.goal, reward: def.reward, p: Math.min(m.p, def.goal || 1), done: m.p >= (def.goal || 1), claimed: m.claimed, ref: m }; });
  };
  E.claimMission = function (id) { var m = E.missions().filter(function (x) { return x.id === id; })[0]; if (!m || !m.done || m.claimed) return false; m.ref.claimed = true; E.add(m.reward); Kit.audio.sfx('coin'); Kit.ui.toast('+' + m.reward + ' coins', 'coin'); Kit.save.touch(); return true; };
  E.claimable = function () { return E.missions().filter(function (m) { return m.done && !m.claimed; }).length + (E.dailyReady() ? 1 : 0); };
  /* ---- achievements: cfg.achievements [{id,text,event,goal,reward}] counted over lifetime ---- */
  E.achievements = function () { var defs = (Kit.cfg && Kit.cfg.achievements) || []; return defs.map(function (a) { var p = D().ach[a.id] || 0; return { id: a.id, text: a.text, goal: a.goal, reward: a.reward, p: Math.min(p, a.goal), done: p >= a.goal }; }); };
  E.event = function (name, n) {
    n = n == null ? 1 : n; var d = D(), cfg = Kit.cfg || {};
    (d.m || []).forEach(function (m) { var def = (cfg.missions || []).filter(function (x) { return x.id === m.id; })[0]; if (def && def.event === name && m.p < def.goal) { m.p += n; if (m.p >= def.goal) Kit.ui.toast('Quest done: ' + def.text, 'check'); } });
    (cfg.achievements || []).forEach(function (a) { if (a.event !== name || (d.ach[a.id] || 0) >= a.goal) return; d.ach[a.id] = (d.ach[a.id] || 0) + n; if (d.ach[a.id] >= a.goal) { E.add(a.reward); Kit.audio.sfx('levelup'); if (Kit.ach && Kit.ach.banner) Kit.ach.banner(a.text, a.reward); else Kit.ui.toast('Achievement: ' + a.text + ' (+' + a.reward + ')', 'trophy'); } });
    Kit.save.touch();
  };
  /* ---- daily reward with streak ---- */
  function dayNum(k) { var y = Math.floor(k / 10000), m = Math.floor(k / 100) % 100, dd = k % 100; return Math.round(Date.UTC(y, m - 1, dd) / 864e5); }
  E.dailyReady = function () { return D().dlast !== Kit.today(); };
  E.dailyStreak = function () { var d = D(); if (!d.dlast) return 0; return dayNum(Kit.today()) - dayNum(d.dlast) <= 1 ? d.dstreak : 0; };
  E.dailyList = function () { return (Kit.cfg && Kit.cfg.daily) || [20, 30, 40, 50, 70, 90, 150]; };
  E.claimDaily = function () {
    if (!E.dailyReady()) return 0; var d = D(), list = E.dailyList(), s = E.dailyStreak(), amt = list[s % list.length];
    d.dstreak = s + 1; d.dlast = Kit.today(); E.add(amt); Kit.audio.sfx('win'); Kit.save.touch(); return amt;
  };
})();
