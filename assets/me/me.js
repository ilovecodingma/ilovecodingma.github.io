// 루리의 줍줍 「내 공간」(/me/) — 가입 혜택을 한곳에: 찜·응모 기록·마감 알림·자격 프로필·청약 가점·문구 진단 기록 (2026-10-17)
// 공모전·청약·지원금·경품 공통 (item id: c:<공모전> / a:<청약> / e:<경품>)
(function () {
  const M = document.getElementById('me'), J = window.JUP; if (!M || !J) return;
  const esc = J.esc, today = (() => { const n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); })();
  const left = e => { if (!e) return null; const p = e.split('-'); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5) - today; };
  const link = id => id.startsWith('c:') ? `/c/${id.slice(2)}/` : id.startsWith('a:') ? `/a/${id.slice(2)}/` : '#';
  const gjHTML = () => `<section class="me-sec" id="gajum"><h2>🏠 청약 가점 계산기 <small>84점 만점</small></h2><div class="me-gj">
<label>무주택 기간 <select data-g="h">${['1년 미만', ...Array.from({ length: 14 }, (_, i) => `${i + 1}년 이상`), '15년 이상'].map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>
<label>부양가족 수 <select data-g="f">${['0명', '1명', '2명', '3명', '4명', '5명', '6명 이상'].map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>
<label>청약통장 가입 기간 <select data-g="b">${['6개월 미만', '6개월~1년', ...Array.from({ length: 14 }, (_, i) => `${i + 1}년 이상`), '15년 이상'].map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label></div>
<div class="me-gjr"><b class="me-gs">0점</b><span class="me-gd"></span></div><p class="note">무주택 2점×기간(최대 32) + 부양가족 5점×(인원+1)(최대 35) + 통장 기간(최대 17). 실제 판정은 청약홈 기준입니다.</p></section>`;
  function gajum(P, save) {
    const g = { h: +(P.gh || 0), f: +(P.gf || 0), b: +(P.gb || 0) };
    M.querySelectorAll('[data-g]').forEach(s => { s.value = g[s.dataset.g]; s.onchange = () => { g[s.dataset.g] = +s.value; calc(true); }; });
    function calc(store) {
      const H = g.h === 0 ? 2 : Math.min(32, 2 * (g.h + 1)), F = Math.min(35, 5 * (g.f + 1)), B = Math.min(17, g.b + 1), S = H + F + B;
      M.querySelector('.me-gs').textContent = S + '점';
      M.querySelector('.me-gd').textContent = `무주택 ${H} · 부양가족 ${F} · 통장 ${B} — ${S >= 60 ? '수도권 인기 단지도 지원해 볼 수 있습니다' : S >= 45 ? '지방 단지 일반공급에 유리합니다' : '추첨제와 특별공급을 함께 살펴보세요'}`;
      if (store && save) save({ gh: String(g.h), gf: String(g.f), gb: String(g.b), gajum: String(S) });
    }
    calc(false);
  }
  const STATE = { '': '찜', applied: '✅ 냈다', won: '🏆 당첨', lost: '😢 아쉬움' };
  if (!J.st.t) {
    M.innerHTML = `<section class="me-hero" style="display:block"><h1>마이페이지</h1><p class="note">가입하면 시험 목표와 할 일, 저장한 공고, 푼 문제 기록을 저장하고 마감 알림을 메일로 받을 수 있습니다.</p>
<button class="btn2 me-join">로그인 또는 가입</button></section>` + gjHTML();
    gajum({}, null);
    M.querySelector('.me-join').onclick = () => J.authModal(() => location.reload()); return;
  }
  M.innerHTML = '<p class="note">불러오는 중…</p>';
  Promise.all([J.api('/api/items').catch(() => ({ items: [] })), J.api('/api/me').catch(() => ({})), fetch('/assets/app/jam.json?v=1').then(r => r.json()).catch(() => ({ fams: [], fields: [] }))]).then(([it, me, CAT]) => {
    const items = it.items || [], P = me.prefs || {};
    const save = data => J.api('/api/prefs', { method: 'POST', body: { data: { ...P, ...data } } }).then(() => Object.assign(P, data));
    const lab = (() => { try { return JSON.parse(localStorage.getItem('jupjup_lab') || '[]'); } catch { return []; } })();
    const soon = items.filter(x => x.fav && x.state === '' && (left(x.end) ?? 99) >= 0).sort((a, b) => (left(a.end) ?? 999) - (left(b.end) ?? 999));
    const rec = items.filter(x => x.state), won = rec.filter(x => x.state === 'won').length;
    M.innerHTML = `<section class="me-top" style="display:block"><h1>${esc(me.nick || J.st.n)}의 공간</h1></section>
<section class="me-sec"><h2>🔔 마감 알림</h2><label class="me-sw"><input type="checkbox" class="me-alert" ${P.alert === '1' ? 'checked' : ''}> 저장한 것 마감 3일 전·당일에 메일 받기</label>
<p class="note">받는 곳: ${esc(me.email || P.ml || '받을 주소가 없습니다')} · 매일 아침 8시 · 언제든 끌 수 있습니다</p></section>
<section class="me-sec" id="topics"><h2>📬 받을 소식</h2><p class="note">고른 시험과 분야의 소식만 메일로 보냅니다. 휴대폰 알림은 <a href="/app/">앱</a>에서 켭니다.</p>
<label class="me-sw"><input type="checkbox" class="me-xm" ${P.xm === '1' ? 'checked' : ''}> <b>메일로 받기</b> <small>언제든 끌 수 있습니다</small></label>
<label class="me-sw"><b>보내는 때</b> <select class="me-xf"><option value="d" ${P.xf !== 'w' ? 'selected' : ''}>매일 아침</option><option value="w" ${P.xf === 'w' ? 'selected' : ''}>월요일에 한 번</option></select></label>
<p class="note"><b>시험</b></p><div class="me-tp">${(CAT.fams || []).map(f => `<label class="me-sw"><input type="checkbox" data-ex="${f.k}" ${String(P.exams || '').split(',').includes(f.k) ? 'checked' : ''}> <b>${esc(f.n)}</b> <small>${f.nx ? '다음 일정 ' + f.nx.slice(5).replace('-', '.') : '문제 ' + f.q}</small></label>`).join('')}</div>
<p class="note"><b>분야</b></p><div class="me-tp">${(CAT.fields || []).map(f => `<label class="me-sw"><input type="checkbox" data-sd="${f.k}" ${String(P.sdt || '').split(',').includes(f.k) ? 'checked' : ''}> <b>${esc(f.n)}</b></label>`).join('')}</div>
<p class="note me-tpn">받는 곳: ${esc(me.email || P.ml || '받을 주소가 없습니다')}</p></section>
<section class="me-sec" id="watch" hidden><h2>신청한 소식과 날짜 알림</h2><p class="note">금액이나 일정이 확정되거나 신청 날짜가 다가오면 메일로 보냅니다.</p><div class="me-tp me-wt"></div><p class="note me-wtn"></p></section>${me.email ? '' : `<section class="me-sec" id="mail"><h2>메일 받을 주소</h2><p class="note">카카오 가입에는 이메일이 들어 있지 않습니다. 알림을 받을 주소를 적어 주세요.</p><form class="me-ml"><input type="email" required maxlength="80" autocomplete="email" aria-label="메일 받을 주소" placeholder="이메일" value="${esc(P.ml || '')}" style="min-height:44px;max-width:100%;padding:0 12px;font-size:16px;border:1px solid #9aa6b2;border-radius:4px"> <button type="submit" class="btn2" style="min-height:44px">저장</button></form><p class="note me-mln"></p></section>`}
<section class="me-sec me-ka" hidden><h2>💬 카카오톡으로 마감 알림 받기</h2><label class="me-sw"><input type="checkbox" class="me-kalert"> 저장한 것 마감 3일 전·1일 전에 카카오톡 「나와의 채팅」으로 받기</label>
<p class="note me-kanote">매일 아침 8시 30분 · 켤 때 카카오 「메시지 전송」 동의를 한 번 받습니다 · 끄면 동의도 철회됩니다</p></section>
<section class="me-sec"><h2>⭐ 찜 <small>마감 임박순</small></h2><ul class="me-list">${soon.map(x => row(x)).join('') || '<li class="note">저장한 공고가 없습니다.</li>'}</ul></section>
<section class="me-sec"><h2>📒 응모 기록</h2><ul class="me-list">${rec.map(x => row(x, true)).join('') || '<li class="note">공고 페이지에서 「냈다」를 누르면 여기에 모입니다.</li>'}</ul></section>
<section class="me-sec"><h2>🎯 자격 프로필 <small>추천에서 맞지 않는 공고를 뺍니다</small></h2><div class="me-prof">
<label>나이대 <select data-k="age">${['선택 안 함', '10대', '20대', '30대', '40대', '50대 이상'].map(v => `<option${P.age === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<label>사는 곳 <select data-k="region">${['선택 안 함', '서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'].map(v => `<option${P.region === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<label>신분 <select data-k="role">${['선택 안 함', '초중고 학생', '대학생', '직장인', '구직·프리랜서', '주부', '기타'].map(v => `<option${P.role === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
<label>주택 <select data-k="house">${['선택 안 함', '무주택', '1주택', '다주택'].map(v => `<option${P.house === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div><p class="note me-saved"></p></section>
${gjHTML()}
<section class="me-sec"><h2>🏆 내 문구 진단 기록</h2><ul class="me-list">${lab.map(h => `<li><q>${esc(h.q)}</q> <b>${h.score}점</b> <small>${esc(h.th || '')}</small></li>`).join('') || '<li class="note"><a href="/lab/#diag">수상 연구소</a>에서 문구를 진단하면 여기에 남습니다.</li>'}</ul></section>
<section class="me-sec me-links"><a href="/exam/bank/">📝 문제은행</a><a href="/lab/">🏆 수상 연구소</a><a href="/">💬 상담</a></section>`;
    (function () {   // 2026-11-27 프로필 개편: 활동 기록(28일) 위로, 예전 공모전·청약 기능은 접는다
      var A = {}; try { A = JSON.parse(localStorage.getItem('jam_act') || '{}'); } catch (e) {}
      var D = A.d || {}, cells = '', tot = 0, days = 0, now = new Date();
      for (var i = 27; i >= 0; i--) {
        var x = new Date(now); x.setDate(now.getDate() - i);
        var k = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2), v = D[k], n = 0;
        if (v) { for (var c in v.v) n += v.v[c]; n += (v.p || []).length; }
        if (n) { tot += n; days++; }
        cells += '<i class="hm' + (n === 0 ? 0 : n < 4 ? 1 : n < 10 ? 2 : n < 25 ? 3 : 4) + '" title="' + k + ' · ' + n + '회"></i>';
      }
      var sec = document.createElement('section'); sec.className = 'me-sec me-act';
      sec.innerHTML = '<h2>📅 활동 기록 <small>최근 28일</small></h2><div class="me-hm">' + cells + '</div><p class="note">' + days + '일 활동 · 총 ' + tot + '회. 문제 풀이, 습관 체크인, 읽은 글을 합친 횟수입니다.</p>';
      var tp = M.querySelector('#topics'); if (tp) tp.parentNode.insertBefore(sec, tp);
      var old = document.createElement('details'); old.className = 'me-old'; old.innerHTML = '<summary>공모전·청약 기록 · 마감 알림 (예전 기능)</summary>';
      M.querySelectorAll('.me-sec').forEach(function (e) { if (e.id !== 'topics' && e.id !== 'watch' && e.id !== 'mail' && !e.classList.contains('me-act')) old.appendChild(e); });
      M.appendChild(old);
    })();
    function row(x, rec) {
      const l = left(x.end);
      return `<li data-id="${esc(x.id)}"><a href="${link(x.id)}">${esc(x.title || x.id)}</a><small>${l === null ? '' : l < 0 ? '마감' : l ? 'D-' + l : 'D-DAY'}</small>
<span class="me-st">${rec ? ['applied', 'won', 'lost'].map(s => `<button data-s="${s}" class="${x.state === s ? 'on' : ''}">${STATE[s]}</button>`).join('') : `<button data-s="applied">✅ 냈다</button><button data-unfav>☆ 빼기</button>`}</span></li>`;
    }
    M.querySelectorAll('.me-list [data-s],.me-list [data-unfav]').forEach(b => b.onclick = async () => {
      const id = b.closest('li').dataset.id;
      await J.api('/api/items', { method: 'POST', body: b.dataset.s ? { id, state: b.dataset.s } : { id, fav: 0 } }); location.reload();
    });
    const saveX = () => {
      const ex = [...M.querySelectorAll('[data-ex]:checked')].map(x => x.dataset.ex).slice(0, 20), sd = [...M.querySelectorAll('[data-sd]:checked')].map(x => x.dataset.sd), xm = M.querySelector('.me-xm').checked && (ex.length || sd.length);
      save({ exams: ex.join(','), sdt: sd.join(','), xm: xm ? '1' : '0', xf: M.querySelector('.me-xf').value }).then(() => { M.querySelector('.me-tpn').textContent = xm ? `저장했습니다. 시험 ${ex.length}개·분야 ${sd.length}개를 ${me.email || P.ml || '받을 주소가 없습니다'}로 보냅니다.` : '메일을 보내지 않습니다.'; J.ga && J.ga('jam_mail', { n: ex.length + sd.length }); });
    };
    M.querySelectorAll('[data-ex],[data-sd],.me-xm,.me-xf').forEach(c => c.onchange = saveX);
    const mf = M.querySelector('.me-ml'); if (mf) mf.onsubmit = e => { e.preventDefault(); const v = mf.querySelector('input').value.trim(), n = M.querySelector('.me-mln'); save({ ml: v }).then(() => { n.textContent = '저장했습니다. 이 주소로 보냅니다.'; }).catch(() => { n.textContent = '저장하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.'; }); };
    fetch('/assets/join/watch.json?v=2').then(r => r.json()).then(W => {   // 2026-12-29 가이드 「확정되면 메일로 받기」 신청 확인·해지
      const cur = () => String(P.gw || '').split(',').filter(Boolean), sec = M.querySelector('#watch'), box = sec.querySelector('.me-wt');
      box.innerHTML = W.map(w => `<label class="me-sw"><input type="checkbox" data-gw="${esc(w.k)}" ${cur().includes(w.k) ? 'checked' : ''}> <b>${esc(w.name)}</b> <small>${esc(w.when)}</small></label>`).join('');
      sec.hidden = !W.length;
      box.querySelectorAll('[data-gw]').forEach(c => c.onchange = () => save({ gw: [...box.querySelectorAll('[data-gw]:checked')].map(x => x.dataset.gw).join(',') }).then(() => { sec.querySelector('.me-wtn').textContent = `저장했습니다. ${cur().length}개를 받습니다.`; }));
      if (location.hash === '#watch') sec.scrollIntoView();
    }).catch(() => {});
    M.querySelector('.me-alert').onchange = e => save({ alert: e.target.checked ? '1' : '0' }).then(() => J.ga && J.ga('alert_toggle', { on: e.target.checked }));
    const ka = M.querySelector('.me-ka'), kc = M.querySelector('.me-kalert'), kn = M.querySelector('.me-kanote');
    const kh = (location.hash.match(/kalert=(on|fail)/) || [])[1];
    J.api('/api/kakao/alert').then(r => {
      if (!r.ready) return; ka.hidden = false; kc.checked = !!r.on;
      if (kh) { kn.textContent = kh === 'on' && r.on ? '✅ 켰습니다. 저장한 공고의 마감 3일 전·1일 전 아침 8시 30분에 카카오톡으로 보냅니다.' : '⚠️ 연결하지 못했습니다. 「메시지 전송」 동의를 확인하고 다시 켜 주세요.'; history.replaceState(null, '', location.pathname); }
    }).catch(() => {});
    kc.onchange = () => {
      if (kc.checked) J.api('/api/kakao/alert/start', { method: 'POST', body: {} }).then(r => { location.href = r.url; }).catch(() => { kc.checked = false; });
      else J.api('/api/kakao/alert/off', { method: 'POST', body: {} }).then(() => { kn.textContent = '껐습니다. 카카오 메시지 전송 동의도 철회했습니다.'; J.ga && J.ga('kakao_alert_toggle', { on: false }); });
    };
    M.querySelectorAll('.me-prof select').forEach(s => s.onchange = () => save({ [s.dataset.k]: s.value === '선택 안 함' ? '' : s.value }).then(() => { M.querySelector('.me-saved').textContent = '저장했습니다. 추천에 바로 반영됩니다.'; }));
    gajum(P, save);
  });
})();
