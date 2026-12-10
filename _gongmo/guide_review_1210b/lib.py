import json,sys
def load(i): return json.load(open(f'w14/{i:02d}.json',encoding='utf-8'))
def save(i,g): json.dump(g,open(f'w14/{i:02d}.new.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
def sec(g,h):
    for s in g['sections']:
        if s['h'].startswith(h): return s
    raise KeyError(h)
def rep(g,a,b):
    t=json.dumps(g,ensure_ascii=False); assert a in t,a
    return json.loads(t.replace(a,b))
