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
  var TS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/', TC = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1';
  async function ocr(list) {   // 글자가 없는 스캔 PDF·사진은 브라우저 안에서 글자를 인식한다
    if (!window.Tesseract) await js(TS + 'tesseract.min.js');
    var i = 0, w = await Tesseract.createWorker(['kor', 'eng'], 1, { workerPath: TS + 'worker.min.js', corePath: TC, logger: function (m) { if (m.status === 'recognizing text') st('스캔한 이력서 글자 읽는 중 ' + Math.min(i + 1, list.length) + '/' + list.length + '쪽', (i + m.progress) / list.length); else st('글자 인식 준비 중 (처음 한 번)'); } }), o = [];
    try { for (; i < list.length; i++) o.push((await w.recognize(list[i])).data.text); } finally { await w.terminate(); }
    return o.join('\n').split('\n').map(function (l) { var a = l.trim().split(' '), one = a.filter(function (x) { return x.length === 1 && /[가-힣]/.test(x); }).length; return one > a.length * .6 ? a.join('') : l; }).join('\n').normalize('NFKC');
  }
  async function shrink(b) { var im = await createImageBitmap(b), z = Math.min(2.5, 2400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * z; c.height = im.height * z; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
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
    if (out.join('').replace(/\s/g, '').length < 40) {
      var cv = []; for (p = 1; p <= Math.min(pdf.numPages, 5); p++) { var pg = await pdf.getPage(p), v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2200 / Math.max(v0.width, v0.height) }), cc = document.createElement('canvas'); cc.width = vp.width; cc.height = vp.height; await pg.render({ canvasContext: cc.getContext('2d'), viewport: vp }).promise; cv.push(cc); }
      pdf.destroy(); return ocr(cv);
    }
    pdf.destroy(); return out.join('\n').normalize('NFKC');
  }

  /* ---------- 이력서 읽기: 항목(정형)은 항목별 규칙으로, 서술(비정형)은 유사도에만 쓴다 ---------- */
  var HEAD = [
    ['edu', /^(최종)?학력(사항)?$/], ['car', /^(주요)?경력(사항|요약)?$|^경력총\d.*$|^직장경력$|^근무경력$/], ['act', /^(인턴|대외활동|해외경험|봉사|동아리|교육(이수|사항)?$|연수).{0,14}$/],
    ['lic', /^(보유)?(자격(사항|증)?|면허)([\/·,및]*(어학|면허|수상|기타)(능력|성적|사항)?)*$|^어학(능력|성적|사항)?$/], ['skill', /^(보유)?(기술|스킬|역량)(스택|요약|목록)?$|^기술경력요약.*$|^(tech)?(skills?|stacks?)$|^사용(기술|가능기술|툴)$/i],
    ['desc', /^(경력기술서?|상세경력|경력상세|프로젝트(경험|이력|수행)?|주요(업무|프로젝트|성과)|담당업무|직무(기술서|역량)|핵심(강점|역량)|종합역량)$/],
    ['intro', /^((경력기반)?자기소개서?|지원동기.{0,12}|성장과정|입사후포부|성격(의)?장단점|직무경험|나의강점)$/], ['award', /^수상(경력|내역|사항)?$/], ['port', /^포트폴리오.{0,6}$/], ['mil', /^병역(사항)?$/], ['hope', /^희망(근무)?(조건|사항).*$|^지원(분야|사항)$/], ['me', /^(인적|기본|개인)(사항|정보)$/], ['none', /^이력서$/]];
  var PII = /\S+@\S+|01\d[-. ]?\d{3,4}[-. ]?\d{4}|\d{6}-[1-4]\d{6}|만\s*\d+\s*세|주소$|^주\s*소|^이\s*름|^성\s*명|^생년월일/;
  function split(t) {
    var S = { top: [] }, cur = 'top', seen = 0;
    t.split('\n').forEach(function (l) {
      l = l.replace(/\s+/g, ' ').trim(); if (!l) return;
      var k = l.replace(/[\s:：\[\]【】■□●○◆▶▣\-|()<>.]/g, ''), h = l.length <= 34 && HEAD.filter(function (x) { return x[1].test(k); })[0];
      var lv = !h && l.match(/^(최종\s*학력|학력\s*사항|학력|경력\s*사항|경력|자격\s*사항|자격증|보유\s*기술|기술\s*스택|병역)\s*(?:[:：]\s*|(?=신입))(.{2,})$/);
      if (lv) { var lk = /학력/.test(lv[1]) ? 'edu' : /경력/.test(lv[1]) ? 'car' : /자격/.test(lv[1]) ? 'lic' : /병역/.test(lv[1]) ? 'mil' : 'skill'; seen++; (S[lk] = S[lk] || []).push(l); cur = 'top'; return; }
      if (h) { cur = h[0] === 'none' ? 'top' : h[0]; if (h[0] !== 'none') seen++; S[cur] = S[cur] || []; if (/총\s*\d/.test(l)) S[cur].push(l); return; }
      if (/^위의 모든 기재사항|^작성자\s*:|^이 이력서는|^위조된 문서|구직자가 등록|첨부된 문서를 신뢰|구인\/구직 목적/.test(l)) return;
      if (PII.test(l) && l.length < 90) { (S.me = S.me || []).push(l); return; }
      (S[cur] = S[cur] || []).push(l);
    });
    S.n = seen; return S;
  }
  function edu(L) {
    var it = [], ST = /졸업\s*예정|졸업|학위\s*(?:취득|수여)|학사(?!\s*(?:행정|관리))|중퇴|자퇴|제적|재학|휴학|수료/;
    L.forEach(function (l, i) {
      var v = 0; if (/대학교?\s*(?:병원|의료원|산학|연구소)/.test(l)) return;
      if (/박사/.test(l)) v = 5; else if (/석사|대학원/.test(l)) v = 4; else if (/전문\s*대|폴리텍|전문학사|대학교?\s*\(\s*[23]/.test(l)) v = 2; else if (/대학교|학사(?!\s*(?:행정|관리))|대학\s*\(\s*4|4년제/.test(l)) v = 3; else if (/[가-힣]대학(?!교|원|생)/.test(l)) v = 2; else if (/고등학교|[가-힣]고\s+졸|검정고시|고졸/.test(l)) v = 1;
      if (!v) return; var s = (l.match(ST) || [])[0], from = l;
      for (var d = 1; !s && d <= 2; d++) [L[i + d], L[i - d]].forEach(function (z) { if (!s && z && z.length < 40 && !/고등학교|대학교|대학원/.test(z) && ST.test(z)) { s = z.match(ST)[0]; from = l + ' ' + z; } });
      if (/검정고시|고졸/.test(l)) s = '졸업'; it.push({ v: v, s: s || '', l: from });
    });
    if (!it.length) return null;
    var open = it.filter(function (x) { return /중퇴|자퇴|제적|재학|휴학|수료/.test(x.s); }).sort(function (a, b) { return b.v - a.v; })[0];
    var ok = it.filter(function (x) { return x.s ? !/중퇴|자퇴|제적|재학|휴학|수료/.test(x.s) : !it.some(function (y) { return y.v === x.v && y.s; }); }).sort(function (a, b) { return b.v - a.v; })[0];
    if (ok && (!open || ok.v >= open.v)) return { v: ok.v, w: ok.l.replace(/\s+/g, ' ').slice(0, 30), sure: !!ok.s };
    return { v: ok ? ok.v : open.v >= 4 ? 3 : 1, w: (open.v >= 4 ? '대학원 ' : '대학 ') + open.s, open: true, sure: true };
  }
  function career(L, all) {
    var t = L.join('\n'), m = all.match(/총\s*(?:경력)?\s*[:：]?\s*(\d{1,2})\s*년\s*(?:(\d{1,2})\s*개월)?/) || all.match(/경력\s*[:：(]?\s*(?:총\s*)?(\d{1,2})\s*년\s*(?:(\d{1,2})\s*개월)?/);
    if (m) return { m: +m[1] * 12 + (+m[2] || 0), w: m[0].trim(), sure: true };
    m = all.match(/총\s*(\d{1,2})\s*개월/); if (m) return { m: +m[1], w: m[0], sure: true };
    var R = /((?:19|20)\d\d)\s*[.\-\/년]\s*(\d{1,2})?[^\n~–—]{0,6}[~\-–—]\s*(?:((?:19|20)\d\d)\s*[.\-\/년]\s*(\d{1,2})?|현재|재직)/g, now = new Date(), a = [];
    while ((m = R.exec(t))) { var s = m[1] * 12 + (+(m[2] || 1)), e = m[3] ? m[3] * 12 + (+(m[4] || 12)) + 1 : now.getFullYear() * 12 + now.getMonth() + 1; if (e > s && e - s < 560) a.push([s, e]); }
    a.sort(function (x, y) { return x[0] - y[0]; }); var n = 0, end = 0; a.forEach(function (x) { var s = Math.max(x[0], end); if (x[1] > s) { n += x[1] - s; end = x[1]; } });   // 겹치는 기간은 한 번만 센다
    return n ? { m: n, w: '근무 기간 ' + a.length + '건 합산', sure: true } : null;
  }
  function region(s) { for (var k in FULL) s = s.split(k).join(FULL[k]); var at = 1e9, r = ''; RG.forEach(function (g) { var i = s.search(new RegExp('(^|[^가-힣])' + g)); if (i >= 0 && i < at) { at = i; r = g; } }); return r; }
  function age(t) { var y = new Date().getFullYear(), m = t.match(/만\s*(\d\d)\s*세/); if (m && +m[1] > 14 && +m[1] < 80) return [+m[1], m[0]]; m = t.match(/(?:생년월일|출생)[^\d\n]{0,6}(19[4-9]\d|20[01]\d)/) || t.match(/(19[4-9]\d|20[01]\d)\s*년?\s*생/) || t.match(/[남여]\s*,?\s*(19[4-9]\d|20[01]\d)\s*년/); return m ? [y - m[1] - 1, m[1] + '년생'] : null; }
  function parse(t) {
    var S = split(t), J = function () { return [].slice.call(arguments).map(function (k) { return (S[k] || []).join('\n'); }).join('\n'); }, form = S.n >= 2, r = { sk: [], n: [], rg: '', ed: 9, cr: '', yr: 0, mo: 0, age: '', why: {}, form: form }, k, m;
    // 정형: 학력·나이·경력·희망 지역
    var es = S.edu && edu(S.edu), e = es || edu(t.split('\n').filter(function (l) { return l.length < 60 && !/공모전|강의|병원|강사/.test(l); }));
    if (e) { r.ed = e.v; r.why.ed = [e.w, e.sure && !!es]; }
    m = age(t); if (m) { r.age = m[0]; r.why.age = [m[1], true]; }
    var c = career(S.car || (form ? [] : t.split('\n').filter(function (l) { return !/학교|대학|학원|병역|군필|복무|전역|수료|교육/.test(l); })), J('car', 'top', 'me') + '\n' + (form ? '' : t));
    if (c) { r.yr = Math.floor(c.m / 12); r.mo = c.m; r.why.cr = [c.w, c.sure && !!S.car]; }
    if (c && c.m >= 6) r.cr = 'exp'; else if (/신입/.test(J('top', 'car', 'hope').slice(0, 1200)) || (S.car && !c)) { r.cr = 'new'; r.why.cr = ['신입 또는 경력 없음', true]; }
    m = t.match(/희망\s*(?:근무)?\s*(?:지역|지)\s*[:：]?\s*([^\n]{2,40})/); if (m && region(m[1])) { r.rg = region(m[1]); r.why.rg = ['희망근무지 ' + m[1].trim().slice(0, 16), true]; }
    else { m = (S.me || []).concat(S.top || []).filter(function (l) { return /[가-힣](시|군|구|읍|면|동)(?![가-힣])|주\s*소/.test(l) && region(l); })[0]; if (m) { r.rg = region(m); r.why.rg = ['주소에서 추정', false]; } }
    // 직무: 희망 직무 > 자격 > 담당 직무·기술 > 서술 순으로 무게를 둔다. 마치지 않은 전공은 쓰지 않는다
    var job = (t.match(/(?:희망\s*직무|지원\s*(?:분야|직무)|^직무)\s*[:：]?\s*[^\n]{2,80}/gm) || []).join('\n'), W = form ? [[job, 5], [J('lic'), 3], [J('top'), 2], [J('car'), 2], [J('skill'), 2], [J('desc'), 1], [J('intro'), .5], [e && e.open ? '' : J('edu'), 1]] : [[t, 1]];
    var cnt = {}, SUB = ['영어', '중국어', '일본어', '한국사', '엑셀', '컴퓨터활용능력'], raw = [];
    for (k in D.sk) { var x = new RegExp(D.sk[k][0], 'gi'), n = 0; W.forEach(function (w) { var f = w[0].match(x); if (f) n += Math.min(f.length, 6) * w[1]; }); if (n) { raw.push(k); if (SUB.indexOf(k) < 0) cnt[D.sk[k][1]] = (cnt[D.sk[k][1]] || 0) + n; } }
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }); r.n = top.filter(function (a) { return cnt[a] >= cnt[top[0]] * .3; }).slice(0, 3).map(Number);
    r.sk = raw.filter(function (a) { return SUB.indexOf(a) >= 0 || r.n.indexOf(D.sk[a][1]) >= 0; });
    // 비정형: 구역마다 캡션을 붙여 따로 비교한다. 뒤의 세 수는 공고의 담당 직무·자격요건·우대사항과 짝지을 때의 비중
    var clean = function (s) { return s.split('\n').filter(function (l) { return !PII.test(l) && !/^\d+개월$|^\d+년$|연봉$|^[\d.\s~\-]+$/.test(l); }).join('\n'); };
    r.nar = (form ? [['경력기술서', clean(J('desc')), 1, [.6, .3, .1]], ['담당 업무', clean(J('top', 'car')), .8, [.7, .3, 0]], ['보유 기술·자격', clean(J('skill', 'lic')), 1, [.3, .5, .2]], ['자기소개서', clean(J('intro')), .8, [.7, .15, .15]]] : []).filter(function (a) { return a[1].replace(/\s/g, '').length > 25; });
    if (!r.nar.length) r.nar = [['이력서 전체', clean(t), 1, [.5, .35, .15]]];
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
  async function semantic(nar) {
    var F = 3, N = D.jobs.length, d = 384; if (vec.length !== N * F * d) throw new Error('vec');
    await model(); var C = 120, ch = [], i, n, f, j;
    nar.forEach(function (x) {   // 구역을 줄 단위로 120토큰 안팎씩 묶는다
      var pre = M.tk.ids('query: [' + x[0] + ']'), buf = [], bt = [], k = 0, put = function () { if (buf.length && k < 6) { ch.push({ c: x[0], t: bt.join(' '), ids: [0].concat(pre, buf.slice(0, 380), [2]), w: x[2], p: x[3] }); k++; } buf = []; bt = []; };
      x[1].split('\n').forEach(function (l) { var q = M.tk.ids(l); if (buf.length + q.length > C) put(); buf = buf.concat(q); bt.push(l); }); if (buf.length > 12 || !k) put();
    });
    var S = new Float32Array(N), sc = {}; ch.forEach(function (x) { sc[x.c] = (sc[x.c] || 0) + 1; });
    for (i = 0; i < ch.length; i++) {
      st('「' + ch[i].c + '」와 공고 비교 중', i / ch.length); await tick();
      var e = await embed(ch[i].ids), m = new Float32Array(N), wt = new Float32Array(N);
      for (f = 0; f < F; f++) {
        if (!ch[i].p[f]) continue; var s = new Float32Array(N), a = 0, b = 0, c = 0;
        for (n = 0; n < N; n++) { var u = 0, q = 0, o = (n * F + f) * d; for (j = 0; j < d; j++) { var v = vec[o + j]; u += v * e[j]; q += v * v; } if (!q) { s[n] = NaN; continue; } s[n] = u / Math.sqrt(q); a += s[n]; b += s[n] * s[n]; c++; }
        var mu = a / c, sd = Math.sqrt(Math.max(1e-9, b / c - mu * mu)); for (n = 0; n < N; n++) if (s[n] === s[n]) { m[n] += (s[n] - mu) / sd * ch[i].p[f]; wt[n] += ch[i].p[f]; }
      }
      for (n = 0; n < N; n++) { m[n] = wt[n] ? m[n] / wt[n] : 0; S[n] += m[n] * ch[i].w / Math.sqrt(sc[ch[i].c]); } ch[i].m = m; ch[i].ids = null;
    }
    me.ch = ch; var o2 = Array.from(S).sort(function (x, y) { return x - y; }), lo = o2[(N * .1) | 0], hi = o2[N - 1];
    return Array.from(S).map(function (z) { return Math.max(0, Math.min(1, (z - lo) / (hi - lo || 1))); });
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
      var bad = false, lack = false, off = me.n.length > 0 && j.n.length > 0 && !nc.length;
      if (me.age && j.a && me.age > j.a) { if (me.age > j.a + 3) bad = true; lack = true; no.push('만 ' + j.a + '세까지'); }
      if (me.cr && j.y && /경력/.test(j.c) && !/신입/.test(j.c) && me.mo < j.y * 12) { lack = true; s -= 8; no.push('경력 ' + j.y + '년 이상'); }
      if (me.ed !== 9) { if (j.e > me.ed) { bad = true; no.push('학력 ' + j.et); } else { s += 4; if (j.e) ok.push('학력 충족'); } }
      if (me.cr) { var N = /신입/.test(j.c), X = /경력/.test(j.c); if (me.cr === 'new' && X && !N) { bad = true; no.push('경력직 공고'); } else if (me.cr === 'exp' && X) { s += 4; ok.push('경력 지원 가능'); } else if (me.cr === 'new' && N) { s += 4; ok.push('신입 지원 가능'); } }
      if (bad && !showAll) { hid++; return; }
      if (bad) s -= 25;
      out.push({ i: i, lack: lack || bad, off: off, reg: !me.rg || j.r.indexOf(me.rg) >= 0, j: j, s: Math.max(1, Math.min(99, Math.round(s))), ok: ok, no: no });
    });
    out.sort(function (a, b) { return b.s - a.s || (a.j.d < b.j.d ? -1 : 1); });
    var g = [], ix = {}; out.forEach(function (o) { var k = o.j.o; if (ix[k] == null) { ix[k] = g.length; g.push({ o: k, a: [] }); } g[ix[k]].a.push(o); });
    return { g: g, hid: hid };
  }
  /* ---------- 지원 전략: 읽은 조건과 공고 자료로 계산한 것만 적는다 ---------- */
  function strategy(R) {
    var A = []; R.g.forEach(function (g) { g.a.forEach(function (o) { A.push(o); }); }); A.sort(function (a, b) { return b.s - a.s; });
    var P = A.filter(function (o) { return !o.lack && !o.off; }), near = A.filter(function (o) { return (o.lack || !o.reg) && !o.off; }), h = '<section class="rj-st2"><h2>지원 전략</h2>';
    var line = function (o) { var j = o.j, b = null; (me.ch || []).filter(function (c, _, a) { return c.c !== '담당 업무' || !a.some(function (z) { return z.c === '경력기술서'; }); }).forEach(function (c) { if (c.t.replace(/\s/g, '').length > 45 && (!b || c.m[o.i] > b.m[o.i])) b = c; }); return '<li><a href="https://job.alio.go.kr/recruitview.do?idx=' + j.i + '" target="_blank" rel="noopener nofollow">' + esc(j.o) + ' · ' + esc(j.t) + '</a><span class="rj-note">' + (j.d === today() ? '오늘 마감' : '마감 ' + md(j.d)) + (o.no.length ? ' · 확인: ' + esc(o.no.join(', ')) : '') + '</span>' + (b && b.m[o.i] > .3 ? '<p><b>앞에 내세울 부분</b> ' + esc(b.c) + ' 「' + esc(b.t.slice(0, 90)) + (b.t.length > 90 ? '…' : '') + '」</p>' : '') + '</li>'; };
    var first = P.filter(function (o) { return o.reg; }).slice(0, 3); if (first.length < 3) first = first.concat(P.filter(function (o) { return !o.reg; }).slice(0, 3 - first.length));
    h += '<h3>1. 먼저 낼 곳</h3>' + (first.length ? '<ol>' + first.map(line).join('') + '</ol>' : '<p>요건이 모두 맞는 공고가 없습니다. 아래 조건 넓히기부터 봅니다.</p>');
    var nx = near.filter(function (o) { return first.indexOf(o) < 0; }).slice(0, 3); if (nx.length) h += '<h3>2. 요건을 확인하고 도전할 곳</h3><ol>' + nx.map(line).join('') + '</ol>';
    // 조건 넓히기: 실제로 다시 세어 본 수
    var cnt = function (f) { var b = {}, k; for (k in f) { b[k] = me[k]; me[k] = f[k]; } var q = showAll; showAll = false; var x = 0; rank().g.forEach(function (g) { g.a.forEach(function (o) { if (!o.lack && !o.off && (o.reg || !me.rg)) x++; }); }); showAll = q; for (k in b) me[k] = b[k]; return x; }, base = cnt({}), W = [];
    if (me.rg) { W.push(['지역을 전국으로', cnt({ rg: '' })]); var nb = { '서울': ['경기', '인천'], '경기': ['서울', '인천'], '인천': ['서울', '경기'], '부산': ['울산', '경남'], '울산': ['부산', '경남'], '경남': ['부산', '울산'], '대구': ['경북'], '경북': ['대구'], '대전': ['세종', '충남', '충북'], '세종': ['대전', '충북', '충남'], '충남': ['대전', '세종'], '충북': ['세종', '대전'], '광주': ['전남', '전북'], '전남': ['광주'], '전북': ['광주'] }[me.rg] || []; nb.forEach(function (g) { W.push([g + '까지 함께 보면', base + cnt({ rg: g })]); }); }
    if (me.n.length) W.push(['직무를 가리지 않으면', cnt({ n: [] })]);
    W = W.filter(function (w) { return w[1] > base; }); h += '<h3>3. 조건을 넓히면</h3><p>지금 조건에 요건까지 맞는 공고는 <b>' + base + '건</b>입니다.</p>' + (W.length ? '<ul>' + W.map(function (w) { return '<li>' + esc(w[0]) + ' <b>' + w[1] + '건</b></li>'; }).join('') + '</ul>' : '');
    // 채울 것: 같은 직무 공고가 요구하는데 이력서에 없는 것
    var J = D.jobs.filter(function (j) { return j.d >= today() && (!me.n.length || j.n.some(function (x) { return me.n.indexOf(x) >= 0; })); }), q = {}, ed = 0; J.forEach(function (j) { (j.q || []).forEach(function (x) { if (me.sk.indexOf(x) < 0 && !/^(의사|약사|간호사|간호조무사|임상병리사|방사선사|물리치료사|작업치료사|치위생사|영양사|법무)$/.test(x) && (!me.n.length || me.n.indexOf(D.sk[x][1]) >= 0 || /^(영어|한국사|컴퓨터활용능력)$/.test(x))) q[x] = (q[x] || 0) + 1; }); if (me.ed !== 9 && j.e > me.ed) ed++; });
    var top = Object.keys(q).sort(function (a, b) { return q[b] - q[a]; }).filter(function (x) { return q[x] > 1; }).slice(0, 4), T = [];
    if (top.length) T.push('같은 직무 공고 ' + J.length + '건이 자격·우대에 적었는데 이력서에서 찾지 못한 것: ' + top.map(function (x) { return '<b>' + esc(x) + '</b> ' + q[x] + '건'; }).join(', '));
    if (ed) T.push('같은 직무 공고 ' + J.length + '건 가운데 ' + ed + '건은 지금보다 높은 학력을 요구합니다. 나머지 <b>' + (J.length - ed) + '건</b>에 집중하는 편이 낫습니다.');
    if (me.age && me.age <= 34) { var y = J.filter(function (j) { return /청년인턴/.test(j.w); }).length; if (y) T.push('청년인턴은 보통 만 34세까지입니다. 지금 낼 수 있는 같은 직무 청년인턴 공고가 ' + y + '건 있습니다.'); }
    var hv = me.nar.map(function (x) { return typeof x === 'string' ? x : x[0]; }); if (me.form) { if (hv.indexOf('경력기술서') < 0 && me.cr === 'exp') T.push('경력기술서가 없습니다. 맡은 일, 쓴 기술, 결과 수치를 회사별로 적으면 비교할 내용이 늘어납니다.'); if (hv.indexOf('자기소개서') < 0) T.push('자기소개서를 찾지 못했습니다. 기관 양식에 맞춘 지원 동기를 따로 준비합니다.'); }
    if (T.length) h += '<h3>4. 채우거나 고칠 것</h3><ul>' + T.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    var wk = first.concat(nx).sort(function (a, b) { return a.j.d < b.j.d ? -1 : 1; }); if (wk.length > 1) h += '<h3>5. 내는 순서</h3><p>' + wk.map(function (o) { return md(o.j.d) + ' ' + esc(o.j.o); }).join(' → ') + '</p>';
    return h + '</section>';
  }
  function today() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); }
  function md(s) { return +s.slice(5, 7) + '월 ' + +s.slice(8) + '일'; }
  function opt(a, v) { return a.map(function (x) { return '<option value="' + esc(x[1]) + '"' + (String(x[1]) === String(v) ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join(''); }
  function why(k) { var w = me.why[k]; return w ? '<i class="' + (w[1] ? 'y' : 'n') + '">' + esc(w[1] ? '이력서: ' + w[0] : w[0] + ' · 확인하세요') + '</i>' : '<i class="n">읽지 못함 · 골라 주세요</i>'; }
  function drawMe() {
    $('rj-me').innerHTML = '<section class="rj-me"><h2>이력서에서 읽은 조건</h2><p class="rj-note">틀린 것이 있으면 고치세요. 결과가 바로 바뀝니다.</p><div class="rj-f">'
      + '<label>희망 지역<select data-k="rg">' + opt([['전국', '']].concat(RG.map(function (r) { return [r, r]; })), me.rg) + '</select>' + why('rg') + '</label>'
      + '<label>학력<select data-k="ed">' + opt(ED, me.ed) + '</select>' + why('ed') + '</label>'
      + '<label>나이(만)<input type="number" inputmode="numeric" min="15" max="79" data-k="age" value="' + me.age + '">' + why('age') + '</label>'
      + '<label>경력<select data-k="cr">' + opt([['상관없음', ''], ['신입', 'new'], ['경력' + (me.mo ? ' ' + (me.yr ? me.yr + '년 ' : '') + (me.mo % 12 ? me.mo % 12 + '개월' : '') : ''), 'exp']], me.cr) + '</select>' + why('cr') + '</label></div>'
      + '<fieldset><legend>희망 직무</legend><div class="rj-n">' + D.ncs.map(function (n, i) { return '<label><input type="checkbox" value="' + i + '"' + (me.n.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(n) + '</span></label>'; }).join('') + '</div></fieldset>'
      + (me.sk.length ? '<p class="rj-sk"><b>찾은 자격·기술</b> ' + me.sk.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</p>' : '') + (typeof me.nar[0] === 'string' ? '<p class="rj-note">내용 비교에 쓴 부분: ' + esc(me.nar.join(', ')) + '</p>' : '') + '</section>';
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
    $('rj-out').innerHTML = (r.g.length ? strategy(r) : '') + h + '</section>';
    $('rj-pdf').onclick = function () { document.body.classList.add('rj-print'); window.print(); document.body.classList.remove('rj-print'); };
    if ($('rj-more')) $('rj-more').onclick = function () { draw(n + 10); };
    if ($('rj-all')) $('rj-all').onchange = function () { showAll = this.checked; draw(n); };
  }
  $('rj-me').addEventListener('change', function (e) {
    var t = e.target; if (!me) return;
    if (t.dataset.k) me[t.dataset.k] = t.dataset.k === 'ed' ? +t.value : t.dataset.k === 'age' ? (+t.value || '') : t.value; else if (t.type === 'checkbox') me.n = [].map.call($('rj-me').querySelectorAll('.rj-n input:checked'), function (x) { return +x.value; });
    draw();
  });
  async function run(get) {
    if (busy) return; busy = true; root.classList.add('busy');
    try {
      st('이력서 읽는 중');
      if (!D) { var dj = await (await fetch(A + 'data.json?d=' + Math.floor(Date.now() / 36e5))).json(); vec = new Int8Array(await (await fetch(A + 'vec.bin?v=' + dj.v)).arrayBuffer()); D = dj; }
      var t = await get();
      if (t.replace(/\s/g, '').length < 40) { st('글자를 읽지 못했습니다. 내용을 아래 칸에 붙여 넣어 주세요.', null, true); root.querySelector('.rj-paste').open = true; return; }
      me = parse(t); drawMe();
      try { me.sem = await semantic(me.nar); } catch (e) { console.warn('임베딩 사용 불가', e); me.sem = null; }
      me.nar = me.nar.map(function (x) { return x[0]; }); drawMe(); st(''); draw(); $('rj-me').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { console.warn(e); st(e && e.name === 'PasswordException' ? '암호가 걸린 PDF입니다. 암호를 푼 파일로 다시 넣어 주세요.' : '파일을 읽지 못했습니다. 다른 PDF로 다시 시도하거나 내용을 붙여 넣어 주세요.', null, true); }
    finally { busy = false; root.classList.remove('busy'); }
  }
  function file(f) { if (!f) return; var im = /^image\/(png|jpe?g|webp)$/.test(f.type); if (!im && !/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return st('PDF나 사진 파일만 넣을 수 있습니다.', null, true); if (f.size > 20971520) return st('20MB가 넘는 파일입니다. 용량을 줄여 다시 넣어 주세요.', null, true); run(async function () { return im ? ocr([await shrink(f)]) : readPdf(f); }); }
  $('rj-file').addEventListener('change', function () { file(this.files[0]); this.value = ''; });
  $('rj-go').addEventListener('click', function () { var v = $('rj-text').value; run(function () { return Promise.resolve(v.normalize('NFKC')); }); });
  var dz = $('rj-drop'); ['dragover', 'dragleave', 'drop'].forEach(function (n) { dz.addEventListener(n, function (e) { e.preventDefault(); dz.classList.toggle('on', n === 'dragover'); if (n === 'drop') file(e.dataTransfer.files[0]); }); });
  window.__rj = { model: model, embed: embed, tok: function (s) { return M.tk.ids(s); }, info: function () { return { gl: M && M.gl, me: me }; } };
})();
