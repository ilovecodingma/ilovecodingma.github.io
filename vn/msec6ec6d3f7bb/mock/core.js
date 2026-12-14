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
  guilds: { // 12/15 대표 5길드 (物語_全ヒロイン.md) · 범용=협회 소속(기존 설정)
    hq: { ko: '협회 소속' }, silver: { ko: '백은기사단' }, church: { ko: '성광교회' }, yata: { ko: '야타가라스' }, fang: { ko: '비색의 송곳니' }, acad: { ko: '금성 그룹' }, free: { ko: '무소속' } },
  guildOf: { generic: 'hq', generic_b: 'hq', generic_c: 'hq', generic_h: 'hq', generic_m: 'hq', generic_m2: 'hq', generic_m3: 'hq', generic_s: 'hq', generic_s2: 'hq', generic_s3: 'hq', nurse: 'hq', researcher: 'hq', doctor: 'hq', hero: 'silver', rin: 'silver', slayer: 'silver', knight: 'silver', porter: 'silver', errand: 'silver', gymnast: 'silver', toy_s: 'silver', toy_s2: 'silver', washer: 'silver', cleaner: 'silver', saint: 'church', priest: 'church', healer_f: 'church', medic: 'church', lamp: 'church', runaway_h: 'church', onmyo: 'yata', miko2: 'yata', ninja: 'yata', sniper: 'yata', scout: 'yata', mapper: 'yata', trapper: 'yata', sorter: 'yata', looter: 'yata', berserker: 'fang', sling: 'fang', lieutenant: 'fang', tank_f: 'fang', archer_f: 'fang', runner: 'fang', carver: 'fang', digger: 'fang', gambler: 'fang', debtor: 'fang', bait: 'fang', mecha_y: 'acad', mecha_r: 'acad', mecha_b: 'acad', mecha_o: 'acad', sakura: 'acad', sena: 'acad', hina: 'acad', nana: 'acad', shizuku: 'acad', koharu: 'acad', trainee_f: 'acad', intern: 'acad', tamer: 'acad', cook: 'acad', sweeper: 'acad', streamer: 'acad', subject: 'acad' },
  bond: { mul: 1.5, pairs: [['saint', 'priest', '성녀와 사제'], ['slayer', 'rin', '선배와 후배'], ['sena', 'hina', '세나와 히나']] }, // 12/15 사용자: 주종·인연 관계는 이야기로 말고, 짝이 남아 있을 때 제련·엑기스 효과 ×1.5
  sus: { from: 0.85, rate: 8, eat: 2, bulk: 3, namedEntry: 0.1, breed: 2, smelt: 1, warn: 80 },
  meal: { // 감옥 급식 (ML1~3 그림)
    orc: { ko: '오크똥', code: 'ML1', cost: 0, hp: 5, text: '그릇에 오크 똥이 담겨 나왔다. 손발이 묶인 채 얼굴을 들이밀자 헛구역질 소리가 감옥에 번진다.' },
    dog: { ko: '개밥', code: 'ML2', cost: 1, hp: 10, text: '개밥 그릇이 바닥에 놓였다. 손을 쓸 수 없으니 얼굴을 묻는 수밖에 없다. 먹으면서 운다.' },
    normal: { ko: '일반식', code: 'ML3', cost: 4, hp: 20, text: '평범한 밥이 나왔다. 그래도 개처럼 핥아 먹어야 하는 건 같다. 얼굴을 찌푸린다.' },
  },
  prep: [ // 손질 (12/11 확정: 데려오기→살 검사→관장→배출→구토). 조리장 납품·오크 도축 공통. 씻기기·말리기 폐기
    { k: 'enema', ko: '관장', codes: ['KP4_enema', 'KP5_release'], text: '엉덩이에 호스가 꽂힌다. 배가 부풀 때까지 물을 넣고, 양동이 위에서 전부 쏟아 낸다.' },
    { k: 'vomit', ko: '구토', codes: ['KP3_vomit'], text: '입에 호스를 물려 위를 물로 채운다. 배를 누르자 양동이에 전부 토해 낸다.' },
  ],
  intro: ['BC1_drag', 'KP1_check', 'KP1'], // 데려오기·살 검사
  kill: [ // 오크 도축: 목 긋기 → 피 빼기(쭉 빼면 끝)
    { codes: ['BC3x_hook'], text: '묶인 채 거꾸로 매달린 목에 오크의 칼이 닿는다. 한 번에 긋는다.' },
    { codes: ['BC4_drain2'], text: '거꾸로 매달린 채 양동이로 피가 쏟아진다. 발버둥이 점점 약해진다.' },
    { codes: ['BC5_pale2'], text: '피가 완전히 빠졌다. 하얗게 질린 몸이 거꾸로 매달린 채 흔들린다. 머리 밑 양동이가 가득 찼다.' },
  ],
  prepMul: { base: 0.6, per: 0.2, fullCoop: 5, burst: 0.3, burstCoop: -5 }, // burst: 관장·구토를 넘치게 해 배가 터질 듯 부풀어 절명 → 그대로 조리
  burstText: { enema: '물이 멈추지 않는다. 배가 한계까지 부풀어 오르고, 비명이 끊긴다. 눈이 뒤집힌 채 더는 움직이지 않는다.', vomit: '위가 터질 만큼 물이 찼다. 입가로 물이 넘쳐흐르고, 몸이 한 번 크게 경련하더니 그대로 늘어진다.' }, // 고기값 배율 = 0.6 + 0.1×끝낸 단계 (4단계=1.0)
  meatPre: { // 도축 출하 전 처리 (오크 도축장) → 그다음 공통 흐름(데려오기→살 검사→관장→배출→구토→목 긋기→피 빼기)
    none: { ko: '그대로', mul: 1, coop: 0, codes: [] },
    water: { ko: '물 먹여 무게 늘리기', mul: 1.3, coop: -8, codes: ['WT1_water', 'WT2_weigh', 'WT2b_vomit'], text: '도축장은 무게로 값을 매긴다. 입에 호스를 물려 배가 불룩해질 때까지 물을 먹이고 저울에 올린다.' },
    enema: { ko: '관장시키기', mul: 1.05, coop: 6, codes: ['EN0_enema', 'EN1_bucket', 'EN2_weigh'], text: '오크 도축장이 좋아하는 깨끗한 고기. 장을 비워 내고 저울에 올린다.' },
  },
  demand: { meat: 6, auction: 2, vvip: 1, pet: 1, stuff: 1, trunk: 2 }, // 한 달에 시장이 받아주는 수 (파는 출구)
  dur: { rent: 25, train: 10 }, // 내구도: 대여·조교로 줄고 회복 없음. 0이면 자동으로 네펜데스 폐기
  dormOn: true, entryMulJail: 2.2, // 숙소(평상복·배신·선물 CG)가 나올 때까지 숨김
  trial: { on: false, endDay: 61 }, // 体験版：2か月目の終わりで切る
  relTier: { chu: 30, kou: 60, named: 80, trans: 90 },
  market: { drop: 0.15, floor: 0.2, recover: 0.15 },
  amarket: { ch: ['auction', 'vvip', 'launder', 'organ', 'return', 'pet', 'stuff'], drop: 0.12, floor: 0.35, recover: 0.03, max: 1.4, karma: { launder: 2, auction: 1, vvip: 2, organ: 1 } },
  dmarket: { ch: ['cook', 'feed', 'liquor', 'fish', 'egg', 'fert', 'extract', 'smelt', 'rent', 'trunk', 'hang'], drop: 0.1, floor: 0.4, recover: 0.04, max: 1.3 }, // 12/15 던전 쪽도 한 판로로만 벌면 떨어진다
  karmaRaid: 200, karmaWarn: [30, 60], // 카르마(대중의 의혹) → 월말 토벌대 ×(1+카르마/200) // 12/15 협회 세탁 시장: 판로마다 시세. 몰아 팔면 떨어지고, 쉬면 수요가 쌓여 1.0 넘어 ×1.4까지 오른다
  pact: { sus: 1, envoyG: 'kou', tHp: 25, tBonus: 0.07, tMax: 0.28, hHp: 60, repSus: 15, repCut: 0.25, repRel: 10 }, // 강한 고문(hHp): 협회 비밀 1개 → 마왕에게 알리면 의심−15·이번 달 토벌대−25%·협회 관계−10 // 사자 고문: 협회 단가를 털어놓게 해서 밀약 후 협회 판매가↑ // 12/14 밀약=간수장 개인×협회. 맺기 전엔 협회 판로 없음(돈 지옥), 맺은 뒤엔 협회에 팔 때마다 마왕 의심↑
  quota: { base: 500, per: 150, ok: -10, ng: 12, reward: 200 }, // 12/14 「한 달 = 한 막」: 마왕의 월간 납품 할당(마왕군 증가량)
  sortie: { // 12/14 출격: 마물 병력+데려간 히로인으로 도시 구역을 털어 헌터를 잡아 온다
    army0: 20, troopPw: 8, buyN: 10, buyBase: 25, few: 10, fewAdd: 0.1, trainSafe: 3, deck: 1.5, rationMul: 2, rationAdd: 30, shieldCut: 0.3, decoyCut: 0.5, karmaDiv: 600,
    esc: { orange: 0.15, ippan: 0.2, chu: 0.25, kou: 0.3, named: 0.4, trans: 0.5 }, // 전투 용도 도주 기본값 (조교 부족일 때). 등급 높을수록 잘 도망
    regions: [
      { id: 'port', bg: 'BG30', ko: '항구 창고가', day: 1, cost: 50, pw: 130, g: { ippan: 0.8, chu: 0.2 }, n: [1, 2], np: 0.04, named: ['sling', 'berserker', 'lieutenant'], rp: 3, karma: 1 },
      { id: 'factory', bg: 'BG31', ko: '공장지대', day: 1, cost: 80, pw: 200, g: { ippan: 0.5, chu: 0.4, kou: 0.1 }, n: [1, 3], np: 0.06, named: ['mecha_y'], rp: 5, karma: 1 },
      { id: 'campus', bg: 'BG32', ko: '대학가', day: 15, cost: 110, pw: 300, g: { chu: 0.5, kou: 0.5 }, n: [1, 3], np: 0.1, named: ['koharu', 'nana', 'shizuku'], rp: 8, karma: 2 },
      { id: 'night', bg: 'BG33', ko: '유흥가', day: 31, cost: 140, pw: 420, g: { chu: 0.3, kou: 0.7 }, n: [2, 3], np: 0.12, named: ['ninja', 'onmyo', 'miko2', 'sniper'], rp: 10, karma: 2 },
      { id: 'biz', bg: 'BG34', ko: '업무지구', day: 61, cost: 180, pw: 560, g: { kou: 1 }, n: [2, 3], np: 0.15, named: ['knight', 'saint', 'priest'], rp: 14, karma: 3 },
      { id: 'branch', bg: 'BG35', ko: '협회 지부 앞', day: 61, cost: 220, pw: 760, g: { kou: 1 }, n: [2, 4], np: 0.25, named: ['rin', 'slayer', 'hero'], rp: 20, karma: 15, branch: 1 },
    ],
  },
  freeze: { base: 10, min: 0.5, max: 2.4, step: 0.3, old: 30, oldMul: 0.4, dp: 1 }, // 12/14 냉동 재고: 오렌지를 얼려 두고 인육 시세가 오르면 판다
  rentSlots: 3, rent: { rent: { days: 2, cap: 3, pay: 0.35 }, textbook: { days: 3, cap: 2, pay: 0.4 } }, // 대여: 며칠 나갔다 돌아옴, 대여처마다 자리 수
  order: { every: 6, from: 20, days: 10 }, // 주문형 판매
 plunderEvery: 7, organEvery: 21, accidentFrom: 31,
  black: { chu: 600, kou: 1200, named: 4000 },
  unlock: { cook: 1, feed: 1, meat: 1, dispose: 1, return: 1, rent: 31, hang: 1, extract: 31, mash: 31, grind: 31, bundle: 31, massacre: 1, auction: 61, smelt: 61, breed: 61, textbook: 61, vvip: 91, pet: 91, stuff: 91, trunk: 91, organ: 1, black: 91, enchant: 121 },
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
  { id: 'rent', side: 'D', fac: 'nursery', label: '대여 (벌레·알·비료·물통·변소)', genres: ['bug_service', 'bugs', 'egg', 'farm_pest', 'fertilizer', 'water_tank', 'latrine'], consume: 0, rent: 1, note: '돌아오면 체력 −40 · 내구도 −25' },
  { id: 'meat', side: 'D', fac: 'slaughter', label: '도축해서 고기로 출하', genres: ['water_feed', 'enema'], consume: 1, meat: 1, note: '시세대로 팔림 · 팔수록 떨어짐' },
  { id: 'hang', side: 'D', fac: 'slaughter', label: '교수형', genres: ['execution'], consume: 1, pay: 0.1, dp: 0.1, eat: 1, note: '바로 처분 · 자리를 비움' },
  { id: 'dispose', side: 'D', fac: 'greenhouse', label: '폐기 (네펜데스)', genres: ['disposal', 'misc'], consume: 1, dp: 0.15, eat: 1, auto: 1, note: '내구도가 다 된 아이가 여기서 죽는다 (자동)' },
  { id: 'auction', side: 'A', fac: 'assoc', label: '경매에 내놓기', genres: ['auction'], consume: 1, gold: 2, rp: 0.4, rel: 2, note: '고기값×2 · 토벌대↑' },
  { id: 'vvip', side: 'A', fac: 'assoc', label: 'VVIP 전시회·처형쇼', genres: ['strangle'], consume: 1, gold: 3, rp: 0.6, rel: 4, note: '고기값×3 · 격이 높을수록 큰 흥행' },
  { id: 'textbook', side: 'A', fac: 'assoc', label: '협회 교보재·변기로 대여', genres: ['textbook', 'assoc_toilet'], consume: 0, rent: 1, rel: 1, note: '협회 관계↑ · 돌아오면 체력 −40 · 내구도 −25' },
  { id: 'breed', side: 'A', fac: 'assoc', label: '연구소 교배 교환', genres: ['breeding'], consume: 1, army: 1, sus: 'breed', note: '병력을 받음 · 마왕이 의심' },
  { id: 'organ', side: 'A', fac: 'assoc', label: '장기 의뢰에 내기', genres: ['organ'], consume: 1, organ: 1, note: '의뢰가 있을 때만 · 1,000G' },
  { id: 'launder', side: 'A', fac: 'assoc', label: '신원 세탁 → 성노예로', genres: [], consume: 1, gold: 4, rel: 1, note: '오렌지 전용 · 대놓고는 못 판다 — 행방불명 처리 후 해외 업소로' }, // 12/15 사용자: 서민도 협회에선 돌려서 팔면 이익
  { id: 'return', side: 'A', fac: 'assoc', label: '협회에 반납', genres: [], consume: 1, gold: 0.5, rp: 1, rel: 6, better: 1, note: '협회 관계↑↑ · 토벌대↑↑' },
  { id: 'pet', side: 'A', fac: 'assoc', label: 'VVIP 애완 인형으로 판매', genres: ['pet'], consume: 1, gold: 2.5, rp: 0.5, rel: 3, note: '고기값×2.5 · 저택 사냥개의 신부 · 판매 후 소식' }, // 12/14 LD
  { id: 'stuff', side: 'A', fac: 'assoc', label: '박제로 납품 (VVIP 수집가)', genres: ['tx'], consume: 1, gold: 3.5, rp: 0.5, rel: 3, note: '고기값×3.5 · 저택에 전시' }, // 12/14 TX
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
const raidPower = () => Math.round((CFG.raid.base * Math.pow(CFG.raid.growth, month() - 1) + st.returned * CFG.raid.perReturn) * (1 - (st.raidCut || 0)) * (1 + (st.karma || 0) / CFG.karmaRaid));
const demonPower = () => dunPower(); // ダンジョン戦力＝魔王の力
const rankOf = p => { let r = 'F'; for (const [k, v] of CFG.rank) if (p >= v) r = k; return r; };
const nextRaidIn = () => 30 - ((st.day - 1) % 30);
const jailCap = () => CFG.jail.cap + st.jailPlus;
const entries = () => CFG.dormOn ? st.dorm.filter(u => u.entry) : st.jail.slice().sort((a, b) => powerOf(b) - powerOf(a)).slice(0, CFG.jail.entry); // 숙소가 꺼져 있으면 감옥에서 힘 센 5명
const mine = () => Math.round(st.lv * 40 + st.equip * 60 + st.army * 20 + entries().reduce((a, u) => a + powerOf(u) * (1 + u.love / 100) * (CFG.dormOn ? CFG.entryMul : CFG.entryMulJail), 0)); // 看守長側（魔王に隠れて蓄える）
const coopMul = f => CFG.coop.mulMin + (CFG.coop.mulMax - CFG.coop.mulMin) * (st.coop[f] || 0) / 100;
const gAtLeast = (g, min) => GORD.indexOf(g) >= GORD.indexOf(min);
function sceneGenres(ex) { if (!ex.fac || FAC[ex.fac].zone !== 'D') return ex.genres; const c = st.coop[ex.fac] || 0; return ex.genres.filter((g, i) => c >= CFG.coop.sceneAt[Math.min(i, 2)]); }
function genreLock(ex, i) { if (!ex.fac || FAC[ex.fac].zone !== 'D') return 0; const need = CFG.coop.sceneAt[Math.min(i, 2)]; return (st.coop[ex.fac] || 0) >= need ? 0 : need; }
function addSus(n) { st.sus = Math.max(0, Math.min(100, st.sus + n)); }
function addCoop(f, n) { st.coop[f] = Math.max(0, Math.min(100, (st.coop[f] || 0) + n)); }
const all = () => st.jail.concat(st.dorm, (st.out || []).map(o => o.u), (st.kprep || []).map(k => k.u));
function img(u, code) { const h = T(u); if (code) return `cg/${u.id}/${code}.webp`; if (h.portrait) return h.portrait; for (const k in h.cg) return `cg/${u.id}/${h.cg[k][0]}.webp`; return ''; }
const L = (arr, name, im) => arr.map(([w, t], i) => ({ who: (w || '').replace('{名}', name || ''), text: t.replace(/\{名\}/g, name || ''), img: i === 0 ? (im || '') : undefined }));
function log(t, cls) { st.log.unshift({ d: st.day, t, cls: cls || '' }); if (st.log.length > 300) st.log.length = 300; }

