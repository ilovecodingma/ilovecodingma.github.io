'use strict';
// 魔装戦姫 モックアップ 画面（ロジックは core.js）
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const C = window.Core; C.init(window.GD, window.STORY);
if (/[?&]trial=1/.test(location.search)) C.CFG.trial.on = true;
if (/[?&]dorm=1/.test(location.search)) C.CFG.dormOn = true;
document.addEventListener('DOMContentLoaded', () => {}); if (!C.CFG.dormOn) { const nb = document.querySelector('#nav [data-tab="dorm"]'); if (nb) nb.style.display = 'none'; }
const TIER_KO = { '汎用': '범용', 'ネームド': '네임드', '超越': '초월', 'フリー': '무소속', '中級': '중급', '高級': '고급', '一般': '일반' };
const TIPKEY = 'majo_tips_v1'; const tipSeen = () => { try { return JSON.parse(localStorage.getItem(TIPKEY)) || {}; } catch (e) { return {}; } };
function tip(k) { if (C.st && C.st.tut < TUT.length) return; const seen = tipSeen(); if (seen[k] || !window.STORY.tips || !window.STORY.tips[k]) return; seen[k] = 1; localStorage.setItem(TIPKEY, JSON.stringify(seen));
  let el = document.getElementById('tipbox'); if (!el) { el = document.createElement('div'); el.id = 'tipbox'; document.body.appendChild(el); }
  el.innerHTML = `<div class="tip-in"><p>${window.STORY.tips[k]}</p><button>확인</button></div>`; el.classList.remove('hide'); el.querySelector('button').onclick = () => el.classList.add('hide'); }
const SAVE = 'majo_mock_v3', S = window.STORY;
const LIC = { orange: '오렌지', red: '빨강', blue: '파랑', gold: '금', none: '증 없음' };
const SIDES = [['grow', '내가 쓴다'], ['D', '마왕에게 바친다'], ['A', '인간에게 판다']]; // 12/14 세 개의 문 (브로커 트렁크는 마왕 쪽)
const SIDE_NOTE = { grow: '이 아이를 내 손에 둔다: 조교·숙소·엑기스', D: '던전 시설장과 마왕에게 넘긴다. 마왕군이 강해지고 이번 달 납품이 찬다. 시설장 협력도가 오를수록 비싸게 산다', A: '협회·VVIP에 판다. 돈이 크다. 대신 넘길 때마다 마왕의 의심이 쌓인다 (밀약 후에만)' };
const WHO = w => w === 'A' ? '협회' : w === 'demon' ? '마왕' : (C.FAC[w] || {}).boss || w;
const noimg = "this.style.visibility='hidden'";
let filter = 'all', sideTab = 'grow', cur = null;
const st = () => C.st;
const H = u => C.hmap()[u.id];
const fmt = n => Math.round(n).toLocaleString('ja-JP');
function save() { const j = JSON.stringify(st()); localStorage.setItem(SAVE, j); localStorage.setItem(slotKey('auto'), j); }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.day) { C.st = s; return true; } } catch (e) { } return false; }

// ── 設定・セーブ枠
const CFGK = 'majo_cfg_v1';
const opt = Object.assign({ speed: 30, auto: 1800 }, JSON.parse(localStorage.getItem(CFGK) || '{}'));
const saveOpt = () => localStorage.setItem(CFGK, JSON.stringify(opt));
const SLOTS = ['auto', '1', '2', '3'];
const slotKey = k => SAVE + '_slot_' + k;
function slotInfo(k) { try { const v = JSON.parse(localStorage.getItem(slotKey(k))); return v ? `${Math.floor((v.day - 1) / 30) + 1}개월째 ${((v.day - 1) % 30) + 1}일  감옥 ${v.jail.length} · 숙소 ${v.dorm.length}・◆${fmt(v.gold)}` : ''; } catch (e) { return ''; } }

// ── ビューア（文字送り・AUTO・LOG・HIDE・SKIP）
let vq = [], typing = null, autoOn = false, autoT = null, backlog = [];
function play(lines) {
  if (!lines || !lines.length) { render(); return; }
  if (lines.fresh) toast(`회상에 새 장면 ${lines.fresh} 장`);
  const was = vq.length; vq = vq.concat(lines); $('#viewer').classList.remove('hide'); if (!was && !$('#v-box').dataset.busy) step();
}
function step() {
  clearTimeout(autoT);
  if (typing) { clearInterval(typing.t); $('#v-text').textContent = typing.full; typing = null; queueAuto(); return; }
  const l = vq.shift();
  if (!l) { $('#v-battle').classList.add('hide'); $('#viewer').classList.add('hide'); $('#v-box').dataset.busy = ''; render(); return; }
  $('#v-box').dataset.busy = 1;
  if (l.img !== undefined) { const im = $('#v-img'); if (l.img) { im.classList.remove('in'); im.src = l.img; void im.offsetWidth; im.classList.add('in'); } else im.removeAttribute('src'); }
  const vb = $('#v-battle'); if (l.battle) { const b = l.battle, mx = Math.max(b.rp, b.dp) * 1.1;
    vb.innerHTML = `<div class="vb-t">⚔ 월말 토벌전</div><div class="vb-row d"><span>마왕군</span><i><i style="--w:${b.dp / mx * 100}%"></i></i><b data-n="${b.dp}">0</b></div><div class="vb-row r"><span>토벌대</span><i><i style="--w:${b.rp / mx * 100}%"></i></i><b data-n="${b.rp}">0</b></div><div class="vb-res ${b.win ? 'win' : 'lose'}">${b.win ? '방어 성공' : '방어 실패'}</div>`;
    vb.classList.remove('hide'); vb.classList.remove('go'); void vb.offsetWidth; vb.classList.add('go');
    vb.querySelectorAll('b[data-n]').forEach(e => { const n = +e.dataset.n, t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1400); e.textContent = Math.round(n * p).toLocaleString(); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  } else vb.classList.add('hide');
  $('#v-name').textContent = l.who || ''; $('#v-name').classList.toggle('none', !l.who);
  $('#v-count').textContent = vq.length ? `${vq.length}` : '';
  const full = l.text || ''; if (full) backlog.push({ who: l.who, text: full }); if (backlog.length > 200) backlog.shift();
  if (!opt.speed || !full) { $('#v-text').textContent = full; queueAuto(); return; }
  let i = 0; $('#v-text').textContent = '';
  typing = { full, t: setInterval(() => { i += 1; $('#v-text').textContent = full.slice(0, i); if (i >= full.length) { clearInterval(typing.t); typing = null; queueAuto(); } }, opt.speed) };
}
function queueAuto() { if (autoOn) autoT = setTimeout(step, opt.auto); }
$('#viewer').onclick = e => { if (e.target.closest('.v-ctrl') || e.target.closest('#v-backlog')) return; if ($('#viewer').classList.contains('hidebox')) { $('#viewer').classList.remove('hidebox'); return; } step(); };
$('#v-skip').onclick = e => { e.stopPropagation(); clearInterval(typing && typing.t); typing = null; vq = []; step(); };
$('#v-auto').onclick = e => { e.stopPropagation(); autoOn = !autoOn; e.target.classList.toggle('on', autoOn); if (autoOn && !typing) queueAuto(); else clearTimeout(autoT); };
$('#v-hide').onclick = e => { e.stopPropagation(); $('#viewer').classList.add('hidebox'); };
$('#v-log').onclick = e => { e.stopPropagation(); const b = $('#v-backlog'); b.classList.toggle('hide'); b.querySelector('.bl-in').innerHTML = backlog.slice(-80).map(l => `<p>${l.who ? `<b>${l.who}</b>` : ''}${l.text.replace(/</g, '&lt;')}</p>`).join(''); b.scrollTop = 1e9; };
$('#v-backlog').onclick = e => { e.stopPropagation(); $('#v-backlog').classList.add('hide'); };
document.addEventListener('keydown', e => { if ($('#viewer').classList.contains('hide')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } if (e.key === 'Control') $('#v-skip').click(); });

function toast(t, bad) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = t; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 2600); }
function run(r) { if (r && r.err) { toast(r.err, true); return; } save(); closeSheet(); play(r && r.lines); }

