// 루리의 줍줍 커뮤니티 — 공모전별 팀 모집(만들기·신청·수락) + 후기·질문 게시판 (API: Cloudflare Worker, 주소는 <body data-api>)
// 가입은 이메일+비밀번호만. 표시 이름은 가린 이메일.
(function () {
  const API = document.body.dataset.api; if (!API) return;
  const ga = (n, p) => { try { window.gtag && gtag('event', n, p || {}); } catch {} };  // GA4 맞춤 이벤트
  try { const rf = new URLSearchParams(location.search).get('ref'); if (rf && /^[0-9a-f]{8}$/.test(rf)) { const h = new URLSearchParams(location.search).get('h') || (location.pathname.match(/^\/c\/([^/]+)\//) || [])[1] || ''; localStorage.setItem('jupjup_ref', rf); localStorage.setItem('jupjup_ref_h', h); fetch(API + '/api/ref', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: rf, h }) }).catch(() => {}); } } catch {}
  const KEY = 'jupjup_tok', NK = 'jupjup_nick';
  const st = { get t() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }, get n() { try { return localStorage.getItem(NK) || ''; } catch { return ''; } },
    set(t, n) { try { if (t) { localStorage.setItem(KEY, t); localStorage.setItem(NK, n); } else { localStorage.removeItem(KEY); localStorage.removeItem(NK); } } catch {} } };
  // 구글·카카오 로그인 후 돌아옴 (st 정의 뒤에 있어야 함 — 2026-10-17 앞에 두었다가 스크립트 전체가 멈춤)
  { const h = location.hash.match(/#jt=([0-9a-f]+)&jn=([^&]+)/), e = location.hash.match(/#jerr=([^&]+)/);  // 구글·카카오 로그인 후 돌아옴
    if (h) { st.set(h[1], decodeURIComponent(h[2])); try { localStorage.removeItem('jupjup_prefs_t'); } catch {} ga('login', { method: 'oauth' }); history.replaceState(null, '', location.pathname + location.search); }
    else if (e) { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => alert(decodeURIComponent(e[1])), 300); } }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ago = t => { const d = Date.now() / 1000 - t; return d < 60 ? '방금' : d < 3600 ? Math.floor(d / 60) + '분 전' : d < 86400 ? Math.floor(d / 3600) + '시간 전' : new Date(t * 1000).toLocaleDateString('ko-KR'); };
  const KIND = { review: '후기', qna: '질문', tip: '팁', free: '자유', recipe: '레시피', story: '썰' };
  // 2026-12-31 검색 로봇이 화면을 그려 보면서 하루 6만 번 넘게 불러 워커 하루 한도(10만)를 넘겼다. 로봇에게는 방문 기록·댓글·별점을 부르지 않는다
  const BOT = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|daum(?!apps|device)|yeti|google-|inspection/i.test(navigator.userAgent);
  // 방문 기록(관리자 화면용, 운영 도메인만)
  if (!BOT && location.hostname === 'sungprofile.cloud' && !(() => { try { const nq = new URLSearchParams(location.search).get('nohit'); if (nq === '1') localStorage.setItem('jupjup_nohit', '1'); if (nq === '0') localStorage.removeItem('jupjup_nohit'); return localStorage.getItem('jupjup_nohit') === '1'; } catch { return false; } })()) setTimeout(() => { try { fetch(API + '/api/hit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain', ...(st.t ? { Authorization: 'Bearer ' + st.t } : {}) }, body: JSON.stringify({ p: location.pathname, r: document.referrer , s: (new URLSearchParams(location.search).get('src') || (new URLSearchParams(location.search).get('utm_source') || '').replace(/[^a-z0-9_-]/gi, '')).slice(0, 16), c: (new URLSearchParams(location.search).get('utm_campaign') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40), v: (() => { try { let v = localStorage.getItem('jupjup_vid'); if (!/^[0-9a-f]{16}$/.test(v || '')) { v = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('jupjup_vid', v); } return v; } catch { return ''; } })()}) }).then(r => r.json()).then(j => { try { if (!j || !j.id) return; const t0 = Date.now(); let mx = 0, sent = 0; const sc = () => { const h = document.documentElement, den = h.scrollHeight - innerHeight; mx = Math.max(mx, den > 0 ? Math.round(Math.min(100, (scrollY / den) * 100)) : 100); }; sc(); addEventListener('scroll', sc, { passive: true }); const send = () => { if (sent) return; sent = 1; sc(); fetch(API + '/api/read', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: j.id, v: localStorage.getItem('jupjup_vid') || '', d: Math.round((Date.now() - t0) / 1000), s: mx }) }).catch(() => {}); }; addEventListener('pagehide', send); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); }); } catch {} }).catch(() => {}); } catch {} }, 400);   // 2026-10-20 재방문율: 익명 방문 번호(브라우저 저장, 개인정보 아님)
  async function api(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, headers: { ...(opt.body ? { 'Content-Type': 'application/json' } : {}), ...(st.t ? { Authorization: 'Bearer ' + st.t } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && st.t && path !== '/api/login') st.set('');
    if (!r.ok) throw new Error(j.error || '문제가 생겼습니다.');
    return j;
  }

  // ---- 로그인/가입 창 ----
  function authModal(onDone) {
    try { window.jamEv && jamEv('signup_cta_click', location.pathname); } catch (e) {}
    const m = document.createElement('div'); m.className = 'cm-modal';
    m.innerHTML = `<div class="cm-box" role="dialog" aria-label="로그인"><button class="cm-x" aria-label="닫기">✕</button>
${(() => { try { return localStorage.getItem('jupjup_join_t'); } catch { return ''; } })() ? '<h3>메일 받을 계정 만들기</h3><p class="note">가입을 마치면 읽던 글로 돌아오고 신청도 함께 끝납니다. 무료이며 언제든 해지할 수 있습니다.</p>' : '<h3>로그인 · 회원가입</h3><p class="note">처음이면 아래 버튼을 눌러 바로 가입할 수 있습니다.</p>'}
<div class="cm-soc"><a class="soc kakao" href="${API}/api/oauth/kakao/start?back=${encodeURIComponent(location.pathname)}">카카오로 계속하기</a><a class="soc google" href="${API}/api/oauth/google/start?back=${encodeURIComponent(location.pathname)}"><b>G</b> 구글로 계속하기</a></div><p class="cm-or">또는 이메일로</p><input type="email" class="cm-em" placeholder="이메일" autocomplete="email"><input type="password" class="cm-pw" placeholder="비밀번호 (8자 이상)" autocomplete="current-password">
<p class="cm-err"></p><div class="cm-row"><button class="cm-join btn2">가입하기</button><button class="cm-login btn2 ghost">로그인</button></div>
<p class="note">가입하면 <a href="/terms/">이용약관</a>과 <a href="/privacy/">개인정보처리방침</a>에 동의한 것으로 봅니다. 글쓴이 이름은 이메일 앞부분을 가려서(예: abc***) 표시합니다.</p></div>`;
    document.body.appendChild(m);
    const em = m.querySelector('.cm-em'), pw = m.querySelector('.cm-pw'), er = m.querySelector('.cm-err');
    fetch(API + '/api/oauth/ready').then(r => r.json()).then(r => { m.querySelectorAll('.soc').forEach(a => { if (!r[a.classList.contains('kakao') ? 'kakao' : 'google']) a.remove(); }); if (!m.querySelector('.soc')) { const s = m.querySelector('.cm-soc'), o = m.querySelector('.cm-or'); s && s.remove(); o && o.remove(); } }).catch(() => {});
    const go = async path => {
      er.textContent = '';
      try { const j = await api(path, { method: 'POST', body: { email: em.value, password: pw.value, ref: (() => { try { return localStorage.getItem('jupjup_ref') || ''; } catch { return ''; } })(), h: (() => { try { return localStorage.getItem('jupjup_ref_h') || ''; } catch { return ''; } })() } }); st.set(j.token, j.nick); ga(path === '/api/signup' ? 'sign_up' : 'login', { method: 'email' }); try { if (path === '/api/signup' && window.jamEv) jamEv('signup_complete', 'email'); } catch (e) {} try { localStorage.removeItem('jupjup_prefs_t'); } catch {} syncPrefs(); m.remove(); onDone && onDone(); paintBar(); }
      catch (e) { er.textContent = e.message; }
    };
    m.querySelector('.cm-login').onclick = () => go('/api/login');
    m.querySelector('.cm-join').onclick = () => go('/api/signup');
    const shut = () => { try { localStorage.removeItem('jupjup_join_t'); } catch (e) {} m.remove(); };   // 닫으면 신청도 취소(나중에 로그인할 때 저절로 신청되지 않게)
    m.querySelector('.cm-x').onclick = shut;
    m.onclick = e => { if (e.target === m) shut(); };
    em.focus();
  }

  // ---- 헤더 로그인 표시 ----
  function paintBar() {
    let b = document.querySelector('.cm-acct');
    if (!b) { b = document.createElement('div'); b.className = 'cm-acct'; const h = document.querySelector('.hd-in'); if (h) h.appendChild(b); else return; }
    // 메뉴바를 없앤 뒤(2026-10-17) 로그인 기능 입구: 닉네임 누르면 내 메뉴
    const favs = (() => { try { return JSON.parse(localStorage.getItem('jupjup_fav_v1') || '[]'); } catch { return []; } })();
    const dl = e => { const p = e.split('-'), n = new Date(); return Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
    const fl = favs.map(f => ({ ...f, l: dl(f.end) })).filter(f => f.l >= 0).sort((a, b) => a.l - b.l).slice(0, 5);
    b.innerHTML = st.t ? `<button class="cm-me">${esc(st.n)} ▾</button><div class="cm-menu" hidden>
<a href="/me/">마이페이지 <small>메일 알림·시험 목표</small></a><a href="/exam/">시험 일정</a><a href="/exam/bank/">문제은행</a><a href="/money/tools/">계산기</a>${(() => { try { return localStorage.getItem('jupjup_adm') ? '<a href="/admin/">관리자 <small>방문자·가입자</small></a>' : ''; } catch { return ''; } })()}
${fl.length ? '<b>저장한 공고</b>' + fl.map(f => `<a class="cm-fv" href="/c/${esc(f.id)}/"><em>${f.l ? 'D-' + f.l : 'D-DAY'}</em>${esc(f.title)}</a>`).join('') : ''}
<button class="cm-out">로그아웃</button> <button class="cm-del" style="background:none;border:0;color:#94a3b8;font-size:12px;text-decoration:underline;cursor:pointer">회원 탈퇴</button></div>` : '<button class="cm-in">로그인</button>';
    const me = b.querySelector('.cm-me'), menu = b.querySelector('.cm-menu');
    if (me) { me.onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; }; document.addEventListener('click', e => { if (!b.contains(e.target)) menu.hidden = true; }); }
    const i = b.querySelector('.cm-in'), o = b.querySelector('.cm-out');
    if (i) i.onclick = () => authModal(() => location.reload());
    const dlb = b.querySelector('.cm-del');
    if (dlb) dlb.onclick = async () => {   // 회원 탈퇴(2026-11-19): 비밀번호 확인 후 이 계정의 모든 정보 삭제
      if (!confirm('탈퇴하면 계정과 작성한 글·댓글·찜 등 모든 정보가 삭제되고 되돌릴 수 없습니다. 계속하시겠습니까?')) return;
      const pw = prompt('비밀번호를 입력해 주세요. (구글·카카오로 가입했다면 「탈퇴」라고 입력)');
      if (pw === null) return;
      try { await api('/api/me/delete', { method: 'POST', body: { password: pw, confirm: pw } }); st.set(''); try { localStorage.removeItem('jupjup_prefs'); localStorage.removeItem('jupjup_prefs_t'); } catch {} alert('탈퇴 처리가 끝났습니다.'); location.reload(); }
      catch (e) { alert((e && e.message) || '탈퇴하지 못했습니다. 비밀번호를 확인해 주세요.'); }
    };
    if (o) o.onclick = async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); st.set(''); try { localStorage.removeItem('jupjup_prefs'); localStorage.removeItem('jupjup_prefs_t'); } catch {} location.reload(); };
  }

  // ---- 게시판 (공모전 상세 #cm-board[data-contest], 전체 /community/ #cm-board[data-all]) ----
  async function board(el) {
    const cid = el.dataset.contest || '', title = el.dataset.title || '', all = 'all' in el.dataset;
    el.innerHTML = `<div class="cm-head"><h2>💬 ${esc(el.dataset.head || (all ? '후기·질문·자유' : '이 공모전 후기·질문'))}</h2><button class="cm-write btn2">글쓰기</button></div><div class="cm-form" hidden></div><ul class="cm-list"><li class="note">불러오는 중…</li></ul>`;
    const list = el.querySelector('.cm-list'), form = el.querySelector('.cm-form');
    let ALL = null, fk = '', fq = '';
    const draw = () => {
      {
        const posts = ALL.filter(p => (!fk || p.kind === fk) && (!fq || ((p.title || '') + ' ' + (p.body || '')).toLowerCase().includes(fq)));
        list.innerHTML = posts.length ? '' : (ALL.length ? '<li class="cm-empty">조건에 맞는 글이 없습니다. 검색어나 분류를 바꿔 보세요.</li>' : `<li class="cm-empty">${esc(el.dataset.empty || (all ? '아직 글이 없습니다.' : '아직 후기가 없습니다. 응모해 보셨다면 첫 후기를 남겨 주세요!'))}</li>`);
        posts.forEach(p => {
          const li = document.createElement('li'); li.className = 'cm-post';
          li.innerHTML = `<div class="cm-meta"><span class="cm-k k-${p.kind}">${KIND[p.kind] || '글'}</span>${p.rating ? '<span class="cm-star">' + '★'.repeat(p.rating) + '☆'.repeat(5 - p.rating) + '</span>' : ''}<span>${esc(p.nick || '탈퇴한 회원')}${p.adm ? '<em class="cm-adm">운영자</em>' : ''} · ${ago(p.created)}</span></div>
<h3>${esc(p.title)}${p.kind === 'qna' ? (p.cm ? '<em class="cm-ans">답변 ' + p.cm + '</em>' : '<em class="cm-need">답변 기다림</em>') : ''}</h3>${all && p.contest_id !== 'free' ? `<a class="cm-on" href="/c/${esc(p.contest_id)}/">📌 ${esc(p.contest_title || p.contest_id)}</a>` : ''}<p class="cm-body">${esc(p.body)}</p>
<div class="cm-acts"><button class="cm-cm">${p.kind === 'qna' && !p.cm ? '답변 달기' : '댓글 ' + p.cm}</button>${st.n && st.n === p.nick ? '<button class="cm-del">삭제</button>' : ''}<button class="cm-rp">신고</button></div><div class="cm-cms" hidden></div>`;
          li.querySelector('.cm-cm').onclick = () => comments(li.querySelector('.cm-cms'), p.id);
          const d = li.querySelector('.cm-del'); if (d) d.onclick = async () => { if (confirmLite(d)) { await api('/api/posts/' + p.id, { method: 'DELETE' }); load(); } };
          li.querySelector('.cm-rp').onclick = e => report(e.currentTarget, 'p:' + p.id);
          list.appendChild(li);
        });
      }
    };
    const load = async () => {
      list.innerHTML = '<li class="note">글을 불러오는 중…</li>';
      try { ({ posts: ALL } = await api('/api/posts' + (cid ? '?contest=' + encodeURIComponent(cid) : ''))); draw(); }
      catch (e) { list.innerHTML = '<li class="note">글을 불러오지 못했습니다. 네트워크를 확인하고 다시 시도해 주세요. <button type="button" class="cm-retry btn2">다시 시도</button></li>'; list.querySelector('.cm-retry').onclick = load; }
    };
    const KS0 = (el.dataset.kinds || '').split(',').filter(Boolean);
    if (KS0.length >= 3) {   // 광장처럼 글 종류가 여러 개인 게시판에만 검색·분류 막대
      const bar = document.createElement('div'); bar.className = 'cm-bar';
      bar.innerHTML = `<input type="search" class="cm-q" placeholder="글 검색" aria-label="글 검색"><div class="cm-fk" role="group" aria-label="분류"><button type="button" data-k="" class="on">전체</button>${KS0.map(k => `<button type="button" data-k="${k}">${esc(KIND[k] || k)}</button>`).join('')}</div>`;
      el.querySelector('.cm-head').after(bar);
      bar.querySelector('.cm-q').oninput = e => { fq = e.target.value.trim().toLowerCase(); if (ALL) draw(); };
      bar.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { fk = b.dataset.k; bar.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); if (ALL) draw(); });
    }
    const w = el.querySelector('.cm-write');
    if (w) w.onclick = () => {
      if (!st.t) return authModal(() => w.click());
      form.hidden = !form.hidden; if (form.hidden) return;
      const KS = (el.dataset.kinds || 'review,qna,tip').split(',').filter(Boolean);
      form.innerHTML = `<div class="cm-kinds">${KS.map((k, i) => `<label><input type="radio" name="k" value="${k}"${i ? '' : ' checked'}> ${KIND[k] || k}</label>`).join('')}
${KS.includes('review') ? `<select class="cm-rate"><option value="">별점(후기)</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select>` : ''}</div>
<input class="cm-ti" maxlength="80" placeholder="제목"><textarea class="cm-tx" maxlength="3000" rows="5" placeholder="${esc(el.dataset.ph || '응모 과정, 결과, 팁을 적어 주세요. 개인정보(전화번호·주소)는 쓰지 마세요.')}"></textarea>
<p class="cm-err"></p><button class="cm-send btn2">올리기</button>`;
      form.querySelector('.cm-send').onclick = async () => {
        const k = form.querySelector('input[name=k]:checked').value;
        try { await api('/api/posts', { method: 'POST', body: { contest_id: cid, contest_title: title, kind: k, rating: k === 'review' && form.querySelector('.cm-rate') ? +form.querySelector('.cm-rate').value || null : null,
                                                              title: form.querySelector('.cm-ti').value, body: form.querySelector('.cm-tx').value } });
              form.hidden = true; load(); }
        catch (e) { form.querySelector('.cm-err').textContent = e.message; }
      };
    };
    load();
  }
  async function comments(box, pid) {
    box.hidden = !box.hidden; if (box.hidden) return;
    box.innerHTML = '<p class="note">불러오는 중…</p>';
    let comments;
    try { ({ comments } = await api('/api/comments?post=' + pid)); }
    catch (e) { box.innerHTML = '<p class="note">댓글을 불러오지 못했습니다(연결 오류). 잠시 뒤 다시 눌러 주세요.</p>'; box.dataset.err = '1'; return; }   // 2026-11-05: 불러오기 실패를 「댓글 없음」처럼 보이지 않게
    box.innerHTML = (comments.length ? '' : '<p class="note">아직 댓글이 없습니다.</p>') + comments.map(c => `<div class="cm-c"><b>${esc(c.nick || '탈퇴한 회원')}</b> ${esc(c.body)} <small>${ago(c.created)}</small></div>`).join('')
      + `<div class="cm-cf"><input maxlength="1000" placeholder="${st.t ? '댓글 달기' : '로그인하고 댓글 달기'}"><button class="btn2">등록</button></div>`;
    const inp = box.querySelector('input');
    box.querySelector('.cm-cf button').onclick = async () => {
      if (!st.t) return authModal();
      try { await api('/api/comments', { method: 'POST', body: { post_id: pid, body: inp.value } }); box.hidden = true; comments(box, pid); }
      catch (e) { inp.value = ''; inp.placeholder = e.message; }
    };
  }
  async function report(btn, target) {
    if (!st.t) return authModal();
    await api('/api/report', { method: 'POST', body: { target } }).catch(() => {});
    btn.textContent = '신고됨'; btn.disabled = true;
  }
  function confirmLite(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = 1; btn.textContent = '한 번 더 누르면 삭제'; return false; }



  // ---- 팀 만들기 창 (공용) ----
  async function createTeam(cid, title, onDone) {
    if (!st.t) return authModal(() => createTeam(cid, title, onDone));
    const m = document.createElement('div'); m.className = 'cm-modal';
    let pick = `<p class="note">공모전: ${esc(title)}</p>`, cs = [];
    if (!cid) {
      cs = await fetch('/assets/community/contests.json').then(r => r.json()).catch(() => []);
      pick = `<input class="tm-cq" list="tm-cl" placeholder="공모전 검색 — 없으면 비워 두세요"><datalist id="tm-cl">${cs.map(c => `<option value="${esc(c.t)}"></option>`).join('')}</datalist>`;
    }
    m.innerHTML = `<div class="cm-box tm-box" role="dialog" aria-label="팀 만들기"><button class="cm-x" aria-label="닫기">✕</button><h3>💘 팀 만들기</h3>${pick}
<input class="tm-nm" maxlength="60" placeholder="팀 이름 (예: 영상 공모전 준비 팀)">
<textarea class="tm-in" maxlength="2000" rows="4" placeholder="어떤 팀인지, 지금 몇 명이고 어떤 팀원을 찾는지 적어 주세요."></textarea>
<input class="tm-rl" maxlength="200" placeholder="찾는 역할, 쉼표로 (예: 기획, 디자인, 영상 편집)">
<div class="tm-row"><label>정원 <select class="tm-sz">${[2, 3, 4, 5, 6, 8, 10].map(n => `<option${n === 4 ? ' selected' : ''}>${n}</option>`).join('')}</select>명</label><label>모집 마감 <input type="date" class="tm-dl"></label></div>
<input class="tm-ct" maxlength="300" placeholder="연락 방법 (예: 카카오톡 오픈채팅 링크) — 수락한 팀원에게만 보입니다">
<p class="cm-err"></p><button class="tm-send btn2">팀 만들기</button></div>`;
    document.body.appendChild(m);
    m.querySelector('.cm-x').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
    const q = s => m.querySelector(s);
    q('.tm-send').onclick = async () => {
      let c_id = cid, c_t = title;
      if (!cid) { const v = q('.tm-cq').value.trim(), hit = cs.find(c => c.t === v); c_id = hit ? hit.id : 'free'; c_t = hit ? hit.t : v; }
      try {
        const { id } = await api('/api/teams', { method: 'POST', body: { contest_id: c_id, contest_title: c_t, name: q('.tm-nm').value, intro: q('.tm-in').value,
          roles: q('.tm-rl').value, size: +q('.tm-sz').value, deadline: q('.tm-dl').value, contact: q('.tm-ct').value } });
        ga('party_create', { contest_id: c_id }); m.remove(); onDone && onDone(id); teamModal(id, onDone && (() => onDone()));
      } catch (e) { q('.cm-err').textContent = e.message; }
    };
  }
  // ---- 팀 모집 (공모전 상세 #cm-teams[data-contest], 전체 /community/ #cm-teams[data-all]) ----
  const ROLE_EX = ['기획', '디자인', '개발', '영상 편집', '글쓰기', '발표'];
  const tag = s => `<span class="tm-role">${esc(s)}</span>`;
  async function teams(el) {
    const cid = el.dataset.contest || '', title = el.dataset.title || '', all = 'all' in el.dataset;
    el.innerHTML = `<div class="cm-head"><h2>💘 ${all ? '팀원 모집' : '이 공모전 팀원 모집'}</h2><button class="tm-new btn2">💘 팀 만들기</button></div>
${all ? '<div class="tm-mine" hidden></div>' : ''}<div class="cm-form" hidden></div><ul class="tm-list"><li class="note">불러오는 중…</li></ul>`;
    const list = el.querySelector('.tm-list'), form = el.querySelector('.cm-form');
    const load = async () => {
      try {
        const { teams } = await api('/api/teams' + (cid ? '?contest=' + encodeURIComponent(cid) : ''));
        list.innerHTML = teams.length ? '' : `<li class="cm-empty">${all ? '아직 만들어진 팀이 없습니다.' : '아직 이 공모전에 참가하는 팀이 없습니다. 팀을 만들어 팀원을 모집해 보세요.'}</li>`;
        teams.forEach(t => {
          const li = document.createElement('li'); li.className = 'tm-card' + (t.status === 'closed' ? ' closed' : '');
          const pr = t.prefs || {}; li.style.setProperty('--tc', pr.color || '#7c3aed');
          const full = t.cnt >= t.size;
          li.innerHTML = `<div class="cm-meta"><span class="tm-st ${t.status === 'closed' || full ? 'off' : 'on'}">${t.status === 'closed' ? '모집 마감' : full ? '정원 참' : '팀원 모집 중'}</span><span>👥 ${t.cnt}/${t.size}명</span>${t.deadline ? `<span>~${esc(t.deadline.slice(5).replace('-', '/'))}</span>` : ''}<span>${esc(t.leader || '탈퇴한 회원')} · ${ago(t.created)}</span></div>
${pr.cover ? `<div class="tm-ccov" style="background-image:url(${imgUrl(pr.cover)})"></div>` : ''}<h3>${esc(pr.emoji || '🚩')} ${esc(t.name)}</h3>${all && t.contest_id !== 'free' ? `<a class="cm-on" href="/c/${esc(t.contest_id)}/">📌 ${esc(t.contest_title || t.contest_id)}</a>` : ''}<p class="cm-body">${esc(t.intro)}</p>
<div class="tm-roles">${t.roles ? t.roles.split(',').map(tag).join('') : ''}</div><div class="cm-acts"><button class="tm-open btn2 ghost">살펴보기 · 참가</button></div>`;
          li.querySelector('.tm-open').onclick = () => teamModal(t.id, load);
          list.appendChild(li);
        });
      } catch (e) { list.innerHTML = '<li class="note">팀 목록을 불러오지 못했습니다.</li>'; }
      const mine = el.querySelector('.tm-mine');
      if (mine && st.t) {
        const { teams: my } = await api('/api/myteams').catch(() => ({ teams: [] }));
        mine.hidden = !my.length;
        mine.innerHTML = '<h3>🚩 내 팀</h3>' + my.map(t => `<button class="tm-my" data-id="${t.id}">${t.leader ? '👑' : t.state === 'accepted' ? '✅' : '⏳'} ${esc(t.name)}${t.leader && t.waiting ? ` <b class="tm-wait">신청 ${t.waiting}</b>` : ''}${!t.leader && t.state === 'pending' ? ' <small>팀장 확인 대기 중</small>' : ''}${t.state === 'rejected' ? ' <small>거절됨</small>' : ''}</button>`).join('');
        mine.querySelectorAll('.tm-my').forEach(b => b.onclick = () => teamModal(+b.dataset.id, load));
      }
    };
    el.querySelector('.tm-new').onclick = () => createTeam(cid, title, () => load());
    load();
  }

  // ---- 이미지: 폰에서 고른 사진을 줄여 webp data URL 로 (표지 960x540 꽉 채움, 사진첩 긴 변 1280) ----
  function shrink(file, cover) {
    return new Promise((ok, no) => {
      const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'), x = c.getContext('2d');
        if (cover) { c.width = 960; c.height = 540; const r = Math.max(960 / im.width, 540 / im.height), w = im.width * r, h = im.height * r; x.drawImage(im, (960 - w) / 2, (540 - h) / 2, w, h); }
        else { const r = Math.min(1, 1280 / Math.max(im.width, im.height)); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); x.drawImage(im, 0, 0, c.width, c.height); }
        let q = 0.82, d = c.toDataURL('image/webp', q); while (d.length > 400000 && q > 0.4) { q -= 0.12; d = c.toDataURL('image/webp', q); }
        URL.revokeObjectURL(im.src); ok(d);
      }; im.onerror = () => no(new Error('이미지를 읽지 못했습니다.')); im.src = URL.createObjectURL(file);
    });
  }
  const pick = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => ok(i.files[0]); i.click(); });
  const imgUrl = (id, priv) => API + '/api/img/' + id + (priv && st.t ? '?t=' + st.t : '');
  const COLORS = ['#7c3aed', '#ec4899', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#334155'];
  const EMOJIS = ['🚩', '🚀', '🔥', '🎬', '✍️', '🎨', '💡', '📸', '🎯', '🏆', '⚡', '🌱'];
  // 팀 설정: 내 꾸미기처럼 탭(기본 정보 / 표지 / 색·깃발)
  async function teamSettings(id, d, done) {
    const t = d.team, pr = d.prefs || {};
    const m = document.createElement('div'); m.className = 'cm-modal';
    m.innerHTML = `<div class="cm-box tm-box ts-box"><button class="cm-x" aria-label="닫기">✕</button><h3>⚙️ 팀 설정</h3>
<div class="vn-tabs ts-tabs"><button data-t="info" class="on">📝 기본 정보</button><button data-t="cover">🖼 표지</button><button data-t="look">🎨 색·깃발</button></div>
<div class="ts-p" data-p="info"><input class="tm-nm" maxlength="60" value="${esc(t.name)}" placeholder="팀 이름"><textarea class="tm-in" maxlength="2000" rows="4">${esc(t.intro)}</textarea>
<input class="tm-rl" maxlength="200" value="${esc(t.roles)}" placeholder="찾는 역할, 쉼표로"><div class="tm-row"><label>정원 <select class="tm-sz">${[2, 3, 4, 5, 6, 8, 10].map(n => `<option${n === t.size ? ' selected' : ''}>${n}</option>`).join('')}</select>명</label><label>모집 마감 <input type="date" class="tm-dl" value="${esc(t.deadline)}"></label></div>
<input class="tm-ct" maxlength="300" value="${esc(t.contact)}" placeholder="연락 방법 (수락한 팀원에게만 보입니다)"></div>
<div class="ts-p" data-p="cover" hidden><div class="ts-cover" style="${pr.cover ? `background-image:url(${imgUrl(pr.cover)})` : ''}">${pr.cover ? '' : '표지 없음'}</div><button class="btn2 ts-up">📷 표지 사진 올리기</button><p class="note">가로 16:9로 맞춰 줄여 올립니다. 누구나 볼 수 있습니다.</p></div>
<div class="ts-p" data-p="look" hidden><b>테마 색</b><div class="ts-colors">${COLORS.map(c => `<button data-c="${c}" style="background:${c}" class="${(pr.color || COLORS[0]) === c ? 'on' : ''}"></button>`).join('')}</div>
<b>깃발</b><div class="ts-emojis">${EMOJIS.map(e => `<button data-e="${e}" class="${(pr.emoji || '🚩') === e ? 'on' : ''}">${e}</button>`).join('')}</div></div>
<p class="cm-err"></p><button class="btn2 ts-save">저장</button></div>`;
    document.body.appendChild(m);
    const q = s => m.querySelector(s), close = () => { m.remove(); done && done(); };
    q('.cm-x').onclick = close; m.onclick = e => { if (e.target === m) close(); };
    m.querySelectorAll('.ts-tabs button').forEach(b => b.onclick = () => { m.querySelectorAll('.ts-tabs button').forEach(x => x.classList.toggle('on', x === b)); m.querySelectorAll('.ts-p').forEach(x => x.hidden = x.dataset.p !== b.dataset.t); });
    let color = pr.color || COLORS[0], emoji = pr.emoji || '🚩';
    m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; m.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { emoji = b.dataset.e; m.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('on', x === b)); });
    q('.ts-up').onclick = async () => {
      const f = await pick(); if (!f) return; q('.ts-up').textContent = '올리는 중…';
      try { const data = await shrink(f, true); const r = await api(`/api/teams/${id}/image`, { method: 'POST', body: { kind: 'cover', data } }); ga('party_cover', {});
            q('.ts-cover').style.backgroundImage = `url(${imgUrl(r.id)})`; q('.ts-cover').textContent = ''; q('.ts-up').textContent = '📷 다른 사진으로 바꾸기'; }
      catch (e) { q('.cm-err').textContent = e.message; q('.ts-up').textContent = '📷 표지 사진 올리기'; }
    };
    q('.ts-save').onclick = async () => {
      try { await api(`/api/teams/${id}/edit`, { method: 'POST', body: { name: q('.tm-nm').value, intro: q('.tm-in').value, roles: q('.tm-rl').value, size: +q('.tm-sz').value, deadline: q('.tm-dl').value, contact: q('.tm-ct').value, color, emoji } }); close(); }
      catch (e) { q('.cm-err').textContent = e.message; }
    };
  }
  async function teamModal(id, reload) {
    const m = document.createElement('div'); m.className = 'cm-modal';
    m.innerHTML = '<div class="cm-box tm-box" role="dialog" aria-label="팀"><button class="cm-x" aria-label="닫기">✕</button><div class="tm-body"><p class="note">불러오는 중…</p></div></div>';
    document.body.appendChild(m);
    const close = () => { m.remove(); reload && reload(); };
    m.querySelector('.cm-x').onclick = close; m.onclick = e => { if (e.target === m) close(); };
    const body = m.querySelector('.tm-body');
    const draw = async () => {
      let d; try { d = await api('/api/teams/' + id); } catch (e) { body.innerHTML = `<p class="cm-err">${esc(e.message)}</p>`; return; }
      const t = d.team, me_ = d.me, roles = t.roles ? t.roles.split(',') : [];
      const contact = t.contact ? (/^https?:\/\//.test(t.contact) ? `<a href="${esc(t.contact)}" target="_blank" rel="noopener nofollow">${esc(t.contact)}</a>` : esc(t.contact)) : '';
      let act = '';
      if (me_.leader) {
        act = `<h4>참가 신청 ${d.applicants.length}명</h4>${d.applicants.length ? d.applicants.map(a => `<div class="tm-app"><b>${esc(a.nick || '탈퇴한 회원')}</b>${a.role ? ' ' + tag(a.role) : ''}<p>${esc(a.msg) || '<span class="note">한마디 없음</span>'}</p><button class="btn2" data-ok="${a.uid}">수락</button> <button class="btn2 ghost" data-no="${a.uid}">거절</button></div>`).join('') : '<p class="note">아직 참가 신청이 없습니다. 링크를 공유해 팀원을 모집해 보세요.</p>'}
<div class="cm-row"><button class="btn2 ghost tm-tg">${t.status === 'open' ? '모집 마감하기' : '다시 모집하기'}</button><button class="btn2 ghost tm-del">팀 삭제</button></div>`;
      } else if (me_.state === 'accepted') act = `<p class="tm-okmsg">이 팀의 팀원입니다.</p><button class="btn2 ghost tm-lv">팀 나가기</button>`;
      else if (me_.state === 'pending') act = '<p class="note">⏳ 참가 신청을 보냈습니다. 팀장이 수락하면 연락 방법이 여기 보입니다.</p>';
      else if (t.status !== 'open') act = '<p class="note">모집이 끝난 팀입니다.</p>';
      else act = `<h4>이 팀에 참가 신청</h4>${me_.state === 'rejected' ? '<p class="note">지난 신청은 거절됐습니다. 다시 신청할 수 있습니다.</p>' : ''}
<select class="tm-ar"><option value="">맡고 싶은 역할</option>${roles.map(r => `<option>${esc(r)}</option>`).join('')}<option>기타</option></select>
<textarea class="tm-am" maxlength="500" rows="3" placeholder="간단한 자기소개, 해 본 것, 가능한 시간 등. 전화번호는 쓰지 마세요."></textarea><p class="cm-err"></p><button class="btn2 tm-ap">💌 참가 신청</button>`;
      const pr = d.prefs || {}, col = pr.color || '#7c3aed';
      m.querySelector('.tm-box').style.setProperty('--tc', col);
      const head = `<div class="tm-cov" style="${pr.cover ? `background-image:url(${imgUrl(pr.cover)})` : `background:linear-gradient(135deg,${col},#1e1b4b)`}"><span class="tm-flag">${esc(pr.emoji || '🚩')}</span></div>`;
      const album = (me_.leader || me_.state === 'accepted') ? `<h4>📸 팀 사진첩 <small>팀원끼리만 봅니다</small></h4><div class="tm-album">${(d.album || []).map(a => `<figure><img src="${imgUrl(a.id, true)}" alt="" loading="lazy"><figcaption>${esc(a.nick || '')}${a.caption ? ' · ' + esc(a.caption) : ''}${a.mine || me_.leader ? ` <button data-rm="${a.id}">지우기</button>` : ''}</figcaption></figure>`).join('') || '<p class="note">아직 사진이 없습니다. 시안·참고 자료를 올려 보세요.</p>'}</div><div class="cm-row"><input class="tm-cap" maxlength="100" placeholder="사진 설명 (선택)"><button class="btn2 tm-pic">📷 사진 올리기</button></div>` : '';
      body.innerHTML = head + (me_.leader ? '<button class="btn2 tm-set">⚙️ 팀 설정</button>' : '') + `<div class="cm-meta"><span class="tm-st ${t.status === 'open' ? 'on' : 'off'}">${t.status === 'open' ? '팀원 모집 중' : '모집 마감'}</span><span>👥 ${d.members.length}/${t.size}명</span>${t.deadline ? `<span>마감 ${esc(t.deadline)}</span>` : ''}</div>
<h3>${esc(t.name)}</h3>${t.contest_id !== 'free' ? `<a class="cm-on" href="/c/${esc(t.contest_id)}/">📌 ${esc(t.contest_title || t.contest_id)}</a>` : t.contest_title ? `<p class="note">📌 ${esc(t.contest_title)}</p>` : ''}
<p class="cm-body">${esc(t.intro)}</p>${roles.length ? `<div class="tm-roles">찾는 역할 ${roles.map(tag).join('')}</div>` : ''}
<h4>팀원</h4><div class="tm-mem">${d.members.map(x => `<span>${x.role === '팀장' ? '👑' : '🙂'} ${esc(x.nick || '탈퇴한 회원')}${x.role ? ' · ' + esc(x.role === '팀장' ? '팀장' : x.role) : ''}</span>`).join('')}</div>
${contact ? `<div class="tm-ct2">📞 연락 방법: ${contact}</div>` : ''}
${st.t ? act : '<button class="btn2 tm-login">가입하고 참가 신청</button>'}
${album}<div class="cm-acts"><button class="tm-share">링크 복사</button>${st.t && !me_.leader ? '<button class="tm-rp">신고</button>' : ''}</div>`;
      const q = s => body.querySelector(s);
      if (q('.tm-set')) q('.tm-set').onclick = () => teamSettings(id, d, draw);
      if (q('.tm-pic')) q('.tm-pic').onclick = async () => {
        const f = await pick(); if (!f) return; q('.tm-pic').textContent = '올리는 중…';
        try { await api(`/api/teams/${id}/image`, { method: 'POST', body: { kind: 'post', data: await shrink(f, false), caption: q('.tm-cap').value } }); ga('party_photo', {}); draw(); }
        catch (e) { q('.tm-pic').textContent = e.message; }
      };
      body.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (confirmLite(b)) { await api(`/api/teams/${id}/unimage`, { method: 'POST', body: { id: +b.dataset.rm } }); draw(); } });
      body.querySelectorAll('[data-ok],[data-no]').forEach(b => b.onclick = async () => {
        try { await api(`/api/teams/${id}/decide`, { method: 'POST', body: { uid: +(b.dataset.ok || b.dataset.no), accept: !!b.dataset.ok } }); ga('party_decide', { accept: !!b.dataset.ok }); draw(); } catch (e) { b.textContent = e.message; }
      });
      if (q('.tm-tg')) q('.tm-tg').onclick = async () => { await api(`/api/teams/${id}/${t.status === 'open' ? 'close' : 'open'}`, { method: 'POST' }); draw(); };
      if (q('.tm-del')) q('.tm-del').onclick = async e => { if (confirmLite(e.currentTarget)) { await api('/api/teams/' + id, { method: 'DELETE' }); close(); } };
      if (q('.tm-lv')) q('.tm-lv').onclick = async e => { if (confirmLite(e.currentTarget)) { await api(`/api/teams/${id}/leave`, { method: 'POST' }); draw(); } };
      if (q('.tm-ap')) q('.tm-ap').onclick = async () => {
        try { await api(`/api/teams/${id}/apply`, { method: 'POST', body: { role: q('.tm-ar').value, msg: q('.tm-am').value } }); ga('party_apply', { team_id: id }); draw(); }
        catch (e) { q('.cm-err').textContent = e.message; }
      };
      if (q('.tm-login')) q('.tm-login').onclick = () => authModal(draw);
      if (q('.tm-rp')) q('.tm-rp').onclick = e => report(e.currentTarget, 't:' + id);
      q('.tm-share').onclick = e => { const u = location.origin + '/community/#team-' + id; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => e.target.textContent = '복사됐습니다', () => prompt('링크', u)); };
    };
    draw();
  }

  // ---- 커뮤니티 탭 ----
  function tabs() {
    const bar = document.querySelector('.cm-tabs'); if (!bar) return;
    const show = k => { bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); document.querySelectorAll('[data-tab]').forEach(s => s.hidden = s.dataset.tab !== k); };
    bar.querySelectorAll('button').forEach(b => b.onclick = () => show(b.dataset.k));
    const j = document.querySelector('.cm-join-cta'); if (j) { j.hidden = !!st.t; j.onclick = () => authModal(() => location.reload()); }
    show('team');
    const h = location.hash.match(/^#team-(\d+)$/); if (h) teamModal(+h[1]);
  }

  // ---- 로그인한 사람이 고른 루리 옷으로 사이트 전체 루리 일괄 갈아입히기 ----
  const KEEP = /\/assets\/ruri\/(avatar|profile|og)\b/;
  const prefs = () => { try { return JSON.parse(localStorage.getItem('jupjup_prefs') || '{}'); } catch { return {}; } };
  // 포즈 세트: /assets/ruri/poses.json = {"office": ["wave", ...], "<복장키>": [...]} → /assets/ruri/p/<복장>_<포즈>(_s).webp
  // 같은 복장이라도 자리(맥락)·접속마다 포즈가 바뀜. 세트가 없는 복장은 기존 단일 이미지.
  let POSES = null; const seed = Math.floor(Math.random() * 1e6);
  const POSE_OF = { smile: 'wave', wink: 'wink', excited: 'v', thumbsup: 'clap', think: 'think', sad: 'awkward', surprise: 'surprise', serious: 'point' };
  const ctxPose = (img, base) => img.id === 'hero-ruri' ? ['wave', 'v', 'clap'][seed % 3] : img.closest('.shot') ? 'surprise' : img.closest('.empty') ? 'think' : POSE_OF[base] || '';  // 그 밖(말풍선 등)은 표정 따라, 없으면 순번·접속마다 순환
  function poseSrc(outfit, want, small, salt = 0) {  // outfit: 'office' | 'cardigan' ..., want: 원하는 포즈(없으면 순환)
    const list = POSES && POSES[outfit]; if (!list || !list.length) return '';
    const pose = list.includes(want) ? want : list[(seed + salt) % list.length];
    return `/assets/ruri/p/${outfit}_${pose}${small ? '_s' : ''}.webp`;
  }
  let wearN = 0;
  function wearOne(img) {
    if (img.closest('#vn')) return;
    const o = st.t ? prefs().o : '', src = img.getAttribute('src') || '', m = src.match(/^\/assets\/ruri\/([a-z_]+?)(_s)?\.webp$/);
    if (!m || KEEP.test(src)) return;
    if (!img.dataset.ruri) { img.dataset.ruri = m[1]; img.dataset.rn = wearN++; }
    const base = img.dataset.ruri, outfit = o && o !== 'smile' ? o.replace(/^o_/, '') : /^o_/.test(base) ? base.slice(2) : 'office';  // 로그인 옷 > 원래 자리 옷 > 오피스룩
    const ps = poseSrc(outfit, ctxPose(img, img.dataset.ruri), !!m[2], +img.dataset.rn);
    const nsrc = ps || `/assets/ruri/${o && o !== 'smile' ? o : img.dataset.ruri}${m[2] || ''}.webp`;
    if (src !== nsrc) img.setAttribute('src', nsrc);
  }
  function wearAll() { document.querySelectorAll('img[src^="/assets/ruri/"]').forEach(wearOne); }
  async function syncPrefs() {  // 다른 기기에서 고른 옷도 따라오게: 로그인 상태면 하루 한 번 서버 값 가져오기
    if (!st.t) return;
    let last = 0; try { last = +localStorage.getItem('jupjup_prefs_t') || 0; } catch {}
    if (Date.now() - last < 864e5 && localStorage.getItem('jupjup_prefs')) return;
    const me = await api('/api/me').catch(() => null); if (!me) return;
    try { localStorage.setItem('jupjup_prefs', JSON.stringify(me.prefs || {})); localStorage.setItem('jupjup_prefs_t', Date.now()); } catch {}
    try { const a = me.admin ? '1' : ''; if ((localStorage.getItem('jupjup_adm') || '') !== a) { localStorage.setItem('jupjup_adm', a); paintBar(); } } catch {}
    wearAll();
  }
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'attributes') wearOne(m.target); else m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.tagName === 'IMG') wearOne(n); else n.querySelectorAll && n.querySelectorAll('img[src^="/assets/ruri/"]').forEach(wearOne); } }); }))
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  fetch('/assets/ruri/poses.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { POSES = j; wearAll(); }); syncPrefs();
  // ---- 찜·냈습니다 (상세 페이지 .my-acts, 챗봇 찜) → 로그인하면 계정에 저장 ----
  const FAVK = 'jupjup_fav_v1', lfav = () => { try { return JSON.parse(localStorage.getItem(FAVK) || '[]'); } catch { return []; } };
  const lfavSet = l => { try { localStorage.setItem(FAVK, JSON.stringify(l)); } catch {} };
  const pushItem = it => st.t ? api('/api/items', { method: 'POST', body: it }).catch(() => {}) : Promise.resolve();
  addEventListener('jj-fav', e => { const { i, on } = e.detail || {}; if (i) pushItem({ id: 'c:' + i.id, title: i.title, end: i.end, fav: on ? 1 : 0 }); });
  async function syncFav() {
    if (!st.t) return; let last = 0; try { last = +localStorage.getItem('jupjup_fav_t') || 0; } catch {}
    if (Date.now() - last < 6e5) return;
    const r = await api('/api/items').catch(() => null); if (!r) return;
    const loc = lfav(), srv = r.items.filter(x => x.fav && x.id.startsWith('c:')).map(x => ({ id: x.id.slice(2), title: x.title, end: x.end }));
    const up = loc.filter(l => !srv.some(s => s.id === l.id)); if (up.length) pushItem({ items: up.map(l => ({ id: 'c:' + l.id, title: l.title, end: l.end, fav: 1 })) });
    lfavSet([...srv, ...up]); try { localStorage.setItem('jupjup_fav_t', Date.now()); } catch {}
  }
  async function myActs(el) {
    const id = el.dataset.id, title = el.dataset.title, end = el.dataset.end;
    let cur = { fav: lfav().some(f => 'c:' + f.id === id) ? 1 : 0, state: '' };
    if (st.t) { const r = await api('/api/items').catch(() => null); const x = r && r.items.find(x => x.id === id); if (x) cur = x; }
    const prepBtn = () => { if (!id.startsWith('c:')) return ''; let on = false; try { on = !!JSON.parse(localStorage.getItem('jupjup_prep_v1') || '{}')[id]; } catch {} return `<a class="ma-prep" href="/prep/#${esc(id)}">${on && st.t ? '📋 준비 보드' : '📋 준비 시작'}${st.t ? '' : ' <small>회원 전용</small>'}</a>`; };
    const paint = () => { el.innerHTML = `<button class="ma-fav${cur.fav ? ' on' : ''}">${cur.fav ? '⭐ 찜함 · 알림 받는 중' : '☆ 찜 · 마감 알림'}</button><button class="ma-app${cur.state ? ' on' : ''}">${{ '': '✅ 제출함', applied: '✅ 제출함 기록됨', won: '🏆 당첨!', lost: '😢 아쉬움' }[cur.state] || '✅ 제출함'}</button>${st.t ? '' : '<small>로그인하면 기록이 저장되고 마감 3일 전에 메일로 알려 줍니다.</small>'}${prepBtn()}<button class="ma-share">👥 팀원 모집</button>`;
      el.querySelector('.ma-share').onclick = () => window.JCREW && JCREW.share({ title, text: `「${title}」 같이 준비할 사람을 찾습니다. 마감 ${end ? end.slice(5).replace('-', '/') : ''} · 가난한 박과장`, path: location.pathname });
      el.querySelector('.ma-fav').onclick = () => { if (!st.t) return authModal(() => location.reload()); cur.fav = cur.fav ? 0 : 1; pushItem({ id, title, end, fav: cur.fav });
        const l = lfav().filter(f => 'c:' + f.id !== id); if (cur.fav && id.startsWith('c:')) l.push({ id: id.slice(2), title, end }); lfavSet(l); ga(cur.fav ? 'fav_add' : 'fav_remove', { id }); paint(); };
      el.querySelector('.ma-app').onclick = () => { if (!st.t) return authModal(() => location.reload()); cur.state = cur.state ? '' : 'applied'; pushItem({ id, title, end, state: cur.state }); ga('applied', { id, on: !!cur.state }); paint(); }; };
    paint();
  }
  syncFav(); document.querySelectorAll('.my-acts').forEach(myActs);
  paintBar();
  document.querySelectorAll('#cm-teams').forEach(teams);
  document.querySelectorAll('#cm-board').forEach(board);
  tabs();

  // ---- 모든 페이지 댓글·좋아요·조회수 (2026-10-19 사용자: "모든 곳에 추가, 회원가입하면 가능하게") ----
  const PC_SKIP = [/^\/(products|collab)\//, /^\/me\//, /^\/admin\//, /^\/login\//, /^\/widget\//, /^\/og\//, /^\/privacy\//, /^\/terms\//, /^\/contact\//, /^\/(?:today|contest|apply|event|wiki|fridge|news|watch|game|plaza|all|money\/guide|money\/tools|money\/guide\/old|exam|exam\/bank|exam\/articles|guide|more|ailog|about)?\/?$/, /^\/cat\/[^/]+\/$/, /^\/diet\/(?:workout|meal)\/$/];   // 앱 화면에는 페이지 댓글을 달지 않는다   // 2026-10-23 UI 2차 15번: 목록·탐색 화면에는 공통 별점·댓글을 달지 않는다
  const nfmt = n => (+n || 0).toLocaleString('ko-KR');
  const pcPath = () => { let x = location.pathname; try { x = decodeURIComponent(x); } catch {} return /\/$/.test(x) ? x : x + '/'; };
  const pcTitle = () => document.title.replace(/\s*\|\s*(?:루리의 줍줍|가난한 박과장)\s*$/, '').slice(0, 90);

  async function pcLoad(sec) {
    if (BOT) { sec.remove(); return; }
    const path = pcPath(), title = pcTitle();
    let d = null;
    try { d = await api('/api/p?page=' + encodeURIComponent(path)); } catch { d = null; }
    if (!d) { sec.innerHTML = '<p class="note">댓글을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>'; return; }
    const paint = () => {
      sec.innerHTML = `<div class="pc-bar">
<button class="pc-like${d.liked ? ' on' : ''}" aria-pressed="${d.liked}">${d.liked ? '❤️' : '🤍'} 좋아요 <b>${nfmt(d.likes)}</b></button>
<span class="pc-rate" role="group" aria-label="별점">${[1, 2, 3, 4, 5].map(k => `<button data-s="${k}" class="${(d.rate.mine || Math.round(d.rate.avg)) >= k ? 'on' : ''}" aria-label="${k}점">★</button>`).join('')}<small>${d.rate.n ? `${d.rate.avg.toFixed(1)} (${nfmt(d.rate.n)}명)${d.rate.mine ? ' · 내 별점 ' + d.rate.mine : ''}` : '첫 별점 주기'}</small></span>
<span class="pc-n">👁 조회 ${nfmt(d.views)}</span><span class="pc-n">💬 댓글 ${nfmt(d.cms)}</span>${d.fav ? `<span class="pc-n">⭐ 찜 ${nfmt(d.fav)}</span>` : ''}
<button class="pc-sh">📤 공유</button></div>
<div class="pc-box"><h2>💬 댓글 <b>${nfmt(d.cms)}</b></h2>
${st.t ? `<div class="pc-w"><textarea class="pc-tx" rows="2" maxlength="1000" placeholder="의견을 남겨 주세요"></textarea><button class="pc-send btn2">등록</button></div><p class="pc-err"></p>`
        : `<div class="pc-w off"><button class="pc-in btn2">로그인하고 댓글 쓰기</button><small>이메일·카카오·구글 계정으로 가입할 수 있습니다.</small></div>`}
<ul class="pc-list">${d.comments.length ? d.comments.map(c => `<li data-id="${c.id}"><div class="pc-m"><b>${esc(c.nick)}</b>${c.adm ? '<em class="cm-adm">운영자</em>' : ''}<span>${ago(c.created)}</span></div><p>${esc(c.body)}</p><div class="pc-a">${c.mine ? '<button class="pc-del">삭제</button>' : '<button class="pc-rp">신고</button>'}</div></li>`).join('')
        : '<li class="pc-empty">아직 댓글이 없습니다.</li>'}</ul></div>`;
      const like = sec.querySelector('.pc-like');
      like.onclick = async () => {
        if (!st.t) return authModal(() => location.reload());
        const on = !d.liked;
        try { const r = await api('/api/p/like', { method: 'POST', body: { page: path, title, on } }); d.liked = r.liked; d.likes = r.likes; ga(on ? 'page_like' : 'page_unlike', { page: path }); paint(); }
        catch (e) { alert(e.message); }
      };
      sec.querySelectorAll('.pc-rate button').forEach(b => b.onclick = async () => {
        if (!st.t) return authModal(() => location.reload());
        try { const r = await api('/api/p/rate', { method: 'POST', body: { page: path, title, stars: +b.dataset.s } }); d.rate = r; ga('page_rate', { page: path, stars: +b.dataset.s }); paint(); }
        catch (e) { alert(e.message); }
      });
      sec.querySelector('.pc-sh').onclick = () => { if (window.JCREW) JCREW.share({ title, text: title, path: location.pathname }); else if (window.FUN) FUN.copy(location.href); };
      const inb = sec.querySelector('.pc-in'); if (inb) inb.onclick = () => authModal(() => location.reload());
      const send = sec.querySelector('.pc-send');
      if (send) send.onclick = async () => {
        const tx = sec.querySelector('.pc-tx'), er = sec.querySelector('.pc-err');
        er.textContent = ''; send.disabled = true;
        try { const r = await api('/api/p/comment', { method: 'POST', body: { page: path, title, body: tx.value } });
              d.comments.unshift({ id: r.id, nick: r.nick, body: tx.value.trim(), created: r.created, mine: true, adm: r.adm }); d.cms++; ga('page_comment', { page: path }); paint(); }
        catch (e) { er.textContent = e.message; send.disabled = false; }
      };
      sec.querySelectorAll('.pc-del').forEach(b => b.onclick = async () => {
        const id = +b.closest('li').dataset.id;
        if (!confirmLite(b)) return;
        await api('/api/p/comment/' + id, { method: 'DELETE' }).catch(() => {});
        d.comments = d.comments.filter(c => c.id !== id); d.cms = Math.max(0, d.cms - 1); paint();
      });
      sec.querySelectorAll('.pc-rp').forEach(b => b.onclick = e => report(e.currentTarget, 'g:' + e.currentTarget.closest('li').dataset.id));
    };
    paint();
  }

  function pcMount() {
    const path = pcPath();
    if (PC_SKIP.some(r => r.test(path))) return;
    if (document.querySelector('.pc')) return;
    const main = document.querySelector('main.w') || document.querySelector('main'); if (!main) return;
    const sec = document.createElement('section');
    sec.className = 'pc'; sec.id = 'comments';
    sec.innerHTML = '<p class="note">댓글 불러오는 중…</p>';
    main.appendChild(sec);
    let done = false;
    const go = () => { if (done) return; done = true; pcLoad(sec); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '600px' });
      // 2027-01-01 수집기(ExaUser 등)는 일반 브라우저로 위장해 화면을 길게 그려 본다. 사람이 움직인 뒤에만 댓글을 부른다
      const EV = ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'keydown'];
      const on = () => { EV.forEach(e => removeEventListener(e, on)); io.observe(sec); };
      if (location.hash === '#comments') on(); else EV.forEach(e => addEventListener(e, on, { passive: true }));
    } else go();
  }

  // 목록 화면 카드에 수치 달기: <a data-pcs="/fridge/r/김치찌개/"> 안에 👁·❤·💬 를 채운다
  async function pcScan(root) {
    const els = [...(root || document).querySelectorAll('[data-pcs]')].filter(e => !e.dataset.pcsDone);
    if (BOT || !els.length) return;
    els.forEach(e => e.dataset.pcsDone = '1');
    for (let i = 0; i < els.length; i += 180) {
      const part = els.slice(i, i + 180);
      try {
        const { stats } = await api('/api/p/stats', { method: 'POST', body: { pages: part.map(e => e.dataset.pcs) } });
        part.forEach(e => {
          const x = stats[e.dataset.pcs]; if (!x || !(x.v || x.l || x.c)) return;
          let b = e.querySelector('.pcs'); if (!b) { b = document.createElement('span'); b.className = 'pcs'; e.appendChild(b); }
          b.innerHTML = `${x.v ? `<span>👁 ${nfmt(x.v)}</span>` : ''}${x.l ? `<span>❤️ ${nfmt(x.l)}</span>` : ''}${x.c ? `<span>💬 ${nfmt(x.c)}</span>` : ''}`;
        });
      } catch {}
    }
  }

  // 인기 묶음: <div data-pctop="/fridge/r/" data-by="likes" data-n="8" data-head="지금 인기 있는 메뉴">
  async function pcTop(el) {
    if (BOT) { el.remove(); return; }
    try {
      const { top } = await api('/api/p/top?prefix=' + encodeURIComponent(el.dataset.pctop) + '&by=' + (el.dataset.by || 'views') + '&n=' + (+el.dataset.n || 8));
      if (!top.length) { el.remove(); return; }
      el.innerHTML = `<h2>${esc(el.dataset.head || '지금 많이 보는 글')}</h2><ol class="pc-top">${top.map(x => `<li><a href="${esc(x.page)}"><b>${esc(x.title || x.page)}</b><span>👁 ${nfmt(x.v)}${x.l ? ' · ❤️ ' + nfmt(x.l) : ''}${x.c ? ' · 💬 ' + nfmt(x.c) : ''}</span></a></li>`).join('')}</ol>`;
    } catch { el.remove(); }
  }

  // 최근 댓글: <div data-pcrecent="8">
  async function pcRecent(el) {
    if (BOT) { el.remove(); return; }
    try {
      const { comments } = await api('/api/p/recent?n=' + (+el.dataset.pcrecent || 8));
      if (!comments.length) { el.remove(); return; }
      el.innerHTML = `<h2>💬 방금 올라온 댓글</h2><ul class="pc-rc">${comments.map(c => `<li><a href="${esc(c.page)}"><b>${esc(c.nick)}</b>${c.adm ? '<em class="cm-adm">운영자</em>' : ''} <span>${ago(c.created)}</span><p>${esc(c.body)}</p><em class="pc-rt">${esc(c.title || c.page)}</em></a></li>`).join('')}</ul>`;
    } catch { el.remove(); }
  }


  // 개발 Q&A 요약: <div data-devqna="3"> (개발 지식 허브에서 질문 몇 개와 답변 상태만 보여 준다)
  async function devQna(el) {
    const n = +el.dataset.devqna || 3;
    try {
      const { posts } = await api('/api/posts?contest=dev');
      const q = posts.filter(p => p.kind === 'qna'), answered = posts.filter(p => p.cm > 0).length, need = q.filter(p => !p.cm).length;
      el.innerHTML = `<div class="dq-sum"><b>❓ 개발 FAQ</b><span>남겨 주신 질문 ${posts.length}개 · 답변 달린 글 ${answered}개${need ? ` · 답변 기다리는 질문 ${need}개` : ''}</span>
<a class="btn2" href="/dev/faq/">FAQ 보기 · 질문 남기기</a></div>
<ul class="dq-ls">${posts.slice(0, n).map(p => `<li><a href="/dev/faq/#p${p.id}"><b>${esc(p.title)}</b><span>${esc(p.nick || '탈퇴한 회원')} · ${ago(p.created)} · ${p.cm ? '답변 ' + p.cm : '답변 기다림'}</span></a></li>`).join('')}</ul>`;
    } catch { el.remove(); }
  }
  document.querySelectorAll('[data-devqna]').forEach(devQna);
  pcMount();
  document.querySelectorAll('[data-pctop]').forEach(pcTop);
  document.querySelectorAll('[data-pcrecent]').forEach(pcRecent);
  setTimeout(() => pcScan(), 300);

  window.JUP = { api, st, esc, ago, authModal, pcScan, pcPath, teamModal, createTeam, teams, wearAll, ga, poseSrc, POSE_OF, poses: () => POSES };
})();
