# -*- coding: utf-8 -*-
"""자기개발 허브 /study/ (2026-12-02 마케터·개발 겸임): study_data/<slug>.json → /study/ 와 /study/<slug>/
문서: {slug,title,desc,group,order,intro,sections:[{h,p,ul}],related:[[경로,이름]],updated}
group: plan(공부 계획) · method(공부법) · time(시간관리) · exam(시험 준비 순서)"""
import os, json, glob, html as H
E = lambda t: H.escape(str(t), quote=True)
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'study_data')
GROUPS = [('plan', '📅 공부 계획', 'D-day 에서 거꾸로 짜는 주간 계획'), ('method', '🧠 공부법', '기출·오답·암기를 오래 가게 하는 방법'),
          ('time', '⏰ 시간관리', '퇴근 후·주말에 공부 시간을 만드는 법'), ('exam', '🎯 시험별 준비 순서', '접수부터 합격 후까지 순서대로')]


def load():
    docs = []
    for f in sorted(glob.glob(os.path.join(DATA, '*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
            if d.get('slug') and d.get('title'):
                docs.append(d)
        except Exception:
            pass
    return sorted(docs, key=lambda d: (d.get('order', 99), d['slug']))


def _body(d, root):
    out = f'<p class="bc"><a href="/">홈</a> › <a href="/study/">자기개발</a></p><h1>{E(d["title"])}</h1>'
    out += f'<p class="kwn">{E(d.get("intro", d["desc"]))}</p>'
    for s in d.get('sections', []):
        out += f'<h2>{E(s["h"])}</h2>'
        for para in str(s.get('p', '')).split('\n\n'):
            if para.strip():
                out += f'<p>{E(para.strip())}</p>'
        if s.get('ul'):
            out += '<ul class="gm-l">' + ''.join(f'<li>{E(x)}</li>' for x in s['ul']) + '</ul>'
    rel = [(u, n) for u, n in d.get('related', []) if os.path.exists(os.path.join(root, u.strip('/'), 'index.html'))]
    rel += [('/exam/', '시험 일정 보기'), ('/exam/cards/', '암기 카드집')]
    out += ('<aside class="selfdev" style="margin:22px 0;padding:16px 18px;border:2px solid #fbbf24;border-radius:12px;background:#fffbeb"><b>🏃 오늘 할 일 하나</b>'
            '<p style="margin:6px 0 8px">계획은 읽는 것으로 끝나지 않습니다. 시험을 목표로 정하고 오늘 분량부터 시작하세요.</p>'
            '<ul style="margin:0;padding-left:18px;line-height:1.9">' + ''.join(f'<li><a href="{E(u)}" data-selfdev="1">{E(n)}</a></li>' for u, n in rel) + '</ul></aside>'
            '<script defer src="/assets/selfdev/selfdev.js?v=1"></script>')
    return out


def build_study(page_fn, root, urls):
    docs = load()
    if not docs:
        return 0
    for d in docs:
        u = f'/study/{d["slug"]}/'
        page_fn(u, d['title'], d['desc'], _body(d, root), [('가난한 박과장', '/'), ('자기개발', '/study/'), (d['title'][:20], u)])
        urls.append(u)
    cards = ''
    for key, lb, sub in GROUPS:
        L = [d for d in docs if d.get('group') == key]
        if L:
            cards += f'<section class="wk-card"><h2>{lb} <small>{len(L)}편</small></h2><p class="kwn">{E(sub)}</p><ul class="wk-list">' + ''.join(
                f'<li><a href="/study/{E(d["slug"])}/"><b>{E(d["title"][:48])}</b><span>{E(d["desc"])}</span></a></li>' for d in L) + '</ul></section>'
    body = ('<p class="bc"><a href="/">홈</a> › 자기개발</p><header class="wk-hero"><h1>🏃 자기개발 — 목표 정하고, 계획 짜고, 오늘 한 칸</h1>'
            '<p>시험·자격을 목표로 정하면 D-day 에서 거꾸로 계획이 나옵니다. 여기서 방법을 보고 <a href="/exam/">시험 일정</a>에서 목표를 정하세요.</p></header>'
            + cards + '<link rel="stylesheet" href="/assets/wiki/wiki.css?v=4">')
    page_fn('/study/', '자기개발 — 시험 준비 순서·공부 계획·공부법·시간관리', f'시험·자격 준비를 D-day 기준으로 정리한 자기개발 가이드 {len(docs)}편. 공부 계획, 공부법, 퇴근 후 시간관리, 시험별 준비 순서.', body,
            [('가난한 박과장', '/'), ('자기개발', '/study/')])
    urls.append('/study/')
    return len(docs)
