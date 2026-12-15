# -*- coding: utf-8 -*-
"""2026-12-15 애드센스 대응: merge_final_1215.json(keep/drop/carry)을 kin_guides.json 에 적용.
drop 글은 guides 에서 빼서 kin_guides_merged.json 에 보관({slug:{keep,title,guide}}), 다른 글의 related 링크는 keep 으로 바꾸고,
carry 사실은 keep 글 끝에 「함께 확인할 내용」 절로 덧붙인다. 백업 kin_guides.json.bak_merge1215."""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
KIN, MF, AR = (os.path.join(HERE, x) for x in ('kin_guides.json', 'merge_final_1215.json', 'kin_guides_merged.json'))
KD = json.load(open(KIN, encoding='utf-8')); G = KD['guides']; GN = {g['slug']: g for g in G}
M = json.load(open(MF, encoding='utf-8'))
drops = {m['drop']: m for m in M}
assert not (set(drops) & {m['keep'] for m in M}), '사슬'
bad = [m for m in M if m['drop'] not in GN or m['keep'] not in GN]
if bad: print('없는 slug', bad); sys.exit(1)
shutil.copy(KIN, KIN + '.bak_merge1215')
ar = json.load(open(AR, encoding='utf-8')) if os.path.exists(AR) else {}
for d, m in drops.items():
    ar[d] = {'keep': m['keep'], 'title': GN[d]['title'], 'reason': m.get('reason', ''), 'guide': GN[d]}
    c = [x for x in m.get('carry', []) if x.strip()]
    if c:
        k = GN[m['keep']]
        sec = next((s for s in k['sections'] if s.get('h') == '함께 확인할 내용'), None)
        if not sec:
            sec = {'h': '함께 확인할 내용', 'ul': []}; k['sections'].append(sec)
        sec['ul'] += [x for x in c if x not in sec['ul']]
KD['guides'] = [g for g in G if g['slug'] not in drops]
for g in KD['guides']:
    rel, seen = [], set()
    for u, t in g.get('related', []):
        s = u.split('/')[-2] if u.startswith('/money/guide/') else None
        if s in drops:
            u = f'/money/guide/{drops[s]["keep"]}/'
            if u == f'/money/guide/{g["slug"]}/':
                continue
            t = GN[drops[s]['keep']]['title']
        if u in seen:
            continue
        seen.add(u); rel.append([u, t])
    if 'related' in g:
        g['related'] = rel
for j in KD.get('journeys', []):
    j['steps'] = [st for st in j['steps'] if st.get('slug') not in drops]
json.dump(KD, open(KIN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(ar, open(AR, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('합침', len(drops), '남은 가이드', len(KD['guides']))
