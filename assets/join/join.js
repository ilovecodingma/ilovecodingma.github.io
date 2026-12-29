// 가입 유도 카드(2026-10-20). 2026-12-29: 11/27 메일 개편에 맞춰 분야(sdt)·메일 받기(xm)로 저장하고, 「확정되면 메일로 받기」(data-w → gw)를 더했다. 팝업·자동 이동 없음.
(function () {
  var LS = 'jupjup_join_t', MAP = { recipe: ['health'], apply: ['money', 'house'], contest: ['contest'], issue: ['issue'] };
  function list(s) { return String(s || '').split(',').filter(Boolean); }
  function has(P, w, t, e) {
    P = P || {};
    if (e) return P.xm === '1' && list(P.exams).indexOf(e) >= 0;
    if (w) return list(P.gw).indexOf(w) >= 0;
    var c = list(P.sdt), m = MAP[t] || [];
    return P.xm === '1' && m.length > 0 && m.every(function (x) { return c.indexOf(x) >= 0; });
  }
  function boot(tries) {
    var J = window.JUP;
    if (!J) { if (tries < 40) setTimeout(function () { boot(tries + 1); }, 100); return; }
    var cards = [].slice.call(document.querySelectorAll('.jn[data-t],.jn[data-w],.jn[data-e]'));
    var toast = function (m) { var t = document.createElement('div'); t.className = 'jn-t'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); };
    var mark = function (el) {
      var at = el.dataset.w ? '/me/#watch' : '/me/#topics';
      el.classList.add('done'); var b = el.querySelector('.jn-b'); if (b) { b.textContent = '신청 완료'; b.onclick = function () { location.href = at; }; }
      var s = el.querySelector('small'); if (s) s.innerHTML = '마이페이지에서 확인하거나 해지할 수 있습니다. <a href="' + at + '">확인하기</a>';
    };
    var askMail = function (el) {   // 카카오 가입자는 이메일이 없다 → 받을 주소를 한 번 묻는다
      if (!el || el.querySelector('.jn-m')) return;
      var f = document.createElement('form'); f.className = 'jn-m';
      f.innerHTML = '<label>메일 받을 주소를 적어 주세요. 카카오 가입에는 이메일이 들어 있지 않습니다.<input type="email" required maxlength="80" autocomplete="email" placeholder="이메일"></label><button class="jn-b" type="submit">저장</button><p role="alert"></p>';
      f.onsubmit = function (e) {
        e.preventDefault(); var v = f.querySelector('input').value.trim(), er = f.querySelector('p');
        if (!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(v)) { er.textContent = '이메일 형식을 확인해 주세요.'; return; }
        J.api('/api/me').then(function (me) { var d = {}, k, P = me.prefs || {}; for (k in P) d[k] = P[k]; d.ml = v; return J.api('/api/prefs', { method: 'POST', body: { data: d } }); })
          .then(function () { f.remove(); toast('저장했습니다. 이 주소로 보내 드립니다.'); }).catch(function () { er.textContent = '저장하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.'; });
      };
      el.appendChild(f);
    };
    var needMail = function (me, P) { return !me.email && !(P || {}).ml; };
    var paint = function (P) { cards.forEach(function (c) { if (has(P, c.dataset.w, c.dataset.t, c.dataset.e)) mark(c); }); };
    var subscribe = function (v) {
      var w = v.slice(0, 2) === 'w:' ? v.slice(2) : '', t = w ? '' : v.replace(/^t:/, '');
      return J.api('/api/me').then(function (me) {
        var P = me.prefs || {}, d = {}, k; for (k in P) d[k] = P[k];
        if (v.slice(0, 2) === 'e:') { var x = list(P.exams), e = v.slice(2); if (!/^[a-z]+$/.test(e)) throw new Error('exam'); if (x.indexOf(e) < 0) x.push(e); d.exams = x.join(','); if (P.xm !== '1' || !P.xf) d.xf = P.xf || 'w'; d.xm = '1'; }
        else if (w) { var g = list(P.gw); if (g.indexOf(w) < 0) g.push(w); d.gw = g.join(','); }
        else {
          if (!MAP[t]) throw new Error('topic');
          var c = list(P.sdt); MAP[t].forEach(function (x) { if (c.indexOf(x) < 0) c.push(x); }); d.sdt = c.join(','); d.xm = '1';
        }
        return J.api('/api/prefs', { method: 'POST', body: { data: d } }).then(function () { try { J.ga && J.ga('join_topic', { topic: v.slice(2) }); } catch (e) {} d.__ask = needMail(me, P); return d; });
      });
    };
    var pend = ''; try { pend = localStorage.getItem(LS) || ''; } catch (e) {}
    if (J.st && J.st.t) {
      if (pend) { try { localStorage.removeItem(LS); } catch (e) {} subscribe(pend).then(function (d) { toast(d.__ask ? '신청했습니다. 메일 받을 주소를 적어 주세요.' : '신청했습니다. 가입한 이메일로 보내 드립니다.'); paint(d); if (d.__ask) askMail(document.querySelector('.jn.done')); }).catch(function () {}); }
      else if (cards.length) J.api('/api/me').then(function (me) { paint(me.prefs); if (needMail(me, me.prefs)) askMail(document.querySelector('.jn.done')); }).catch(function () {});
    }
    cards.forEach(function (c) {
      var b = c.querySelector('.jn-b'); if (!b) return;
      b.onclick = function () {
        var v = c.dataset.e ? 'e:' + c.dataset.e : c.dataset.w ? 'w:' + c.dataset.w : 't:' + c.dataset.t;
        if (!(J.st && J.st.t)) { try { localStorage.setItem(LS, v); } catch (e) {} try { J.ga && J.ga('join_click', { topic: v.slice(2) }); } catch (e) {} J.authModal(function () { location.reload(); }); return; }
        b.disabled = true;
        subscribe(v).then(function (d) { mark(c); b.disabled = false; if (d.__ask) askMail(c); else toast('신청했습니다. 가입한 이메일로 보내 드립니다.'); }).catch(function () { b.disabled = false; toast('지금은 신청할 수 없습니다. 잠시 뒤에 다시 시도해 주세요.'); });
      };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(0); }); else boot(0);
})();
