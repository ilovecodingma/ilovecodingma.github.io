import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))
def load(i): return json.load(open(f'{D}/{i:02d}.json',encoding='utf8'))
def save(i,a): json.dump(a,open(f'{D}/o{i:02d}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
def sec(a,h):
    for s in a['sections']:
        if s['h']==h: return s
    raise KeyError(h)
def drop(a,h): a['sections']=[s for s in a['sections'] if s['h']!=h]
def rep(s,old,new,cnt=1):
    assert old in s,(old,s[:80]); return s.replace(old,new)
def rep_all(a,old,new):
    t=json.dumps(a,ensure_ascii=False); assert old in t,old
    return json.loads(t.replace(old,new))
def chk(a):
    t=json.dumps(a,ensure_ascii=False)
    assert len(a['desc'])<=150,len(a['desc'])
    for s in a['sections']:
        if 'table' in s:
            n={len(r) for r in s['table']}; assert len(n)==1,(s['h'],n)
    import re
    body=re.sub(r'</?b>','',t)
    assert '<' not in body.replace('\\u003c',''),'angle'
    print(a['slug'],'ok',len(t))
def R(a,old,new):
    t=json.dumps(a,ensure_ascii=False); o=json.dumps(old,ensure_ascii=False)[1:-1]; n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert t.count(o)>=1,old; return json.loads(t.replace(o,n))
def delitem(a,key,sub):
    # remove list items (ul items or table rows or appendix) containing sub
    def walk(x):
        if isinstance(x,list):
            return [walk(i) for i in x if not (isinstance(i,str) and sub in i) and not (isinstance(i,list) and any(isinstance(c,str) and sub in c for c in i)) and not (isinstance(i,dict) and 'text' in i and sub in i['text'])]
        if isinstance(x,dict): return {k:walk(v) for k,v in x.items()}
        return x
    t=walk(a); assert json.dumps(t,ensure_ascii=False)!=json.dumps(a,ensure_ascii=False),sub; return t
def basis(a,d='2026-12-10'):
    import re
    a['basis']=re.sub(r'확인일 \d{4}-\d\d-\d\d','확인일 '+d,a['basis']); return a
