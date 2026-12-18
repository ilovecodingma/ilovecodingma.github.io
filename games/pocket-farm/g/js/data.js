/* data.js - all tuning tables + save defaults/migration for Pocket Farm Idle (v1.3). */
(function () {
  'use strict';
  var PF = window.PF = { S: null };
  PF.SAVE_VER = 3;

  /* ---------- crops: g = grow seconds, v = coin value, c = unlock cost ---------- */
  PF.CR = [
    { n: 'Carrot', g: 5, v: 2, c: 0, col: '#ff9a3a' }, { n: 'Tomato', g: 12, v: 9, c: 60, col: '#ff6a58' }, { n: 'Corn', g: 25, v: 38, c: 400, col: '#ffd93a' },
    { n: 'Pumpkin', g: 50, v: 170, c: 3000, col: '#ff8a2a' }, { n: 'Strawberry', g: 90, v: 800, c: 25000, col: '#ff4a68' }, { n: 'Eggplant', g: 150, v: 3600, c: 220000, col: '#9a6ae0' },
    { n: 'Sunflower', g: 240, v: 18000, c: 2e6, col: '#ffcf2a' }, { n: 'Golden Melon', g: 360, v: 90000, c: 2e7, col: '#ffe14a' }, { n: 'Prickly Pear', g: 480, v: 4.5e5, c: 1.5e8, col: '#ff5ab4' },
    { n: 'Pineapple', g: 600, v: 2.2e6, c: 1.2e9, col: '#ffc43a' }, { n: 'Coconut', g: 780, v: 1.1e7, c: 1e10, col: '#a8743c' }, { n: 'Dragonfruit', g: 1000, v: 5.5e7, c: 8e10, col: '#ff4aa0' },
    { n: 'Blueberry', g: 1300, v: 2.7e8, c: 7e11, col: '#6a74ff' }, { n: 'Grapes', g: 1700, v: 1.4e9, c: 6e12, col: '#a65af0' }, { n: 'Starfruit', g: 2200, v: 7e9, c: 5e13, col: '#e8f24a' }
  ];
  PF.NCROP = PF.CR.length;

  /* ---------- areas (biomes) ---------- */
  PF.AREAS = [
    { n: 'Sunny Meadow', cost: 0, crops: [0, 1, 2], pm: 1, root: 5,
      sky: ['#6aaaf0', '#4f8fd6', '#3c78c0'], quilt: 'rgba(255,255,255,0.07)', line: 'rgba(255,248,220,0.22)', field: ['#8ed05e', '#6bb44a'], soil: ['#94622f', '#6e4522'], vig: 'rgba(10,20,60,0.4)', tab: '#6bbf4a' },
    { n: 'Harvest Hollow', cost: 1500, crops: [3, 4, 5], pm: 60, root: 2,
      sky: ['#f0a85a', '#d9803a', '#b0602a'], quilt: 'rgba(255,240,200,0.09)', line: 'rgba(255,236,190,0.25)', field: ['#d0a050', '#a8742e'], soil: ['#8a4a26', '#5e2e18'], vig: 'rgba(60,20,0,0.42)', tab: '#e8883a' },
    { n: 'Sunbaked Dunes', cost: 1e6, crops: [6, 7, 8], pm: 4000, root: 7,
      sky: ['#ffd878', '#f0b050', '#d88a38'], quilt: 'rgba(255,255,220,0.12)', line: 'rgba(255,248,210,0.3)', field: ['#f4dc98', '#dcbb6a'], soil: ['#c8904a', '#9a6a30'], vig: 'rgba(90,40,0,0.35)', tab: '#f0b830' },
    { n: 'Tropical Cove', cost: 6e8, crops: [9, 10, 11], pm: 3e5, root: 0,
      sky: ['#5ad8d0', '#2fb0c0', '#2088a8'], quilt: 'rgba(255,255,255,0.1)', line: 'rgba(230,255,250,0.3)', field: ['#f6e4b0', '#e0c68a'], soil: ['#b8884c', '#8a6030'], vig: 'rgba(0,40,70,0.4)', tab: '#2fb8c8' },
    { n: 'Moonlit Grove', cost: 3.5e11, crops: [12, 13, 14], pm: 2e7, root: 9,
      sky: ['#5a4aa8', '#3a2a7a', '#241a5a'], quilt: 'rgba(200,180,255,0.09)', line: 'rgba(210,190,255,0.24)', field: ['#6a4ab0', '#4a3290'], soil: ['#4a2e5e', '#2e1c40'], vig: 'rgba(10,0,40,0.5)', tab: '#8a6ae0' }
  ];
  PF.NA = 5;
  PF.NP = 12;
  PF.PLOT_COST = [0, 0, 0, 0, 40, 150, 500, 1800, 6000, 20000, 70000, 250000];
  PF.plotCost = function (a, k) { return Math.round(PF.PLOT_COST[k] * PF.AREAS[a].pm * (a ? 0.6 : 1)); };

  /* ---------- items (crops + goods) ---------- */
  PF.GOODS = {
    egg: { n: 'Egg', v: 12, icon: 'egg' }, milk: { n: 'Milk', v: 120, icon: 'milk' }, wool: { n: 'Wool', v: 3000, icon: 'wool' }, honey: { n: 'Honey', v: 4e5, icon: 'honey' }, truffle: { n: 'Truffle', v: 1.2e8, icon: 'truffle' },
    sauce: { n: 'Tomato Sauce', icon: 'sauce' }, flour: { n: 'Flour', icon: 'flour' }, oil: { n: 'Sun Oil', icon: 'oil' }, bread: { n: 'Bread', icon: 'bread' }, jam: { n: 'Berry Jam', icon: 'jam' }, pie: { n: 'Pumpkin Pie', icon: 'pie' }, cheese: { n: 'Cheese', icon: 'cheese' }, cake: { n: 'Cake', icon: 'cake' }
  };
  PF.GOODLIST = ['egg', 'milk', 'wool', 'honey', 'truffle', 'sauce', 'flour', 'oil', 'bread', 'jam', 'pie', 'cheese', 'cake'];
  /* recipes: in = [[item, qty]], out item, t = seconds */
  PF.REC = [
    { out: 'sauce', t: 15, inp: [['1', 3]] }, { out: 'flour', t: 20, inp: [['2', 3]] }, { out: 'cheese', t: 45, inp: [['milk', 3]] }, { out: 'bread', t: 30, inp: [['flour', 2], ['egg', 1]] },
    { out: 'pie', t: 45, inp: [['3', 2], ['flour', 1], ['egg', 1]] }, { out: 'jam', t: 40, inp: [['4', 3]] }, { out: 'oil', t: 60, inp: [['6', 3]] }, { out: 'cake', t: 80, inp: [['flour', 2], ['egg', 2], ['jam', 1]] }
  ];
  PF.itemName = function (id) { return PF.GOODS[id] ? PF.GOODS[id].n : PF.CR[+id].n; };
  PF.itemVal = function (id) { return PF.GOODS[id] && PF.GOODS[id].v ? PF.GOODS[id].v : PF.CR[+id] ? PF.CR[+id].v : 0; };
  PF.itemIsCrop = function (id) { return !PF.GOODS[id]; };
  (function () { // crafted goods are worth ~2.8x their ingredients
    PF.REC.forEach(function (r) { var s = 0; r.inp.forEach(function (i) { s += PF.itemVal(i[0]) * i[1]; }); PF.GOODS[r.out].v = Math.round(s * 2.8); });
    // second pass so cake (which uses jam) sees jam's final value
    PF.REC.forEach(function (r) { var s = 0; r.inp.forEach(function (i) { s += PF.itemVal(i[0]) * i[1]; }); PF.GOODS[r.out].v = Math.round(s * 2.8); });
  })();

  /* ---------- animals ---------- */
  PF.AN = [
    { n: 'Chicken', k: 'chicken', out: 'egg', t: 18, cost: 120, area: 0, col: '#fff3c8' }, { n: 'Cow', k: 'cow', out: 'milk', t: 36, cost: 3500, area: 1, col: '#d8e8ff' },
    { n: 'Sheep', k: 'sheep', out: 'wool', t: 60, cost: 1.2e5, area: 2, col: '#efe6ff' }, { n: 'Bee', k: 'bee', out: 'honey', t: 90, cost: 5e7, area: 3, col: '#ffe48a' }, { n: 'Pig', k: 'pig', out: 'truffle', t: 130, cost: 3e10, area: 4, col: '#ffc4d4' }
  ];
  PF.ANMAX = 5;
  PF.anCost = function (k, n) { return Math.round(PF.AN[k].cost * Math.pow(3.2, n)); };

  /* ---------- upgrades (id, name, icon, max) ---------- */
  PF.UP = [
    { id: 'helperLv', n: 'Patch Helper', icon: 'helper', max: 12, cost: function (l) { return Math.floor(120 * Math.pow(2.6, l)); }, sub: function (l, f) { return l ? 'acts every ' + f.helperInt().toFixed(1) + 's' : 'auto pull + plant'; } },
    { id: 'ferLv', n: 'Fertilizer', icon: 'grow', max: 15, cost: function (l) { return Math.floor(80 * Math.pow(2.2, l)); }, sub: function (l) { return '-' + Math.round((1 - Math.pow(0.9, l)) * 100) + '% grow time'; } },
    { id: 'bskLv', n: 'Big Basket', icon: 'basket', max: 20, cost: function (l) { return Math.floor(100 * Math.pow(2.1, l)); }, sub: function (l) { return '+' + (l * 25) + '% crop value'; } },
    { id: 'luckLv', n: 'Lucky Charm', icon: 'star', max: 15, cost: function (l) { return Math.floor(5000 * Math.pow(2.9, l)); }, sub: function (l) { return Math.round(6 + l) + '% golden chance'; } },
    { id: 'comboLv', n: 'Combo Gloves', icon: 'bolt', max: 10, cost: function (l) { return Math.floor(2500 * Math.pow(2.8, l)); }, sub: function (l) { return '+' + (l * 1.5) + '% per combo step'; } },
    { id: 'henLv', n: 'Barn Feed', icon: 'egg', max: 15, cost: function (l) { return Math.floor(3000 * Math.pow(2.5, l)); }, sub: function (l) { return '+' + (l * 12) + '% animal speed'; } },
    { id: 'herdLv', n: 'Herder', icon: 'helper', max: 8, cost: function (l) { return Math.floor(9000 * Math.pow(3, l)); }, sub: function (l, f) { return l ? 'collects every ' + f.herdInt().toFixed(1) + 's' : 'auto-collects animals'; } },
    { id: 'chefLv', n: 'Chef', icon: 'kitchen', max: 10, cost: function (l) { return Math.floor(15000 * Math.pow(3, l)); }, sub: function (l) { return l ? 'auto-repeats, -' + Math.round((1 - Math.pow(0.92, l)) * 100) + '% cook time' : 'auto-collects + repeats'; } },
    { id: 'cotLv', n: 'Cozy Cot', icon: 'clock', max: 5, cost: function (l) { return Math.floor(1e5 * Math.pow(4, l)); }, sub: function (l) { return 'offline ' + (50 + l * 10) + '% efficiency'; } }
  ];
  PF.SLOTCOST = [0, 0, 20000, 4e5, 8e6];  // craft slot n (1-based) cost; slot1 free

  /* ---------- seed cart (timed restock) ---------- */
  PF.CART = [
    { id: 'gold', n: 'Golden Seeds', icon: 'star', d: 'Next 12 plantings are golden (5x)', mins: 3, stock: 2 },
    { id: 'sprinkler', n: 'Sprinkler', icon: 'grow', d: 'Ripens every crop here instantly', mins: 2, stock: 2 },
    { id: 'fert', n: 'Super Growth', icon: 'bolt', d: 'Crops grow 2x faster for 3 min', mins: 2.5, stock: 2 },
    { id: 'sack', n: 'Coin Sack', icon: 'pouch', d: 'Instant coins: 6 min of income', mins: 2, stock: 1 },
    { id: 'clover', n: 'Lucky Clover', icon: 'plus', d: 'Golden chance x3 for 5 min', mins: 3, stock: 2 },
    { id: 'crate', n: 'Goods Crate', icon: 'basket', d: 'Random farm goods (8+ pieces)', mins: 2.5, stock: 2 },
    { id: 'tonic', n: 'Helper Tonic', icon: 'helper', d: 'Patch works 2x faster for 5 min', mins: 2, stock: 2 },
    { id: 'sunpouch', n: 'Sunseed', icon: 'sun', d: 'One Sunseed for permanent perks', mins: 30, stock: 1, rare: true }
  ];
  PF.CART_BASE = 300; // seconds between restocks

  /* ---------- perks (bought with Sunseeds) ---------- */
  PF.PERKS = [
    { n: 'Fertile Soil', icon: 'grow', max: 20, d: function (l) { return '+' + (l * 25) + '% crop value'; }, cost: function (l) { return 1 + Math.floor(l * 1.5); } },
    { n: 'Quick Roots', icon: 'bolt', max: 10, d: function (l) { return '-' + (l * 5) + '% grow time'; }, cost: function (l) { return 2 + l * 2; } },
    { n: 'Head Start', icon: 'pouch', max: 8, d: function (l) { return 'start with $' + require_fmt(PF.startCash(l)); }, cost: function (l) { return 1 + l * 2; } },
    { n: 'Land Deed', icon: 'barn', max: 4, d: function (l) { return 'start with ' + (1 + l) + ' areas'; }, cost: function (l) { return [5, 15, 40, 100][l]; } },
    { n: 'Golden Touch', icon: 'star', max: 10, d: function (l) { return '+' + (l * 2) + '% golden chance'; }, cost: function (l) { return 2 + l * 2; } },
    { n: 'Eternal Helper', icon: 'helper', max: 5, d: function (l) { return 'Patch starts at Lv' + (l * 2); }, cost: function (l) { return 3 + l * 3; } },
    { n: 'Night Owl', icon: 'clock', max: 4, d: function (l) { return 'offline cap ' + (8 + l * 2) + 'h'; }, cost: function (l) { return 2 + l * 3; } },
    { n: 'Fast Cart', icon: 'cart', max: 5, d: function (l) { return 'cart restocks ' + (l * 12) + '% faster'; }, cost: function (l) { return 2 + l * 2; } }
  ];
  function require_fmt(n) { return G.fmt(n); }
  PF.startCash = function (l) { return l ? 500 * Math.pow(4, l - 1) : 0; };

  /* ---------- events (rotating mini-events) ---------- */
  PF.EVENTS = [
    { id: 'golden', n: 'Golden Hour', d: 'Golden crops 4x as often', col: '#ffc83a', icon: 'star' },
    { id: 'rush', n: 'Harvest Rush', d: 'All crops grow 50% faster', col: '#4ac86a', icon: 'bolt' },
    { id: 'rain', n: 'Coin Rain', d: 'All crops worth +50%', col: '#4fa0e8', icon: 'coin' },
    { id: 'parade', n: 'Animal Parade', d: 'Animals work 2x faster', col: '#e8708a', icon: 'egg' },
    { id: 'market', n: 'Market Day', d: 'Order rewards x2', col: '#a070e0', icon: 'orders' }
  ];
  PF.EV_PERIOD = 12 * 60 * 1000; PF.EV_ACTIVE = 6 * 60 * 1000;
  PF.event = function (t) {
    var blk = Math.floor(t / PF.EV_PERIOD), ph = t - blk * PF.EV_PERIOD, e = PF.EVENTS[(blk * 7 + 3) % PF.EVENTS.length], nxt = PF.EVENTS[((blk + 1) * 7 + 3) % PF.EVENTS.length];
    if (ph < PF.EV_ACTIVE) return { ev: e, active: true, left: (PF.EV_ACTIVE - ph) / 1000 };
    return { ev: nxt, active: false, left: (PF.EV_PERIOD - ph) / 1000 };
  };

  /* ---------- daily reward (7 day cycle) ---------- */
  PF.DAILY = [
    { t: 'coins', m: 4, txt: '4 min of income' }, { t: 'cart', txt: 'Free cart restock' }, { t: 'coins', m: 10, txt: '10 min of income' }, { t: 'boost', min: 10, txt: '10 min of 2x income' },
    { t: 'coins', m: 25, txt: '25 min of income' }, { t: 'crate', txt: 'Goods crate' }, { t: 'sun', n: 3, txt: '3 Sunseeds + jackpot', m: 60 }
  ];
  PF.dayKey = function (t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  /* ---------- quests (starter chain, then endless) ---------- */
  PF.QL = [['plant', 4], ['harv', 6], ['earn', 50], ['plot', 5], ['crop', 2], ['harv', 30], ['helper', 1], ['earn', 2000], ['crop', 3], ['plot', 8], ['combo', 8], ['crop', 4], ['helper', 4], ['earn', 60000], ['plot', 12], ['crop', 5],
    ['area', 2], ['animal', 1], ['order', 1], ['craft', 1], ['crop', 7], ['area', 3], ['animal', 4], ['order', 5], ['crop', 10], ['area', 4], ['sun', 1], ['crop', 13], ['area', 5], ['order', 15]];
  PF.quest = function (n) {
    if (n < PF.QL.length) return { k: PF.QL[n][0], g: PF.QL[n][1] };
    var m = n - PF.QL.length, c = m % 4;
    if (c === 0) return { k: 'harv', g: 200 + m * 60 };
    if (c === 1) return { k: 'earn', g: Math.floor(1e9 * Math.pow(4.2, m)) };
    if (c === 2) return { k: 'order', g: 20 + m * 3 };
    return { k: 'combo', g: Math.min(35, 14 + m) };
  };

  /* ---------- achievements ---------- */
  PF.ACH = [
    { id: 'h1', n: 'First Pull', d: 'Harvest 1 crop', st: 'harv', g: 1, r: 1 }, { id: 'h2', n: 'Green Thumb', d: 'Harvest 200 crops', st: 'harv', g: 200, r: 3 }, { id: 'h3', n: 'Crop Baron', d: 'Harvest 5,000 crops', st: 'harv', g: 5000, r: 8 },
    { id: 'h4', n: 'Harvest Legend', d: 'Harvest 50,000 crops', st: 'harv', g: 50000, r: 25 },
    { id: 'c1', n: 'Combo Starter', d: 'Reach a 10 combo', st: 'maxCombo', g: 10, r: 2 }, { id: 'c2', n: 'Combo Machine', d: 'Reach a 25 combo', st: 'maxCombo', g: 25, r: 6 },
    { id: 'g1', n: 'Shiny!', d: 'Pull 10 golden crops', st: 'golds', g: 10, r: 3 }, { id: 'g2', n: 'Gold Rush', d: 'Pull 200 golden crops', st: 'golds', g: 200, r: 10 },
    { id: 'e1', n: 'Pocket Change', d: 'Earn $10,000', st: 'total', g: 1e4, r: 2 }, { id: 'e2', n: 'Millionaire', d: 'Earn $1M', st: 'total', g: 1e6, r: 5 }, { id: 'e3', n: 'Billionaire', d: 'Earn $1B', st: 'total', g: 1e9, r: 12 }, { id: 'e4', n: 'Trillionaire', d: 'Earn $1T', st: 'total', g: 1e12, r: 30 },
    { id: 'a1', n: 'New Horizons', d: 'Unlock 2 areas', st: 'nA', g: 2, r: 3 }, { id: 'a2', n: 'Globetrotter', d: 'Unlock all 5 areas', st: 'nA', g: 5, r: 20 },
    { id: 'k1', n: 'Crop Collector', d: 'Unlock 8 crops', st: 'cuMax', g: 8, r: 5 }, { id: 'k2', n: 'Every Crop', d: 'Unlock all 15 crops', st: 'cuMax', g: 15, r: 25 },
    { id: 'n1', n: 'Animal Friend', d: 'Own 5 animals', st: 'animals', g: 5, r: 3 }, { id: 'n2', n: 'Full Barn', d: 'Collect 200 animal goods', st: 'collects', g: 200, r: 8 },
    { id: 'o1', n: 'Good Neighbor', d: 'Complete 10 orders', st: 'orders', g: 10, r: 4 }, { id: 'o2', n: 'Trade Master', d: 'Complete 100 orders', st: 'orders', g: 100, r: 15 },
    { id: 'f1', n: 'Home Cook', d: 'Cook 20 dishes', st: 'crafts', g: 20, r: 4 }, { id: 'f2', n: 'Head Chef', d: 'Cook 200 dishes', st: 'crafts', g: 200, r: 12 },
    { id: 'p1', n: 'Fresh Start', d: 'Hold your first Harvest Festival', st: 'prestiges', g: 1, r: 5 }, { id: 'p2', n: 'Seasoned Farmer', d: 'Hold 5 Festivals', st: 'prestiges', g: 5, r: 20 },
    { id: 'd1', n: 'Regular', d: 'Claim 3 daily gifts', st: 'dailies', g: 3, r: 3 }, { id: 'b1', n: 'Lucky Bird', d: 'Tap 5 lucky birds', st: 'birds', g: 5, r: 3 }
  ];

  /* ---------- defaults + migration ---------- */
  PF.newPlots = function () { var a = []; for (var i = 0; i < PF.NP; i++) a.push({ c: -1, p: 0, g: 0 }); return a; };
  PF.newArea = function (np) { return { np: np || 4, sel: -1, plots: PF.newPlots() }; };
  PF.defaults = function () {
    var an = []; for (var i = 0; i < 5; i++) an.push({ n: 0, acc: 0, rdy: 0 });
    return {
      ver: PF.SAVE_VER, cash: 0, total: 0, run: 0, areas: [PF.newArea(4)], cur: 0, cu: 1, cuMax: 1,
      helperLv: 0, ferLv: 0, bskLv: 0, luckLv: 0, comboLv: 0, henLv: 0, herdLv: 0, chefLv: 0, cotLv: 0,
      an: an, inv: {}, craft: { n: 1, slots: [null, null, null, null], rep: [-1, -1, -1, -1] },
      cart: { at: 0, items: [], seen: true, n: 0 }, orders: [null, null, null], orderCd: 0,
      buff: { gold: 0, fast: 0, clover: 0, tonic: 0 }, sun: 0, perks: [0, 0, 0, 0, 0, 0, 0, 0], prestiges: 0, bestRun: 0,
      daily: { last: '', streak: 0, claimed: false }, ach: {}, achClaimed: {}, sunAll: 0, stats: { maxCombo: 0, harv: 0, plants: 0, golds: 0, collects: 0, orders: 0, crafts: 0, dailies: 0, birds: 0, ads: 0 },
      q: 0, qp: 0, qBase: 0, bestCombo: 0, tut: 0, boostUntil: 0, snd: true, mus: true, vib: true, t: 0, firstT: 0
    };
  };
  /* Old (v2) saves had one field: plots/np/sel at the top level, 8 crops, no ver. Move them into areas[0]. */
  PF.migrate = function (s) {
    var d = PF.defaults(), k;
    if (!s.ver || s.ver < 3) {
      try { if (!localStorage.getItem(G.key + '_v2bak')) localStorage.setItem(G.key + '_v2bak', JSON.stringify(s)); } catch (e) {}
      var old = { plots: s.plots, np: s.np, sel: s.sel };
      for (k in d) if (s[k] === undefined) s[k] = d[k];
      var a0 = PF.newArea(old.np || 4); a0.sel = typeof old.sel === 'number' ? Math.min(old.sel, 2) : 0; s.stats = { maxCombo: s.bestCombo || 0, harv: s.harv || 0, plants: s.plants || 0, golds: 0, collects: 0, orders: 0, crafts: 0, dailies: 0, birds: 0, ads: 0 };
      if (old.plots && old.plots.length) { a0.plots = old.plots.map(function (p) { return { c: p.c, p: p.p, g: p.g || 0 }; }); while (a0.plots.length < PF.NP) a0.plots.push({ c: -1, p: 0, g: 0 }); }
      // old selected crop could be >2 (strawberry..): it belongs to later areas, so a plot already holding it stays and we pick a meadow crop
      s.areas = [a0]; delete s.plots; delete s.np; delete s.sel;
      s.run = s.total || 0; s.cuMax = s.cu || 1;
      if (s.mute) { s.snd = false; s.mus = false; } delete s.mute;
      // crops 3..7 of a save now live in later areas -> unlock those areas for free so nothing the player owned is lost
      var cu = s.cu || 1, needA = 1; for (var i = 0; i < PF.AREAS.length; i++) if (cu > PF.AREAS[i].crops[0]) needA = i + 1;
      for (i = 1; i < needA; i++) s.areas.push(PF.newArea(4));
      s.areas[0].plots.forEach(function (p) { if (p.c >= 3) p.c = -1; }); // old pumpkin+ plots lived in the meadow; the crop is now an Orchard crop
      s.ver = 3;
    }
    for (k in d) if (s[k] === undefined) s[k] = d[k];
    ['buff', 'daily', 'stats', 'cart', 'craft'].forEach(function (key) { for (var kk in d[key]) if (s[key][kk] === undefined) s[key][kk] = d[key][kk]; });
    while (s.an.length < 5) s.an.push({ n: 0, acc: 0, rdy: 0 });
    while (s.perks.length < PF.PERKS.length) s.perks.push(0);
    while (s.orders.length < 3) s.orders.push(null);
    while (s.areas.length > 0 && s.areas.length < 1) s.areas.push(PF.newArea(4));
    s.areas.forEach(function (a, ai) { if (a.sel < PF.AREAS[ai].crops[0] || a.sel > PF.AREAS[ai].crops[2]) a.sel = PF.AREAS[ai].crops[0]; while (a.plots.length < PF.NP) a.plots.push({ c: -1, p: 0, g: 0 }); });
    if (s.cur >= s.areas.length) s.cur = 0;
    if (!s.firstT) s.firstT = Date.now();
    return s;
  };
})();
