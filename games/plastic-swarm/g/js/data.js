/* PLASTIC SWARM - all balance data (pure data, no engine code).
 * DESIGN_DATA.json is generated from this file by tools/dump_design.mjs so another engine (Roblox) can reuse it. */
const seq = (a, b, n = 5, d = 2) => Array.from({ length: n }, (_, i) => +(a + (b - a) * (i / (n - 1))).toFixed(d));

export const MAX_W_LV = 5, MAX_P_LV = 3, W_SLOTS = 6, P_SLOTS = 6, RUN_SECONDS = 600;

/* kind: proj|rocket|beam|chain|drone|orbit|aura|patch|bounce|boomerang
 * lv[0..4] = level 1..5 ; evo = evolved form (weapon lv5 + paired passive lv3, opened from elite/boss chest or offered as a card) */
export const WEAPONS = {
  pistol: { name: 'Pop Pistol', kind: 'proj', col: '#ffd23f', pair: 'crit', evoName: 'Twin Pop Cannon', desc: 'Fast single shots.',
    lv: { dmg: seq(9, 22), cd: seq(.38, .28), n: [1, 1, 2, 2, 3], spread: [.05, .05, .05, .05, .05], speed: [55, 55, 55, 55, 55], life: [.85, .85, .85, .85, .85], pierce: [0, 0, 0, 1, 1], kb: [3, 3, 3, 3, 3] },
    evo: { dmg: 26, cd: .26, n: 5, spread: .06, speed: 65, life: .9, pierce: 3, kb: 4 },
    up: ['', 'More damage', 'Second barrel', 'Pierces 1 enemy', 'Triple shot'] },
  shotgun: { name: 'Scatter Pop', kind: 'proj', col: '#ff7a2f', pair: 'dmg', evoName: 'Hellstorm', desc: 'Wide cone of pellets, big knockback.',
    lv: { dmg: seq(6, 12), cd: seq(1, .7), n: [5, 6, 7, 8, 10], spread: [.26, .26, .26, .26, .26], speed: [40, 40, 40, 40, 40], life: [.5, .5, .5, .5, .5], pierce: [0, 0, 0, 1, 1], kb: [7, 7, 7, 7, 7] },
    evo: { dmg: 11, cd: .55, n: 18, spread: .34, speed: 44, life: .6, pierce: 3, kb: 9 },
    up: ['', '+1 pellet', '+1 pellet', 'Pellets pierce', '+2 pellets'] },
  smg: { name: 'Rattle Gun', kind: 'proj', col: '#4fe3ff', pair: 'rate', evoName: 'Minigun', desc: 'Rapid fire stream.',
    lv: { dmg: seq(3.4, 7.5), cd: seq(.11, .07), n: [1, 1, 1, 1, 1], spread: [.07, .07, .07, .07, .07], speed: [58, 58, 58, 58, 58], life: [.9, .9, .9, .9, .9], pierce: [0, 0, 0, 0, 1], kb: [1.5, 1.5, 1.5, 1.5, 1.5] },
    evo: { dmg: 7.5, cd: .04, n: 1, spread: .1, speed: 62, life: 1, pierce: 2, kb: 2 },
    up: ['', 'Damage', 'Fire rate', 'Damage', 'Pierces'] },
  rocket: { name: 'Fizz Rocket', kind: 'rocket', col: '#ff4d6d', pair: 'area', evoName: 'Mega Nuke', desc: 'Slow rocket, exploding area damage.',
    lv: { dmg: seq(28, 64), cd: seq(1.7, 1.2), n: [1, 1, 1, 2, 2], radius: seq(3.2, 4.6), speed: [24, 24, 24, 24, 24], kb: [10, 10, 10, 10, 10] },
    evo: { dmg: 100, cd: 1.1, n: 3, radius: 8, speed: 28, kb: 16 },
    up: ['', 'Bigger blast', 'Faster reload', 'Two rockets', 'Damage'] },
  laser: { name: 'Prism Beam', kind: 'beam', col: '#b06bff', pair: 'projspd', evoName: 'Prism Storm', desc: 'Instant beam that cuts through everything.',
    lv: { dmg: seq(22, 52), cd: seq(1.5, 1), n: [1, 1, 2, 2, 3], width: seq(.5, .8), len: [45, 45, 45, 45, 45], spread: [.1, .1, .1, .1, .1] },
    evo: { dmg: 55, cd: .7, n: 5, width: 1, len: 55, spread: .1 },
    up: ['', 'Damage', 'Second beam', 'Wider', 'Third beam'] },
  lightning: { name: 'Zap Coil', kind: 'chain', col: '#7df9ff', pair: 'speed', evoName: 'Storm Rod', desc: 'Chain lightning jumps between enemies.',
    lv: { dmg: seq(13, 32), cd: seq(1.2, .8), jumps: [4, 5, 6, 7, 8], range: [16, 16, 16, 16, 16], hop: [9, 9, 9, 9, 9] },
    evo: { dmg: 40, cd: .5, jumps: 16, range: 20, hop: 11 },
    up: ['', '+1 jump', '+1 jump', 'Damage', '+1 jump'] },
  drone: { name: 'Buddy Drone', kind: 'drone', col: '#4fd1a5', pair: 'maxhp', evoName: 'Swarm Carrier', desc: 'Companion drones shoot nearby enemies.',
    lv: { dmg: seq(5, 11), cd: seq(.6, .35), n: [1, 2, 2, 3, 4], radius: [3.2, 3.2, 3.2, 3.2, 3.2] },
    evo: { dmg: 14, cd: .25, n: 8, radius: 3.2 },
    up: ['', '+1 drone', 'Faster', '+1 drone', '+1 drone'] },
  aura: { name: 'Glow Ring', kind: 'aura', col: '#7dffb0', pair: 'regen', evoName: 'Meltdown Field', desc: 'Glowing floor ring hurts everything near you.',
    lv: { dmg: seq(6, 16), cd: [.35, .35, .35, .35, .35], radius: seq(3.5, 6), kb: [2, 2, 2, 2, 2] },
    evo: { dmg: 22, cd: .3, radius: 9, kb: 4 },
    up: ['', 'Bigger ring', 'Damage', 'Bigger ring', 'Damage'] },
  orbit: { name: 'Spin Blocks', kind: 'orbit', col: '#ff9ad5', pair: 'armor', evoName: 'Block Fortress', desc: 'Toy blocks circle you, smashing and shoving.',
    lv: { dmg: seq(9, 22), n: [3, 3, 4, 5, 6], radius: [3.8, 3.8, 3.8, 3.8, 3.8], speed: seq(2.4, 3.6), size: seq(.6, .9), kb: [6, 6, 6, 6, 6] },
    evo: { dmg: 28, n: 8, radius: 6, speed: 4, size: 1, kb: 9 },
    up: ['', 'Faster', '+1 block', '+1 block', '+1 block'] },
  patch: { name: 'Ember Trail', kind: 'patch', col: '#ff8a3d', pair: 'dur', evoName: 'Inferno Trail', desc: 'Leaves burning pads wherever you run.',
    lv: { dmg: seq(7, 17), drop: seq(.5, .3), dur: seq(3, 5), radius: seq(1.6, 2.4), tick: [.4, .4, .4, .4, .4] },
    evo: { dmg: 24, drop: .22, dur: 8, radius: 3.2, tick: .35 },
    up: ['', 'Lasts longer', 'More pads', 'Bigger pads', 'Damage'] },
  bounce: { name: 'Bouncy Ball', kind: 'bounce', col: '#8dff4a', pair: 'magnet', evoName: 'Mega Bounce', desc: 'A ball that ricochets from enemy to enemy.',
    lv: { dmg: seq(15, 34), cd: seq(1.6, 1.1), n: [1, 1, 2, 2, 3], bounces: [4, 5, 6, 7, 8], speed: [22, 22, 22, 22, 22], kb: [4, 4, 4, 4, 4] },
    evo: { dmg: 45, cd: .9, n: 4, bounces: 14, speed: 26, kb: 7 },
    up: ['', '+1 bounce', 'Second ball', '+1 bounce', 'Third ball'] },
  boomerang: { name: 'Whirl Disc', kind: 'boomerang', col: '#ffe14d', pair: 'xp', evoName: 'Cyclone Blades', desc: 'Piercing disc flies out and returns.',
    lv: { dmg: seq(13, 28), cd: seq(1.4, 1), n: [1, 1, 2, 2, 3], range: [18, 18, 18, 18, 18], speed: [26, 26, 26, 26, 26], size: [1, 1, 1, 1, 1] },
    evo: { dmg: 36, cd: .8, n: 5, range: 24, speed: 32, size: 1.4 },
    up: ['', 'Damage', 'Second disc', 'Faster', 'Third disc'] }
};

