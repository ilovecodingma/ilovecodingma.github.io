import json,os
W='_w05.json'; R='_r05work.json'
def load():
    o=json.load(open(W,encoding='utf8'))
    r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    return o,r
def get(slug):
    o,r=load(); return r.get(slug,o[slug])
def save(slug,x):
    o,r=load(); r[slug]=x; json.dump(r,open(R,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def rep(x,old,new,cnt=1):
    t=json.dumps(x,ensure_ascii=False)
    o=json.dumps(old,ensure_ascii=False)[1:-1]; n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert t.count(o)>=1,('missing',old[:40])
    return json.loads(t.replace(o,n))
def tl(x):
    def w(v):
        if isinstance(v,str): return len(v)
        if isinstance(v,list): return sum(w(i) for i in v)
        if isinstance(v,dict): return sum(w(i) for i in v.values())
        return 0
    return w(x['lead'])+w(x['sections'])+w(x['faq'])