// ── 共通部品
function unseenFor(u) { return C.EXITS.filter(e => !C.canExit(u, e)).reduce((a, e) => a + C.unseenIn(u, e.genres), 0) + C.unseenIn(u, ['gift', 'fullmoon']); }
function card(u, big) {
  const h = H(u), n = unseenFor(u), hp = Math.max(0, u.hp);
  return `<div class="lic L-${h.license}${u.broken ? ' broken' : ''}${big ? ' big' : ''}" data-u="${u.u}"${u.envoy ? ' data-envoy="1"' : ''}>
    <div class="lic-top"><span>${u.envoy ? '🤝 협회 사자' : C.guildOf(u).ko}</span><b>${C.CFG.grade[u.g].rank}</b></div>
    <div class="lic-img"><img loading="lazy" src="${!st().dorm.includes(u) ? C.jailImg(u) : C.img(u)}" alt="" class="${!st().dorm.includes(u) && C.jailImg(u) !== C.img(u) ? 'hog' : ''}">${n ? `<em class="new">NEW ${n > 99 ? '99+' : n}</em>` : ''}${u.broken ? '<em class="brk">정신 붕괴</em>' : ''}</div>
    <div class="lic-foot"><div class="nm">${u.name}</div><div class="meta"><span class="hin">${C.CFG.hin[u.hin]}</span>${st().dorm.includes(u) ? `<span class="love">♥${u.love}</span>` : `<i class="hp"><i style="width:${hp}%"></i></i>`}</div></div>
  </div>`;
}
function hexagon(u) { // 品の六角形（軸は仮：마력・순환・육질・체력・조교・호감）
  const G = C.CFG.grade[u.g], v = [Math.min(1, G.pw / 500 + 0.15), (u.hin + 1) / 4, Math.min(1, (u.hin + 1) / 4 * (G.meat > 100 ? 1 : 0.8)), Math.max(0, u.hp) / 100, Math.min(1, u.train / 20), u.love / 100];
  const ax = ['마력', '순환', '육질', '체력', '조교', '호감'], R = 62, cx = 80, cy = 78;
  const pt = (i, r) => [cx + r * Math.sin(Math.PI * 2 * i / 6), cy - r * Math.cos(Math.PI * 2 * i / 6)];
  const ring = r => Array.from({ length: 6 }, (_, i) => pt(i, r).join(',')).join(' ');
  return `<svg class="hex" viewBox="-14 -6 188 176">${[1, .66, .33].map(k => `<polygon points="${ring(R * k)}" class="grid"/>`).join('')}
    <polygon points="${v.map((x, i) => pt(i, R * Math.max(.06, x)).join(',')).join(' ')}" class="val"/>
    ${ax.map((a, i) => { const [x, y] = pt(i, R + 12); return `<text x="${x}" y="${y + 3}">${a}</text>`; }).join('')}
    <text x="${cx}" y="${cy + 5}" class="c">${C.CFG.hin[u.hin]}</text></svg>`;
}

