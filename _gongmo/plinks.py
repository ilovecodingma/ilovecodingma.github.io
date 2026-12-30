# -*- coding: utf-8 -*-
"""내부 링크 보강(2026-11-19 마케터 「구글을 뚫어야 해」 전술, 개발 몫): 빌드가 끝난 HTML 에 링크 블록을 끼워 넣는다(prune_1116 과 같은 사후 처리, 매 빌드 멱등).
 A. 지금 많이 찾는 가이드(우선 10편): 홈·가이드·이슈·공모전·돈 허브와 방문이 많은 글 4곳
 B. 링크를 2개 미만 받는 글: /more/ 모음 페이지 + 같은 분야 허브의 「이 분야의 다른 글」 (글마다 인바운드 2개 이상이 되게)
 블록은 <!--pl-->…<!--/pl--> 로 감싸고, 인바운드 계산에서는 이 블록을 뺀다(없애도 다음 빌드에서 같은 결과가 나오게)."""
import html
import json
import os
import re
import urllib.parse as up

E = html.escape
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PRIORITY = ['/guide/employment-support-target-veterans-apply/', '/guide/conditional-recipient-self-support-work-duty/', '/money/guide/suneung-2027-timetable/',
            '/money/guide/teacher-pay-2027-salary-table/', '/money/guide/industrial-accident-insurance-rate-2027/', '/contest/deadline-11/',
            '/money/guide/youth-monthly-rent-local-support-2026/', '/guide/daily-worker-short-job-wage-tax-insurance/', '/money/guide/civil-servant-pay-2027-schedule/',
            '/money/guide/national-technical-qualification-2027-exam-schedule/']
HOSTS_A = ['/money/guide/', '/guide/', '/issue/', '/contest/', '/money/guide/insurance-rates-2027-table/', '/money/guide/teacher-exam-2027-schedule/',
           '/issue/suneung-day-checklist-1104/', '/issue/insurance-rates-2027-1104/']
AREA_HUBS = {'/lab/': '/lab/', '/issue/': '/issue/', '/analyst/': '/analyst/', '/money/': '/money/guide/', '/hot/': '/hot/', '/pick/': '/pick/', '/fridge/': '/fridge/', '/ssul/': '/ssul/'}
MARK = re.compile(r'<!--pl-->.*?<!--/pl-->', re.S)
HOTM = re.compile(r'<!--plh-->.*?<!--/plh-->', re.S)
HOT = [('/issue/suneung-2027-grade-cut-difficulty-answers-1119/', '2027 수능 등급컷·난이도·정답 (표 저녁 갱신)')]   # 마케터 요청 11/19: 오늘 저녁 수능 등급컷 검색. 글이 없으면 아무것도 끼우지 않는다
try:   # 2026-12-18: 어제 검색 방문 상위 5개(hot_auto.py)가 있으면 그것으로 — 한 달 지난 수능 링크 대신
    import datetime as _dt, subprocess as _sp, sys as _sys
    _hp = os.path.join(HERE, 'hot_auto.json')
    if not os.path.exists(_hp) or json.load(open(_hp, encoding='utf-8')).get('day') != (_dt.date.today() - _dt.timedelta(days=1)).isoformat():
        _sp.run([_sys.executable, '-X', 'utf8', os.path.join(HERE, 'hot_auto.py')], cwd=HERE, timeout=90, capture_output=True)   # 하루 1회만 D1 조회
    _ha = json.load(open(os.path.join(HERE, 'hot_auto.json'), encoding='utf-8')).get('hot') or []
    if _ha:
        HOT = [tuple(x) for x in _ha]
except Exception:
    pass
HOT_TOP = ['/', '/issue/']
HOT_HOSTS = ['/money/guide/suneung-2027-timetable/', '/money/guide/suneung-2027-score-release-date-check/', '/issue/suneung-day-checklist-1104/']
CSS = '<style>.pl{margin:28px 0;padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px}.pl h2{font-size:18px;margin:0 0 8px}.pl ul{margin:0;padding-left:18px}.pl li{margin:4px 0;line-height:1.6}</style>'


def _f(u):
    return os.path.join(ROOT, u.strip('/'), 'index.html') if u != '/' else os.path.join(ROOT, 'index.html')


def _read(u):
    try:
        return open(_f(u), encoding='utf-8', errors='ignore').read()
    except OSError:
        return ''


def _title(u):
    h = _read(u)
    m = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S) or re.search(r'<title>(.*?)</title>', h, re.S)
    t = re.sub(r'<[^>]+>', '', m.group(1)).strip() if m else ''
    return html.unescape(t.split(' | ')[0])[:60]


