import json
W='_w17.json';R='_r17work.json'
import os
def load():
    o=json.load(open(W,encoding='utf8'));r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    return o,r
def get(s):
    o,r=load();return r.get(s,o[s])
def save(s,x):
    o,r=load();r[s]=x;json.dump(r,open(R,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def tl(x):
    def w(v):
        if isinstance(v,str):return len(v)
        if isinstance(v,list):return sum(w(i) for i in v)
        if isinstance(v,dict):return sum(w(i) for i in v.values())
        return 0
    return w(x['lead'])+w(x['sections'])+w(x['faq'])
def show(s):
    x=get(s);print('=====',s,tl(x));print(x['title'],'|',x['basis']);print('LEAD',x['lead'])
    for sec in x['sections']:
        print('##',sec['h'])
        for k in('table','ul','p'):
            if k in sec:
                v=sec[k]
                if k=='table':
                    for r in v:print('  |'+' | '.join(r))
                elif k=='ul':
                    for i in v:print('  -',i)
                else:print('  ',v)
    for q,a in x['faq']:print('Q',q,'/',a)
    print('SRC',[u for n,u in x['sources']],x['contact'])
def tl2(x):
    n=len(x['lead'])
    for sec in x['sections']:
        if 'p' in sec:n+=len(sec['p'])
        for i in sec.get('ul',[]):n+=len(i)
        t=sec.get('table',[])
        for r in t[1:]:n+=sum(len(c) for c in r)
    for q,a in x['faq']:n+=len(q)+len(a)
    return n
