# -*- coding: utf-8 -*-
"""시험 허브(/exam/): 시험(회차)별 접수·시험일·발표일 + 예측 컷. 2026-11-20 사장님 지시(한국 모든 시험), 마케터가 원자료를 만든다.
 데이터(저장소 안): _gongmo/exam_data/exams_2027.json (리스트), _gongmo/exam_data/cuts/<exam_id>.json (컷, 예상과 공식 분리).
 원자료는 마케터 폴더(tools/marketer/calendar)에 있고 exam_sync.py 가 저장소로 복사한다(빌드는 저장소 안 파일만 읽는다).
 날짜 값이 공고 전의 작년 기준이면(status 작년 시기·basis_year<2027) 「작년 기준」 배지, 컷의 예상 값에는 기관·시각·주소와 「예상(기관 추정)」 배지를 붙인다."""
import datetime
import html
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(HERE, 'exam_data')
E = html.escape
CATS = ['입시', '공무원', '국가자격', '전문자격', '어학', '병역', '기타']
CSS = ('<style>.ex{max-width:920px;margin:0 auto}.ex h2{margin:26px 0 8px}.ex table{width:100%;border-collapse:collapse;font-size:15px}.ex th,.ex td{border-bottom:1px solid #e2e8f0;padding:8px 6px;text-align:left;vertical-align:top}'
       '.ex .tw{overflow-x:auto}.ex .bd{display:inline-block;font-size:12px;padding:1px 7px;border-radius:999px;background:#fef3c7;color:#92400e;margin-left:4px;white-space:nowrap}.ex .bd.ok{background:#dcfce7;color:#166534}.ex .bd.fc{background:#dbeafe;color:#1e40af}'
       '.ex .nt{font-size:13px;color:#64748b;margin:6px 0}.ex .ex-g{margin:14px 0}</style>')


def _card(eid):
    try:
        import interest as I
        f = I.family_of(eid)
        return I.exam_card(f) if f else ''
    except Exception:
        return ''


def _load():
    p = os.path.join(DATA, 'exams_2027.json')
    if not os.path.exists(p):
        return []
    try:
        d = json.load(open(p, encoding='utf-8'))
    except Exception:
        return []
    d = d.get('exams', d) if isinstance(d, dict) else d
    return [x for x in d if isinstance(x, dict) and x.get('id') and x.get('name')]


def _cut(eid):
    p = os.path.join(DATA, 'cuts', eid + '.json')
    if not os.path.exists(p):
        return None
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return None


def _d(s):
    return E(str(s)) if s else '-'


def _period(x, note=True):
    a, b = x.get('reg_start'), x.get('reg_end')
    t = f'{a} ~ {b}' if a and b else (a or b or '')
    return (E(t) + (f' <small>({E(x["reg_note"])})</small>' if (note and x.get('reg_note')) else '')) if t else '-'


def _closed(x):
    import datetime as _dt
    t = _dt.date.today().isoformat()
    return bool(x.get('reg_end')) and x['reg_end'] < t <= (x.get('exam_date') or '0')[:10]


STUDY_MAP = [('realtor', 'realtor-prep-order'), ('korean-history', 'korean-history-prep-order'), ('civil-9', 'civil-9-prep-order'), ('civil-7', 'civil-7-prep-order'),
             ('civil-5', 'civil-5-prep-order'), ('police', 'police-officer-prep-order'), ('teacher', 'teacher-exam-prep-order'), ('military-civilian', 'military-civilian-prep-order'),
             ('social-worker', 'social-worker-prep-order'), ('toeic', 'toeic-prep-order'), ('care-worker', 'care-worker-prep-order'), ('gisa', 'info-processing-engineer-prep-order'),
             ('computer', 'computer-skills-prep-order'), ('csat', 'csat-prep-order-2027'), ('suneung', 'csat-prep-order-2027')]   # 2026-12-02 시험 페이지 → /study/ 준비 순서


