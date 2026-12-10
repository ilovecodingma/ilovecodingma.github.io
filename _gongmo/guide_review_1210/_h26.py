import json,os,re,copy
K='../kin_guides.json';R='_r26work.json';D='2026-12-10'
_G=None
def orig(s):
    global _G
    if _G is None: _G={x['slug']:x for x in json.load(open(K,encoding='utf8'))['guides']}
    return copy.deepcopy(_G[s])
def get(s):
    r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    return copy.deepcopy(r.get(s) or orig(s))
def save(x):
    r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    r[x['slug']]=x;json.dump(r,open(R,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def tl(x):
    def w(v):
        if isinstance(v,str):return len(v)
        if isinstance(v,list):return sum(w(i) for i in v)
        if isinstance(v,dict):return sum(w(i) for i in v.values())
        return 0
    return w(x['lead'])+w(x['sections'])+w(x['faq'])
def check(x):
    p=[]
    if len(x['desc'])>150:p.append('desc%d'%len(x['desc']))
    for sec in x['sections']:
        t=sec.get('table')
        if t and len({len(r) for r in t})>1:p.append('tablecols '+sec['h'])
    s=json.dumps({k:v for k,v in x.items() if k not in('sources',)},ensure_ascii=False)
    if '&' in s:p.append('amp')
    for t in re.findall(r'<[^>]*>',s):
        if t not in('<b>','</b>'):p.append('tag '+t)
    if tl(x)<1800:p.append('short%d'%tl(x))
    for bad in ('확인하지 못','공식 확인'):
        if bad in s:p.append('bad:'+bad)
    return p
def base(s):
    x=orig(s);x['basis']=re.sub(r'확인일 \d{4}-\d\d-\d\d','확인일 '+D,x['basis']);return x
def finish(x):
    save(x);print(x['slug'],tl(x),check(x))
def rep(x,old,new):
    t=json.dumps(x,ensure_ascii=False);o=json.dumps(old,ensure_ascii=False)[1:-1];n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert o in t,('missing',old[:50]);return json.loads(t.replace(o,n))