// ── 描画
function render() {
  const s = st(), dp = C.dunPower(), rp = C.raidPower(), share = dp / (dp + rp);
  $('#h-date').textContent = `${C.month()}개월째 ${((s.day - 1) % 30) + 1}일`;
  $('#h-chap').textContent = s.chap ? S.chapters[s.chap].title : '서장  밀약';
  $('#h-dp').textContent = fmt(dp); $('#h-rank').textContent = C.rankOf(dp); $('#h-rp').textContent = fmt(rp);
  $('#h-raidin').textContent = `토벌대까지 ${C.nextRaidIn()}일`;
  $('#g-d').style.width = (share * 100) + '%'; $('#g-r').style.width = ((1 - share) * 100) + '%';
  $('.balance').classList.toggle('danger', rp > dp * C.CFG.raid.warn);
  if ($('#h-karma')) $('#h-karma').textContent = Math.round(s.karma || 0);
  $('#h-quota').textContent = s.mq ? `${fmt(C.quotaGot())}/${fmt(s.mq.need)}` : '-'; $('.pill.quota').classList.toggle('hot', s.mq && C.quotaGot() < s.mq.need && ((s.day - 1) % 30) >= 20); $('#h-rel').parentNode.title = s.pact ? '협회 관계 (밀약 중)' : '밀약 전 — 협회 판로 닫힘'; $('#h-gold').textContent = fmt(s.gold); $('#h-ess').textContent = s.essence; $('#h-rel').textContent = s.rel; $('#h-sus').textContent = Math.round(s.sus); $('#h-mine').textContent = fmt(C.mine()); $('.pill.sus').classList.toggle('hot', s.sus >= 60); $('#h-army').textContent = s.army; $('#h-lv').textContent = s.lv;
  $('#next-sub').textContent = s.over ? '끝' : `${s.day}일째`;
  const q = C.activeQuests().length + (s.organ ? 1 : 0) + s.req.length; $('#n-badge').textContent = q || ''; $('#n-badge').classList.toggle('on', !!q);
  renderJail(); renderFac(); renderDorm(); renderNews(); renderDex(); renderCastle(); renderSortie();
  $$('.lic').forEach(c => c.onclick = () => openSheet(s.jail.concat(s.dorm).find(u => u.u == c.dataset.u)));
}
function renderJail() {
  const s = st(), order = ['trans', 'named', 'kou', 'chu', 'ippan', 'orange'];
  const cnt = { all: s.jail.length }; s.jail.forEach(u => { const k = u.g === 'trans' ? 'trans' : u.g === 'named' ? 'named' : u.g === 'orange' ? 'orange' : 'gen'; cnt[k] = (cnt[k] || 0) + 1; });
  const cap = C.jailCap(), up = s.jail.reduce((a, u) => a + (u.g === 'orange' ? 1 : 3), 0);
  $('#jail-cap').innerHTML = `<span class="cap ${s.jail.length > cap ? 'over' : ''}">재고 ${s.jail.length} / ${cap}</span>${s.jail.length > cap ? ' <b style="color:#ff6a5a">넘침! 매일 전원 체력 −10</b>' : ''} 유지비 하루 ${up}G　<small>기본은 호그타이</small>${(s.out || []).length ? `　<b style="color:#c9a46a">대여 중 ${s.out.length}명</b>` : ''}`;
  $('#jail-filter').innerHTML = [['all', '전체'], ['trans', '초월'], ['named', '네임드'], ['gen', '범용'], ['orange', '오렌지']].map(([k, j]) => `<button data-f="${k}" class="${filter === k ? 'on' : ''} f-${k}">${j}<b>${cnt[k] || 0}</b></button>`).join('');
  $$('#jail-filter button').forEach(b => b.onclick = () => { filter = b.dataset.f; renderJail(); bindCards(); });
  const no = cnt.orange || 0;
  const fz = (st().frozen || []).length, fzp = (st().fzp || 1);
  $('#jail-bulk').innerHTML = (no ? `<div class="bulk"><span>오렌지 ${no}명. 소모품. 두면 유지비만 나간다.</span><button data-b="massacre">방패로 내주기 <small>+${no * 10}G · 마왕군↑</small></button><button data-b="freeze">냉동실에 넣기 <small>유지비 0 · 시세 오르면 판다</small></button></div>` : '')
    + (fz ? `<div class="bulk"><span>냉동 재고 ${fz}구 · 인육 시세 ×${fzp.toFixed(2)}${fzp >= 1.5 ? ' 📈 비쌈' : fzp <= 0.8 ? ' 📉 쌈' : ''}</span><button id="fz-sell">냉동 재고 팔기 <small>지금 ${Math.round(C.frozenValue())}G</small></button></div>` : '');
  const fzb = $('#fz-sell'); if (fzb) fzb.onclick = () => run(C.sellFrozen());
  $$('#jail-bulk [data-b]').forEach(b => b.onclick = () => run(C.bulkOrange(b.dataset.b)));
  const f = u => filter === 'all' || (filter === 'gen' ? u.generic && u.g !== 'orange' : u.g === filter);
  const E = s.envoy, P = C.CFG.pact, eb = $('#envoy-box');
  if (eb) { eb.innerHTML = E ? `<div class="envoy"><div class="ev-img">${C.envoyImg() ? `<img src="${C.envoyImg()}" alt="">` : ''}</div><div class="ev-body"><b>🤝 협회 사자 · ${E.envN}번째</b> <small>(최대 3명${E.offer ? '' : ''})</small><div class="ev-hp"><i style="width:${Math.max(0, E.hp)}%"></i><span>체력 ${Math.max(0, E.hp)} · 0이 되면 ${E.envN === 1 ? '분쇄기' : '교수형'}</span></div><small>(${E.offer ? ` · 받아 낸 조건 +${Math.round(E.offer * 100)}%` : ''})</small>
      <div class="ev-btns"><button data-ea="release">${E.duel ? `협상을 들어준다 (+${Math.round(E.offer * 100)}%)` : E.tort ? `이 조건으로 풀어 주기 (+${Math.round(E.offer * 100)}%)` : '바로 풀어 주기 — 협회와 밀약'}<small>처음이면 이것 · 협회 판로가 바로 열림 · 대신 팔 때마다 마왕 의심↑</small></button>
      <button data-ea="torture">${E.tort ? '마음에 안 든다 — 또 따먹히게' : '고문으로 협상 — 마물에게 따먹히게'}<small>체력−${P.tHp} · 조건 +${Math.round(P.tBonus * 100)}%씩 (최대 +${Math.round(P.tMax * 100)}%) · 3회째엔 협회 비밀도 · 체력 0이면 ${E.envN === 1 ? '분쇄기' : '교수형'}·폐기</small></button>
      ${E.envN === 3 && !E.duel && !E.duelDone ? `<button data-ea="lez">마지막 — C급(검은 포니테일)과 레즈 대결<small>이긴 쪽의 말을 들어준다 · 고문 1회 이상 뒤에</small></button>` : ''}${E.duel ? `<button data-ea="hang2">「재미없군」 — 진 쪽을 교수형<small>진 C급만 매단다 · 사자는 밑에서 올려다본다</small></button>` : ''}
      <button data-ea="grind">처분 — 분쇄기<small>오렌지 취급 · 돈 없음 · 마왕군 +4</small></button><button data-ea="mash">처분 — 여물<small>오렌지 취급 · 사료 냄비 · 마왕군 +4</small></button></div></div></div>` : '';
    eb.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => run({ release: () => C.releaseEnvoy(), torture: () => C.tortureEnvoy(), lez: () => C.lezEnvoy(), hang2: () => C.hangBothEnvoy(), grind: () => C.disposeEnvoy('grind'), mash: () => C.disposeEnvoy('mash') }[b.dataset.ea]())); }
  $('#jail-grid').innerHTML = s.jail.filter(f).sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g)).map(u => card(u)).join('') || '<p class="empty">감옥이 비었다.</p>';
}
function bindCards() { $$('.lic').forEach(c => c.onclick = () => openSheet(st().jail.concat(st().dorm).find(u => u.u == c.dataset.u))); }
function renderDorm() {
  const s = st(), E = C.CFG.jail.entry, R = C.CFG.jail.dorm - E, en = s.dorm.filter(u => u.entry), rs = s.dorm.filter(u => !u.entry);
  const slot = t => `<div class="slot">빈자리<br><small>${t}</small></div>`;
  $('#dorm-grid').innerHTML = en.map(u => card(u, 1)).join('') + Array.from({ length: E - en.length }, () => slot('감옥의 아이를 골라 「숙소에 들이기」')).join('');
  $('#dorm-res').innerHTML = rs.map(u => card(u)).join('') + Array.from({ length: R - rs.length }, () => slot('예비')).join('');
}
function renderNews() {
  const s = st();
  const qs = C.activeQuests().map(q => { const p = Math.min(1, C.qprog(q) / q.n); return `<div class="quest ${q.who}"><div class="q-h"><span class="who">${WHO(q.who)}</span><b>${q.text}</b><span class="due">남은 날  ${q.due - s.day} 일</span></div><i class="pbar"><i style="width:${p * 100}%"></i></i></div>`; }).join('');
  const ods = (s.orders || []).map(o => `<div class="quest order"><div class="q-h"><span class="who">🛒 ${o.who}</span><b>${C.orderCond(o)}</b><span class="due">남은 날 ${o.due - s.day}일</span></div><small>「${o.t}」 맞춰 팔면 웃돈 ×${o.mul}</small></div>`).join('');
  $('#quests').innerHTML = ods + (s.organ ? `<div class="quest organ"><div class="q-h"><span class="who">뒷거래 의뢰</span><b>장기: ${C.CFG.grade[s.organ.need].ja}  이상</b><span class="due">남은 날  ${s.organ.until - s.day} 일</span></div><small>감옥에서 골라 「장기 의뢰에 내기」. 격이 낮으면 감액, 방치하면 협회 관계 −8.</small></div>` : '') + qs +
    s.req.map(q => `<div class="quest D"><div class="q-h"><img class="npc-s" src="${C.npcImg(q.fac)}" onerror="${noimg}"><span class="who">${C.FAC[q.fac].boss}</span><b>${C.CFG.grade[q.g].ja} 이상 ${q.n} 명: ${C.EXITS.find(e => e.id === q.ex).label}</b><span class="due">남은 날  ${q.due - s.day} 일</span></div><i class="pbar"><i style="width:${q.got / q.n * 100}%"></i></i><small>달성하면 대금 + 협력도 +${C.CFG.coop.win} / 방치하면 협력도 −${C.CFG.coop.lose}</small></div>`).join('');
  $('#log').innerHTML = s.log.slice(0, 80).map(l => `<li class="${l.cls}"><span>${l.d}일</span>${l.t}</li>`).join('');
}
let pickEx = null;
function renderFac() {
  const s = st(), G = C.CFG.grade, F = C.FAC;
  const exOf = f => C.EXITS.filter(e => e.fac === f);
  const tempBg = f => { for (const e of exOf(f)) for (const u of s.jail.concat(s.dorm)) { const g = e.genres.find(x => H(u).cg[x]); if (g) return C.img(u, H(u).cg[g][0]); } return ''; };
  const facCard = f => {
    const d = F[f], c = s.coop[f], req = s.req.find(q => q.fac === f);
    const exs = exOf(f).map(e => `<button class="fx" data-ex="${e.id}" ${C.open(e.id) ? '' : 'disabled'}><b>${e.label}</b><small>${C.open(e.id) ? e.note + (C.CFG.rent[e.id] ? ` · ${C.CFG.rent[e.id].days}일 · 자리 ${(s.out || []).filter(o => o.ex === e.id).length}/${C.CFG.rent[e.id].cap}` : '') + (C.CFG.demand[e.id] ? ` · 이번 달 남은 수요 ${C.demandLeft(e.id)}/${C.CFG.demand[e.id]}` : '') : C.CFG.unlock[e.id] + '일째에 해금'}</small></button>`).join('');
    const no = s.jail.filter(u => u.g === 'orange').length;
    const extra3 = f === 'slaughter' ? `<button class="fx" data-b="massacre"><b>오렌지를 방패로 내주기</b><small>전원 한꺼번에 · 오크의 살아있는 방패 · 1명 10G · 마왕군↑ · 지금 ${no}명</small></button>` : '';
    const extra2 = f === 'assoc' ? `<button class="fx" data-b="bundle" ${C.open('bundle') ? '' : 'disabled'}><b>오렌지 묶어 팔기 (창녀 도매)</b><small>${C.open('bundle') ? `5명 단위 · 1명 10G · 지금 ${no}명` : C.CFG.unlock.bundle + '일째에 해금'}</small></button>` : '';
    const extra = '';
    const P = C.CFG.prep, dst = f === 'kitchen' ? 'cook' : f === 'slaughter' ? 'meat' : '', kl = (s.kprep || []).map((k, i) => [k, i]).filter(([k]) => (k.dest || 'cook') === dst), kp = kl.length ? `<div class="kp"><h4>손질 중 ${kl.length}명</h4>${kl.map(([k, i]) => { const done = k.step >= P.length, mul = C.CFG.prepMul.base + C.CFG.prepMul.per * k.step;
      return `<div class="kp-r"><img src="${C.img(k.u)}"><div class="kp-i"><b>${k.u.name}</b><small>${k.dest === 'meat' ? '오크 도축 대기' : `요리장 주문: ${C.genreName(k.dish)}`}${k.dead ? ' · <span style="color:#ff6a5a">절명</span>' : ''}</small><div class="kp-st">${P.map((p, j) => `<em class="${j < k.step ? 'on' : ''}">${p.ko}</em>`).join('')}</div></div>
      <div class="kp-b">${done ? '' : `<button data-kp="${i}" data-kpa="step">${P[k.step].ko}</button>`}<button data-kp="${i}" data-kpa="cook" class="${done ? 'primary' : 'ghost'}">${k.dest === 'meat' ? (done ? '목 긋기' : '바로 도축') : done ? '조리' : '바로 조리'}<small>고기값 ×${mul.toFixed(1)}</small></button></div></div>`; }).join('')}</div>` : '';
    const outs = (s.out || []).filter(o => C.EXITS.find(e => e.id === o.ex).fac === f);
    const rl = outs.length ? `<div class="kp"><h4>대여 중 ${outs.length}명</h4>${outs.map(o => `<div class="kp-r"><img src="${C.img(o.u)}"><div class="kp-i"><b>${o.u.name}</b><small>${C.EXITS.find(e => e.id === o.ex).label} · ${o.back - s.day}일 뒤 돌아옴 · 내구도 ${o.u.dur ?? 100}</small></div></div>`).join('')}</div>` : '';
    const amk = f === 'assoc' && s.pact ? `<div class="mk mini"><div class="mk-row"><span>협회 세탁 시세</span><b>조건 +${Math.round((s.pactBonus || 0) * 100)}%</b></div>${C.CFG.amarket.ch.map(id => { const e = C.EXITS.find(x => x.id === id), v = C.amk(id); return `<div class="mk-row"><span>${e ? e.label : id}</span><b class="${v > 1 ? 'up' : v < 0.8 ? 'down' : ''}">×${v.toFixed(2)}</b><i class="pbar"><i style="width:${Math.min(100, v / C.CFG.amarket.max * 100)}%"></i></i></div>`; }).join('')}<small>몰아서 팔면 떨어지고, 쉬면 수요가 쌓여 ×${C.CFG.amarket.max}까지 오른다</small></div>` : '';
    const mk = f === 'slaughter' ? `<div class="mk mini">${Object.entries(G).map(([k, g]) => `<div class="mk-row"><span>${g.ja}</span><b>${fmt(g.meat * s.market[k] * C.coopMul(f))}G</b><i class="pbar"><i style="width:${s.market[k] * 100}%"></i></i></div>`).join('')}</div>` : '';
    return `<div class="fac z-${d.zone}"><div class="fac-bg"><img src="cg/_bg/${d.bg}.webp" onerror="this.style.display='none'"></div>
      <div class="fac-h"><img class="npc" src="${C.npcImg(f)}" onerror="${noimg}"><div><h3>${d.name}</h3><span class="boss">${d.boss}${d.mute ? ' (말 못 함 · 배고픔뿐)' : ''}</span>
      ${c !== undefined ? `<div class="coop"><span>협력도 ${Math.round(c)}</span><i class="pbar"><i style="width:${c}%"></i></i><small>대금 ×${C.coopMul(f).toFixed(2)}</small></div>` : ''}
      ${f === 'assoc' ? `<div class="coop"><span>협회 관계 ${s.rel}</span><i class="pbar"><i style="width:${s.rel}%"></i></i><small>${['30 중급', '60 고급', '80 네임드 매달', '90 초월 침공'].map(t => `<em class="${s.rel >= +t.split(' ')[0] ? 'on' : ''}">${t}</em>`).join('')}</small></div>` : ''}</div></div>
      ${req ? `<div class="freq">📜 ${C.CFG.grade[req.g].ja} 이상 ${req.n} 명 (${req.got}/${req.n}) 남은 날  ${req.due - s.day} 일</div>` : ''}
      <div class="fxs">${exs}${extra}${extra2}${extra3}</div>${kp}${rl}${mk}${amk || ''}</div>`;
  };
  const zone = (z, t) => `<h3 class="zh">${t}</h3><div class="facs">${Object.keys(F).filter(f => F[f].zone === z).map(facCard).join('')}</div>`;
  $('#fac').innerHTML = `<div class="bar"><h2>시설</h2><span class="sub">시설은 마왕의 것. 시설장은 간수장과 같은 급으로 서로 돕는 사이.</span></div>`
    + zone('D', '던전 시설') + zone('A', '협회 (인간 세계)') + zone('M', '중립지대')
    + `<h3 class="zh">암시장 ${C.open('black') ? '' : `<small>${C.CFG.unlock.black}일째에 열림</small>`}</h3><div class="black">${Object.entries(C.CFG.black).map(([k, v]) => `<button data-buy="${k}" ${C.open('black') ? '' : 'disabled'}>${G[k].ja} 사기<small>${fmt(v)}G</small></button>`).join('')}<button id="b-exp">감옥 칸 +${C.CFG.jail.step}<small>${C.CFG.jail.stepCost}G</small></button></div>`;
  $$('#fac [data-kp]').forEach(b => b.onclick = () => { const i = +b.dataset.kp; if (b.dataset.kpa === 'cook') { run(C.cookNow(i)); tutEv('kp:cook'); return; } miniGame(st().kprep[i], grade => { run(C.prepStep(i, grade)); tutEv('kp:step'); }); });
  $$('#fac [data-buy]').forEach(b => b.onclick = () => run(C.buyBlack(b.dataset.buy)));
  $$('#fac [data-b]').forEach(b => b.onclick = () => run(C.bulkOrange(b.dataset.b)));
  $('#b-exp').onclick = () => run(C.expandJail());
  $$('#fac [data-ex]').forEach(b => b.onclick = () => openPicker(b.dataset.ex));
}
function openPicker(exId) { // 시설에서 보낼 아이 고르기
  const s = st(), ex = C.EXITS.find(e => e.id === exId), F = C.FAC[ex.fac];
  const list = s.jail.concat(s.dorm).map(u => ({ u, why: C.canExit(u, ex) })).sort((a, b) => !!a.why - !!b.why);
  $('#panel-in').innerHTML = `<button class="x" data-a="close">✕</button><div class="picker"><div class="pk-h"><img class="npc" src="${C.npcImg(ex.fac)}" onerror="${noimg}"><div><h2>${ex.label}</h2><span class="boss">${F.name}・${F.boss}</span><p class="snote">${ex.note}</p></div></div>
    <div class="grid">${list.map(({ u, why }) => `<div class="pk ${why ? 'lock' : ''}" data-u="${u.u}" data-g="${u.generic ? 1 : 0}">${card(u)}${why ? `<small class="why">${why}</small>` : ''}</div>`).join('') || '<p class="empty">감옥이 비었다.</p>'}</div></div>`;
  $('#panel').classList.remove('hide');
  $('#panel-in [data-a=close]').onclick = closeSheet;
  tutEv('picker:' + exId);
  $$('#panel-in .pk').forEach(d => d.onclick = e => { e.stopPropagation(); const u = s.jail.concat(s.dorm).find(x => x.u == d.dataset.u); const why = C.canExit(u, ex); if (why) return toast(why, true); if (exId === 'meat') return meatChoice(u); run(C.act(u, exId)); });
}
function renderDex() {
  const s = st(); let tot = 0, seen = 0, rows = '';
  for (const h of window.GD.heroines) {
    const codes = Object.values(h.cg).flat(); if (!codes.length) continue;
    const got = codes.filter(c => s.seen[h.id + '/' + c]); tot += codes.length; seen += got.length;
    const p = got.length / codes.length;
    rows += `<div class="dx"><div class="dx-h"><img src="${h.portrait || 'cg/' + h.id + '/' + codes[0] + '.webp'}" loading="lazy"><div><b>${h.name || h.id}</b><small>${TIER_KO[h.tier] || h.tier}${h.grade ? ' · ' + (TIER_KO[h.grade] || h.grade) : ''}</small></div><span class="ring" style="--p:${p * 100}%">${Math.round(p * 100)}%</span></div>
      <div class="dx-t">${got.slice(0, 24).map(c => `<img loading="lazy" src="cg/${h.id}/${c}.webp" data-h="${h.id}" data-c="${c}">`).join('')}${Array.from({ length: Math.max(0, Math.min(24 - Math.min(24, got.length), codes.length - got.length)) }, () => '<span class="lockt">🔒</span>').join('')}${codes.length > 24 ? `<span class="more">${got.length}/${codes.length}</span>` : ''}</div></div>`;
  }
  $('#dex').innerHTML = `<div class="bar"><h2>회상</h2><span class="sub">${seen} / ${tot} (${Math.round(seen / tot * 100)}%)</span><button id="dex-all" class="ghost">테스트용: 전부 해금</button></div><div class="dxs">${rows}</div>`;
  $('#dex-all').onclick = () => { for (const h of window.GD.heroines) for (const c of Object.values(h.cg).flat()) s.seen[h.id + '/' + c] = 1; save(); render(); };
  $$('.dx-t img').forEach(i => i.onclick = () => play([{ who: C.hmap()[i.dataset.h].name, text: '', img: i.src }]));
}
// 12/14 출격 탭: 지역 고르기 → 데려갈 아이와 용도 → 출격
const ROLES = [['', '안 데려감'], ['fight', '전투'], ['ration', '비상식량'], ['decoy', '도주용 미끼'], ['shield', '방패 (오렌지)']];
let sortieSel = { r: 'port', roles: {}, naked: {} };
function renderSortie() {
  const s = st(), S_ = C.CFG.sortie, R = S_.regions.find(r => r.id === sortieSel.r) || S_.regions[0], GR = C.CFG.grade;
  const pool = [...s.jail, ...s.dorm], picks = pool.filter(u => sortieSel.roles[u.u]);
  const est = s.army * S_.troopPw + picks.filter(u => sortieSel.roles[u.u] === 'fight').reduce((a, u) => a + C.powerOf(u), 0);
  const nm = id => (C.GD.heroines.find(h => h.id === id) || {}).name || id;
  $('#sortie').innerHTML = `<div class="bar"><h2>출격</h2><span class="sub">마물 병력과 데려간 아이로 도시 구역을 털어 헌터를 잡아 온다. 하루 한 번.</span></div>
  <div class="bulk"><span>병력 <b>${s.army}</b> · 카르마 <b>${s.karma || 0}</b>${(s.karma || 0) >= 30 ? ' ⚠ 대규모 토벌 위험' : ''} · 병력 1 = 전력 ${S_.troopPw}</span><button id="buy-troop">병력 ${S_.buyN} 교환 매입 <small>${S_.buyN * C.troopPrice()}G · 마왕 의심이 낮을수록 쌈</small></button></div>
  <div class="regions">${S_.regions.map(r => { const op = C.sortieOpen(r); return `<button class="fx reg ${r.id === R.id ? 'on' : ''} ${op ? '' : 'lock'}" data-r="${r.id}" style="background-image:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.75)),url(cg/_bg/${r.bg}.webp)"><b>${r.ko}</b><small>${op ? `출격비 ${r.cost}G · 적 전력 약 ${r.pw}<br>${Object.entries(r.g).map(([g, w]) => `${GR[g].ja} ${Math.round(w * 100)}%`).join(' · ')}<br>네임드 ${Math.round(r.np * 100)}%: ${r.named.map(nm).join('·')}${r.branch ? '<br>⚠ 협회 관계−10 · 카르마 크게↑' : ''}` : `${r.day}일째부터`}</small></button>`; }).join('')}</div>
  <div class="bulk"><span>예상 전력 <b>${est}</b> (병력 ${s.army * S_.troopPw} + 전투 요원) vs 적 약 <b>${R.pw}</b>${R.np ? ' + 네임드가 나오면 더 셈' : ''}</span><button id="go-sortie" class="primary">${R.ko}로 출격 <small>${R.cost}G${s.sortieDay === s.day ? ' · 오늘은 끝' : ''}</small></button></div>
  <div class="sortie-list">${pool.map(u => { const r = sortieSel.roles[u.u] || '', e = Math.round(C.sortieEsc(u) * 100);
    return `<div class="srow"><img src="${C.img(u)}"><span><b>${u.name}</b> <small>${GR[u.g].ja} · 전력 ${C.powerOf(u)} · 조교 ${u.train.toFixed(1)}${r === 'fight' ? ` · 도주 ${e}%` : ''}</small></span>
    <select data-u="${u.u}">${ROLES.filter(([k]) => k !== 'shield' || u.g === 'orange').map(([k, j]) => `<option value="${k}" ${k === r ? 'selected' : ''}>${j}</option>`).join('')}</select>
    <label><input type="checkbox" data-n="${u.u}" ${sortieSel.naked[u.u] ? 'checked' : ''}>나체</label></div>`; }).join('') || '<small>데려갈 아이가 없다. 병력만 나갈 수 있다.</small>'}</div>
  <small class="sub">전투: 조교가 덜 됐으면 도주할 수 있음(등급 높을수록·병력 적을수록 잘 도망). 비상식량: 밀리면 그 자리에서 마물이 뜯어먹고 전력↑. 미끼: 지면 버리고 손실 절반. 방패: 오렌지를 방패로 앞세워 손실 −30%. 네임드가 나왔는데 전투 요원이 없으면 병력이 도주한다.</small>`;
  $$('#sortie .reg').forEach(b => b.onclick = () => { sortieSel.r = b.dataset.r; renderSortie(); });
  $$('#sortie select[data-u]').forEach(x => x.onchange = () => { sortieSel.roles[x.dataset.u] = x.value; renderSortie(); });
  $$('#sortie input[data-n]').forEach(x => x.onchange = () => { sortieSel.naked[x.dataset.n] = x.checked; });
  $('#buy-troop').onclick = () => { const r = C.buyTroops(); if (r.err) toast(r.err, true); else { save(); render(); } };
  $('#go-sortie').onclick = () => { const ps = pool.filter(u => sortieSel.roles[u.u]).map(u => ({ u, role: sortieSel.roles[u.u], naked: !!sortieSel.naked[u.u] })); const r = C.sortie(R.id, ps); if (!r.err) sortieSel.roles = {}; run(r); };
}
function renderCastle() {
  const s = st(), dp = C.dunPower(), m = C.mine(), d = C.demonPower(), rk = C.rankOf(dp), mx = Math.max(m, d);
  $('#castle').innerHTML = `<div class="bar"><h2>마왕성</h2><span class="sub">언제든 도전할 수 있다. 이기면 간수장이 던전의 주인이 된다.</span></div>
  <div class="ladder">${C.CFG.rank.map(([k, v]) => `<div class="${k === rk ? 'now' : dp >= v ? 'done' : ''}"><b>${k}</b><small>${fmt(v)}</small></div>`).join('')}</div>
  <div class="castle-wrap"><div class="castle-l"><div class="vsbox"><div><span>간수장</span><b>${fmt(m)}</b><i class="pbar d"><i style="width:${m / mx * 100}%"></i></i><small>Lv${s.lv} · 장비 ${s.equip} · 병력 ${s.army} · 엔트리 ${C.entries().length}명</small></div>
  <div><span>마왕</span><b>${fmt(d)}</b><i class="pbar m"><i style="width:${d / mx * 100}%"></i></i><small>= 마왕군(던전 전력). 먹일수록 강해진다</small></div>
  <div><span>의심</span><b>${Math.round(s.sus)}</b><i class="pbar s"><i style="width:${s.sus}%"></i></i><small>간수장이 마왕의 ${Math.round(C.CFG.sus.from * 100)}%를 넘으면 쌓인다. 100이면 즉시 마왕전. 먹이면 내려간다</small></div></div>
  <div class="entry">${C.entries().map(u => `<img src="${C.img(u)}" title="${u.name}">`).join('') || '<small>엔트리 없음</small>'}</div>
  <div class="castle-btns"><button id="btn-secret">협회 정보를 마왕에게 알린다 <small>보유 ${s.secrets || 0} · 의심 −${C.CFG.pact.repSus} · 이번 달 토벌대 −${Math.round(C.CFG.pact.repCut * 100)}% · 협회 관계 −${C.CFG.pact.repRel}</small></button><button id="btn-drink">간수장이 엑기스를 마신다 <small>Lv${s.lv} · 보유 ${s.essence}</small></button>
  ${s.over ? `<button id="btn-new" class="primary">처음부터 <small>${({ true: '진엔딩', lose: '패배', free: '해방', doom: '인류 멸망', trial: '체험판 끝' })[s.over]}</small></button>` : '<button id="btn-castle" class="primary danger">마왕성에 도전</button>'}</div></div><div class="castle-r"><img src="cg/_npc/${s.sus >= 60 ? 'N01b_demon_beast' : 'N01a_demon_lord'}.webp" onerror="this.style.display='none'"><div class="cr-t"><b>마왕</b><span>${s.sus >= 60 ? '……짐의 입에 들어와야 할 것이 어디로 사라지고 있지?' : '간수장. 감옥 고기는 살쪘느냐.'}</span></div></div></div></div>`;
  $('#btn-drink').onclick = () => run(C.heroDrink());
  $('#btn-secret').onclick = () => run(C.reportSecret());
  const b = $('#btn-castle'); if (b) b.onclick = () => { if (confirmTwice(b)) run({ lines: C.castle() }); };
  const n = $('#btn-new'); if (n) n.onclick = start;
}
function confirmTwice(b) { if (b.dataset.armed) return true; b.dataset.armed = 1; b.innerHTML = '한 번 더 누르면 출격'; setTimeout(() => { delete b.dataset.armed; render(); }, 2500); return false; }

