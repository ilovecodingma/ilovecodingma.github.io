/* 오늘의 3문제 — 가입 없이 푼다. 날마다 문제가 바뀌고, 연속 일수는 이 브라우저에 쌓인다. */
(function () {
  'use strict';
  var box = document.getElementById('d3'); if (!box) return;
  var K = 'jam_d3', tok = '';
  try { tok = localStorage.getItem('jupjup_tok') || ''; } catch (e) {}
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ld() { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } }
  function sv(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function ds(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function streak(o, today) {
    var n = 0, d = new Date(today + 'T00:00:00'), x = o.days || {};
    if (!x[ds(d)]) d.setDate(d.getDate() - 1);
    while (x[ds(d)] != null) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function join() { if (window.JUP && JUP.authModal) JUP.authModal(function () { location.reload(); }); else location.href = '/me/'; }
  var css = document.createElement('style');
  css.textContent = '#d3 .d3{margin:18px 0;padding:18px;border:1px solid rgba(108,123,255,.5);border-radius:14px;background:linear-gradient(135deg,rgba(108,123,255,.14),rgba(255,92,154,.10));color:inherit}' +
    '#d3 h2{margin:0 0 4px;font-size:20px;border:0;padding:0}#d3 .st{display:inline-block;margin-left:8px;padding:2px 9px;border-radius:99px;background:#ff5c9a;color:#fff;font:800 13px/1.6 inherit}' +
    '#d3 p{margin:6px 0}#d3 .q{margin:14px 0;padding-top:10px;border-top:1px dashed rgba(255,255,255,.18)}#d3 .bn{font-size:12.5px;opacity:.7}' +
    '#d3 .o{display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.18);color:inherit;font:inherit;cursor:pointer}' +
    '#d3 .o:hover{border-color:#ff5c9a}#d3 .o.ok{border-color:#3ecf8e;background:rgba(62,207,142,.18)}#d3 .o.no{border-color:#ff4d6d;background:rgba(255,77,109,.18)}' +
    '#d3 .e{white-space:pre-line;font-size:14px;opacity:.9;margin-top:6px}#d3 .b{display:inline-block;margin:8px 8px 0 0;padding:10px 16px;border-radius:9px;border:0;background:linear-gradient(90deg,#6c7bff,#ff5c9a);color:#fff;font:800 15px/1 inherit;cursor:pointer;text-decoration:none}' +
    '#d3 .b.g{background:transparent;border:1px solid rgba(255,255,255,.3)}';
  document.head.appendChild(css);
  var fam = '', seq = 0;
  window.D3load = function (f) { fam = f || ''; run(); };   // 첫 화면 「내 시험」이 시험을 고르면 그 과목 문제로 바꾼다
  function run() { var my = ++seq; fetch('/assets/daily/' + (fam ? 'f-' + fam : 'today') + '.json?d=' + ds(new Date())).then(function (r) { return r.json(); }).then(function (D) {
    if (my !== seq) return;
    var o = ld(); o.days = o.days || {};
    var qs = D.qs || []; if (!qs.length) return;
    var day = ds(new Date()), st = streak(o, day);
    function head() { return '<h2>오늘의 3문제' + (st ? '<span class="st">' + st + '일 연속</span>' : '') + '</h2>'; }
    if (o.days[day] != null && (o.df || '') === fam) { done(o.days[day], true); return; }
    box.innerHTML = '<div class="d3">' + head() + '<p>' + (st ? '어제까지 ' + st + '일 연속으로 풀었습니다.' : '가입하지 않아도 하루에 세 문제를 풀 수 있습니다.') + '</p><button class="b" type="button" id="d3s">오늘 문제 풀기</button> <a class="b g" href="/exam/bank/">문제은행 전체</a></div>';
    document.getElementById('d3s').onclick = start;
    function start() {
      var ok = 0, cnt = 0, h = '<div class="d3">' + head();
      qs.forEach(function (q, i) {
        h += '<div class="q" data-i="' + i + '"><div class="bn">' + esc(q.bn) + '</div><p><b>' + (i + 1) + '.</b> ' + esc(q.q) + '</p>' + q.c.map(function (c, k) { return '<button type="button" class="o" data-k="' + k + '">' + esc(c) + '</button>'; }).join('') + '<div class="e" hidden></div></div>';
      });
      box.innerHTML = h + '</div>';
      box.querySelectorAll('.q').forEach(function (el) {
        var q = qs[+el.getAttribute('data-i')];
        el.querySelectorAll('.o').forEach(function (b) {
          b.onclick = function () {
            if (el.getAttribute('data-d')) return; el.setAttribute('data-d', '1');
            var k = +b.getAttribute('data-k'), right = k === q.a; if (right) ok++;
            b.classList.add(right ? 'ok' : 'no'); if (!right) el.querySelectorAll('.o')[q.a].classList.add('ok');
            var e = el.querySelector('.e'); e.hidden = false; e.textContent = (right ? '정답입니다. ' : '오답입니다. 정답은 ' + (q.a + 1) + '번. ') + (q.e || '');
            if (++cnt === qs.length) {
              o.days[day] = ok; o.df = fam; sv(o);
              try { if (window.jamQ) window.jamQ('daily3', qs.length, Math.round(ok / qs.length * 100)); } catch (x) {}
              setTimeout(function () { st = streak(o, day); done(ok, false); }, 300);
            }
          };
        });
      });
    }
    function done(score, again) {
      st = streak(o, day);
      var r = '<div class="d3">' + head() + '<p><b>' + score + '/' + qs.length + '</b> ' + (again ? '오늘 문제는 이미 풀었습니다. 내일 새 문제가 나옵니다.' : (score === qs.length ? '모두 맞혔습니다.' : '틀린 문제는 풀이를 확인해 보세요.')) + '</p>';
      if (st >= 2) r += '<p>' + st + '일 연속으로 풀었습니다.</p>';
      if (!tok) r += '<p>기록은 이 브라우저에만 남습니다. 가입하면 계정에 저장됩니다.</p><button class="b" type="button" id="d3j">가입하기</button>';
      r += '<a class="b g" href="/exam/bank/">더 풀기 · 문제은행</a></div>';
      if (again) box.innerHTML = r; else box.insertAdjacentHTML('beforeend', r.replace(head(), '<h2>결과</h2>'));   // 풀이가 사라지지 않게 문제 아래에 붙인다
      var j = document.getElementById('d3j'); if (j) j.onclick = join;
    }
  }).catch(function () {}); }
  if (!box.hasAttribute('data-wait')) run();
})();
