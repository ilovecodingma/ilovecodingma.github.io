/* 記録で進める体（企画_身体シミュレーション.md §21）
   持つもの＝スナップショット（体）＋今かかっている層＋出来事の記録（追記のみ）。
   時刻 t を聞かれたら、最後のスナップショットから記録をなぞって進める（聞かれるまで計算しない）。
   予想＝写しを先へ進めるだけ。説明＝体が出した出来事（ev）と因果（why）。 */
(function (root) {
  const B = (typeof require !== 'undefined') ? require('./engine.js') : root.BODY, D = (typeof require !== 'undefined') ? require('./data.js') : root.BODYDATA;
  const clone = x => JSON.parse(JSON.stringify(x));
  function create(opt) { return { v: 1, body: B.make(opt, D.BTRAITS), lay: {}, log: [], q: [] }; }
  const layers = tl => Object.values(tl.lay).map(l => D.row(l.id, l.knob));
  const base = tl => tl._st || (Object.defineProperty(tl, '_st', { value: B.compose(layers(tl)), writable: true, enumerable: false, configurable: true }), tl._st);
  const dirty = tl => { if (tl._st) tl._st = null; };
  /* 時刻 t（時間）まで進める。途中に予約された行為（q）があれば細かい刻みで挟む */
  function at(tl, t) {
    const fl = Math.floor(t + 1e-9); if (t - fl > 1e-9) { adv(tl, fl); if (!tl.q.some(x => x.t < t)) { const c = clone(tl); adv(c, t); return c.body; } }   /* 正時でない時刻は写しで覗く（本体の道は変えない）*/
    return adv(tl, t);
  }
  function adv(tl, t) {
    const b = tl.body; tl.q.sort((a, c) => a.t - c.t);
    while (b.t < t - 1e-9) {
      const nx = tl.q[0];
      if (nx && nx.t <= b.t + 1e-9) { tl.q.shift(); const s = D.SIT[nx.id], st = B.compose([...layers(tl), D.row(nx.id, nx.knob)]); for (let i = 0, n = Math.round(s.h / s.step); i < n; i++) B.step(b, st, s.step); continue; }
      const lim = Math.min(t, nx ? nx.t : t), g = tl.dtH || 1, grid = (Math.floor(b.t / g + 1e-9) + 1) * g, dt = Math.min(grid, lim) - b.t; B.step(b, base(tl), dt);   /* 刻みは正時にそろえる：いつ聞いても同じ道を通る */
    }
    return b;
  }
  /* 出来事（すべて記録に残る）*/
  function put(tl, t, id, knob) { at(tl, t); const lay = D.SIT[id].lay; tl.lay[lay === '설비' || lay === '투약' ? lay + ':' + id : lay] = { id, knob }; dirty(tl); tl.log.push({ t, k: 'put', id, knob }); return tl; }
  function off(tl, t, id) { at(tl, t); for (const k in tl.lay) if (tl.lay[k].id === id) delete tl.lay[k]; dirty(tl); tl.log.push({ t, k: 'off', id }); return tl; }
  function act(tl, t, id, knob) { tl.q.push({ t, id, knob }); tl.log.push({ t, k: 'act', id, knob }); return tl; }
  function strike(tl, t, x) { at(tl, t); B.strike(tl.body, x); tl.log.push({ t, k: 'strike', x }); return tl; }
  function lactate(tl, t, on) { at(tl, t); B.lactate(tl.body, on); tl.log.push({ t, k: 'lactate', on: on ? 1 : 0 }); return tl; }
  function conceive(tl, t, x) { at(tl, t); const ok = B.conceive(tl.body, x); if (ok) tl.log.push({ t, k: 'conceive', x }); return ok; }
  function dose(tl, t, id, amt) { at(tl, t); B.dose(tl.body, id, amt); tl.log.push({ t, k: 'dose', id, amt }); return tl; }
  function infest(tl, t, kind, amt) { at(tl, t); B.infest(tl.body, kind, amt); tl.log.push({ t, k: 'infest', kind, amt }); return tl; }
  /* 予想：今のまま hours 時間たったら。at＝[時間…] の時点の読みを返す */
  function forecast(tl, hours, marks) {
    const f = clone(tl), t0 = f.body.t, n0 = f.body.ev.length, out = [];
    (marks || [hours]).forEach(h => { adv(f, t0 + h); out.push({ h, ...B.read(f.body) }); });
    return { marks: out, events: f.body.ev.slice(n0).map(e => ({ ...e, inH: Math.round((e.t - t0) * 10) / 10 })) };
  }
  /* 記録だけから体を作り直す（保存データの検算・式を直した後のやり直し）*/
  function replay(opt, log, t) { const tl = create(opt); log.forEach(e => { if (e.k === 'put') put(tl, e.t, e.id, e.knob); else if (e.k === 'off') off(tl, e.t, e.id); else if (e.k === 'act') act(tl, e.t, e.id, e.knob); else if (e.k === 'strike') strike(tl, e.t, e.x); else if (e.k === 'lactate') lactate(tl, e.t, e.on); else if (e.k === 'conceive') conceive(tl, e.t, e.x); else if (e.k === 'dose') dose(tl, e.t, e.id, e.amt); else if (e.k === 'infest') infest(tl, e.t, e.kind, e.amt); }); at(tl, t); return tl; }
  const API = { dose, infest, conceive, create, at, put, off, act, strike, lactate, forecast, replay, read: tl => B.read(tl.body) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BODYTL = API;
})(typeof window !== 'undefined' ? window : this);