// ── 詳細シート
function openSheet(u) {
  setTimeout(() => tutEv('sheet'), 0);
  if (!u) return; cur = u;
  const h = H(u), s = st(), inDorm = s.dorm.includes(u), G = C.CFG.grade[u.g];
  const tiles = side => {
    if (side === 'grow') return [
      inDorm ? '' : Object.entries(C.CFG.meal).map(([k, m]) => { const has = (h.cg.feeding || []).includes(m.code); return `<button class="tile meal ${(u.meal || 'dog') === k ? 'on' : ''}" data-a="meal:${k}">${has ? `<img src="${C.img(u, m.code)}" loading="lazy">` : `<span class="noimg">${m.ko[0]}</span>`}<div class="t-l"><b>급식: ${m.ko}${(u.meal || 'dog') === k ? ' ✔' : ''}</b><small>하루 ${m.cost}G · 체력+${m.hp}</small></div></button>`; }).join(''),
      !C.CFG.dormOn ? '' : inDorm ? tile('gift', '선물', `호감도+10 · 100G`, ['gift', 'fullmoon']) : tile('dorm', '숙소에 들이기', '호감도가 열림 · 엔트리', ['gift']),
      tile('train', '조교', `체력−20 · 내구도−${C.CFG.dur.train} · 힘↑`), tile('ess', '엑기스 먹이기', `품↑ (보유 ${s.essence})`),
      u.generic ? '' : tile('ench', '인챈트', '네임드 10명 이상 · 초월로'),
      !C.CFG.dormOn ? '' : inDorm ? tile('entry', u.entry ? '예비로 돌리기' : '엔트리에 넣기', u.entry ? '마왕성에 안 나감' : `엔트리 ${C.entries().length}/${C.CFG.jail.entry}`) : '',
      !C.CFG.dormOn ? '' : inDorm ? tile('out', '감옥으로 돌려보내기', '즉시 정신 붕괴', null, 'warn') : ''].join('');
    return C.EXITS.filter(e => e.side === side || (side === 'D' && e.side === 'M')).map(e => { const why = C.canExit(u, e), F = C.FAC[e.fac], c = s.coop[e.fac]; return tile('x:' + e.id, e.label, `${F.boss}${c !== undefined ? ' · 협력도' + Math.round(c) : ''}${e.id !== 'meat' && e.id !== 'dispose' ? ` · 시세 ×${C.amk(e.id).toFixed(2)}` : ''}　${e.note}${C.CFG.demand[e.id] ? ` · 이번 달 남은 수요 ${C.demandLeft(e.id)}/${C.CFG.demand[e.id]}` : ''}`, C.sceneGenres(e).length ? C.sceneGenres(e) : e.genres, why ? 'lock' : '', why); }).join('');
  };
  const tile = (id, label, note, genres, cls, why) => {
    const g = (genres || []).find(x => h.cg[x]), th = g ? C.img(u, h.cg[g][0]) : '', n = genres ? C.unseenIn(u, genres) : 0;
    return `<button class="tile ${cls || ''}" data-a="${id}">${th ? `<img src="${th}" loading="lazy">` : `<span class="noimg">${label[0]}</span>`}${n && !why ? `<em class="new">NEW ${n}</em>` : ''}<div class="t-l"><b>${label}</b><small>${why || note}</small></div></button>`;
  };
  $('#panel-in').innerHTML = `<button class="x" data-a="close">✕</button>
  <div class="s-left"><div class="port L-${h.license}"><img src="${C.img(u)}"><div class="badge-card"><span>${LIC[h.license]}증</span><b>${G.rank}</b></div></div>${hexagon(u)}</div>
  <div class="s-right">
    <div class="s-head"><h2>${u.name}</h2><span class="tag L-${h.license}">${G.ja}</span>${inDorm ? '<span class="tag dorm">숙소</span>' : ''}${u.broken ? '<span class="tag brk">정신 붕괴</span>' : ''}</div>
    <p class="quote">「${S.arrive[u.id] || (u.g === 'orange' ? S.arrive._orange : S.arrive._red)}」</p>
    <div class="chips"><span>전력 <b>${fmt(C.powerOf(u))}</b></span><span>체력 <b>${u.hp}</b></span><span>내구도 <b>${u.dur ?? 100}</b></span><span>호감 <b>${u.love}</b></span><span>조교 <b>${u.train.toFixed(1)}</b></span><span>구멍 <b>${h.hole}</b></span><span>고기 <b>${fmt(G.meat * s.market[u.g])}G</b></span></div>
    <div class="stabs">${SIDES.map(([k, j]) => `<button data-s="${k}" class="${sideTab === k ? 'on' : ''} s-${k}">${j}</button>`).join('')}</div>
    <p class="snote">${SIDE_NOTE[sideTab] || ''}</p>
    <div class="tiles">${tiles(sideTab)}</div>
  </div>`;
  $('#panel').classList.remove('hide');
  $$('.stabs button').forEach(b => b.onclick = () => { sideTab = b.dataset.s; openSheet(u); });
  $$('#panel-in [data-a]').forEach(b => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'close') return closeSheet();
    if (b.classList.contains('lock')) return toast(b.querySelector('small').textContent, true);
    if (a.startsWith('meal:')) { if ((u.meal || 'dog') === a.slice(5)) return; const r = C.setMeal(u, a.slice(5)); save(); closeSheet(); render(); return play(r.lines); }
    if (a.startsWith('x:')) { if (st().dorm.includes(u) && !b.dataset.armed) { b.dataset.armed = 1; b.querySelector('small').textContent = '숙소의 아이입니다. 한 번 더 누르면 내보냄'; return; } if (a === 'x:meat') return meatChoice(u); return run(C.act(u, a.slice(2))); }
    const r = { gift: () => C.gift(u), dorm: () => { const r = C.dormIn(u); if (r.full) { swapChoice(u); return {}; } return r; }, train: () => C.train(u), ess: () => C.feedEssence(u), ench: () => C.enchant(u), out: () => C.dormOut(u), entry: () => C.setEntry(u) }[a]();
    if (r && r.err) return toast(r.err, true);
    save(); if (r && r.lines) { closeSheet(); play(r.lines); } else { render(); openSheet(u); }
  });
}
function closeSheet() { $('#panel').classList.add('hide'); }
$('#panel').onclick = e => { if (e.target.id === 'panel') closeSheet(); };

