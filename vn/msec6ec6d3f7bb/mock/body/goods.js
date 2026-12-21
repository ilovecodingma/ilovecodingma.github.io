/* 물품 엔진：体を「品物」として検める（企画_共通エンジン §7 産物）。
   goods(b)＝今この体から取れる品の一覧。品ごとに 量・状態・等級・傷んだわけ。値段はここでは付けない（経済の側が読む）。
   生きていても死んでいても同じ。死んだ後は時間とともに鮮度が落ちる（engine の死後の過程）。 */
(function (root) {
  const B = (typeof require !== 'undefined') ? require('./engine.js') : root.BODY;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, pc = x => Math.round(x * 100);
  const GRADE = [[0.95, '특'], [0.85, '상'], [0.7, '중'], [0.5, '하'], [0, '폐기']];
  const grade = q => (GRADE.find(g => q >= g[0]) || GRADE[4])[1];
  /* 傷んだわけ：その部位に積もった害の上位（今も欠けがある時だけ）*/
  const whyOf = (o, lost) => lost < 0.03 || !o.by ? [] : Object.entries(o.by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  /* 臓器 1 つの品書き */
  function organ(b, k, wX) {
    const o = b.org[k], D = B.ORG[k], fnc = clamp(o.s * (1 - 0.5 * o.f) * (1 - 0.6 * o.p), 0, 1);
    let q = fnc * (1 - 0.5 * o.c); const flags = [];
    if (o.p > 0.3) { q = Math.min(q, 0.3); flags.push('감염'); } else if (o.p > 0.02) { q *= 0.8; flags.push('균 있음'); }
    if (b.sys > 0.3) { q = Math.min(q, 0.2); flags.push('패혈'); }
    if (o.c > 0.05) flags.push('흉 ' + pc(o.c) + '%'); if (o.f > 0.3) flags.push('염증');
    return { k, nm: D[0], g: Math.round(D[1] * (b.kg0 / 55) * (wX || 1)), fn: pc(fnc), q: r2(q), gr: grade(q), flags, why: whyOf(o, 1 - q) };
  }
  function goods(b) {
    const O = b.org, kg = B.weight(b), dead = !b.alive, hrs = dead ? b.t - b.diedAt : 0, rot = dead ? (b.rot || 0) : 0, musS = dead ? b.atDeath.mus : b.org.mus.s, lean = (b.Fix / b.Fix0), fatX = b.F / b.F0, cap = b.M.core * (b.P0 + b.R0);
    const drug = Object.values(b.drug || {}).reduce((a, x) => a + x, 0), dehyd = clamp((b.W0 - b.W) / b.kg0, 0, 1), sore = 1 - O.skn.s;
    const X = dead ? b.atDeath.X : b.X, AL = dead ? b.atDeath.AL : b.AL;
    const L = [];
    /* ── 고기 ── */
    { const flags = [], why = []; let q = 1;
      const meatKg = b.Mu * 0.9 * (0.5 + 0.5 * musS),   /* 傷んだ所は切り落とす */ fatKg = Math.max(0, b.F - b.kg0 * 0.03) * 0.8, marb = b.F / kg;
      if (marb < 0.12) { q *= 0.75; flags.push('마름'); why.push('굶주림'); } else if (marb > 0.38) { q *= 0.85; flags.push('기름 과다'); why.push('과식'); } else if (marb >= 0.22 && marb <= 0.32) flags.push('마블링 좋음');
      if (b.Mu / b.Mu0 < 0.8) { q *= 0.8; flags.push('근육 빠짐'); why.push(b.adapt < 0.95 ? '굶주림' : '못 움직임'); }
      if (AL > 0.5 || b.adapt < 0.9) { q *= 0.85; flags.push('검고 질김'); why.push('오래 지침'); }          /* DFD：글리코겐이 바닥 */
      else if (X > 0.7) { q *= 0.85; flags.push('물 빠지고 창백'); why.push('잡을 때 겁에 질림'); }          /* PSE：죽기 직전의 급성 스트레스 */
      if (musS < 0.97) { q *= 0.5 + 0.5 * musS; flags.push('멍 · 상처'); why.push(...whyOf(O.mus, 1 - O.mus.s)); }
      if (drug > 0.3) { q *= 0.8; flags.push('약 잔류'); why.push('약'); }
      if (b.sys > 0.3) { q = Math.min(q, 0.2); flags.push('패혈 — 못 먹음'); why.push('패혈증'); } else if (O.mus.p > 0.3 || O.skn.p > 0.5) { q *= 0.7; flags.push('곪은 데 도려냄'); why.push('감염'); }
      if (dead && !(b.atDeath.bled > 0.3)) { q *= 0.9; flags.push('피 안 뺌'); }
      if (dead && rot > 12) { q *= clamp(1 - (rot - 12) / 60, 0, 1); flags.push(rot > 48 ? '상함' : '선도 떨어짐'); why.push('방치'); }
      const steep = clamp(b.M.t, 0, 3); if (steep > 1.3) flags.push('마력이 뱀');
      L.push({ k: 'meat', nm: '고기', amt: r1(meatKg), unit: 'kg', sub: `지방 ${r1(fatKg)}kg · 지방률 ${pc(marb)}%`, q: r2(q), gr: grade(q), mana: r2(steep * b.M.core), flags, why: [...new Set(why)] }); }
    /* ── 내장 · 장기 ── */
    const wx = { liv: lean * (fatX > 1.3 ? 1 + (fatX - 1.3) * 0.5 : 1), hrt: lean, kid: lean, spl: lean, pan: lean, int: lean, stm: lean, col: lean, lng: 1, brn: 1, eye: 1, ute: 1, bld: 1, bm: 1, thr: 1 };
    ['hrt', 'liv', 'kid', 'lng', 'spl', 'pan', 'stm', 'int', 'col', 'ute', 'eye', 'brn', 'bm'].forEach(k => { const x = organ(b, k, wx[k]); if (k === 'liv' && fatX > 1.3) x.flags.push('지방간'); if (dead) x.flags.push(x.fn > 50 ? '이식 가능' : x.fn > 0 ? '식용만' : '못 씀'); L.push({ ...x, k: 'og_' + k, amt: x.g, unit: 'g', cls: '장기' }); });
    /* ── 가죽 ── */
    { const o = O.skn, q = clamp((1 - (1 - o.s) * 2.5) * (1 - o.c * 6) * (o.p > 0.3 ? 0.5 : 1), 0, 1), flags = []; if (o.c > 0.002) flags.push('흉 ' + pc(o.c) + '%'); if (sore > 0.03) flags.push('상처'); if (o.p > 0.3) flags.push('곪음'); if (dehyd > 0.05) flags.push('푸석함');
      L.push({ k: 'skin', nm: '가죽', amt: r1(1.5 * Math.pow(kg / 55, 0.67)), unit: '㎡', q: r2(q), gr: grade(q), flags, why: whyOf(o, 1 - q) }); }
    /* ── 유방 · 젖 ── */
    { const x = organ(b, 'brs', (b.inn.gland || 1) * (b.lac.on ? 1.4 : 1)); L.push({ ...x, k: 'og_brs', amt: x.g, unit: 'g', cls: '장기' });
      if (b.lac.on) { const q = clamp((0.3 + 0.4 * x.fn / 100 + 0.3 * clamp(1 - dehyd * 8, 0, 1)) * (O.brs.p > 0.3 ? 0.4 : 1) * (drug > 0.3 ? 0.9 : 1), 0, 1), flags = []; if (O.brs.p > 0.3) flags.push('고름 섞임'); if (drug > 0.3) flags.push('약 잔류'); if (dehyd > 0.04) flags.push('묽고 적음');
        L.push({ k: 'milk', nm: '젖', amt: r2(b.lac.out), unit: 'L/일', q: r2(q), gr: grade(q), mana: r2(clamp(b.M.b / cap, 0, 3) * b.M.core * (0.6 + 0.8 * b.X) * (1 - 0.5 * b.H)), flags, why: [O.brs.p > 0.3 ? '유선 감염' : null, dehyd > 0.04 ? '물 부족' : null, ...whyOf(O.brs, 1 - x.q)].filter(Boolean) }); } }
    /* ── 피 ── */
    { const vol = b.P + b.R, hct = b.R / Math.max(0.1, vol) / 0.4, q = clamp(Math.min(1, hct) * (b.sys > 0.1 ? 0.2 : 1) * (drug > 0.3 ? 0.8 : 1) * (dead ? clamp(1 - rot / 6, 0, 1) : 1), 0, 1), flags = []; if (hct < 0.8) flags.push('묽음'); if (b.sys > 0.1) flags.push('균'); if (drug > 0.3) flags.push('약 잔류'); if (dead && hrs > 1) flags.push('굳음');
      L.push({ k: 'blood', nm: '피', amt: r1(vol), unit: 'L', sub: `한 번에 뽑을 수 있는 양 ${r1(Math.max(0, vol - (b.P0 + b.R0) * 0.88))}L`, q: r2(q), gr: grade(q), mana: r2(b.M.b / Math.max(0.1, vol)), flags, why: [] }); }
    /* ── 마력（엑기스의 밑천）── */
    { const pr = b.M.b / cap, q = clamp(0.5 + 0.5 * Math.min(1, pr) - 0.3 * b.H, 0, 1), flags = []; if (pr > 1.6) flags.push('넘침 — 마력열'); if (pr < 0.3) flags.push('바닥'); if (b.M.t > 1.3) flags.push('살에 뱀(숙성)'); if (b.H > 0.75) flags.push('묽게 샘'); if (b.X > 0.6) flags.push('짙게 뿜음');
      L.push({ k: 'mana', nm: '마력', amt: r1(b.M.b), unit: '단위', sub: `마핵 ${r2(b.M.c)} · 찬 정도 ${pc(pr)}% · 밴 정도 ${pc(b.M.t)}%`, q: r2(q), gr: grade(q), flags, why: [] }); }
    /* ── 통째（산 채 · 시체）── */
    { const m = B.mind(b); if (!dead) L.push({ k: 'mind', nm: '정신', amt: m.cog, unit: '', sub: `${m.type} · 뇌 ${m.brain}% · 따름 ${m.bond} · 무력 ${m.helpless}`, q: m.cog / 100, gr: '-', flags: [m.back === '돌아옴' ? '쉬면 돌아옴' : m.back === '일부만' ? '일부만 돌아옴' : '안 돌아옴'], why: Object.entries(b.org.brn.by || {}).sort((a, c) => c[1] - a[1]).slice(0, 2).map(x => x[0]) }); }
    { const vit = ['hrt', 'lng', 'liv', 'kid'].map(k => clamp(O[k].s * (1 - 0.5 * O[k].f) * (1 - 0.6 * O[k].p), 0, 1)), rd = B.read(b), flaw = L.filter(x => x.gr === '하' || x.gr === '폐기').map(x => x.nm);
      const q = dead ? 0 : clamp(Math.min(rd.health / 100, ...vit) * (1 - 0.3 * O.skn.c) * (b.sys > 0.3 ? 0.3 : 1), 0, 1);
      L.unshift({ k: 'whole', nm: dead ? '시체' : '산 몸', amt: r1(kg), unit: 'kg', sub: dead ? `죽은 지 ${r1(hrs)}시간 · ${b.cause}` : `건강 ${rd.health} · ${rd.phase}`, q: r2(q), gr: dead ? '-' : grade(q), flags: flaw.length ? ['흠: ' + flaw.slice(0, 4).join(' · ')] : [], why: [] }); }
    return L;
  }
  /* 두 시점의 차이：어떤 물품이 얼마나 달라졌나 */
  function diff(g0, g1) { return g1.map(x => { const o = g0.find(y => y.k === x.k); return o && (o.gr !== x.gr || Math.abs(o.amt - x.amt) / Math.max(0.01, o.amt) > 0.05) ? { nm: x.nm, from: `${o.amt}${o.unit} ${o.gr}`, to: `${x.amt}${x.unit} ${x.gr}`, why: x.why, flags: x.flags } : null; }).filter(Boolean); }
  const API = { goods, diff, grade, GRADE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BODYGOODS = API;
})(typeof window !== 'undefined' ? window : this);
