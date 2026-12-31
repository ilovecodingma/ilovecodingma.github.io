# -*- coding: utf-8 -*-
"""글 → 다음에 실제로 연 글(최근 14일) 집계 → next_click.json. 요약 아래 「관련 글」 순서에 쓴다(build.py _g_quick).
D1 은 하루씩 날짜 색인으로만 읽는다(하루 수천 줄). 사용: python -X utf8 next_click.py  (2026-12-31)"""
import collections, datetime, json, os
import inflow_report as R
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'next_click.json')
P = ('/money/guide/', '/money/tools/')
def main(days=14):
    C = collections.defaultdict(collections.Counter); rows = 0; t = datetime.date.today()
    for i in range(days):
        H = R.query(f"select ts,vid,uid,path,dc from hits where day='{(t - datetime.timedelta(i)).isoformat()}'", []); rows += len(H)
        me = {h['vid'] for h in H if h['uid'] == 16}; V = collections.defaultdict(list)
        for h in H:
            if h['vid'] not in me and not h['dc']: V[h['vid']].append((h['ts'], (h['path'] or '').split('?')[0]))
        for v in V.values():
            if len(v) > 25: continue   # 사람으로 보기 어려운 방문
            v.sort(); s = [p for _, p in v]
            for a, b in {(a, b) for a, b in zip(s, s[1:]) if a != b and a.startswith(P[0]) and b.startswith(P) and b.count('/') == 4 and a.count('/') == 4 and b not in P}: C[a][b] += 1
    o = {a: [[b, n] for b, n in c.most_common(6) if n >= 2] for a, c in C.items()}; o = {a: v for a, v in sorted(o.items()) if v}
    json.dump(o, open(OUT + '.tmp', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1); os.replace(OUT + '.tmp', OUT)
    print('읽은 줄', rows, '글', len(o), '이동', sum(sum(c.values()) for c in C.values()))
    for a, v in sorted(o.items(), key=lambda x: -sum(n for _, n in x[1]))[:15]: print(a[13:], [(b[7:], n) for b, n in v])
if __name__ == '__main__': main()