// ── ナビ・進行
$$('#nav button').forEach(b => b.onclick = () => { $$('#nav button').forEach(x => x.classList.toggle('on', x === b)); $$('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + b.dataset.tab)); window.scrollTo(0, 0); tip(b.dataset.tab); tutEv('tab:' + b.dataset.tab); });
$('#btn-next').onclick = () => { if (st().over) return; const done = (st().goals || []).filter(g => g.done).length, ev = C.nextDay(); save(); const b = st().bill;
  if (b && !st().over) toastBig(`<b>${b.day}일째 정산</b><span>벌이 <em class="${b.earned >= 0 ? 'p' : 'm'}">${b.earned >= 0 ? '+' : ''}${b.earned}G</em> · 유지비 <em class="m">−${b.upkeep}G</em> · 급식 <em class="m">−${b.meal}G</em></span><span>마왕군 +${b.dpUp} · 목표 ${done}/3 · 감옥 ${b.jail}/${b.cap}</span><span>소지금 ◆${b.gold.toLocaleString()}</span>`);
  play(ev); };
function toastBig(h) { const d = document.createElement('div'); d.className = 'bill'; d.innerHTML = h; document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3800); }
$('#btn-skip').onclick = () => { if (st().over) return; const ev = C.skipToEvent(30); save(); play(ev); };
function start() { localStorage.removeItem(SAVE); localStorage.removeItem(TIPKEY); $('#title').classList.add('hide'); const lines = C.newGame(); save(); render(); play(lines); }
function sysMenu(mode) { // mode: menu / save / load / cfg
  const box = $('#sys .sys-in'), inGame = $('#title').classList.contains('hide');
  const slots = act => SLOTS.filter(k => act === 'load' || k !== 'auto').map(k => `<button class="slot-b" data-${act}="${k}"><b>${k === 'auto' ? '자동' : '슬롯 ' + k}</b><small>${slotInfo(k) || '― 빈칸 ―'}</small></button>`).join('');
  box.innerHTML = `<button class="x" data-c="close">✕</button>` + ({
    menu: `<h2>메뉴</h2><div class="sys-m"><button data-m="save">저장</button><button data-m="load">불러오기</button><button data-m="cfg">설정</button><button data-m="title">타이틀로</button></div>`,
    save: `<h2>저장</h2>${slots('save')}`, load: `<h2>불러오기</h2>${slots('load')}`,
    cfg: `<h2>설정</h2><label>글자 속도<input type="range" id="o-speed" min="0" max="80" step="5" value="${80 - opt.speed}"></label><label>AUTO  대기 시간<input type="range" id="o-auto" min="600" max="4000" step="200" value="${opt.auto}"></label><p class="snote">글자는 오른쪽일수록 빠름(끝=바로 표시) / AUTO 는 오른쪽일수록 느림</p>`,
  })[mode];
  $('#sys').classList.remove('hide');
  box.querySelector('[data-c=close]').onclick = () => $('#sys').classList.add('hide');
  box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'title') { $('#sys').classList.add('hide'); $('#title').classList.remove('hide'); return; } sysMenu(m); });
  box.querySelectorAll('[data-save]').forEach(b => b.onclick = () => { localStorage.setItem(slotKey(b.dataset.save), JSON.stringify(st())); toast('저장했습니다'); sysMenu('save'); });
  box.querySelectorAll('[data-load]').forEach(b => b.onclick = () => { const v = localStorage.getItem(slotKey(b.dataset.load)); if (!v) return toast('빈 슬롯', true); C.st = JSON.parse(v); save(); $('#sys').classList.add('hide'); $('#title').classList.add('hide'); render(); toast('불러왔습니다'); });
  const sp = box.querySelector('#o-speed'); if (sp) { sp.oninput = () => { opt.speed = 80 - +sp.value; saveOpt(); }; box.querySelector('#o-auto').oninput = e => { opt.auto = +e.target.value; saveOpt(); }; }
}
$('#btn-menu').onclick = () => sysMenu('menu');
$$('#title [data-t]').forEach(b => b.onclick = () => {
  const t = b.dataset.t;
  if (t === 'new') return start();
  if (t === 'cont') { if (!load()) return toast('저장 데이터가 없다', true); $('#title').classList.add('hide'); render(); return; }
  if (t === 'dex') { if (!load()) C.newGame(); $('#title').classList.add('hide'); render(); $('#nav [data-tab="dex"]').click(); return; }
  sysMenu(t);
});
$('#title [data-t=cont]').disabled = !localStorage.getItem(SAVE);
if (load()) render();
window.UI = { render, play };