def _inject(u, block):
    p = _f(u)
    if not os.path.exists(p):
        return False
    h = open(p, encoding='utf-8').read()
    h = MARK.sub('', h)
    b = '<!--pl-->' + block + '<!--/pl-->'
    for tag in ('</main>', '<footer', '</body>'):
        if tag in h:
            h = h.replace(tag, b + tag, 1)
            open(p, 'w', encoding='utf-8', newline='\n').write(h)
            return True
    return False


def _inject_hot(u, block, top):
    p = _f(u)
    if not os.path.exists(p):
        return False
    h = HOTM.sub('', open(p, encoding='utf-8').read())
    b = '<!--plh-->' + block + '<!--/plh-->'
    if u == '/' and '</form>' in h:   # 첫 화면은 검색창 아래 한 줄(2026-12-30)
        h = h.replace('</form>', '</form>' + b, 1)
    elif top and '</h1>' in h:
        h = h.replace('</h1>', '</h1>' + b, 1)
    else:
        for tag in ('</main>', '<footer', '</body>'):
            if tag in h:
                h = h.replace(tag, b + tag, 1)
                break
        else:
            return False
    open(p, 'w', encoding='utf-8', newline=chr(10)).write(h)
    return True


def hot(urls):
    live = [(u, t) for u, t in HOT if os.path.exists(_f(u))]
    n = 0
    for u in HOT_TOP + HOT_HOSTS:
        p = _f(u)
        if not os.path.exists(p):
            continue
        if not live:
            h = open(p, encoding='utf-8').read()
            if '<!--plh-->' in h:
                open(p, 'w', encoding='utf-8', newline=chr(10)).write(HOTM.sub('', h))
            continue
        blk = ('<div class="plh" style="margin:12px 0;padding:10px 14px;border:1px solid #dce1e7;border-radius:4px"><b style="display:block;font-size:14px;margin-bottom:4px">지금 많이 보는 글</b>'
               + ''.join(f'<a href="{E(a)}" style="display:block;padding:5px 0;font-weight:700;line-height:1.4">{E(t)}</a>' for a, t in live) + '</div>') if len(live) > 1 else \
              '<p class="plh" style="margin:12px 0;padding:12px 14px;border:1px solid #dce1e7;border-radius:4px;font-weight:700">' + ' · '.join(f'<a href="{E(a)}">{E(t)}</a>' for a, t in live) + '</p>'
        if u == '/':
            blk = '<p class="plh ct-hot"><span>많이 보는 글</span>' + ''.join(f'<a href="{E(a)}">{E(t)}</a>' for a, t in live[:4]) + '</p>'
        n += _inject_hot(u, blk, u in HOT_TOP)
    return n


def fix_ld(urls):
    """Article 구조화 데이터에 dateModified 가 없는 /guide/ 글에 넣는다(값은 사이트맵 lastmod.json 의 지난 빌드 날짜, 없으면 게시일)."""
    try:
        lm = json.load(open(os.path.join(HERE, 'lastmod.json'), encoding='utf-8'))
    except Exception:
        lm = {}
    n = 0
    for u in urls:
        if not u.startswith('/guide/') or not u.endswith('/'):
            continue
        p = _f(u)
        if not os.path.exists(p):
            continue
        h = open(p, encoding='utf-8').read()
        changed = False

        def sub(m):
            nonlocal changed
            try:
                j = json.loads(m.group(1))
            except Exception:
                return m.group(0)
            if isinstance(j, dict) and j.get('@type') == 'Article' and not j.get('dateModified') and j.get('datePublished'):
                j['dateModified'] = (lm.get(u) or [None, j['datePublished']])[1] or j['datePublished']
                changed = True
                return '<script type="application/ld+json">' + json.dumps(j, ensure_ascii=False).replace('</', '<' + chr(92) + '/') + '</script>'
            return m.group(0)
        h2 = re.sub(r'<script type="application/ld\+json">(.*?)</script>', sub, h, flags=re.S)
        if changed:
            open(p, 'w', encoding='utf-8', newline=chr(10)).write(h2)
            n += 1
    return n


def _hot_search(sm, n=10):
    """2026-12-16: 고정 목록 대신 최근 7일 검색(다음·네이버·구글·빙) 도착 상위 글"""
    try:
        d = json.load(open(os.path.join(HERE, 'inflow_daily.json'), encoding='utf-8'))
    except Exception:
        return []
    c = {}
    for day in d.get('days', [])[:7]:
        for ch, lst in (day.get('by_channel') or {}).items():
            if '검색' not in ch:
                continue
            for u, k in lst:
                if u in sm and u not in _BL and not _OFF.search(u) and os.path.exists(_f(u)) and u not in ('/', '/money/guide/', '/guide/'):
                    c[u] = c.get(u, 0) + k
    return [u for u, _ in sorted(c.items(), key=lambda x: -x[1])[:n]]