def _study_html(eid):
    """시험 페이지 끝: 자기개발 허브 연결(해당 시험 준비 순서가 있으면 맨 앞)."""
    root = os.path.dirname(HERE)
    items = []
    for k, sl in STUDY_MAP:
        if k in eid and 'speaking' not in eid and os.path.exists(os.path.join(root, 'study', sl, 'index.html')):
            items.append((f'/study/{sl}/', '이 시험 준비 순서'))
            break
    for u, t in (('/study/exam-d-day-checklist-100-60-30-7/', '시험 100·60·30·7일 전 점검표'), ('/study/study-plan-d-day-backward/', '시험일에서 거꾸로 짜는 공부 계획'), ('/study/', '공부 계획·공부법 모음')):
        if os.path.exists(os.path.join(root, u.strip('/'), 'index.html')):
            items.append((u, t))
    if not items:
        return ''
    return '<h2>🏃 준비 계획 세우기</h2><ul>' + ''.join(f'<li><a href="{E(u)}" data-selfdev="1">{E(t)}</a></li>' for u, t in items) + '</ul><script defer src="/assets/selfdev/selfdev.js?v=1"></script>'


def _blk_html(b):
    h = f'<h2>{E(b["h"])}</h2>'
    if b.get('p'):
        h += f'<p>{E(b["p"])}</p>'
    if b.get('table'):
        t = b['table']
        h += '<div class="tw"><table><thead><tr>' + ''.join(f'<th>{E(c)}</th>' for c in t[0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{E(c)}</td>' for c in r) + '</tr>' for r in t[1:]) + '</tbody></table></div>'
    if b.get('ul'):
        h += '<ul>' + ''.join(f'<li>{E(c)}</li>' for c in b['ul']) + '</ul>'
    return h


def _prep_html(eid, ename=''):
    """준비 순서·FAQ(exam_data/prep/<id>.json: {prep:[문장], faq:[{q,a}], links:[{t,u}]}). 파일이 있으면 일정표 아래에 붙이고 FAQPage 구조화 데이터를 만든다."""
    p = os.path.join(HERE, 'exam_data', 'prep', eid + '.json')
    if not os.path.exists(p):
        return ('', None)
    try:
        d = json.load(open(p, encoding='utf-8'))
    except Exception:
        return ('', None)
    h = ''
    if d.get('point'):   # 2026-12-10 애드센스: 회차마다 다른 「이 회차에서 볼 것」(작가)
        h += f'<h2>{E(ename)} 이 회차에서 볼 것</h2>' + ''.join(f'<p>{E(x)}</p>' for x in d['point'])
    for b in d.get('blocks') or []:   # 2026-12-30: 날짜·점수표 같은 본문 묶음 {h,p,ul,table}
        h += _blk_html(b)
    if d.get('prep'):
        h += '<h2>준비 순서</h2><ol>' + ''.join(f'<li>{E(x)}</li>' for x in d['prep']) + '</ol>'
    fq = [f for f in d.get('faq', []) if f.get('q') and f.get('a')]
    if fq:
        h += '<h2>자주 묻는 질문</h2>' + ''.join(f'<h3>{E(f["q"])}</h3><p>{E(f["a"])}</p>' for f in fq)
    lk = list(d.get('links') or [])
    try:   # 관련 3개 보충: 같은 이름 키워드의 문제은행·위키 허브를 자동으로 채운다(직접 적은 링크가 우선)
        _ix = json.load(open(os.path.join(os.path.dirname(HERE), 'assets', 'hook', 'idx.json'), encoding='utf-8'))
        _nm = (ename or '') + ' ' + eid
        have = {l.get('u') for l in lk}
        for b in _ix:
            u = f'/exam/bank/{b["id"]}/'
            if u in have or len(lk) >= 4:
                continue
            if any(k and len(k) >= 3 and k in _nm for k in b['kw'].split('|')):
                lk.append({'t': b['name'], 'u': u}); have.add(u)
        if '/wiki/' not in have:
            lk.append({'t': '위키', 'u': '/wiki/'})
    except Exception:
        pass
    if lk:
        h += '<h2>같이 보기</h2><ul>' + ''.join(f'<li><a href="{E(l["u"])}">{E(l["t"])}</a></li>' for l in lk if l.get('u') and l.get('t')) + '</ul>'
    ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': f['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': f['a']}} for f in fq]} if fq else None
    return ('<div class="ex-prep">' + h + '</div>' if h else '', ld)


def _badge(x):
    try:
        by = int(str(x.get('basis_year') or 0)[:4])
    except ValueError:
        by = 0
    if x.get('status') == '작년 시기' or (by and by < 2027):
        return '<span class="bd" title="2027년 공고 전이라 지난 회차 일정입니다">작년 기준</span>'
    if x.get('status') == '확정':
        return '<span class="bd ok">공고 확정</span>' + ('<span class="bd">접수 마감</span>' if _closed(x) else '')
    return f'<span class="bd">{E({"보도": "언론 보도"}.get(x["status"], x["status"]))}</span>' if x.get('status') else ''


def _key(x):
    return (x.get('exam_date') or '9999', x.get('name'))


def _cut_html(c):
    oc = c.get('official_cut') or {}
    fr = c.get('forecast_rows') or []
    cs = '<h2>컷</h2>'
    if oc.get('rows'):
        cs += '<h3>공식 확정 컷</h3><div class="tw"><table><thead><tr><th>영역</th><th>등급</th><th>값</th></tr></thead><tbody>' + ''.join(
            f'<tr><td>{E(str(r.get("subject", "")))} {E(str(r.get("option", "")))}</td><td>{E(str(r.get("grade", "")))}</td><td>{E(str(r.get("value", "")))}</td></tr>' for r in oc['rows']) + '</tbody></table></div>'
    else:
        cs += f'<p><span class="bd fc">공식 컷 {E(oc.get("status", "미공개"))}</span> ' + (f'공개 예정일 {E(oc["release_date"])}' if oc.get('release_date') else '') + '</p>'
    if fr:
        cs += ('<h3>예상 컷 <span class="bd">예상(기관 추정)</span></h3><p class="nt">입시기관이 추정한 값이며 확정된 컷이 아닙니다. 기관마다 값이 달라 평균을 내지 않고 따로 적었습니다.</p>'
               '<div class="tw"><table><thead><tr><th>영역</th><th>등급</th><th>구분</th><th>예상 값</th><th>출처·시각</th></tr></thead><tbody>')
        for r in fr:
            src = (f'<a href="{E(r["source_url"])}" target="_blank" rel="noopener nofollow">{E(r.get("source_name", "출처"))}</a>' if r.get('source_url') else E(r.get('source_name', '')))
            cs += (f'<tr><td>{E(str(r.get("subject", "")))} {E(str(r.get("option", "")))}</td><td>{E(str(r.get("grade", "")))}</td><td>{E(str(r.get("score_type", "")))}</td>'
                   f'<td><b>{E(str(r.get("value", "")))}</b></td><td>{src}<br><small>{E(str(r.get("published_at", "")))}</small></td></tr>')
        cs += '</tbody></table></div>'
    if c.get('notes'):
        cs += '<ul class="nt">' + ''.join(f'<li>{E(n)}</li>' for n in c['notes']) + '</ul>'
    if c.get('updated_at'):
        cs += f'<p class="nt">갱신 {E(c["updated_at"])} (한국시간)</p>'
    return cs


def _rows(nm):
    p = os.path.join(DATA, nm)
    try:
        d = json.load(open(p, encoding='utf-8'))
    except Exception:
        return []
    return d if isinstance(d, list) else []


def _src(r):
    return f'<a href="{E(r["source_url"])}" target="_blank" rel="noopener nofollow">공식</a>' if r.get('source_url') else '-'


def table_pages(page):
    urls = []

    def guide_ok(s):
        return bool(s) and os.path.exists(os.path.join(ROOT, 'money', 'guide', s, 'index.html'))
    js = _rows('jeongsi_2027_universities.json')
    if js:
        tr = ''.join(f'<tr><td><b>{E(r.get("university", ""))}</b></td><td>{E(str(r.get("군") or "-"))}</td><td>{_d(r.get("announce_date"))} <small>{E(str(r.get("announce_time") or ""))}</small></td>'
                     f'<td>{_d(r.get("register_start"))} ~ {_d(r.get("register_end"))}</td><td><small>{E(str(r.get("note") or ""))}</small></td><td>{_src(r)}</td></tr>' for r in js)
        g = next((r['guide_slug'] for r in js if guide_ok(r.get('guide_slug'))), '')
        body = ('<div class="ex"><p class="bc"><a href="/">홈</a> › <a href="/exam/">시험 일정</a> › 2027학년도 정시</p><h1>2027학년도 정시 대학별 합격자 발표일·등록 기간</h1>'
                '<p>대학별 정시 합격자 발표일과 등록 기간입니다. 「○월 ○일 이전」으로만 밝힌 대학은 칸을 비워 두었습니다.</p>'
                '<div class="tw"><table><thead><tr><th>대학</th><th>군</th><th>합격자 발표</th><th>등록 기간</th><th>비고</th><th>출처</th></tr></thead><tbody>' + tr + '</tbody></table></div>'
                + (f'<p><a href="/money/guide/{E(g)}/">정시 발표일 가이드 자세히 보기 →</a></p>' if g else '') + '<p><a href="/exam/">← 시험 일정 전체</a></p></div>' + CSS)
        page('/exam/jeongsi-univ-2027/', '2027학년도 정시 대학별 합격자 발표일·등록 기간 — 가난한 박과장', '2027학년도 정시 30개 대학의 합격자 발표일과 등록 기간을 공식 입학처 출처와 함께 정리했습니다.', body, [('홈', '/'), ('시험 일정', '/exam/'), ('2027학년도 정시', '/exam/jeongsi-univ-2027/')])
        urls.append('/exam/jeongsi-univ-2027/')
    ns = _rows('nonsul_2026_2027.json')
    if ns:
        ns = sorted(ns, key=lambda r: (r.get('exam_date') or '9999', r.get('university') or ''))
        tr = ''.join(f'<tr><td><b>{E(r.get("university", ""))}</b></td><td>{_d(r.get("exam_date"))} <small>{E(str(r.get("exam_time") or ""))}</small></td><td>{E(str(r.get("target") or "-"))}</td><td>{_src(r)}</td></tr>' for r in ns)
        g = next((r['guide_slug'] for r in ns if guide_ok(r.get('guide_slug'))), '')
        body = ('<div class="ex"><p class="bc"><a href="/">홈</a> › <a href="/exam/">시험 일정</a> › 논술 시험일</p><h1>2027학년도 대학별 논술 시험일</h1>'
                '<p>대학별 논술 시험일을 날짜순으로 적었습니다. 계열마다 날짜가 다른 대학은 줄을 나누었습니다.</p>'
                '<div class="tw"><table><thead><tr><th>대학</th><th>시험일</th><th>대상</th><th>출처</th></tr></thead><tbody>' + tr + '</tbody></table></div>'
                + (f'<p><a href="/money/guide/{E(g)}/">논술 일정 가이드 자세히 보기 →</a></p>' if g else '') + ('<p><a href="/money/guide/essay-exam-2027-university-schedule-guide/">2027 논술 일정 대학별 정리·준비 순서 →</a></p>' if guide_ok('essay-exam-2027-university-schedule-guide') else '') + '<p><a href="/exam/">← 시험 일정 전체</a></p></div>' + CSS)
        page('/exam/nonsul-2027/', '2027학년도 대학별 논술 시험일 모음 — 가난한 박과장', '2027학년도 대학별 논술고사 시험일을 날짜순으로 모아 공식 출처와 함께 정리했습니다.', body, [('홈', '/'), ('시험 일정', '/exam/'), ('논술 시험일', '/exam/nonsul-2027/')])
        urls.append('/exam/nonsul-2027/')
    return urls


def pages(page):
    ex = _load()
    if not ex:
        return []
    today = datetime.date.today().isoformat()
    urls = []

    def guide_ok(s):
        return bool(s) and os.path.exists(os.path.join(ROOT, 'money', 'guide', s, 'index.html'))
    for x in ex:
        eid = x['id']
        c = _cut(eid)
        rows = [('접수', _period(x)), ('시험일', _d(x.get('exam_date')) + (f' <small>({E(x["exam_note"])})</small>' if x.get('exam_note') else '')),
                ('발표일', _d(x.get('result_date')) + (f' <small>({E(x["result_note"])})</small>' if x.get('result_note') else '')),
                ('응시료', _d(x.get('fee'))), ('시행 기관', _d(x.get('organizer')))]
        tb = '<div class="tw"><table><tbody>' + ''.join(f'<tr><th>{k}</th><td>{v[2:] if v.startswith("- <small>") else v}</td></tr>' for k, v in rows if v != '-') + '</tbody></table></div>'
        off = f'<p><a href="{E(x["official_url"])}" target="_blank" rel="noopener nofollow">공식 사이트에서 확인하기 →</a></p>' if x.get('official_url') else ''
        gl = f'<p class="ex-g"><a href="/money/guide/{E(x["guide_slug"])}/">이 시험 일정 가이드 자세히 보기 →</a></p>' if guide_ok(x.get('guide_slug')) else ''
        _pr = _prep_html(eid, x['name'])
        body = (f'<div class="ex"><p class="bc"><a href="/">홈</a> › <a href="/exam/">시험 일정</a> › {E(x["name"])}</p><h1>{E(x["name"])} {_badge(x)}</h1>'
                f'<p>{E(x["name"])}의 접수 기간과 시험일, 발표일입니다. 「작년 기준」으로 표시한 날짜는 지난 회차 일정이며, 새 공고가 나오면 바뀝니다.</p>'
                + tb + off + _card(eid) + gl + (_cut_html(c) if c else '') + _pr[0] + _study_html(eid) + '<p><a href="/exam/">← 시험 일정 전체</a></p></div>' + CSS)
        page(f'/exam/{eid}/', f'{x["name"]} 일정·접수·발표일' + (' · 컷' if c else '') + ' — 가난한 박과장',
             f'{x["name"]}의 접수 기간, 시험일, 발표일' + (', 예상 컷' if c else '') + '을 공식 출처와 함께 정리했습니다.', body,
             [('홈', '/'), ('시험 일정', '/exam/'), (x['name'], f'/exam/{eid}/')], ld=_pr[1])
        urls.append(f'/exam/{eid}/')
    ex_s = sorted(ex, key=_key)
    up = [x for x in ex_s if (x.get('exam_date') or '') >= today][:12]

    def li(x):
        return f'<tr><td><a href="/exam/{E(x["id"])}/">{E(x["name"])}</a> {_badge(x)}</td><td>{_period(x, False)}</td><td>{_d(x.get("exam_date"))}</td><td>{_d(x.get("result_date"))}</td></tr>'
    head = '<thead><tr><th>시험</th><th>접수</th><th>시험일</th><th>발표일</th></tr></thead>'
    sec = ''
    if up:
        sec += '<h2>다가오는 시험</h2><div class="tw"><table>' + head + '<tbody>' + ''.join(li(x) for x in up) + '</tbody></table></div>'
    sec = ('<h2>입시 일정표</h2><ul><li><a href="/exam/jeongsi-univ-2027/">2027학년도 정시 대학별 합격자 발표일·등록 기간</a></li><li><a href="/exam/nonsul-2027/">2027학년도 대학별 논술 시험일</a></li></ul>' if (_rows('jeongsi_2027_universities.json') or _rows('nonsul_2026_2027.json')) else '') + sec
    if os.path.isdir(os.path.join(DATA, 'bank')) and any(f.endswith('.json') for f in os.listdir(os.path.join(DATA, 'bank'))):
        sec = '<h2>문제은행</h2><ul><li><a href="/exam/bank/">시험별 연습문제 풀어 보기(운전면허·근로기준법·한국사 등)</a></li></ul>' + sec
    for cat in CATS + sorted({x.get('category', '기타') for x in ex} - set(CATS)):
        L = [x for x in ex_s if x.get('category', '기타') == cat]
        if L:
            sec += f'<h2>{E(cat)}</h2><div class="tw"><table>{head}<tbody>' + ''.join(li(x) for x in L) + '</tbody></table></div>'
    hub = ('<div class="ex"><p class="bc"><a href="/">홈</a> › 시험 일정</p><h1>시험 일정·접수·발표일·컷 모음</h1>'
           f'<p>접수 기간과 시험일, 발표일을 시험별로 모았습니다. 현재 시험 {len(ex)}개의 일정이 있습니다. '
           '「작년 기준」으로 표시한 시험은 새 공고가 나오기 전이라 지난 회차 일정을 적었습니다.</p>' + sec + '</div>' + CSS)
    page('/exam/', '시험 일정·접수·발표일·컷 모음 — 수능·공무원·자격증 — 가난한 박과장', '수능, 공무원, 국가자격, 전문자격, 어학시험의 접수 기간·시험일·발표일과 예상 컷을 공식 출처와 함께 모았어.', hub, [('홈', '/'), ('시험 일정', '/exam/')])
    urls += table_pages(page)
    urls.append('/exam/')
    print('시험 허브', len(ex), '건')
    return urls