/* stat: multiplier key used by the run engine. per = bonus per level (x3 levels). */
export const PASSIVES = {
  crit: { name: 'Clover Charm', stat: 'crit', per: .08, desc: '+8% crit chance', col: '#9cff6b' },
  dmg: { name: 'Power Cell', stat: 'dmg', per: .12, desc: '+12% damage', col: '#ff7a2f' },
  rate: { name: 'Turbo Trigger', stat: 'rate', per: .1, desc: '+10% attack speed', col: '#ffd23f' },
  area: { name: 'Wide Lens', stat: 'area', per: .12, desc: '+12% area & size', col: '#4fe3ff' },
  projspd: { name: 'Quick Charger', stat: 'projspd', per: .15, desc: '+15% projectile speed & range', col: '#b06bff' },
  speed: { name: 'Rocket Shoes', stat: 'speed', per: .07, desc: '+7% move speed', col: '#7df9ff' },
  maxhp: { name: 'Armor Plating', stat: 'maxhp', per: 20, desc: '+20 max HP', col: '#4fd1a5' },
  regen: { name: 'Heal Pad', stat: 'regen', per: .8, desc: '+0.8 HP per second', col: '#7dffb0' },
  armor: { name: 'Shield Plate', stat: 'armor', per: 1, desc: '-1 damage taken', col: '#ff9ad5' },
  dur: { name: 'Long Wick', stat: 'dur', per: .25, desc: '+25% duration & knockback', col: '#ff8a3d' },
  magnet: { name: 'Magnet Coil', stat: 'magnet', per: .35, desc: '+35% pickup range', col: '#8dff4a' },
  xp: { name: 'Gold Brick', stat: 'xp', per: .12, desc: '+12% XP & gold', col: '#ffe14d' }
};

