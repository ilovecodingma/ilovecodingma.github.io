# -*- coding: utf-8 -*-
"""games_provider.json 대로 games/<slug>/index.html 의 iframe 주소·광고 안내 문구만 바꾼다(전체 빌드 불필요).
사용: python -X utf8 _gongmo/games_provider_apply.py [--check]   절차: Desktop\\웹게임\\조사\\사이트_게임_수익화.md"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import games_hub as H
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
changed = []
for g in H.GAMES:
    s = g['slug']; p = os.path.join(ROOT, 'games', s, 'index.html')
    if not os.path.exists(p): continue
    t = o = open(p, encoding='utf-8').read()
    src, pv = H.provider_src(s)
    t = re.sub(r'(<div class="gm-stage[^>]*id="gmst">.*?<iframe src=")[^"]*(")', lambda m: m.group(1) + src + m.group(2), t, count=1, flags=re.S)
    t = re.sub(r'<p class="gm-ad" data-ad="1".*?</p>', '', t, flags=re.S)
    if pv != 'default':
        t = t.replace('</div><section class="gm-how">', '</div>' + H.AD_NOTE + '<section class="gm-how">', 1)
    if t != o:
        changed.append((s, pv))
        if '--check' not in sys.argv: open(p, 'w', encoding='utf-8', newline='').write(t)
    print(s, pv, src)
print('changed', changed)
