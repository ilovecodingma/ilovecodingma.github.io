# -*- coding: utf-8 -*-
"""루리 위키 (2026-10-23 사용자 「docs 수준 퀄리티 · 루리 위키」).
이미 만들어진 정보성 글(생활 돈 가이드·가이드·개발 지식·평론·English)을 문서 사이트처럼 묶는다.
  - /wiki/ 허브: 검색 + 묶음별 글 목록 + 처음 읽는다면
  - 각 글: 왼쪽 글 목록(묶음별·현재 글 강조·검색) / 오른쪽 「이 페이지에서」 목차 / 아래 이전·다음 글
글 본문과 주소는 건드리지 않는다. 빌드 마지막(auto_thin 이후)에 한 번 호출: build_wiki(urls, noindex, page_fn, root, site).
"""
import os, re, json, html as H

GROUPS = [
    ('dev', '자기개발 · 개발 지식', '', re.compile(r'^/dev/[^/]+/$')),
    ('guide', '신청·재발급 절차', '', re.compile(r'^/guide/[^/]+/$')),
    ('money', '시험·생활 정보 가이드', '', re.compile(r'^/money/guide/[^/]+/$')),
    ('review', '평론', '', re.compile(r'^/review/[^/]+/$')),
    ('en', 'English guides', '', re.compile(r'^/en/guide/[^/]+/$')),
]
START = ['/money/guide/energy-voucher/', '/money/guide/eitc/', '/money/guide/naeil-card/', '/money/guide/severance/']
E = lambda t: H.escape(str(t), quote=True)


HERE_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _clean(t):
    return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()


def _trim(t, n=100):
    """요약은 완결된 문장으로. 첫 문장이 길면 마지막 공백에서 자르고, 금액·단위 중간(숫자 바로 뒤)에서는 끊지 않는다."""
    t = re.sub(r'\s+', ' ', t).strip()
    m = re.match(r'(.+?[요다])\.(?:\s|$)', t)
    if m and len(m.group(1)) + 1 <= n:
        return m.group(1) + '.'
    if len(t) <= n:
        return t
    cut = t[:n]
    sp = cut.rfind(' ')
    cut = cut[:sp] if sp > n * 0.5 else cut
    cut = re.sub(r'[\s·,(\[]+$', '', cut)
    while re.search(r'[\d,]$', cut):
        sp = cut.rfind(' ')
        if sp < 20:
            break
        cut = cut[:sp]
    return cut + '…'


def _read(root, u):
    f = os.path.join(root, u.strip('/'), 'index.html')
    return open(f, encoding='utf-8').read() if os.path.exists(f) else None


def collect(urls, noindex, root):
    arts = []
    seen = set()
    for u in urls:
        if u in seen or u in noindex:
            continue
        g = next((g for g in GROUPS if g[3].match(u)), None)
        if not g:
            continue
        doc = _read(root, u)
        if not doc or 'location.replace' in doc or 'name="robots" content="noindex' in doc:
            continue
        m = re.search(r'<main[^>]*>(.*)</main>', doc, re.S)
        if not m:
            continue
        mh = m.group(1)
        h1 = re.search(r'<h1[^>]*>(.*?)</h1>', mh, re.S)
        if not h1:
            continue
        title = re.sub(r'^[^\w가-힣]+', '', _clean(h1.group(1)))
        desc, fb = '', ''
        LAW = re.compile(r'시행규칙|시행령|별표|제\d+조|제\d+항|법률|조문')   # 법령 문장은 카드 요약으로 쓰지 않는다(2026-10-23 UI 2차 10번)
        for p in re.findall(r'<(?:p|li)[^>]*>(.*?)</(?:p|li)>', mh[mh.find('</h1>'):], re.S):
            t = _clean(p)
            if len(t) >= 40 and not t.startswith(('기준', '홈 ›')) and not LAW.search(t):
                c = _trim(t, 72)
                if not c.endswith('…'):
                    desc = c
                    break
                fb = fb or c
        desc = desc or fb
        # id 가 h2 에 있거나(공용 글), h2 를 감싸는 section 에 있는(생활 돈 가이드) 두 경우를 모두 읽는다
        heads = [(i, re.sub(r'^[\d?]+\s*', '', _clean(t))) for _tg, i, t in re.findall(r'<(section|h2)\b[^>]*\bid="([^"]+)"[^>]*>(.*?)</h2>', mh, re.S) if len(_clean(t)) < 120]
        dt = (re.search(r'확인일\s*(\d{4}-\d{2}-\d{2})', mh) or [0, ''])[1]
        seen.add(u)
        arts.append({'u': u, 'g': g[0], 'title': title, 'desc': desc, 'heads': heads, 'dt': dt})
    return arts


