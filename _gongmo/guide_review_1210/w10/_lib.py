import json,sys
D='C:/Users/k/Desktop/adsense_sites/root/_gongmo/guide_review_1210/w10/'
def load(s): return json.load(open(D+s+'.json',encoding='utf8'))
def save(x): json.dump(x,open(D+x['slug']+'.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
def sec(x,h): 
    for s in x['sections']:
        if s['h'].startswith(h): return s
    raise KeyError(h)
def check(x):
    import re
    assert len(x['desc'])<=150,(len(x['desc']))
    for s in x['sections']:
        if 'table' in s:
            n=len(s['table'][0]); assert all(len(r)==n for r in s['table']),s['h']
    t=json.dumps(x,ensure_ascii=False)
    # & outside URL
    for k in ['lead','desc','title','h1']:
        assert '&' not in x[k]
    body=json.dumps([x['sections'],x['faq']],ensure_ascii=False)
    assert '&' not in body, 'amp'
    assert not re.search(r'<(?!/?b>)',body),'angle'
    print('ok',x['slug'],len(x['desc']))
def setfaq(x,q,a):
    for f in x['faq']:
        if f[0]==q: f[1]=a; return
    raise KeyError(q)
