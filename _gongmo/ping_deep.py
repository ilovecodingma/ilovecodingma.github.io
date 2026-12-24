# -*- coding: utf-8 -*-
"""깊게 쓴 글을 검색엔진에 다시 알림(IndexNow). 사용: python -X utf8 ping_deep.py slug [slug…]  (사이트에 반영된 뒤 실행)"""
import sys, json, urllib.request
from guide_drip import KEY, SITE
u = [f'{SITE}/{s.strip(chr(47))}/' if '/' in s else f'{SITE}/money/guide/{s}/' for s in sys.argv[1:]]  # guide/슬러그 처럼 빗금이 있으면 그 경로 그대로
b = json.dumps({'host': 'sungprofile.cloud', 'key': KEY, 'keyLocation': f'{SITE}/{KEY}.txt', 'urlList': u}).encode()
for ep in ('https://api.indexnow.org/indexnow', 'https://searchadvisor.naver.com/indexnow'):
    try:
        print(ep, urllib.request.urlopen(urllib.request.Request(ep, data=b, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=30).status)
    except Exception as e:
        print(ep, e)