_STOP = re.compile(r'20[0-9]{2}(?:년|학년도)?|정리|총정리|방법|안내|기준|확인|가이드|하나요|인가요|되나요|[ \-—·,:?!()「」/]')


def _grams(t):
    t = _STOP.sub('', t)
    return {t[i:i + 2] for i in range(len(t) - 1)}


def _near(arts, n=8):
    """글마다 같은 묶음 안에서 제목이 가장 가까운 글 n개(2026-11-05 품질 지침 5절: 전체 목록 대신 가까운 소수만). 닮은 글이 모자라면 바로 앞뒤 글로 채운다."""
    by = {}
    for a in arts:
        a['_g'] = _grams(a['title']); by.setdefault(a['g'], []).append(a)
    out = {}
    for g, L in by.items():
        for i, a in enumerate(L):
            sc = []
            for j, b in enumerate(L):
                if i == j or not a['_g'] or not b['_g']:
                    continue
                k = len(a['_g'] & b['_g'])
                if k >= 2:
                    sc.append((k / len(a['_g'] | b['_g']), -abs(i - j), j))
            pick = [L[j] for _s, _d, j in sorted(sc, reverse=True)[:n]]
            d = 1
            while len(pick) < min(n, len(L) - 1) and d < len(L):
                for j in (i - d, i + d):
                    if 0 <= j < len(L) and L[j] not in pick and len(pick) < n:
                        pick.append(L[j])
                d += 1
            out[a['u']] = pick
    return out


def _side(arts, cur, near):
    """왼쪽 칸: 전체 글 목록(수백 개 링크)을 모든 글에 싣지 않는다. 가까운 글 몇 개 + 묶음별 전체 보기 링크만 두고, 검색은 /assets/wiki/index.json 을 그때 불러 쓴다."""
    li = ''.join(f'<li><a href="{E(a["u"])}">{E(a["title"][:44])}</a></li>' for a in near.get(cur['u'], []))
    cnt = {}
    for a in arts:
        cnt[a['g']] = cnt.get(a['g'], 0) + 1
    allg = ''.join(f'<a href="/wiki/#g-{key}">{E(label)}</a>' for key, label, ic, _rx in GROUPS if cnt.get(key))
    return ('<aside class="wk-side"><button type="button" class="wk-toggle" aria-expanded="false">위키에서 다른 글 찾기</button><div class="wk-nav">'
            '<a class="wk-home" href="/wiki/">위키</a><input class="wk-q" type="search" placeholder="글 찾기" aria-label="위키에서 글 찾기" autocomplete="off">'
            '<ul class="wk-sr" hidden></ul>'
            + (f'<div class="wk-near"><b>가까운 글</b><ul>{li}</ul></div>' if li else '')
            + f'<div class="wk-all"><b>묶음별 전체 보기</b>{allg}</div></div></aside>')


def _toc(a):
    if len(a['heads']) < 2:
        return '<aside class="wk-toc" aria-hidden="true"></aside>'
    return ('<aside class="wk-toc"><nav aria-label="이 페이지에서"><b>이 페이지에서</b>'
            + ''.join(f'<a href="#{E(i)}">{E(t[:28])}</a>' for i, t in a['heads']) + '</nav></aside>')


def _pn(arts, a):
    L = [x for x in arts if x['g'] == a['g']]
    i = L.index(a)
    prev = f'<a class="pv" rel="prev" href="{E(L[i - 1]["u"])}"><small>← 이전 글</small>{E(L[i - 1]["title"][:40])}</a>' if i > 0 else '<span></span>'
    nxt = f'<a class="nx" rel="next" href="{E(L[i + 1]["u"])}"><small>다음 글 →</small>{E(L[i + 1]["title"][:40])}</a>' if i + 1 < len(L) else '<span></span>'
    return f'<nav class="wk-pn" aria-label="이전·다음 글">{prev}{nxt}</nav>'


def inject(arts, root, extra=None):
    n = 0
    near = _near(arts)
    label = {k: (lb, ic) for k, lb, ic, _ in GROUPS}
    for a in arts:
        f = os.path.join(root, a['u'].strip('/'), 'index.html')
        doc = open(f, encoding='utf-8').read()
        if 'wk-grid' in doc:
            continue
        m = re.search(r'<main class="w">(.*?)</main>', doc, re.S)
        if not m:
            continue
        lb, ic = label[a['g']]
        top = '' if '<p class="bc"' in m.group(1) else f'<div class="wk-top"><a href="/wiki/">위키</a><span>›</span><span>{ic} {E(lb)}</span></div>'
        # 본문을 HTML 맨 앞에 둔다(왼쪽 칸은 CSS grid-area 로 자리만 왼쪽)
        shell = ('<main class="w wk"><div class="wk-grid"><article class="wk-art">' + top + m.group(1) + (extra(a['u'].strip('/').split('/')[-1], '') if extra else '') + _pn(arts, a) + '</article>' + _side(arts, a, near) + _toc(a) + '</div>'
                 '<link rel="stylesheet" href="/assets/wiki/wiki.css?v=4"><script defer src="/assets/wiki/wiki.js?v=4"></script></main>')
        doc = doc[:m.start()] + shell + doc[m.end():]
        open(f, 'w', encoding='utf-8', newline='\n').write(doc)
        n += 1
    return n


