/* 시험 일정 페이지의 「이 시험 내 목표로」 카드. 누르면 목표를 잠깐 저장해 두고(가입 전이면 로그인창), /me/ 에서 D-day 플랜으로 자동 등록된다. */
(function () {
  'use strict';
  var box = document.getElementById('xgoal'); if (!box) return;
  var id = box.getAttribute('data-id') || '';
  function ds(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var tok = ''; try { tok = localStorage.getItem('jupjup_tok') || ''; } catch (e) {}
  var v = 'A'; try { v = localStorage.getItem('jam_ab') || ''; if (v !== 'A' && v !== 'B') { v = Math.random() < .5 ? 'A' : 'B'; localStorage.setItem('jam_ab', v); } } catch (e) { v = 'A'; }
  fetch('/assets/jam/exams.json?d=' + ds(new Date())).then(function (r) { return r.json(); }).then(function (X) {
    var fam = null, ex = null;
    (X.fams || []).forEach(function (f) { (f.exams || []).forEach(function (e) { if (e.id === id) { fam = f; ex = e; } }); });
    if (!ex && X.all && X.all[id]) { fam = { k: X.all[id][0] }; ex = { id: id, name: X.all[id][1], date: X.all[id][2] }; }
    if (!ex || !ex.date) return;
    var t0 = new Date(); t0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
    var p = ex.date.split('-'), end = new Date(+p[0], +p[1] - 1, +p[2]);
    var left = Math.round((end - t0) / 86400000); if (left < 0) return;
    var css = document.createElement('style');
    css.textContent = '#xgoal .xg{margin:22px 0;padding:18px;border:1px solid #dce1e7;border-radius:4px;background:#fafbfc;color:inherit}' +
      '#xgoal h2{margin:0 0 4px;font-size:19px;border:0;padding:0}#xgoal .dd{display:inline-block;margin-left:8px;padding:2px 9px;border-radius:99px;background:#eef2f6;color:#3b4754;font:700 13px/1.6 inherit}' +
      '#xgoal p{margin:6px 0}#xgoal ul{margin:8px 0 0;padding-left:18px;font-size:14px;opacity:.9}' +
      '#xgoal .b{margin-top:10px;padding:11px 18px;border-radius:9px;border:0;background:#1f4b7a;color:#fff;font:800 15px/1 inherit;cursor:pointer}';
    document.head.appendChild(css);
    var title = (ex.name || '이 시험') + ' 일정 저장하기';
    var line = '시험일까지 남은 날과 할 일을 저장해 둘 수 있습니다.';
    var btn = '목표로 저장';
    var ul = tok ? '' : '<p>저장하려면 가입이 필요합니다. 일정 보기와 문제 풀기는 가입하지 않아도 됩니다.</p>';
    box.innerHTML = '<div class="xg"><h2>' + esc(title) + '<span class="dd">D-' + left + '</span></h2><p>' + esc(line) + '</p><button type="button" class="b" id="xgb">' + esc(btn) + '</button>' + ul + '</div>';
    document.getElementById('xgb').onclick = function () {
      try { localStorage.setItem('jam_pend', JSON.stringify({ fam: fam.k, eid: id, gdate: ex.date, t: Date.now() })); } catch (e) {}
      try { if (window.jamEv) window.jamEv('signup_cta_click', 'xg_' + v + '_' + id); } catch (e) {}
      function go() { location.href = '/me/'; }
      if (tok) return go();
      if (window.JUP && JUP.authModal) JUP.authModal(go); else go();
    };
  }).catch(function () {});
})();
