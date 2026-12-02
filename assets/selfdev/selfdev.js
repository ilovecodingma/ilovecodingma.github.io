/* 자기개발 블록 클릭 측정: 기존 이벤트(signup_cta_click)에 meta=selfdev_<경로> 로 구분해 보낸다 */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-selfdev]');
    if (!a || !window.jamEv) return;
    try { window.jamEv('signup_cta_click', 'sd_' + (a.getAttribute('href') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 50)); } catch (x) {}
  }, true);
})();
