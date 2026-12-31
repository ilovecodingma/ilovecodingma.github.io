/* 내 시험 D-day: 가입 없이 브라우저에 저장. 저장하면 모든 페이지 위에 「시험명 D-n · 오늘 할 일」 띠가 뜬다. 시험 목록은 /assets/jam/exams.json. */
(function () {
  'use strict';
  var KEY = 'my_dday', path = location.pathname;
  function ev(m) { try { window.jamEv && window.jamEv('signup_cta_click', 'dd_' + m); } catch (e) {} }
  function kst() { var n = new Date(Date.now() + 9 * 3600e3); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); }
  function left(ds) { var p = ds.split('-'); return Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - kst()) / 864e5); }
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function put(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tag(n) { return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : '종료'; }
  function todo(n) {
    if (n < 0) return ['다음 시험 정하기', '/exam/'];
    if (n <= 1) return ['컨디션 관리·준비물 확인', '/study/exam-d-day-checklist-100-60-30-7/'];
    if (n <= 7) return ['오답노트 복습', '/study/wrong-answer-note-method/'];
    if (n <= 30) return ['기출 한 회분 풀기', '/study/past-exam-three-rounds/'];
    return ['역산 계획 점검', '/study/study-plan-d-day-backward/'];
  }
  function bar() {
    var g = get(); if (!g || document.getElementById('mydd-bar')) return;
    var n = left(g.date), t = todo(n), b = document.createElement('div'); b.id = 'mydd-bar';
    b.setAttribute('style', 'position:sticky;top:0;z-index:50;background:#fffbeb;border-bottom:2px solid #fbbf24;padding:8px 14px;font-size:14px;line-height:1.5;display:flex;gap:10px;align-items:center;flex-wrap:wrap');
    b.innerHTML = '<b>' + esc(g.name) + ' ' + tag(n) + '</b><span>오늘 할 일: <a href="' + t[1] + '" data-mydd="todo">' + t[0] + '</a></span><a href="/study/" style="margin-left:auto">공부 계획</a><button type="button" aria-label="D-day 삭제" style="border:0;background:none;cursor:pointer;font-size:16px">×</button>';
    b.querySelector('button').onclick = function () { put(null); b.remove(); ev('clear'); };
    b.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-mydd]'); if (a) ev('todo'); });
    document.body.insertBefore(b, document.body.firstChild);
  }
  function picker() {
    var anchor = document.querySelector('.ct-paths') || document.querySelector('aside.selfdev') || document.querySelector('main h1') ;
    var bank = /^\/exam\/bank\//.test(path) && document.querySelector('.bk'); if (bank) anchor = bank.lastElementChild || anchor;   // 문제은행은 문제가 먼저, D-day 저장은 맨 아래(2026-12-31)
    var want = /^\/(study|exam)\//.test(path) || /^\/$/.test(path) || document.querySelector('aside.selfdev');
    if (!want || !anchor || document.getElementById('mydd-pick')) return;
    fetch('/assets/jam/exams.json').then(function (r) { return r.json(); }).then(function (X) {
      var L = []; (X.fams || []).forEach(function (f) { (f.exams || []).forEach(function (e) { if (left(e.date) >= 0) L.push(e); }); });
      L.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); if (!L.length) return;
      var box = document.createElement('section'); box.id = 'mydd-pick';
      box.setAttribute('style', 'margin:18px 0;padding:14px 16px;border:2px solid #fbbf24;border-radius:12px;background:#fffbeb;color:#1f2937');
      var cur = get();
      box.innerHTML = '<b>내 시험 D-day 저장</b><p style="margin:6px 0">가입 없이 이 브라우저에 저장됩니다. 저장하면 어느 페이지에서나 남은 날과 오늘 할 일이 위에 표시됩니다.</p><select style="max-width:100%;padding:6px">' + L.map(function (e) { return '<option value="' + e.id + '">' + esc(e.name) + ' · ' + e.date + ' (' + tag(left(e.date)) + ')</option>'; }).join('') + '</select> <button type="button" style="padding:6px 12px;cursor:pointer">저장</button><span id="mydd-msg" style="margin-left:8px"></span>';
      if (cur) box.querySelector('select').value = cur.id;
      box.querySelector('button').onclick = function () {
        var id = box.querySelector('select').value, e = L.filter(function (x) { return x.id === id; })[0]; if (!e) return;
        put({ id: e.id, name: e.name, date: e.date }); var o = document.getElementById('mydd-bar'); if (o) o.remove(); bar();
        document.getElementById('mydd-msg').textContent = '저장했습니다 — ' + tag(left(e.date)); ev('save');
      };
      anchor.parentNode.insertBefore(box, anchor.tagName === 'ASIDE' ? anchor : anchor.nextSibling);
    }).catch(function () {});
  }
  function init() { bar(); picker(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
