// 회원 전용 분석 자료: 로그인한 사람에게만 표를 불러온다(2026-12-31)
(function () {
  var L = [].slice.call(document.querySelectorAll('.mem[data-k]'));
  if (!L.length) return;
  function load(J, el) {
    var b = el.querySelector('.mem-b'), s = el.querySelector('.mem-s');
    if (b) { b.disabled = true; b.textContent = '불러오는 중입니다'; }
    J.api('/api/mem?k=' + encodeURIComponent(el.dataset.k)).then(function (d) {
      el.classList.add('open'); el.innerHTML = d.body;
    }).catch(function (e) {
      if (b) { b.disabled = false; b.textContent = '다시 불러오기'; if (/로그인/.test((e && e.message) || '')) { b.textContent = '다시 로그인하기'; b.onclick = function () { J.authModal(function () { location.reload(); }); }; } }
      if (s) s.textContent = (e && e.message) || '불러오지 못했습니다. 잠시 뒤에 다시 시도해 주세요.';
    });
  }
  (function boot(n) {
    var J = window.JUP;
    if (!J) { if (n < 40) setTimeout(function () { boot(n + 1); }, 100); return; }
    var on = J.st && J.st.t;
    L.forEach(function (el) {
      el.querySelector('.mem-b').onclick = function () {
        if (J.st && J.st.t) { load(J, el); return; }
        try { J.ga && J.ga('mem_click', { k: el.dataset.k }); } catch (e) {}
        J.authModal(function () { location.reload(); });
      };
      if (on) load(J, el);
    });
  })(0);
})();