// ── 첫 의뢰 따라 하기 안내 ──
const TUT = [
  // 1일째: 첫 의뢰
  { t: '【1일째】 먼저 「의뢰」 탭을 눌러 들어온 의뢰를 확인합시다.', el: '#nav [data-tab="news"]', on: 'tab:news' },
  { t: '고블린 요리장이 「범용 2명을 조리하거나 먹이로」를 원합니다. 「시설」 탭으로 갑시다.', el: '#nav [data-tab="fac"]', on: 'tab:fac' },
  { t: '주방·술도가의 「조리해서 마왕·마물에게 먹인다」를 누릅니다.', el: '#fac [data-ex="cook"]', on: 'picker:cook' },
  { t: '감옥의 범용(빨간 헌터증) 아이를 한 명 고르세요. 고르면 조리 장면이 나옵니다.', el: '#panel-in .pk[data-g="1"]:not(.lock)', done: s => s.q.eat >= 1 },
  { t: '한 명 더 필요합니다. 주방의 「조리해서…」 → 아이 고르기를 한 번 더.', el: () => $('#panel:not(.hide)') ? '#panel-in .pk[data-g="1"]:not(.lock)' : $('#tab-fac.on') ? '#fac [data-ex="cook"]' : '#nav [data-tab="fac"]', done: s => s.q.eat >= 2 },
  { t: '의뢰 달성! 보상(엑기스)을 받았고, 먹인 만큼 위쪽 「마왕군」 수치가 올랐습니다. 하루에 몇 번이든 행동할 수 있고, 다 했으면 「다음 날로」.', el: '#btn-next', done: s => s.day > 1 },
  // 2일째: 감옥 관리
  { t: '【2일째】 급식. 「감옥」 탭으로 갑시다.', el: '#nav [data-tab="jail"]', on: 'tab:jail' },
  { t: '급식은 한 명씩 정합니다. 맨 앞의 사쿠라 카드를 눌러 보세요.', el: '#jail-grid .lic', on: 'sheet' },
  { t: '「급식: 일반식」을 눌러 사쿠라만 일반식으로 바꿔 보세요. 체력이 많이 차지만 하루 4G. 개밥은 1G, 오크똥은 공짜지만 거의 안 찹니다. 감옥 카드 그림도 먹는 밥으로 바뀝니다.', el: '#panel-in [data-a="meal:normal"]', done: s => s.jail.some(u => u.meal === 'normal') },
  { t: '이번엔 범용 아이 하나를 눌러 「급식: 오크똥」. 아낄 아이는 일반식, 소모품은 오크똥. 이렇게 한 명씩 나눠 먹입니다.', el: () => $('#panel:not(.hide)') ? '#panel-in [data-a="meal:orc"]' : '#jail-grid .lic:nth-child(2)', done: s => s.jail.some(u => u.generic && u.meal === 'orc') },
  { t: '감옥은 칸(재고 n/20)이 있고 사람 수만큼 유지비가 듭니다. 넘치면 손해. 「다음 날로」.', el: '#btn-next', done: s => s.day > 2 },
  // 3일째: 돈
  { t: '【3일째】 돈 벌기. 시설 → 도축장·처형장의 「도축해서 고기로 출하」.', el: () => $('#panel:not(.hide)') ? '#panel-in .pk[data-g="1"]:not(.lock)' : $('#tab-fac.on') ? '#fac [data-ex="meat"]' : '#nav [data-tab="fac"]', on: 'picker:meat' },
  { t: '범용 아이 하나를 고릅니다. 고기 시세는 팔수록 떨어지고, 한 달에 6명까지만 받아 줍니다.', el: '#panel-in .pk[data-g="1"]:not(.lock)', done: s => s.q.meat >= 1 || (s.kprep || []).some(k => k.dest === 'meat') || !$('#mg').classList.contains('hide') },
  { t: '넘기기 전 처리를 고릅니다. 물 먹이면 무게가 늘어 값이 오르지만 도축장이 눈치채 관계가 나빠집니다. 「관장시키기」가 무난합니다.', el: '#mg [data-pre="enema"]', done: s => s.q.meat >= 1 || (s.kprep || []).some(k => k.dest === 'meat') },
  { t: '도축장 카드에 「손질 중」이 생겼습니다. 관장·구토를 누를수록 고기값이 오릅니다(누르는 동안 초록 칸에서 떼기). 다 하면 「목 긋기」.', el: '#fac .kp [data-kp]', done: s => s.q.meat >= 1 },
  { t: '팔면 돈은 들어오지만 마왕군은 안 오릅니다. 돈·마왕군·협회, 셋의 균형이 이 게임입니다. 「다음 날로」.', el: '#btn-next', done: s => s.day > 3 },
  // 4일째: 협회
  { t: '【4일째】 협회 사자가 왔다가 오크와 분쇄기로 끝났습니다. 협회와의 밀약은 다음 달 오는 두 번째 사자부터 고를 수 있습니다. 밀약을 맺으면 경매·반납 같은 돈 되는 판로가 열리지만, 협회에 넘길 때마다 마왕의 의심이 쌓입니다.', el: '#h-quota', btn: '알겠다' },
  { t: '「다음 날로」.', el: '#btn-next', done: s => s.day > 4 },
  // 5일째: 상세·마왕성
  { t: '【5일째】 히로인 상세. 「감옥」 탭에서 맨 앞 카드를 눌러 보세요.', el: () => $('#tab-jail.on') ? '#jail-grid .lic' : '#nav [data-tab="jail"]', on: 'sheet' },
  { t: '품·체력·내구도를 확인하세요. 대여·조교를 하면 내구도가 줄고, 0이 되면 네펜데스에 버려집니다. 위쪽 탭(육성·던전 시설·협회·브로커)에서 여기서 바로 보낼 곳을 고를 수도 있습니다.', el: '.stabs', btn: '알겠다' },
  { t: '「마왕성」 탭으로 가 봅시다.', el: () => $('#panel:not(.hide)') ? '#panel-in [data-a="close"]' : '#nav [data-tab="castle"]', on: 'tab:castle' },
  { t: '간수장의 힘이 마왕보다 크면 마왕을 쓰러뜨리고 던전의 주인이 됩니다. 하지만 마왕 몰래 힘을 모으다 의심이 100이 되면 바로 불려 갑니다. 먹일수록 의심은 줄지만 마왕도 강해집니다.', el: '.vsbox', btn: '알겠다' },
  { t: '「다음 날로」.', el: '#btn-next', done: s => s.day > 5 },
  // 6일째: 마왕군
  { t: '【6일째】 마왕군 키우기. 시설 → 마물 둥지의 「마물 먹이·낚시 미끼」.', el: () => $('#panel:not(.hide)') ? '#panel-in .pk[data-g="1"]:not(.lock)' : $('#tab-fac.on') ? '#fac [data-ex="feed"]' : '#nav [data-tab="fac"]', on: 'picker:feed' },
  { t: '범용 아이 하나를 고릅니다.', el: '#panel-in .pk[data-g="1"]:not(.lock)', done: s => s.q.eat >= 3 },
  { t: '위쪽 막대 왼쪽이 마왕군, 오른쪽이 토벌대입니다. 30일째에 토벌대가 옵니다. 마왕군이 지면 감옥이 공략됩니다. 「다음 날로」.', el: '#btn-next', done: s => s.day > 6 },
  // 7일째: 혼자 하기
  { t: '【7일째】 정기 약탈로 새 아이들이 감옥에 들어왔습니다. 8일째부터는 시설장들이 직접 의뢰를 냅니다. 할 일이 없으면 「다음 사건까지」로 다음 의뢰·사건이 생기는 날까지 건너뛸 수 있습니다.', el: '#btn-skip', btn: '이제 혼자 해 본다' },
];
function tutEv(e) { const s = C.st; if (!s || s.tut >= TUT.length) return; if (TUT[s.tut].on === e) { s.tut++; save(); } setTimeout(tutTick, 30); }
function tutTick() {
  const s = C.st; document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl'));
  let box = document.getElementById('tut'); if (!box) { box = document.createElement('div'); box.id = 'tut'; document.body.appendChild(box); }
  if (!s || s.over || s.tut >= TUT.length || !$('#title').classList.contains('hide') || !$('#viewer').classList.contains('hide')) { box.classList.add('hide'); return; }
  if (s.day > 8) { s.tut = TUT.length; save(); box.classList.add('hide'); return; }
  let st0 = TUT[s.tut]; while (st0 && st0.done && st0.done(s)) { s.tut++; save(); st0 = TUT[s.tut]; }
  if (!st0) { box.classList.add('hide'); return; }
  const sel = typeof st0.el === 'function' ? st0.el() : st0.el, target = sel ? document.querySelector(sel) : null;
  if (target) { target.classList.add('tut-hl'); target.scrollIntoView({ block: 'nearest' }); }
  box.innerHTML = `<div class="tut-in"><b>첫 주 안내 · ${s.day}일째 · ${Math.min(s.tut + 1, TUT.length)}/${TUT.length}</b><p>${st0.t.replace(/\n/g, '<br>')}</p><div class="tut-b">${st0.btn ? `<button data-tut="next">${st0.btn}</button>` : '<button data-tut="next" class="ghost">이 단계 넘기기</button>'}<button data-tut="off" class="ghost">안내 끄기</button></div></div>`;
  box.classList.remove('hide');
  box.querySelectorAll('[data-tut]').forEach(b => b.onclick = () => { s.tut = b.dataset.tut === 'off' ? TUT.length : s.tut + 1; save(); tutTick(); });
}
function renderGoals() { const s = st(); if (!s || !s.goals) { $('#goals').innerHTML = ''; return; }
  for (const g of C.checkGoals()) toast(`${g.all ? '★ ' : '✔ '}${g.text}  ${g.rw.gold ? '+' + g.rw.gold + 'G ' : ''}${g.rw.essence ? '엑기스+' + g.rw.essence : ''}`);
  $('#goals').innerHTML = `<span class="gl-t">오늘의 목표</span>` + s.goals.map(g => { const p = Math.max(0, Math.min(1, C.goalProg(g) / g.n)); return `<span class="gl ${g.done ? 'done' : ''}"><b>${g.done ? '✔ ' : ''}${g.text}</b><i><i style="width:${p * 100}%"></i></i><small>${g.rw.gold ? '+' + g.rw.gold + 'G' : ''}${g.rw.essence ? ' 엑기스+' + g.rw.essence : ''}</small></span>`; }).join('') + `<span class="gl-all">${s.goals.every(g => g.done) ? '★ 전부 달성' : '전부 달성 시 +150G · 엑기스+1'}</span>`; }
{ const _r = render; render = function () { _r.apply(this, arguments); renderGoals(); tutTick(); }; }
setInterval(tutTick, 700);

