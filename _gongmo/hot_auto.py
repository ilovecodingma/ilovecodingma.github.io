# -*- coding: utf-8 -*-
"""홈·이슈 맨 위 「지금 많이 보는 글」 한 줄을 어제 실제 방문(D1 hit_daily, 검색 유입) 상위 5개로 자동 갱신(2026-12-18, 11/19 수능 링크가 한 달째 걸려 있던 문제).
사용: python -X utf8 hot_auto.py → hot_auto.json 저장. plinks.HOT 가 이 파일을 읽는다. 하루 1회(아침 점검)면 충분."""
import json, os, re, datetime, html
import inflow_report as R
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
d = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
rows = R.query("SELECT path, SUM(v) v FROM hit_daily WHERE day=? AND ch LIKE '%검색%' AND path LIKE '/%/%' GROUP BY path ORDER BY v DESC LIMIT 15", [d])
out = []
for r in rows:
    p = r['path']
    f = os.path.join(ROOT, p.strip('/').replace('/', os.sep), 'index.html')
    if not os.path.exists(f):
        continue
    h = open(f, encoding='utf-8').read()
    if 'noindex' in h[:4000]:
        continue
    m = re.search(r'<title>(.*?)</title>', h, re.S)
    t = html.unescape(m.group(1)).split(' | ')[0].split(' — ')[0].strip() if m else ''
    if t:
        out.append([p, t if len(t) <= 30 else t[:30].rsplit(' ', 1)[0]])
    if len(out) >= 5:
        break
json.dump({'day': d, 'hot': out}, open(os.path.join(HERE, 'hot_auto.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(d, len(out), out)