def hub(arts, page_fn, site, aw=''):
    cards, byg = aw, {}
    def _open(a):   # 2026-12-29 검색에서 뺀 글은 위키 첫 화면 목록에서도 뺀다(글 찾기에는 남는다)
        try:
            return 'content="noindex' not in open(os.path.join(HERE_ROOT, a['u'].strip('/'), 'index.html'), encoding='utf-8').read(6000)
        except OSError:
            return False
    arts = [a for a in arts if _open(a)]
    for key, label, ic, _ in GROUPS:
        L = [a for a in arts if a['g'] == key]
        if not L:
            continue
        byg[key] = L
        li = ''.join(f'<li><a href="{E(a["u"])}"><b>{E(a["title"] if len(a["title"]) <= 60 else a["title"][:60].rsplit(" ", 1)[0] + "…")}</b><span>{E(a["desc"])}</span></a></li>' for a in L)
        cards += (f'<section class="wk-card" id="g-{key}"><h2>{ic} {E(label)} <small>{len(L)}편</small></h2>'
                  f'<ul class="wk-list">{li}</ul></section>')
    start = sorted([a for a in arts if a['g'] == 'money' and a.get('dt')], key=lambda a: a['dt'], reverse=True)[:5]
    st = ''.join(f'<a href="{E(a["u"])}"><b>{E(a["title"][:44])}</b><span>{E(a["desc"])}</span><small>확인일 {E(a["dt"])}</small></a>' for a in start)
    chips = ''.join(f'<a href="#g-{k}">{ic} {E(lb)}</a>' for k, lb, ic, _ in GROUPS if k in byg)
    body = (f'<p class="bc"><a href="/">홈</a> › 위키</p>'
            '<header class="wk-hero"><h1>위키</h1><p>급여·세금·복지·시험·신청 절차를 주제별로 찾아볼 수 있습니다.</p>'
            '<input class="wk-hq" type="search" placeholder="예: 에너지바우처, 근로장려금, 퇴직금" aria-label="위키 검색" autocomplete="off"><div class="wk-sc" role="group" aria-label="검색 범위"><button type="button" class="on" data-s="">전체</button><button type="button" data-s="money">생활 돈</button><button type="button" data-s="guide">가이드</button><button type="button" data-s="dev">개발·기타</button></div><div class="wk-res" aria-live="polite"></div>'
            f'<div class="wk-chips">{chips}</div></header>'
            + (f'<section class="wk-start"><h2>최근 확인한 가이드 <small>확인일이 가장 최근인 5편</small></h2><div class="wk-sgrid">{st}</div></section>' if st else '')
            + cards + '<link rel="stylesheet" href="/assets/wiki/wiki.css?v=4"><script defer src="/assets/wiki/wiki.js?v=4"></script>')
    page_fn('/wiki/', '위키 — 급여·세금·복지·시험·신청 절차 주제별 찾기', f'공식 출처로 확인한 생활 돈 가이드 {len(byg.get("money", []))}편과 신청 절차, 시험 글을 주제별로 정리했습니다. 제도 이름이나 상황을 적어 필요한 글을 찾을 수 있습니다.',
            body, [('가난한 박과장', '/'), ('위키', '/wiki/')])


def build_wiki(urls, noindex, page_fn, root, site, extra=None):
    arts = collect(urls, noindex, root)
    os.makedirs(os.path.join(root, 'assets', 'wiki'), exist_ok=True)
    json.dump([{'u': a['u'], 't': a['title'], 'g': a['g'], 'd': a['desc'], 'dt': a.get('dt', '')} for a in arts],
              open(os.path.join(root, 'assets', 'wiki', 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    import wiki_agent
    aw = wiki_agent.build(page_fn, urls)
    hub(arts, page_fn, site, aw)
    try:
        wiki_agent.link_tips(wiki_agent.load(), root)
    except Exception as e:
        print('위키 꿀팁 연결 실패', e)
    return len(arts), inject(arts, root, extra)