// ── 손질 미니게임: 누르고 있으면 차오르고, 초록 구간에서 떼면 완벽 ──
const MG_TXT = { enema: ['관장', '누르고 있으면 물이 들어간다. 배가 터지기 직전(초록)에서 손을 떼라. 끝까지 넣으면 죽는다'], vomit: ['구토', '누르고 있으면 위에 물이 찬다. 가득 찬 순간(초록)에 떼면 배를 눌러 토하게 한다. 끝까지 넣으면 죽는다'], wash: ['씻기기', '누르고 있으면 솔질이 쌓인다. 살이 붉어지기 직전(초록)에 떼라'], dry: ['말리기', '누르고 있으면 물기가 빠진다. 너무 마르기 전(초록)에 떼라'] };
function miniGame(k, cb) {
  const P = C.CFG.prep[k.step], [nm, how] = MG_TXT[P.k] || [P.ko, '초록 구간에서 떼라'], lo = 0.55 + Math.random() * 0.25, hi = lo + 0.12, box = $('#mg');
  const pc = P.codes.find(c => Object.values(H(k.u).cg).some(a => a.includes(c)));
  box.innerHTML = `<div class="mg-in"><img src="${pc ? C.img(k.u, pc) : C.jailImg(k.u)}"><div class="mg-r"><h3>${k.u.name} · ${nm}</h3><p>${how}</p><div class="mg-bar"><i class="zone" style="left:${lo * 100}%;width:${(hi - lo) * 100}%"></i><i class="fill"></i></div><button class="mg-hold">누르고 있기</button><small>스페이스 키도 됩니다</small><div class="mg-res"></div></div></div>`;
  box.classList.remove('hide');
  let v = 0, t = null, over = false; const fill = box.querySelector('.fill'), btn = box.querySelector('.mg-hold');
  const start = e => { if (over || t) return; e && e.preventDefault(); t = setInterval(() => { v = Math.min(1.05, v + 0.009 + v * 0.008); fill.style.width = Math.min(100, v * 100) + '%'; if (v >= 1.05) end(true); }, 16); };
  const end = burst => { if (over || !t) return; over = true; clearInterval(t); const deadly = burst === true && (P.k === 'enema' || P.k === 'vomit'); const g = deadly ? -1 : v >= lo && v <= hi ? 2 : (v >= lo - 0.1 && v <= hi + 0.06 ? 1 : 0);
    box.querySelector('.mg-res').innerHTML = g < 0 ? `<b class="g0">절명</b><span>너무 넣었다. 고기값 ×${C.CFG.prepMul.burst}</span>` : `<b class="g${g}">${['실패', '좋음', '완벽'][g]}</b><span>고기값 ${['−0.05', '+0.02', '+0.05'][g]}</span>`; if (g < 0) box.querySelector('.mg-in').classList.add('burst');
    document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); setTimeout(() => { box.classList.add('hide'); cb(g); }, 900); };
  const kd = e => { if (e.code === 'Space') { e.preventDefault(); start(); } }, ku = e => { if (e.code === 'Space') end(); };
  btn.onpointerdown = start; btn.onpointerup = end; btn.onpointerleave = end; document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
}

