# -*- coding: utf-8 -*-
"""검색 수요 → 빈 주제 뽑기 (2026-12-16 사용자 「애드센스 말고 자연유입 하루 1만」).
출처: 구글 트렌드 한국 급상승 RSS(뉴스 제목 포함) + 네이버·다음 자동완성(시기 씨앗어 + 급상승어 확장).
기존 가이드(kin_guides.json 제목·h1·kw·desc)와 대기열·작성 장부에 없는 것만 점수순으로 저장.
사용: python -X utf8 demand_gaps.py [--top 40]  → demand/gaps_MMDD_HH.json"""
import json, os, re, sys, time, datetime, urllib.request, urllib.parse, glob
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'demand'); os.makedirs(OUT, exist_ok=True)
LEDGER = os.path.join(OUT, '_taken.txt')
UA = {'User-Agent': 'Mozilla/5.0'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=12).read().decode('utf-8', 'replace')
def naver(q):
    try: return [x[0] for x in json.loads(get('https://ac.search.naver.com/nx/ac?q=%s&st=100&r_format=json&q_enc=UTF-8&r_enc=UTF-8' % urllib.parse.quote(q)))['items'][0]]
    except Exception: return []
def daum(q):
    try: return json.loads(get('https://suggest.search.daum.net/sushi/opensearch/pc?q=%s' % urllib.parse.quote(q)))[1]
    except Exception: return []
def trends():
    try: x = get('https://trends.google.com/trending/rss?geo=KR')
    except Exception: return []
    out = []
    for it in re.findall(r'<item>(.*?)</item>', x, re.S):
        t = re.search(r'<title>(.*?)</title>', it); tr = re.search(r'<ht:approx_traffic>(.*?)</ht:approx_traffic>', it)
        news = re.findall(r'<ht:news_item_title>(.*?)</ht:news_item_title>', it)
        if t: out.append({'q': t.group(1), 'traffic': tr.group(1) if tr else '', 'news': [re.sub(r'&[a-z#0-9]+;', '', n) for n in news[:3]]})
    return out
def main():
    top = int(sys.argv[sys.argv.index('--top') + 1]) if '--top' in sys.argv else 40
    now = datetime.datetime.now(); y = now.year + (1 if now.month == 12 else 0); m2 = (now.month % 12) + 1
    pre = [f'{y} ', f'{y}년 ', f'{now.month}월 ', f'{m2}월 ', '올해 ', '내년 ', '연말 ' if now.month in (11, 12) else '', '설날 ' if now.month in (12, 1, 2) else '']
    seeds = [p + c for p in pre if p for c in '가나다라마바사아자차카타파하'] + [f'{y} {w}' for w in ['달라지는', '인상', '지원금', '신청', '일정', '시험', '기준', '금액', '요율', '공무원', '청년', '노인', '부모', '세금', '자동차', '청약', '수당', '접수', '발표', '개봉']]
    T = trends()
    for t in T:
        seeds.append(t['q'])
    cand = {}
    for s in seeds:
        for i, q in enumerate(naver(s)): cand.setdefault(q, [0, []]); cand[q][0] += 10 - i; cand[q][1].append('n')
        for i, q in enumerate(daum(s)): cand.setdefault(q, [0, []]); cand[q][0] += 10 - i; cand[q][1].append('d')
        time.sleep(0.12)
    for t in T:
        cand.setdefault(t['q'], [0, []]); cand[t['q']][0] += 40; cand[t['q']][1].append('trend:' + t['traffic'])
    G = json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']
    docs = [(g.get('title', '') + g.get('h1', '') + ' '.join(g.get('kw') or [] if isinstance(g.get('kw'), list) else [str(g.get('kw') or '')]) + g.get('desc', '')).replace(' ', '') for g in G]
    taken = set(open(LEDGER, encoding='utf-8').read().split('\n')) if os.path.exists(LEDGER) else set()
    stop = {str(y), f'{y}년', '올해', '내년', '연말', '새해', '신년'} | {f'{i}월' for i in range(1, 13)}
    gaps = []
    for q, (sc, src) in cand.items():
        if q in taken: continue
        toks = [t.replace(f'{y}년', '').replace(str(y), '') for t in q.split() if t not in stop]
        toks = [t for t in toks if len(t) >= 2]
        if not toks: continue
        if any(all(t in d for t in toks) for d in docs): continue
        gaps.append({'q': q, 'score': sc + 3 * len(src), 'src': sorted(set(src))})
    gaps.sort(key=lambda x: -x['score'])
    fn = os.path.join(OUT, f'gaps_{now:%m%d_%H}.json')
    json.dump({'at': now.isoformat(timespec='minutes'), 'trends': T, 'gaps': gaps[:top * 5]}, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(fn, 'trends', len(T), 'cand', len(cand), 'gaps', len(gaps))
if __name__ == '__main__':
    main()