/* enemies. hp/dmg scale by time: hpMul(t)=1+t/100+1.2*(t/300)^2 ; dmgMul(t)=1+t/300 */
export const ENEMIES = [
  { id: 'rat', name: 'Wind-up Rat', role: 'Fast straight-line chaser (charge)', ai: 'Runs in a line, turns slowly, stops to re-wind its key', tip: 'Sidestep: it turns slowly and pauses every 2s.', col: '#9aa6c8', hp: 6, spd: 4.4, r: 0.6, dmg: 4, xp: 1, from: 0, w: 10, h: 1.0, kbres: 1 },
  { id: 'duck', name: 'Rubber Duck', role: 'Flock that floods you (hop)', ai: 'Waddling hops in flocks of 5; fast mid-air, slow on landing', tip: 'Area weapons delete a whole flock.', col: '#ffd23f', hp: 5, spd: 5.0, r: 0.6, dmg: 4, xp: 1, from: 20, w: 2.2, h: 1.0, kbres: 1, group: 5 },
  { id: 'roly', name: 'Roly Tumbler', role: 'Tank (knockback immune)', ai: 'Slow walker that wobbles when hit and never falls over', tip: 'Beams and explosions beat it; pushing is useless.', col: '#ff4d4d', hp: 18, spd: 2.2, r: 0.85, dmg: 6, xp: 2, from: 45, w: 3.5, h: 1.7, kbres: 0.25 },
  { id: 'popper', name: 'Popper Bomb', role: 'Kamikaze', ai: 'Sprints at you, then flashes for 0.75s and explodes (radius 3.2)', tip: 'Back away when it starts flashing.', col: '#34344a', hp: 8, spd: 4.6, r: 0.55, dmg: 11, xp: 2, from: 70, w: 3, h: 1.0, kbres: 1 },
  { id: 'snail', name: 'Glue Snail', role: 'Area denial (slow trail)', ai: 'Crawls slowly and leaves glue that slows you to 45% for 6s', tip: 'Do not stand in glue; kill it early.', col: '#9be15d', hp: 24, spd: 1.6, r: 0.8, dmg: 5, xp: 2, from: 95, w: 2.5, h: 0.9, kbres: 0.7 },
  { id: 'balloon', name: 'Balloon Jelly', role: 'Floating splitter (split on death)', ai: 'Floats and sways, pops into 3 Pin Mites', tip: 'Kill it away from you; the mites are fast.', col: '#ff5fa8', hp: 12, spd: 2.4, r: 0.75, dmg: 5, xp: 2, from: 120, w: 3, h: 1.4, kbres: 0.9, fly: 1.6, splits: 3 },
  { id: 'plane', name: 'Toy Plane', role: 'Air bomber (ranged)', ai: 'Circles you in the air and drops bombs with a 1s warning ring', tip: 'Leave the red ring. It has little HP.', col: '#4fb8ff', hp: 10, spd: 8.0, r: 0.8, dmg: 6, xp: 3, from: 140, w: 2.5, h: 0.9, kbres: 1, fly: 2.6, ranged: true },
  { id: 'frog', name: 'Dart Frog', role: 'Ranged hopper', ai: 'Hops to 8-13 units away and spits aimed darts every 2.2s', tip: 'Strafe sideways, darts fly straight.', col: '#5fd35a', hp: 10, spd: 3.6, r: 0.65, dmg: 8, xp: 3, from: 165, w: 2.5, h: 0.9, kbres: 1, ranged: true },
  { id: 'turtle', name: 'Wind-up Turtle', role: 'Armored (shell invulnerability)', ai: 'Pulls into its shell for 1.4s after being hit', tip: 'Switch targets while it hides.', col: '#2e9d5a', hp: 30, spd: 2.4, r: 0.8, dmg: 8, xp: 3, from: 190, w: 2, h: 0.9, kbres: 0.6 },
  { id: 'pinwheel', name: 'Pinwheel Fan', role: 'Spiral shooter', ai: 'Keeps its distance and sprays a double spiral of bullets for 2s, then rests', tip: 'Move in a circle with the spiral.', col: '#ff4d5a', hp: 16, spd: 1.5, r: 0.7, dmg: 7, xp: 3, from: 215, w: 2, h: 1.2, kbres: 1, ranged: true },
  { id: 'soldier', name: 'Block Soldier', role: 'Shield column', ai: 'Marches in a row of 5; shield halves bullet damage', tip: 'Beams, lightning, auras and explosions ignore the shield.', col: '#3f6bff', hp: 45, spd: 2.0, r: 0.8, dmg: 12, xp: 5, from: 240, w: 1.4, h: 2.0, kbres: 0.5, group: 5 },
  { id: 'top', name: 'Spin Top', role: 'Dasher', ai: 'Zigzags, spins up for 0.6s, then dashes at 17 speed', tip: 'Sidestep after the spin-up starts.', col: '#ffb02e', hp: 18, spd: 3.6, r: 0.7, dmg: 10, xp: 3, from: 260, w: 2.5, h: 1.1, kbres: 0.8, dash: true },
  { id: 'mole', name: 'Sand Mole', role: 'Burrower (invulnerable underground)', ai: 'Digs under the floor, travels hidden, then pops up beside you', tip: 'Watch for the dust trail.', col: '#8a6a4f', hp: 22, spd: 2.6, r: 0.7, dmg: 12, xp: 4, from: 285, w: 2.2, h: 0.9, kbres: 0.8 },
  { id: 'marble', name: 'Marble Roller', role: 'Ricochet roller', ai: 'Rolls at 9 speed in a straight line and bounces off walls toward you', tip: 'Dash through it, it cannot turn.', col: '#4fa8ff', hp: 14, spd: 9.0, r: 0.6, dmg: 10, xp: 3, from: 310, w: 2, h: 1.0, kbres: 1 },
  { id: 'magnet', name: 'Magnet Pal', role: 'Puller (drags you in)', ai: 'Hovers and pulls you toward it within 9 units', tip: 'Kill it from range or dash away.', col: '#e63946', hp: 20, spd: 2.6, r: 0.7, dmg: 8, xp: 4, from: 335, w: 2, h: 1.2, kbres: 0.8 },
  { id: 'jack', name: 'Jack Slam', role: 'Heavy leaper', ai: 'Crouches, leaps and slams the floor with a shockwave', tip: 'Stay 4+ units away when it crouches.', col: '#8b5cf6', hp: 130, spd: 2.4, r: 1.2, dmg: 14, xp: 8, from: 360, w: 1.2, h: 2.0, kbres: 0.3 },
  { id: 'mimic', name: 'Box Mimic', role: 'Summoner', ai: 'Slow chest that spits out 2 Wind-up Rats every 4s (up to 6 times)', tip: 'Kill it first.', col: '#9a6a3a', hp: 60, spd: 1.6, r: 1.0, dmg: 12, xp: 6, from: 385, w: 1.5, h: 1.3, kbres: 0.5 },
  { id: 'ghost', name: 'Sheet Ghost', role: 'Teleporter', ai: 'Vanishes every 3s and reappears 6 units from you', tip: 'Keep your back to a wall.', col: '#ffffff', hp: 20, spd: 2.6, r: 0.7, dmg: 10, xp: 4, from: 410, w: 2, h: 1.5, kbres: 0.9, fly: .6 },
  { id: 'crane', name: 'Paper Crane', role: 'Air diver', ai: 'Circles high, marks a spot, then dives onto it', tip: 'Leave the marked circle.', col: '#fff5e6', hp: 14, spd: 6.0, r: 0.7, dmg: 9, xp: 4, from: 435, w: 1.8, h: 1.0, kbres: 1, fly: 2.8 },
  { id: 'spider', name: 'Yo-yo Spider', role: 'Ceiling dropper', ai: 'Hops around, then shoots up out of sight and drops on your position', tip: 'Leave the circle after it vanishes.', col: '#7a3fd1', hp: 20, spd: 3.2, r: 0.75, dmg: 10, xp: 5, from: 470, w: 1.6, h: 1.0, kbres: 0.8 },
  { id: 'mite', name: 'Pin Mite', role: 'Fast fodder (helper, not spawned directly)', ai: 'Tiny zigzag swarmer', tip: 'Dies to anything.', col: '#c6ff8a', hp: 3, spd: 5.2, r: 0.4, dmg: 4, xp: 1, from: 9999, w: 0, h: 0.7, kbres: 1 },
  { id: 'bear', name: 'Wind-up Bear', role: 'Elite 1', ai: 'Cymbal shockwave rings, then spins its key and charges', tip: 'Dodge between ring bullets; the charge is straight.', col: '#b5651d', hp: 500, spd: 2.6, r: 2.2, dmg: 10, xp: 30, from: 9999, w: 0, h: 4.0, kbres: 0.05, ranged: true, boss: 1 },
  { id: 'horse', name: 'Rocking Horse', role: 'Elite 2', ai: 'Rocks in place firing 3-way spreads, then gallops straight at you', tip: 'Sidestep the gallop, it cannot turn.', col: '#f5deb3', hp: 650, spd: 2.4, r: 2.3, dmg: 11, xp: 35, from: 9999, w: 0, h: 3.4, kbres: 0.05, ranged: true, boss: 1 },
  { id: 'piggy', name: 'Piggy Bank', role: 'Elite 3', ai: 'Coin shockwave rings and huge leap slams', tip: 'Run out of the slam circle.', col: '#ff9fc0', hp: 700, spd: 2.2, r: 2.4, dmg: 13, xp: 40, from: 9999, w: 0, h: 3.2, kbres: 0.05, ranged: true, boss: 1 },
  { id: 'tank', name: 'Toy Tank', role: 'Boss 1', ai: 'Aimed shell volleys, bomb rain, and a ram charge at half HP', tip: 'Keep moving; rain circles show for 1s.', col: '#5fb04a', hp: 2600, spd: 2.4, r: 3.0, dmg: 16, xp: 70, from: 9999, w: 0, h: 3.2, kbres: 0.03, ranged: true, boss: 2 },
  { id: 'king', name: 'King Brick', role: 'Boss 2', ai: 'Phase 1 rings and mites, phase 2 charges, phase 3 brick rain', tip: 'Keep moving. Bricks show a red circle for 1s.', col: '#ffc233', hp: 4200, spd: 2.8, r: 3.4, dmg: 30, xp: 100, from: 9999, w: 0, h: 6.2, kbres: 0.02, ranged: true, boss: 2 },
];
export const SPAWN = { alive0: 10, aliveLin: .5, aliveQuad: 1 / 1100, maxAlive: 460, ringR: 30, ringWaveTimes: [60, 150, 240, 330, 420, 510], bosses: [{ t: 140, id: 'bear' }, { t: 250, id: 'horse' }, { t: 360, id: 'piggy' }, { t: 450, id: 'tank' }, { t: 540, id: 'king' }], fenceRadius: 22, hpLin: 1 / 220, hpQuad: .7, dmgLin: 1 / 400 };
export const XP = { first: 3, base: 3, lin: 3.2, quad: .35 };
export const PLAYER = { hp: 200, speed: 7, dashCd: 2.5, dashTime: .18, dashMul: 3, invuln: .5, arena: 46, magnet: 4, eye: 1.8 };