// 도축 출하 전 처리 고르기
function meatChoice(u) {
  const box = $('#mg'), G = C.CFG.grade[u.g], base = Math.round(G.meat * st().market[u.g] * C.coopMul('slaughter'));
  box.innerHTML = `<div class="mg-in"><img src="${C.jailImg(u)}"><div class="mg-r"><h3>${u.name} · 도축 출하</h3><p>오크 도축장은 무게로 값을 매긴다. 넘기기 전에 어떻게 할까? (그다음 도축장에서 관장·구토 → 목 긋기·피 빼기를 한 단계씩)</p>
    ${Object.entries(C.CFG.meatPre).filter(([k, m]) => !m.hide).map(([k, m]) => `<button class="mp" data-pre="${k}"><b>${m.ko}</b><small>고기값 약 ${Math.round(base * m.mul)}G${m.coop ? ` · 도축장 협력도 ${m.coop > 0 ? '+' : ''}${m.coop}` : ''}</small></button>`).join('')}
    <button class="mp ghost" data-pre="x">그만두기</button></div></div>`;
  box.classList.remove('hide'); tutEv('mg');
  box.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { box.classList.add('hide'); if (b.dataset.pre !== 'x') run(C.act(u, 'meat', { pre: b.dataset.pre })); tutEv('mg'); });
}

// 숙소가 꽉 찼을 때: 누구를 버릴지 → 어떻게 버릴지
function swapChoice(nu) {
  const box = $('#mg'), d = st().dorm;
  box.innerHTML = `<div class="mg-in sw"><div class="mg-r"><h3>숙소가 꽉 찼다 · ${nu.name}을(를) 들이려면</h3><p>한 명을 내보내야 한다. 「보관」은 없다. 누구를 버릴까?</p>
    <div class="sw-g">${d.map(u => `<button class="sw-u" data-old="${u.u}"><img src="${C.img(u)}"><b>${u.name}</b><small>♥${u.love}${u.entry ? ' · 엔트리' : ''}</small></button>`).join('')}</div><button class="mp ghost" data-x="1">그만두기</button></div></div>`;
  box.classList.remove('hide');
  box.querySelector('[data-x]').onclick = () => box.classList.add('hide');
  box.querySelectorAll('[data-old]').forEach(b => b.onclick = () => { const old = d.find(x => x.u == b.dataset.old);
    box.innerHTML = `<div class="mg-in"><img src="${C.img(old)}"><div class="mg-r"><h3>${old.name}을(를) 어디로</h3><p>평상복 차림으로 웃고 있다. 문이 열리고 마수들이 들어온다.</p>
      <button class="mp" data-how="jail"><b>A. 감옥에 던져 넣기</b><small>그 자리에서 정신 붕괴 · 감옥 재고로 남는다</small></button>
      <button class="mp" data-how="meat"><b>B. M자로 묶어 식육 공장으로</b><small>도축 출하 · 고기값</small></button>
      ${old.generic ? '<button class="mp" data-how="hang"><b>C. 교수형</b><small>범용만</small></button>' : ''}<button class="mp ghost" data-how="x">그만두기</button></div></div>`;
    box.querySelectorAll('[data-how]').forEach(c => c.onclick = () => { box.classList.add('hide'); if (c.dataset.how !== 'x') run(C.dormSwap(nu, old, c.dataset.how)); }); });
}
