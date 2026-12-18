/* data.js - static game data: towers, enemies, worlds, stages, research tree, achievements, daily mods, save migration. */
(function () {
  'use strict';
  var SH = window.SH = {};
  SH.VER = 2;

  /* ---------- towers (index = save slot, keep order) ---------- */
  SH.TY = [
    { n: 'Pizza Pal', art: 0, col: '#ffb62e', dmg: 14, cd: 1.0, am: 0.8, role: 'Splash (ground only)', d: 'Lobs slices that splash on the ground. Cannot hit flyers.',
      br: [{ n: 'Extra Cheese', d: 'Splash radius +50%, +10% damage' }, { n: 'Hot Pepperoni', d: 'Burns targets: 35% damage per second for 3s' }] },
    { n: 'Taco Buddy', art: 1, col: '#6fdc74', dmg: 5.5, cd: 0.34, am: 0.4, role: 'Rapid fire', d: 'Fast light shots with crits. Weak against armor.',
      br: [{ n: 'Double Shell', d: 'Fires 55% faster' }, { n: 'Hot Salsa', d: '+25% crit chance, crits hit for x3' }] },
    { n: 'Donut Duke', art: 2, col: '#ff6aa8', dmg: 7, cd: 0.8, am: 0.45, role: 'Slows raiders', d: 'Icing slows raiders. Flyers are slowed only half as much.',
      br: [{ n: 'Deep Freeze', d: 'Stronger slow, 12% chance to freeze 1s' }, { n: 'Sprinkle Burst', d: 'Slows an area, +25% damage to slowed raiders' }] },
    { n: 'Sushi Sam', art: 3, col: '#ff8a6a', dmg: 11, cd: 0.9, am: 0.8, role: 'Pierces a line', d: 'A rolling beam hits everything in a line.',
      br: [{ n: 'Long Roll', d: 'Longer beam, +25% damage' }, { n: 'Wasabi Kick', d: 'Armor-piercing (x1.3 vs armor), poisons 3s' }] },
    { n: 'Noodle Ninja', art: 5, col: '#4aa8ff', dmg: 46, cd: 2.0, am: 1.25, role: 'Sniper', d: 'Slow heavy shots at the toughest raider. x2 vs bosses.',
      br: [{ n: 'Headshot', d: 'x3 vs bosses, +20% damage' }, { n: 'Twin Strands', d: 'Second strand hits another raider for 60%' }] },
    { n: 'Cupcake Queen', art: 6, col: '#ff7fa8', dmg: 4, cd: 1.0, am: 0.5, role: 'Boosts neighbours', d: 'Buffs the fire rate of towers around her.',
      br: [{ n: 'Sugar Rush', d: 'Aura reaches 2 tiles, +30% stronger' }, { n: 'Sprinkle Bank', d: 'Earns coins every second' }] }
  ];
  SH.LVCOL = ['#ffffff', '#9af0c8', '#7ac8ff', '#c89aff', '#ffd23c', '#ff9a4a', '#ff5a8a', '#ff3c3c', '#3cf0ff', '#b6ff3c', '#ff3cf0', '#fff6a0'];

  /* ---------- enemies ---------- */
  SH.EN = {
    ant: { art: 0, spd: 56, hp: 1, sz: 38, coin: 1, name: 'Ant', info: 'Basic raider.' },
    pig: { art: 1, spd: 84, hp: 0.62, sz: 42, coin: 1.1, name: 'Pigeon', info: 'Fast. Slow it down with Donuts.' },
    rat: { art: 2, spd: 40, hp: 2.6, sz: 50, coin: 2.2, name: 'Rat', info: 'Slow and tanky. Bring big hitters.' },
    fly: { art: 3, spd: 78, hp: 0.34, sz: 30, coin: 0.6, air: 1, name: 'Fly', info: 'Flies in swarms. Pizza cannot hit flyers - use Taco, Sushi or Noodle.' },
    arm: { art: 7, spd: 38, hp: 3.1, sz: 52, coin: 2.7, armor: 1, name: 'Tin Rat', info: 'Armored: light shots (Taco, Donut, Cupcake) bounce off. Use Noodle, Pizza or Wasabi Sushi.' },
    spl: { art: 8, spd: 46, hp: 1.7, sz: 46, coin: 1.6, split: 3, name: 'Bloat Ant', info: 'Bursts into 3 little ants. Pizza splash cleans them up.' },
    mini: { art: 0, spd: 74, hp: 0.4, sz: 26, coin: 0.35, name: 'Mini Ant', info: '' },
    b0: { art: 4, spd: 26, sz: 92, boss: 1, armor: 1, name: 'RAT KING', coin: 1, info: 'Boss. Crowned: armored! Bring heavy hitters.' },
    b1: { art: 5, spd: 29, sz: 90, boss: 1, name: 'QUEEN ANT', coin: 1, info: 'Boss. Calls ant packs at 66% and 33% health.' },
    b2: { art: 6, spd: 33, sz: 92, boss: 1, name: 'PIGEON KAISER', coin: 1, info: 'Boss. Dashes forward in bursts. Slow it.' }
  };
  SH.ARMOR_LIGHT = 'Armored raiders take reduced damage from light shots.';

  /* ---------- worlds / stages ---------- */
  SH.WORLDS = [
    { n: 'Pantry Alley', col: '#ffb62e', bg: ['#3f2a86', '#5b3fa0', '#7a3f9e'], field: '#4b3190', tile: 'rgba(255,255,255,0.045)', pOut: '#3b1f4a', pMid: '#d9b27a', pIn: '#e8c78e', pDash: 'rgba(255,255,255,0.5)', dec: 'snack', bgm: { bpm: 118, root: 0 }, tint: 0,
      path: [[0.08, 0.2], [0.86, 0.2], [0.86, 0.52], [0.14, 0.52], [0.14, 0.84], [0.84, 0.84]],
      stages: ['Crumb Corner', 'Cracker Crossing', 'Jam Jar Junction', 'Cereal Street', "Rat King's Throne", 'Pickle Plaza', 'Cookie Court', 'Cheese Cellar', 'Noodle Nook', "Queen's Larder"] },
    { n: 'Frosty Freezer', col: '#7ad8ff', bg: ['#1e3f7a', '#2f66a8', '#5aa0c8'], field: '#2a5a8e', tile: 'rgba(255,255,255,0.07)', pOut: '#173a5e', pMid: '#a8d8f0', pIn: '#d8f0ff', pDash: 'rgba(255,255,255,0.7)', dec: 'ice', bgm: { bpm: 112, root: 5 }, tint: 1,
      path: [[0.08, 0.12], [0.5, 0.12], [0.5, 0.42], [0.14, 0.42], [0.14, 0.88], [0.86, 0.88], [0.86, 0.62], [0.62, 0.62]],
      stages: ['Ice Cube Alley', 'Popsicle Pass', 'Frozen Pea Row', 'Sorbet Slope', "Kaiser's Icebox", 'Fish Stick Fort', 'Waffle Drift', 'Gelato Gulch', 'Sleet Street', 'Frostbite Pantry'] },
    { n: 'Burnt Kitchen', col: '#ff7a4a', bg: ['#5a1a22', '#8a2a24', '#c0502a'], field: '#6a2428', tile: 'rgba(255,200,120,0.06)', pOut: '#2a0e14', pMid: '#5a4650', pIn: '#7a6068', pDash: 'rgba(255,160,60,0.7)', dec: 'ember', bgm: { bpm: 126, root: 3 }, tint: 2,
      path: [[0.08, 0.86], [0.08, 0.14], [0.4, 0.14], [0.4, 0.62], [0.7, 0.62], [0.7, 0.14], [0.9, 0.14], [0.9, 0.82]],
      stages: ['Toaster Trail', 'Stovetop Strip', 'Frying Pan Pit', 'Oven Outskirts', "Queen's Griddle", 'Spice Rack Ridge', 'Grease Gulch', 'Smoke Alley', 'Furnace Floor', "Kaiser's Inferno"] }
  ];
  SH.NSTAGE = 30; SH.HPS = 0.85;
  SH.stageCfg = function (g) {
    var w = Math.floor(g / 10), j = g % 10, W = SH.WORLDS[w], boss = (j === 4 || j === 9);
    return { mode: 'stage', g: g, world: w, j: j, name: W.stages[j], waves: [6 + j, 9 + Math.round(j * 0.67), 11 + Math.round(j * 0.45)][w], boss: boss, bossKey: 'b' + (Math.floor(g / 5) % 3),
      hpM: 1 + g * SH.HPS, tier: g, coin0: 6 * g, mods: [] };
  };
  SH.stageReward = function (g, stars, first) {
    var base = 5 + g * 0.9; return Math.round(base * (0.6 + 0.2 * stars) * (first ? 1 : 0.5));
  };
  SH.worldStarsNeeded = [0, 15, 36];

  /* ---------- daily challenge ---------- */
  SH.MODS = {
    swarm: { n: 'Swarm', d: '+50% raiders, -25% health', ic: 'bolt' },
    armor: { n: 'Armor Parade', d: 'Tin Rats everywhere', ic: 'enemy7' },
    air: { n: 'Air Raid', d: 'Triple flyers (no Pizza!)', ic: 'enemy3' },
    rush: { n: 'Double Time', d: 'Raiders +25% speed, +25% coins', ic: 'flame' },
    poor: { n: 'Poor Pantry', d: 'Only 2 hearts, +40% coins', ic: 'heart' },
    crash: { n: 'Sugar Crash', d: 'Fire rate -20%, start with 2x coins', ic: 'coin' },
    iron: { n: 'Iron Stomachs', d: '+30% raider health, +30% tower damage', ic: 'up' },
    split: { n: 'Bloat Fest', d: 'Lots of Bloat Ants', ic: 'enemy8' }
  };
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  SH.mulberry = mulberry;
  SH.dateKey = function (d) { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  SH.dailyCfg = function (key) {
    var r = mulberry(key * 2654435761 % 4294967296), ks = Object.keys(SH.MODS), mods = [];
    while (mods.length < 2) { var k = ks[Math.floor(r() * ks.length)]; if (mods.indexOf(k) < 0) mods.push(k); }
    var g = 9 + Math.floor(r() * 12), w = Math.floor(r() * 3);
    return { mode: 'daily', g: g, world: w, j: 9, name: 'Daily ' + String(key).slice(4, 6) + '/' + String(key).slice(6), waves: 12, boss: true, bossKey: 'b' + Math.floor(r() * 3),
      hpM: 1 + g * SH.HPS, tier: g, coin0: 6 * g, mods: mods, seed: key };
  };
  SH.endlessCfg = function () { return { mode: 'endless', g: 0, world: 0, j: 0, name: 'Endless', waves: 9999, boss: true, bossKey: 'b0', hpM: 1, tier: 0, coin0: 0, mods: [] }; };

  /* ---------- research tree ---------- */
  var P = function (a, b) { return function (l) { return a + b * l; }; };
  SH.RES = [
    { id: 'off', n: 'Offense', col: '#ff8a5a', nodes: [
      { k: 'pow', t: 'Sharper Snacks', d: function (l) { return '+' + l * 10 + '% damage'; }, max: 15, cost: P(3, 2), ic: 'up' },
      { k: 'spd', t: 'Quick Hands', d: function (l) { return '+' + l * 5 + '% fire rate'; }, max: 5, cost: P(6, 4), ic: 'bolt', need: ['pow', 2] },
      { k: 'crit', t: 'Lucky Crumbs', d: function (l) { return '+' + l * 3 + '% crit chance'; }, max: 5, cost: P(5, 3), ic: 'star', need: ['spd', 1] },
      { k: 'blast', t: 'Bigger Booms', d: function (l) { return '+' + l * 25 + '% Snack Bomb damage'; }, max: 5, cost: P(6, 4), ic: 'bomb', need: ['spd', 1] },
      { k: 'unl4', t: 'Unlock Noodle Ninja', d: function () { return 'Sniper tower joins your summons'; }, max: 1, cost: function () { return 15; }, ic: 'tower4', need: ['pow', 3] },
      { k: 'unl5', t: 'Unlock Cupcake Queen', d: function () { return 'Support tower joins your summons'; }, max: 1, cost: function () { return 35; }, ic: 'tower5', need: ['unl4', 1] }
    ] },
    { id: 'eco', n: 'Economy', col: '#ffd23c', nodes: [
      { k: 'coin', t: 'Pocket Change', d: function (l) { return '+' + l * 15 + ' starting coins'; }, max: 8, cost: P(3, 2), ic: 'coin' },
      { k: 'loot', t: 'Greedy Paws', d: function (l) { return '+' + l * 12 + '% coins from raiders'; }, max: 10, cost: P(4, 3), ic: 'bag', need: ['coin', 1] },
      { k: 'gold', t: 'Tip Jar', d: function (l) { return '+' + l * 20 + '% wave clear bonus'; }, max: 5, cost: P(5, 3), ic: 'gift', need: ['coin', 2] },
      { k: 'disc', t: 'Bulk Buyer', d: function (l) { return '-' + l * 3 + '% summon cost'; }, max: 5, cost: P(8, 5), ic: 'cart', need: ['loot', 2] },
      { k: 'sprk', t: 'Sweet Tooth', d: function (l) { return '+' + l * 10 + '% sprinkles earned'; }, max: 5, cost: P(10, 6), ic: 'gem', need: ['disc', 1] }
    ] },
    { id: 'def', n: 'Defense', col: '#7ad8ff', nodes: [
      { k: 'heart', t: 'Sturdy Pantry', d: function (l) { return '+' + l + ' hearts'; }, max: 4, cost: P(8, 8), ic: 'heart' },
      { k: 'cool', t: 'Sharp Cooldowns', d: function (l) { return '-' + l * 6 + '% ability cooldowns'; }, max: 5, cost: P(5, 4), ic: 'flask', need: ['heart', 1] },
      { k: 'ice', t: 'Deeper Freeze', d: function (l) { return 'Brain Freeze lasts +' + (l * 0.8).toFixed(1) + 's'; }, max: 5, cost: P(5, 3), ic: 'snow', need: ['cool', 1] },
      { k: 'rush', t: 'Sugar High', d: function (l) { return 'Sugar Rush lasts +' + l + 's'; }, max: 5, cost: P(6, 4), ic: 'flame', need: ['cool', 2] },
      { k: 'door', t: 'Pantry Door', d: function (l) { return 'Blocks the first ' + l + ' leak' + (l > 1 ? 's' : '') + ' each run'; }, max: 3, cost: P(12, 10), ic: 'shield', need: ['heart', 2] }
    ] }
  ];
  SH.resNode = function (k) { for (var i = 0; i < SH.RES.length; i++) for (var j = 0; j < SH.RES[i].nodes.length; j++) if (SH.RES[i].nodes[j].k === k) return SH.RES[i].nodes[j]; return null; };
  SH.resLv = function (S, k) { if (k === 'unl4') return S.unl[4] ? 1 : 0; if (k === 'unl5') return S.unl[5] ? 1 : 0; return S.res[k] | 0; };
  SH.resBuy = function (S, k) {
    var n = SH.resNode(k), l = SH.resLv(S, k); if (!n || l >= n.max) return false; var c = n.cost(l);
    if (S.spr < c) return false; if (n.need && SH.resLv(S, n.need[0]) < n.need[1]) return false;
    S.spr -= c; if (k === 'unl4') S.unl[4] = 1; else if (k === 'unl5') S.unl[5] = 1; else S.res[k] = l + 1; S.stat.resBought = (S.stat.resBought | 0) + 1; return true;
  };

  /* ---------- achievements ---------- */
  function totalStars(S) { var t = 0; for (var i = 0; i < S.rs.length; i++) t += S.rs[i] | 0; return t; }
  SH.totalStars = totalStars;
  function cleared(S, a, b) { for (var i = a; i < b; i++) if (!(S.rs[i] > 0)) return false; return true; }
  SH.ACH = [
    { id: 'first', t: 'First Heist Foiled', d: 'Clear any stage', r: 2, f: function (S) { return totalStars(S) > 0; } },
    { id: 'st10', t: 'Star Collector', d: 'Earn 10 stage stars', r: 3, f: function (S) { return totalStars(S) >= 10; }, p: function (S) { return [totalStars(S), 10]; } },
    { id: 'st40', t: 'Star Hoarder', d: 'Earn 40 stage stars', r: 8, f: function (S) { return totalStars(S) >= 40; }, p: function (S) { return [totalStars(S), 40]; } },
    { id: 'perfect', t: 'Flawless', d: 'Clear a stage with 3 stars', r: 3, f: function (S) { return S.rs.some(function (v) { return v >= 3; }); } },
    { id: 'w1', t: 'Pantry Defender', d: 'Clear all of Pantry Alley', r: 6, f: function (S) { return cleared(S, 0, 10); } },
    { id: 'w2', t: 'Cold Snap', d: 'Clear all of Frosty Freezer', r: 10, f: function (S) { return cleared(S, 10, 20); } },
    { id: 'w3', t: 'Kitchen Legend', d: 'Clear all of Burnt Kitchen', r: 15, f: function (S) { return cleared(S, 20, 30); } },
    { id: 'boss1', t: 'Boss Basher', d: 'Defeat a boss', r: 2, f: function (S) { return S.stat.bosses >= 1; } },
    { id: 'boss10', t: 'Boss Collector', d: 'Defeat 10 bosses', r: 6, f: function (S) { return S.stat.bosses >= 10; }, p: function (S) { return [S.stat.bosses, 10]; } },
    { id: 'kills1k', t: 'Pest Control', d: 'Defeat 1,000 raiders', r: 5, f: function (S) { return S.stat.kills >= 1000; }, p: function (S) { return [S.stat.kills, 1000]; } },
    { id: 'lv8', t: 'Snack Overload', d: 'Merge a snack to level 8', r: 4, f: function (S) { return S.stat.maxLv >= 8; } },
    { id: 'lv12', t: 'Ultimate Snack', d: 'Merge a snack to level 12', r: 10, f: function (S) { return S.stat.maxLv >= 12; } },
    { id: 'branch', t: 'Specialist', d: 'Pick 10 tower upgrades', r: 3, f: function (S) { return S.stat.branches >= 10; }, p: function (S) { return [S.stat.branches, 10]; } },
    { id: 'abil', t: 'Hero Time', d: 'Use abilities 25 times', r: 3, f: function (S) { return S.stat.abilities >= 25; }, p: function (S) { return [S.stat.abilities, 25]; } },
    { id: 'end20', t: 'Endless Appetite', d: 'Reach wave 20 in Endless', r: 5, f: function (S) { return S.best >= 20; }, p: function (S) { return [S.best, 20]; } },
    { id: 'end35', t: 'Bottomless Pantry', d: 'Reach wave 35 in Endless', r: 12, f: function (S) { return S.best >= 35; }, p: function (S) { return [S.best, 35]; } },
    { id: 'daily', t: 'Daily Regular', d: 'Win a daily challenge', r: 4, f: function (S) { return S.stat.dailyWins >= 1; } },
    { id: 'streak', t: 'On a Roll', d: 'Win dailies 3 days in a row', r: 8, f: function (S) { return S.daily.streak >= 3; }, p: function (S) { return [S.daily.streak, 3]; } },
    { id: 'res5', t: 'Lab Rat', d: 'Buy 5 research upgrades', r: 3, f: function (S) { return S.stat.resBought >= 5; }, p: function (S) { return [S.stat.resBought, 5]; } },
    { id: 'rich', t: 'Sweet Tooth', d: 'Earn 200 sprinkles in total', r: 5, f: function (S) { return S.stat.sprEarned >= 200; }, p: function (S) { return [S.stat.sprEarned, 200]; } }
  ];

  /* ---------- save ---------- */
  SH.SAVE_KEY = 'snack_heist_defense_v1'; // unchanged so old saves load; real version is S.v
  SH.defaults = function () {
    return { v: 0, stars: 0, best: 0, runs: 0, up: { pow: 0, heart: 0, coin: 0, loot: 0 }, unl: [1, 1, 1, 1, 0, 0], tut: 0, mute: false, t: 0,
      spr: 0, rs: [], res: {}, set: { music: 1, shake: 1, nums: 1 }, stat: {}, ach: {}, seen: {}, fails: {}, daily: { d: 0, best: 0, won: 0, streak: 0, last: 0 }, ranOnce: 0 };
  };
  var MIG = {
    // v1 (no version field) -> v2: old "stars" currency becomes sprinkles, old upgrades become research levels
    1: function (S) {
      S.spr = (S.spr | 0) + (S.stars | 0); S.res = S.res || {};
      if (S.up) { ['pow', 'heart', 'coin', 'loot'].forEach(function (k) { S.res[k] = Math.max(S.res[k] | 0, S.up[k] | 0); }); }
      S.stars = 0; S.ranOnce = S.runs > 0 ? 1 : 0;
    }
  };
  SH.migrate = function (S) {
    var from = S.v | 0 || 1;
    while (from < SH.VER) { if (MIG[from]) MIG[from](S); from++; }
    S.v = SH.VER;
    var D = SH.defaults();
    ['set', 'stat', 'ach', 'seen', 'daily', 'res', 'fails'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object') S[k] = D[k]; });
    Object.keys(D.set).forEach(function (k) { if (S.set[k] === undefined) S.set[k] = D.set[k]; });
    Object.keys(D.daily).forEach(function (k) { if (S.daily[k] === undefined) S.daily[k] = D.daily[k]; });
    ['kills', 'bosses', 'merges', 'summons', 'abilities', 'branches', 'maxLv', 'dailyWins', 'resBought', 'sprEarned', 'stageWins'].forEach(function (k) { S.stat[k] = S.stat[k] | 0; });
    if (!Array.isArray(S.rs)) S.rs = [];
    while (S.rs.length < SH.NSTAGE) S.rs.push(0);
    if (!Array.isArray(S.unl) || S.unl.length < 6) { var u = [1, 1, 1, 1, 0, 0]; (S.unl || []).forEach(function (v, i) { u[i] = v ? 1 : 0; }); S.unl = u; }
    S.spr = Math.max(0, S.spr | 0); S.best = S.best | 0;
    return S;
  };
})();
