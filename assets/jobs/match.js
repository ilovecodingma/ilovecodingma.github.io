/* 이력서 PDF → 맞는 회사. PDF 읽기(pdf.js)와 임베딩(multilingual-e5-small, TensorFlow.js WebGL)을 모두 브라우저 안에서 한다. 이력서 내용은 어디에도 보내지 않는다. */
(function () {
  'use strict';
  var A = '/assets/jobs/', V = '', $ = function (i) { return document.getElementById(i); };
  var PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/', TFJS = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
  var root = $('rj'); if (!root) return; V = '?v=' + root.dataset.v;
  var D, vec, M, me, busy = false, showAll = false;
  var ED = [['상관없음', 9], ['고졸', 1], ['전문대졸', 2], ['대졸', 3], ['석사', 4], ['박사', 5]];
  var RG = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  var FULL = { '충청북도': '충북', '충청남도': '충남', '전라북도': '전북', '전북특별자치도': '전북', '전라남도': '전남', '경상북도': '경북', '경상남도': '경남' };
  function st(t, p, bad) { var e = $('rj-st'); e.className = 'rj-st' + (bad ? ' bad' : ''); e.innerHTML = ''; if (!t) return; var s = document.createElement('span'); s.textContent = t; e.appendChild(s); if (p != null) { var b = document.createElement('progress'); b.max = 1; b.value = p; e.appendChild(b); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function js(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = function () { no(new Error('load ' + u)); }; document.head.appendChild(s); }); }
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  /* ---------- PDF ---------- */
  async function readPdf(file) {
    if (!window.pdfjsLib) await js(PDFJS + 'build/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'build/pdf.worker.min.js';
    var pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/', isEvalSupported: false }).promise, out = [];
    for (var p = 1; p <= Math.min(pdf.numPages, 12); p++) {
      var c = await (await pdf.getPage(p)).getTextContent(), y = null, x = null, s = '';
      c.items.forEach(function (t) {
        if (!t.str) return; var ty = t.transform[5], tx = t.transform[4], h = Math.abs(t.transform[3]) || 10;
        if (y !== null && Math.abs(ty - y) > h * .6) s += '\n'; else if (x !== null && tx - x > h * .25) s += ' ';
        s += t.str; y = ty; x = tx + t.width;
      });
      out.push(s);
    }
    pdf.destroy(); return out.join('\n').normalize('NFKC');
  }

  /* ---------- 이력서에서 조건 읽기 ---------- */
  function months(t) {
    var m, n = 0, R = /((?:19|20)\d\d)\s*[.\-\/년]\s*(\d{1,2})?[^\n~\-–—]{0,8}[~\-–—]\s*(?:((?:19|20)\d\d)\s*[.\-\/년]\s*(\d{1,2})?|현재|재직)/g, now = new Date();
    t.split('\n').forEach(function (l) {
      if (/학교|대학|학원|병역|군필|복무|전역|수료|교육/.test(l)) return; R.lastIndex = 0;
      while ((m = R.exec(l))) { var a = m[1] * 12 + (+(m[2] || 1)), b = m[3] ? m[3] * 12 + (+(m[4] || 12)) : now.getFullYear() * 12 + now.getMonth() + 1; if (b > a && b - a < 480) n += b - a; }
    });
    return n;
  }
  function parse(t) {
    var r = { sk: [], n: [], rg: '', ed: 9, cr: '', yr: 0, text: t }, k;
    for (k in D.sk) if (new RegExp(D.sk[k][0], 'i').test(t)) { r.sk.push(k); if (r.n.indexOf(D.sk[k][1]) < 0 && ['영어', '중국어', '일본어', '한국사', '엑셀', '컴퓨터활용능력'].indexOf(k) < 0) r.n.push(D.sk[k][1]); }
    var h = t.slice(0, 1500); for (k in FULL) h = h.split(k).join(FULL[k]);
    var ad = h.match(/(?:희망\s*(?:근무)?\s*지역|주\s*소|거주지)[^가-힣]{0,6}([가-힣]{2})/), at = 1e9;
    if (ad && RG.indexOf(ad[1]) >= 0) r.rg = ad[1];
    else RG.forEach(function (g) { var m = new RegExp(g + '(?:특별시|광역시|특별자치시|특별자치도|시|도)?\\s+[가-힣]{1,5}(?:시|군|구)(?![가-힣])').exec(h); if (m && m.index < at) { at = m.index; r.rg = g; } });
    if (/박사\s*(?:학위|졸업|취득)|공학박사|이학박사/.test(t)) r.ed = 5; else if (/석사\s*(?:학위|졸업|취득)|대학원[^\n]{0,20}졸업|공학석사|이학석사/.test(t)) r.ed = 4;
    else if (/(?<!전문)대학교|학사/.test(t)) r.ed = 3; else if (/전문대|폴리텍|전문학사|[가-힣]대학(?!교|원)/.test(t)) r.ed = 2; else if (/고등학교|고졸/.test(t)) r.ed = 1;
    var y = t.match(/(?:총\s*경력|경력)\s*[:：(]?\s*(?:총\s*)?(\d{1,2})\s*년/); r.yr = y ? +y[1] : Math.floor(months(t) / 12);
    if (/신입/.test(t.slice(0, 600)) && !r.yr) r.cr = 'new'; else if (r.yr >= 1) r.cr = 'exp';
    return r;
  }

  /* ---------- 임베딩 ---------- */
  function Tok(v) { this.m = new Map(); this.ml = 0; var mn = 0; for (var i = 4; i < v.length; i++) { this.m.set(v[i][0], [i, v[i][1]]); if (v[i][0].length > this.ml) this.ml = v[i][0].length; if (v[i][1] < mn) mn = v[i][1]; } this.u = mn - 10; }
  Tok.prototype.ids = function (s) {
    var t = '▁' + s.normalize('NFKC').replace(/\s+/g, ' ').trim().replace(/ /g, '▁'), n = t.length, b = new Float64Array(n + 1).fill(-1e18), k = new Array(n + 1), i, j, e; b[0] = 0;
    for (i = 0; i < n; i++) { if (b[i] < -1e17) continue; var one = false; for (j = i + 1; j <= Math.min(n, i + this.ml); j++) { e = this.m.get(t.slice(i, j)); if (e) { if (j === i + 1) one = true; if (b[i] + e[1] > b[j]) { b[j] = b[i] + e[1]; k[j] = [i, e[0]]; } } } if (!one && b[i] + this.u > b[i + 1]) { b[i + 1] = b[i] + this.u; k[i + 1] = [i, 3]; } }
    var o = []; for (i = n; i > 0; i = k[i][0]) if (!(k[i][1] === 3 && o[o.length - 1] === 3)) o.push(k[i][1]); return o.reverse();
  };
  async function part(u, f) {
    var c = null, r; try { c = await caches.open('rj-model-1'); r = await c.match(u); } catch (e) { }
    if (r) { var b0 = await r.arrayBuffer(); f(b0.byteLength); return b0; }
    r = await fetch(u); if (!r.ok) throw new Error('model ' + r.status);
    var rd = r.body.getReader(), a = [], n = 0, x; while (!(x = await rd.read()).done) { a.push(x.value); n += x.value.length; f(x.value.length); }
    var b = new Uint8Array(n), o = 0; a.forEach(function (q) { b.set(q, o); o += q.length; });
    if (c) try { await c.put(u, new Response(b)); } catch (e) { } return b.buffer;
  }
  async function model() {
    if (M) return M;
    if (!window.tf) await js(TFJS);
    var gl = false; try { gl = await tf.setBackend('webgl'); } catch (e) { } if (!gl) { await tf.setBackend('cpu'); } await tf.ready();
    var B = A + 'model/', c = await (await fetch(B + 'config.json?m=1')).json(), done = 0, vj = fetch(B + 'vocab.json?m=1').then(function (r) { return r.json(); });
    var bf = new Uint8Array(c.bytes), o = 0, ps = await Promise.all(c.files.map(function (f) { return part(B + f + '?m=1', function (n) { done += n; st('비교 모델 받는 중 (처음 한 번)', Math.min(1, done / c.bytes)); }); }));
    ps.forEach(function (p) { bf.set(new Uint8Array(p), o); o += p.byteLength; });
    st('모델 준비 중'); await tick();
    var w = {}, em;
    c.tensors.forEach(function (t) {
      var n = t.shape.reduce(function (a, b) { return a * b; }, 1), d = t.shape[1] || 1;
      if (t.q) { var s = new Float32Array(bf.buffer, t.soff, t.shape[0]), q = new Int8Array(bf.buffer, t.off, n); if (t.name === 'emb') { em = { s: s, q: q, d: d }; return; } var a = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = q[i] * s[(i / d) | 0]; w[t.name] = tf.tensor(a, t.shape); }
      else { var fa = new Float32Array(bf.buffer, t.off, n); if (t.name === 'pos' || t.name === 'type') w[t.name] = fa; else w[t.name] = tf.tensor(fa.slice(), t.shape); }
    });
    M = { c: c, w: w, em: em, tk: new Tok(await vj), gl: gl }; return M;
  }
  async function embed(ids) {
    var c = M.c, w = M.w, d = c.dim, L = ids.length, x0 = new Float32Array(L * d), i, j;
    for (i = 0; i < L; i++) for (j = 0; j < d; j++) x0[i * d + j] = M.em.q[ids[i] * d + j] * M.em.s[ids[i]] + w.pos[i * d + j] + w.type[j];
    var out = tf.tidy(function () {
      function ln(x, p) { var m = tf.moments(x, -1, true); return x.sub(m.mean).div(m.variance.add(1e-7).sqrt()).mul(w[p + '.weight']).add(w[p + '.bias']); }
      function fc(x, p) { return tf.matMul(x, w[p + '.weight'], false, true).add(w[p + '.bias']); }
      var x = ln(tf.tensor2d(x0, [L, d]), 'eln'), H = c.heads, dk = d / H;
      for (var l = 0; l < c.layers; l++) {
        var h = ['q', 'k', 'v'].map(function (n) { return fc(x, l + '.' + n).reshape([L, H, dk]).transpose([1, 0, 2]); });
        var a = tf.softmax(tf.matMul(h[0], h[1], false, true).div(Math.sqrt(dk)));
        x = ln(x.add(fc(tf.matMul(a, h[2]).transpose([1, 0, 2]).reshape([L, d]), l + '.o')), l + '.ln1');
        var g = fc(x, l + '.i'); g = g.mul(tf.erf(g.div(Math.SQRT2)).add(1).mul(.5));
        x = ln(x.add(fc(g, l + '.p')), l + '.ln2');
      }
      var y = x.mean(0); return y.div(y.norm());
    });
    var r = await out.data(); out.dispose(); return r;
  }
  async function semantic(t) {
    if (vec.length % D.jobs.length || vec.length / D.jobs.length !== 384) throw new Error('vec'); await model(); var pre = M.tk.ids('query:'), all = M.tk.ids(t.replace(/\S+@\S+|01\d[-. ]?\d{3,4}[-. ]?\d{4}|\d{6}-?\d{7}/g, ' ')), C = 230, ch = [], i;
    for (i = 0; i < all.length && ch.length < 6; i += C) if (all.length - i > 20 || !ch.length) ch.push(all.slice(i, i + C));
    var N = D.jobs.length, d = M.c.dim, S = new Float32Array(N), mx = new Float32Array(N).fill(-1);
    for (i = 0; i < ch.length; i++) {
      st('이력서와 공고 비교 중', i / ch.length); await tick();
      var e = await embed([0].concat(pre, ch[i], [2]));
      for (var n = 0; n < N; n++) { var s = 0, q = 0; for (var j = 0; j < d; j++) { var v = vec[n * d + j]; s += v * e[j]; q += v * v; } s /= Math.sqrt(q) || 1; S[n] += s / ch.length; if (s > mx[n]) mx[n] = s; }
    }
    for (i = 0; i < N; i++) S[i] = (S[i] + mx[i]) / 2;
    var o = Array.from(S).sort(function (a, b) { return a - b; }), lo = o[(N * .05) | 0], hi = o[N - 1]; return S.map(function (z) { return Math.max(0, Math.min(1, (z - lo) / (hi - lo || 1))); });
  }

  /* ---------- 순위와 화면 ---------- */
  function rank() {
    var td = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), out = [], hid = 0;
    D.jobs.forEach(function (j, i) {
      if (j.d < td) return;
      var ok = [], no = [], s = me.sem ? me.sem[i] * 50 : 0, sk = j.s.filter(function (x) { return me.sk.indexOf(x) >= 0; }), nc = j.n.filter(function (x) { return me.n.indexOf(x) >= 0; });
      if (sk.length) { s += Math.min(15, 8 + sk.length * 3); ok.push(sk.slice(0, 3).join(', ')); }
      if (nc.length) { s += 15; ok.push('직무 ' + D.ncs[nc[0]]); }
      if (!me.rg) s += 5; else if (j.r.indexOf(me.rg) >= 0) { s += 12; ok.push(me.rg + ' 근무'); } else if (/전국|해외/.test(j.r)) s += 5; else no.push('근무지 ' + j.r);
      if (me.n.length && j.n.length && !nc.length) { s -= sk.length ? 6 : 22; no.push('직무 ' + D.ncs[j.n[0]]); }
      var bad = false;
      if (me.ed !== 9) { if (j.e > me.ed) { bad = true; no.push('학력 ' + j.et); } else { s += 4; if (j.e) ok.push('학력 충족'); } }
      if (me.cr) { var N = /신입/.test(j.c), X = /경력/.test(j.c); if (me.cr === 'new' && X && !N) { bad = true; no.push('경력직 공고'); } else if (me.cr === 'exp' && X) { s += 4; ok.push('경력 지원 가능'); } else if (me.cr === 'new' && N) { s += 4; ok.push('신입 지원 가능'); } }
      if (bad && !showAll) { hid++; return; }
      if (bad) s -= 25;
      out.push({ j: j, s: Math.max(1, Math.min(99, Math.round(s))), ok: ok, no: no });
    });
    out.sort(function (a, b) { return b.s - a.s || (a.j.d < b.j.d ? -1 : 1); });
    var g = [], ix = {}; out.forEach(function (o) { var k = o.j.o; if (ix[k] == null) { ix[k] = g.length; g.push({ o: k, a: [] }); } g[ix[k]].a.push(o); });
    return { g: g, hid: hid };
  }
  function opt(a, v) { return a.map(function (x) { return '<option value="' + esc(x[1]) + '"' + (String(x[1]) === String(v) ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join(''); }
  function drawMe() {
    $('rj-me').innerHTML = '<section class="rj-me"><h2>이력서에서 읽은 조건</h2><p class="rj-note">틀린 것이 있으면 고치세요. 결과가 바로 바뀝니다.</p><div class="rj-f">'
      + '<label>희망 지역<select data-k="rg">' + opt([['전국', '']].concat(RG.map(function (r) { return [r, r]; })), me.rg) + '</select></label>'
      + '<label>학력<select data-k="ed">' + opt(ED, me.ed) + '</select></label>'
      + '<label>경력<select data-k="cr">' + opt([['상관없음', ''], ['신입', 'new'], ['경력' + (me.yr ? ' ' + me.yr + '년' : ''), 'exp']], me.cr) + '</select></label></div>'
      + '<fieldset><legend>희망 직무</legend><div class="rj-n">' + D.ncs.map(function (n, i) { return '<label><input type="checkbox" value="' + i + '"' + (me.n.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(n) + '</span></label>'; }).join('') + '</div></fieldset>'
      + (me.sk.length ? '<p class="rj-sk"><b>찾은 자격·기술</b> ' + me.sk.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</p>' : '') + '</section>';
  }
  function draw(more) {
    var r = rank(), n = more || 10, h = '<section class="rj-res"><div class="rj-top"><h2>맞는 회사</h2><button type="button" id="rj-pdf">결과 PDF로 저장</button></div>';
    h += '<p class="rj-note">' + esc(D.at) + ' 수집 공고 기준입니다. 적합도는 이력서와 공고가 비슷한 정도이며 합격 가능성이 아닙니다.' + (me.sem ? '' : ' 이 기기에서는 문장 비교를 쓸 수 없어 조건만으로 골랐습니다.') + '</p>';
    if (!r.g.length) h += '<p>조건에 맞는 공고가 없습니다. 지역이나 직무를 넓혀 보세요.</p>';
    h += '<ol class="rj-l">' + r.g.slice(0, n).map(function (g) {
      return '<li><div class="rj-h"><h3>' + esc(g.o) + '</h3><span class="rj-s">적합도 <b>' + g.a[0].s + '</b></span></div>' + g.a.slice(0, 3).map(function (o) {
        var j = o.j; return '<div class="rj-j"><a href="https://job.alio.go.kr/recruitview.do?idx=' + j.i + '" target="_blank" rel="noopener nofollow">' + esc(j.t) + '</a><p>' + [j.w, j.r, j.c, j.p, j.m, '마감 ' + j.d.slice(5).replace('-', '.')].filter(Boolean).map(esc).join(' · ') + '</p><p class="rj-c">' + o.ok.map(function (x) { return '<span class="y">' + esc(x) + '</span>'; }).join('') + o.no.map(function (x) { return '<span class="n">' + esc(x) + '</span>'; }).join('') + '</p></div>';
      }).join('') + (g.a.length > 3 ? '<p class="rj-note">이 기관의 다른 공고 ' + (g.a.length - 3) + '건이 더 있습니다.</p>' : '') + '</li>';
    }).join('') + '</ol><div class="rj-b">' + (r.g.length > n ? '<button type="button" id="rj-more">회사 더 보기</button>' : '') + (r.hid || showAll ? '<label><input type="checkbox" id="rj-all"' + (showAll ? ' checked' : '') + '> 학력·경력 조건이 안 맞는 공고도 보기' + (r.hid ? ' (' + r.hid + '건)' : '') + '</label>' : '') + '</div>';
    var q = me.sk.filter(function (s) { return ['영어', '한국사', '문서작성·행정', '엑셀', '컴퓨터활용능력'].indexOf(s) < 0; })[0] || me.sk[0] || (me.n.length ? D.ncs[me.n[0]].split('·')[0] : ''), k = encodeURIComponent((me.rg ? me.rg + ' ' : '') + q);
    if (q) h += '<div class="rj-p"><h3>민간 회사도 찾아보기</h3><p>이력서에서 찾은 「' + esc((me.rg ? me.rg + ' ' : '') + q) + '」로 검색합니다. 누를 때만 이 단어가 해당 사이트로 전달됩니다.</p><p><a href="https://www.saramin.co.kr/zf_user/search?searchword=' + k + '" target="_blank" rel="noopener nofollow">사람인</a><a href="https://www.jobkorea.co.kr/Search/?stext=' + k + '" target="_blank" rel="noopener nofollow">잡코리아</a><a href="https://www.work24.go.kr/" target="_blank" rel="noopener nofollow">고용24</a></p></div>';
    $('rj-out').innerHTML = h + '</section>';
    $('rj-pdf').onclick = function () { document.body.classList.add('rj-print'); window.print(); document.body.classList.remove('rj-print'); };
    if ($('rj-more')) $('rj-more').onclick = function () { draw(n + 10); };
    if ($('rj-all')) $('rj-all').onchange = function () { showAll = this.checked; draw(n); };
  }
  $('rj-me').addEventListener('change', function (e) {
    var t = e.target; if (!me) return;
    if (t.dataset.k) me[t.dataset.k] = t.dataset.k === 'ed' ? +t.value : t.value; else if (t.type === 'checkbox') me.n = [].map.call($('rj-me').querySelectorAll('.rj-n input:checked'), function (x) { return +x.value; });
    draw();
  });
  async function run(get) {
    if (busy) return; busy = true; root.classList.add('busy');
    try {
      st('이력서 읽는 중');
      if (!D) { var dj = await (await fetch(A + 'data.json?d=' + Math.floor(Date.now() / 36e5))).json(); vec = new Int8Array(await (await fetch(A + 'vec.bin?v=' + dj.v)).arrayBuffer()); D = dj; }
      var t = await get();
      if (t.replace(/\s/g, '').length < 40) { st('글자를 찾지 못했습니다. 스캔한 PDF라면 내용을 아래 칸에 붙여 넣어 주세요.', null, true); root.querySelector('.rj-paste').open = true; return; }
      me = parse(t); drawMe();
      try { me.sem = await semantic(t); } catch (e) { console.warn('임베딩 사용 불가', e); me.sem = null; }
      me.text = ''; st(''); draw(); $('rj-me').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { console.warn(e); st(e && e.name === 'PasswordException' ? '암호가 걸린 PDF입니다. 암호를 푼 파일로 다시 넣어 주세요.' : '파일을 읽지 못했습니다. 다른 PDF로 다시 시도하거나 내용을 붙여 넣어 주세요.', null, true); }
    finally { busy = false; root.classList.remove('busy'); }
  }
  function file(f) { if (!f) return; if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return st('PDF 파일만 넣을 수 있습니다.', null, true); if (f.size > 20971520) return st('20MB가 넘는 파일입니다. 용량을 줄여 다시 넣어 주세요.', null, true); run(function () { return readPdf(f); }); }
  $('rj-file').addEventListener('change', function () { file(this.files[0]); this.value = ''; });
  $('rj-go').addEventListener('click', function () { var v = $('rj-text').value; run(function () { return Promise.resolve(v.normalize('NFKC')); }); });
  var dz = $('rj-drop'); ['dragover', 'dragleave', 'drop'].forEach(function (n) { dz.addEventListener(n, function (e) { e.preventDefault(); dz.classList.toggle('on', n === 'dragover'); if (n === 'drop') file(e.dataTransfer.files[0]); }); });
  window.__rj = { model: model, embed: embed, tok: function (s) { return M.tk.ids(s); }, info: function () { return { gl: M && M.gl, me: me }; } };
})();
