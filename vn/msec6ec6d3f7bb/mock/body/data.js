/* 몸 엔진に渡すデータ：特性の係数と「掛け方」の行。
   行を足す＝ジャンルを足す。エンジン（engine.js）には触らない。
   行に書けるチャンネル：water・food{kcal,kg,abs,germ}・milk{rate,eff}・juice{rate,eff,I}・bleed・mech[{site,mode,I,depth,duty}]・
   move・sleep・social・air・ctrl・bio{dirt,damp,ute}・psych[{k,I,ctrl}]・drug[{id,mg}]・mana{amb,seal,drain}・work・cond[{cue,lam,rate}] */
(function (root) {
  /* 特性 → 体の土台の数字（掛ける。fat・mus・grit は足す）。札の名前は data/traits.js と同じ */
  const BTRAITS = {
    살집: { fat: 0.07, metab: 0.95 }, 가녀림: { fat: -0.06, mus: -0.03 }, 거유: { gland: 1.4 }, 소형: {}, 장신: {},
    튼튼: { heal: 1.3, imm: 1.3, resil: 1.1 }, 허약: { heal: 0.75, imm: 0.7, resil: 0.9 }, 다산: { pelvis: 1.2 },
    엄살: { pain: 1.5 }, 고마나: { core: 1.5, valve: 1.2 },
    순종: { resil: 0.8, fear: 1.1 }, 반항: { resil: 1.25, grit: 0 }, 울보: { fear: 1.5, resil: 0.85 }, 꿋꿋: { fear: 0.5, resil: 1.4, grit: 1 },
    무지: { cog: 0.9, shame: 0.7 }, 총명: { cog: 1.1, shame: 1.2 },
  };
  /* 掛け方。lay＝層。knob＝つまみ（範囲と既定）。row(k)＝つまみから刺激を作る */
  const SIT = {
    /* 場所 */
    숙소: { lay: '장소', nm: '숙소', row: () => ({ move: 1, sleep: 1, social: 1, bio: { dirt: 0.05 }, ctrl: 0.6 }) },
    감옥: { lay: '장소', nm: '감옥', row: () => ({ move: 0.3, sleep: 0.85, social: 0.3, bio: { dirt: 0.4, damp: 0.002 }, psych: [{ k: '공포', I: 0.15, ctrl: 0 }, { k: '고립', I: 0.15, ctrl: 0 }] }) },
    교배기: { lay: '장소', nm: '교배기 고정', row: () => ({ move: 0.15, sleep: 0.75, social: 0.1, bio: { dirt: 0.4, ute: 0.02 }, work: 300, psych: [{ k: '공포', I: 0.3, ctrl: 0 }, { k: '수치', I: 0.3, ctrl: 0 }] }) },
    /* 우리＝家畜の囲い。詰め込み・糞尿・餌の奪い合い・踏まれる・眠れない → 早く肉にしないと値が落ちる（ユーザー 12/21）*/
    우리: { lay: '장소', nm: '우리', row: () => ({ move: 0.6, sleep: 0.55, social: 0.8, crowd: 1, bio: { dirt: 0.9, damp: 0.012, worm: 0.012 }, mech: [{ site: 'limb', mode: '타격', I: 0.35, depth: 0.3, duty: 0.05, src: '우리에서 밟히고 물림' }, { site: 'back', mode: '마찰', I: 0.4, depth: 0.1, duty: 0.3, src: '젖은 바닥' }], psych: [{ k: '수치', I: 0.1, ctrl: 0 }, { k: '공포', I: 0.45, ctrl: 0 }] }) },
    독방: { lay: '장소', nm: '독방', row: () => ({ move: 0.1, sleep: 0.8, social: 0, bio: { dirt: 0.3 }, psych: [{ k: '고립', I: 0.3, ctrl: 0 }] }) },
    찬감방: { lay: '장소', nm: '찬 감방(5도)', row: () => ({ move: 0.3, sleep: 0.6, social: 0.3, cold: { temp: 5 }, bio: { dirt: 0.4 }, psych: [{ k: '공포', I: 0.15, ctrl: 0 }] }) },
    서늘한감방: { lay: '장소', nm: '서늘한 감방(15도)', row: () => ({ move: 0.3, sleep: 0.8, social: 0.3, cold: { temp: 15 }, bio: { dirt: 0.4 }, psych: [{ k: '공포', I: 0.15, ctrl: 0 }] }) },
    냉수조: { lay: '장소', nm: '찬 물통(10도)', row: () => ({ move: 0.2, sleep: 0.2, social: 0.2, cold: { temp: 10, wet: 1 }, bio: { dirt: 0.2 }, psych: [{ k: '공포', I: 0.5, ctrl: 0 }] }) },
    겨울감옥: { lay: '장소', nm: '겨울 감옥(16도)', row: () => ({ move: 0.3, sleep: 0.7, social: 0.3, cold: { temp: 16 }, bio: { dirt: 0.4, damp: 0.004 }, psych: [{ k: '공포', I: 0.15, ctrl: 0 }, { k: '고립', I: 0.15, ctrl: 0 }] }) },
    겨울우리: { lay: '장소', nm: '겨울 우리(12도 · 바람)', row: () => ({ move: 0.6, sleep: 0.5, social: 0.8, cold: { temp: 12, wet: 0 }, bio: { dirt: 0.8, damp: 0.01 }, psych: [{ k: '수치', I: 0.1, ctrl: 0 }, { k: '공포', I: 0.2, ctrl: 0 }] }) },
    난로구경: { lay: '세계', nm: '난로 — 땔감이 타는 걸 봄', row: () => ({ psych: [{ k: '공포', I: 0.3, ctrl: 0 }] }) },
    /* 処遇 */
    급식_적게: { lay: '급식', nm: '급식 적게', row: () => ({ water: 0.8, food: { kcal: 700, kg: 0.4 } }) },
    급식_보통: { lay: '급식', nm: '급식 보통', row: () => ({ water: 2, food: { kcal: 1700, kg: 1 } }) },
    급식_넉넉: { lay: '급식', nm: '급식 넉넉', row: () => ({ water: 2.6, food: { kcal: 2600, kg: 1.5 } }) },
    급식_숙소: { lay: '급식', nm: '숙소 식사', row: () => ({ water: 2.5, food: { adlib: 1, kg: 1.2 } }) },
    급식_오물: { lay: '급식', nm: '오물 급식', row: () => ({ water: 1.5, food: { kcal: 1500, kg: 1.2, abs: 0.55, germ: 0.05, worm: 0.002 }, psych: [{ k: '수치', I: 0.2, ctrl: 0 }] }) },
    /* 設備 */
    착유기: { lay: '설비', nm: '착유기 고정', knob: { 세기: [0.2, 1, 0.5] }, row: k => ({ move: 0.15, social: 0.2, sleep: 0.75, milk: { rate: 99, eff: 1 }, mech: [{ site: 'nipple', mode: '마찰', I: 0.15 + 0.3 * k.세기, duty: 0.08 }], bio: { dirt: 0.5 }, psych: [{ k: '수치', I: 0.2, ctrl: 0 }] }) },
    /* 채취기＝감옥 の子の 애액 を 병 に取る（企画_生産.md §5）。動けない・眠りが浅い・腟の摩擦・수치。量は体が決める */
    채취기: { lay: '설비', nm: '채취기 고정', knob: { 세기: [0.2, 1, 0.5] }, row: k => ({ move: 0.15, social: 0.2, sleep: 0.8 - 0.2 * k.세기, juice: { rate: 99, eff: 1, I: k.세기 }, mech: [{ site: 'genital', mode: '마찰', I: 0.15 + 0.2 * k.세기, depth: 0.3, duty: 0.25 }], bio: { dirt: 0.5, ute: 0.004 }, psych: [{ k: '수치', I: 0.3, ctrl: 0 }] }) },
    손착유: { lay: '설비', nm: '손으로 짜기', row: () => ({ milk: { rate: 99, eff: 0.9 }, mech: [{ site: 'nipple', mode: '마찰', I: 0.2, duty: 0.04 }], psych: [{ k: '수치', I: 0.1, ctrl: 0 }] }) },
    목줄: { lay: '구속', nm: '마력 목줄', row: () => ({ mana: { seal: 1 } }) },
    /* 投薬 */
    마력뽑기: { lay: '설비', nm: '마력 뽑기', knob: { 양: [0.1, 1.5, 0.8] }, row: k => ({ mana: { drain: k.양 }, move: 0.3, psych: [{ k: '공포', I: 0.2, ctrl: 0 }] }) },
    마력주입: { lay: '설비', nm: '마력 주입', knob: { 양: [0.1, 1.5, 0.5], 맞음: [0, 1, 0.5] }, row: k => ({ mana: { inject: k.양, compat: k.맞음 }, psych: [{ k: '공포', I: 0.2, ctrl: 0 }] }) },
    착유약: { lay: '투약', nm: '착유약', row: () => ({ drug: [{ id: 'milk', mg: 1 }] }) },
    멍약: { lay: '투약', nm: '멍약', knob: { 양: [0.5, 4, 1] }, row: k => ({ drug: [{ id: 'sedate', mg: k.양 }] }) },
    수면박탈: { lay: '구속', nm: '잠 안 재우기', row: () => ({ sleep: 0.1, psych: [{ k: '공포', I: 0.2, ctrl: 0 }] }) },
    /* 行為（決まった長さ）。h＝時間 */
    채찍: { lay: '행위', nm: '채찍', h: 0.5, step: 1 / 12, knob: { 세기: [0.1, 1, 0.5], 멈춤: [0, 1, 0] }, row: k => ({ mech: [{ site: 'back', mode: '타격', I: k.세기, depth: 0.1 + 0.2 * k.세기, duty: 1 }], ctrl: k.멈춤, psych: [{ k: '공포', I: 0.5 * k.세기, ctrl: k.멈춤 }] }) },
    본보기: { lay: '행위', nm: '본보기 구경', h: 0.5, step: 1 / 12, knob: { 세기: [0.1, 1, 0.7] }, row: k => ({ psych: [{ k: '공포', I: 0.8 * k.세기, ctrl: 0 }] }) },
    쓰다듬기: { lay: '행위', nm: '달래기', h: 0.5, step: 1 / 12, row: () => ({ psych: [{ k: '안심', I: 0.6 }, { k: '유대', I: 0.3 }], ctrl: 1 }) },
    채혈: { lay: '행위', nm: '채혈', h: 0.25, step: 1 / 12, knob: { 양: [0.1, 1.5, 0.4] }, row: k => ({ bleed: k.양 / 0.25, psych: [{ k: '공포', I: 0.2, ctrl: 0 }] }) },
    끓는물: { lay: '행위', nm: '끓는 물', h: 1 / 360, step: 1 / 3600, knob: { 부위: ['limb', 'limb', 'limb'] }, row: () => ({ heat: [{ site: 'limb', temp: 100, medium: '습' }], psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
    인두: { lay: '행위', nm: '달군 쇠', h: 1 / 720, step: 1 / 3600, row: () => ({ heat: [{ site: 'nipple', temp: 300, medium: '쇠' }], psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
    통구이: { lay: '행위', nm: '통구이', h: 1, step: 1 / 360, row: () => ({ heat: [{ site: 'whole', temp: 200, medium: '건' }], move: 0, psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
    물고문: { lay: '행위', nm: '물고문', h: 1 / 6, step: 1 / 360, row: () => ({ sub: { duty: 0.5 }, psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
    물에담금: { lay: '행위', nm: '물에 담금', h: 0.05, step: 1 / 360, knob: { 분: [0.5, 10, 3] }, row: () => ({ sub: { duty: 1 }, psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
    교살: { lay: '행위', nm: '교살', h: 0.2, step: 1 / 360, knob: { 세기: [0.3, 1, 1] }, row: k => ({ mech: [{ site: 'neck', mode: '교살', I: k.세기 }], psych: [{ k: '공포', I: 1, ctrl: 0 }] }) },
  };
  /* つまみに値を入れて刺激の行にする */
  function row(id, knobs) { const s = SIT[id]; if (!s) throw new Error('없는 상황: ' + id); const k = {}; for (const n in (s.knob || {})) k[n] = knobs && knobs[n] != null ? Math.max(s.knob[n][0], Math.min(s.knob[n][1], knobs[n])) : s.knob[n][2]; const r = s.row(k); (r.mech || []).forEach(m => { m.src = s.nm; }); (r.heat || []).forEach(m => { m.src = s.nm; }); return r; }
  const API = { BTRAITS, SIT, row };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BODYDATA = API;
})(typeof window !== 'undefined' ? window : this);
