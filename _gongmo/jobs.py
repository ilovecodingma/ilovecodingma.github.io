# -*- coding: utf-8 -*-
"""이력서 맞춤 회사 찾기 자료 수집 (2026-12-30 사용자 지시).
잡알리오(job.alio.go.kr) 진행 중 공고를 읽어 assets/jobs/data.json 을 만든다. 상세는 새 공고만 읽는다.
이력서는 브라우저 안에서만 읽으므로 서버 쪽에는 이력서 관련 코드가 없다."""
import html, json, os, re, sys, time, datetime
import urllib.request as U
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, 'jobs_cache.json'); OUT = os.path.join(ROOT, 'assets', 'jobs', 'data.json')
BASE = 'https://job.alio.go.kr/'
LAB = ['표준직무(NCS)', '학력정보', '근무분야', '채용구분', '고용형태', '대체인력여부', '근무지', '급여정보', '채용인원', '우대조건', '채용기간', '등록일']

def get(u):
    return U.urlopen(U.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read().decode('utf-8', 'replace')

def tx(s):
    s = re.sub(r'<(script|style)\b.*?</\1>', ' ', s, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()

def detail(i):
    x = tx(get(f'{BASE}recruitview.do?idx={i}'))
    a = x.find('공고 URL :'); a = a if a > 0 else x.find('표준직무(NCS)')
    if a < 0:
        return None
    b = x.find("' 에서 진행중인", a); head = x[a:b if b > 0 else a + 1500]
    d, pos = {}, []
    p = 0
    for k in LAB:
        q = head.find(k, p)
        if q >= 0:
            pos.append((q, k)); p = q + len(k)
    for n, (q, k) in enumerate(pos):
        d[k] = head[q + len(k): pos[n + 1][0] if n + 1 < len(pos) else len(head)].strip()
    d['등록일'] = d.get('등록일', '')[:10]
    c = x.find('응시자격', b if b > 0 else a); e = x.find('공고문', c)
    m, n2 = x.find('결격사유', c), x.find('우대내용', c)
    q1 = x[c:m if m > 0 else e]; q2 = x[n2:x.find('전형절차', n2)] if n2 > 0 else ''
    d['_t'] = (q1 + ' ' + q2)[:6000]
    return d

def collect():
    cache = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}
    rows, page = {}, 1
    while page <= 80:
        w = get(f'{BASE}recruit.do?pageNo={page}&ing=2'); new = 0
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>', w, flags=re.S):
            m = re.search(r'recruitview\.do\?idx=(\d+)', r)
            if not m or m.group(1) in rows:
                continue
            c = [tx(t) for t in re.findall(r'<td[^>]*>(.*?)</td>', r, flags=re.S)]
            rows[m.group(1)] = c; new += 1
        if not new:
            break
        page += 1; time.sleep(.6)
    if len(rows) < 30:
        raise SystemExit(f'목록 {len(rows)}건: 사이트 구조 확인 필요, 기존 자료 유지')
    fail = 0
    for i, c in rows.items():
        if i not in cache:
            try:
                d = detail(i)
                if d:
                    cache[i] = {'row': c, 'd': d}
                else:
                    fail += 1
            except Exception:
                fail += 1
            time.sleep(.6)
    cache = {i: v for i, v in cache.items() if i in rows}
    for i, v in cache.items():
        r = rows[i]; k = next((n for n, x in enumerate(r) if re.match(r'\d{4}\.\d\d\.\d\d', x)), 6)   # 등록일 앞: 제목·기관·근무지·고용형태
        v['ttl'], v['org'] = r[k - 4], r[k - 3]
    with open(CACHE + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(cache, f, ensure_ascii=False)
    os.replace(CACHE + '.tmp', CACHE)
    print('진행 중', len(rows), '상세', len(cache), '실패', fail, '쪽', page)
    return cache

if __name__ == '__main__':
    c = collect()
    import jobs_page; jobs_page.export(c)
