# -*- coding: utf-8 -*-
"""가이드 흘려 올리기 (2026-12-14 사용자 「올릴 때마다 몰아서 말고 커뮤니티처럼 자연스럽게, 매시 빌드 때문에 한 박자 늦다」).
대기열 _gongmo/guide_queue/*.json (가이드 객체 하나 또는 리스트) 에서 가장 오래된 것부터 N편을 꺼내
kin_guides.json 에 넣고 → 가이드 페이지만 렌더(build.kin_guides, 약 35초) → 사이트맵에 새 주소 추가 → IndexNow →
money/guide·book·kin_guides.json·사이트맵만 커밋·푸시. 라이브까지 GitHub Pages 2~3분.
사용: python -X utf8 guide_drip.py [--n 2] [--no-push]
대기열에 넣기: python -X utf8 guide_drip.py --enqueue <staging JSON 경로...>  (리스트를 한 편씩 쪼개 넣음)
전체 빌드 중(.lock 있음 또는 매시 05~22분)에는 아무것도 안 하고 끝난다."""
import os, sys, json, glob, re, shutil, subprocess, datetime, urllib.request, time

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
Q = os.path.join(HERE, 'guide_queue'); DONE = os.path.join(Q, '_done')
KIN = os.path.join(HERE, 'kin_guides.json')
SITE = 'https://sungprofile.cloud'; KEY = '5d0b54e7778c4d46a6de43d65f168163'
LOG = os.path.join(Q, '_log.txt')


def log(s):
    line = f'{datetime.datetime.now():%m-%d %H:%M} {s}'
    print(line)
    os.makedirs(Q, exist_ok=True)
    open(LOG, 'a', encoding='utf-8').write(line + '\n')


def run(a):
    return subprocess.run(a, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')


def check(g, slugs):
    e = []
    for k in ('slug', 'title', 'h1', 'desc', 'basis', 'lead', 'sections', 'sources'):
        if not g.get(k):
            e.append(f'{k} 없음')
    if g.get('slug') in slugs:
        e.append('이미 있는 slug')
    if len(g.get('desc', '')) > 150:
        e.append('desc 150자 초과')
    for s in g.get('sections', []):
        t = s.get('table')
        if t and len({len(r) for r in t}) > 1:
            e.append(f'표 열 수 불일치: {s.get("h")}')
    txt = json.dumps(g, ensure_ascii=False)
    if re.search(r'<(?!/?b>)', txt.replace('\\u003c', '<')):
        e.append('꺾쇠')
    return e


def enqueue(paths):
    os.makedirs(Q, exist_ok=True)
    n = 0
    for p in paths:
        d = json.load(open(p, encoding='utf-8'))
        for g in (d if isinstance(d, list) else [d]):
            if not isinstance(g, dict) or 'slug' not in g:
                continue
            fn = os.path.join(Q, f'{time.time_ns()}_{g["slug"]}.json')
            json.dump(g, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            n += 1
    print('대기열에 넣음', n, '남은 수', len(glob.glob(os.path.join(Q, '*.json'))))


def main():
    a = sys.argv[1:]
    if a[:1] == ['--enqueue']:
        return enqueue(a[1:])
    n = int(a[a.index('--n') + 1]) if '--n' in a else 2
    push = '--no-push' not in a
    m = datetime.datetime.now().minute
    if os.path.exists(os.path.join(HERE, '.lock')) or 5 <= m <= 22:
        print('전체 빌드 시간대라 건너뜀'); return
    # 12/14 구글 노출 급락 → 하루 상한(기본 25편). 오늘 로그의 「올림 N편」 합계로 센다
    cap = int(a[a.index('--cap') + 1]) if '--cap' in a else 25
    today = f'{datetime.datetime.now():%m-%d}'
    done_today = sum(int(x.group(1)) for x in re.finditer(r'^' + today + r' \S+ 올림 (\d+)편', open(LOG, encoding='utf-8').read() if os.path.exists(LOG) else '', re.M))
    if done_today >= cap:
        print(f'오늘 상한 {cap}편 채움'); return
    n = min(n, cap - done_today)
    files = sorted(glob.glob(os.path.join(Q, '*.json')))[:n]
    if not files:
        print('대기열 비었음'); return
    KD = json.load(open(KIN, encoding='utf-8'))
    slugs = {g['slug'] for g in KD['guides']}
    add, used = [], []
    for f in files:
        g = json.load(open(f, encoding='utf-8'))
        e = check(g, slugs)
        g.get('related') and g.__setitem__('related', [r for r in g['related'] if re.match(r'/money/guide/([^/]+)/$', r[0]) and re.match(r'/money/guide/([^/]+)/$', r[0]).group(1) in slugs])
        if e:
            log(f'건너뜀 {g.get("slug")}: {e}')
            os.makedirs(DONE, exist_ok=True); shutil.move(f, os.path.join(DONE, 'ERR_' + os.path.basename(f)))
            continue
        add.append(g); used.append(f); slugs.add(g['slug'])
    if not add:
        return
    shutil.copy(KIN, KIN + '.bak_drip')
    KD['guides'] += add
    json.dump(KD, open(KIN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sys.path.insert(0, HERE)
    import build as B
    t = time.time(); urls = B.kin_guides()
    miss = [g['slug'] for g in add if f'/money/guide/{g["slug"]}/' not in urls]
    if miss:
        log(f'렌더 실패 {miss} — 되돌림'); shutil.copy(KIN + '.bak_drip', KIN); return
    new = [f'{SITE}/money/guide/{g["slug"]}/' for g in add] + [f'{SITE}/money/guide/']
    today = datetime.date.today().isoformat()
    for fn in ('sitemap-money.xml', 'sitemap.xml'):
        p = os.path.join(ROOT, fn)
        if os.path.exists(p):
            s = open(p, encoding='utf-8').read()
            ad = ''.join(f'<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n' for u in new if f'<loc>{u}</loc>' not in s)
            if ad and '</urlset>' in s:
                open(p, 'w', encoding='utf-8', newline='\n').write(s.replace('</urlset>', ad + '</urlset>'))
    os.makedirs(DONE, exist_ok=True)
    for f in used:
        shutil.move(f, os.path.join(DONE, os.path.basename(f)))
    pushed = None
    if push:
        paths = ['money/guide', 'book', '_gongmo/kin_guides.json', 'sitemap-money.xml', 'sitemap.xml']
        paths = [p for p in paths if os.path.exists(os.path.join(ROOT, p))]
        run(['git', 'add', '--'] + paths)
        if run(['git', 'diff', '--cached', '--quiet', '--'] + paths).returncode:
            run(['git', 'commit', '-q', '-m', f'가이드 흘려 올리기: {", ".join(g["slug"] for g in add)[:120]}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>', '--'] + paths)
        pushed = run(['git', 'push', 'origin', 'HEAD:main']).returncode == 0
    sent = False
    if pushed is not False:
        body = json.dumps({'host': 'sungprofile.cloud', 'key': KEY, 'keyLocation': f'{SITE}/{KEY}.txt', 'urlList': new}).encode()
        for ep in ('https://api.indexnow.org/indexnow', 'https://searchadvisor.naver.com/indexnow'):
            try:
                urllib.request.urlopen(urllib.request.Request(ep, data=body, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=30); sent = True
            except Exception:
                pass
    log(f'올림 {len(add)}편 렌더 {time.time()-t:.0f}초 push={pushed} indexnow={sent} 남은 {len(glob.glob(os.path.join(Q, "*.json")))} : ' + ', '.join(g['slug'] for g in add))


if __name__ == '__main__':
    main()
