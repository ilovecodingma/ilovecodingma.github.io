/* 외출 엔진：貸し出し・宴・接待・指名＝「客」が「行為」を「日程」どおりに掛ける。体は同じエンジンで進む。
   死に方は決め打ちしない。客の好み・手加減・衛生・食わせ方から、体が どこで・何で 止まるかが出る。
   CLIENT＝客の型（好みの行為・強さ・長さ・1 日の回数・手加減 care・場所の扱い）／DEST＝行き先（どの客が来るか・日数）。 */
(function (root) {
  const R = typeof require !== 'undefined', B = R ? require('./engine.js') : root.BODY, D = R ? require('./data.js') : root.BODYDATA, T = R ? require('./timeline.js') : root.BODYTL;
  /* 客がする事（1 回ぶんの刺激）。k＝強さ 0〜1 */
  const DO = {
    품기: k => ({ mech: [{ site: 'genital', mode: '확장', I: 0.3 + 0.3 * k, depth: 0.4, duty: 0.6 }], psych: [{ k: '수치', I: 0.4, ctrl: 0 }] }),
    큰것: k => ({ mech: [{ site: 'genital', mode: '확장', I: 0.6 + 0.4 * k, depth: 0.5, duty: 0.7 }], psych: [{ k: '공포', I: 0.6, ctrl: 0 }] }),
    구타: k => ({ psych: [{ k: '공포', I: 0.7, ctrl: 0 }] }),
    채찍: k => ({ mech: [{ site: 'back', mode: '타격', I: 0.3 + 0.7 * k, depth: 0.1 + 0.2 * k, duty: 1 }], psych: [{ k: '공포', I: 0.5, ctrl: 0 }] }),
    조르기: k => ({ mech: [{ site: 'neck', mode: '교살', I: 0.55 + 0.45 * k }], psych: [{ k: '공포', I: 1, ctrl: 0 }] }),
    물: k => ({ sub: { duty: 0.5 + 0.5 * k }, psych: [{ k: '공포', I: 1, ctrl: 0 }] }),
    지지기: k => ({ heat: [{ site: k > 0.6 ? 'breast' : 'nipple', temp: 300, medium: '쇠', duty: 0.05 }], psych: [{ k: '공포', I: 1, ctrl: 0 }] }),
    베기: k => ({ psych: [{ k: '공포', I: 0.8, ctrl: 0 }] }),
    마력빨기: k => ({ mana: { drain: 6 + 18 * k }, psych: [{ k: '공포', I: 0.4, ctrl: 0 }] }),
    구경거리: k => ({ psych: [{ k: '수치', I: 0.5 + 0.4 * k, ctrl: 0 }] }),
    검사: k => ({ mech: [{ site: 'pelvis', mode: '확장', I: 0.3, depth: 0.5, duty: 0.3 }], psych: [{ k: '수치', I: 0.6, ctrl: 0 }] }),
    달래기: k => ({ psych: [{ k: '안심', I: 0.6 }, { k: '유대', I: 0.3 }], ctrl: 1 }),
  };
  /* 客の型。do＝[行為, 重み, 強さの幅[lo,hi], 1 回の分]。n＝1 日の回数。care＝気を失ったら止める(1)／止めない(0)。heal＝終わったら手当てをする度合い。keep＝預かる間の 場所・餌 */
  const CLIENT = {
    농장일꾼: { nm: '농장 일꾼(오크 · 고블린)', do: [['큰것', 5, [0.3, 0.9], 25], ['품기', 3, [0.5, 1], 20], ['구타', 2, [0.2, 0.6], 5]], n: [6, 12], care: 0.3, heal: 0, dirty: 0.9, keep: ['우리', '급식_적게'], sleep: 0.4 },
    /* 12/22 直し：교육원＝VVIP 자제 の性教育の授業（教官が指して見せ、자제 が順に実習する）。解剖・採血ではない（ユーザー「그 VVIP 아들성교육 수업일건데?」）＝베기・채혈 を外し 품기 を入れた */
    교육원: { nm: '협회 교육원 (VVIP 자제 수업)', do: [['검사', 3, [0.3, 0.6], 30], ['품기', 5, [0.3, 0.7], 20], ['구경거리', 4, [0.5, 1], 60]], n: [4, 8], care: 1, heal: 0.9, keep: ['감옥', '급식_보통'], sleep: 0.8 },
    연회손님: { nm: '마족 연회 손님', do: [['품기', 4, [0.3, 0.8], 20], ['구경거리', 3, [0.5, 1], 60], ['마력빨기', 2, [0.2, 0.7], 10], ['조르기', 1, [0.2, 0.8], 2], ['채찍', 1, [0.3, 0.7], 10]], n: [4, 8], care: 0.6, heal: 0.3, keep: ['숙소', '급식_보통'], sleep: 0.5 },
    협회간부: { nm: '협회 간부', do: [['품기', 5, [0.2, 0.6], 20], ['구경거리', 4, [0.5, 1], 60], ['채찍', 1, [0.1, 0.4], 5]], n: [2, 4], care: 1, heal: 0.6, keep: ['숙소', '급식_숙소'], sleep: 0.8 },
    거친손: { nm: '거친 손', do: [['구타', 5, [0.4, 1], 10], ['채찍', 3, [0.5, 1], 15], ['품기', 2, [0.6, 1], 20]], n: [3, 6], care: 0.4, heal: 0.1, dirty: 0.4, keep: ['감옥', '급식_적게'], sleep: 0.4 },
    조르는손: { nm: '조르는 손', do: [['조르기', 6, [0.3, 1], 3], ['품기', 3, [0.3, 0.7], 20], ['물', 1, [0.3, 0.8], 2]], n: [3, 6], care: 0.85, heal: 0.2, keep: ['숙소', '급식_보통'], sleep: 0.6 },
    베는손: { nm: '베는 손', do: [['베기', 6, [0.3, 1], 5], ['지지기', 2, [0.2, 0.9], 1], ['품기', 2, [0.3, 0.7], 20]], n: [2, 5], care: 0.5, heal: 0.3, keep: ['감옥', '급식_보통'], sleep: 0.6 },
    빠는귀족: { nm: '마력을 빠는 귀족', do: [['마력빨기', 6, [0.5, 1], 20], ['품기', 3, [0.3, 0.7], 20], ['달래기', 1, [0.5, 0.5], 20]], n: [2, 4], care: 0.9, heal: 0.5, keep: ['숙소', '급식_숙소'], sleep: 0.8 },
    다정한손: { nm: '다정한 손', do: [['품기', 4, [0.2, 0.5], 20], ['달래기', 5, [0.5, 0.5], 60]], n: [2, 3], care: 1, heal: 0.9, keep: ['숙소', '급식_숙소'], sleep: 1 },
  };
  /* 行き先：who＝[客の型, 重み]、days＝日数、x＝強さへの掛け（荒い晩は 1.3 など） */
  const DEST = {
    rent: { nm: '대여 (농장 2일)', who: [['농장일꾼', 1]], days: 2, x: 1 },
    teach: { nm: '협회 대여 · 교재 (교실 3일)', who: [['교육원', 1]], days: 3, x: 1 },
    banquet: { nm: '마족 연회 (하룻밤)', who: [['연회손님', 1]], days: 1, x: 1 },
    assoc: { nm: '협회 접대 (하룻밤)', who: [['협회간부', 1]], days: 1, x: 1 },
    pick: { nm: '하룻밤 지명', who: [['거친손', 2], ['조르는손', 2], ['베는손', 1], ['빠는귀족', 2], ['다정한손', 3]], days: 1, x: 1 },
    soiree: { nm: '야회 동반 (3일)', who: [['빠는귀족', 3], ['다정한손', 3], ['조르는손', 1]], days: 3, x: 0.8 },
    bid: { nm: '지명 경매 (거친 하룻밤)', who: [['거친손', 3], ['조르는손', 3], ['베는손', 3]], days: 1, x: 1.3 },
    excl: { nm: '전속 계약 (30일)', who: [['다정한손', 3], ['빠는귀족', 3], ['조르는손', 2], ['거친손', 2]], days: 30, x: 0.6, nx: 0.4 },
  };
  /* 一撃で入る行為：回数ぶんの 일격。場所は客の気まぐれ */
  const HIT = {
    구타: (k, min, r) => Array.from({ length: Math.max(1, Math.round(min * (0.3 + 0.5 * k))) }, () => ({ site: ['belly', 'belly', 'chest', 'back', 'limb', 'head'][Math.floor(r() * 6)], mode: '타격', I: k * (0.5 + 0.5 * r()), depth: 0.2 + 0.6 * k * r() })),
    베기: (k, min, r) => Array.from({ length: Math.max(1, Math.round(1 + min * k)) }, () => ({ site: ['limb', 'limb', 'back', 'breast', 'belly'][Math.floor(r() * 5)], mode: '절개', I: 0.1 + 0.4 * k * r(), depth: 0.1 + 0.35 * k * r() })),
  };
  const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const pick = (L, r) => { let t = L.reduce((a, x) => a + x[1], 0) * r(); for (const x of L) { t -= x[1]; if (t <= 0) return x; } return L[0]; };
  /* 보낸다：tl＝体の記録、dest＝行き先、seed。戻り＝{client, days, alive, cause, diedDay, acts:[…], stopped} */
  function trip(tl, dest, seed) {
    const Dd = DEST[dest], r = rng(seed), who = pick(Dd.who, r)[0], C = CLIENT[who], b = tl.body, t0 = Math.ceil(b.t), saved = JSON.parse(JSON.stringify(tl.lay)), log = [];
    Object.keys(tl.lay).forEach(k => T.off(tl, t0, tl.lay[k].id)); C.keep.forEach(id => T.put(tl, t0, id)); let stopped = 0;
    for (let d = 0; d < Dd.days && b.alive; d++) {
      const n = Math.max(1, Math.round((C.n[0] + r() * (C.n[1] - C.n[0])) * (Dd.nx || 1)));
      for (let i = 0; i < n && b.alive; i++) {
        const a = pick(C.do, r), k = Math.min(1, (a[2][0] + r() * (a[2][1] - a[2][0])) * Dd.x), min = a[0] === '조르기' ? 1.5 + 4.5 * k * r() : a[3], at = t0 + 24 * d + 10 + (12 / n) * i; T.at(tl, Math.floor(at));
        const stim = a[0] === '채혈' ? { bleed: (0.2 + 0.3 * k) / (min / 60) } : DO[a[0]](k); if (C.dirty && stim.mech) stim.bio = { ute: C.dirty, dirt: C.dirty }; (stim.mech || []).forEach(m => { m.src = C.nm; }); (stim.heat || []).forEach(m => { m.src = C.nm; });
        const st = B.compose([...Object.values(tl.lay).map(l => D.row(l.id, l.knob)), stim, { sleep: C.sleep }]); let cut = false; const watch = r() < C.care; let outN = 0;   /* この回、客が様子を見ているか */
        const hits = HIT[a[0]] ? HIT[a[0]](k, min, r) : [], every = hits.length ? Math.max(1, Math.floor(min * 6 / hits.length)) : 0;
        for (let s = 0; s < min * 6 && b.alive; s++) { if (every && s % every === 0 && hits.length) { const h = hits.shift(); h.nm = C.nm; B.strike(b, h); } B.step(b, st, 1 / 360); if (!b.conscious && watch && ++outN >= 3) { cut = true; stopped++; break; } }
        if (b.alive && b.wnd && r() < C.care) b.wnd *= 0.3;   /* 手加減する客は その場で血を止める */   /* 気を失った時、手加減する客は止める */
        log.push({ d: d + 1, act: a[0], k: Math.round(k * 100) / 100, cut });
      }
      if (b.alive && C.heal > 0) { for (const k in b.org) if (b.org[k].w) b.org[k].w *= (1 - 0.7 * C.heal); if (b.wnd) b.wnd *= (1 - C.heal); }   /* 手当て：傷を塞ぐ */
      if (b.alive) T.at(tl, t0 + 24 * (d + 1));
    }
    const tEnd = Math.ceil(b.t); if (b.alive) { Object.keys(tl.lay).forEach(k => T.off(tl, tEnd, tl.lay[k].id)); Object.values(saved).forEach(l => T.put(tl, tEnd, l.id, l.knob)); }
    tl.log.push({ t: t0, k: 'trip', dest, seed });
    return { client: C.nm, who, days: Dd.days, alive: b.alive, cause: b.cause, diedDay: b.alive ? null : Math.round((b.diedAt - t0) / 24 * 10) / 10, acts: log, stopped };
  }
  const API = { DO, CLIENT, DEST, trip };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BODYOUT = API;
})(typeof window !== 'undefined' ? window : this);