function newGame(seed) {
  st = { seed: seed || (Date.now() & 0xffffff), day: 1, gold: 800, dp: CFG.dpStart, returned: 0, sold: 0, rel: 10, army: CFG.sortie.army0, karma: 0, pact: 0, envoyN: 0, lv: 1, exp: 0, equip: 0, essence: 0,
    chap: 0, jail: [], dorm: [], sus: 0, coop: {}, req: [], seen: {}, market: {}, log: [], organ: null, rentUsed: 0, uid: 1, over: null, jailPlus: 0, warned: {},
    tut: 0, q: { eat: 0, return: 0, meat: 0, bulk: 0, organ: 0, auction: 0 }, qdone: {}, pendingBetter: 0 };
  for (const k in CFG.grade) st.market[k] = 1; st.amk = {}; for (const c of CFG.amarket.ch.concat(CFG.dmarket.ch)) st.amk[c] = 1;
  for (const f in FAC) if (FAC[f].zone === 'D') st.coop[f] = CFG.coop.start;
  const sak = mk('sakura'); st.jail.push(sak);
  for (let i = 0; i < 5; i++) st.jail.push(mk(pick(poolBy(h => gradeOf(h) === 'ippan'))));
  log('서장: 첫 토벌대 생존자 6명이 입고되었다.', 'em');
  const pro = L(S.prologue, '', ''); const k = pro.findIndex(l => l.text.includes('그중 한 명')); if (k >= 0) pro[k].img = img(sak, (T(sak).cg.intake || [])[0]);
  newGoals();
  quotaNew();
  return [...pro, ...scene(sak, ['intake'], '입고·신체검사'), ...L(S.prologueEnd, '사쿠라', img(sak))];
}
const poolBy = f => GD.heroines.filter(h => (h.license !== 'orange' || gradeOf(h) === 'orange') && f(h)).map(h => h.id); // 주황 헌터증(무소속 포함)은 정규 입고에 안 섞임 — 사고로만
const ownedIds = () => new Set(all().map(u => u.id));

