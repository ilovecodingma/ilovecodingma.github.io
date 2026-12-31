# -*- coding: utf-8 -*-
"""일별 유입 경로 보고 (2026-11-02 마케터 요청 6번): D1 hit_daily(워커가 매시 7분에 채움)를 읽어
날짜별 채널 → 첫 페이지 방문자 수를 _gongmo/inflow_daily.json 으로 저장하고 표로 찍는다. 읽기 전용.
사용: python -X utf8 inflow_report.py [--days 14]"""
import json, os, sys, urllib.request, collections

HERE = os.path.dirname(os.path.abspath(__file__))
DB = 'bad84d2c-a24e-4ba9-8de9-dad02f30e30e'
OUT = os.path.join(HERE, 'inflow_daily.json')


def query(sql, params):
    # 2026-12-30 사고: hits 를 자기 자신과 붙인 쿼리 4개가 1,000만 행을 읽어 하루 한도(500만, 오늘휴관과 공용)를 넘겼다. 붙이기 금지
    import re
    if re.search(r'\bjoin\b', sql, re.I) and re.search(r'\bhits\b', sql, re.I):
        raise ValueError('hits 는 join 금지(D1 읽기 한도). 필요한 칸만 받아 파이썬에서 묶을 것')
    sys.path.insert(0, r'C:\Users\k\tools\cost_guard'); import guard; guard.check(sql)   # 2026-12-31 무료 한도 지킴이
    sys.path.insert(0, os.path.expanduser('~/remote_login'))
    import cf_token
    acc, tok = cf_token.get()
    req = urllib.request.Request(f'https://api.cloudflare.com/client/v4/accounts/{acc}/d1/database/{DB}/query',
                                 data=json.dumps({'sql': sql, 'params': params}).encode(), method='POST',
                                 headers={'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json', 'User-Agent': 'jupjup-report/1'})
    r = json.load(urllib.request.urlopen(req, timeout=60))
    if not r.get('success'):
        raise RuntimeError(r.get('errors'))
    n = (r['result'][0].get('meta') or {}).get('rows_read', 0)
    if n > 100000:
        print(f'[D1] {n:,}행 읽음 — 하루 한도 500만', file=sys.stderr)
    return r['result'][0].get('results') or []


def main():
    days = int(sys.argv[sys.argv.index('--days') + 1]) if '--days' in sys.argv else 14
    import datetime
    since = (datetime.datetime.utcnow() + datetime.timedelta(hours=9) - datetime.timedelta(days=days)).strftime('%Y-%m-%d')
    rows = query('SELECT day, ch, path, v FROM hit_daily WHERE day >= ? ORDER BY day DESC, v DESC', [since])
    by = collections.OrderedDict()
    for r in rows:
        d = by.setdefault(r['day'], {'total': 0, 'ch': collections.Counter(), 'land': collections.Counter(), 'ch_land': collections.defaultdict(collections.Counter)})
        d['total'] += r['v']; d['ch'][r['ch']] += r['v']; d['land'][r['path']] += r['v']; d['ch_land'][r['ch']][r['path']] += r['v']
    out = {'at': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'), 'note': '그날 처음 들어온 방문자 기준(관리자·자동 점검 제외). 채널 → 첫 페이지별 방문자 수.', 'days': []}
    for day, d in by.items():
        out['days'].append({'day': day, 'visitors': d['total'], 'channels': d['ch'].most_common(),
                            'landing': d['land'].most_common(15),
                            'by_channel': {c: l.most_common(5) for c, l in d['ch_land'].items()}})
    # 2026-11-19 마케터 요청 5번: 주소별 일별 첫 방문자 수를 누적 보관(전체 주소, 채널 합계). 11/26 효과 비교용
    hp = os.path.join(HERE, 'inflow_land_hist.json')
    try:
        hist = json.load(open(hp, encoding='utf-8'))
    except Exception:
        hist = {}
    for day, d in by.items():
        hist[day] = dict(d['land'])
    json.dump(hist, open(hp, 'w', encoding='utf-8', newline=''), ensure_ascii=False)
    json.dump(out, open(OUT, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=1)
    for x in out['days']:
        print(x['day'], '방문자', x['visitors'])
        for c, v in x['channels'][:6]:
            print('   ', v, c, '→', ', '.join(f'{p}({n})' for p, n in x['by_channel'][c][:3]))


if __name__ == '__main__':
    main()