/* ---- meta: permanent shop upgrades (gold) ---- */
export const SHOP = {
  hp: { name: 'Tough Plastic', per: '+10% max HP', cost: [80, 160, 280, 450, 700] },
  dmg: { name: 'Hard Hits', per: '+6% damage', cost: [100, 200, 350, 550, 850] },
  speed: { name: 'Quick Feet', per: '+4% move speed', cost: [60, 120, 220, 380, 600] },
  magnet: { name: 'Big Magnet', per: '+15% pickup range', cost: [60, 120, 220, 380, 600] },
  xp: { name: 'Quick Learner', per: '+8% XP', cost: [120, 240, 420, 650, 1000] }
};
export const SHOP_EFFECT = { hp: .10, dmg: .06, speed: .04, magnet: .15, xp: .08 };

/* ---- meta: weapon gear merge (outside the run) ---- */
export const TIERS = [
  { id: 'common', name: 'Common', col: '#b8b8c8', dmg: 1, note: 'Base weapon' },
  { id: 'fine', name: 'Fine', col: '#5be37a', dmg: 1.25, note: '+25% damage' },
  { id: 'rare', name: 'Rare', col: '#4aa8ff', dmg: 1.6, note: '+60% damage, pierce +1' },
  { id: 'epic', name: 'Epic', col: '#c06bff', dmg: 2.1, note: '+110% damage, attacks 15% faster' },
  { id: 'legend', name: 'Legendary', col: '#ff9a2e', dmg: 3, note: '+200% damage, +2 projectiles (area +30% for aura/trail)' }
];
export const TIER_FX = [ // cumulative effects applied to the equipped start weapon
  { dmg: 1, cdMul: 1, pierce: 0, n: 0, area: 1 },
  { dmg: 1.25, cdMul: 1, pierce: 0, n: 0, area: 1 },
  { dmg: 1.6, cdMul: 1, pierce: 1, n: 0, area: 1 },
  { dmg: 2.1, cdMul: .85, pierce: 1, n: 0, area: 1 },
  { dmg: 3, cdMul: .85, pierce: 1, n: 2, area: 1.3 }
];
export const GEAR = {
  mergeCount: 3, maxTier: 4,
  chestOdds: [.78, .18, .04, 0, 0], // tier of a dropped item
  chestsPerRun: { base: 1, perMinuteSurvived: 1 / 3, victoryBonus: 2, eliteKillBonus: 0 },
  startItems: [{ w: 'pistol', tier: 0 }, { w: 'pistol', tier: 0 }, { w: 'shotgun', tier: 0 }],
  goldPerKill: .5, goldPerSecond: .5, goldBoss: 50
};