// ジャンルの CG を順に（新しい場面は回想に入る）
function scene(u, genres, head) {
  const out = []; let fresh = 0;
  for (const gid of genres) {
    const codes = T(u).cg[gid] || [];
    codes.forEach((c, i) => { const key = u.id + '/' + c; if (!st.seen[key]) { st.seen[key] = 1; fresh++; } out.push({ who: u.name, text: i === 0 ? `【${GJA[gid] || { pet: 'VVIP 애완 인형', tx: '박제', gk: '고블린 조리' }[gid] || gid}】${head || ''}` : '', img: img(u, c) }); });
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
const maleShare = () => Math.min(0.8, (st.karma || 0) / 100);
function raidArrivals() { // 協会関係で入荷の等級が上がる（0〜29 オレンジ・汎用／30〜 中級／60〜 高級／80〜 ネームド毎月／90〜 超越侵攻）
  const rel = st.rel, T_ = CFG.relTier, out = [], have = ownedIds();
  const n0 = 4 + Math.floor(rel / 15), male = maleShare(), n = Math.max(1, Math.round(n0 * (1 - male))); st.lastMale = n0 - n; // 12/15 카르마↑ → 써먹지 못하는 남자 헌터가 섞여 여자 자리가 준다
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
  const g0 = st.gold, earned = g0 - ((st.ds || {}).gold ?? g0), dpUp = st.dp - ((st.ds || {}).dp ?? st.dp);
  st.day++; const ev = [];
  if ((st.karma || 0) > 0 && rng() < st.karma / CFG.sortie.karmaDiv) { // 카르마: 대규모 헌터 토벌
    const lostA = Math.round(st.army * 0.5), fr = st.jail.filter(u => u.g !== 'orange').slice(0, 2); st.army -= lostA; st.jail = st.jail.filter(u => !fr.includes(u)); st.karma = Math.round(st.karma / 2); st.returned += 20;
    log(`⚔ 대규모 헌터 토벌! 병력 −${lostA}${fr.length ? ` · ${fr.map(u => u.name).join('·')} 구출됨` : ''}`, 'bad'); ev.push({ img: 'cg/_bg/BG38.webp', who: '', text: `【대규모 토벌】쌓인 카르마에 협회가 칼을 뺐다. 헌터 수십 명이 감옥 층까지 밀고 들어왔다.\n병력 −${lostA}${fr.length ? `, ${fr.map(u => u.name).join('·')}을(를) 빼앗겼다` : ''}.` });
  }
  { const F = CFG.freeze; st.fzp = Math.max(F.min, Math.min(F.max, (st.fzp || 1) + (rng() - 0.5) * 2 * F.step)); }
  if (CFG.trial.on && st.day > CFG.trial.endDay) return ending('trial');
  const jailUp = st.jail.reduce((a, u) => a + (u.g === 'orange' ? CFG.jail.upkeepOrange : CFG.jail.upkeep), 0);
  st.gold -= jailUp + st.dorm.length * CFG.jail.dormUpkeep;
  for (const k in st.market) st.market[k] = Math.min(1, st.market[k] + CFG.market.recover);
  st.amk = st.amk || {}; if (st.pact) for (const c of CFG.amarket.ch) st.amk[c] = Math.min(CFG.amarket.max, (st.amk[c] ?? 1) + CFG.amarket.recover);
  st.karma = Math.max(0, (st.karma || 0) - 0.3); // 대중은 천천히 잊는다
  for (const c of CFG.dmarket.ch) st.amk[c] = Math.min(CFG.dmarket.max, (st.amk[c] ?? 1) + CFG.dmarket.recover);
  for (const w of CFG.karmaWarn) if ((st.karma || 0) >= w && !st.warned['k' + w]) { st.warned['k' + w] = 1; ev.push({ who: '', text: w === CFG.karmaWarn[0] ? '【여론】인터넷에 「SSS급 던전 실종자, 요즘 너무 많지 않아?」라는 글이 돌기 시작했다. 협회는 「토벌 강화」를 발표해야 한다. (월말 토벌대 강화)' : '【여론】방송사가 실종자 유족 인터뷰를 내보냈다. 협회는 체면 때문에라도 큰 토벌대를 보낼 수밖에 없다.' }); log(`카르마 ${w} — 대중이 이상함을 감지했다`, 'bad'); }
  st.rentUsed = 0;
  for (const o of (st.out || []).slice()) if (st.day >= o.back) { // 대여에서 돌아온다
    st.out = st.out.filter(x => x !== o); const u = o.u, ex = EXITS.find(e => e.id === o.ex), RC = CFG.rent[o.ex], G = CFG.grade[u.g];
    const D = ex.fac && FAC[ex.fac].zone === 'D', v = Math.round(G.meat * RC.pay * RC.days * (D ? coopMul(ex.fac) : 1) * (u.broken ? 0.5 : 1));
    st.gold += v; if (D) addCoop(ex.fac, 1); if (ex.rel) st.rel = Math.min(100, st.rel + ex.rel); u.hp = Math.max(0, u.hp - 40); u.dur = (u.dur ?? 100) - CFG.dur.rent; u.train += 0.5;
    if (u.dur <= 0) { log(`${u.name}은(는) 대여처(${ex.label})에서 끝내 돌아오지 못했다. 대금 ${v}G`, 'bad'); ev.push({ who: '', text: `${u.name}이(가) 대여처에서 숨이 끊어졌다. 돌아온 건 대금 봉투와 헌터증뿐이다.`, img: img(u) }); addCoop('greenhouse', 1); continue; }
    st.jail.push(u); log(`${u.name} 대여에서 돌아옴  ${v}G · 내구도 ${u.dur}`);
  }
  orderTick(ev); newsTick(ev);
  if (st.day === 4) envoyArrive(ev); // 첫 사자는 4일째에 (이후 달마다)
  st.dorm.forEach(u => { u.love = Math.min(100, u.love + CFG.loveDay); u.train = Math.min(CFG.trainCap, u.train + u.pot / 5000); });
  const g1 = st.gold; st.jail.forEach(u => { const M = CFG.meal[u.meal || 'dog']; st.gold -= M.cost; u.hp = Math.min(100, u.hp + M.hp); });
  if (overflow()) { st.jail.forEach(u => { u.hp = Math.max(0, u.hp - 10); }); log(`감옥이 넘쳤다 (${st.jail.length}/${jailCap()}). 전원 체력 −10`, 'bad'); }
  st.bill = { day: st.day - 1, earned, dpUp, upkeep: g0 - g1, meal: g1 - st.gold, gold: st.gold, jail: st.jail.length, cap: jailCap() };
  // 魔王の疑心：看守長側が魔王に近づくほど・ネームドをエントリーに囲うほど
  const ratio = mine() / Math.max(1, dunPower());
  addSus(Math.max(0, ratio - CFG.sus.from) * CFG.sus.rate + entries().filter(u => !u.generic).length * CFG.sus.namedEntry);
  if (st.sus >= CFG.sus.warn && !st.warned.sus) { st.warned.sus = 1; ev.push({ who: '마왕', text: S.susWarn }); }
  if (st.sus >= 100) { log('마왕의 의심이 가득 찼다. 불려 간다.', 'bad'); ev.push({ who: '마왕', text: S.susMax }); return ev.concat(castle()); }
  // 施設長の依頼
  for (const q of st.req.slice()) if (st.day > q.due) { st.req = st.req.filter(x => x !== q); addCoop(q.fac, -CFG.coop.lose); log(`${FAC[q.fac].boss}의 의뢰를 방치했다. 협력도 −${CFG.coop.lose}`, 'bad'); }
  if (st.day >= CFG.coop.reqFrom && st.day % CFG.coop.reqEvery === 0) newReq(ev);
  for (const q of QUESTS) if (!st.qdone[q.id] && q.due - 30 >= 2 && st.day === q.due - 30) { const w = q.who === 'A' ? '협회장의 사자' : q.who === 'demon' ? '마왕' : FAC[q.who].boss; log(`📜 새 의뢰 (${w}): ${q.text}`, 'em'); ev.push({ who: w, text: `【새 의뢰】${q.text}\n기한: ${q.due}일째까지`, img: q.who === 'A' ? npcImg('assoc') : q.who === 'demon' ? '' : npcImg(q.who) }); }
  if (st.dorm.length && rng() < 0.3) { const u = pick(st.dorm); log('❦ ' + pick(S.dorm).replace(/\{名\}/g, u.name)); }
  // 解放のお知らせ
  for (const [id, d] of Object.entries(CFG.unlock)) if (d > 1 && d === st.day) log(`🔓 해금: ${(EXITS.find(e => e.id === id) || { label: { black: '암시장', enchant: '인챈트', organ: '장기 의뢰', mash: '사료 냄비', grind: '분쇄기' }[id] || id }).label}`, 'em');
  // 定期略奪
  if (st.day % CFG.plunderEvery === 0) {
    const n = 2 + (rng() < 0.5 ? 1 : 0), gen = poolBy(h => h.tier === '汎用' && gradeOf(h) !== 'orange');
    arrive(Array.from({ length: n }, () => { const want = st.rel >= 45 && rng() < 0.4 ? 'chu' : 'ippan'; return pick(gen.filter(id => gradeOf(HMAP[id]) === want)); }), '정기 약탈');
  }
  // 事故
  if (st.day >= CFG.accidentFrom && st.day - (st.lastAcc || 0) >= 10 && rng() < 0.04 + st.rel / 1000) { st.lastAcc = st.day; // 돌발: 가끔 떼거지로, 최소 10일 간격
    const p = poolBy(h => gradeOf(h) === 'orange'), ids = Array.from({ length: 15 }, () => pick(p)); if (rng() < 0.3) ids[0] = 'indie'; const got = arrive(ids, '사고 (오렌지)');
    ev.push({ who: '', text: '【돌발】' + S.accident + '\n오렌지 헌터증이 15장. 팔리지도 않고, 두면 손해, 버리는 데도 돈이 든다.', img: img(got[0]) });
  }
  // 臓器依頼
  if (st.pact && st.day % CFG.organEvery === 0) {
    const r = rng(), need = r < 0.55 ? 'ippan' : r < 0.85 ? 'chu' : 'named';
    st.organ = { need, until: st.day + 7 };
    const t = S.organ[0].replace('{客}', pick(['어느 지방 의원', '협회 이사', '재벌 회장', 'S급 헌터'])).replace('{格}', CFG.grade[need].ja);
    log('🩺 ' + t, 'em'); ev.push({ who: '', text: t + '\n' + S.organ[1] });
  }
  if (st.organ && st.day > st.organ.until) { st.rel = Math.max(0, st.rel - 8); log('장기 의뢰를 방치했다. 협회 관계 −8', 'bad'); st.organ = null; }
  // 依頼の期限
  for (const q of activeQuests()) if (st.day > q.due && (st.pact || q.who !== 'A')) { st.qdone[q.id] = 'fail'; if (q.who === 'A') st.rel = Math.max(0, st.rel - 5); log(`의뢰 실패: ${q.text}`, 'bad'); }
  checkQuests(ev);
  // 月末
  if ((st.day - 1) % 30 === 0) {
    const rp = Math.round((CFG.raid.base * Math.pow(CFG.raid.growth, month() - 2) + st.returned * CFG.raid.perReturn) * (1 - (st.raidCut || 0)) * (1 + (st.karma || 0) / CFG.karmaRaid)), dp = dunPower(); st.raidCut = 0;
    log(`⚔ 토벌대 ${rp} vs 마왕군 ${dp}`, rp > dp ? 'bad' : 'em');
    const bt = { who: '', text: rp > dp ? '마왕군이 밀렸다. 토벌대가 감옥까지 들이닥친다.' : '마왕군이 토벌대를 막아 냈다.', battle: { rp, dp, win: dp >= rp }, img: rp > dp ? 'cg/_bg/BG40.webp' : 'cg/_bg/BG39.webp' };
    if (rp > dp) return [bt, ...ending('free')];
    if (dp >= CFG.doomAt) { if (st.warned.doom) return ending('doom'); st.warned.doom = 1; ev.push({ who: '', text: '던전이 너무 부풀었다. 다음 달 말까지 마왕성에 가지 않으면 지상으로 넘친다.' }); }
    ev.push(bt, { who: '', text: S.raidWin });
    quotaSettle(ev); envoyArrive(ev);
    if (st.rel >= CFG.relTier.trans && !st.warned['trans' + month()]) { st.warned['trans' + month()] = 1; const tr = poolBy(h => h.tier === '超越' && !ownedIds().has(h.id)); if (tr.length) { const [u] = arrive([pick(tr)], '초월의 침공 (포획)'); ev.push({ who: '', text: S.transInvade }, { who: u.name, text: S.arrive[u.id] || S.arrive._red, img: img(u) }); } }
    const ra = raidArrivals(); if (st.lastMale) { st.dp += st.lastMale * 3; ev.push({ who: '', text: `토벌대에 섞여 온 남자 헌터 ${st.lastMale}명. 여론이 시끄러워지자 협회가 보낸 강한 놈들이다. 쓸 데가 없다. 시체는 마물 사료로. (마왕군 +${st.lastMale * 3})` }); }
    arrive(ra, '토벌대 생존자').filter(u => !u.generic).forEach(u => ev.push({ who: u.name, text: S.arrive[u.id] || S.arrive._red, img: img(u) }));
    for (const n of [1, 2, 3]) if (st.chap < n && st.day >= S.chapters[n].day) { st.chap = n; ev.unshift(...L(S.chapters[n].text)); ev.unshift({ who: '', text: '― ' + S.chapters[n].title + ' ―', img: '' }); }
  }
  if (st.gold < CFG.debtLimit) { log('빚이 너무 불었다. 마왕이 간수장을 버렸다.', 'bad'); return ending('lose'); }
  newGoals();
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
  if (ex.side === 'A' && !st.pact) return '밀약 전 — 협회와 거래할 길이 없다 (협회 사자를 풀어 주면 열린다)';
  if (!open(ex.id)) return `${CFG.unlock[ex.id]}일째에 해금`;
  if (ex.onlyGeneric && !u.generic) return '네임드 이상은 교수형 불가 (폐기는 네펜데스)';
  if (ex.id === 'launder' && u.g !== 'orange') return '오렌지 전용 (서민을 돌려서 파는 루트)';
  if (u.g === 'orange') {
    if (ex.id === 'trunk') return '브로커「그럴 값어치가 없어」';
    if (ex.id === 'pet' || ex.id === 'stuff') return 'VVIP「서민은 안 산다」';
    if (['rent', 'smelt', 'extract', 'textbook', 'breed'].includes(ex.id)) return '마력 순환이 너무 약해서 못 쓴다';
  }
  if (ex.id === 'organ' && !st.organ) return '지금은 장기 의뢰가 없다';
  if (ex.rent && (st.out || []).filter(o => o.ex === ex.id).length >= CFG.rent[ex.id].cap) return `대여처 자리가 찼다 (${CFG.rent[ex.id].cap}명)`;
  if (ex.rent && u.hp < 40) return '체력이 모자라다';
  return '';
}
const guildOf = u => CFG.guilds[CFG.guildOf[u.id] || 'free'];
const amk = id => (st.amk && st.amk[id] !== undefined) ? st.amk[id] : 1;
const mkOf = ex => ex.side === 'A' ? CFG.amarket : CFG.dmarket;
function bondOf(u) { const all = st.jail.concat(st.dorm); for (const [a, b, ko] of CFG.bond.pairs) { const o = u.id === a ? b : u.id === b ? a : null; if (o && all.some(x => x !== u && x.id === o)) return { ko, other: o }; } return null; }
function act(u, exId, opt) {
  const ex = EXITS.find(e => e.id === exId), why = canExit(u, ex);
  if (why) return { err: why };
  const G = CFG.grade[u.g], inDorm = st.dorm.includes(u), lines = [];
  const defer = ex.prep || ex.meat, pk = (opt && opt.pre) || 'none', pre = null;
  if (inDorm && ex.consume) lines.push(...L(S.betray, u.name, img(u)));
  let msg = '';
  if (ex.consume) {
    const base = G.meat * (u.broken ? 0.3 : 1);
    const cm = ex.fac && FAC[ex.fac].zone === 'D' ? coopMul(ex.fac) : 1;
    if (defer) { st.kprep = st.kprep || []; const dishes = sceneGenres(EXITS.find(e => e.id === 'cook')).filter(g => (T(u).cg[g] || []).length); st.kprep.push({ u, step: 0, pre: ex.meat ? pk : '', dest: ex.meat ? 'meat' : 'cook', dish: ex.meat ? '' : dishes.length ? pick(dishes) : pick(ex.genres) }); msg = ' 손질 대기'; }
    if (ex.pay && !ex.prep) { const v = Math.round(base * ex.pay * cm * amk(ex.id)); st.gold += v; msg += ` ${v}G`; }
    if (ex.meat && !defer) { const v = Math.round(base * st.market[u.g] * cm * pre.mul); if (pre.coop) { addCoop('slaughter', pre.coop); if (pre.coop < 0) log(`오크 도축장이 물 먹인 고기를 눈치챘다. 협력도 ${pre.coop}`, 'bad'); } if (u.g !== 'orange') st.market[u.g] = Math.max(CFG.market.floor, st.market[u.g] - CFG.market.drop); st.gold += v; st.q.meat++; msg = `${v}G`; }
    if (ex.side === 'A') addSus(CFG.pact.sus);
    const am = amk(ex.id), MK = mkOf(ex); if (st.amk && st.amk[ex.id] !== undefined) st.amk[ex.id] = Math.max(MK.floor, st.amk[ex.id] - MK.drop);
    if (ex.side === 'A' && CFG.amarket.karma[ex.id]) st.karma = (st.karma || 0) + CFG.amarket.karma[ex.id];
    if (ex.gold) { const v = Math.round(base * ex.gold * am * (ex.side === 'A' ? 1 + (st.pactBonus || 0) : 1)); st.gold += v; msg += ` ${v}G`; if (ex.id === 'auction') st.q.auction++; }
    if (ex.id === 'vvip') { const sc = u.g === 'trans' ? ['블록버스터 흥행', '초월급 헌터의 처형쇼. 표는 몇 달 전에 동났고, 협회 윗선이 맨 앞줄을 차지했다.'] : u.g === 'named' ? ['대형 쇼', 'TV에서만 보던 네임드 헌터의 처형쇼. 객석이 꽉 찼다.'] : ['보통 전시회', '범용 헌터 전시. 단골 몇이 유리 케이스 앞을 서성인다.']; lines.push({ who: '', text: `【VVIP · ${sc[0]}】${sc[1]}` }); }
    if (ex.organ) { const ok = G.meat >= CFG.grade[st.organ.need].meat; const v = Math.round((u.g === 'orange' ? 60 : 1000 * (ok ? 1 : 0.5) + G.meat * 0.5) * am * (1 + (st.pactBonus || 0))); /* 오렌지: 세탁비 빼고 60G */ st.gold += v; st.rel = Math.min(100, st.rel + (ok ? 3 : -2)); st.organ = null; st.q.organ++; msg = `장기 ${v}G`; }
    if (ex.dp && !ex.prep) { const v = Math.round(powerOf(u) * ex.dp * CFG.dpMul * (inDorm ? 1.5 : 1) * am); st.dp += v; msg += ` 마왕군+${v}`; }
    if (ex.eat && u.generic && (ex.id === 'cook' || ex.id === 'feed')) st.q.eat++;
    if (ex.exp) gainExp(G.pw);
    if (ex.cost) { const c = Math.round(G.meat * ex.cost); st.gold -= c; msg += ` 비용 ${c}G`; }
    const bond = bondOf(u); if (bond && (ex.equip || ex.essence)) msg += ` 〔인연: ${bond.ko} ×${CFG.bond.mul}〕`;
    if (ex.equip) { const n = Math.max(1, Math.round(powerOf(u) / 20 * (bond ? CFG.bond.mul : 1))); st.equip += n; msg += ` 장비+${n}`;
      if (u.id === 'slayer') all().filter(x => x.id === 'rin').forEach(x => { x.pot *= 2; x.hin = 3; log('슬레이어의 칼날을 받은 검성 린이 「검신」으로 각성했다.', 'em'); }); }
    if (ex.army) { const n = Math.round((u.generic ? 2 : 6) * CFG.hinMul[u.hin] * (1 + u.love / 100)); st.army += n; msg += ` 병력+${n}`; if (!u.generic && rng() < 0.3) { st.army += 10; msg += ' (영웅급)'; } }
    if (ex.rp) { st.returned += ex.rp * G.pw / 10; msg += ' 토벌대↑'; }
    if (ex.rel) st.rel = Math.min(100, st.rel + ex.rel);
    if (ex.better) { st.q.return++; if (rng() < 0.2 + G.pw / 300) st.pendingBetter = Math.min(2, st.pendingBetter + 1); }
    if (ex.trunk) { const v = G.pw * CFG.trunkDp; st.dp += v; st.sold += G.pw; msg += ` 마왕+${v}`; }
    if (ex.eat) addSus(-CFG.sus.eat);
    if (ex.sus) addSus(CFG.sus[ex.sus]);
    if (ex.essence) { const n = Math.round((1 + u.hin) * (bond ? CFG.bond.mul : 1)); st.essence += n; msg += ` 엑기스+${n}`; }
    const od = !defer && (st.orders || []).find(o => orderFits(o, u, ex.id, opt)); if (od) { const b = Math.round(G.meat * (ex.gold || 1) * (od.mul - 1) * (ex.meat ? st.market[u.g] : 1)); st.gold += b; st.orders = st.orders.filter(o => o !== od); msg += `  주문 웃돈 +${b}G (${od.who})`; log(`🛒 ${od.who}의 주문을 맞췄다  +${b}G`, 'em'); }
    if (!u.generic && NEWS[ex.id]) { st.news = st.news || []; st.news.push({ day: st.day + 3 + Math.floor(rng() * 4), text: pick(NEWS[ex.id]).replace(/\{名\}/g, u.name).replace(/\{客\}/g, od ? od.who : pick(['어느 지방 의원', '협회 이사', '재벌 회장', '이름 모를 손님'])), img: img(u) }); }
    if (ex.id === 'pet') { // 판매 후 저택 소식 3번: 마운트 인형 → 먹힘 → 화장
      const pa = T(u).cg.pet_after || [], im = c => pa.includes(c) ? img(u, c) : img(u); st.news = st.news || []; const d0 = st.day;
      st.news.push({ day: d0 + 3, lines: [{ text: `${u.name}은(는) VVIP 저택 사육동에서 사냥개의 마운트 인형이 되었다. 신부옷을 입힌 채 매일 올라탄다.`, img: im('LD39_1_mount') }, { text: '생리혈 냄새가 났다. 개들의 눈빛이 바뀌었다.', img: im('LD39_2b_blood') }] });
      st.news.push({ day: d0 + 8, lines: [{ text: `주인이 질렸다. 사냥개들이 ${u.name}에게 한꺼번에 달려들었다. 다른 인형들은 묶인 채 떨며 지켜본다.`, img: im('LD39_3c_maul') }, { text: '', img: im('LD39_4_eaten') }, { text: '', img: im('LD39_6_dying') }] });
      st.news.push({ day: d0 + 10, lines: [{ text: `남은 것은 검은 시체 봉투 하나. 저택 직원이 화장로로 밀어 넣었다. ${u.name}의 이름은 사육 장부에서 지워졌다.`, img: im('LD39_7_bag') }, { text: '', img: im('LD39_8_burn') }] });
    }
    if (ex.id === 'stuff') { const tx = T(u).cg.tx || []; st.news = st.news || []; st.news.push({ day: st.day + 4, text: `${u.name}의 박제가 ${od ? od.who : pick(['협회 이사', '재벌 회장', '어느 지방 의원'])}의 저택 응접실에 놓였다. 손님들이 목에 걸린 헌터증 카드를 들여다본다.`, img: tx.length ? img(u, pick(tx)) : img(u) }); }
    if (st.ds) st.ds.act++;
    if (CFG.demand[ex.id]) { demandLeft(ex.id); st.dem[ex.id] = (st.dem[ex.id] || 0) + 1; }
    st.jail = st.jail.filter(x => x !== u); st.dorm = st.dorm.filter(x => x !== u);
  } else {
    const RC = CFG.rent[ex.id]; st.out = st.out || []; st.out.push({ u, ex: ex.id, back: st.day + RC.days }); st.jail = st.jail.filter(x => x !== u); st.dorm = st.dorm.filter(x => x !== u); if (st.ds) st.ds.act++;
    msg = `${RC.days}일 대여 (돌아오면 대금)`;
  }
  if (ex.fac && FAC[ex.fac].zone === 'D') {
    addCoop(ex.fac, CFG.coop.per);
    const q = st.req.find(q => q.ex === ex.id && gAtLeast(u.g, q.g));
    if (q && ++q.got >= q.n) { st.req = st.req.filter(x => x !== q); const v = Math.round(CFG.grade[q.g].meat * q.n * 0.8); st.gold += v; addCoop(q.fac, CFG.coop.win); log(`${FAC[q.fac].boss}의 의뢰 달성  ${v}G · 협력도 +${CFG.coop.win}`, 'em'); msg += `  의뢰 달성 ${v}G`; }
  }
  log(`${u.name} → ${ex.label}　${msg}`);
  const ev = []; checkQuests(ev);
  if (defer) { const k = st.kprep[st.kprep.length - 1], f = ex.meat ? 'slaughter' : 'kitchen', P0 = ex.meat ? CFG.meatPre[pk] : null, pc = P0 ? P0.codes.map(c => vcode(u, c)).filter(Boolean) : [], cs = CFG.intro.map(c => vcode(u, c)).filter(Boolean); pc.concat(cs).forEach(c => { st.seen[u.id + '/' + c] = 1; });
    if (P0 && P0.text) lines.push(...(pc.length ? pc : ['']).map((c, j) => ({ who: j ? '' : FAC.slaughter.boss, text: j ? '' : `【${P0.ko}】${P0.text}${pc.length ? '' : '\n(CG 준비 중)'}`, img: c ? img(u, c) : img(u) })));
    const t = ex.meat ? `【데려오기】${u.name}을(를) 오크 도축장으로 끌고 간다. 오크가 살을 꼬집어 본다. 「먼저 속부터 비워.」` : `【데려오기】요리장이 ${u.name}의 살을 꼬집어 본다. 「…${GJA[k.dish] || k.dish}(으)로 하지. 먼저 속부터 비워.」`;
    lines.push(...(cs.length ? cs : ['']).map((c, j) => ({ who: j ? '' : FAC[f].boss, text: j ? '' : t, img: c ? img(u, c) : img(u) })), ...ev); return { lines }; }
  if (pre && pre.genre) lines.push({ who: '', text: `【${pre.ko}】${pre.text}` });
  lines.push(...scene(u, pre ? (pre.genre ? [pre.genre] : []) : sceneGenres(ex), msg), ...ev);
  if (!ex.consume && u.dur <= 0) lines.push(...wearOut(u));
  return { lines };
}
function gainExp(n) { st.exp += n; while (st.exp >= st.lv * 60) { st.exp -= st.lv * 60; st.lv++; log(`간수장 Lv${st.lv}`, 'em'); } }

// 育成・宿舎
// 덱 교체 배신: 숙소가 꽉 찼을 때 누군가를 내보내고 새 아이를 들인다
function dormSwap(nu, old, how) {
  if (!st.dorm.includes(old)) return { err: '숙소의 아이가 아니다' };
  if (how === 'hang' && !old.generic) return { err: '교수형은 범용만' };
  const name = old.name, pre = L(S.betray, name, img(old)); let tail;
  if (how === 'jail') { st.dorm = st.dorm.filter(x => x !== old); st.jail.push(old); old.broken = 1; old.love = 0; old.entry = 0; log(S.broken.replace(/\{名\}/g, name), 'bad'); tail = [{ who: '', text: S.broken.replace(/\{名\}/g, name), img: jailImg(old) }]; }
  else { st.dorm = st.dorm.filter(x => x !== old); st.jail.push(old); old.entry = 0; const r = act(old, how === 'hang' ? 'hang' : 'meat'); if (r.err) { st.jail = st.jail.filter(x => x !== old); st.dorm.push(old); return r; }
    tail = [{ who: '', text: how === 'hang' ? '평상복이 찢긴 채 교수대로 끌려간다. 간수장을 돌아보지만, 아무도 막지 않는다.' : 'M자로 묶여 식육 공장행 수레에 실린다. 마지막까지 간수장 쪽으로 손을 뻗는다.' }, ...r.lines]; }
  const r2 = dormIn(nu); return { lines: [...pre, ...tail, ...(r2.lines || [])] };
}
function dormIn(u) {
  if (st.dorm.length >= CFG.jail.dorm) return { full: 1, err: `숙소는 ${CFG.jail.dorm}명까지 (엔트리 ${CFG.jail.entry} + 예비 ${CFG.jail.dorm - CFG.jail.entry})` };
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
// 같은 장면의 변형(<code>, _b/_c/_d, _번호) 중 하나를 고른다
function vcode(u, c) { const all_ = [].concat(...Object.values(T(u).cg)), cs = [].concat(c), v = all_.filter(x => cs.some(c => x === c || x.startsWith(c + '_'))); return v.length ? pick(v) : null; }
function prepStep(i, grade) {
  const k = (st.kprep || [])[i]; if (!k) return { err: '없다' }; if (k.step >= CFG.prep.length) return { err: '전처리가 끝났다. 조리하자' };
  const P = CFG.prep[k.step]; k.step++; if (st.ds) st.ds.prep++; const F = k.dest === 'meat' ? 'slaughter' : 'kitchen';
  if (grade === -1) { const u = k.u, cs = [vcode(u, P.k === 'enema' ? 'KP4x_burst' : 'KP2x_burst')].filter(Boolean); k.dead = 1; k.step = CFG.prep.length; addCoop(F, CFG.prepMul.burstCoop); log(`${u.name} — ${P.ko} 중 절명. ${FAC[F].boss}이(가) 혀를 찬다.`, 'bad');
    return { lines: [{ who: u.name, text: `【절명】${CFG.burstText[P.k] || ''}${cs.length ? '' : '\n(CG 준비 중)'}`, img: cs.length ? img(u, cs[0]) : img(u) }, { who: FAC[F].boss, text: k.dest === 'meat' ? '…쯧. 죽은 고기는 피가 안 빠진다. 값은 못 쳐준다.' : '…쯧. 터지기 직전까지 넣으라 했지, 죽이라곤 안 했다. 그대로 굽는다. 값은 못 쳐준다.', img: npcImg(F) }] }; }
  if (grade !== undefined) { k.bonus = (k.bonus || 0) + [-0.05, 0.02, 0.05][grade]; if (grade === 2 && st.ds) st.ds.perfect++; } const u = k.u, cs = P.codes.map(c => vcode(u, c)).filter(Boolean);
  cs.forEach(c => { st.seen[u.id + '/' + c] = 1; }); log(`${u.name} 전처리: ${P.ko}`);
  return { lines: (cs.length ? cs : ['']).map((c, j) => ({ who: u.name, text: j === 0 ? `【${P.ko}】${P.text}${cs.length ? '' : '\n(CG 준비 중)'}` : '', img: c ? img(u, c) : img(u) })) };
}
function cookNow(i) {
  const k = (st.kprep || [])[i]; if (!k) return { err: '없다' }; if (k.dest === 'meat') return slaughterNow(i); const u = k.u, G = CFG.grade[u.g], ex = EXITS.find(e => e.id === 'cook');
  const mul = k.dead ? CFG.prepMul.burst : Math.max(0.3, CFG.prepMul.base + CFG.prepMul.per * k.step + (k.bonus || 0)), base = G.meat * (u.broken ? 0.3 : 1);
  const pay = Math.round(base * ex.pay * coopMul('kitchen') * mul), dp = Math.round(powerOf(u) * ex.dp * CFG.dpMul * mul);
  st.gold += pay; st.dp += dp; if (k.step >= CFG.prep.length && !k.dead) addCoop('kitchen', CFG.prepMul.fullCoop);
  st.kprep.splice(i, 1); st.q.cooked = (st.q.cooked || 0) + 1;
  const msg = `${pay}G 마왕군+${dp}${k.step < CFG.prep.length ? ` (전처리 ${k.step}/${CFG.prep.length} · 고기값×${mul.toFixed(1)})` : ''}`;
  log(`${u.name} → ${GJA[k.dish] || k.dish}  ${msg}`); const ev = []; checkQuests(ev);
  const gk = T(u).cg.gk || [];
  if (gk.length) { // 12/14 고블린 조리 정본(사쿠라): 향유→데치기→속→봉합→오븐→굽기
    const cap = ['향유', , , , , , '데치기', , , '속 채우기', , , '매달아 봉합', , , '오븐', '굽기'], say = { 0: `요리장이 ${u.name}을(를) 닭처럼 묶어 도마에 눕히고 향유를 바른다. ${msg}`, 6: '끓는 솥에 거꾸로 담근다. 피부가 붉은 분홍으로 익어 간다.', 9: '항문에 허브와 속을 꾹꾹 채운다.', 12: '매달아 놓고 굵은 실로 꿰맨다. 기구째 오븐으로.', 15: '오븐에 불이 들어온다.', 16: '산 채로 구워진다. 비명이 유리문 안에서 울린다.', 19: '노릇하게 다 구워졌다.' };
    const lines = gk.map((c, j) => { st.seen[u.id + '/' + c] = 1; return { who: j ? '' : FAC.kitchen.boss, text: (cap[j] ? `【${cap[j]}】` : '') + (say[j] || ''), img: img(u, c) }; });
    return { lines: [...lines, ...ev] };
  }
  return { lines: [...scene(u, [k.dish], msg), ...ev] };
}
function slaughterNow(i) {
  const k = st.kprep[i], u = k.u, G = CFG.grade[u.g], full = k.step >= CFG.prep.length && !k.dead;
  const mul = k.dead ? CFG.prepMul.burst : Math.max(0.3, CFG.prepMul.base + CFG.prepMul.per * k.step + (k.bonus || 0));
  const P0 = CFG.meatPre[k.pre || 'none']; let v = Math.round(G.meat * (u.broken ? 0.3 : 1) * st.market[u.g] * coopMul('slaughter') * mul * P0.mul); st.gold += v; st.q.meat++;
  if (P0.coop) { addCoop('slaughter', P0.coop); if (P0.coop < 0) log(`오크 도축장이 물 먹인 고기를 눈치챘다. 협력도 ${P0.coop}`, 'bad'); }
  if (u.g !== 'orange') st.market[u.g] = Math.max(CFG.market.floor, st.market[u.g] - CFG.market.drop);
  if (full) addCoop('slaughter', CFG.prepMul.fullCoop); addCoop('slaughter', CFG.coop.per);
  let msg = `${v}G${k.step < CFG.prep.length ? ` (손질 ${k.step}/${CFG.prep.length} · 고기값×${mul.toFixed(1)})` : ' · 깨끗한 고기, 도축장 협력도↑'}`;
  const od = (st.orders || []).find(o => orderFits(o, u, 'meat', { pre: k.pre })); if (od) { const b = Math.round(G.meat * (od.mul - 1) * st.market[u.g]); st.gold += b; st.orders = st.orders.filter(o => o !== od); msg += `  주문 웃돈 +${b}G (${od.who})`; }
  st.kprep.splice(i, 1); log(`${u.name} → 오크 도축  ${msg}`); const ev = []; checkQuests(ev);
  const steps = k.dead ? CFG.kill.slice(1) : CFG.kill, lines = [];
  steps.forEach((s_, j) => { const c = vcode(u, s_.codes); if (c) st.seen[u.id + '/' + c] = 1; lines.push({ who: j ? '' : FAC.slaughter.boss, text: s_.text + (j === steps.length - 1 ? `\n${msg}` : '') + (c ? '' : '\n(CG 준비 중)'), img: c ? img(u, c) : img(u) }); });
  return { lines: [...lines, ...ev] };
}
function kprepFinishAll() { while ((st.kprep || []).length) { while (st.kprep[0].step < CFG.prep.length) prepStep(0); cookNow(0); } }
// 오늘의 목표 (하루 3개, 다 하면 보너스)
const GOALT = [
  { k: 'act', t: n => `오늘 ${n}명 출구로 보내기`, n: () => 2 + Math.floor(rng() * 2), rw: { gold: 80 } },
  { k: 'gold', t: n => `오늘 소지금 +${n}G`, n: () => 100 + 50 * Math.floor(rng() * 4), rw: { essence: 1 } },
  { k: 'dp', t: n => `오늘 마왕군 +${n}`, n: () => 100 + 50 * Math.floor(rng() * 3), rw: { gold: 100 } },
  { k: 'prep', t: n => `주방 전처리 ${n}단계 하기`, n: () => 2 + Math.floor(rng() * 3), rw: { gold: 60 } },
  { k: 'perfect', t: n => `손질에서 「완벽」 ${n}번`, n: () => 1 + Math.floor(rng() * 2), rw: { essence: 1 } },
];
function newGoals() {
  st.ds = { gold: st.gold, dp: st.dp, act: 0, prep: 0, perfect: 0 };
  const pool = GOALT.slice(); st.goals = [];
  for (let i = 0; i < 3; i++) { const t = pool.splice(Math.floor(rng() * pool.length), 1)[0], n = t.n(); st.goals.push({ k: t.k, n, text: t.t(n), rw: t.rw, done: 0 }); }
}
function goalProg(g) { const d = st.ds || {}; return g.k === 'gold' ? st.gold - d.gold : g.k === 'dp' ? st.dp - d.dp : d[g.k] || 0; }
function checkGoals() { // 새로 달성한 목표를 돌려준다
  if (!st.goals) newGoals(); const got = [];
  for (const g of st.goals) if (!g.done && goalProg(g) >= g.n) { g.done = 1; if (g.rw.gold) st.gold += g.rw.gold; if (g.rw.essence) st.essence += g.rw.essence; got.push(g); }
  if (got.length && st.goals.every(g => g.done) && !st.ds.all) { st.ds.all = 1; st.gold += 150; st.essence += 1; got.push({ text: '오늘의 목표 전부 달성', rw: { gold: 150, essence: 1 }, all: 1 }); }
  return got;
}
// 주문형 판매: 손님이 조건을 걸고 주문, 맞춰 팔면 웃돈
const ORDT = [
  { who: '협회 이사', ex: 'auction', g: 'chu', hole: '처녀', mul: 1.8, t: '중급 이상, 처녀로. 경매에 올려 주면 내가 낙찰하지.' },
  { who: '재벌 회장', ex: 'vvip', g: 'named', mul: 1.6, t: '이번 처형쇼는 네임드로 해 주게. 이름 있는 얼굴이어야 손님이 모여.' },
  { who: '브로커 단골', ex: 'trunk', g: 'chu', hin: 2, mul: 1.7, t: '중품 이상으로 포장해 줘. 받는 쪽이 까다로워.' },
  { who: '지방 의원', ex: 'auction', g: 'kou', mul: 1.5, t: '고급 헌터 하나. 아들 생일 선물이야.' },
  { who: '오크 도축장', ex: 'meat', g: 'ippan', n: 1, mul: 1.4, pre: 'enema', t: '관장해서 깨끗한 놈으로. 연회가 있다.' },
];
function orderTick(ev) {
  st.orders = (st.orders || []).filter(o => { if (st.day > o.due) { log(`주문 만료: ${o.who}`, 'bad'); return false; } return true; });
  if (st.day < CFG.order.from || st.day % CFG.order.every || st.orders.length >= 3) return;
  const cand = ORDT.filter(t => open(t.ex) && !st.orders.some(o => o.t === t.t)); if (!cand.length) return;
  const t = pick(cand), o = { ...t, id: st.uid++, due: st.day + CFG.order.days }; st.orders.push(o);
  const cond = orderCond(o); log(`🛒 주문 (${o.who}): ${cond}`, 'em'); ev.push({ who: o.who, text: `【주문】${o.t}\n조건: ${cond} · 웃돈 ×${o.mul} · ${CFG.order.days}일 안에` });
}
const orderCond = o => [`${CFG.grade[o.g].ja} 이상`, o.hole ? o.hole : '', o.hin ? CFG.hin[o.hin] + ' 이상' : '', o.pre ? CFG.meatPre[o.pre].ko : '', `→ ${EXITS.find(e => e.id === o.ex).label}`].filter(Boolean).join(' · ');
function orderFits(o, u, exId, opt) { return o.ex === exId && gAtLeast(u.g, o.g) && (!o.hole || T(u).hole === o.hole) && (!o.hin || u.hin >= o.hin) && (!o.pre || (opt && opt.pre) === o.pre); }
// 판매 후 소식: 팔려 간 아이(네임드 이상)의 후일담이 며칠 뒤 온다
const NEWS = {
  auction: ['{名}을(를) 낙찰한 {客}의 저택. 지하실 문이 닫힌 뒤로 그녀를 본 사람은 없다.', '경매장 단골들 사이에 소문이 돈다. {名}은(는) 새 주인의 응접실에 「장식」으로 놓여 있다고.'],
  vvip: ['처형쇼 영상이 협회 상층부 사이에서 돌고 있다. {名}의 마지막 얼굴이 정지 화면으로 걸려 있다.', 'VVIP 손님 하나가 {名}의 헌터증을 액자에 넣어 서재에 걸었다고 한다.'],
  trunk: ['브로커 말로는 {名}이(가) 든 트렁크는 국경을 넘었다. 받은 쪽은 「상태가 좋다」며 웃돈을 보냈다.', '{名}의 트렁크를 받은 손님에게서 재주문이 왔다. 「같은 걸로 하나 더」.'],
  organ: ['{客}의 아들이 퇴원했다. {名}의 이름은 어디에도 남지 않았다.'],
  meat: ['오늘 저녁 어느 식탁에 고기가 올랐다. 그게 {名}이었다는 걸 아는 사람은 간수장뿐이다.'],
};
function newsTick(ev) { st.news = (st.news || []).filter(n => { if (st.day >= n.day) { if (n.lines) { n.lines.forEach((l, j) => ev.push({ who: '', text: j ? l.text : `【그 뒤의 소식】${l.text}`, img: l.img })); log('✉ ' + n.lines[0].text); } else { ev.push({ who: '', text: `【그 뒤의 소식】${n.text}`, img: n.img }); log('✉ ' + n.text); } return false; } return true; }); }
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
function troopPrice() { return Math.round(CFG.sortie.buyBase * (0.7 + st.sus / 100)); } // 마왕과 사이가 좋을수록(의심↓) 싸다
function buyTroops() { const n = CFG.sortie.buyN, c = n * troopPrice(); if (st.gold < c) return { err: `돈이 모자라다 (${c}G)` }; st.gold -= c; st.army += n; log(`마왕군에게서 병력 ${n} 교환 매입  −${c}G`); return {}; }
function sortieEsc(u) { const S_ = CFG.sortie; return Math.min(0.95, S_.esc[u.g] * Math.max(0, 1 - u.train / S_.trainSafe) + (st.army < S_.few ? S_.fewAdd : 0)); }
function sortieOpen(r) { return st.day >= r.day; }
function sortie(rid, picks) {
  const S_ = CFG.sortie, R = S_.regions.find(r => r.id === rid); if (!R) return { err: '지역이 없다' }; if (!sortieOpen(R)) return { err: `${R.day}일째부터` };
  if (st.sortieDay === st.day) return { err: '오늘은 이미 출격했다' }; if (st.gold < R.cost) return { err: `출격비가 모자라다 (${R.cost}G)` };
  if (!st.army && !picks.some(p => p.role === 'fight')) return { err: '병력도 전투 요원도 없다' };
  for (const p of picks) if (p.role === 'shield' && p.u.g !== 'orange') return { err: '방패는 오렌지만' };
  st.gold -= R.cost; st.sortieDay = st.day; const lines = [], gone = new Set(), by = r => picks.filter(p => p.role === r && !gone.has(p.u)).map(p => p.u);
  const drop = u => { gone.add(u); st.jail = st.jail.filter(x => x !== u); st.dorm = st.dorm.filter(x => x !== u); };
  lines.push({ who: '', text: `【출격 · ${R.ko}】병력 ${st.army}에 ${picks.length}명을 끌고 나선다. 출격비 ${R.cost}G.${picks.some(p => p.naked) ? ' 몇은 실오라기 하나 걸치지 않았다.' : ''}`, img: 'cg/_bg/BG36.webp' });
  lines.push({ who: '', text: `${R.ko}. 헌터들이 진을 치고 있고, 그 뒤로 방송국 중계차가 보인다.`, img: 'cg/_bg/BG37.webp' });
  for (const u of by('fight')) if (rng() < sortieEsc(u)) { drop(u); lines.push({ who: u.name, text: `【도주】난전 틈에 ${u.name}이(가) 사슬을 끊고 달아났다. 조교가 덜 됐다.`, img: img(u) }); log(`${u.name} 출격 중 도주`, 'bad'); }
  let E = R.pw * (0.8 + rng() * 0.5), nid = null;
  if (rng() < R.np) { const own = ownedIds(), cand = R.named.filter(id => HMAP[id] && !own.has(id)); if (cand.length) { nid = pick(cand); E += CFG.grade[gradeOf(HMAP[nid])].pw * 1.5; lines.push({ who: '', text: `【강적 출현】${HMAP[nid].name}이(가) 앞을 막아선다. 카드 덱 전투로 바뀐다.`, img: '' }); } }
  const fighters = by('fight');
  if (nid && !fighters.length) {
    const loss = Math.round(st.army * 0.3 * (by('shield').length ? 1 - S_.shieldCut : 1)); st.army -= loss; st.returned += R.rp / 2;
    lines.push({ who: '', text: `데려온 전투 요원이 없다. 병력은 네임드를 보자마자 도주했다. 병력 −${loss}.` }); log(`${R.ko} 출격: 네임드 출현, 도주  병력 −${loss}`, 'bad'); return { lines };
  }
  let our = st.army * S_.troopPw + fighters.reduce((a, u) => a + powerOf(u), 0) * (nid ? S_.deck : 1);
  for (const u of by('ration')) { if (our >= E) break; our += powerOf(u) * S_.rationMul + S_.rationAdd; drop(u); lines.push({ who: '', text: `【비상식량】밀린다. 오크들이 ${u.name}을(를) 끌어내 그 자리에서 산 채로 뜯어먹는다. 마물들의 눈이 붉게 번들거린다.`, img: img(u) }); }
  const win = our >= E * (0.9 + rng() * 0.2); let lr = win ? 0.1 * Math.min(2, E / Math.max(1, our)) : 0.4;
  const sh = by('shield'); if (sh.length) { lr *= 1 - S_.shieldCut; sh.forEach(drop); lines.push({ who: '', text: `【방패】오크와 트롤이 오렌지 ${sh.length}명을 거대한 성기에 박아 넣고 머리채를 잡아 방패처럼 앞에 든다. 카메라가 지켜보는 현장이라 헌터들은 민간인을 함부로 못 친다. 빗나간 화살이 몸을 꿰뚫어도 오크는 전진한다.`, img: 'cg/_bg/SH33.webp' }); }
  if (!win) { const dc = by('decoy'); if (dc.length) { lr *= 1 - S_.decoyCut; drop(dc[0]); lines.push({ who: '', text: `【미끼】${dc[0].name}을(를) 길바닥에 던져 두고 물러난다. 헌터들이 그녀를 붙잡는 사이 병력이 빠진다.`, img: img(dc[0]) }); } }
  const loss = Math.round(st.army * lr); st.army -= loss; st.returned += R.rp; st.karma = (st.karma || 0) + R.karma; addSus(-2);
  if (R.branch) { st.rel = Math.max(0, st.rel - 10); }
  if (win) {
    const want = R.n[0] + Math.floor(rng() * (R.n[1] - R.n[0] + 1)), ids = [];
    for (let i = 0; i < want; i++) { let x = rng(), g = 'ippan'; for (const [k, w] of Object.entries(R.g)) { if ((x -= w) <= 0) { g = k; break; } } const pool = poolBy(h => h.tier === '汎用' && gradeOf(h) === g); if (pool.length) ids.push(pick(pool)); }
    if (nid) ids.push(nid); const got = arrive(ids, `${R.ko} 출격 포획`);
    lines.push({ who: '', text: `【승리】${got.length}명을 잡아 끌고 돌아왔다. 병력 −${loss}.${R.branch ? ' 협회 지부를 털었다. 협회 관계 −10.' : ''} 카르마 +${R.karma}.`, img: got.length ? img(got[got.length - 1]) : '' });
    log(`${R.ko} 출격 승리: ${got.length}명 포획  병력 −${loss}`, 'em');
  } else { lines.push({ who: '', text: `【패배】밀려서 물러났다. 병력 −${loss}. 잡아 온 사람은 없다.` }); log(`${R.ko} 출격 패배  병력 −${loss}`, 'bad'); }
  const ev = []; checkQuests(ev); return { lines: [...lines, ...ev] };
}
function quotaNew() { st.mq = { start: st.dp, need: CFG.quota.base + CFG.quota.per * (month() - 1) }; }
function quotaGot() { return st.mq ? st.dp - st.mq.start : 0; }
function quotaSettle(ev) { // 월말 결산: 마왕에게 이번 달 납품 보고
  if (!st.mq) return quotaNew(); const Q = CFG.quota, got = quotaGot(), ok = got >= st.mq.need;
  if (ok) { addSus(Q.ok); st.gold += Q.reward; } else addSus(Q.ng);
  ev.push({ who: '마왕', text: ok ? `【월말 결산】이번 달 납품 ${got} / ${st.mq.need}.\n「……그래, 그 정도면 됐다.」 마왕이 하사금 ${Q.reward}G를 던진다. 의심 ${Q.ok}.` : `【월말 결산】이번 달 납품 ${got} / ${st.mq.need}.\n「이게 다냐. 감옥에서 뭘 빼돌리고 있지?」 의심 +${Q.ng}.` });
  log(`월말 결산: 납품 ${got}/${st.mq.need} ${ok ? '달성' : '미달'}`, ok ? 'em' : 'bad'); quotaNew();
}
function envoyArrive(ev) { // 밀약 전: 달마다 빨간 헌터증 사자가 온다. 고기로 만들면 다음 달 또 온다
  if (st.pact || st.envoy) return;
  if ((st.envoyN || 0) >= 3) { if (!st.warned.envoyEnd) { st.warned.envoyEnd = 1; ev.push({ who: '', text: '【협회의 침묵】세 번째 사자까지 돌아오지 않았다. 협회는 더는 사자를 보내지 않는다. 밀약의 길은 닫혔다.' }); log('협회가 더는 사자를 보내지 않는다', 'bad'); } return; } // 12/14 사자는 최대 3명
  st.envoyN = (st.envoyN || 0) + 1; const n = st.envoyN; // 12/14 사자는 히로인이 아니다: 감옥 명단에 넣지 않고 사자 이벤트에서만
  const u = st.envoy = { envN: n, name: '협회 사자', hp: 100, tort: 0, offer: 0 }; log(`협회 사자가 왔다 (${n}번째 · 최대 3명)`, 'em');
  if (n === 1) { // 12/14 사용자 정론: 첫 번째 사자는 선택지 없는 고정 이벤트 → 오크에게 벗겨지고·범해지고·울며 빌다가 분쇄기
    st.envoy = null; st.dp += 4; log('첫 번째 협회 사자 — 오크에게 던져진 뒤 분쇄기로', 'em');
    ev.push({ who: u.name, text: '【협회 사자 · 첫 번째】와인레드 땋은머리에 무테안경. 묶인 채로도 안경을 밀어 올리며 비웃는다.\n「간수장님, 마왕 밑에서 푼돈 받고 사시는 거 지겹지 않아요? 협회가 간수장님 개인과 거래해 드리겠다는 거예요.\n여기 들어온 사람은 다 순직·행방불명이잖아요? 그러니까 저희가 보낸 걸 뒤로 조용히 넘겨만 주시면 돼요. 신원 세탁 창구. 몫은 챙겨 드릴게요. ……이 정도 판단은 하실 수 있죠?」', img: envCg('EV_look', 1) },
      { who: '간수장', text: '(……말하는 꼬라지가 마음에 안 든다.)\n대답 대신 턱짓 한 번. 오크들이 사자를 끌고 간다.' },
      { who: '', text: '오크들 사이에 내던져지자마자 정장이 찢겨 나간다. 순식간에 실오라기 하나 남지 않았다.', img: envRaw('EV_t0strip_1') || envCg('EV_look', 1) },
      { who: '', text: '오크들이 돌아가며 범한다. 비웃던 입에서는 이제 비명밖에 나오지 않는다.', img: envCg('EV_t1gang', 1) || envCg('EV_look', 1) },
      { who: u.name, text: '「자, 잘못했어요…! 제가 잘못했어요, 뭐든 할게요, 협회 조건도 다시… 제발…!」 깨진 안경 너머로 눈물이 쏟아진다.', img: envRaw('EV_t2beg_1') || envCg('EV_look', 1) },
      { who: '간수장', text: '「늦었다.」' },
      { who: '', text: '【분쇄기】울며 빌던 채로 분쇄기 호퍼에 다리부터 밀어 넣어진다. 종아리까지 들어갔다.', img: envRaw('EV_t6grind_1_calf') || envCg('EV_look', 1) },
      { who: '', text: '비명이 끊기고, 깨진 안경이 호퍼 가장자리에 걸린 채 기절한다.', img: envRaw('EV_t6grind_2_faint') || envCg('EV_look', 1) },
      { who: '', text: '분쇄기는 멈추지 않는다. (마왕군 +4)\n협회는 다음 달에 또 사자를 보낼 것이다. 그때는 협상을 들어줄지 말지 정할 수 있다.', img: envRaw('EV_t6grind_3_dead') || envCg('EV_look', 1) });
    return;
  }
  ev.push(...[].concat([null,
    { who: u.name, text: `【협회 사자 · 첫 번째】와인레드 땋은머리에 무테안경. 묶인 채로도 안경을 밀어 올리며 비웃는다.\n「간수장님, 마왕 밑에서 푼돈 받고 사시는 거 지겹지 않아요? 협회가 간수장님 개인과 거래해 드리겠다는 거예요. 저를 돌려보내기만 하면 돼요. ……이 정도 판단은 하실 수 있죠?」`, img: evImg(u, 'EV_look') },
    { who: u.name, text: `【협회 사자 · 두 번째】잿빛 머리의 여자. 앞의 사자가 어떻게 됐는지 아는 얼굴이다. 허리를 깊이 숙인 채 고개를 들지 못하고, 웃음기 하나 없이 떨고 있다.\n「가, 간수장님… 지난번 일은 정말 죄송했습니다. 조건은 다시 맞춰 드리겠습니다. 그러니까… 부디…」`, img: evImg(u, 'EV_look') },
    [{ who: u.name, text: '【협회 사자 · 세 번째】남흑색 웨이브 머리의 여자. 던전 입구를 넘자마자 정장 차림 그대로 바닥에 엎드려 이마를 박는다.', img: envRaw('EV_look_3a') || envCg('EV_look', 3) },
     { who: u.name, text: '엎드린 채 울면서 재킷부터 벗는다.', img: envRaw('EV_look_3b1') || envCg('EV_look', 3) },
     { who: u.name, text: '흐느끼며 블라우스 단추를 푼다. 손이 떨려 몇 번이나 놓친다.', img: envRaw('EV_look_3b2') || envCg('EV_look', 3) },
     { who: u.name, text: '스타킹과 치마를 끌어내린다. 눈물이 바닥에 떨어진다.', img: envRaw('EV_look_3b3') || envCg('EV_look', 3) },
     { who: u.name, text: '마지막으로 브래지어까지 벗어 정장 위에 내려놓는다.', img: envRaw('EV_look_3b4') || envCg('EV_look', 3) },
     { who: u.name, text: '전라로 엎드린 채 부들부들 떨며, 계약서를 바닥에 밀어 내민다.\n「살려 주세요… 뭐든 할게요. 저를 살려 보내 주시면 협회와 계약할 수 있어요. 제가 마지막이에요… 제발…」', img: envRaw('EV_look_3c') || envCg('EV_look', 3) }]][Math.min(n, 3)]));
}
const envCg = (code, n) => { const L_ = (typeof window !== 'undefined' && window.ENVOY_CG) || []; for (const c of [code + '_' + n].concat(code === 'EV_look' && n === 3 ? ['EV_look_3c', 'EV_look_3a', 'EV_look_3b'] : [])) if (L_.includes(c)) return `cg/_envoy/${c}.webp`; return null; };
const envRaw = c => ((typeof window !== 'undefined' && window.ENVOY_CG) || []).includes(c) ? `cg/_envoy/${c}.webp` : null; // 12/14 사자 전용 그림 food_cg/envoy (EV_xxx_1/_2/_3)
function evImg(u, code) { return envCg(code, u.envN || 1) || envCg('EV_look', u.envN || 1) || null; }
const envoyImg = () => st.envoy ? (st.envoy.envN === 3 && envRaw('EV_look_3c')) || evImg(st.envoy, 'EV_look') : null;
function tortureEnvoy() { const u = st.envoy; // 12/14 협상 고문: 마물에게 따먹히게 → 조건을 듣고 → 마음에 안 들면 똥·주입 후 또 따먹히게 (반복)
  if (!u) return { err: '사자가 없다' }; const P = CFG.pact, lines = [];
  if (u.tort) { const dung = u.tort % 2 === 1;
    lines.push(dung ? { who: '', text: '【마음에 안 든다】손이 묶인 채, 오크가 사자의 얼굴을 똥 그릇에 처박는다. 헛구역질이 그릇 속에서 거품이 된다.', img: evImg(u, 'EV_t3dung') }
      : { who: '', text: '【마음에 안 든다】호그타이로 묶어 입에 깔때기, 항문에 호스. 배가 부풀어 오르고 입으로 넘쳐 나온다.', img: evImg(u, 'EV_t4fill') });
    lines.push({ who: '', text: `머리채를 잡혀 다시 감방으로 끌려간다. 안에서 ${pick(['트롤', '미노타우로스', '리저드맨들', '늑대인간'])}이(가) 기다리고 있다.`, img: evImg(u, 'EV_t5again') }); }
  u.tort = (u.tort || 0) + 1; u.hp -= P.tHp; u.offer = Math.min(P.tMax, (u.offer || 0) + P.tBonus);
  lines.push({ who: '', text: `【협상 고문 ${u.tort}회째】${pick(['오크와 트롤', '미노타우로스', '리저드맨 무리', '늑대인간', '오크와 고블린'])}이(가) 감옥 바닥에서 돌아가며 범한다. 30분쯤. 협회 정장은 이미 넝마다.`, img: evImg(u, 'EV_t1gang') });
  const SAY = { 1: ['「이, 이런 짓 해 봤자… 아, 알았어요… 협회가 진짜로 쳐 줄 수 있는 값은 그게 아니에요…」 깨진 안경 너머로 비웃음이 사라졌다.', '「수수료… 수수료도 빼 드릴게요… 그러니까 그만…」', '「제 권한으로 줄 수 있는 건 이게 전부예요… 더는…」'], 2: ['「죄, 죄송해요, 죄송해요…! 조건 올려 드릴게요…!」', '「수수료도… 다 빼 드릴게요… 제발 살려만…」', '「이게 정말 끝이에요… 믿어 주세요…」'], 3: ['「말할게요, 다 말할게요…! 뭐든 드릴게요…!」', '「저… 저 마지막이라고 했잖아요… 수수료도 다…」', '「더는 없어요… 정말로… 살려만 주세요…」'] }[Math.min(u.envN || 1, 3)], say = SAY[Math.min(u.tort, 3) - 1];
  lines.push({ who: u.name, text: `${say}\n(지금 조건: 밀약하면 협회에 파는 값 +${Math.round(u.offer * 100)}%${u.offer >= P.tMax ? ' · 더 오르지 않는다' : ''})`, img: (u.envN === 3 && !envRaw('EV_t2talk_3') && envRaw('EV_look_3c')) || evImg(u, 'EV_t2talk') });
  if (u.tort === 3) { st.secrets = (st.secrets || 0) + 1; const sec = pick(['다음 달 토벌대의 진입 경로와 인원표', '협회 지부의 금고 위치와 경비 교대 시간', '협회장이 VVIP 연회에 쓰는 헌터 명단', '토벌대 지휘관들의 약점과 매수 단가']); lines.push({ who: u.name, text: `「그, 그리고… ${sec}… 이것도 드릴게요…」\n(협회의 비밀 +1 · 마왕성 탭에서 마왕에게 알릴 수 있다)` }); log(`협회 사자에게서 비밀을 캐냈다: ${sec}`, 'em'); }
  log(`협회 사자 협상 고문 ${u.tort}회  조건 +${Math.round(u.offer * 100)}%`);
  if (u.hp <= 0) { st.envoy = null; const raw = c => ((typeof window !== 'undefined' && window.ENVOY_CG) || []).includes(c) ? `cg/_envoy/${c}.webp` : evImg(u, 'EV_look');
    if (u.envN === 1) lines.push({ who: '', text: '【분쇄기】더는 쓸모가 없다. 재수 없던 그 입이 비명을 지르는 채로 분쇄기 호퍼에 다리부터 밀어 넣어진다. 종아리까지 들어갔다.', img: raw('EV_t6grind_1_calf') }, { who: '', text: '비명이 끊기고, 깨진 안경이 호퍼 가장자리에 걸린 채 기절한다.', img: raw('EV_t6grind_2_faint') }, { who: '', text: '분쇄기는 멈추지 않는다. 받아 낸 조건도 함께 갈려 나갔다.', img: raw('EV_t6grind_3_dead') });
    else lines.push({ who: '', text: `【교수형】더는 쓸모가 없다. 축 늘어진 사자를 감옥 들보에 매달아 폐기한다. 받아 낸 조건도 함께 사라졌다.`, img: evImg(u, 'EV_t6hang') }); lines.push({ who: '', text: ` ${(st.envoyN || 0) >= 3 ? '협회가 보낼 사자는 더 없다.' : '다음 달 협회는 또 다른 사자를 보낼 것이다.'}` }); log('협회 사자 고문 중 사망', 'bad'); }
  return { lines };
}
function lezEnvoy() { // 12/14 3번째 사자 마지막 루트: 범용(C급)과 레즈 대결 → 사자가 이긴다 → 둘 다 교수형 or 협상을 들어준다
  const u = st.envoy; if (!u) return { err: '사자가 없다' }; if (u.envN !== 3) return { err: '세 번째 사자에게만 시킬 수 있다' };
  if (!u.tort) return { err: '먼저 고문으로 협상부터 (여러 고문 끝의 마지막 루트)' }; if (u.duel || u.duelDone) return { err: '대결은 이미 끝났다' };
  let g = st.jail.find(x => x.id === 'generic_c'); // 12/14 대결 상대는 generic_c 고정 (검은 하이 포니테일·빨간 등급)
  if (!g) { [g] = arrive(['generic_c'], '레즈 대결용으로 끌려온 C급'); } if (!g) return { err: '감옥이 가득 찼다 (C급을 데려올 자리가 없다)' };
  u.duel = g.u; log(`협회 사자와 ${g.name}의 레즈 대결 — 사자가 이겼다`);
  const c = x => envRaw(x) || envoyImg();
  return { lines: [
    { who: '간수장', text: `검은 하이 포니테일의 C급, ${g.name}에게 묻는다. 「너는 원하는 게 뭐냐.」`, img: img(g) },
    { who: g.name, text: '「푸, 풀어 주세요… 집에 보내 주세요…」', img: img(g) },
    { who: '간수장', text: '「좋아. 둘 중 이기는 쪽의 말을 들어주지. 먼저 상대를 가게 만드는 쪽이 이긴다.」', img: c('EV_look_3c') },
    { who: '', text: '감옥 바닥에 둘을 전라로 던져 넣는다. 철창 밖에 마물들이 몰려든다. 둘은 떨리는 입술을 겹치고 서로를 더듬기 시작한다.', img: c('EV_t7lez_3a') },
    { who: '', text: `사자가 ${g.name}의 다리 사이로 얼굴을 묻는다. 살고 싶은 건 둘 다 마찬가지다.`, img: c('EV_t7lez_3b') },
    { who: '', text: `${g.name}도 필사적으로 맞서 보지만 오래 버티지 못한다. 결국 먼저 등을 활처럼 휘며 가 버린다. 사자는 울면서 고개를 든다. 「제, 제가… 이겼어요… 약속…」 철창 밖에서 마물들이 낄낄거린다.`, img: c('EV_t7lez_3c') },
    { who: '', text: '(간수장의 결정: 사자 칸에서 「재미없군 — 진 쪽을 교수형」 또는 「협상을 들어준다」)' }] };
}
function hangBothEnvoy() { // 레즈 대결 뒤: 「재미없군」 진 C급만 교수형, 사자는 밑에서 겁에 질려 올려다본다 (사자는 남는다)
  const u = st.envoy; if (!u || !u.duel) return { err: '레즈 대결이 아직이다' }; const g = st.jail.find(x => x.u === u.duel);
  u.duel = 0; u.duelDone = 1; if (g) st.jail = st.jail.filter(x => x !== g); log(`「재미없군」 진 ${g ? g.name : '범용'}을(를) 교수형`, 'bad');
  return { lines: [{ who: '간수장', text: '「……재미없군.」' }, { who: '', text: `【교수형】진 ${g ? g.name : '그 아이'}를 감옥 들보에 매단다. 그 바로 밑에서 사자가 전라로 주저앉은 채, 발끝을 떠는 그 아이를 겁에 질려 올려다본다.\n(진 아이는 그대로 폐기. 사자는 남았다. 풀어 줄지, 처분할지는 간수장 마음이다)`, img: g ? img(g, ((T(g).cg.execution || []).includes('DP_hangH') ? 'DP_hangH' : (T(g).cg.execution || [])[0])) : null /* 12/14 기존 generic_c 교수형 CG 재사용 */ }] };
}
function disposeEnvoy(kind) { const u = st.envoy; // 사자는 주황 계급 취급: 분쇄기나 여물(사료 냄비)로 바로 처분
  if (!u) return { err: '사자가 없다' }; if (typeof kind !== 'string') kind = arguments[1] || 'grind'; st.envoy = null; st.dp += 4; addCoop('barn', CFG.coop.per); addSus(-CFG.sus.bulk);
  log(`협회 사자를 ${kind === 'grind' ? '분쇄기' : '여물'}로 처분`);
  return { lines: [{ who: '', text: kind === 'grind' ? `【사자 처분 · 분쇄기】협회 사자라 해도 여기선 오렌지와 같은 취급이다. 빨간 헌터증이 호퍼 위에서 벗겨져 나간다. 「자, 잠깐, 협회가—」 말은 끝나지 않았다.` : `【사자 처분 · 여물】짚, 채소 찌꺼기와 함께 거대한 사료 냄비에 던져진다. 고블린이 지루한 얼굴로 휘젓는다. 협회의 제안은 냄비 속에서 끝났다.`, img: evImg(u, "EV_look") },
    { who: '', text: `${(st.envoyN || 0) >= 3 ? '세 번째 사자였다. 협회는 더는 사자를 보내지 않을 것이다.' : '다음 달이면 협회는 또 다른 사자를 보낼 것이다.'} (마왕군 +4)` }] };
}
function reportSecret() { // 캐낸 협회 정보를 던전(마왕)에 알린다
  if (!(st.secrets > 0)) return { err: '알릴 협회 비밀이 없다 (사자를 강하게 고문해서 캐낸다)' }; const P = CFG.pact; st.secrets--; addSus(-P.repSus); st.raidCut = Math.min(0.6, (st.raidCut || 0) + P.repCut); st.rel = Math.max(0, st.rel - P.repRel);
  log(`마왕에게 협회 정보를 알렸다  의심 −${P.repSus} · 이번 달 토벌대 −${Math.round(P.repCut * 100)}%`, 'em');
  return { lines: [{ img: 'cg/_bg/BG42.webp', who: '마왕', text: `【협회 정보 보고】「……쓸 만한 걸 물어 왔군.」 마왕이 처음으로 간수장을 쳐다본다.\n의심 −${P.repSus} · 이번 달 토벌대 전력 −${Math.round(P.repCut * 100)}% · 협회 관계 −${P.repRel} (협회도 어디서 샜는지 눈치챈다)` }] };
}
function releaseEnvoy() { const u = st.envoy;
  if (!u) return { err: '사자가 없다' }; st.envoy = null; st.pact = 1; st.rel = Math.min(100, st.rel + 10); st.pactBonus = Math.max(st.pactBonus || 0, u.offer || 0);
  log('🤝 협회 사자를 풀어 주었다. 협회와 밀약이 맺어졌다', 'em');
  return { lines: [{ who: u.name, text: '【협상 체결】「……약속은 지키겠습니다.」 사자는 넝마가 된 옷을 여미고 출구 쪽으로 돌아갔다.', img: evImg(u, "EV_look") },
    { who: '', text: `【밀약 성립】${st.pactBonus ? `받아 낸 조건: 협회에 파는 값 +${Math.round(st.pactBonus * 100)}%. ` : ''}이제 경매·반납·장기 의뢰 같은 협회 쪽 판로가 열린다. 돈은 훨씬 잘 돈다.\n다만 협회에 넘길 때마다 마왕의 의심이 쌓인다. 의심이 가득 차면 간수장은 처형이다.` }] };
}
function frozenValue() { const F = CFG.freeze; return (st.frozen || []).reduce((a, d) => a + F.base * (st.fzp || 1) * (st.day - d > F.old ? F.oldMul : 1), 0); }
function sellFrozen() {
  const fz = st.frozen || []; if (!fz.length) return { err: '냉동 재고가 없다' };
  const F = CFG.freeze, n = fz.length, old = fz.filter(d => st.day - d > F.old).length, v = Math.round(frozenValue()); st.gold += v; st.dp += n * F.dp; st.frozen = [];
  log(`냉동 재고 ${n}구 인육으로 판매  +${v}G (시세×${(st.fzp || 1).toFixed(2)})`, 'em'); const ev = []; checkQuests(ev);
  return { lines: [{ who: '', text: `【냉동 재고 판매】M자로 굳은 ${n}구를 꺼내 인육 상인에게 넘긴다. 시세 ×${(st.fzp || 1).toFixed(2)}, ${v}G · 마왕군 +${n * F.dp}.${old ? `\n오래 묵은 ${old}구는 서리를 뒤집어써 헐값이다.` : ''}`, img: 'cg/_bg/FZ_mdead.webp' },
    ...(old ? [{ who: '', text: '', img: 'cg/_bg/FZ_old.webp' }] : []), ...ev] };
}
function bulkOrange(kind) {
  const os = st.jail.filter(u => u.g === 'orange'); if (!os.length) return { err: '오렌지가 없다' };
  if (kind === 'massacre') { // 소모품 마지막(12/11): 오크가 방패에 묶어 살아있는 방패로 들고 다닌다. 효과는 돈+마왕군
    const v = os.length * CFG.grade.orange.meat; st.gold += v; st.dp += os.length * 2; addCoop('slaughter', CFG.coop.per); st.q.bulk++; if (st.ds) st.ds.act += os.length;
    st.jail = st.jail.filter(u => u.g !== 'orange'); log(`오렌지 ${os.length}명 방패로 내줌  +${v}G`, 'em'); const ev = []; checkQuests(ev);
    const lines = [{ who: FAC.slaughter.boss, text: `【방패 매달기】오크와 트롤이 ${os.length}명을 하나씩 거대한 성기에 박아 넣고 머리채를 잡아 앞에 든다. 인질이자 살아있는 방패다. 한 명 10G, 모두 ${v}G · 마왕군 +${os.length * 2}.`, img: 'cg/_bg/SH33.webp' },
      { who: '', text: '카메라가 지켜보는 토벌 현장. 헌터들은 함부로 쏘지 못한다. 빗나간 화살이 몸에 박혀도 오크는 아랑곳없이 전진한다.', img: '' }];
    return { lines: [...lines, ...ev] };
  }

  if (kind === 'freeze') { // 12/14 냉동실: 얼려서 재고로. 유지비 없음, 돈은 팔 때
    st.frozen = (st.frozen || []).concat(os.map(() => st.day)); st.jail = st.jail.filter(u => u.g !== 'orange'); st.q.bulk++; if (st.ds) st.ds.act += os.length;
    log(`오렌지 ${os.length}명 냉동실로  재고 ${st.frozen.length}`, 'em'); const ev = []; checkQuests(ev);
    return { lines: [{ who: '', text: `【냉동실】${os.length}명을 얼음방에 몰아넣고 문을 잠근다. 서로 몸을 비비며 버틴다.`, img: 'cg/_bg/FZ_rub.webp' },
      { who: '', text: '얼마 안 가 하나둘 정신을 잃는다. 사이에 누운 아이는 벌써 굳었다.', img: 'cg/_bg/FZ_fade.webp' },
      { who: '', text: `냉동 재고로 쌓아 둔다. 인육 시세가 오르면 판다. (재고 ${st.frozen.length})`, img: 'cg/_bg/FZ_stock.webp' }, ...ev] };
  }
  if (kind === 'bundle') { // 협회 경유 창녀 묶음 판매: 5명 단위로만, 값은 도축과 비슷
    if (!open('bundle')) return { err: `${CFG.unlock.bundle}일째에 해금` };
    const n = Math.floor(os.length / 5) * 5; if (!n) return { err: `5명 단위로만 넘긴다 (지금 ${os.length}명)` };
    const sold = os.slice(0, n), v = n * CFG.grade.orange.meat; st.gold += v; st.rel = Math.min(100, st.rel + 1); st.q.bulk++; if (st.ds) st.ds.act += n;
    st.jail = st.jail.filter(u => !sold.includes(u)); log(`오렌지 ${n}명을 협회 도매상에 묶어 넘겼다  ${v}G`);
    const u = sold[0], cs = ['PRb1_bundle', 'PRp_pillory', 'PRp_row'].filter(c => hasCode(u, c)), ev = []; checkQuests(ev);
    return { lines: [{ who: '', text: `【묶음 판매】목줄로 ${n}명을 줄줄이 엮어 창고 반출구로 끌고 간다. 도매상이 전표 한 장과 봉투 하나를 건넨다. 한 명씩이면 운송비가 더 든다.${cs.length ? '' : '\n(CG 준비 중)'}`, img: cs.length ? img(u, cs[0]) : img(u) },
      ...cs.slice(1).map(c => ({ who: '', text: '', img: img(u, c) })), { who: '', text: '싸구려 방에서 나무 칼을 목에 찬 채, 손님이 줄을 선다.' }, ...ev] };
  }
  if (!open(kind)) return { err: `${CFG.unlock[kind]}일째에 해금` };
  const cost = 0; st.dp += os.length * 4; st.q.bulk++; addCoop('barn', CFG.coop.per); addSus(-CFG.sus.bulk);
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
  get GD() { return GD; }, get st() { return st; }, set st(v) { st = v; },
  orderCond, slaughterNow, guildOf, amk, envoyImg, lezEnvoy, hangBothEnvoy, disposeEnvoy, releaseEnvoy, tortureEnvoy, reportSecret, quotaGot, sortie, sortieEsc, sortieOpen, buyTroops, troopPrice, sellFrozen, frozenValue, checkGoals, goalProg, genreName: g => GJA[g] || g, dormSwap, prepStep, cookNow, kprepFinishAll, jailImg, setMeal, demandLeft, newGame, nextDay, skipToEvent, act, canExit, dormIn, dormOut, gift, train, feedEssence, enchant, heroDrink, bulkOrange, buyBlack, expandJail, castle, setEntry, entries, hinCost, coopMul, sceneGenres, genreLock, npcImg, bgImg,
  powerOf, dunPower, raidPower, demonPower, rankOf, nextRaidIn, jailCap, mine, month, open, img, unseenIn, activeQuests, qprog, gradeOf, overflow,
  hmap: () => HMAP, gja: () => GJA,
};
if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
