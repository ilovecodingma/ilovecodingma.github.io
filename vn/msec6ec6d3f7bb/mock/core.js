'use strict';
// 魔装戦姫 コア（画面なし）。ブラウザでは window.Core、node では require。数値は レベルデザイン.md と一対一。
(function (root) {
const CFG = {
  grade: { // 肉の基準価格・格の戦力・品の初期/上限
    orange: { ja: '오렌지', meat: 10, pw: 2, hin: 0, cap: 0, up: 1, rank: 'F' },
    ippan: { ja: '범용·일반', meat: 100, pw: 10, hin: 0, cap: 2, up: 3, rank: 'F' },
    chu: { ja: '범용·중급', meat: 200, pw: 20, hin: 1, cap: 3, up: 3, rank: 'D' },
    kou: { ja: '범용·고급', meat: 400, pw: 40, hin: 1, cap: 3, up: 3, rank: 'C' },
    named: { ja: '네임드', meat: 1500, pw: 150, hin: 1, cap: 3, up: 0, rank: 'B' },
    trans: { ja: '초월', meat: 5000, pw: 500, hin: 3, cap: 3, up: 0, rank: 'S' },
  },
  hin: ['최하품', '하품', '중품', '상품'], hinMul: [1, 1.5, 2, 3],
  rank: [['F', 0], ['E', 1000], ['D', 2500], ['C', 3500], ['B', 5000], ['A', 7000], ['S', 9500], ['SS', 12500], ['SSS', 15000]],
  raid: { base: 400, growth: 1.33, perReturn: 25, warn: 0.85 },
  dpMul: 8, trainCap: 20, dpStart: 3000, entryMul: 0.8, trainGain: 0.15, loveDay: 0.5, hinCost: 3, giftLove: 10, // 魔王の軍勢の初期値
  trunkDp: 2, // ブローカー経由で魔王に届く分
  doomAt: 15000, debtLimit: -3000,
  jail: { cap: 20, step: 5, stepCost: 500, upkeep: 3, upkeepOrange: 1, dorm: 10, entry: 5, dormUpkeep: 5 },
  coop: { start: 30, per: 3, win: 12, lose: 15, mulMin: 0.4, mulMax: 1.5, sceneAt: [0, 30, 60], reqEvery: 5, reqFrom: 8, reqDays: 7 },
  sus: { from: 0.85, rate: 8, eat: 2, bulk: 3, namedEntry: 0.1, breed: 2, smelt: 1, warn: 80 },
  meal: { // 감옥 급식 (ML1~3 그림)
    orc: { ko: '오크똥', code: 'ML1', cost: 0, hp: 5, text: '그릇에 오크 똥이 담겨 나왔다. 손발이 묶인 채 얼굴을 들이밀자 헛구역질 소리가 감옥에 번진다.' },
    dog: { ko: '개밥', code: 'ML2', cost: 1, hp: 10, text: '개밥 그릇이 바닥에 놓였다. 손을 쓸 수 없으니 얼굴을 묻는 수밖에 없다. 먹으면서 운다.' },
    normal: { ko: '일반식', code: 'ML3', cost: 4, hp: 20, text: '평범한 밥이 나왔다. 그래도 개처럼 핥아 먹어야 하는 건 같다. 얼굴을 찌푸린다.' },
  },
  prep: [ // 조리 전처리 (고블린 요리장). 한 단계씩 직접 진행, 건너뛰면 고기값↓
    { k: 'enema', ko: '관장', codes: ['KP4_enema', 'KP5_release'], text: '항문에 호스가 꽂힌다. 배가 부풀 때까지 물을 넣고, 양동이 위에서 전부 비워 낸다.' },
    { k: 'vomit', ko: '구토', codes: ['KP2_stomach', 'KP3_vomit'], text: '입에 호스를 물려 위를 물로 채운다. 요리장이 배를 누르자 양동이에 전부 토해 낸다.' },
    { k: 'wash', ko: '씻기기', codes: ['KP6_wash'], text: '나무 통에 넣고 솔로 온몸을 박박 문지른다. 이제 고기가 될 몸이다.' },
    { k: 'dry', ko: '말리기', codes: ['KP7_dry'], text: '갈고리에 매달아 물기를 뺀다. 요리장이 손가락으로 살을 눌러 본다.' },
  ],
  prepMul: { base: 0.6, per: 0.1, fullCoop: 5 }, // 고기값 배율 = 0.6 + 0.1×끝낸 단계 (4단계=1.0)
  demand: { meat: 6, auction: 2, vvip: 1, trunk: 2 }, // 한 달에 시장이 받아주는 수 (파는 출구)
  dur: { rent: 25, train: 10 }, // 내구도: 대여·조교로 줄고 회복 없음. 0이면 자동으로 네펜데스 폐기
  trial: { on: false, endDay: 61 }, // 体験版：2か月目の終わりで切る
  relTier: { chu: 30, kou: 60, named: 80, trans: 90 },
  market: { drop: 0.15, floor: 0.2, recover: 0.15 },
  rentSlots: 3, plunderEvery: 7, organEvery: 21, accidentFrom: 31,
  black: { chu: 600, kou: 1200, named: 4000 },
  unlock: { cook: 1, feed: 1, meat: 1, dispose: 1, return: 1, rent: 31, hang: 1, extract: 31, mash: 31, grind: 31, auction: 61, smelt: 61, breed: 61, textbook: 61, vvip: 91, trunk: 91, organ: 1, black: 91, enchant: 121 },
};
// 施設（ダンジョンの施設は魔王のもの。施設長は看守長と同格で、依頼を出し、協力度で代金と場面が変わる）
const FAC = {
  kitchen: { name: '주방·술도가', boss: '고블린 요리장', npc: 'F01_goblin_chef', bg: 'BG04_kitchen', zone: 'D' },
  den: { name: '마물 둥지·지하 호수', boss: '트롤 대장', npc: 'F02_troll_captain', bg: 'BG05_den', zone: 'D' },
  furnace: { name: '제철소', boss: '오거 대장장이', npc: 'F03_ogre_smith', bg: 'BG06_furnace', zone: 'D' },
  extract: { name: '엑기스 정제소', boss: '리치 연금술사', npc: 'F04_lich_alchemist', bg: 'BG07_extract', zone: 'D' },
  nursery: { name: '묘상·농장', boss: '벌레 여왕', npc: 'F05_insect_queen', bg: 'BG08_nursery', zone: 'D' },
  slaughter: { name: '도축장·처형장', boss: '오크 도축장', npc: 'F06_orc_butcher', bg: 'BG09_slaughter', zone: 'D' },
  greenhouse: { name: '네펜데스 온실', boss: '거대 네펜데스', npc: 'F08_nepenthes', bg: 'BG10_greenhouse', zone: 'D', mute: 1 },
  barn: { name: '축사', boss: '고블린 축사지기', npc: 'F07_goblin_stablehand', bg: 'BG11_barn', zone: 'D' },
  assoc: { name: '협회 (경매·VVIP·교보재·연구소)', boss: '협회장의 사자', npc: 'N03_envoy', bg: 'BG14_salon', zone: 'A' },
  hut: { name: '중립지대 오두막', boss: '브로커', npc: 'N04_broker', bg: 'BG12_hut', zone: 'M' },
};
const GORD = ['orange', 'ippan', 'chu', 'kou', 'named', 'trans'];
// 出口
const EXITS = [
  { id: 'cook', side: 'D', fac: 'kitchen', label: '요리장에게 납품 (조리)', prep: 1, genres: ['skewer', 'roast', 'cook_misc', 'liquor'], consume: 1, pay: 0.5, dp: 1.0, eat: 1, note: '전처리 후 조리 · 요리는 요리장이 정함 · 마왕↑↑' },
  { id: 'feed', side: 'D', fac: 'den', label: '마물 먹이·낚시 미끼', genres: ['monster_feed', 'fishing'], consume: 1, pay: 0.3, dp: 0.6, eat: 1, note: '마왕↑ · 트롤 대장이 값을 치름' },
  { id: 'extract', side: 'D', fac: 'extract', label: '엑기스로 가공', genres: [], consume: 1, essence: 1, note: '품이 높을수록 많이 나옴' },
  { id: 'smelt', side: 'D', fac: 'furnace', label: '용광로에서 무기로', genres: ['smelting'], consume: 1, cost: 0.3, equip: 1, sus: 'smelt', note: '비용 있음 · 간수장 장비 · 마왕이 조금 의심' },
  { id: 'rent', side: 'D', fac: 'nursery', label: '대여 (벌레·알·비료·물통·변소)', genres: ['bug_service', 'bugs', 'egg', 'farm_pest', 'fertilizer', 'water_tank', 'latrine'], consume: 0, rent: 1, note: '하루 3칸 · 체력 −40' },
  { id: 'meat', side: 'D', fac: 'slaughter', label: '도축해서 고기로 출하', genres: ['water_feed', 'enema'], consume: 1, meat: 1, note: '시세대로 팔림 · 팔수록 떨어짐' },
  { id: 'hang', side: 'D', fac: 'slaughter', label: '교수형', genres: ['execution'], consume: 1, pay: 0.1, dp: 0.1, eat: 1, note: '바로 처분 · 자리를 비움' },
  { id: 'dispose', side: 'D', fac: 'greenhouse', label: '폐기 (네펜데스)', genres: ['disposal', 'misc'], consume: 1, dp: 0.15, eat: 1, auto: 1, note: '내구도가 다 된 아이가 여기서 죽는다 (자동)' },
  { id: 'auction', side: 'A', fac: 'assoc', label: '경매에 내놓기', genres: ['auction'], consume: 1, gold: 2, rp: 0.4, rel: 2, note: '고기값×2 · 토벌대↑' },
  { id: 'vvip', side: 'A', fac: 'assoc', label: 'VVIP 전시회·처형쇼', genres: ['strangle'], consume: 1, gold: 3, rp: 0.6, rel: 4, note: '고기값×3 · 격이 높을수록 큰 흥행' },
  { id: 'textbook', side: 'A', fac: 'assoc', label: '협회 교보재·변기로 대여', genres: ['textbook', 'assoc_toilet'], consume: 0, rent: 1, rel: 1, note: '협회 관계↑' },
  { id: 'breed', side: 'A', fac: 'assoc', label: '연구소 교배 교환', genres: ['breeding'], consume: 1, army: 1, sus: 'breed', note: '병력을 받음 · 마왕이 의심' },
  { id: 'organ', side: 'A', fac: 'assoc', label: '장기 의뢰에 내기', genres: ['organ'], consume: 1, organ: 1, note: '의뢰가 있을 때만 · 1,000G' },
  { id: 'return', side: 'A', fac: 'assoc', label: '협회에 반납', genres: [], consume: 1, gold: 0.5, rp: 1, rel: 6, better: 1, note: '협회 관계↑↑ · 토벌대↑↑' },
  { id: 'trunk', side: 'M', fac: 'hut', label: '트렁크 포장해 브로커에게', genres: ['trunk_sale', 'onahole'], consume: 1, gold: 4, trunk: 1, note: '고기값×4 · 마왕의 입으로' },
];
const QUESTS = [
  { id: 1, due: 10, who: 'kitchen', text: '범용 2명을 조리하거나 먹이로', k: 'eat', n: 2, rw: { essence: 2 } },
  { id: 2, due: 15, who: 'A', text: '범용 1명을 협회에 반납', k: 'return', n: 1, rw: { heroine: ['sena', 'hina'] } },
  { id: 3, due: 30, who: 'demon', text: '마왕군을 3,300까지', k: 'dp', n: 3300, rw: { gold: 500 } },
  { id: 4, due: 45, who: 'slaughter', text: '고기 3명분 출하', k: 'meat', n: 3, rw: { heroine: ['nana'] } },
  { id: 5, due: 60, who: 'barn', text: '오렌지를 한꺼번에 처분', k: 'bulk', n: 1, rw: { essence: 3 } },
  { id: 6, due: 75, who: 'A', text: '장기 의뢰 1건 처리', k: 'organ', n: 1, rw: { heroine: ['shizuku'] } },
  { id: 7, due: 90, who: 'demon', text: '마왕군을 3,800까지', k: 'dp', n: 3800, rw: { jail: 5 } },
  { id: 8, due: 105, who: 'A', text: '경매에 1명 내놓기', k: 'auction', n: 1, rw: { gold: 1000 } },
  { id: 9, due: 120, who: 'demon', text: '마왕군을 4,500까지', k: 'dp', n: 4500, rw: { essence: 5 } },
];
const JNAME = ['미사키', '유이', '아야', '카나', '리나', '마유', '사키', '하루카', '치나츠', '모에', '아오이', '노조미', '에리', '토모카', '유나', '미오', '레이나', '카호', '히카리', '나츠미', '와카나', '아카네', '스즈', '마나'];
const JSEI = ['사토', '스즈키', '다카하시', '다나카', '이토', '와타나베', '야마모토', '나카무라', '고바야시', '가토', '요시다', '야마다', '마쓰모토', '이노우에', '기무라', '하야시', '시미즈', '모리'];

let GD, S, HMAP, GJA, st;
function rng() { let t = (st.seed += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = a => a[Math.floor(rng() * a.length)];
const T = u => HMAP[u.id];
const month = () => Math.floor((st.day - 1) / 30) + 1;
const open = id => st.day >= (CFG.unlock[id] || 1);

function gradeOf(h) {
  if (h.tier === 'フリー' || (h.license === 'orange' && h.id !== 'indie')) return 'orange';
  if (h.tier === '超越') return 'trans';
  if (h.tier === 'ネームド') return 'named';
  return { '中級': 'chu', '高級': 'kou' }[h.grade] || 'ippan';
}
function mk(id) {
  const h = HMAP[id], g = gradeOf(h), G = CFG.grade[g];
  return { u: st.uid++, id, g, name: h.tier === '汎用' ? pick(JSEI) + ' ' + pick(JNAME) : h.name, generic: h.tier === '汎用' || g === 'orange',
    hp: 100, dur: 100, meal: 'dog', love: 0, train: 0, hin: id === 'nana' ? 0 : G.hin, cap: G.cap, pot: id === 'lieutenant' ? 900 : G.pw, broken: 0, day: st.day };
}
const powerOf = u => Math.round(CFG.grade[u.g].pw * CFG.hinMul[u.hin] * (1 + u.train / 10) * (u.broken ? 0.3 : 1));
const dunPower = () => Math.round(st.dp + st.lv * 40 + st.equip * 60 + st.army * 8);
const raidPower = () => Math.round(CFG.raid.base * Math.pow(CFG.raid.growth, month() - 1) + st.returned * CFG.raid.perReturn);
const demonPower = () => dunPower(); // ダンジョン戦力＝魔王の力
const rankOf = p => { let r = 'F'; for (const [k, v] of CFG.rank) if (p >= v) r = k; return r; };
const nextRaidIn = () => 30 - ((st.day - 1) % 30);
const jailCap = () => CFG.jail.cap + st.jailPlus;
const entries = () => st.dorm.filter(u => u.entry);
const mine = () => Math.round(st.lv * 40 + st.equip * 60 + st.army * 20 + entries().reduce((a, u) => a + powerOf(u) * (1 + u.love / 100) * CFG.entryMul, 0)); // 看守長側（魔王に隠れて蓄える）
const coopMul = f => CFG.coop.mulMin + (CFG.coop.mulMax - CFG.coop.mulMin) * (st.coop[f] || 0) / 100;
const gAtLeast = (g, min) => GORD.indexOf(g) >= GORD.indexOf(min);
function sceneGenres(ex) { if (!ex.fac || FAC[ex.fac].zone !== 'D') return ex.genres; const c = st.coop[ex.fac] || 0; return ex.genres.filter((g, i) => c >= CFG.coop.sceneAt[Math.min(i, 2)]); }
function genreLock(ex, i) { if (!ex.fac || FAC[ex.fac].zone !== 'D') return 0; const need = CFG.coop.sceneAt[Math.min(i, 2)]; return (st.coop[ex.fac] || 0) >= need ? 0 : need; }
function addSus(n) { st.sus = Math.max(0, Math.min(100, st.sus + n)); }
function addCoop(f, n) { st.coop[f] = Math.max(0, Math.min(100, (st.coop[f] || 0) + n)); }
const all = () => st.jail.concat(st.dorm);
function img(u, code) { const h = T(u); if (code) return `cg/${u.id}/${code}.webp`; if (h.portrait) return h.portrait; for (const k in h.cg) return `cg/${u.id}/${h.cg[k][0]}.webp`; return ''; }
const L = (arr, name, im) => arr.map(([w, t], i) => ({ who: (w || '').replace('{名}', name || ''), text: t.replace(/\{名\}/g, name || ''), img: i === 0 ? (im || '') : undefined }));
function log(t, cls) { st.log.unshift({ d: st.day, t, cls: cls || '' }); if (st.log.length > 300) st.log.length = 300; }

function newGame(seed) {
  st = { seed: seed || (Date.now() & 0xffffff), day: 1, gold: 800, dp: CFG.dpStart, returned: 0, sold: 0, rel: 10, army: 0, lv: 1, exp: 0, equip: 0, essence: 0,
    chap: 0, jail: [], dorm: [], sus: 0, coop: {}, req: [], seen: {}, market: {}, log: [], organ: null, rentUsed: 0, uid: 1, over: null, jailPlus: 0, warned: {},
    tut: 0, q: { eat: 0, return: 0, meat: 0, bulk: 0, organ: 0, auction: 0 }, qdone: {}, pendingBetter: 0 };
  for (const k in CFG.grade) st.market[k] = 1;
  for (const f in FAC) if (FAC[f].zone === 'D') st.coop[f] = CFG.coop.start;
  const sak = mk('sakura'); st.jail.push(sak);
  for (let i = 0; i < 5; i++) st.jail.push(mk(pick(poolBy(h => gradeOf(h) === 'ippan'))));
  log('서장: 첫 토벌대 생존자 6명이 입고되었다.', 'em');
  const pro = L(S.prologue, '', ''); const k = pro.findIndex(l => l.text.includes('그중 한 명')); if (k >= 0) pro[k].img = img(sak, (T(sak).cg.intake || [])[0]);
  return [...pro, ...scene(sak, ['intake'], '입고·신체검사'), ...L(S.prologueEnd, '사쿠라', img(sak))];
}
const poolBy = f => GD.heroines.filter(f).map(h => h.id);
const ownedIds = () => new Set(all().map(u => u.id));

// ジャンルの CG を順に（新しい場面は回想に入る）
function scene(u, genres, head) {
  const out = []; let fresh = 0;
  for (const gid of genres) {
    const codes = T(u).cg[gid] || [];
    codes.forEach((c, i) => { const key = u.id + '/' + c; if (!st.seen[key]) { st.seen[key] = 1; fresh++; } out.push({ who: u.name, text: i === 0 ? `【${GJA[gid]}】${head || ''}` : '', img: img(u, c) }); });
    if (codes.length) break;
  }
  if (!out.length) out.push({ who: u.name, text: `【CG 준비 중】${head || ''}`, img: img(u) });
  if (fresh) out.fresh = fresh;
  return out;
}
const unseenIn = (u, genres) => genres.reduce((a, g) => a + (T(u).cg[g] || []).filter(c => !st.seen[u.id + '/' + c]).length, 0);

// 入荷
function arrive(ids, why) {
  const got = ids.filter(Boolean).map(mk); st.jail.push(...got);
  if (got.length) log(`${why}: ${got.length}명 (${got.map(u => u.name).slice(0, 5).join('·')}${got.length > 5 ? '…' : ''})`, 'em');
  return got;
}
function raidArrivals() { // 協会関係で入荷の等級が上がる（0〜29 オレンジ・汎用／30〜 中級／60〜 高級／80〜 ネームド毎月／90〜 超越侵攻）
  const rel = st.rel, T_ = CFG.relTier, out = [], have = ownedIds();
  const n = 4 + Math.floor(rel / 15);
  const gen = poolBy(h => h.tier === '汎用');
  for (let i = 0; i < n; i++) {
    const r = rng(), want = rel >= T_.kou && r < 0.35 ? 'kou' : rel >= T_.chu && r < 0.6 ? 'chu' : rel < T_.chu && r < 0.3 ? 'orange' : 'ippan';
    out.push(pick(gen.filter(id => gradeOf(HMAP[id]) === want)));
  }
  const named = poolBy(h => h.tier === 'ネームド' && !have.has(h.id));
  let nN = (rel >= T_.named ? 1 : 0) + st.pendingBetter;
  st.pendingBetter = 0;
  for (let i = 0; i < nN && named.length; i++) { const id = pick(named); named.splice(named.indexOf(id), 1); out.push(id); }
  return out;
}

// 一日
function nextDay() {
  if (st.over) return [];
  st.day++; const ev = [];
  if (CFG.trial.on && st.day > CFG.trial.endDay) return ending('trial');
  const jailUp = st.jail.reduce((a, u) => a + (u.g === 'orange' ? CFG.jail.upkeepOrange : CFG.jail.upkeep), 0);
  st.gold -= jailUp + st.dorm.length * CFG.jail.dormUpkeep;
  for (const k in st.market) st.market[k] = Math.min(1, st.market[k] + CFG.market.recover);
  st.rentUsed = 0;
  st.dorm.forEach(u => { u.love = Math.min(100, u.love + CFG.loveDay); u.train = Math.min(CFG.trainCap, u.train + u.pot / 5000); });
  st.jail.forEach(u => { const M = CFG.meal[u.meal || 'dog']; st.gold -= M.cost; u.hp = Math.min(100, u.hp + M.hp); });
  // 魔王の疑心：看守長側が魔王に近づくほど・ネームドをエントリーに囲うほど
  const ratio = mine() / Math.max(1, dunPower());
  addSus(Math.max(0, ratio - CFG.sus.from) * CFG.sus.rate + entries().filter(u => !u.generic).length * CFG.sus.namedEntry);
  if (st.sus >= CFG.sus.warn && !st.warned.sus) { st.warned.sus = 1; ev.push({ who: '마왕', text: S.susWarn }); }
  if (st.sus >= 100) { log('마왕의 의심이 가득 찼다. 불려 간다.', 'bad'); ev.push({ who: '마왕', text: S.susMax }); return ev.concat(castle()); }
  // 施設長の依頼
  for (const q of st.req.slice()) if (st.day > q.due) { st.req = st.req.filter(x => x !== q); addCoop(q.fac, -CFG.coop.lose); log(`${FAC[q.fac].boss}의 의뢰를 방치했다. 협력도 −${CFG.coop.lose}`, 'bad'); }
  if (st.day >= CFG.coop.reqFrom && st.day % CFG.coop.reqEvery === 0) newReq(ev);
  for (const q of QUESTS) if (!st.qdone[q.id] && st.day === Math.max(2, q.due - 30)) { const w = q.who === 'A' ? '협회장의 사자' : q.who === 'demon' ? '마왕' : FAC[q.who].boss; log(`📜 새 의뢰 (${w}): ${q.text}`, 'em'); ev.push({ who: w, text: `【새 의뢰】${q.text}\n기한: ${q.due}일째까지`, img: q.who === 'A' ? npcImg('assoc') : q.who === 'demon' ? '' : npcImg(q.who) }); }
  if (st.dorm.length && rng() < 0.3) { const u = pick(st.dorm); log('❦ ' + pick(S.dorm).replace(/\{名\}/g, u.name)); }
  // 解放のお知らせ
  for (const [id, d] of Object.entries(CFG.unlock)) if (d > 1 && d === st.day) log(`🔓 해금: ${(EXITS.find(e => e.id === id) || { label: { black: '암시장', enchant: '인챈트', organ: '장기 의뢰', mash: '사료 냄비', grind: '분쇄기' }[id] || id }).label}`, 'em');
  // 定期略奪
  if (st.day % CFG.plunderEvery === 0) {
    const n = 2 + (rng() < 0.5 ? 1 : 0), gen = poolBy(h => h.tier === '汎用' && gradeOf(h) !== 'orange');
    arrive(Array.from({ length: n }, () => { const want = st.rel >= 45 && rng() < 0.4 ? 'chu' : 'ippan'; return pick(gen.filter(id => gradeOf(HMAP[id]) === want)); }), '정기 약탈');
  }
  // 事故
  if (st.day >= CFG.accidentFrom && rng() < 0.04 + st.rel / 1000) {
    const p = poolBy(h => gradeOf(h) === 'orange'), got = arrive(Array.from({ length: 15 }, () => pick(p)), '사고 (오렌지)');
    ev.push({ who: '', text: S.accident + '\n오렌지 헌터증이 15장. 팔리지도 않고, 두면 손해, 버리는 데도 돈이 든다.', img: img(got[0]) });
  }
  // 臓器依頼
  if (st.day % CFG.organEvery === 0) {
    const r = rng(), need = r < 0.55 ? 'ippan' : r < 0.85 ? 'chu' : 'named';
    st.organ = { need, until: st.day + 7 };
    const t = S.organ[0].replace('{客}', pick(['어느 지방 의원', '협회 이사', '재벌 회장', 'S급 헌터'])).replace('{格}', CFG.grade[need].ja);
    log('🩺 ' + t, 'em'); ev.push({ who: '', text: t + '\n' + S.organ[1] });
  }
  if (st.organ && st.day > st.organ.until) { st.rel = Math.max(0, st.rel - 8); log('장기 의뢰를 방치했다. 협회 관계 −8', 'bad'); st.organ = null; }
  // 依頼の期限
  for (const q of activeQuests()) if (st.day > q.due) { st.qdone[q.id] = 'fail'; if (q.who === 'A') st.rel = Math.max(0, st.rel - 5); log(`의뢰 실패: ${q.text}`, 'bad'); }
  checkQuests(ev);
  // 月末
  if ((st.day - 1) % 30 === 0) {
    const rp = Math.round(CFG.raid.base * Math.pow(CFG.raid.growth, month() - 2) + st.returned * CFG.raid.perReturn), dp = dunPower();
    log(`⚔ 토벌대 ${rp} vs 마왕군 ${dp}`, rp > dp ? 'bad' : 'em');
    if (rp > dp) return ending('free');
    if (dp >= CFG.doomAt) { if (st.warned.doom) return ending('doom'); st.warned.doom = 1; ev.push({ who: '', text: '던전이 너무 부풀었다. 다음 달 말까지 마왕성에 가지 않으면 지상으로 넘친다.' }); }
    ev.push({ who: '', text: `토벌대 ${rp} vs 마왕군 ${dp}\n` + S.raidWin });
    if (st.rel >= CFG.relTier.trans && !st.warned['trans' + month()]) { st.warned['trans' + month()] = 1; const tr = poolBy(h => h.tier === '超越' && !ownedIds().has(h.id)); if (tr.length) { const [u] = arrive([pick(tr)], '초월의 침공 (포획)'); ev.push({ who: '', text: S.transInvade }, { who: u.name, text: S.arrive[u.id] || S.arrive._red, img: img(u) }); } }
    arrive(raidArrivals(), '토벌대 생존자').filter(u => !u.generic).forEach(u => ev.push({ who: u.name, text: S.arrive[u.id] || S.arrive._red, img: img(u) }));
    for (const n of [1, 2, 3]) if (st.chap < n && st.day >= S.chapters[n].day) { st.chap = n; ev.unshift(...L(S.chapters[n].text)); ev.unshift({ who: '', text: '― ' + S.chapters[n].title + ' ―', img: '' }); }
  }
  if (st.gold < CFG.debtLimit) { log('빚이 너무 불었다. 마왕이 간수장을 버렸다.', 'bad'); return ending('lose'); }
  return ev;
}
function newReq(ev) {
  const busy = new Set(st.req.map(q => q.fac));
  const cand = EXITS.filter(e => e.consume && e.fac && FAC[e.fac].zone === 'D' && open(e.id) && !busy.has(e.fac) && e.id !== 'extract' && !e.auto);
  if (!cand.length) return;
  const ex = pick(cand), m = month(), r = rng();
  let g = m < 3 ? 'ippan' : m < 5 ? (r < 0.6 ? 'ippan' : 'chu') : m < 7 ? (r < 0.5 ? 'chu' : 'kou') : (r < 0.3 ? 'named' : 'kou');
  if (ex.onlyGeneric && g === 'named') g = 'kou';
  const n = g === 'named' ? 1 : 1 + (rng() < 0.5 ? 1 : 0);
  const q = { fac: ex.fac, ex: ex.id, g, n, got: 0, due: st.day + CFG.coop.reqDays };
  st.req.push(q); const t = `${FAC[ex.fac].boss}「${CFG.grade[g].ja} 이상 ${n}명, ${ex.label}. ${CFG.coop.reqDays}일 안에」`;
  log('📜 ' + t, 'em'); ev.push({ who: FAC[ex.fac].boss, text: t.replace(/^.*?「|」$/g, ''), img: npcImg(ex.fac) });
}
const npcImg = f => `cg/_npc/${FAC[f].npc}.webp`;
const bgImg = f => `cg/_bg/${FAC[f].bg}.webp`;
function skipToEvent(max) { let ev = []; for (let i = 0; i < (max || 30) && !st.over; i++) { ev = nextDay(); if (ev.length || (st.day - 1) % 30 === 0) break; } return ev; }

// 依頼
const activeQuests = () => QUESTS.filter(q => !st.qdone[q.id] && st.day <= q.due + 0 && st.day >= q.due - 30);
function qprog(q) { return q.k === 'dp' ? dunPower() : st.q[q.k]; }
function checkQuests(ev) {
  for (const q of activeQuests()) {
    if (qprog(q) < q.n) continue;
    st.qdone[q.id] = 'ok'; const r = q.rw;
    if (r.gold) st.gold += r.gold; if (r.essence) st.essence += r.essence; if (r.jail) st.jailPlus += r.jail;
    log(`의뢰 달성: ${q.text}`, 'em');
    if (r.heroine) arrive(r.heroine.filter(id => !ownedIds().has(id)), '의뢰 보상').forEach(u => ev.push({ who: u.name, text: S.arrive[u.id] || '', img: img(u) }));
  }
}

// 出口
function demandLeft(id) { if (!CFG.demand[id]) return Infinity; if (!st.dem || st.dem.m !== month()) st.dem = { m: month() }; return CFG.demand[id] - (st.dem[id] || 0); }
function canExit(u, ex) {
  if (CFG.demand[ex.id] && demandLeft(ex.id) <= 0) return '이번 달 수요가 찼다 (다음 달까지)';
  if (ex.auto) return '내구도가 0이 되면 자동으로 폐기된다';
  if (!open(ex.id)) return `${CFG.unlock[ex.id]}일째에 해금`;
  if (ex.onlyGeneric && !u.generic) return '네임드 이상은 교수형 불가 (폐기는 네펜데스)';
  if (u.g === 'orange') {
    if (ex.id === 'organ') return '협회「의사 인건비가 더 든다」';
    if (ex.id === 'trunk') return '브로커「그럴 값어치가 없어」';
    if (['rent', 'smelt', 'extract', 'textbook', 'breed'].includes(ex.id)) return '마력 순환이 너무 약해서 못 쓴다';
  }
  if (ex.id === 'organ' && !st.organ) return '지금은 장기 의뢰가 없다';
  if (ex.rent && st.rentUsed >= CFG.rentSlots) return '오늘 대여 칸이 찼다';
  if (ex.rent && u.hp < 40) return '체력이 모자라다';
  return '';
}
function act(u, exId) {
  const ex = EXITS.find(e => e.id === exId), why = canExit(u, ex);
  if (why) return { err: why };
  const G = CFG.grade[u.g], inDorm = st.dorm.includes(u), lines = [];
  if (inDorm && ex.consume) lines.push(...L(S.betray, u.name, img(u)));
  let msg = '';
  if (ex.consume) {
    const base = G.meat * (u.broken ? 0.3 : 1);
    const cm = ex.fac && FAC[ex.fac].zone === 'D' ? coopMul(ex.fac) : 1;
    if (ex.prep) { st.kprep = st.kprep || []; const dishes = sceneGenres(ex).filter(g => (T(u).cg[g] || []).length); st.kprep.push({ u, step: 0, dish: dishes.length ? pick(dishes) : pick(ex.genres) }); msg = ' 납품'; }
    if (ex.pay && !ex.prep) { const v = Math.round(base * ex.pay * cm); st.gold += v; msg += ` ${v}G`; }
    if (ex.meat) { const v = Math.round(base * st.market[u.g] * cm); if (u.g !== 'orange') st.market[u.g] = Math.max(CFG.market.floor, st.market[u.g] - CFG.market.drop); st.gold += v; st.q.meat++; msg = `${v}G`; }
    if (ex.gold) { const v = Math.round(base * ex.gold); st.gold += v; msg += ` ${v}G`; if (ex.id === 'auction') st.q.auction++; }
    if (ex.organ) { const ok = G.meat >= CFG.grade[st.organ.need].meat; const v = Math.round(1000 * (ok ? 1 : 0.5) + G.meat * 0.5); st.gold += v; st.rel = Math.min(100, st.rel + (ok ? 3 : -2)); st.organ = null; st.q.organ++; msg = `장기 ${v}G`; }
    if (ex.dp && !ex.prep) { const v = Math.round(powerOf(u) * ex.dp * CFG.dpMul * (inDorm ? 1.5 : 1)); st.dp += v; msg += ` 마왕군+${v}`; }
    if (ex.eat && u.generic && (ex.id === 'cook' || ex.id === 'feed')) st.q.eat++;
    if (ex.exp) gainExp(G.pw);
    if (ex.cost) { const c = Math.round(G.meat * ex.cost); st.gold -= c; msg += ` 비용 ${c}G`; }
    if (ex.equip) { const n = Math.max(1, Math.round(powerOf(u) / 20)); st.equip += n; msg += ` 장비+${n}`;
      if (u.id === 'slayer') all().filter(x => x.id === 'rin').forEach(x => { x.pot *= 2; x.hin = 3; log('슬레이어의 칼날을 받은 검성 린이 「검신」으로 각성했다.', 'em'); }); }
    if (ex.army) { const n = Math.round((u.generic ? 2 : 6) * CFG.hinMul[u.hin] * (1 + u.love / 100)); st.army += n; msg += ` 병력+${n}`; if (!u.generic && rng() < 0.3) { st.army += 10; msg += ' (영웅급)'; } }
    if (ex.rp) { st.returned += ex.rp * G.pw / 10; msg += ' 토벌대↑'; }
    if (ex.rel) st.rel = Math.min(100, st.rel + ex.rel);
    if (ex.better) { st.q.return++; if (rng() < 0.2 + G.pw / 300) st.pendingBetter = Math.min(2, st.pendingBetter + 1); }
    if (ex.trunk) { const v = G.pw * CFG.trunkDp; st.dp += v; st.sold += G.pw; msg += ` 마왕+${v}`; }
    if (ex.eat) addSus(-CFG.sus.eat);
    if (ex.sus) addSus(CFG.sus[ex.sus]);
    if (ex.essence) { const n = 1 + u.hin; st.essence += n; msg += ` 엑기스+${n}`; }
    if (CFG.demand[ex.id]) { demandLeft(ex.id); st.dem[ex.id] = (st.dem[ex.id] || 0) + 1; }
    st.jail = st.jail.filter(x => x !== u); st.dorm = st.dorm.filter(x => x !== u);
  } else {
    st.rentUsed++; u.hp -= 40; u.dur = (u.dur ?? 100) - CFG.dur.rent; const v = Math.round(G.meat * 0.3 * (ex.fac && FAC[ex.fac].zone === 'D' ? coopMul(ex.fac) : 1)); if (ex.fac && FAC[ex.fac].zone === 'D') addCoop(ex.fac, 1); st.gold += v; if (ex.rel) st.rel = Math.min(100, st.rel + ex.rel); u.train += 0.5; msg = `${v}G`;
  }
  if (ex.fac && FAC[ex.fac].zone === 'D') {
    addCoop(ex.fac, CFG.coop.per);
    const q = st.req.find(q => q.ex === ex.id && gAtLeast(u.g, q.g));
    if (q && ++q.got >= q.n) { st.req = st.req.filter(x => x !== q); const v = Math.round(CFG.grade[q.g].meat * q.n * 0.8); st.gold += v; addCoop(q.fac, CFG.coop.win); log(`${FAC[q.fac].boss}의 의뢰 달성  ${v}G · 협력도 +${CFG.coop.win}`, 'em'); msg += `  의뢰 달성 ${v}G`; }
  }
  log(`${u.name} → ${ex.label}　${msg}`);
  const ev = []; checkQuests(ev);
  if (ex.prep) { const k = st.kprep[st.kprep.length - 1]; lines.push({ who: FAC.kitchen.boss, text: `【납품】요리장이 ${u.name}의 살을 꼬집어 본다. 「…${GJA[k.dish] || k.dish}(으)로 하지. 먼저 속부터 비워.」`, img: hasCode(u, 'KP1_check') ? img(u, 'KP1_check') : img(u) }, ...ev); return { lines }; }
  lines.push(...scene(u, sceneGenres(ex), msg), ...ev);
  if (!ex.consume && u.dur <= 0) lines.push(...wearOut(u));
  return { lines };
}
function gainExp(n) { st.exp += n; while (st.exp >= st.lv * 60) { st.exp -= st.lv * 60; st.lv++; log(`간수장 Lv${st.lv}`, 'em'); } }

// 育成・宿舎
function dormIn(u) {
  if (st.dorm.length >= CFG.jail.dorm) return { err: `숙소는 ${CFG.jail.dorm}명까지 (엔트리 ${CFG.jail.entry} + 예비 ${CFG.jail.dorm - CFG.jail.entry})` };
  st.jail = st.jail.filter(x => x !== u); st.dorm.push(u); u.love = Math.max(u.love, 10); u.entry = entries().length < CFG.jail.entry ? 1 : 0;
  log(`${u.name}을(를) 숙소에 들였다. 호감도가 열렸다.`, 'em');
  return { lines: [{ who: u.name, text: pick(S.dorm).replace(/\{名\}/g, u.name), img: T(u).cg.gift ? img(u, T(u).cg.gift[0]) : img(u) }] };
}
function setEntry(u) { if (!st.dorm.includes(u)) return { err: '숙소의 아이만' }; if (u.entry) { u.entry = 0; return {}; } if (entries().length >= CFG.jail.entry) return { err: `엔트리는 ${CFG.jail.entry}명까지` }; u.entry = 1; return {}; }
function dormOut(u) { st.dorm = st.dorm.filter(x => x !== u); st.jail.push(u); u.broken = 1; u.love = 0; u.entry = 0; log(S.broken.replace(/\{名\}/g, u.name), 'bad'); return { lines: [{ who: '', text: S.broken.replace(/\{名\}/g, u.name), img: img(u) }] }; }
function gift(u) { if (st.gold < 100) return { err: '돈이 모자라다' }; st.gold -= 100; u.love = Math.min(100, u.love + CFG.giftLove); return { lines: scene(u, ['gift', 'fullmoon'], `선물  호감도+${CFG.giftLove}`) }; }
function jailImg(u) { const h = T(u), code = CFG.meal[u.meal || 'dog'].code; return h.hog || ((h.cg.feeding || []).includes(code) ? img(u, code) : img(u)); }
function setMeal(u, k) { // 한 명씩 급식을 정한다
  const M = CFG.meal[k]; if (!M) return {}; u.meal = k; log(`${u.name}의 급식을 「${M.ko}」(으)로. 하루 ${M.cost}G · 체력+${M.hp}`);
  const has = (T(u).cg.feeding || []).includes(M.code); if (has) st.seen[u.id + '/' + M.code] = 1;
  return { lines: [{ who: u.name, text: `【${M.ko}】${M.text}`, img: has ? img(u, M.code) : img(u) }] };
}
const hasCode = (u, c) => Object.values(T(u).cg).some(a => a.includes(c));
function prepStep(i) {
  const k = (st.kprep || [])[i]; if (!k) return { err: '없다' }; if (k.step >= CFG.prep.length) return { err: '전처리가 끝났다. 조리하자' };
  const P = CFG.prep[k.step]; k.step++; const u = k.u, cs = P.codes.filter(c => hasCode(u, c));
  cs.forEach(c => { st.seen[u.id + '/' + c] = 1; }); log(`${u.name} 전처리: ${P.ko}`);
  return { lines: (cs.length ? cs : ['']).map((c, j) => ({ who: u.name, text: j === 0 ? `【${P.ko}】${P.text}${cs.length ? '' : '\n(CG 준비 중)'}` : '', img: c ? img(u, c) : img(u) })) };
}
function cookNow(i) {
  const k = (st.kprep || [])[i]; if (!k) return { err: '없다' }; const u = k.u, G = CFG.grade[u.g], ex = EXITS.find(e => e.id === 'cook');
  const mul = CFG.prepMul.base + CFG.prepMul.per * k.step, base = G.meat * (u.broken ? 0.3 : 1);
  const pay = Math.round(base * ex.pay * coopMul('kitchen') * mul), dp = Math.round(powerOf(u) * ex.dp * CFG.dpMul * mul);
  st.gold += pay; st.dp += dp; if (k.step >= CFG.prep.length) addCoop('kitchen', CFG.prepMul.fullCoop);
  st.kprep.splice(i, 1); st.q.cooked = (st.q.cooked || 0) + 1;
  const msg = `${pay}G 마왕군+${dp}${k.step < CFG.prep.length ? ` (전처리 ${k.step}/${CFG.prep.length} · 고기값×${mul.toFixed(1)})` : ''}`;
  log(`${u.name} → ${GJA[k.dish] || k.dish}  ${msg}`); const ev = []; checkQuests(ev);
  return { lines: [...scene(u, [k.dish], msg), ...ev] };
}
function kprepFinishAll() { while ((st.kprep || []).length) { while (st.kprep[0].step < CFG.prep.length) prepStep(0); cookNow(0); } }
function wearOut(u) { // 내구도를 다 쓴 아이: 네펜데스에 버려진다
  const ex = EXITS.find(e => e.id === 'dispose'), v = Math.round(powerOf(u) * ex.dp * CFG.dpMul);
  st.dp += v; addCoop('greenhouse', CFG.coop.per); addSus(-CFG.sus.eat);
  st.jail = st.jail.filter(x => x !== u); st.dorm = st.dorm.filter(x => x !== u);
  log(`${u.name}의 내구도가 다했다. 네펜데스에 버려졌다.  마왕군+${v}`, 'bad');
  return scene(u, sceneGenres(ex), `내구도 소진 · 폐기  마왕군+${v}`);
}
function train(u) { if (u.hp < 20) return { err: '체력이 모자라다' }; u.hp -= 20; u.dur = (u.dur ?? 100) - CFG.dur.train; u.train = Math.min(CFG.trainCap, u.train + CFG.trainGain + u.pot / 3000); log(`${u.name}을(를) 조교했다.`); return u.dur <= 0 ? { lines: wearOut(u) } : {}; }
const hinCost = u => CFG.hinCost * (u.hin + 1);
function feedEssence(u) {
  if (u.hin >= u.cap) return { err: `${CFG.hin[u.hin]}이(가) 상한${u.generic ? '' : ' (인챈트로 초월로)'}` };
  const need = hinCost(u); if (st.essence < need) return { err: `엑기스 ${need}개 필요 (보유 ${st.essence})` };
  st.essence -= need; u.hin++; log(`${u.name}이(가) ${CFG.hin[u.hin]}으로 올랐다.`, 'em'); return {};
}
function enchant(u) {
  if (!open('enchant')) return { err: `${CFG.unlock.enchant}일째에 해금` };
  const n = all().filter(x => x.g === 'named' || x.g === 'trans').length;
  if (n < 10) return { err: `네임드 이상 10명 필요 (지금 ${n}명)` };
  const mat = st.jail.filter(x => x.g === 'named' && x !== u).sort((a, b) => powerOf(a) - powerOf(b))[0];
  if (!mat) return { err: '재료로 쓸 감옥의 네임드가 없다' };
  st.jail = st.jail.filter(x => x !== mat); u.hin = 3; if (u.g === 'named') u.g = 'trans';
  log(`${mat.name}을(를) 재료로 ${u.name}을(를) 인챈트. 초월로.`, 'em'); return {};
}
function heroDrink() { if (st.essence < 1) return { err: '엑기스가 없다' }; st.essence--; gainExp(40); return {}; }
function bulkOrange(kind) {
  const os = st.jail.filter(u => u.g === 'orange'); if (!os.length) return { err: '오렌지가 없다' };
  if (!open(kind)) return { err: `${CFG.unlock[kind]}일째에 해금` };
  const cost = os.length * (kind === 'grind' ? 3 : 5); st.gold -= cost; st.dp += os.length * 4; st.q.bulk++; addCoop('barn', CFG.coop.per); addSus(-CFG.sus.bulk);
  st.jail = st.jail.filter(u => u.g !== 'orange');
  log(`오렌지 ${os.length}명을 ${kind === 'grind' ? '분쇄기' : '사료 냄비'}로  처리비 ${cost}G`);
  const ev = []; checkQuests(ev); const u = os[0], codes = Object.values(T(u).cg).flat();
  return { lines: [{ who: '', text: kind === 'grind' ? '호퍼 위에서 오렌지 헌터증이 한 장씩 벗겨져 나간다.' : '거대한 사료 냄비에 짚, 채소 찌꺼기와 함께 던져진다. 고블린이 지루한 얼굴로 휘젓는다.', img: codes.length ? img(u, codes[codes.length - 1]) : img(u) }, ...ev] };
}
function buyBlack(g) {
  if (!open('black')) return { err: `${CFG.unlock.black}일째에 해금` };
  const price = CFG.black[g]; if (st.gold < price) return { err: '돈이 모자라다' };
  const have = ownedIds(), pool = g === 'named' ? poolBy(h => h.tier === 'ネームド' && !have.has(h.id)) : poolBy(h => h.tier === '汎用' && gradeOf(h) === g);
  if (!pool.length) return { err: '재고가 없다' };
  st.gold -= price; const [u] = arrive([pick(pool)], '암시장에서 구입');
  return { lines: [{ who: u.name, text: S.arrive[u.id] || S.arrive._red, img: img(u) }] };
}
function expandJail() { if (st.gold < CFG.jail.stepCost) return { err: '돈이 모자라다' }; st.gold -= CFG.jail.stepCost; st.jailPlus += CFG.jail.step; log(`감옥 칸 +${CFG.jail.step}`); return {}; }
function castle() { const m = mine(), d = demonPower(); log(`마왕성: 간수장 ${m} vs 마왕 ${d}`, 'em'); return ending(m > d ? 'true' : 'lose'); }
function ending(k) {
  st.over = k; const lines = L(S.endings[k]);
  if (k === 'true' || k === 'lose') entries().forEach(u => lines.splice(-1, 0, { who: u.name, text: k === 'true' ? '……언제까지나 곁에.' : '', img: img(u) }));
  return lines;
}
// 牢があふれたら（維持費以外の罰：毎日 体力−10）
function overflow() { return Math.max(0, st.jail.length - jailCap()); }

const Core = {
  CFG, EXITS, QUESTS, FAC, GORD,
  init(gd, story) { GD = gd; S = story; HMAP = Object.fromEntries(GD.heroines.map(h => [h.id, h])); GJA = Object.fromEntries(GD.genres.map(g => [g.id, g.ko || g.ja])); },
  get st() { return st; }, set st(v) { st = v; },
  genreName: g => GJA[g] || g, prepStep, cookNow, kprepFinishAll, jailImg, setMeal, demandLeft, newGame, nextDay, skipToEvent, act, canExit, dormIn, dormOut, gift, train, feedEssence, enchant, heroDrink, bulkOrange, buyBlack, expandJail, castle, setEntry, entries, hinCost, coopMul, sceneGenres, genreLock, npcImg, bgImg,
  powerOf, dunPower, raidPower, demonPower, rankOf, nextRaidIn, jailCap, mine, month, open, img, unseenIn, activeQuests, qprog, gradeOf, overflow,
  hmap: () => HMAP, gja: () => GJA,
};
if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