try:   # 2026-12-29 검색에서 뺀 글·주제 밖 글은 추천 칸에 걸지 않는다
    from exam_home import BLOCKED as _BL
except Exception:
    _BL = set()
_OFF = re.compile(r'zodiac|fortune|award|star-')


def _newest(sm, n=10):
    """2026-12-16: kin_guides.json 끝(가장 최근에 넣은 글)부터 n편"""
    try:
        G = json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']
    except Exception:
        return []
    out = []
    for g in reversed(G):
        u = '/money/guide/' + g['slug'] + '/'
        if u in sm and u not in _BL and not _OFF.search(u) and os.path.exists(_f(u)):
            out.append(u)
        if len(out) >= n:
            break
    return out


def run(urls, page):
    sm = {u for u in urls if u.endswith('/')}
    # 인바운드 계산(우리가 끼운 블록은 뺀다)
    inb = {}
    for u in sm:
        if u == '/more/':
            continue   # 모음 페이지의 링크는 세지 않는다(세면 다음 빌드에서 목록이 비어 오락가락한다)
        h = HOTM.sub('', MARK.sub('', _read(u)))
        for m in set(re.findall(r'href="(/[^"#?]*)', h)):
            m = up.unquote(m)
            if not m.endswith('/') and '.' not in m.rsplit('/', 1)[-1]:
                m += '/'
            if m in sm and m != u:
                inb[m] = inb.get(m, 0) + 1
    low = sorted(u for u in sm if inb.get(u, 0) < 2 and not u.startswith(('/book/', '/c/', '/a/', '/devlog/', '/more/')) and os.path.exists(_f(u)))
    # /more/ 모음 페이지(분야별 전체 목록)
    by0 = {}
    for u in low:
        by0.setdefault(next((a for a in AREA_HUBS if u.startswith(a)), '기타'), []).append(u)
    NM = {'/lab/': '수상작·분석', '/issue/': '이슈', '/analyst/': '분석', '/money/': '제도 가이드', '/hot/': '요즘 뜨는 주제', '/pick/': '추천', '/fridge/': '냉장고', '/ssul/': '이야기', '기타': '기타'}
    secs = ''.join(f'<h2>{E(NM.get(k, k))}</h2><ul>' + ''.join(f'<li><a href="{E(u)}">{E(_title(u) or u)}</a></li>' for u in lst) + '</ul>' for k, lst in by0.items())
    page('/more/', '함께 보면 좋은 글 모음', '검색이나 목록에서 놓치기 쉬운 가이드·이슈·분석 글을 분야별로 모았습니다.',
         '<div class="sk"><p class="bc"><a href="/">홈</a> › 놓치기 쉬운 글</p><h1>함께 보면 좋은 글 모음</h1><p>지난 글을 분야별로 모았습니다.</p>' + secs + '</div>', [('홈', '/'), ('놓치기 쉬운 글', '/more/')])
    sm.add('/more/')
    # A
    pri = [(u, _title(u)) for u in _hot_search(sm)] or [(u, _title(u)) for u in PRIORITY if os.path.exists(_f(u))]
    newest = [(u, _title(u)) for u in _newest(sm)]
    blockA = ('<section class="pl"><h2>지금 많이 찾는 가이드</h2><ul>' + ''.join(f'<li><a href="{E(u)}">{E(t)}</a></li>' for u, t in pri) + '<li><a href="/more/">함께 보면 좋은 글 모음 →</a></li></ul>'
              + ('<h2>새로 올라온 글</h2><ul>' + ''.join(f'<li><a href="{E(u)}">{E(t)}</a></li>' for u, t in newest) + '</ul>' if newest else '') + '</section>' + CSS)
    nA = sum(_inject(u, blockA) for u in HOSTS_A if u in sm)
    # B: /more/ 모음(분야별) + 분야 허브 블록
    by = {}
    for u in low:
        k = next((a for a in AREA_HUBS if u.startswith(a)), '기타')
        by.setdefault(k, []).append(u)
    nB = 0
    for k, lst in by.items():
        hub = AREA_HUBS.get(k)
        if not hub or hub not in sm:
            continue
        blk = ('<section class="pl"><h2>이 분야의 다른 글</h2><ul>' + ''.join(f'<li><a href="{E(u)}">{E(_title(u) or u)}</a></li>' for u in [x for x in lst if 'content="noindex' not in _read(x)[:6000]][:60]) + '</ul></section>' + CSS)
        nB += _inject(hub, blk)
    return dict(hot=hot(urls), ld_fixed=fix_ld(urls), low=len(low), hosts_a=nA, hubs_b=nB, by={k: len(v) for k, v in by.items()}), low
