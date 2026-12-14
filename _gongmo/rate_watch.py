# -*- coding: utf-8 -*-
"""2027 확정 수치 감시(12/14 작가). 공무원보수규정(일반·경찰소방·교원·군인 봉급표)과
사업종류별 산재보험료율 고시가 2027년 시행본으로 바뀌면 rate_watch_ALERT.txt 를 남긴다.
그 글들(공무원 봉급표·교사 호봉표·공안직·산재 요율 등)을 확정 수치로 바로 고치기 위한 신호.
사용: python -X utf8 rate_watch.py"""
import re, os, json, datetime, urllib.request, urllib.parse, time
HERE = os.path.dirname(os.path.abspath(__file__))
ST = os.path.join(HERE, 'rate_watch.json'); AL = os.path.join(HERE, 'rate_watch_ALERT.txt')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

def get(u):
    for i in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode('utf-8', 'ignore')
        except Exception as e:
            err = e; time.sleep(3)
    raise err

def law(name):
    t = get('https://www.law.go.kr/법령/'.replace('법령', urllib.parse.quote('법령')) + urllib.parse.quote(name))
    m = re.search(r'id="lsiSeq"\s+value="(\d+)"', t) or re.search(r'lsiSeq=(\d+)', t)
    t2 = get('https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=' + m.group(1))
    return re.search(r"efYd\s*=\s*'(\d{8})'", t2).group(1)

def adm(name):
    t = get('https://www.law.go.kr/' + urllib.parse.quote('행정규칙') + '/' + urllib.parse.quote(name))
    m = re.search(r'admRulSeq["=\s:value]*"?(\d{6,})', t)
    t2 = get('https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=' + m.group(1)) if m else t
    d = re.findall(r'(20\d\d)[.\-년]\s*(\d{1,2})[.\-월]\s*(\d{1,2})', t2)
    return m.group(1) if m else '?', max((f'{y}{int(a):02d}{int(b):02d}' for y, a, b in d), default='?')

def main():
    old = json.load(open(ST, encoding='utf-8')) if os.path.exists(ST) else {}
    new = {}
    try: new['공무원보수규정'] = law('공무원보수규정')
    except Exception as e: new['공무원보수규정'] = 'ERR ' + str(e)[:60]
    try:
        t = get('https://www.moel.go.kr/news/enews/report/enewsList.do')
        hits = [x for x in re.findall(r'news_seq=(\d+)" class="ellipsis"[^>]*title="([^"]+)"', t) if re.search(r'보험료율|산재보험료|고용보험료|최저임금 고시', x[1])]
        new['노동부보도_요율'] = ' / '.join(f'{a}:{b}' for a, b in hits) or '없음'
    except Exception as e: new['노동부보도_요율'] = 'ERR ' + str(e)[:60]
    now = f'{datetime.datetime.now():%m-%d %H:%M}'
    msgs = []
    for k, v in new.items():
        if k in old and old[k] != v and not v.startswith('ERR') and v != '없음':
            msgs.append(f'{now} {k} 바뀜: {old[k]} → {v}')
        if k == '공무원보수규정' and v[:4] == '2027':
            msgs.append(f'{now} 공무원보수규정 2027 시행본 확인({v}) — 봉급표 글 확정 수치로 갱신')
    if msgs:
        open(AL, 'a', encoding='utf-8').write('\n'.join(msgs) + '\n')
    json.dump({k: (v if not v.startswith('ERR') else old.get(k, v)) for k, v in new.items()}, open(ST, 'w', encoding='utf-8'), ensure_ascii=False)
    print(now, new, msgs)

main()