/* category: main = player aims & fires (FPS feel, gear merge attaches here), auto = fires by itself at nearest enemy,
 * passive = always-on area effects around/behind the player. Active skills are separate (buttons, cooldown). */
export const CATEGORY = { pistol: 'main', shotgun: 'main', smg: 'main', laser: 'main',
  rocket: 'auto', lightning: 'auto', drone: 'auto', bounce: 'auto', boomerang: 'auto',
  aura: 'passive', orbit: 'passive', patch: 'passive' };
for (const k in WEAPONS) WEAPONS[k].cat = CATEGORY[k];

export const ACTIVE_SLOTS = 2, MAX_A_LV = 3;
export const ACTIVES = {
  dash: { name: 'Zip Dash', col: '#7df9ff', desc: 'Dash forward, invulnerable while dashing.', cd: [2.5, 2, 1.5], dur: [.18, .22, .26], mul: [3, 3.4, 3.8] },
  nova: { name: 'Pop Bomb', col: '#ff4d6d', desc: 'Burst around you: damage and big knockback.', cd: [14, 11, 8], dmg: [60, 110, 180], radius: [9, 11, 13] },
  slow: { name: 'Slow-Mo', col: '#b06bff', desc: 'Enemies and their shots move at 35% speed.', cd: [26, 22, 18], dur: [4, 5.5, 7], factor: [.35, .3, .25] },
  turret: { name: 'Plush Turret', col: '#8dff4a', desc: 'Drops a turret that shoots the nearest enemy.', cd: [22, 18, 14], dur: [10, 13, 16], dmg: [6, 9, 13], rate: [.12, .1, .08] }
};
