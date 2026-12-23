/* 몸 엔진 v0（企画_身体モデル_数理.md）
   知っているのは「体」と「刺激のチャンネル」だけ。착유も 교수형も知らない。
   make(o)＝体を作る／step(b,stim,dtH)＝dtH 時間ぶん進める／read(b)＝体を読む。
   乱数は体が持つ種から（同じ入力なら同じ結果）。 */
(function (root) {
  'use strict';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (x, x0, x1, y0, y1) => y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0), 0, 1);

  /* 臓器：名前・55kg 女性の重さ(g)・常温で血が止まってから保つ分・治りの速さ */
  const ORG = {
    brn: ['뇌', 1230, 5, 0.3], eye: ['눈', 15, 240, 0.5], thr: ['목 · 기도', 40, 120, 1],
    lng: ['폐', 820, 60, 0.8], hrt: ['심장', 250, 25, 0.5], liv: ['간', 1290, 45, 1.5],
    spl: ['비장', 115, 120, 1], pan: ['췌장', 90, 45, 0.6], stm: ['위', 130, 180, 1.2],
    int: ['소장', 650, 120, 1.2], col: ['대장', 370, 180, 1.2], kid: ['신장', 224, 60, 0.7],
    bld: ['방광', 40, 240, 1], ute: ['자궁', 60, 240, 1], brs: ['유방', 640, 480, 0.8],
    skn: ['피부', 2900, 720, 1.3], mus: ['근육', 0, 360, 1], bm: ['골수', 1100, 480, 1],
  };
  /* 体の地図：部位 → 浅い層から深い層へ [臓器, その深さから当たる] */
  const SITE = {
    head: [['skn', 0], ['brn', 0.6]], neck: [['skn', 0], ['thr', 0.3]],
    chest: [['skn', 0], ['mus', 0.2], ['lng', 0.5], ['hrt', 0.7]],
    breast: [['skn', 0], ['brs', 0.1]], nipple: [['brs', 0]],
    belly: [['skn', 0], ['mus', 0.2], ['int', 0.4], ['stm', 0.5], ['liv', 0.5], ['col', 0.5], ['kid', 0.7], ['pan', 0.7], ['spl', 0.7]],
    pelvis: [['skn', 0], ['bld', 0.4], ['ute', 0.5]], genital: [['ute', 0.3]],
    back: [['skn', 0], ['mus', 0.2], ['kid', 0.7]], limb: [['skn', 0], ['mus', 0.2]], whole: [['skn', 0]],
  };
  /* 部位が体の表面・筋に占める割合（皮・筋は全身の組織なので、傷は面積ぶんだけ）*/
  const AREA = { head: 0.07, neck: 0.02, chest: 0.12, breast: 0.04, nipple: 0.005, belly: 0.12, pelvis: 0.08, genital: 0.01, back: 0.18, limb: 0.36, whole: 1 };
  const wide = (k, site) => (k === 'skn' || k === 'mus') ? (AREA[site] || 1) : 1;
  const HEATM = { 건: [0.2, 2], 습: [0.8, 6], 기름: [1, 20], 불: [1, 10], 쇠: [1, 1] };   /* 媒体：[皮へ伝わる割合, 体の芯を温める速さ] */
  const MODE = { 압박: 0.02, 마찰: 0.03, 견인: 0.03, 타격: 0.12, 절개: 0.6, 관통: 0.6, 확장: 0.05, 교살: 0 };   /* 強さ 1 で 1 時間あたりに壊す割合 */
  const PAIN = { 압박: 0.3, 마찰: 0.4, 견인: 0.5, 타격: 0.8, 절개: 1, 관통: 1, 확장: 0.6, 교살: 0.7 };
  const CORE = { o: 0.3, r1: 0.6, r2: 1, r3: 1.5, b: 3, g: 8 };     /* 마핵の大きさ（創作） */
  const DEP = { o: 0.1, r1: 0.2, r2: 0.3, r3: 0.4, b: 0.7, g: 0.9 }; /* 体が마력に頼る度合い（創作） */
  const K = {
    rhoF: 9400, rhoL: 1800, forbes: 1.99,          /* Hall 2011：C=10.4×ρL/ρF */
    insens: 0.012, urineMin: 0.5, absorbMax: 2.5,  /* L/kg/日、L/日 */
    healDays: 14, inflamDays: 4, milkKcal: 840, juiceBase: 0.006, juiceMax: 0.06,   /* 愛液 L/日：安静 約 6 g（Owen & Katz 1999・要確認）／刺激し続けた時の上限は創作 */
        /* 乳 1L の代価（675kcal/0.8L） */
    tauW: 18.2, tauS: 4.2,                         /* 二過程モデル */
  };

  /* 薬・毒：liv・kid＝肝腎への害／brn／resp＝息を止める度合い／bleed＝血が止まらず漏れる L/時／para＝体が動かない／worm＝虫下し／half＝半減期(時) */
  const DRUG = { milk: { liv: 0.0006, kid: 0.00025, half: 12 }, sedate: { liv: 0.00015, kid: 0.00005, half: 12 }, 신경독: { resp: 1, half: 2 }, 출혈독: { bleed: 0.12, half: 8 }, 간독: { liv: 0.02, half: 24 }, 마비독: { para: 1, half: 4 }, 구충제: { liv: 0.0002, worm: 1, half: 12 } };
  function rnd(b) { b.seed = (b.seed * 1664525 + 1013904223) >>> 0; return b.seed / 4294967296; }

  /* 体を作る。o＝{kg,cm,fat(0-1),tier,traits[],seed}。特性は土台の数字を動かすだけ */
  function make(o, TRAITS) {
    o = o || {}; const inn = { heal: 1, imm: 1, metab: 1, pain: 1, fear: 1, shame: 1, resil: 1, grit: 0, valve: 1, gland: 1, core: 1, fat: 0, mus: 0, pelvis: 1, cog: 1 };
    (o.traits || []).forEach(t => { const T = (TRAITS || {})[t]; if (T) for (const k in T) inn[k] = (k === 'fat' || k === 'mus' || k === 'grit') ? inn[k] + T[k] : inn[k] * T[k]; });
    const kg = o.kg || 52, fatP = clamp((o.fat == null ? 0.25 : o.fat) + inn.fat, 0.1, 0.45), F = kg * fatP, Mu = kg * clamp(0.31 + inn.mus, 0.2, 0.42);
    const BV0 = kg * 0.065, org = {};
    for (const k in ORG) org[k] = { s: 1, c: 0, f: 0, p: 0 };
    const tier = o.tier || 'r1', core = (CORE[tier] || 1) * inn.core;
    return {
      t: 0, seed: (o.seed || 1) >>> 0, alive: true, cause: null, tier, traits: o.traits || [], inn, cm: o.cm || 158,
      kg0: kg, W0: kg * 0.5, W: kg * 0.5, F, F0: F, Fmin: kg * 0.04, Mu, Mu0: Mu, Fix: kg - F - Mu, Fix0: kg - F - Mu,
      P0: BV0 * 0.6, R0: BV0 * 0.4, P: BV0 * 0.6, R: BV0 * 0.4, org,
      adapt: 1, S: 0.3, debt: 0, X: 0, AL: 0, H: 0, V: {}, sys: 0, conscious: true, phase: '평온',
      lac: { on: false, day: 0, cap: 0, Vm: 0, stasis: 0, out: 0 }, sec: { Vj: 0, ar: 0, out: 0 },
      M: { core, b: core * BV0, t: 0.5, c: core }, drug: {}, ev: [], flags: {}, tot: { milk: 0, milkM: 0, juice: 0, juiceM: 0 },
    };
  }

  const fn = (b, k) => { const o = b.org[k]; return o ? clamp(o.s * (1 - 0.5 * o.f) * (1 - 0.6 * o.p), 0, 1) : 1; };
  const ev = (b, k, nm, why) => { if (b.flags[k]) return; b.flags[k] = 1; b.ev.push({ t: Math.round(b.t * 1000) / 1000, k, nm, why: why || '' }); };
  const un = (b, k) => { delete b.flags[k]; };
  const hurt = (b, k, d, why, local) => { const o = b.org[k]; if (!o || d <= 0) return; if (why) { o.by = o.by || {}; o.by[why] = (o.by[why] || 0) + d; } o.s = clamp(o.s - d, 0, 1); o.f = clamp(o.f + d * 2, 0, 1); if (d > 0.15) o.c = clamp(o.c + (d - 0.15) * 0.4, 0, 0.9); if (k === 'brn') o.c = clamp(o.c + 0.5 * d, 0, 0.95); if (local != null && (k === 'skn' || k === 'mus')) o.c = clamp(o.c + d * (0.1 + 0.6 * clamp(local, 0, 1)), 0, 0.9); };   /* 皮・筋：その場の深さで痕が残る */

  /* 泌乳を始める（出産・薬）。cap＝1 日に作れる量 L */
  function lactate(b, on) { if (on) { b.lac.on = true; b.lac.day = 0; b.lac.cap = 0.75 * b.inn.gland * (b.kg0 / 55); b.lac.stasis = 0; } else b.lac.on = false; }

  function step(b, st, dtH) {
    st = st || {}; const dt = dtH, dd = dt / 24, hod = b.t % 24;
    if (!b.alive) return dead(b, st, dt);
    const kg = weight(b), O = b.org;

    /* ── 働き ── */
    const musR = b.Mu / b.Mu0, cardiac = lerp(musR, 0.42, 0.68, 0, 1);
    const hrtF = fn(b, 'hrt') * cardiac, lngF = fn(b, 'lng'), livF = fn(b, 'liv'), kidF = fn(b, 'kid'), bmF = fn(b, 'bm'), gutF = fn(b, 'int');
    const dehyd = clamp((b.W0 - b.W) / b.kg0, 0, 1);
    const nutr = clamp(lerp(b.F, b.Fmin, b.Fmin * 2.5, 0.4, 1) * lerp(musR, 0.5, 0.8, 0.3, 1), 0.1, 1);
    const sleepF = clamp(1 - b.debt / 80, 0.4, 1);
    const press = b.M.b / (b.M.core * (b.P0 + b.R0)), dep = DEP[b.tier] || 0.3;
    const manaF = clamp(1 - dep * clamp((0.6 - press) / 0.6, 0, 1) + 0.2 * dep * clamp(press - 1, 0, 1), 0.2, 1.3);

    /* ── 掛かっているもの（刺激）── */
    const move = st.move == null ? 1 : st.move, social = st.social == null ? 1 : st.social, air = st.air == null ? 1 : st.air;
    const sleepAllow = st.sleep == null ? 1 : st.sleep, asleep = (hod >= 22 || hod < 6) ? sleepAllow : 0;
    const mech = st.mech || [], psych = st.psych || [], bio = st.bio || { dirt: 0 };

    /* ── 乳（作る → 溜まる → 抜く）── */
    let milkOut = 0; const L = b.lac;
    if (L.on && L.cap > 0.01) {
      const store = L.cap * 0.35, fil = clamp(L.Vm / store, 0, 1), hy = lerp(dehyd, 0.02, 0.1, 1, 0.3), nu = lerp(b.F, b.Fmin, b.Fmin * 2, 0.5, 1);
      const boost = b.drug.milk ? 1.3 : 1;
      L.Vm += L.cap * boost * fn(b, 'brs') * hy * nu * (1 - fil * fil) * dd;
      if (st.milk) { const eject = clamp(1 - 0.8 * b.X, 0.1, 1) * (st.milk.eff || 1); milkOut = Math.min(L.Vm, (st.milk.rate || 99) * dt) * eject; L.Vm -= milkOut; }
      if (L.Vm / store > 0.85) L.stasis += dt; else L.stasis = Math.max(0, L.stasis - dt * 2);
      if (L.stasis > 48) L.cap *= Math.pow(0.5, dt / (4 * 24));           /* 搾らないと退縮（半分になるまで約 4 日）*/
      if (L.cap < 0.05) { L.on = false; ev(b, 'dry', '젖이 말랐다', '짜지 않아 유선이 줄었다'); }
      L.day += dd; L.out = milkOut / dt * 24;
      const conc = clamp(press, 0, 3) * b.M.core * (0.6 + 0.8 * b.X) * (1 - 0.5 * b.H); /* 마력：恐怖で濃く・無力で薄く */
      b.tot.milk += milkOut; b.tot.milkM += milkOut * conc; b.M.b = Math.max(0, b.M.b - milkOut * conc * 0.5);
    }

    /* ── 愛液（滲む → 溜まる → 取る）：腟壁からの滲み出し。刺激（st.juice.I）で血が集まり滲みが増える。
       恐怖は抑える（交感神経が勝つ）・寝不足で鈍る・脱水と腟の傷で減る。解離した子は恐怖を感じないぶん量は出るが、마력 は薄い（乳と同じ式）── */
    let juiceOut = 0; const J = b.sec || (b.sec = { Vj: 0, ar: 0, out: 0 }); if (b.tot.juice == null) { b.tot.juice = 0; b.tot.juiceM = 0; }
    { const sj = st.juice, stim = sj ? clamp(sj.I == null ? 0.5 : sj.I, 0, 1) : 0, want = stim * clamp(1 - 0.6 * b.X, 0.25, 1) * sleepF;
      J.ar += (want - J.ar) * clamp(dt / 0.5, 0, 1);
      const mk = (K.juiceBase + K.juiceMax * J.ar) * lerp(dehyd, 0.02, 0.1, 1, 0.25) * fn(b, 'ute') * (b.kg0 / 55);
      J.Vj = Math.min(0.02, J.Vj + mk * dd);                                /* 溜まるのは 20 mL まで。それ以上は流れ出る */
      if (sj) { juiceOut = Math.min(J.Vj, (sj.rate || 99) * dt) * (sj.eff == null ? 1 : sj.eff); J.Vj -= juiceOut; } else J.Vj *= Math.pow(0.5, dt / 2);
      J.out = juiceOut / dt * 24;
      if (juiceOut > 0) { const conc = clamp(press, 0, 3) * b.M.core * (0.6 + 0.8 * b.X) * (1 - 0.5 * b.H); b.tot.juice += juiceOut; b.tot.juiceM += juiceOut * conc; b.M.b = Math.max(0, b.M.b - juiceOut * conc * 0.5); } }

    /* ── 寒さ：28℃ より寒いと震えて熱を作る（BMR の何倍か）。作りきれない分だけ体の芯が冷える。水は空気の 6 倍速く奪う ── */
    let coldMul = 0, coldOn = false;
    if (st.cold && typeof st.cold === 'object') { coldOn = true; const c = st.cold, ins = 1 / (0.7 + 1.2 * b.F / kg), Dm = Math.max(0, (28 - c.temp) / (c.wet ? 1.2 : 7) * ins); b.shiv = Dm > 0.2 ? (b.shiv || 0) + dt : 0;
      const Sm = (2.5 + 2.5 * Math.exp(-(b.shiv || 0) / 3)) * nutr; coldMul = Math.min(Dm, Sm); b.coldX = Math.min(0.6, Dm / 8);
      if (Dm > Sm) b.Tc = (b.Tc || 37) - (Dm - Sm) * 0.35 * dt; else if ((b.Tc || 37) < 37) b.Tc = Math.min(37, b.Tc + 1.5 * dt);
      if (c.temp < -2) { hurt(b, 'skn', (-2 - c.temp) * 0.004 * dt * 0.36, '동상', 0.5); hurt(b, 'mus', (-2 - c.temp) * 0.001 * dt * 0.36, '동상'); ev(b, 'frost', '동상', '손발이 얼었다'); } } else { b.shiv = 0; b.coldX = 0; }
    /* ── 妊娠：胎が育つぶん 熱量と마력を取る。満ちたら産む（出血・産道の傷・乳が出る）── */
    let pregKcal = 0;
    if (b.preg) { const g = b.preg; g.day += dd; const f = clamp(g.day / g.days, 0, 1); g.kgNow = g.kg * f * f * 1.6; pregKcal = g.kg * 1800 / g.days * 2 * f; b.M.b = Math.max(0, b.M.b - (g.mana || 0) * b.M.core * (b.P0 + b.R0) * f * dd / g.days * 2);
      if (g.day >= g.days) { const hard = (g.kg / 3.3) / b.inn.pelvis * (1 + 0.15 * (b.births || 0)), u = O.ute; hurt(b, 'ute', 0.12 * hard, '출산'); u.w = clamp((u.w || 0) + 0.5 * hard, 0, 1); b.wnd = (b.wnd || 0) + 1.2 * hard; b.wndHalf = 0.2 * (1 + hard); b.births = (b.births || 0) + 1; b.X = clamp(b.X + 0.8, 0, 1.5);
        b.ev.push({ t: Math.round(b.t * 1000) / 1000, k: 'birth', nm: '출산', why: g.kind || '' }); b.born = (b.born || []).concat({ t: b.t, kg: g.kg, kind: g.kind, mana: g.mana }); b.preg = null; if (!b.lac.on) lactate(b, 1); } }
    /* ── 熱量と組成（Hall の形）── */
    const act = lerp(b.adapt, 0.75, 1, 0.4, 1);                                /* 飢えると動かなくなる（ミネソタ実験）*/
    const BMR = (370 + 21.6 * (b.Mu + b.Fix)) * b.inn.metab * b.adapt;
    const EE = BMR * (1.1 + 0.35 * move * act + coldMul) + pregKcal + (st.work || 0) * act + milkOut / dt * 24 * K.milkKcal + BMR * 0.3 * b.sys;
    const abs = (st.food ? (st.food.abs == null ? 1 : st.food.abs) : 1) * lerp(gutF, 0.3, 1, 0.4, 1) * (1 - 0.4 * (b.par ? b.par.worm : 0));
    const EI = st.food && st.food.adlib ? EE * (b.F < b.F0 || b.Mu < b.Mu0 ? 1.12 : 1) : (st.food ? st.food.kcal : 0) * abs * (1 - 0.3 * (st.crowd || 0)),   /* adlib＝欲しいだけ食べる */ bal = (EI - EE) * dd, p = K.forbes / (K.forbes + Math.max(b.F, 0.1));
    if (bal < 0) {
      let dF = (1 - p) * bal / K.rhoF, dL = p * bal / K.rhoL;
      if (b.F + dF < b.Fmin) { const rest = (b.Fmin - (b.F + dF)) * K.rhoF; dF = b.Fmin - b.F; dL -= rest / K.rhoL; }
      b.F += dF; b.Mu = Math.max(b.Mu0 * 0.3, b.Mu + dL * 0.6); b.Fix = Math.max(b.Fix0 * 0.7, b.Fix + dL * 0.4);   /* 除脂肪の減りは 筋 6：臓器・水 4 */
    } else { b.F += bal * 0.9 / K.rhoF; b.Mu = Math.min(b.Mu0 * 1.15, b.Mu + bal * 0.1 / K.rhoL * move); }
    b.adapt += ((EI < EE * 0.8 ? 0.75 : 1) - b.adapt) * clamp(dd / 10, 0, 1);  /* 適応性熱産生：基礎代謝が体重あたり −25% まで */
    b.Mu -= b.Mu * (1 - move) * 0.0015 * dd;                                /* 動かせない：筋が落ちる */
    if (musR < 0.7) ev(b, 'waste', '몸이 축났다', '굶어서 근육까지 쓰고 있다'); else un(b, 'waste');

    /* ── 水 ── */
    const fever = 1 + b.sys, foodKg = st.food ? st.food.kg || 0 : 0;
    const wIn = (st.water || 0) + foodKg * 0.6 + EE * 0.00012, insens = K.insens * kg * fever, drool = b.H > 0.75 ? 0.15 : 0;
    const fixed = insens + foodKg * 0.1 + milkOut / dt * 24 * 0.88 + juiceOut / dt * 24 + drool + 0.2 * kg * (b.burnNew || 0),   /* 火傷：4mL×kg×% を 1 日で失う（Parkland）*/ oblig = K.urineMin / Math.max(0.3, kidF);
    const spare = wIn - fixed - oblig, refill = spare > 0 ? Math.min(spare, b.W0 - b.W + 0.0001, K.absorbMax) : 0;
    const urine = spare > 0 ? oblig + spare - refill : oblig;
    b.W = Math.min(b.W0 * 1.03, b.W + (wIn - fixed - urine) * dd);
    const d2 = clamp((b.W0 - b.W) / b.kg0, 0, 1);
    if (d2 >= 0.1) ev(b, 'dh3', '심한 탈수', '물이 들어오는 것보다 많이 나간다'); else if (d2 >= 0.05) ev(b, 'dh2', '탈수', '물이 모자라 오줌이 진해졌다'); else if (d2 < 0.02) { un(b, 'dh2'); un(b, 'dh3'); }

    /* ── 血 ── */
    let bleed = (st.bleed || 0);                                            /* L/時 */
    for (const id in b.drug) { const Dg = DRUG[id]; if (Dg && Dg.bleed && b.drug[id] > 0.1) { bleed += Dg.bleed * b.drug[id] * (1 + 4 * (1 - O.skn.s)); ev(b, 'hemo', '피가 멎지 않는다', '독이 피를 굳지 못하게 한다'); } }
    if (b.par && b.par.worm > 0.05) b.R = Math.max(0.2, b.R - 0.004 * b.par.worm * dd);
    if (b.wnd) { const hf = b.wndHalf || 0.25, k2 = Math.pow(0.5, dt / hf); bleed += b.wnd * hf / Math.LN2 * (1 - k2) / dt; b.wnd *= k2; if (b.wnd < 0.0005) b.wnd = 0; }   /* 傷口の血：固まりながら減る（刻みに依らないよう積分）*/
    mech.forEach(m => { if (m.mode === '절개' || m.mode === '관통') bleed += (m.I || 0) * (m.depth || 0.3) * 0.6; });
    const BV = b.P + b.R; if (bleed > 0 && BV > 0.2) { const out = Math.min(BV - 0.2, bleed * dt); b.M.b = Math.max(0, b.M.b - out / BV * b.M.b); b.P -= out * b.P / BV; b.R -= out * b.R / BV; }
    const Pt = b.P0 * clamp(1 - 4.5 * d2, 0.2, 1); b.P += (Pt - b.P) * clamp(dt / 36, 0, 1);
    if (b.R < b.R0) b.R = Math.min(b.R0, b.R + b.R0 * 0.007 * bmF * nutr * (1 + 3 * (1 - b.R / b.R0)) * dd);
    const bv = (b.P + b.R) / (b.P0 + b.R0), loss = 1 - bv;
    const rl = 1 - b.R / b.R0;                                                  /* 失血は赤血球で見る（血漿の減りは脱水）*/
    if (rl >= 0.3) ev(b, 'bl3', '쇼크', '피를 30% 넘게 잃었다'); else if (rl >= 0.15) ev(b, 'bl2', '실혈', '피를 15% 넘게 잃었다'); else { un(b, 'bl2'); un(b, 'bl3'); }
    const perf = (bv >= 0.85 ? 1 : bv >= 0.7 ? lerp(bv, 0.7, 0.85, 0.85, 1) : bv >= 0.6 ? lerp(bv, 0.6, 0.7, 0.6, 0.85) : lerp(bv, 0.45, 0.6, 0, 0.6)) * (1 - 0.7 * b.sys);

    /* ── 物理の刺激 → 組織、痛み ── */
    let pain = 0, ache = 0, occl = 0, choke = 0; const local = {};
    mech.forEach(m => {
      const I = m.I || 0, depth = m.depth == null ? 0.2 : m.depth, duty = m.duty == null ? 1 : m.duty, layers = SITE[m.site] || SITE.whole;
      if (m.mode === '교살') { occl = Math.max(occl, I); choke = Math.max(choke, I * 0.8); }
      const kM = MODE[m.mode] == null ? 0.02 : MODE[m.mode], tol = (m.mode === '절개' || m.mode === '관통') ? 0 : 0.15;
      layers.forEach(([k, at]) => { if (depth < at || I <= tol) return; hurt(b, k, (I - tol) * kM * duty * dt * wide(k, m.site), m.src || m.mode, (I - tol) * kM * duty * dt); if (tol === 0) O[k].w = clamp((O[k].w || 0) + I * dt, 0, 1); if (m.mode === '확장' && I > 0.7 && k !== 'skn') { O[k].w = clamp((O[k].w || 0) + (I - 0.7) * 3 * duty * dt, 0, 1); b.wnd = (b.wnd || 0) + (I - 0.7) * 0.8 * duty * dt; b.wndHalf = Math.max(b.wndHalf || 0.25, 0.5); ev(b, 'tear', '찢어짐', '버틸 수 있는 것보다 크게 벌어졌다'); }   /* 拡張：限度を越えると裂けて血が出る・菌の入口になる */ if (m.mode === '압박') local[k] = Math.max(local[k] || 0, I); });
      pain += I * (PAIN[m.mode] || 0.5) * duty;
    });
    /* 熱：皮の温度が 44℃ を越えると焼ける（1.5℃ごとに倍の速さ）。乾いた空気は伝わりにくい。焼けた面から水が漏れる */
    (st.heat || []).forEach(x => { const m = HEATM[x.medium] || HEATM.건, Te = 37 + (x.temp - 37) * m[0], site = x.site || 'whole', A = AREA[site] || 1, duty = x.duty == null ? 1 : x.duty;
      if (Te > 44) { const r = Math.pow(2, (Te - 44) / 1.5) / 6 * duty * dt, d = Math.min(1, r), src = x.src || '화상'; hurt(b, 'skn', d * A, src, d); b.burn = clamp((b.burn || 0) + d * A, 0, 1); b.burnNew = clamp((b.burnNew || 0) + d * A, 0, 1); if (r > 1.5) hurt(b, 'mus', Math.min(1, (r - 1.5) / 20) * A, src); pain += Math.min(1.5, 1 + A * 3) * duty;
        if (site === 'whole' || site === 'chest' || site === 'head') hurt(b, 'lng', Math.min(r, 1.5 * dt) * (site === 'whole' ? 1 : 0.3), src); }   /* 熱い空気を吸う：肺は 40 分ほどで駄目になる */
      b.Tc = (b.Tc || 37) + m[1] * (x.temp - (b.Tc || 37)) / 50 * A * duty * dt; });
    if (b.Tc) { if ((b.Tc || 37) < 35) { ev(b, 'hypo', '저체온', '몸이 만드는 열보다 빼앗기는 열이 많다'); if (b.Tc < 28) hurt(b, 'hrt', (28 - b.Tc) * 1.5 * dt, '저체온'); } else un(b, 'hypo'); if (!(st.heat || []).length && !coldOn) b.Tc += (37 - b.Tc) * clamp(dt / 0.5, 0, 1); if (b.Tc > 41.5) { ev(b, 'hyper', '열사병', '몸속 온도가 올랐다'); hurt(b, 'brn', (b.Tc - 41.5) * 0.4 * dt, '열'); hurt(b, 'hrt', (b.Tc - 41.5) * 0.2 * dt, '열'); } else un(b, 'hyper'); }
    if (b.burnNew > 0.01) { if (b.burnNew > 0.15) ev(b, 'burn', '큰 화상', '덴 곳에서 물이 샌다'); b.burnNew *= Math.pow(0.5, dd / 1.5); }
    if (move < 0.15) { hurt(b, 'skn', 0.0006 * dt, '눌림'); if ((O.skn.by || {})['눌림'] > 0.1) ev(b, 'sore', '욕창', '같은 자세로 눌려 살이 상했다'); }
    for (const k in O) ache += O[k].f * 0.25;
    const pk = b.inn.pain * (b.drug.sedate ? 0.4 : 1); pain *= pk; ache *= pk;

    /* ── 酸素（生死はここだけで決まる）── */
    let respCut = 0; for (const id in b.drug) { const Dg = DRUG[id]; if (Dg && Dg.resp) respCut += Dg.resp * b.drug[id]; }
    const sub = st.sub ? (st.sub.duty == null ? 1 : st.sub.duty) : 0; if (sub > 0) { hurt(b, 'lng', 0.15 * sub * dt, '물'); O.lng.w = clamp((O.lng.w || 0) + (st.sub.dirty ? 3 : 1) * sub * dt, 0, 1); }
    const o2in = clamp(air * (1 - sub) * (1 - clamp(respCut, 0, 1)) * (1 - choke) * lngF / 0.6, 0, 1) * clamp((b.R / b.R0) / 0.55, 0, 1);
    b.o2s = o2in >= 0.9 ? 1 : clamp((b.o2s == null ? 1 : b.o2s) - dt * 60 / 1.5 * (1 - o2in), 0, 1);                     /* 体に残った酸素：切れても 1 分半はもつ */
    const o2 = Math.max(o2in, b.o2s), coldOut = (b.Tc || 37) < 31;
    const flowB = perf * hrtF * (1 - occl), neuro = lerp(d2, 0.09, 0.17, 1, 0);
    const DO2 = flowB * o2 * neuro, dtMin = dt * 60;
    const defi = DO2 < 0.5 ? (0.5 - DO2) / 0.5 : 0, t0 = b.isch || 0; b.isch = defi > 0 ? t0 + dtMin * Math.sqrt(defi) * (coldOut ? 0.3 : 1) : t0 * Math.pow(0.5, dtMin);   /* 酸素が切れていた長さ（分）。冷えた脳は長くもつ */
    if (DO2 < 0.5) { if (b.conscious) { b.conscious = false; b.t += dt; ev(b, 'out', '의식을 잃었다', '뇌로 가는 산소가 끊겼다'); b.t -= dt; } const t1 = b.isch, d = Math.min(O.brn.s, 0.6 * (t1 * t1 * t1 - t0 * t0 * t0) / 75); O.brn.s -= d; O.brn.c = clamp(O.brn.c + 0.7 * d, 0, 0.95); O.brn.by = O.brn.by || {}; const w = sub > 0 ? '물' : occl > 0.3 || choke > 0.3 ? '목 조르기' : respCut > 0.3 ? '독' : '산소 부족'; O.brn.by[w] = (O.brn.by[w] || 0) + d; }   /* 脳：初めの 1〜2 分は傷まず、5 分で全部（時間の 3 乗）。失った 7 割は残る */
    else if (!b.conscious && O.brn.s > 0.5 && !coldOut) { b.conscious = true; un(b, 'out'); }
    if (coldOut && b.conscious) { b.conscious = false; ev(b, 'out', '의식을 잃었다', '몸이 너무 식었다'); }
    const sup = perf * hrtF * o2;
    for (const k in O) { if (k === 'brn') continue; const q = sup * (1 - (local[k] || 0)); if (q < 0.4) { const d = Math.min(O[k].s, (0.4 - q) / 0.4 * dtMin / ORG[k][2] * 0.5); O[k].s -= d; if (d > 0) { O[k].by = O[k].by || {}; O[k].by['피가 안 돎'] = (O[k].by['피가 안 돎'] || 0) + d; } } }
    if (O.brn.s < 0.2) {
      const why = [[occl > 0.5 || choke > 0.5, '교살'], [air < 0.5, '질식'], [loss >= 0.35, '실혈'], [d2 >= 0.12, '탈수'], [(b.Tc || 37) < 30, '저체온'], [sub > 0.5, '익사'], [respCut > 0.5, '중독'], [(b.Tc || 37) > 42, '열사병'], [(b.burnNew || 0) > 0.3, '화상'], [b.sys >= 0.5, '패혈증'], [!!b.flags.mfever, '마력열'], [kidF < 0.25, '신부전'], [livF < 0.25, '간부전'], [cardiac < 0.6, '굶주림'], [fn(b, 'hrt') < 0.4, '심부전'], [lngF < 0.35, '호흡 부전']].find(x => x[0]);
      b.alive = false; b.cause = why ? why[1] : '쇠약'; b.atDeath = { mus: b.org.mus.s, X: b.X, AL: b.AL, bled: 1 - b.R / b.R0, sys: b.sys }; b.conscious = false; b.diedAt = b.t; b.ev.push({ t: Math.round(b.t * 1000) / 1000, k: 'dead', nm: '폐사 — ' + b.cause, why: b.cause }); b.t += dt; return b;
    }

    /* ── 治り・炎症・残る傷 ── */
    const h = clamp(nutr * sleepF * (1 - 0.4 * b.AL) * perf * manaF * b.inn.heal, 0, 1.5);
    for (const k in O) { const o = O[k]; o.s += (1 - o.c - o.s) * clamp(h * ORG[k][3] * dd / K.healDays, 0, 1) * (o.p > 0.3 ? 0.2 : 1); if (o.f > 0.3) o.c = clamp(o.c + 0.0004 * o.f * dt, 0, 0.9); o.f *= Math.pow(0.5, dd / K.inflamDays); o.s = clamp(o.s, 0, 1 - o.c); }

    /* ── 感染（部位ごと。入口＝傷んだ皮・乳頭・自然の入口）── */
    const imm = clamp(b.inn.imm * bmF * nutr * sleepF * (1 - 0.5 * b.AL) * manaF * lerp(d2, 0.03, 0.1, 1, 0.6), 0.05, 1.3);
    const ports = [['skn', (1 - O.skn.s) * 2], ['brs', L.on ? (1 - O.brs.s) * 2 + (L.stasis > 12 ? 0.3 : 0) + (st.milk ? 0.15 : 0) : 0], ['int', st.food && st.food.germ ? st.food.germ : 0], ['lng', bio.damp || 0], ['ute', bio.ute || 0]];
    for (const k in O) { const w = O[k].w; if (!w) continue; const leak = (k === 'int' || k === 'col' || k === 'stm') ? 0.6 : 0; ports.push([k, w * 2, leak * w]); if (leak) { b.sys = clamp(b.sys + leak * w * 0.05 * dt, 0, 1); ev(b, 'perit', '복막염', '터진 장에서 균이 배 안으로 샌다'); } O[k].w = w * Math.pow(0.5, dd / (5 / Math.max(0.3, h))); if (O[k].w < 0.0005) O[k].w = 0; }   /* 開いた傷：治るまで菌の入口。腸が破れると中から漏れる */
    ports.forEach(([k, open, self]) => { const o = O[k], e = (bio.dirt || 0) * open + (self || 0) + ((k === 'int' || k === 'lng') && self == null ? open : 0); if (o.p < 0.02 && e > 0 && rnd(b) < 1 - Math.exp(-0.02 * e * dt / imm)) o.p = 0.05; if (o.p > 0 && e > 0.2) o.p = clamp(o.p + 0.008 * e * dt, 0, 1); });   /* 入口が開いている間は入り続ける */
    /* 寄生：腸の虫（餌を横取り・血を吸う）と 마소충（마력を食う・마력が濃いほど増える＝創作）*/
    { const Pr = b.par = b.par || { worm: 0, mworm: 0 }, wIn = (st.food && st.food.worm || 0) + (bio.worm || 0), mIn = bio.mworm || 0, prs = b.M.b / (b.M.core * (b.P0 + b.R0));
      if (Pr.worm < 0.02 && wIn > 0 && rnd(b) < 1 - Math.exp(-wIn * dt)) Pr.worm = 0.02; if (Pr.mworm < 0.02 && mIn > 0 && rnd(b) < 1 - Math.exp(-mIn * dt)) Pr.mworm = 0.02;
      if (Pr.worm > 0) { Pr.worm = clamp(Pr.worm + (0.006 * Pr.worm * (1 - Pr.worm) - 0.002 * imm * Pr.worm) * dt, 0, 1); if (Pr.worm > 0.3) ev(b, 'worm', '기생충', '장 속 벌레가 먹은 것을 가로챈다'); else if (Pr.worm < 0.01) { Pr.worm = 0; un(b, 'worm'); } }
      if (Pr.mworm > 0) { Pr.mworm = clamp(Pr.mworm + (0.004 * clamp(prs * b.M.core, 0.15, 4) * Pr.mworm * (1 - Pr.mworm) - 0.003 * imm * Pr.mworm) * dt, 0, 1); b.M.b = Math.max(0, b.M.b - Pr.mworm * 2 * b.M.core * (b.P0 + b.R0) * dd); if (Pr.mworm > 0.6) hurt(b, 'hrt', (Pr.mworm - 0.6) * 0.002 * dt, '마소충'); if (Pr.mworm > 0.3) ev(b, 'mworm', '마소충', '마핵 둘레에 벌레가 붙어 마력을 먹는다'); else if (Pr.mworm < 0.01) { Pr.mworm = 0; un(b, 'mworm'); } } }
    let sysIn = 0;
    for (const k in O) { const o = O[k]; if (o.p <= 0) { if (o.ab) o.ab = Math.max(0, o.ab - dt / (60 * 24)); continue; } o.ab = Math.min(2, (o.ab || 0) + 0.004 * dt * imm); o.p = clamp(o.p + (0.06 * o.p * (1 - o.p) - 0.09 * imm * (1 + o.ab) * o.p) * dt, 0, 1); if (o.p < 0.01) { o.p = 0; un(b, 'inf_' + k); continue; } hurt(b, k, o.p * 0.003 * dt, '감염'); if (o.p > 0.3) ev(b, 'inf_' + k, ORG[k][0] + ' 감염', k === 'brs' ? '유선에 균이 들어갔다' : '상한 곳으로 균이 들어갔다'); if (o.p > 0.6) sysIn += o.p - 0.6; }
    b.sys = clamp(b.sys + (sysIn * 0.02 + 0.015 * b.sys - 0.03 * imm * (1 - b.sys) * b.sys) * dt, 0, 1);   /* 血の中でも増える。広がるほど免疫が追いつかない＝一線（約 0.4）を越えると止まらない */
    if (b.sys > 0.3) { ev(b, 'sepsis', '패혈증', '균이 온몸으로 퍼졌다'); for (const k of ['kid', 'liv', 'lng', 'hrt']) hurt(b, k, b.sys * 0.002 * dt, '패혈증'); } else un(b, 'sepsis');

    /* ── 薬（肝・腎で抜ける）── */
    (st.drug || []).forEach(x => { b.drug[x.id] = (b.drug[x.id] || 0) + x.mg * dd; });
    for (const id in b.drug) { const Dg = DRUG[id] || DRUG.milk, lv = b.drug[id]; b.drug[id] *= Math.pow(0.5, dt / ((Dg.half || 12) / Math.max(0.2, livF * 0.6 + kidF * 0.4)));
      if (lv > 0.2 && (Dg.liv || Dg.kid)) { hurt(b, 'liv', (Dg.liv || 0) * lv * dt, '약'); hurt(b, 'kid', (Dg.kid || 0) * lv * dt, '약'); ev(b, 'tox', '약에 간 · 신장이 상한다', '약을 걸러 내느라 간과 신장이 닳는다'); }
      if (id === 'sedate' && lv > 1) hurt(b, 'brn', 0.00005 * (lv - 1) * dt, '약'); if (Dg.resp && lv > 0.2) ev(b, 'pois', '중독 — 숨이 얕아진다', '독이 숨 쉬는 힘을 끊는다'); if (Dg.para && lv > 0.3) ev(b, 'para', '마비', '독으로 몸이 움직이지 않는다');
      if (Dg.worm && lv > 0.2 && b.par) { b.par.worm *= Math.pow(0.5, dt / 12); b.par.mworm *= Math.pow(0.5, dt / 48); }
      if (b.drug[id] < 0.01) { delete b.drug[id]; if (Dg.resp) un(b, 'pois'); if (Dg.para) un(b, 'para'); } }

    /* ── 腎・肝が止まると毒が回る ── */
    if (kidF < 0.25) { ev(b, 'renal', '신부전', '신장이 걸러 내지 못한다'); hurt(b, 'hrt', (0.25 - kidF) * 0.02 * dt, '신부전'); hurt(b, 'brn', (0.25 - kidF) * 0.01 * dt, '신부전'); }
    if (livF < 0.25) { ev(b, 'hepat', '간부전', '간이 독을 풀지 못한다'); hurt(b, 'brn', (0.25 - livF) * 0.02 * dt, '간부전'); }
    /* ── 眠り（二過程）── */
    const sl = asleep * clamp(1 - 0.5 * b.X - 0.3 * (pain + ache), 0.2, 1);
    b.S += (sl * (-b.S / K.tauS) + (1 - sl) * ((1 - b.S) / K.tauW)) * dt;
    b.debt = clamp(b.debt + ((hod >= 22 || hod < 6) ? (1 - sl) * dt : 0) - b.debt * dt / (14 * 24) - (sl > 0.95 ? 0.15 * dt : 0), 0, 80);   /* 足りない分が積もり、2 週の時定数で抜ける */

    /* ── 心 ── */
    let soothe = 0; let drive = (pain + ache) * 0.8 + 0.2 * (b.dread || 0) + (b.coldX || 0) + (sub > 0 ? 0.8 : 0) + lerp(d2, 0.02, 0.1, 0, 0.5) + (EI < EE * 0.5 ? 0.15 : 0) + (1 - social) * 0.15 + (1 - sleepF) * 0.3 + (press > 1.5 ? 0.3 : 0), avers = 0, ctrlGood = 0;
    psych.forEach(q => { const I = (q.I || 0) * (q.k === '공포' ? b.inn.fear : q.k === '수치' ? b.inn.shame : 1), good = q.k === '안심' || q.k === '쾌' || q.k === '유대'; if (good) { drive -= I * 0.5; soothe += I; return; } drive += I; const c = q.ctrl == null ? 0 : q.ctrl; avers += I * (1 - c); ctrlGood += I * c; });
    avers += 0.25 * (b.dread || 0) + pain * (st.ctrl == null ? 1 : 1 - st.ctrl) + ache * 0.3 + (move < 0.2 ? 0.2 : 0);
    drive = clamp(drive / b.inn.resil, 0, 1.5) * (1 - 0.6 * clamp((b.H - 0.75) / 0.25, 0, 1));   /* 解離すると感じなくなる */
    b.X += (drive - b.X) * clamp(dt / (drive > b.X ? 0.05 : 3), 0, 1);
    b.dread = clamp((b.dread || 0) + (0.15 * Math.max(0, b.X - 0.8) * (1 - (b.dread || 0)) - (b.dread || 0) / (30 * 24)) * dt, 0, 1);   /* 刻まれた怯え：極限の恐怖は短くても残り、ひと月かけて薄れる */
    b.AL = clamp(b.AL + (0.0012 * Math.max(0, b.X - 0.3) - b.AL / (60 * 24)) * dt, 0, 1);
    const hCap = b.inn.grit >= 1 ? 0.45 : 1;                                                    /* 無力にならない子がいる */
    b.H = clamp(b.H + (0.005 * avers / b.inn.resil - 0.01 * ctrlGood - 0.03 * soothe * b.H - b.H / (20 * 24)) * dt, 0, hCap);   /* 달래면 풀린다（社会的緩衝）*/
    avers += 0.5 * (b.drug.마비독 || 0 > 0.3 ? 1 : 0) * 0; if (soothe > 0 && b.dread) b.dread = Math.max(0, b.dread - 0.3 * soothe * b.dread * dt); if (soothe > 0) b.bond = clamp((b.bond || 0) + 0.06 * soothe * (1 + b.H + b.X) * (1 - (b.bond || 0)) * dt, 0, 1);                       /* 무너진 아이일수록 달래 주는 손에 매달린다 */
    else if (b.bond) b.bond = Math.max(0, b.bond - b.bond * dt / (60 * 24));
    (st.cond || []).forEach(c => { const v = b.V[c.cue] || 0; b.V[c.cue] = v + (c.rate || 0.1) * ((c.lam == null ? 1 : c.lam) - v) * dt; });
    b.numb = clamp((b.numb || 0) + (b.H >= 0.9 ? dd : -2 * dd), 0, 60);                                                  /* 無力が固まった日数 */
    const ph = (b.AL >= 0.9 || (b.H >= 0.9 && b.AL >= 0.6)) ? '붕괴' : (b.H >= 0.75 && b.AL >= 0.4) ? '해리' : b.H >= 0.5 ? '무력' : b.AL >= 0.35 ? '지침' : b.X >= 0.25 ? '저항' : '평온';
    if (ph !== b.phase) { const calm = x => x === '평온' || x === '저항'; if (!(calm(ph) && calm(b.phase))) b.ev.push({ t: Math.round(b.t * 1000) / 1000, k: 'phase', nm: ph, why: ph === '무력' ? '무엇을 해도 달라지지 않는다는 걸 배웠다' : ph === '지침' ? '오래 버티느라 닳았다' : '' }); b.phase = ph; }

    /* ── 마력（創作：作る → 巡る → 染みる／漏れる）── */
    const amb = st.mana ? (st.mana.amb == null ? 1 : st.mana.amb) : 1, seal = st.mana && st.mana.seal, cap = b.M.core * (b.P0 + b.R0);
    const prMax = 1.2 + 0.45 * Math.log2(1 + b.M.core), pr0 = b.M.b / cap;
    b.M.b += amb * lngF * bmF * nutr * sleepF * cap * 0.04 * dt * (ph === '붕괴' ? 0.4 : 1) * (1 - Math.pow(clamp(pr0 / prMax, 0, 1), 2));
    if (!seal && b.M.b > cap) b.M.b -= (b.M.b - cap) * clamp(0.2 * dt, 0, 1);
    if (st.mana && st.mana.inject) { const cp = st.mana.compat == null ? 0.5 : st.mana.compat; b.M.b += st.mana.inject * cap * dd; if (cp < 0.9) { hurt(b, 'hrt', (1 - cp) * st.mana.inject * 0.0006 * dt, '남의 마력'); hurt(b, 'liv', (1 - cp) * st.mana.inject * 0.0006 * dt, '남의 마력'); } }   /* 注ぐ：合わない마력は体が拒む */
    if (b.M.b / cap > 1.2) { const gr = 0.003 * Math.min(1, (b.M.b / cap - 1.2) / 0.4) * dd; b.M.core *= 1 + gr; b.M.c = b.M.core; if (b.M.core / (b.core0 || (b.core0 = b.M.core / (1 + gr))) > 1.1) ev(b, 'coreup', '마핵이 자랐다', '넘치는 마력을 담으려고 마핵이 커졌다'); }   /* 満ちたままだと마핵が育つ（1 日 0.3% まで）*/
    if (st.mana && st.mana.drain) b.M.b = Math.max(0, b.M.b - st.mana.drain * cap * dd);
    const pr = b.M.b / cap; b.M.t += (clamp(pr, 0, 2.5) - b.M.t) * clamp(dd / 14, 0, 1);
    if (pr > 1.6) { ev(b, 'mfever', '마력열', '만든 마력을 내보내지 못해 몸에 찼다'); for (const k of ['hrt', 'liv', 'brn']) hurt(b, k, (pr - 1.6) * 0.0008 * dt, '마력열'); if (b.M.b > cap * 2.5) b.M.b = cap * 2.5; } else un(b, 'mfever');
    if (pr < 0.3) ev(b, 'mlow', '저마증', '마력이 빠져나가는 만큼 만들지 못한다'); else un(b, 'mlow');

    b.t += dt; return b;
  }

  /* 死後：冷える・臓器が使えなくなる・마력が散る（流れ 3 時間、染み 2 日、結晶は残る）*/
  function dead(b, st, dt) {
    const cold = st && st.cold ? 6 : 1;
    for (const k in b.org) b.org[k].s = clamp(b.org[k].s - dt * 60 / (ORG[k][2] * 12 * cold), 0, 1);
    b.rot = (b.rot || 0) + dt / (st && st.cold ? 8 : 1); b.M.b *= Math.pow(0.5, dt / 3); b.M.t *= Math.pow(0.5, dt / (48 * cold)); b.t += dt; return b;
  }

  /* 一撃（切る・刺す・打つ）：その場で組織を壊し、傷口から血が出る。x＝{site,mode,I,depth} */
  function strike(b, x) {
    const layers = SITE[x.site] || SITE.whole, depth = x.depth == null ? 0.3 : x.depth, I = x.I || 0, cut = x.mode === '절개' || x.mode === '관통';
    layers.forEach(([k, at]) => { if (depth >= at) { hurt(b, k, I * (cut ? 0.5 : 0.25) * wide(k, x.site), x.nm || x.mode, I); if (cut) b.org[k].w = clamp((b.org[k].w || 0) + I, 0, 1); } });
    if (cut) { b.wnd = (b.wnd || 0) + I * depth * 4; b.wndHalf = Math.max(b.wndHalf || 0, 0.25 * (1 + 6 * I * depth)); }
    else layers.forEach(([k, at]) => { if (depth >= at && (k === 'spl' || k === 'liv' || k === 'kid' || k === 'lng') && I > 0.6) { b.wnd = (b.wnd || 0) + (I - 0.6) * 0.8; b.wndHalf = Math.max(b.wndHalf || 0, 1); ev(b, 'inbleed', '내출혈', '맞아서 속이 터졌다'); } });   /* 殴って 脾・肝・腎・肺 が破れると中で血が出る（止まりにくい）*/
    b.X = clamp(b.X + I * (PAIN[x.mode] || 0.5) * b.inn.pain, 0, 1.5); b.ev.push({ t: Math.round(b.t * 1000) / 1000, k: 'strike', nm: (x.nm || x.mode), why: x.site }); return b;
  }
  /* 一度に入れる：薬・毒（濃さ 1＝効く量）／虫をうつす */
  function dose(b, id, amt) { b.drug[id] = (b.drug[id] || 0) + (amt || 1); b.ev.push({ t: Math.round(b.t * 1000) / 1000, k: 'dose', nm: id, why: '' }); return b; }
  function infest(b, kind, amt) { b.par = b.par || { worm: 0, mworm: 0 }; b.par[kind] = clamp((b.par[kind] || 0) + (amt || 0.05), 0, 1); return b; }
  /* 孕ませる：x＝{days 満ちるまでの日, kg 産む重さ, mana 마력をどれだけ取るか(0〜1), kind} */
  function conceive(b, x) { if (b.preg || !b.alive || fn(b, 'ute') < 0.3) return false; b.preg = { day: 0, days: x.days || 280, kg: x.kg || 3.3, mana: x.mana || 0, kind: x.kind || '', kgNow: 0 }; return true; }
  const weight = b => (b.preg ? b.preg.kgNow : 0) + b.F + b.Mu + b.Fix + (b.W - b.W0) + ((b.P + b.R) - (b.P0 + b.R0));

  /* 心の形：同じ「壊れた」でも中身が違う。
     천치＝頭が戻らない（脳の傷・長い負担）が、感情は生きている／텅 빔＝解離して反応が無い／의존＝無力＋絆／무력／멀쩡 */
  function mind(b) {
    const brn = fn(b, 'brn'), cogP = brn * (1 - 0.6 * b.AL) * b.inn.cog, sed = Math.min(1, (b.drug.sedate || 0)), cogNow = cogP * clamp(1 - b.debt / 100, 0.4, 1) * (1 - 0.5 * sed);
    const empty = (b.H >= 0.75 && b.AL >= 0.4) || (b.numb || 0) >= 30, bond = b.bond || 0, perm = clamp(b.org.brn.c / 0.3 + (1 - b.org.brn.s - b.org.brn.c) * 0.5, 0, 1);
    const ceil = (1 - b.org.brn.c) * b.inn.cog; const type = !b.alive ? '죽음' : empty ? '텅 빔' : (cogP < 0.45 || ceil < 0.6) ? (bond >= 0.4 ? '천치 · 따름' : b.X >= 0.3 ? '천치 · 겁쟁이' : '천치 · 멍함') : cogNow < 0.45 ? '멍함(일시)' : (b.H >= 0.5 && bond >= 0.5) ? '의존' : b.H >= 0.5 ? '무력' : bond >= 0.5 ? '따름' : b.X >= 0.25 ? '저항' : '멀쩡';
    return { type, cog: Math.round(cogNow * 100), cogBase: Math.round(cogP * 100), brain: Math.round(brn * 100), scar: Math.round(b.org.brn.c * 100), back: perm < 0.2 ? '돌아옴' : perm < 0.6 ? '일부만' : '안 돌아옴', bond: Math.round(bond * 100), helpless: Math.round(b.H * 100), load: Math.round(b.AL * 100) };
  }
  /* 体を読む：表示・値段・戦力はここから */
  function read(b) {
    const O = b.org, kg = weight(b), dehyd = clamp((b.W0 - b.W) / b.kg0, 0, 1), loss = 1 - (b.P + b.R) / (b.P0 + b.R0), cap = b.M.core * (b.P0 + b.R0);
    const vit = ['hrt', 'lng', 'liv', 'kid'].map(k => fn(b, k)).concat(lerp(fn(b, 'brn'), 0.2, 0.4, 0, 1)), musR = b.Mu / b.Mu0;
    const dep = DEP[b.tier] || 0.3, reserve = Math.min(...vit, 1 - dep * clamp((0.6 - b.M.b / cap) / 0.6, 0, 1), 1 - dehyd / 0.15, 1 - loss / 0.4, lerp(musR, 0.45, 1, 0, 1), 1 - b.sys);
    const worst = Object.keys(O).map(k => [k, fn(b, k)]).sort((a, b) => a[1] - b[1])[0];
    return {
      alive: b.alive, cause: b.cause, day: Math.round(b.t / 24 * 10) / 10, kg: Math.round(kg * 10) / 10, kgPct: Math.round((kg / b.kg0 - 1) * 100),
      fat: Math.round(b.F * 10) / 10, muscle: Math.round(b.Mu * 10) / 10, fatPct: Math.round(b.F / kg * 100),
      health: Math.round(clamp(reserve, 0, 1) * 100), dehyd: Math.round(dehyd * 1000) / 10, bloodLoss: Math.round(loss * 100),
      worst: ORG[worst[0]][0], worstF: Math.round(worst[1] * 100), sepsis: Math.round(b.sys * 100),
      bond: Math.round((b.bond || 0) * 100), dread: Math.round((b.dread || 0) * 100), temp: Math.round((b.Tc || 37) * 10) / 10, worm: Math.round((b.par ? b.par.worm : 0) * 100), mworm: Math.round((b.par ? b.par.mworm : 0) * 100), core: Math.round(b.M.core * 100) / 100, stress: Math.round(b.X * 100), load: Math.round(b.AL * 100), helpless: Math.round(b.H * 100), phase: b.phase, conscious: b.conscious,
      cog: Math.round(fn(b, 'brn') * clamp(1 - b.debt / 100, 0.4, 1) * (1 - 0.6 * b.AL) * b.inn.cog * 100),
      sleepDebt: Math.round(b.debt), milk: Math.round(b.lac.out * 100) / 100, lacOn: b.lac.on, juice: Math.round((b.sec ? b.sec.out : 0) * 1000),
      mana: Math.round(b.M.b / cap * 100), steep: Math.round(b.M.t * 100), organs: Object.fromEntries(Object.keys(O).map(k => [k, Math.round(fn(b, k) * 100)])),
      scars: Object.fromEntries(Object.keys(O).filter(k => O[k].c > 0.02).map(k => [k, Math.round(O[k].c * 100)])),
    };
  }

  /* 層を重ねる：量は足す／自由度・睡眠・人は一番きつい方／圧や心理は並べる */
  function compose(layers) {
    const s = { water: 0, mech: [], psych: [], drug: [], cond: [], heat: [], bio: { dirt: 0, damp: 0 } };
    layers.filter(Boolean).forEach(l => {
      if (l.water != null) s.water += l.water; if (l.food) s.food = { ...l.food }; if (l.crowd) s.crowd = Math.max(s.crowd || 0, l.crowd); if (l.work) s.work = (s.work || 0) + l.work; if (l.bleed) s.bleed = (s.bleed || 0) + l.bleed;
      ['move', 'sleep', 'social', 'air', 'ctrl'].forEach(k => { if (l[k] != null) s[k] = s[k] == null ? l[k] : Math.min(s[k], l[k]); });
      ['mech', 'psych', 'drug', 'cond', 'heat'].forEach(k => { if (l[k]) s[k].push(...l[k]); });
      if (l.bio) { s.bio.dirt = Math.max(s.bio.dirt, l.bio.dirt || 0); s.bio.damp = Math.max(s.bio.damp, l.bio.damp || 0); if (l.bio.ute) s.bio.ute = l.bio.ute; }
      ['cold', 'sub'].forEach(k => { if (l[k]) s[k] = l[k]; }); if (l.milk) s.milk = l.milk; if (l.juice) s.juice = l.juice; if (l.mana) s.mana = { ...(s.mana || {}), ...l.mana };
    });
    return s;
  }
  /* 区間を渡る：hours 時間ぶん、stepH 刻みで */
  function run(b, layers, hours, stepH) { const st = Array.isArray(layers) ? compose(layers) : layers; stepH = stepH || 1; for (let i = 0, n = Math.round(hours / stepH); i < n; i++) step(b, st, stepH); return b; }

  const API = { dose, infest, DRUG, conceive, mind, make, step, run, read, compose, lactate, strike, weight, ORG, SITE, K, CORE, DEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BODY = API;
})(typeof window !== 'undefined' ? window : this);
