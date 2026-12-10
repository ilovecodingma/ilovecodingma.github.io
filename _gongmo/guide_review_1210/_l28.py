import json,os
W='_w28.json'; R='_r28work.json'
def get(slug):
    o=json.load(open(W,encoding='utf8'))
    r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    return r.get(slug,o[slug])
def save(x):
    r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    r[x['slug']]=x; json.dump(r,open(R,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def w(v):
    if isinstance(v,str): return len(v)
    if isinstance(v,list): return sum(w(i) for i in v)
    if isinstance(v,dict): return sum(w(i) for i in v.values())
    return 0
def tl(x): return w(x['lead'])+w(x['sections'])+w(x['faq'])
def check(x):
    assert len(x['desc'])<=150,len(x['desc'])
    for s in x['sections']:
        if 'table' in s:
            n={len(r) for r in s['table']}; assert len(n)==1,(s['h'],n)
    t=json.dumps(x,ensure_ascii=False)
    import re
    assert '&' not in re.sub(r'https?://[^"]+','',t).replace('&lt;',''),'amp'
    for m in re.findall(r'<[^>]*>',t.replace('<b>','').replace('</b>','')): raise Exception('tag '+m)
    print(x['slug'],'tl',tl(x),'desc',len(x['desc']))
def rep(x,old,new):
    t=json.dumps(x,ensure_ascii=False)
    o=json.dumps(old,ensure_ascii=False)[1:-1]; n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert t.count(o)>=1,('missing',old[:50])
    return json.loads(t.replace(o,n))
